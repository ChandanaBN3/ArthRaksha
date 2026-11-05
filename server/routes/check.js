import express from 'express'
import { coordinatorAgent } from '../agents/coordinator.js'
import { db } from '../db/database.js'

const router = express.Router()

router.post('/', async (req, res) => {
  try {
    const { messageText } = req.body
    if (!messageText || !messageText.trim()) {
      return res.status(400).json({ success: false, error: 'Please provide a message or offer to analyze.' })
    }

    const orchestration = await coordinatorAgent.execute({
      userRequest: messageText,
      context: { explicitWorkflow: 'fraud_analysis', messageText }
    })

    const analysis = orchestration.result

    // Persist analysis to SQLite
    try {
      const stmt = db.prepare(`
        INSERT INTO message_analyses (message_text, risk_category, risk_score, indicators_json, explanation, recommendations_json, sources_json)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      stmt.run(
        messageText,
        analysis.riskCategory,
        analysis.riskScore,
        JSON.stringify(analysis.indicatorsFound || []),
        analysis.explanation || '',
        JSON.stringify(analysis.recommendations || []),
        JSON.stringify(analysis.officialSources || [])
      )

      // If classified as Likely Scam or Suspicious, also register into Alerts queue
      if (analysis.riskCategory === 'Likely scam' || analysis.riskScore >= 50) {
        const alertStmt = db.prepare(`
          INSERT INTO alerts (type, title, subtitle, risk_level, status, details_json, analyst_notes)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `)
        alertStmt.run(
          'message',
          `Suspicious message analyzed (Score: ${analysis.riskScore}/100)`,
          messageText.slice(0, 70) + (messageText.length > 70 ? '...' : ''),
          analysis.riskScore >= 60 ? 'high' : 'medium',
          'needs_review',
          JSON.stringify({
            score: analysis.riskScore,
            category: analysis.riskCategory,
            indicators: analysis.indicatorsFound?.map(i => i.name)
          }),
          'Generated from user Check Before You Act analysis.'
        )
      }
    } catch (dbErr) {
      console.error('Error persisting message analysis:', dbErr)
    }

    res.json({
      success: true,
      data: {
        ...analysis,
        traceId: orchestration.traceId,
        workflowSteps: orchestration.steps,
        executionTimeMs: orchestration.executionTimeMs
      }
    })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

export default router
