export class FinancialAdvisoryAgent {
  constructor() {
    this.name = 'Financial Advisory Agent'
  }

  // Exact Loan EMI and Interest Calculation
  calculateEmi({ principal, annualRate, tenureYears }) {
    const P = Number(principal)
    const R_annual = Number(annualRate)
    const years = Number(tenureYears)

    if (isNaN(P) || P <= 0) {
      throw new Error('Principal loan amount must be a positive number.')
    }
    if (isNaN(R_annual) || R_annual < 0) {
      throw new Error('Annual interest rate must be 0 or a positive number.')
    }
    if (isNaN(years) || years <= 0 || years > 40) {
      throw new Error('Loan tenure must be between 1 and 40 years.')
    }

    const n = Math.round(years * 12)
    const r = R_annual / 1200 // monthly interest rate decimal

    let rawEmi = 0
    if (r === 0) {
      rawEmi = P / n
    } else {
      const compoundFactor = Math.pow(1 + r, n)
      rawEmi = (P * r * compoundFactor) / (compoundFactor - 1)
    }

    const roundedEmi = Math.round(rawEmi)
    const totalRepayment = roundedEmi * n
    const totalInterest = Math.max(0, totalRepayment - P)
    const interestToPrincipalRatio = P > 0 ? (totalInterest / P) * 100 : 0

    // Generate first 12 months amortization schedule preview
    const schedule = []
    let balance = P
    for (let month = 1; month <= Math.min(12, n); month++) {
      const interestComponent = balance * r
      const principalComponent = roundedEmi - interestComponent
      balance = Math.max(0, balance - principalComponent)
      schedule.push({
        month,
        emi: roundedEmi,
        principalPaid: Math.round(principalComponent),
        interestPaid: Math.round(interestComponent),
        remainingBalance: Math.round(balance)
      })
    }

    return {
      principal: P,
      annualRate: R_annual,
      tenureYears: years,
      totalMonths: n,
      monthlyEmi: roundedEmi,
      totalRepayment,
      totalInterest,
      interestPercentage: Math.round(interestToPrincipalRatio * 10) / 10,
      amortizationPreview: schedule,
      formulaExplanation: 'EMI = [P x r x (1+r)^n] / [(1+r)^n - 1], where P is Principal, r is Monthly Rate (Annual / 1200), and n is Total Months.',
      disclaimer: 'This calculation is for financial education. Exact bank EMIs may differ slightly due to processing fees, GST on charges, and calendar day conventions.'
    }
  }

  // Debt-to-Income (DTI) and Loan Affordability
  evaluateAffordability({ monthlyIncome, existingEmis = 0, proposedEmi = 0, annualRate = 10, tenureYears = 5 }) {
    const income = Number(monthlyIncome)
    const existing = Number(existingEmis) || 0
    const proposed = Number(proposedEmi) || 0

    if (isNaN(income) || income <= 0) {
      throw new Error('Monthly income must be a valid positive number.')
    }

    const currentDti = (existing / income) * 100
    const projectedDti = ((existing + proposed) / income) * 100

    // Indian banking guideline: max recommended total EMI commitment is typically 40% - 50% of net income
    const maxSafeEmiBudget = Math.max(0, income * 0.40 - existing)
    
    // Estimate max loan principal based on max safe EMI
    const r = (Number(annualRate) || 10) / 1200
    const n = (Number(tenureYears) || 5) * 12
    let maxAffordableLoan = 0
    if (r === 0) {
      maxAffordableLoan = maxSafeEmiBudget * n
    } else {
      const factor = Math.pow(1 + r, n)
      maxAffordableLoan = (maxSafeEmiBudget * (factor - 1)) / (r * factor)
    }

    let riskLevel = 'low'
    let assessment = ''
    if (projectedDti <= 35) {
      riskLevel = 'low'
      assessment = 'Healthy borrowing capacity. Your debt obligations are well within safe thresholds (<= 35%).'
    } else if (projectedDti <= 50) {
      riskLevel = 'medium'
      assessment = 'Moderate leverage. Additional loans will consume a significant portion of income. Ensure sufficient emergency savings.'
    } else {
      riskLevel = 'high'
      assessment = 'High financial strain risk. Debt commitments exceed 50% of your take-home income, which banks often consider high-risk for default.'
    }

    return {
      monthlyIncome: income,
      existingEmis: existing,
      proposedEmi: proposed,
      currentDtiPercent: Math.round(currentDti * 10) / 10,
      projectedDtiPercent: Math.round(projectedDti * 10) / 10,
      maxRecommendedMonthlyEmi: Math.round(maxSafeEmiBudget),
      estimatedMaxAffordablePrincipal: Math.round(maxAffordableLoan),
      riskLevel,
      assessment,
      guideline: 'Standard financial prudence recommends keeping all combined EMIs below 40% of net monthly earnings.'
    }
  }

  // Financial Stress Testing Scenarios
  stressTestLoan({ principal, annualRate, tenureYears, monthlyIncome, existingEmis = 0 }) {
    const base = this.calculateEmi({ principal, annualRate, tenureYears })
    const income = Number(monthlyIncome) || 50000
    const existing = Number(existingEmis) || 0

    // Scenario 1: Interest Rate Hike (+2.0% floating rate increase)
    const hikeRate = Number(annualRate) + 2.0
    const hikeResult = this.calculateEmi({ principal, annualRate: hikeRate, tenureYears })
    const emiDifference = hikeResult.monthlyEmi - base.monthlyEmi
    const extraLifetimeInterest = hikeResult.totalInterest - base.totalInterest

    // Scenario 2: Income Loss Shock (-25% income reduction)
    const shockedIncome = income * 0.75
    const shockedDti = ((existing + base.monthlyEmi) / shockedIncome) * 100

    return {
      baseScenario: {
        rate: annualRate,
        emi: base.monthlyEmi,
        totalInterest: base.totalInterest,
        dti: Math.round(((existing + base.monthlyEmi) / income) * 1000) / 10
      },
      rateHikeScenario: {
        newRate: hikeRate,
        newEmi: hikeResult.monthlyEmi,
        monthlyEmiIncrease: emiDifference,
        extraTotalInterest: extraLifetimeInterest,
        explanation: `If interest rates rise by 2.0%, your monthly EMI increases by ₹${emiDifference.toLocaleString('en-IN')}, costing an additional ₹${extraLifetimeInterest.toLocaleString('en-IN')} over the loan duration.`
      },
      incomeShockScenario: {
        reducedIncome: Math.round(shockedIncome),
        projectedDti: Math.round(shockedDti * 10) / 10,
        isCritical: shockedDti > 50,
        explanation: shockedDti > 50
          ? `In the event of a 25% income reduction, your debt obligations would consume ${Math.round(shockedDti)}% of income, creating severe repayment pressure.`
          : `Even with a 25% income drop, debt obligations remain at a manageable ${Math.round(shockedDti)}% of income.`
      },
      recommendation: 'Maintain a minimum emergency buffer equivalent to 3 to 6 months of combined household expenses and loan EMIs.'
    }
  }

  // Monthly Budget Planner (50/30/20 benchmark)
  calculateBudget({ monthlyIncome, actualExpenses = {} }) {
    const income = Number(monthlyIncome)
    if (isNaN(income) || income <= 0) {
      throw new Error('Please enter a valid monthly income.')
    }

    const recommendedNeeds = income * 0.50
    const recommendedWants = income * 0.30
    const recommendedSavings = income * 0.20

    const actualNeeds = Number(actualExpenses.needs) || 0
    const actualWants = Number(actualExpenses.wants) || 0
    const actualSavings = Number(actualExpenses.savings) || 0

    return {
      monthlyIncome: income,
      benchmarks: {
        needs: { targetPercent: 50, targetAmount: Math.round(recommendedNeeds), actualAmount: actualNeeds },
        wants: { targetPercent: 30, targetAmount: Math.round(recommendedWants), actualAmount: actualWants },
        savings: { targetPercent: 20, targetAmount: Math.round(recommendedSavings), actualAmount: actualSavings }
      },
      ruleSummary: 'The 50/30/20 guideline allocates 50% for essential needs (rent, bills, groceries), 30% for personal wants, and 20% for emergency funds and long-term savings.'
    }
  }
}

export const advisoryAgent = new FinancialAdvisoryAgent()
