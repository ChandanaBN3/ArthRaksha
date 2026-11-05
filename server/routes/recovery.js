import express from 'express'
import { coordinatorAgent } from '../agents/coordinator.js'
import { recoveryAgent } from '../agents/recoveryAgent.js'
import { db } from '../db/database.js'

const router = express.Router()

// GET checklist items and progress
router.get('/checklist', (req, res) => {
  try {
    const items = db.prepare('SELECT * FROM recovery_checklist ORDER BY priority DESC, id ASC').all()
    const banks = recoveryAgent.getBankDirectory()
    res.json({
      success: true,
      data: {
        checklist: items,
        banks,
        emergencyNumber: '1930',
        portalUrl: 'https://cybercrime.gov.in/'
      }
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// POST toggle checklist item
router.post('/checklist/toggle', (req, res) => {
  try {
    const { id, completed } = req.body
    if (!id) return res.status(400).json({ success: false, error: 'Step ID is required.' })

    const stmt = db.prepare(`
      UPDATE recovery_checklist
      SET completed = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `)
    stmt.run(completed ? 1 : 0, id)

    const updated = db.prepare('SELECT * FROM recovery_checklist WHERE id = ?').get()
    res.json({ success: true, data: updated })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

// POST generate complaint draft
router.post('/complaint-draft', async (req, res) => {
  try {
    const incidentData = req.body || {}

    const orchestration = await coordinatorAgent.execute({
      userRequest: `Draft official cybercrime complaint for victim ${incidentData.victimName || 'User'} regarding fraud of ₹${incidentData.stolenAmount || '0'}`,
      context: {
        explicitWorkflow: 'recovery_support',
        action: 'draft_complaint',
        incidentData
      }
    })

    res.json({
      success: true,
      data: {
        ...orchestration.result,
        traceId: orchestration.traceId,
        workflowSteps: orchestration.steps
      }
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

export default router
