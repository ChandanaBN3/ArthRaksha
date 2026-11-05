import express from 'express'
import { coordinatorAgent } from '../agents/coordinator.js'

const router = express.Router()

router.post('/chat', async (req, res) => {
  try {
    const { message } = req.body
    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Please enter a question.' })
    }

    const orchestration = await coordinatorAgent.execute({
      userRequest: message.trim(),
      context: { explicitWorkflow: 'knowledge_retrieval' }
    })

    const ragOutput = orchestration.result

    res.json({
      success: true,
      data: {
        answer: ragOutput.answer,
        isGrounded: ragOutput.isGrounded,
        sources: ragOutput.sources || [],
        confidenceNote: ragOutput.confidenceNote,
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
