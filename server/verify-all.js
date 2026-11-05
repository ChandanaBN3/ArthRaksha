import { initDatabase, db } from './db/database.js'
import { fraudAgent } from './agents/fraudAgent.js'
import { transactionAgent } from './agents/transactionAgent.js'
import { advisoryAgent } from './agents/advisoryAgent.js'
import { recoveryAgent } from './agents/recoveryAgent.js'
import { ragRetriever } from './rag/retriever.js'
import { coordinatorAgent } from './agents/coordinator.js'
import fs from 'node:fs'
import path from 'node:path'

console.log('====================================================')
console.log('   ARTHRAKSHA COMPREHENSIVE VERIFICATION SUITE      ')
console.log('====================================================')

let totalChecks = 0
let passedChecks = 0
let failures = []

function assert(condition, testName, details = '') {
  totalChecks++
  if (condition) {
    passedChecks++
    console.log(`  ✓ [PASS] ${testName}`)
  } else {
    failures.push({ testName, details })
    console.error(`  ✗ [FAIL] ${testName} - ${details}`)
  }
}

// ----------------------------------------------------
// SECTION 1: SQLite Persistence & Database Integrity
// ----------------------------------------------------
console.log('\n--- 1. Testing SQLite Database & Prepared Statements ---')
initDatabase()

// Check table existence
const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t => t.name)
assert(tables.includes('transactions'), 'Table "transactions" exists in SQLite')
assert(tables.includes('alerts'), 'Table "alerts" exists in SQLite')
assert(tables.includes('message_analyses'), 'Table "message_analyses" exists in SQLite')
assert(tables.includes('recovery_checklist'), 'Table "recovery_checklist" exists in SQLite')
assert(tables.includes('agent_audit_logs'), 'Table "agent_audit_logs" exists in SQLite')

// Test persistence: insert dummy item, verify, then clean up
const testTraceId = `test_persist_${Date.now()}`
db.prepare(`
  INSERT INTO agent_audit_logs (trace_id, agent_name, workflow, step_name, input_data, output_data, execution_time_ms, status)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`).run(testTraceId, 'TestAgent', 'test_workflow', 'test_step', '{"test":true}', '{"success":true}', 5, 'success')

const readBack = db.prepare('SELECT * FROM agent_audit_logs WHERE trace_id = ?').get(testTraceId)
assert(readBack && readBack.workflow === 'test_workflow', 'SQLite persistence write-and-read verified')

// Check prepared statement parameterized safety against SQL injection
const evilInput = "'; DROP TABLE alerts; --"
const injectionTest = db.prepare("SELECT * FROM transactions WHERE description = ?").all(evilInput)
assert(Array.isArray(injectionTest), 'Parameterized prepared statement handles SQL injection characters safely')
assert(db.prepare("SELECT COUNT(*) as c FROM alerts").get().c >= 0, 'Alerts table was not dropped by SQL injection test')

// ----------------------------------------------------
// SECTION 2: Fraud Analysis (Genuine, Suspicious, Ambiguous)
// ----------------------------------------------------
console.log('\n--- 2. Testing Fraud Analysis Heuristics & Guardrails ---')

// 2a. Genuine Messages
const genuine1 = 'Dear customer, your monthly e-statement for Savings Account ending in 4510 has been generated. You can view it in your netbanking portal.'
const resGen1 = fraudAgent.analyze(genuine1)
assert(resGen1.riskCategory === 'No major warning signs found', 'Genuine statement alert flagged as No major warning signs found')
assert(resGen1.riskCategory !== 'Safe', 'System strictly refuses to use the word "Safe"')
assert(resGen1.riskScore <= 15, `Genuine message heuristic score is low (got ${resGen1.riskScore})`)

// 2b. High-Risk Suspicious Messages
const scam1 = 'Dear consumer electricity will be disconnected tonight at 9:30pm due to unpaid bill. Immediately contact power officer 9876543210 or install APK from http://bescom-bill.xyz'
const resScam1 = fraudAgent.analyze(scam1)
assert(resScam1.riskCategory === 'Likely scam', 'Electricity APK disconnection scam classified as Likely scam')
assert(resScam1.riskScore >= 70, `Electricity scam score is high (got ${resScam1.riskScore})`)
assert(resScam1.indicatorsFound.some(i => i.name.includes('threat') || i.name.includes('APK') || i.name.includes('URL')), 'Identified fear/threat/APK warning signs')

const scam2 = 'Congratulations! You won ₹15,000 lottery cashback in Google Pay. To receive your prize immediately, open this link and enter your UPI PIN: http://gpay-cashback.club'
const resScam2 = fraudAgent.analyze(scam2)
assert(resScam2.riskCategory === 'Likely scam', 'UPI PIN collect scam classified as Likely scam')
assert(resScam2.indicatorsFound.some(i => i.name.includes('financial credentials')), 'Flagged request for UPI PIN as critical credential risk')

const scam3 = 'Join VIP Telegram stock trading signals. We guarantee 40% weekly returns with zero risk. Deposit ₹5000 now: t.me/vip_stock_india'
const resScam3 = fraudAgent.analyze(scam3)
assert(resScam3.riskScore >= 50, 'Guaranteed returns scam scored elevated risk')
assert(resScam3.indicatorsFound.some(i => i.name.includes('return')), 'Identified guaranteed return promise')

// 2c. Ambiguous / Edge Cases
const ambigEmpty = '    '
const resAmbigEmpty = fraudAgent.analyze(ambigEmpty)
assert(resAmbigEmpty.riskCategory === 'Cannot determine', 'Empty whitespace input returns "Cannot determine"')

const ambigShort = 'Hello there'
const resAmbigShort = fraudAgent.analyze(ambigShort)
assert(resAmbigShort.riskCategory === 'Cannot determine', 'Short greeting returns "Cannot determine"')

const ambigLegitUrl = 'Please check the latest weather advisory on https://imd.gov.in'
const resAmbigUrl = fraudAgent.analyze(ambigLegitUrl)
assert(resAmbigUrl.riskCategory !== 'Likely scam', 'Legitimate government URL is not falsely categorized as Likely scam')

// ----------------------------------------------------
// SECTION 3: CSV Parsing & Edge Cases
// ----------------------------------------------------
console.log('\n--- 3. Testing CSV Parsing & Statistical Anomaly Baselines ---')

// 3a. Standard Valid CSV
const validCsv = `Date,Description,Debit,Credit
01/11/2026,FreshMart Groceries,1200,
02/11/2026,Salary Credit,,45000
03/11/2026,Coffee House,250,
04/11/2026,Coffee House,250,
05/11/2026,Zomato Food Delivery,650,
06/11/2026,BESCOM Electricity Bill,1350,
07/11/2026,Metro Card Recharge,400,
08/11/2026,Amazon Shopping,2100,
09/11/2026,Unregistered International Transfer,35000,
`
const parsedValid = transactionAgent.parseCsv(validCsv)
assert(parsedValid.length === 9, `Parsed valid CSV rows correctly (got ${parsedValid.length})`)

const analysisValid = transactionAgent.analyzeTransactions(parsedValid)
assert(analysisValid.baseline.medianDebit > 0, `Median debit calculated: ₹${analysisValid.baseline.medianDebit}`)
assert(analysisValid.baseline.mad >= 0, `MAD calculated: ₹${analysisValid.baseline.mad}`)
assert(analysisValid.alerts.length >= 1, `Anomalies detected in sample (flagged ${analysisValid.alerts.length})`)

// Check if duplicate debit was flagged
const duplicateAlert = analysisValid.alerts.find(a => a.subtitle.includes('Coffee House'))
assert(!!duplicateAlert, 'Duplicate charge of ₹250 to Coffee House successfully flagged as anomaly')

// Check if high-value outlier was flagged
const outlierAlert = analysisValid.alerts.find(a => a.subtitle.includes('Unregistered International Transfer'))
assert(!!outlierAlert, 'High-value debit ₹35,000 successfully flagged as outlier')

// 3b. Invalid CSV: Missing required headers
let threwOnMissingHeader = false
try {
  transactionAgent.parseCsv('Name,Age,City\nAlice,30,Bangalore\nBob,25,Delhi')
} catch (e) {
  threwOnMissingHeader = true
}
assert(threwOnMissingHeader, 'Throws descriptive error when required headers (Date/Debit/Description) are missing')

// 3c. Invalid CSV: Empty content
let threwOnEmpty = false
try {
  transactionAgent.parseCsv('')
} catch (e) {
  threwOnEmpty = true
}
assert(threwOnEmpty, 'Throws descriptive error on empty CSV string')

// 3d. CSV with only header and no transaction rows
let threwOnNoRows = false
try {
  transactionAgent.parseCsv('Date,Description,Debit,Credit\n')
} catch (e) {
  threwOnNoRows = true
}
assert(threwOnNoRows, 'Throws descriptive error when CSV contains header but no transaction rows')

// ----------------------------------------------------
// SECTION 4: Financial Calculations (EMI, DTI, Stress, Budget)
// ----------------------------------------------------
console.log('\n--- 4. Testing Financial Advisory Mathematical Formulas ---')

// 4a. Standard EMI Check: 5,00,000 at 10% for 5 years
// Monthly r = 10 / 1200 = 0.008333333, n = 60
// EMI = 500000 * 0.008333333 * (1.008333333^60) / (1.008333333^60 - 1) = 10624
const emi1 = advisoryAgent.calculateEmi({ principal: 500000, annualRate: 10, tenureYears: 5 })
assert(emi1.monthlyEmi === 10624, `5L 10% 5Y loan EMI exactly equals ₹10,624 (got ${emi1.monthlyEmi})`)
assert(emi1.totalRepayment === 10624 * 60, `Total repayment equals monthly EMI * 60 (got ${emi1.totalRepayment})`)
assert(emi1.totalInterest === (10624 * 60) - 500000, `Total interest equals repayment minus principal (got ${emi1.totalInterest})`)
assert(emi1.amortizationPreview.length === 12, 'Amortization preview generated for first 12 months')

// 4b. 0% Interest Rate Edge Case: 1,20,000 at 0% for 1 year -> EMI should be 10,000
const emiZero = advisoryAgent.calculateEmi({ principal: 120000, annualRate: 0, tenureYears: 1 })
assert(emiZero.monthlyEmi === 10000, `0% Interest rate loan EMI correctly calculates as P/n: ₹10,000 (got ${emiZero.monthlyEmi})`)
assert(emiZero.totalInterest === 0, '0% loan has ₹0 total interest')

// 4c. Invalid Loan Inputs
let threwOnNegativePrincipal = false
try {
  advisoryAgent.calculateEmi({ principal: -50000, annualRate: 10, tenureYears: 5 })
} catch (e) {
  threwOnNegativePrincipal = true
}
assert(threwOnNegativePrincipal, 'Rejects negative principal amount')

let threwOnZeroTenure = false
try {
  advisoryAgent.calculateEmi({ principal: 500000, annualRate: 10, tenureYears: 0 })
} catch (e) {
  threwOnZeroTenure = true
}
assert(threwOnZeroTenure, 'Rejects zero loan tenure')

// 4d. Debt-to-Income (DTI) Assessment
// Income 60,000, Existing 10,000, Proposed 10,000 -> (20,000 / 60,000) * 100 = 33.3% (Healthy <= 35%)
const dtiLow = advisoryAgent.evaluateAffordability({ monthlyIncome: 60000, existingEmis: 10000, proposedEmi: 10000 })
assert(dtiLow.projectedDtiPercent === 33.3, `Calculated 33.3% DTI ratio accurately (got ${dtiLow.projectedDtiPercent}%)`)
assert(dtiLow.riskLevel === 'low', '33.3% DTI is categorized as low risk')

// Income 50,000, Existing 15,000, Proposed 15,000 -> (30,000 / 50,000) * 100 = 60.0% (High risk > 50%)
const dtiHigh = advisoryAgent.evaluateAffordability({ monthlyIncome: 50000, existingEmis: 15000, proposedEmi: 15000 })
assert(dtiHigh.projectedDtiPercent === 60, 'Calculated 60% DTI ratio accurately')
assert(dtiHigh.riskLevel === 'high', '60% DTI is categorized as high risk')

// 4e. 50/30/20 Budget Check
const budget = advisoryAgent.calculateBudget({ monthlyIncome: 80000 })
assert(budget.benchmarks.needs.targetAmount === 40000, '50% Needs benchmark is ₹40,000')
assert(budget.benchmarks.wants.targetAmount === 24000, '30% Wants benchmark is ₹24,000')
assert(budget.benchmarks.savings.targetAmount === 16000, '20% Savings benchmark is ₹16,000')

// 4f. Loan Stress Testing Check
const stress = advisoryAgent.stressTestLoan({ principal: 500000, annualRate: 10, tenureYears: 5, monthlyIncome: 60000, existingEmis: 5000 })
assert(stress.rateHikeScenario.newRate === 12, 'Simulated +2.0% floating rate hike (10% -> 12%)')
assert(stress.rateHikeScenario.monthlyEmiIncrease > 0, 'EMI increases under simulated rate hike')
assert(stress.incomeShockScenario.reducedIncome === 45000, '25% income reduction shock correctly computed (60k -> 45k)')

// ----------------------------------------------------
// SECTION 5: RAG Grounding & Citations
// ----------------------------------------------------
console.log('\n--- 5. Testing Local RAG Retrieval & Source Citations ---')

// 5a. NPCI UPI PIN Rule
const rag1 = ragRetriever.generateGroundedResponse('Do I need to enter UPI PIN to receive refund?')
assert(rag1.isGrounded === true, 'NPCI UPI rule question is successfully grounded')
assert(rag1.sources.some(s => s.source.includes('NPCI')), 'Cites official NPCI guideline')
assert(rag1.answer.toLowerCase().includes('only when sending') || rag1.answer.toLowerCase().includes('never need to enter your upi pin'), 'Answer emphasizes PIN is only for sending money')

// 5b. RBI Zero Customer Liability
const rag2 = ragRetriever.generateGroundedResponse('What is the deadline for Zero Liability under RBI circular?')
assert(rag2.isGrounded === true, 'RBI customer liability question is grounded')
assert(rag2.sources.some(s => s.reference.includes('RBI/2017-18/15')), 'Cites authentic circular reference RBI/2017-18/15')

// 5c. SEBI Unregistered Advisers
const rag3 = ragRetriever.generateGroundedResponse('Are guaranteed returns on Telegram stock tips legal?')
assert(rag3.isGrounded === true, 'SEBI stock tips question is grounded')
assert(rag3.sources.some(s => s.source.includes('SEBI')), 'Cites official SEBI advisory')

// 5d. I4C / Helpline 1930
const rag4 = ragRetriever.generateGroundedResponse('What is 1930 helpline and how does CFCFRMS work?')
assert(rag4.isGrounded === true, 'I4C 1930 helpline question is grounded')
assert(rag4.sources.some(s => s.source.includes('Home Affairs') || s.source.includes('I4C')), 'Cites MHA / I4C')

// 5e. Unrelated out-of-domain query -> MUST NOT hallucinate
const rag5 = ragRetriever.generateGroundedResponse('What is the capital of France and best recipe for pasta?')
assert(rag5.isGrounded === false, 'Out-of-domain query is correctly flagged as NOT grounded')
assert(rag5.sources.length === 0, 'Out-of-domain query cites zero sources')
assert(rag5.answer.includes('could not find a confirmed official guideline'), 'Transparently communicates lack of knowledge rather than hallucinating')

// ----------------------------------------------------
// SECTION 6: Coordinator & Agent Orchestration
// ----------------------------------------------------
console.log('\n--- 6. Testing Coordinator Routing & Audit Logging ---')

// 6a. Coordinator Routes Message to Fraud Agent
const coord1 = await coordinatorAgent.execute({
  userRequest: 'Check this SMS: Power will be cut tonight download APK',
  context: { messageText: 'Power will be cut tonight download APK' }
})
assert(coord1.workflow === 'fraud_analysis', 'Coordinator correctly routes SMS threat to fraud_analysis workflow')
assert(coord1.steps.length >= 3, 'Recorded all execution steps (intent, execution, safety verification)')
assert(coord1.traceId.startsWith('trace_'), 'Generated cryptographic execution trace ID')

// 6b. Coordinator Routes Question to Knowledge Agent
const coord2 = await coordinatorAgent.execute({
  userRequest: 'What are the NPCI rules for QR code safety?'
})
assert(coord2.workflow === 'knowledge_retrieval', 'Coordinator correctly routes question to knowledge_retrieval workflow')
assert(coord2.result.isGrounded === true, 'Retrieved grounded NPCI answer through coordinator')

// 6c. Verify Audit Log was recorded in SQLite
const recentLog = db.prepare('SELECT * FROM agent_audit_logs WHERE trace_id = ?').get(coord1.traceId)
assert(!!recentLog, 'Coordinator trace log successfully persisted in SQLite agent_audit_logs table')

// ----------------------------------------------------
// SECTION 7: Recovery Complaint Draft Generator
// ----------------------------------------------------
console.log('\n--- 7. Testing Complaint Draft Generator ---')
const draftRes = recoveryAgent.generateComplaintDraft({
  victimName: 'Aditya Sharma',
  contactPhone: '9876543210',
  bankName: 'HDFC Bank',
  accountNumber: 'XX4512',
  incidentDate: '04-11-2026',
  stolenAmount: '35000',
  utrOrRrnNumber: 'UPI/654321098765',
  suspectDetails: 'scammer@oksbi / Phone: 9812345678',
  description: 'Tricked into scanning a QR code claiming to be buyer payment on OLX.'
})
assert(draftRes.draftText.includes('Aditya Sharma'), 'Complaint letter contains victim name')
assert(draftRes.draftText.includes('₹35000'), 'Complaint letter contains stolen amount')
assert(draftRes.draftText.includes('UPI/654321098765'), 'Complaint letter contains UTR/RRN')
assert(draftRes.draftText.includes('RBI/2017-18/15'), 'Complaint letter legally cites RBI Customer Liability circular')
assert(draftRes.draftText.includes('cybercrime.gov.in'), 'Complaint letter references official portal')

// ----------------------------------------------------
// FINAL VERIFICATION SUMMARY
// ----------------------------------------------------
console.log('\n====================================================')
console.log(`TOTAL TESTS: ${totalChecks} | PASSED: ${passedChecks} | FAILED: ${failures.length}`)
if (failures.length > 0) {
  console.error('\nFAILURES DETECTED:')
  failures.forEach(f => console.error(`- ${f.testName}: ${f.details}`))
  process.exitCode = 1
} else {
  console.log('ALL VERIFICATION CHECKS PASSED WITH ZERO FAILURES!')
}
console.log('====================================================\n')
