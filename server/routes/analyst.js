import express from 'express'
import { db } from '../db/database.js'

const router = express.Router()

// GET analyst alerts queue
router.get('/alerts', (req, res) => {
  try {
    const { status = '' } = req.query
    let query = 'SELECT * FROM alerts'
    const params = []

    if (status) {
      query += ' WHERE status = ?'
      params.push(status)
    }

    query += ' ORDER BY id DESC'
    const alerts = db.prepare(query).all(...params)

    // Parse JSON details
    const formatted = alerts.map(a => ({
      ...a,
      details: a.details_json ? JSON.parse(a.details_json) : null
    }))

    const counts = {
      total: db.prepare('SELECT COUNT(*) as count FROM alerts').get()?.count || 0,
      needs_review: db.prepare("SELECT COUNT(*) as count FROM alerts WHERE status = 'needs_review'").get()?.count || 0,
      under_investigation: db.prepare("SELECT COUNT(*) as count FROM alerts WHERE status = 'under_investigation'").get()?.count || 0,
      dismissed: db.prepare("SELECT COUNT(*) as count FROM alerts WHERE status = 'dismissed'").get()?.count || 0,
      confirmed_fraud: db.prepare("SELECT COUNT(*) as count FROM alerts WHERE status = 'confirmed_fraud'").get()?.count || 0
    }

    res.json({
      success: true,
      data: {
        alerts: formatted,
        counts
      }
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// POST disposition decision
router.post('/disposition', (req, res) => {
  try {
    const { alertId, status, analystNotes } = req.body
    if (!alertId || !status) {
      return res.status(400).json({ success: false, error: 'Alert ID and disposition status are required.' })
    }

    const validStatuses = ['needs_review', 'under_investigation', 'dismissed', 'confirmed_fraud']
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` })
    }

    const idNum = Number(alertId)
    const stmt = db.prepare(`
      UPDATE alerts
      SET status = ?, analyst_notes = COALESCE(?, analyst_notes), updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `)
    stmt.run(status, analystNotes || null, idNum)

    const updated = db.prepare('SELECT * FROM alerts WHERE id = ?').get(idNum)
    res.json({ success: true, data: updated })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// GET agent audit logs
router.get('/audit-logs', (req, res) => {
  try {
    const limit = parseInt(req.query.limit, 10) || 20
    const logs = db.prepare(`SELECT * FROM agent_audit_logs ORDER BY id DESC LIMIT ?`).all(limit)
    res.json({
      success: true,
      data: logs
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

export default router
