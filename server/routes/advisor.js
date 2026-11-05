import express from 'express'
import { coordinatorAgent } from '../agents/coordinator.js'

const router = express.Router()

// POST EMI calculation
router.post('/calculate', async (req, res) => {
  try {
    const { principal, annualRate, tenureYears } = req.body

    const orchestration = await coordinatorAgent.execute({
      userRequest: `Calculate EMI for Principal ₹${principal}, Rate ${annualRate}%, Tenure ${tenureYears} years`,
      context: {
        explicitWorkflow: 'financial_advisory',
        action: 'emi',
        params: { principal, annualRate, tenureYears }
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
    res.status(400).json({ success: false, error: err.message })
  }
})

// POST Affordability & DTI
router.post('/affordability', async (req, res) => {
  try {
    const { monthlyIncome, existingEmis, proposedEmi, annualRate, tenureYears } = req.body

    const orchestration = await coordinatorAgent.execute({
      userRequest: `Evaluate borrowing affordability for Income ₹${monthlyIncome}`,
      context: {
        explicitWorkflow: 'financial_advisory',
        action: 'affordability',
        params: { monthlyIncome, existingEmis, proposedEmi, annualRate, tenureYears }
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
    res.status(400).json({ success: false, error: err.message })
  }
})

// POST Stress Test
router.post('/stress-test', async (req, res) => {
  try {
    const { principal, annualRate, tenureYears, monthlyIncome, existingEmis } = req.body

    const orchestration = await coordinatorAgent.execute({
      userRequest: `Run loan stress testing scenarios for Loan ₹${principal}`,
      context: {
        explicitWorkflow: 'financial_advisory',
        action: 'stress_test',
        params: { principal, annualRate, tenureYears, monthlyIncome, existingEmis }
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
    res.status(400).json({ success: false, error: err.message })
  }
})

// POST Budget planner
router.post('/budget', async (req, res) => {
  try {
    const { monthlyIncome, actualExpenses } = req.body

    const orchestration = await coordinatorAgent.execute({
      userRequest: `Calculate 50/30/20 budget allocations for monthly income ₹${monthlyIncome}`,
      context: {
        explicitWorkflow: 'financial_advisory',
        action: 'budget',
        params: { monthlyIncome, actualExpenses }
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
    res.status(400).json({ success: false, error: err.message })
  }
})

export default router
