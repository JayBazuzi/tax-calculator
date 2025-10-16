"use strict";
// Retirement Tax Calculator
// Constants
const SCALE_RANGES = [100000, 250000, 500000, 1000000, 2000000, 5000000]; // Predefined scale ranges
const SCALE_PADDING = 1.2; // Show 20% more than current income
// Dynamic scale - will be updated based on income
let MAX_INCOME = 100000; // Current maximum income for scale
// Mapping from HTML dropdown values to tax data keys
const FILING_STATUS_MAP = {
    'married-jointly': 'marriedFilingJointly',
    'single': 'single',
    'married-separately': 'marriedFilingSeparately',
    'head-of-household': 'headOfHousehold',
};
// Embedded tax data (from tax-data.json)
const taxData = {
    "2024": {
        "single": {
            "standardDeduction": 14600,
            "ordinaryIncome": [
                { "rate": 0.10, "min": 0, "max": 11600 },
                { "rate": 0.12, "min": 11600, "max": 47150 },
                { "rate": 0.22, "min": 47150, "max": 100525 },
                { "rate": 0.24, "min": 100525, "max": 191950 },
                { "rate": 0.32, "min": 191950, "max": 243725 },
                { "rate": 0.35, "min": 243725, "max": 609350 },
                { "rate": 0.37, "min": 609350, "max": null },
            ],
            "longTermCapitalGains": [
                { "rate": 0.00, "min": 0, "max": 47025 },
                { "rate": 0.15, "min": 47025, "max": 518900 },
                { "rate": 0.20, "min": 518900, "max": null },
            ],
        },
        "marriedFilingJointly": {
            "standardDeduction": 29200,
            "ordinaryIncome": [
                { "rate": 0.10, "min": 0, "max": 23200 },
                { "rate": 0.12, "min": 23200, "max": 94300 },
                { "rate": 0.22, "min": 94300, "max": 201050 },
                { "rate": 0.24, "min": 201050, "max": 383900 },
                { "rate": 0.32, "min": 383900, "max": 487450 },
                { "rate": 0.35, "min": 487450, "max": 731200 },
                { "rate": 0.37, "min": 731200, "max": null },
            ],
            "longTermCapitalGains": [
                { "rate": 0.00, "min": 0, "max": 94050 },
                { "rate": 0.15, "min": 94050, "max": 583750 },
                { "rate": 0.20, "min": 583750, "max": null },
            ],
        },
        "marriedFilingSeparately": {
            "standardDeduction": 14600,
            "ordinaryIncome": [
                { "rate": 0.10, "min": 0, "max": 11600 },
                { "rate": 0.12, "min": 11600, "max": 47150 },
                { "rate": 0.22, "min": 47150, "max": 100525 },
                { "rate": 0.24, "min": 100525, "max": 191950 },
                { "rate": 0.32, "min": 191950, "max": 243725 },
                { "rate": 0.35, "min": 243725, "max": 365600 },
                { "rate": 0.37, "min": 365600, "max": null },
            ],
            "longTermCapitalGains": [
                { "rate": 0.00, "min": 0, "max": 47025 },
                { "rate": 0.15, "min": 47025, "max": 291850 },
                { "rate": 0.20, "min": 291850, "max": null },
            ],
        },
        "headOfHousehold": {
            "standardDeduction": 21900,
            "ordinaryIncome": [
                { "rate": 0.10, "min": 0, "max": 16550 },
                { "rate": 0.12, "min": 16550, "max": 63100 },
                { "rate": 0.22, "min": 63100, "max": 100500 },
                { "rate": 0.24, "min": 100500, "max": 191950 },
                { "rate": 0.32, "min": 191950, "max": 243700 },
                { "rate": 0.35, "min": 243700, "max": 609350 },
                { "rate": 0.37, "min": 609350, "max": null },
            ],
            "longTermCapitalGains": [
                { "rate": 0.00, "min": 0, "max": 63000 },
                { "rate": 0.15, "min": 63000, "max": 551350 },
                { "rate": 0.20, "min": 551350, "max": null },
            ],
        },
    },
    "2025": {
        "single": {
            "standardDeduction": 15000,
            "ordinaryIncome": [
                { "rate": 0.10, "min": 0, "max": 11925 },
                { "rate": 0.12, "min": 11925, "max": 48475 },
                { "rate": 0.22, "min": 48475, "max": 103350 },
                { "rate": 0.24, "min": 103350, "max": 197300 },
                { "rate": 0.32, "min": 197300, "max": 250525 },
                { "rate": 0.35, "min": 250525, "max": 626350 },
                { "rate": 0.37, "min": 626350, "max": null },
            ],
            "longTermCapitalGains": [
                { "rate": 0.00, "min": 0, "max": 48350 },
                { "rate": 0.15, "min": 48350, "max": 533400 },
                { "rate": 0.20, "min": 533400, "max": null },
            ],
        },
        "marriedFilingJointly": {
            "standardDeduction": 30000,
            "ordinaryIncome": [
                { "rate": 0.10, "min": 0, "max": 23850 },
                { "rate": 0.12, "min": 23850, "max": 96950 },
                { "rate": 0.22, "min": 96950, "max": 206700 },
                { "rate": 0.24, "min": 206700, "max": 394600 },
                { "rate": 0.32, "min": 394600, "max": 501050 },
                { "rate": 0.35, "min": 501050, "max": 751600 },
                { "rate": 0.37, "min": 751600, "max": null },
            ],
            "longTermCapitalGains": [
                { "rate": 0.00, "min": 0, "max": 96700 },
                { "rate": 0.15, "min": 96700, "max": 600050 },
                { "rate": 0.20, "min": 600050, "max": null },
            ],
        },
        "marriedFilingSeparately": {
            "standardDeduction": 15000,
            "ordinaryIncome": [
                { "rate": 0.10, "min": 0, "max": 11925 },
                { "rate": 0.12, "min": 11925, "max": 48475 },
                { "rate": 0.22, "min": 48475, "max": 103350 },
                { "rate": 0.24, "min": 103350, "max": 197300 },
                { "rate": 0.32, "min": 197300, "max": 250525 },
                { "rate": 0.35, "min": 250525, "max": 375800 },
                { "rate": 0.37, "min": 375800, "max": null },
            ],
            "longTermCapitalGains": [
                { "rate": 0.00, "min": 0, "max": 48350 },
                { "rate": 0.15, "min": 48350, "max": 533400 },
                { "rate": 0.20, "min": 533400, "max": null },
            ],
        },
        "headOfHousehold": {
            "standardDeduction": 22500,
            "ordinaryIncome": [
                { "rate": 0.10, "min": 0, "max": 17000 },
                { "rate": 0.12, "min": 17000, "max": 64850 },
                { "rate": 0.22, "min": 64850, "max": 103350 },
                { "rate": 0.24, "min": 103350, "max": 197300 },
                { "rate": 0.32, "min": 197300, "max": 250500 },
                { "rate": 0.35, "min": 250500, "max": 626350 },
                { "rate": 0.37, "min": 626350, "max": null },
            ],
            "longTermCapitalGains": [
                { "rate": 0.00, "min": 0, "max": 64750 },
                { "rate": 0.15, "min": 64750, "max": 566700 },
                { "rate": 0.20, "min": 566700, "max": null },
            ],
        },
    },
    "2026": {
        "single": {
            "standardDeduction": 16100,
            "ordinaryIncome": [
                { "rate": 0.10, "min": 0, "max": 12400 },
                { "rate": 0.12, "min": 12400, "max": 50400 },
                { "rate": 0.22, "min": 50400, "max": 105700 },
                { "rate": 0.24, "min": 105700, "max": 201775 },
                { "rate": 0.32, "min": 201775, "max": 256225 },
                { "rate": 0.35, "min": 256225, "max": 640600 },
                { "rate": 0.37, "min": 640600, "max": null },
            ],
            "longTermCapitalGains": [
                { "rate": 0.00, "min": 0, "max": 49450 },
                { "rate": 0.15, "min": 49450, "max": 545500 },
                { "rate": 0.20, "min": 545500, "max": null },
            ],
        },
        "marriedFilingJointly": {
            "standardDeduction": 32200,
            "ordinaryIncome": [
                { "rate": 0.10, "min": 0, "max": 24800 },
                { "rate": 0.12, "min": 24800, "max": 100800 },
                { "rate": 0.22, "min": 100800, "max": 211400 },
                { "rate": 0.24, "min": 211400, "max": 403550 },
                { "rate": 0.32, "min": 403550, "max": 512450 },
                { "rate": 0.35, "min": 512450, "max": 768700 },
                { "rate": 0.37, "min": 768700, "max": null },
            ],
            "longTermCapitalGains": [
                { "rate": 0.00, "min": 0, "max": 98900 },
                { "rate": 0.15, "min": 98900, "max": 613700 },
                { "rate": 0.20, "min": 613700, "max": null },
            ],
        },
        "marriedFilingSeparately": {
            "standardDeduction": 16100,
            "ordinaryIncome": [
                { "rate": 0.10, "min": 0, "max": 12400 },
                { "rate": 0.12, "min": 12400, "max": 50400 },
                { "rate": 0.22, "min": 50400, "max": 105700 },
                { "rate": 0.24, "min": 105700, "max": 201775 },
                { "rate": 0.32, "min": 201775, "max": 256225 },
                { "rate": 0.35, "min": 256225, "max": 384350 },
                { "rate": 0.37, "min": 384350, "max": null },
            ],
            "longTermCapitalGains": [
                { "rate": 0.00, "min": 0, "max": 49450 },
                { "rate": 0.15, "min": 49450, "max": 306850 },
                { "rate": 0.20, "min": 306850, "max": null },
            ],
        },
        "headOfHousehold": {
            "standardDeduction": 24150,
            "ordinaryIncome": [
                { "rate": 0.10, "min": 0, "max": 17000 },
                { "rate": 0.12, "min": 17000, "max": 64850 },
                { "rate": 0.22, "min": 64850, "max": 103350 },
                { "rate": 0.24, "min": 103350, "max": 197300 },
                { "rate": 0.32, "min": 197300, "max": 250500 },
                { "rate": 0.35, "min": 250500, "max": 626350 },
                { "rate": 0.37, "min": 626350, "max": null },
            ],
            "longTermCapitalGains": [
                { "rate": 0.00, "min": 0, "max": 66200 },
                { "rate": 0.15, "min": 66200, "max": 579600 },
                { "rate": 0.20, "min": 579600, "max": null },
            ],
        },
    },
};
// State
let regularIncome = 50000;
let ltcgIncome = 10000;
let currentFilingStatus;
let currentYear = "2025";
// DOM Elements
const regularIncomeBar = document.getElementById('regular-income-bar');
const ltcgBar = document.getElementById('ltcg-bar');
const regularThumb = document.getElementById('regular-thumb');
const ltcgThumb = document.getElementById('ltcg-thumb');
const regularIncomeInput = document.getElementById('regular-income-input');
const ltcgInput = document.getElementById('ltcg-input');
const totalIncomeSpan = document.getElementById('total-income');
const standardDeductionSpan = document.getElementById('standard-deduction');
const yearSelect = document.getElementById('year-select');
const filingStatusSelect = document.getElementById('filing-status');
const incomeBarTrack = document.querySelector('.income-bar-track');
const incomeBracketsContainer = document.getElementById('income-brackets');
const ltcgBracketsContainer = document.getElementById('ltcg-brackets');
const deductionMarker = document.querySelector('.deduction-marker');
// Load tax data
function loadTaxData() {
    const filingStatusKey = FILING_STATUS_MAP[filingStatusSelect.value];
    currentFilingStatus = taxData[currentYear][filingStatusKey];
    updateStandardDeduction();
    updateBracketLabels();
}
// Update standard deduction display
function updateStandardDeduction() {
    const sdAmount = currentFilingStatus.standardDeduction;
    standardDeductionSpan.textContent = `$${sdAmount.toLocaleString()}`;
    // Position the deduction marker
    const deductionPosition = incomeToPercent(sdAmount);
    deductionMarker.style.left = `${deductionPosition}%`;
}
// Update bracket labels display
function updateBracketLabels() {
    // Clear existing labels
    incomeBracketsContainer.innerHTML = '';
    ltcgBracketsContainer.innerHTML = '';
    const standardDeduction = currentFilingStatus.standardDeduction;
    // Add ordinary income bracket labels
    // These apply to taxable income, so shift by standard deduction
    for (const bracket of currentFilingStatus.ordinaryIncome) {
        const actualIncomePosition = bracket.min + standardDeduction;
        if (actualIncomePosition <= MAX_INCOME) {
            const label = document.createElement('div');
            label.className = 'bracket-label bracket-label-regular';
            label.textContent = `${(bracket.rate * 100).toFixed(0)}%`;
            const position = incomeToPercent(actualIncomePosition);
            label.style.left = `${position}%`;
            incomeBracketsContainer.appendChild(label);
        }
    }
    // Add LTCG bracket labels
    // These also apply to taxable income, so shift by standard deduction
    for (const bracket of currentFilingStatus.longTermCapitalGains) {
        const actualIncomePosition = bracket.min + standardDeduction;
        if (actualIncomePosition <= MAX_INCOME) {
            const label = document.createElement('div');
            label.className = 'bracket-label bracket-label-ltcg';
            label.textContent = `${(bracket.rate * 100).toFixed(0)}%`;
            const position = incomeToPercent(actualIncomePosition);
            label.style.left = `${position}%`;
            ltcgBracketsContainer.appendChild(label);
        }
    }
}
// Calculate appropriate scale based on current income
function calculateScale(totalIncome) {
    const targetScale = totalIncome * SCALE_PADDING;
    // Find the smallest scale range that fits the target
    for (const range of SCALE_RANGES) {
        if (range >= targetScale) {
            return range;
        }
    }
    // If income exceeds all predefined ranges, use the largest
    return SCALE_RANGES[SCALE_RANGES.length - 1];
}
// Calculate percentage position for income amount
function incomeToPercent(income) {
    return (income / MAX_INCOME) * 100;
}
// Calculate income from percentage position
function percentToIncome(percent) {
    const income = (percent / 100) * MAX_INCOME;
    return Math.round(income / 1000) * 1000;
}
// Update visual display of bars and thumbs
function updateDisplay() {
    const totalIncome = regularIncome + ltcgIncome;
    // Recalculate scale if needed
    const newScale = calculateScale(totalIncome);
    if (newScale !== MAX_INCOME) {
        MAX_INCOME = newScale;
        updateBracketLabels(); // Redraw bracket labels with new scale
        updateStandardDeduction(); // Reposition deduction marker with new scale
    }
    const regularPercent = incomeToPercent(regularIncome);
    const ltcgPercent = incomeToPercent(ltcgIncome);
    // Update regular income bar and thumb
    regularIncomeBar.style.width = `${regularPercent}%`;
    regularThumb.style.left = `${regularPercent}%`;
    // Update LTCG bar (starts where regular income ends)
    ltcgBar.style.left = `${regularPercent}%`;
    ltcgBar.style.width = `${ltcgPercent}%`;
    ltcgThumb.style.left = `${regularPercent + ltcgPercent}%`;
    // Update input fields
    regularIncomeInput.value = regularIncome.toString();
    ltcgInput.value = ltcgIncome.toString();
    // Update total income
    totalIncomeSpan.textContent = `$${totalIncome.toLocaleString()}`;
    // Calculate and display taxes
    calculateTaxes();
}
// Calculate taxes based on current income
function calculateTaxes() {
    const standardDeduction = currentFilingStatus.standardDeduction;
    // Calculate taxable regular income (after standard deduction)
    const taxableRegularIncome = Math.max(0, regularIncome - standardDeduction);
    // Calculate regular income taxes
    const regularIncomeTaxes = calculateBracketTaxes(taxableRegularIncome, currentFilingStatus.ordinaryIncome);
    // For LTCG, the income stacks on top of regular income for bracket purposes
    const totalIncomeForLTCG = regularIncome + ltcgIncome - standardDeduction;
    const ltcgStartIncome = Math.max(0, regularIncome - standardDeduction);
    // Calculate LTCG taxes
    const ltcgTaxes = calculateLTCGTaxes(ltcgStartIncome, totalIncomeForLTCG, currentFilingStatus.longTermCapitalGains);
    // Display regular income taxes
    displayRegularIncomeTaxes(regularIncomeTaxes);
    // Display LTCG taxes
    displayLTCGTaxes(ltcgTaxes);
    // Display total taxes
    const totalTax = regularIncomeTaxes.total + ltcgTaxes.total;
    const totalTaxesSpan = document.getElementById('total-taxes');
    totalTaxesSpan.textContent = `$${Math.round(totalTax).toLocaleString()}`;
}
// Calculate taxes for regular income brackets
function calculateBracketTaxes(taxableIncome, brackets) {
    const result = [];
    let remainingIncome = taxableIncome;
    let total = 0;
    for (const bracket of brackets) {
        if (remainingIncome <= 0)
            break;
        const bracketMin = bracket.min;
        const bracketMax = bracket.max ?? Infinity;
        const bracketSize = bracketMax - bracketMin;
        const incomeInBracket = Math.min(remainingIncome, bracketSize);
        if (incomeInBracket > 0) {
            const tax = incomeInBracket * bracket.rate;
            result.push({
                amount: incomeInBracket,
                rate: bracket.rate,
                tax: tax,
            });
            total += tax;
            remainingIncome -= incomeInBracket;
        }
    }
    return { brackets: result, total };
}
// Calculate LTCG taxes (considering stacking on top of regular income)
function calculateLTCGTaxes(startIncome, endIncome, brackets) {
    const result = [];
    let total = 0;
    if (startIncome >= endIncome) {
        return { brackets: result, total: 0 };
    }
    for (const bracket of brackets) {
        const bracketMin = bracket.min;
        const bracketMax = bracket.max ?? Infinity;
        // Calculate how much LTCG falls in this bracket
        const incomeStart = Math.max(startIncome, bracketMin);
        const incomeEnd = Math.min(endIncome, bracketMax);
        const incomeInBracket = Math.max(0, incomeEnd - incomeStart);
        if (incomeInBracket > 0) {
            const tax = incomeInBracket * bracket.rate;
            result.push({
                amount: incomeInBracket,
                rate: bracket.rate,
                tax: tax,
            });
            total += tax;
        }
    }
    return { brackets: result, total };
}
// Display regular income tax breakdown
function displayRegularIncomeTaxes(taxes) {
    const container = document.getElementById('regular-income-taxes');
    container.innerHTML = '';
    if (taxes.brackets.length === 0) {
        container.innerHTML = '<div class="tax-line">$0 @ 0% = $0</div>';
    }
    else {
        for (const bracket of taxes.brackets) {
            const line = document.createElement('div');
            line.className = 'tax-line';
            line.textContent = `$${Math.round(bracket.amount).toLocaleString()} @ ${(bracket.rate * 100).toFixed(0)}% = $${Math.round(bracket.tax).toLocaleString()}`;
            container.appendChild(line);
        }
    }
}
// Display LTCG tax breakdown
function displayLTCGTaxes(taxes) {
    const container = document.getElementById('capital-gains-taxes');
    container.innerHTML = '';
    if (taxes.brackets.length === 0) {
        container.innerHTML = '<div class="tax-line">$0 @ 0% = $0</div>';
    }
    else {
        for (const bracket of taxes.brackets) {
            const line = document.createElement('div');
            line.className = 'tax-line';
            line.textContent = `$${Math.round(bracket.amount).toLocaleString()} @ ${(bracket.rate * 100).toFixed(0)}% = $${Math.round(bracket.tax).toLocaleString()}`;
            container.appendChild(line);
        }
    }
}
// Handle thumb dragging
function setupThumbDragging() {
    let isDragging = false;
    let currentThumb = null;
    const startDrag = (thumb, event) => {
        isDragging = true;
        currentThumb = thumb;
        event.preventDefault();
    };
    const onMouseMove = (event) => {
        if (!isDragging || !currentThumb)
            return;
        const rect = incomeBarTrack.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const percent = Math.max(0, Math.min(100, (x / rect.width) * 100));
        const income = percentToIncome(percent);
        if (currentThumb === 'regular') {
            regularIncome = income;
        }
        else if (currentThumb === 'ltcg') {
            // LTCG thumb controls total income, so LTCG = total - regular
            const totalIncome = income;
            ltcgIncome = Math.max(0, totalIncome - regularIncome);
        }
        updateDisplay();
    };
    const stopDrag = () => {
        isDragging = false;
        currentThumb = null;
    };
    regularThumb.addEventListener('mousedown', (e) => startDrag('regular', e));
    ltcgThumb.addEventListener('mousedown', (e) => startDrag('ltcg', e));
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', stopDrag);
}
// Handle input field changes
function setupInputHandlers() {
    regularIncomeInput.addEventListener('input', () => {
        regularIncome = Math.max(0, parseInt(regularIncomeInput.value) || 0);
        updateDisplay();
    });
    ltcgInput.addEventListener('input', () => {
        ltcgIncome = Math.max(0, parseInt(ltcgInput.value) || 0);
        updateDisplay();
    });
}
// Handle year selection changes
function setupYearHandler() {
    yearSelect.addEventListener('change', () => {
        currentYear = yearSelect.value;
        loadTaxData();
        updateDisplay();
    });
}
// Handle filing status selection changes
function setupFilingStatusHandler() {
    filingStatusSelect.addEventListener('change', () => {
        loadTaxData();
        updateDisplay();
    });
}
// Initialize the calculator
function init() {
    loadTaxData();
    setupThumbDragging();
    setupInputHandlers();
    setupYearHandler();
    setupFilingStatusHandler();
    updateDisplay();
}
// Start the application
init();
