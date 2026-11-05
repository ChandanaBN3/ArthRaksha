import express from 'express'
import { coordinatorAgent } from '../agents/coordinator.js'
import { transactionAgent } from '../agents/transactionAgent.js'
import { db } from '../db/database.js'

const router = express.Router()

// GET list of transactions with optional search
router.get('/', (req, res) => {
  try {
    const { search = '', category = '', status = '' } = req.query
    
    let query = 'SELECT * FROM transactions WHERE 1=1'
    const params = []

    if (search.trim()) {
      query += ' AND (description LIKE ? OR category LIKE ?)'
      params.push(`%${search.trim()}%`, `%${search.trim()}%`)
    }
    if (category.trim()) {
      query += ' AND category = ?'
      params.push(category.trim())
    }
    if (status.trim()) {
      query += ' AND status = ?'
      params.push(status.trim())
    }

    query += ' ORDER BY id DESC'

    const transactions = db.prepare(query).all(...params)
    const baseline = transactionAgent.computeBaseline(transactions)

    res.json({
      success: true,
      data: {
        transactions,
        baseline
      }
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// POST upload CSV content
router.post('/upload', async (req, res) => {
  try {
    const { csvContent, filename } = req.body
    if (!csvContent || typeof csvContent !== 'string') {
      return res.status(400).json({ success: false, error: 'CSV content is missing or invalid.' })
    }

    // Step 1: Parse CSV
    const parsed = transactionAgent.parseCsv(csvContent)

    // Step 2: Route through coordinator workflow
    const orchestration = await coordinatorAgent.execute({
      userRequest: `Evaluate statement containing ${parsed.length} transactions from file: ${filename || 'statement.csv'}`,
      context: {
        explicitWorkflow: 'transaction_monitoring',
        transactions: parsed
      }
    })

    const { baseline, transactions: analyzedTx, alerts } = orchestration.result

    // Step 3: Persist newly analyzed transactions into SQLite
    const insertTx = db.prepare(`
      INSERT INTO transactions (date, description, category, amount, type, status, anomaly_flag, anomaly_reason, initials, color)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    for (const t of analyzedTx) {
      insertTx.run(
        t.date,
        t.description,
        t.category,
        t.amount,
        t.type,
        t.status,
        t.anomaly_flag || 0,
        t.anomaly_reason || null,
        t.initials,
        t.color
      )
    }

    // Step 4: Persist generated alerts
    const insertAlert = db.prepare(`
      INSERT INTO alerts (type, title, subtitle, risk_level, status, details_json, analyst_notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)

    for (const a of alerts) {
      insertAlert.run(
        'transaction',
        a.title,
        a.subtitle,
        a.risk_level,
        'needs_review',
        JSON.stringify(a),
        `Generated from uploaded bank statement (${filename || 'CSV'}).`
      )
    }

    res.json({
      success: true,
      data: {
        importedCount: analyzedTx.length,
        anomaliesCount: alerts.length,
        baseline,
        transactions: analyzedTx,
        alerts,
        traceId: orchestration.traceId,
        workflowSteps: orchestration.steps
      }
    })
  } catch (err) {
    res.status(400).json({ success: false, error: err.message })
  }
})

// POST reset demo transactions
router.post('/reset', (req, res) => {
  try {
    db.exec(`
      DELETE FROM transactions;
      DELETE FROM alerts WHERE type = 'transaction';
    `)

    const insertTx = db.prepare(`
      INSERT INTO transactions (date, description, category, amount, type, status, anomaly_flag, anomaly_reason, initials, color)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    const initialTransactions = [
      ['04 Nov 2026, 10:42 AM', 'FreshMart Supermarket', 'Groceries', 1840, 'debit', 'Completed', 0, null, 'FM', 'mint'],
      ['04 Nov 2026, 09:18 AM', 'Monthly Salary Credit', 'Income', 42000, 'credit', 'Completed', 0, null, 'SC', 'blue'],
      ['03 Nov 2026, 07:35 PM', 'QuickRide Mobility', 'Transport', 245, 'debit', 'Completed', 0, null, 'QR', 'purple'],
      ['03 Nov 2026, 02:12 PM', 'Express Pay Online - Unregistered', 'Online Payment', 3299, 'debit', 'Review', 1, 'Unusually high amount for unfamiliar payee in short time window', 'EP', 'orange'],
      ['02 Nov 2026, 11:20 AM', 'Café Coffee Brew', 'Food & Dining', 320, 'debit', 'Completed', 0, null, 'CC', 'mint'],
      ['01 Nov 2026, 06:15 PM', 'Electricity Bill Payment (BESCOM)', 'Utilities', 1450, 'debit', 'Completed', 0, null, 'UB', 'blue'],
      ['31 Oct 2026, 08:30 PM', 'Zomato Dining & Delivery', 'Food & Dining', 680, 'debit', 'Completed', 0, null, 'ZD', 'purple'],
      ['30 Oct 2026, 01:10 PM', 'Amazon India Marketplace', 'Shopping', 2150, 'debit', 'Completed', 0, null, 'AM', 'blue']
    ]

    for (const tx of initialTransactions) {
      insertTx.run(...tx)
    }

    res.json({ success: true, message: 'Default demo transactions successfully restored.' })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

export default router
