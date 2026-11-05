import { spawn } from 'node:child_process'

console.log('--- STARTING ARTHRAKSHA FULL-STACK E2E TEST ---')

// Start server on test port 3002
const serverProcess = spawn('node', ['server/server.js'], {
  env: { ...process.env, PORT: '3002' },
  stdio: 'pipe'
})

let serverOutput = ''
serverProcess.stdout.on('data', data => {
  serverOutput += data.toString()
})
serverProcess.stderr.on('data', data => {
  serverOutput += data.toString()
})

async function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function runTests() {
  await wait(1800) // wait for server to start
  const BASE_URL = 'http://localhost:3002/api'

  try {
    // 1. Health check
    console.log('\n[1/7] Testing GET /api/health...')
    const healthRes = await fetch(`${BASE_URL}/health`)
    const health = await healthRes.json()
    console.log('✓ Health status:', health.status, 'Features:', health.features)
    if (health.status !== 'online') throw new Error('Health check failed')

    // 2. Overview
    console.log('\n[2/7] Testing GET /api/overview...')
    const ovRes = await fetch(`${BASE_URL}/overview`)
    const overview = await ovRes.json()
    console.log('✓ Balance:', overview.data.totalBalance, 'Tx count:', overview.data.transactionCount)
    if (!overview.success) throw new Error('Overview failed')

    // 3. Check Before You Act
    console.log('\n[3/7] Testing POST /api/check (Scam analysis)...')
    const checkRes = await fetch(`${BASE_URL}/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messageText: 'Urgent: Electricity power cut tonight. Install quick APK update from http://bescom-bill.xyz' })
    })
    const checkData = await checkRes.json()
    console.log('✓ Risk Category:', checkData.data.riskCategory, 'Score:', checkData.data.riskScore, 'Trace:', checkData.data.traceId)
    if (checkData.data.riskCategory !== 'Likely scam') throw new Error('Scam check failed')

    // 4. CSV Upload & Anomaly Detection
    console.log('\n[4/7] Testing POST /api/transactions/upload (CSV Parsing & MAD Anomaly)...')
    const csvContent = `Date,Description,Debit,Credit\n01/11/2026,Grocery Mart,1500,\n02/11/2026,Salary Credit,,50000\n03/11/2026,Unfamiliar Online Service,32000,`
    const txRes = await fetch(`${BASE_URL}/transactions/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csvContent, filename: 'test_statement.csv' })
    })
    const txData = await txRes.json()
    console.log('✓ Imported:', txData.data.importedCount, 'Anomalies flagged:', txData.data.anomaliesCount)
    if (!txData.success || txData.data.importedCount !== 3) throw new Error('CSV upload failed')

    // 5. Financial Advisory (EMI)
    console.log('\n[5/7] Testing POST /api/advisor/calculate (EMI math)...')
    const advRes = await fetch(`${BASE_URL}/advisor/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ principal: 1000000, annualRate: 8.5, tenureYears: 10 })
    })
    const advData = await advRes.json()
    console.log('✓ 10L Loan EMI:', advData.data.monthlyEmi, 'Total interest:', advData.data.totalInterest)
    if (advData.data.monthlyEmi < 12300 || advData.data.monthlyEmi > 12500) throw new Error('EMI calculation mismatch')

    // 6. Grounded RAG Chat
    console.log('\n[6/7] Testing POST /api/assistant/chat (Grounded RAG retrieval)...')
    const chatRes = await fetch(`${BASE_URL}/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'What is the golden hour for calling helpline 1930?' })
    })
    const chatData = await chatRes.json()
    console.log('✓ RAG Grounded:', chatData.data.isGrounded, 'Sources cited:', chatData.data.sources.length)
    if (!chatData.data.isGrounded || chatData.data.sources.length === 0) throw new Error('RAG citation failed')

    // 7. Analyst Console & Disposition
    console.log('\n[7/7] Testing Analyst Console alerts & disposition...')
    const alertsRes = await fetch(`${BASE_URL}/analyst/alerts`)
    const alertsData = await alertsRes.json()
    console.log('✓ Total alerts in queue:', alertsData.data.alerts.length)
    const targetAlert = alertsData.data.alerts[0]
    if (targetAlert) {
      const dispRes = await fetch(`${BASE_URL}/analyst/disposition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertId: targetAlert.id, status: 'confirmed_fraud', analystNotes: 'Verified against scam pattern.' })
      })
      const dispData = await dispRes.json()
      console.log('✓ Disposition recorded for alert #', targetAlert.id, 'New status:', dispData.data.status)
    }

    console.log('\n======================================================')
    console.log(' ALL END-TO-END INTEGRATION TESTS PASSED SUCCESSFULLY! ')
    console.log('======================================================\n')
  } catch (err) {
    console.error('Test execution error:', err.message)
    console.error('Server log output:\n', serverOutput)
    process.exitCode = 1
  } finally {
    serverProcess.kill()
  }
}

runTests()
