import { useState, useMemo } from 'react'
import {
  IndianRupee, TrendingUp, Wallet, Activity, ShieldCheck,
  AlertTriangle, CheckCircle2, ChevronRight, HelpCircle, BarChart3,
  PieChart as PieIcon, ShieldAlert
} from 'lucide-react'
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend
} from 'recharts'
import { api } from '../api.js'

export default function AdvisorTab({ toast }) {
  const [subTab, setSubTab] = useState('emi') // 'emi', 'affordability', 'stress', 'budget'

  // EMI State
  const [loan, setLoan] = useState({ amount: '500000', rate: '10', years: '5' })

  // Affordability State
  const [afford, setAfford] = useState({
    monthlyIncome: '60000',
    existingEmis: '8000',
    proposedEmi: '10624'
  })
  const [affordResult, setAffordResult] = useState(null)

  // Stress Test State
  const [stressResult, setStressResult] = useState(null)

  // Budget State
  const [budgetIncome, setBudgetIncome] = useState('50000')
  const [budgetResult, setBudgetResult] = useState(null)

  // Exact client-side memoized calculation for immediate responsiveness
  const emiCalc = useMemo(() => {
    const P = Number(loan.amount) || 0
    const annual = Number(loan.rate) || 0
    const months = (Number(loan.years) || 0) * 12

    if (!P || !months || annual < 0) {
      return { emi: 0, totalPayable: 0, totalInterest: 0, ratio: 0 }
    }

    const r = annual / 1200
    const emi = r === 0 ? P / months : (P * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
    const totalPayable = emi * months
    const totalInterest = Math.max(0, totalPayable - P)
    const ratio = P > 0 ? (totalInterest / P) * 100 : 0

    return {
      emi: Math.round(emi),
      totalPayable: Math.round(totalPayable),
      totalInterest: Math.round(totalInterest),
      ratio: Math.round(ratio * 10) / 10
    }
  }, [loan])

  const money = n => `₹${Math.abs(Number(n) || 0).toLocaleString('en-IN')}`

  const pieData = [
    { name: 'Principal Amount', value: Number(loan.amount) || 0, color: '#0c9587' },
    { name: 'Total Interest', value: emiCalc.totalInterest, color: '#e48d55' }
  ]

  // Calculate Affordability
  const handleEvaluateAffordability = async () => {
    try {
      const data = await api.calculateAffordability({
        monthlyIncome: afford.monthlyIncome,
        existingEmis: afford.existingEmis,
        proposedEmi: afford.proposedEmi,
        annualRate: loan.rate,
        tenureYears: loan.years
      })
      setAffordResult(data)
      toast('Affordability and DTI evaluated.')
    } catch (err) {
      // Local fallback
      const income = Number(afford.monthlyIncome) || 60000
      const existing = Number(afford.existingEmis) || 0
      const proposed = Number(afford.proposedEmi) || 0
      const dti = Math.round(((existing + proposed) / income) * 1000) / 10
      setAffordResult({
        currentDtiPercent: Math.round((existing / income) * 1000) / 10,
        projectedDtiPercent: dti,
        maxRecommendedMonthlyEmi: Math.round(Math.max(0, income * 0.40 - existing)),
        riskLevel: dti <= 35 ? 'low' : dti <= 50 ? 'medium' : 'high',
        assessment: dti <= 35 ? 'Healthy borrowing capacity.' : dti <= 50 ? 'Moderate leverage. Exercise caution.' : 'High debt strain risk.'
      })
    }
  }

  // Calculate Stress Test
  const handleStressTest = async () => {
    try {
      const data = await api.runStressTest({
        principal: loan.amount,
        annualRate: loan.rate,
        tenureYears: loan.years,
        monthlyIncome: afford.monthlyIncome,
        existingEmis: afford.existingEmis
      })
      setStressResult(data)
      toast('Stress test scenarios generated.')
    } catch (err) {
      toast('Could not generate stress test.')
    }
  }

  // Calculate Budget
  const handleBudgetCalculate = async () => {
    try {
      const data = await api.calculateBudget({
        monthlyIncome: budgetIncome
      })
      setBudgetResult(data)
      toast('50/30/20 budget calculated.')
    } catch (err) {
      const inc = Number(budgetIncome) || 50000
      setBudgetResult({
        monthlyIncome: inc,
        benchmarks: {
          needs: { targetPercent: 50, targetAmount: inc * 0.5 },
          wants: { targetPercent: 30, targetAmount: inc * 0.3 },
          savings: { targetPercent: 20, targetAmount: inc * 0.2 }
        }
      })
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">FINANCIAL CLARITY & RISK ADVISORY</div>
          <h1>Financial advisor</h1>
          <p>Understand real loan costs, calculate debt-to-income (DTI) leverage, and stress-test your monthly budget.</p>
        </div>
      </div>

      {/* Sub Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #e9edf2', paddingBottom: '14px', marginBottom: '22px', overflowX: 'auto' }}>
        <button
          className={`button ${subTab === 'emi' ? 'button-primary' : 'button-secondary'}`}
          onClick={() => setSubTab('emi')}
        >
          <IndianRupee size={15}/> Loan EMI calculator
        </button>
        <button
          className={`button ${subTab === 'affordability' ? 'button-primary' : 'button-secondary'}`}
          onClick={() => {
            setSubTab('affordability')
            if (!affordResult) handleEvaluateAffordability()
          }}
        >
          <ShieldCheck size={15}/> Affordability & DTI
        </button>
        <button
          className={`button ${subTab === 'stress' ? 'button-primary' : 'button-secondary'}`}
          onClick={() => {
            setSubTab('stress')
            if (!stressResult) handleStressTest()
          }}
        >
          <Activity size={15}/> Rate & income stress test
        </button>
        <button
          className={`button ${subTab === 'budget' ? 'button-primary' : 'button-secondary'}`}
          onClick={() => {
            setSubTab('budget')
            if (!budgetResult) handleBudgetCalculate()
          }}
        >
          <Wallet size={15}/> 50/30/20 Monthly budget
        </button>
      </div>

      {/* SubTab 1: EMI Calculator */}
      {subTab === 'emi' && (
        <>
          <div className="advisor-layout">
            <section className="panel calculator-panel">
              <div className="feature-heading">
                <div className="feature-icon blue"><IndianRupee size={21}/></div>
                <div>
                  <h3>Loan parameters</h3>
                  <p>Standard reducing balance amortized calculation formula</p>
                </div>
              </div>

              <div className="form-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label className="field-label" style={{ margin: 0 }}>LOAN PRINCIPAL AMOUNT (₹)</label>
                  <strong style={{ fontSize: '11px', color: '#172b4d' }}>{money(loan.amount)}</strong>
                </div>
                <input
                  type="number"
                  min="10000"
                  step="10000"
                  value={loan.amount}
                  onChange={e => setLoan(old => ({ ...old, amount: e.target.value }))}
                />
                <input
                  type="range"
                  min="50000"
                  max="5000000"
                  step="25000"
                  value={loan.amount}
                  onChange={e => setLoan(old => ({ ...old, amount: e.target.value }))}
                  style={{ width: '100%', marginTop: '6px' }}
                />
              </div>

              <div className="form-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label className="field-label" style={{ margin: 0 }}>ANNUAL INTEREST RATE (% P.A.)</label>
                  <strong style={{ fontSize: '11px', color: '#172b4d' }}>{loan.rate}%</strong>
                </div>
                <input
                  type="number"
                  min="0.1"
                  max="36"
                  step="0.1"
                  value={loan.rate}
                  onChange={e => setLoan(old => ({ ...old, rate: e.target.value }))}
                />
                <input
                  type="range"
                  min="5"
                  max="24"
                  step="0.25"
                  value={loan.rate}
                  onChange={e => setLoan(old => ({ ...old, rate: e.target.value }))}
                  style={{ width: '100%', marginTop: '6px' }}
                />
              </div>

              <div className="form-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label className="field-label" style={{ margin: 0 }}>TENURE (YEARS / MONTHS)</label>
                  <strong style={{ fontSize: '11px', color: '#172b4d' }}>{loan.years} Years ({Number(loan.years || 0) * 12} Months)</strong>
                </div>
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={loan.years}
                  onChange={e => setLoan(old => ({ ...old, years: e.target.value }))}
                />
                <input
                  type="range"
                  min="1"
                  max="30"
                  step="1"
                  value={loan.years}
                  onChange={e => setLoan(old => ({ ...old, years: e.target.value }))}
                  style={{ width: '100%', marginTop: '6px' }}
                />
              </div>

              <div className="calculator-foot">
                <ShieldCheck size={16}/>
                <div>Formula: <b>E = [P × r × (1+r)ⁿ] / [(1+r)ⁿ − 1]</b>. Bank processing fees & GST are excluded.</div>
              </div>
            </section>

            <section className="emi-result">
              <div className="emi-label">ESTIMATED MONTHLY PAYMENT (EMI)</div>
              <div className="emi-value">{money(emiCalc.emi)}</div>
              <div className="emi-caption">Fixed monthly installment for {loan.years} years</div>

              <div className="emi-divider"/>

              <div className="emi-row">
                <span>Principal borrowed</span>
                <strong>{money(loan.amount)}</strong>
              </div>
              <div className="emi-row">
                <span>Total interest payable</span>
                <strong style={{ color: '#fed7aa' }}>+{money(emiCalc.totalInterest)}</strong>
              </div>
              <div className="emi-row">
                <span>Total amount repayable</span>
                <strong>{money(emiCalc.totalPayable)}</strong>
              </div>
              <div className="emi-row">
                <span>Interest-to-principal ratio</span>
                <strong style={{ color: '#fed7aa' }}>{emiCalc.ratio}% of principal</strong>
              </div>

              {/* Mini Donut Chart */}
              <div style={{ height: '140px', width: '100%', marginTop: '10px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={4}>
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => money(value)}/>
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="emi-disclaimer">
                Educational tool. Does not constitute loan pre-approval or certified advice.
              </div>
            </section>
          </div>
        </>
      )}

      {/* SubTab 2: Affordability & DTI */}
      {subTab === 'affordability' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '18px' }}>
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h3>Debt-to-Income (DTI) assessment</h3>
                <p>Calculate what percentage of your monthly salary goes toward servicing debt.</p>
              </div>
            </div>

            <div className="form-field">
              <label className="field-label">NET MONTHLY TAKE-HOME INCOME (₹)</label>
              <input
                type="number"
                value={afford.monthlyIncome}
                onChange={e => setAfford(old => ({ ...old, monthlyIncome: e.target.value }))}
              />
            </div>

            <div className="form-field">
              <label className="field-label">EXISTING MONTHLY EMIS (CREDIT CARD, CAR, PERSONAL) (₹)</label>
              <input
                type="number"
                value={afford.existingEmis}
                onChange={e => setAfford(old => ({ ...old, existingEmis: e.target.value }))}
              />
            </div>

            <div className="form-field">
              <label className="field-label">PROPOSED NEW LOAN EMI (₹)</label>
              <input
                type="number"
                value={afford.proposedEmi}
                onChange={e => setAfford(old => ({ ...old, proposedEmi: e.target.value }))}
              />
            </div>

            <button className="button button-primary" onClick={handleEvaluateAffordability} style={{ marginTop: '12px' }}>
              Evaluate borrowing affordability
            </button>
          </section>

          {affordResult && (
            <section className="panel" style={{ background: affordResult.riskLevel === 'high' ? '#fff8f6' : '#f9fcfb', borderLeft: `5px solid ${affordResult.riskLevel === 'high' ? '#de350b' : '#0c9587'}` }}>
              <div className="eyebrow" style={{ color: affordResult.riskLevel === 'high' ? '#de350b' : '#0c9587' }}>
                AFFORDABILITY VERDICT
              </div>
              <h3 style={{ fontSize: '18px', color: '#172b4d', margin: '4px 0 14px' }}>
                {affordResult.projectedDtiPercent}% Total DTI Ratio
              </h3>

              <div style={{ fontSize: '11px', color: '#42526e', lineHeight: 1.6, marginBottom: '16px' }}>
                {affordResult.assessment}
              </div>

              <div style={{ display: 'grid', gap: '9px', fontSize: '11px', borderTop: '1px solid #ebecf0', paddingTop: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#7a869a' }}>Current DTI (before new loan):</span>
                  <strong>{affordResult.currentDtiPercent}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#7a869a' }}>Max recommended EMI budget (40% rule):</span>
                  <strong>{money(affordResult.maxRecommendedMonthlyEmi)} / mo</strong>
                </div>
                {affordResult.estimatedMaxAffordablePrincipal && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#7a869a' }}>Max safe loan borrowing capacity:</span>
                    <strong style={{ color: '#0c9587' }}>{money(affordResult.estimatedMaxAffordablePrincipal)}</strong>
                  </div>
                )}
              </div>

              <div className="side-tip" style={{ marginTop: '16px' }}>
                <strong>Benchmark Guidelines</strong>
                <p>• ≤ 35%: Healthy borrowing zone.<br/>• 36% - 50%: Moderate leverage.<br/>• &gt; 50%: High default vulnerability.</p>
              </div>
            </section>
          )}
        </div>
      )}

      {/* SubTab 3: Stress Testing */}
      {subTab === 'stress' && (
        <section className="panel full-panel">
          <div className="panel-heading">
            <div>
              <h3>Loan stress test scenarios</h3>
              <p>Simulating floating interest rate hikes and unexpected household income shocks</p>
            </div>
            <button className="button button-secondary" onClick={handleStressTest}>
              Re-run stress test
            </button>
          </div>

          {stressResult && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div style={{ background: '#fff9f5', border: '1px solid #fed7aa', padding: '16px', borderRadius: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#c2410c', fontWeight: 700, fontSize: '12px' }}>
                  <TrendingUp size={16}/> Scenario A: +2.0% Floating Rate Hike
                </div>
                <div style={{ fontSize: '20px', fontWeight: 800, color: '#9a3412', margin: '10px 0 4px' }}>
                  +{money(stressResult.rateHikeScenario.monthlyEmiIncrease)} / month
                </div>
                <p style={{ fontSize: '11px', color: '#7c2d12', lineHeight: 1.6 }}>
                  {stressResult.rateHikeScenario.explanation}
                </p>
                <div style={{ fontSize: '10px', color: '#9a3412', marginTop: '8px', borderTop: '1px solid #fed7aa', paddingTop: '8px' }}>
                  Total Lifetime Extra Cost: <b>+{money(stressResult.rateHikeScenario.extraTotalInterest)}</b>
                </div>
              </div>

              <div style={{ background: '#f5faff', border: '1px solid #bfdbfe', padding: '16px', borderRadius: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1d4ed8', fontWeight: 700, fontSize: '12px' }}>
                  <ShieldAlert size={16}/> Scenario B: 25% Income Shock
                </div>
                <div style={{ fontSize: '20px', fontWeight: 800, color: '#1e40af', margin: '10px 0 4px' }}>
                  {stressResult.incomeShockScenario.projectedDti}% DTI Burden
                </div>
                <p style={{ fontSize: '11px', color: '#1e3a8a', lineHeight: 1.6 }}>
                  {stressResult.incomeShockScenario.explanation}
                </p>
                <div style={{ fontSize: '10px', color: '#1e40af', marginTop: '8px', borderTop: '1px solid #bfdbfe', paddingTop: '8px' }}>
                  Buffer Guideline: <b>{stressResult.recommendation}</b>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* SubTab 4: Monthly Budget */}
      {subTab === 'budget' && (
        <section className="panel full-panel">
          <div className="panel-heading">
            <div>
              <h3>50/30/20 Monthly budget allocation</h3>
              <p>Allocate your take-home income according to proven financial health benchmarks</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end', marginBottom: '20px' }}>
            <div style={{ flex: '1', maxWidth: '300px' }}>
              <label className="field-label">NET MONTHLY TAKE-HOME (₹)</label>
              <input
                type="number"
                value={budgetIncome}
                onChange={e => setBudgetIncome(e.target.value)}
                style={{ width: '100%', height: '40px', padding: '0 12px', border: '1px solid #e3e9ef', borderRadius: '8px', fontSize: '11px' }}
              />
            </div>
            <button className="button button-primary" onClick={handleBudgetCalculate}>
              Calculate budget split
            </button>
          </div>

          {budgetResult && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '16px', borderRadius: '10px' }}>
                <span className="eyebrow" style={{ color: '#16a34a' }}>50% ALLOCATION</span>
                <h4 style={{ fontSize: '14px', margin: '4px 0', color: '#166534' }}>Essential Needs</h4>
                <div style={{ fontSize: '20px', fontWeight: 800, color: '#14532d', margin: '8px 0' }}>
                  {money(budgetResult.benchmarks.needs.targetAmount)}
                </div>
                <p style={{ fontSize: '10px', color: '#15803d', lineHeight: 1.5 }}>
                  Rent/housing, groceries, utilities, basic insurance, and required EMIs.
                </p>
              </div>

              <div style={{ background: '#fffbeb', border: '1px solid #fef3c7', padding: '16px', borderRadius: '10px' }}>
                <span className="eyebrow" style={{ color: '#d97706' }}>30% ALLOCATION</span>
                <h4 style={{ fontSize: '14px', margin: '4px 0', color: '#92400e' }}>Personal Wants</h4>
                <div style={{ fontSize: '20px', fontWeight: 800, color: '#78350f', margin: '8px 0' }}>
                  {money(budgetResult.benchmarks.wants.targetAmount)}
                </div>
                <p style={{ fontSize: '10px', color: '#b45309', lineHeight: 1.5 }}>
                  Dining out, entertainment, shopping, subscriptions, and leisure activities.
                </p>
              </div>

              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', padding: '16px', borderRadius: '10px' }}>
                <span className="eyebrow" style={{ color: '#2563eb' }}>20% ALLOCATION</span>
                <h4 style={{ fontSize: '14px', margin: '4px 0', color: '#1e40af' }}>Savings & Emergency</h4>
                <div style={{ fontSize: '20px', fontWeight: 800, color: '#1e3a8a', margin: '8px 0' }}>
                  {money(budgetResult.benchmarks.savings.targetAmount)}
                </div>
                <p style={{ fontSize: '10px', color: '#1d4ed8', lineHeight: 1.5 }}>
                  Emergency buffer fund (3-6 months), debt pre-payments, and long-term investments.
                </p>
              </div>
            </div>
          )}
        </section>
      )}
    </>
  )
}
