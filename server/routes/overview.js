import express from 'express'
import { db } from '../db/database.js'

const router = express.Router()

router.get('/', (req, res) => {
  try {
    const txCountRow = db.prepare('SELECT COUNT(*) as count FROM transactions').get()
    const debitsRow = db.prepare("SELECT SUM(amount) as total FROM transactions WHERE type = 'debit'").get()
    const creditsRow = db.prepare("SELECT SUM(amount) as total FROM transactions WHERE type = 'credit'").get()
    const reviewCountRow = db.prepare("SELECT COUNT(*) as count FROM transactions WHERE status = 'Review'").get()
    const alertsRow = db.prepare("SELECT COUNT(*) as count FROM alerts WHERE status = 'needs_review'").get()

    const recentTx = db.prepare('SELECT * FROM transactions ORDER BY id DESC LIMIT 5').all()
    const pendingAlerts = db.prepare("SELECT * FROM alerts WHERE status = 'needs_review' ORDER BY id DESC LIMIT 5").all()

    const totalIncome = creditsRow?.total || 0
    const totalSpent = debitsRow?.total || 0
    const netBalance = 60000 + (totalIncome - totalSpent) // Starting baseline account balance

    res.json({
      success: true,
      data: {
        totalBalance: netBalance,
        totalIncome,
        totalSpent,
        transactionCount: txCountRow?.count || 0,
        itemsToReview: (reviewCountRow?.count || 0) + (alertsRow?.count || 0),
        recentTransactions: recentTx,
        alerts: pendingAlerts
      }
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

export default router
