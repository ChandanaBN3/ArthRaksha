import { initDatabase, db } from './db/database.js'
import { fraudAgent } from './agents/fraudAgent.js'
import { transactionAgent } from './agents/transactionAgent.js'
import { advisoryAgent } from './agents/advisoryAgent.js'
import { recoveryAgent } from './agents/recoveryAgent.js'
import { ragRetriever } from './rag/retriever.js'
import { coordinatorAgent } from './agents/coordinator.js'

console.log('--- RUNNING ARTHRAKSHA BACKEND TESTS ---')

// 1. Test Database
console.log('\n[1/6] Testing Database & Seed Data...')
initDatabase()
const txCount = db.prepare('SELECT COUNT(*) as c FROM transactions').get().c
const alertsCount = db.prepare('SELECT COUNT(*) as c FROM alerts').get().c
const chkCount = db.prepare('SELECT COUNT(*) as c FROM recovery_checklist').get().c
console.log(`✓ SQLite Database initialized. Transactions: ${txCount}, Alerts: ${alertsCount}, Checklist items: ${chkCount}`)
if (txCount === 0 || alertsCount === 0 || chkCount === 0) throw new Error('Database seeding failed')

// 2. Test Fraud Agent
console.log('\n[2/6] Testing Fraud Analysis Agent...')
const scamText = 'URGENT: Your SBI bank account will be BLOCKED today. Click http://sbi-kyc-update.xyz to submit OTP and PAN immediately.'
const scamResult = fraudAgent.analyze(scamText)
console.log(`Scam test category: "${scamResult.riskCategory}", score: ${scamResult.riskScore}/100, indicators: ${scamResult.indicatorsFound.length}`)
if (scamResult.riskCategory !== 'Likely scam') throw new Error(`Expected Likely scam, got ${scamResult.riskCategory}`)

const genuineText = 'Dear customer, your statement for October 2026 is ready. Log in to your netbanking portal at your convenience.'
const genuineResult = fraudAgent.analyze(genuineText)
console.log(`Normal text category: "${genuineResult.riskCategory}", score: ${genuineResult.riskScore}/100`)
if (genuineResult.riskCategory === 'Safe') throw new Error('System must never claim Safe!')

const uncertainText = 'Hello hi'
const uncertainResult = fraudAgent.analyze(uncertainText)
console.log(`Short text category: "${uncertainResult.riskCategory}"`)
if (uncertainResult.riskCategory !== 'Cannot determine') throw new Error('Short text must return Cannot determine')

// 3. Test Transaction Agent
console.log('\n[3/6] Testing Transaction Agent...')
const sampleCsv = `Date,Description,Debit,Credit
01/11/2026,FreshMart Grocery,1200,
02/11/2026,Coffee House,250,
03/11/2026,Coffee House,250,
04/11/2026,Salary Credit,,45000
05/11/2026,Unregistered International Pay,24500,
`
const parsed = transactionAgent.parseCsv(sampleCsv)
console.log(`✓ CSV Parsed: ${parsed.length} rows`)
if (parsed.length !== 5) throw new Error('CSV parsing mismatch')

const analysis = transactionAgent.analyzeTransactions(parsed)
console.log(`✓ Baseline Median: ₹${analysis.baseline.medianDebit}, Upper Threshold: ₹${analysis.baseline.upperThreshold}`)
console.log(`✓ Anomalies detected: ${analysis.alerts.length}`)
const outlier = analysis.alerts.find(a => a.subtitle.includes('Unregistered International Pay'))
if (!outlier) throw new Error('Failed to flag high-value outlier!')

// 4. Test Financial Advisory Agent
console.log('\n[4/6] Testing Financial Advisory Agent...')
// Known example: 5,00,000 at 10% for 5 years
// r = 10 / 1200 = 0.008333..., n = 60
// EMI should be ~10,624
const loanResult = advisoryAgent.calculateEmi({ principal: 500000, annualRate: 10, tenureYears: 5 })
console.log(`✓ EMI Calculation: ₹${loanResult.monthlyEmi} per month, Total Interest: ₹${loanResult.totalInterest}`)
if (loanResult.monthlyEmi < 10600 || loanResult.monthlyEmi > 10650) {
  throw new Error(`EMI calculation out of expected range: ${loanResult.monthlyEmi}`)
}

// Test DTI
const affResult = advisoryAgent.evaluateAffordability({ monthlyIncome: 60000, existingEmis: 15000, proposedEmi: 10624 })
console.log(`✓ DTI: ${affResult.projectedDtiPercent}%, Risk: ${affResult.riskLevel}`)
if (affResult.projectedDtiPercent !== 42.7) throw new Error('DTI calculation mismatch')

// 5. Test RAG Retrieval
console.log('\n[5/6] Testing RAG Retrieval & Citations...')
const ragUPI = ragRetriever.generateGroundedResponse('Can someone credit money to me if I enter my UPI PIN?')
console.log(`✓ RAG UPI Grounded: ${ragUPI.isGrounded}, Sources: ${ragUPI.sources.length}`)
if (!ragUPI.isGrounded || ragUPI.sources.length === 0) throw new Error('RAG UPI failed to match NPCI guideline')

const ragUnknown = ragRetriever.generateGroundedResponse('What is the recipe for chicken biryani?')
console.log(`✓ RAG Out of Domain Grounded: ${ragUnknown.isGrounded}`)
if (ragUnknown.isGrounded) throw new Error('Out of domain query should NOT be grounded!')

// 6. Test Agent Coordinator
console.log('\n[6/6] Testing Agent Coordinator...')
const coordResult = await coordinatorAgent.execute({
  userRequest: 'I received an SMS saying my electricity will be cut off tonight',
  context: { messageText: 'Your power bill unpaid, electricity will be disconnected tonight. Call officer 9876543210' }
})
console.log(`✓ Coordinator routed to: ${coordResult.workflow}, Time: ${coordResult.executionTimeMs}ms, Trace: ${coordResult.traceId}`)
if (coordResult.workflow !== 'fraud_analysis') throw new Error('Coordinator failed to route electricity bill scam')

console.log('\n========================================')
console.log(' ALL BACKEND & AGENT TESTS PASSED! ')
console.log('========================================\n')
