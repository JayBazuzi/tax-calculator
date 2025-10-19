#!/usr/bin/env python3
import argparse, io, json, re, sys, requests
try:
    import pdfplumber
except ImportError:
    print("pip install pdfplumber requests", file=sys.stderr); raise

REVPROC_BY_YEAR = {
    2026: "https://www.irs.gov/pub/irs-drop/rp-25-32.pdf",  # Rev. Proc. 2025-32
    2025: "https://www.irs.gov/pub/irs-drop/rp-24-40.pdf",  # Rev. Proc. 2024-40
    2024: "https://www.irs.gov/pub/irs-drop/rp-23-34.pdf",  # Rev. Proc. 2023-34
}

TABLE_TITLES = {
    "married_joint": re.compile(r"TABLE\s+1\.\s*Section\s+1\(j\)\(2\)\(A\).*Married.*Joint", re.I),
    "head_of_household": re.compile(r"TABLE\s+2\.\s*Section\s+1\(j\)\(2\)\(B\).*Head of Household", re.I),
    "single": re.compile(r"TABLE\s+3\.\s*Section\s+1\(j\)\(2\)\(C\).*Unmarried|Single", re.I),
    "married_separate": re.compile(r"TABLE\s+4\.\s*Section\s+1\(j\)\(2\)\(D\).*Married.*Separate", re.I),
    "trusts_estates": re.compile(r"TABLE\s+5\.\s*Section\s+1\(j\)\(2\)\(E\).*Estates|Trusts", re.I),
}

MONEY = r"\$[\d,]+"
PCT = r"(\d{1,2})\s*%"
# Example row shapes in Rev. Proc. tables:
ROW_PATTERNS = [
    # "Not over $11,600 — 10% of taxable income."
    re.compile(r"Not over\s+(%s).+?%s of taxable income" % (MONEY, PCT), re.I),
    # "Over $11,600 but not over $47,150 — $1,160 plus 12% of the excess over $11,600."
    re.compile(r"Over\s+(%s)\s+but\s+not\s+over\s+(%s).+?(%s)\s+plus\s+%s of the excess over\s+(%s)" %
               (MONEY, MONEY, MONEY, PCT, MONEY), re.I),
    # "Over $609,350 — $201,000.XX plus 37% of the excess over $609,350."
    re.compile(r"Over\s+(%s).+?(%s)\s+plus\s+%s of the excess over\s+(%s)" %
               (MONEY, MONEY, PCT, MONEY), re.I),
]

def parse_money(s): return int(s.replace("$","").replace(",","").split(".")[0])

def parse_table_lines(text):
    lines = [re.sub(r"\s+", " ", ln).strip(" .–—-") for ln in text.splitlines()]
    lines = [ln for ln in lines if ln]
    brackets = []
    for ln in lines:
        m0 = ROW_PATTERNS[0].search(ln)
        if m0:
            upper = parse_money(m0.group(1)); rate = int(m0.group(2))/100.0
            brackets.append({"lower": 0, "upper": upper, "base_tax": 0, "rate": rate, "excess_over": 0})
            continue
        m1 = ROW_PATTERNS[1].search(ln)
        if m1:
            lower = parse_money(m1.group(1)); upper = parse_money(m1.group(2))
            base = parse_money(m1.group(3)); rate = int(m1.group(4))/100.0; excess = parse_money(m1.group(5))
            brackets.append({"lower": lower, "upper": upper, "base_tax": base, "rate": rate, "excess_over": excess})
            continue
        m2 = ROW_PATTERNS[2].search(ln)
        if m2:
            lower = parse_money(m2.group(1)); base = parse_money(m2.group(2))
            rate = int(m2.group(3))/100.0; excess = parse_money(m2.group(4))
            brackets.append({"lower": lower, "upper": None, "base_tax": base, "rate": rate, "excess_over": excess})
            continue
    # sort & de-dupe
    uniq = {(b["lower"], b["upper"]): b for b in brackets}
    out = sorted(uniq.values(), key=lambda b: (b["lower"], b["upper"] or 10**12))
    # sanity: ensure contiguous
    return out

def extract_from_revproc(pdf_bytes):
    data = {}
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        for page in pdf.pages:
            txt = page.extract_text() or ""
            for key, pat in TABLE_TITLES.items():
                if pat.search(txt):
                    # grab this page + maybe next (tables sometimes span pages)
                    blob = txt
                    # cautious lookahead
                    if page.page_number < len(pdf.pages):
                        nxt = pdf.pages[page.page_number].extract_text() or ""
                        if not any(p.search(nxt) for p in TABLE_TITLES.values()):
                            blob += "\n" + nxt
                    data[key] = parse_table_lines(blob)
    # keep only the four individual filer statuses; trusts/estates are separate
    return {
        "married_joint": data.get("married_joint", []),
        "married_separate": data.get("married_separate", []),
        "head_of_household": data.get("head_of_household", []),
        "single": data.get("single", []),
    }

def fallback_from_news(year):
    # Very lightweight parse of thresholds from IRS news page for Single & MFJ (lower bounds only).
    url = f"https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-{year}"
    html = requests.get(url, timeout=30).text
    rates = re.findall(r"(\d+)% for incomes over \$?([\d,]+) \(\$?([\d,]+) for married couples filing jointly\)", html)
    single = [{"lower": int(x.replace(",","")), "rate": int(r)/100.0} for r,x,_ in rates] + [{"lower":0,"rate":0.10}]
    mfj    = [{"lower": int(y.replace(",","")), "rate": int(r)/100.0} for r,_,y in rates] + [{"lower":0,"rate":0.10}]
    return {"single_thresholds": sorted({(b["lower"], b["rate"]) for b in single}),
            "married_joint_thresholds": sorted({(b["lower"], b["rate"]) for b in mfj})}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--year", type=int, default=2025)
    args = ap.parse_args()
    url = REVPROC_BY_YEAR.get(args.year)
    if not url:
        print(json.dumps({"error":"unsupported year","supported_years":sorted(REVPROC_BY_YEAR)})); return
    r = requests.get(url, timeout=60)
    try:
        out = extract_from_revproc(r.content)
        if not any(out.values()):
            raise ValueError("no_tables_found")
        print(json.dumps({"year": args.year, "source": url, "brackets": out}, indent=2))
    except Exception:
        fb = fallback_from_news(args.year)
        print(json.dumps({"year": args.year, "source": f"https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-{args.year}", "approx": fb}, indent=2))

if __name__ == "__main__":
    main()
