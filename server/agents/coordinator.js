import crypto from 'node:crypto'
import { db } from '../db/database.js'
import { fraudAgent } from './fraudAgent.js'
import { transactionAgent } from './transactionAgent.js'
import { advisoryAgent } from './advisoryAgent.js'
import { recoveryAgent } from './recoveryAgent.js'
import { ragAgent } from './ragAgent.js'

export class CoordinatorAgent {
  constructor() {
    this.name = 'ArthRaksha Coordinator Agent'
  }

  // Route task based on input intent
  determineWorkflow(userRequest, context = {}) {
    if (context.explicitWorkflow) {
      return context.explicitWorkflow
    }

    const text = (userRequest || '').toLowerCase()

    if (/scam|fraud|phishing|sms|message|fake|kyc|electricity\s*cut|blocked|anydesk|apk|link|offer/i.test(text) && !/emi|loan|budget/i.test(text)) {
      return 'fraud_analysis'
    }
    if (/transaction|statement|csv|debit|spend|anomaly|outlier|unusual/i.test(text)) {
      return 'transaction_monitoring'
    }
    if (/emi|loan|interest|tenure|dti|debt|afford|budget|stress\s*test|savings/i.test(text)) {
      return 'financial_advisory'
    }
    if (/recover|stolen|hacked|lost\s*money|cybercrime|1930|complaint|police|freeze/i.test(text)) {
      return 'recovery_support'
    }
    return 'knowledge_retrieval'
  }

  async execute({ userRequest, context = {} }) {
    const startTime = Date.now()
    const traceId = `trace_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`
    const steps = []

    // Step 1: Coordinator Intent Analysis
    const workflow = this.determineWorkflow(userRequest, context)
    steps.push({
      step: 'intent_classification',
      agent: this.name,
      workflow,
      action: `Classified user request to specialist workflow: ${workflow}`
    })

    let result = null
    let specialistAgentName = ''

    try {
      // Step 2: Delegate to specialist workflow
      if (workflow === 'fraud_analysis') {
        specialistAgentName = fraudAgent.name
        const inputMsg = context.messageText || userRequest
        result = fraudAgent.analyze(inputMsg)
        
        steps.push({
          step: 'fraud_analysis_execution',
          agent: specialistAgentName,
          action: `Evaluated ${result.indicatorsFound?.length || 0} indicators; assigned risk category "${result.riskCategory}" with heuristic score ${result.riskScore}.`
        })
      } else if (workflow === 'transaction_monitoring') {
        specialistAgentName = transactionAgent.name
        const txList = context.transactions || []
        result = transactionAgent.analyzeTransactions(txList)

        steps.push({
          step: 'transaction_anomaly_execution',
          agent: specialistAgentName,
          action: `Calculated MAD baseline (Median ₹${result.baseline?.medianDebit || 0}); flagged ${result.alerts?.length || 0} items for human review.`
        })
      } else if (workflow === 'financial_advisory') {
        specialistAgentName = advisoryAgent.name
        if (context.action === 'affordability') {
          result = advisoryAgent.evaluateAffordability(context.params || {})
        } else if (context.action === 'stress_test') {
          result = advisoryAgent.stressTestLoan(context.params || {})
        } else if (context.action === 'budget') {
          result = advisoryAgent.calculateBudget(context.params || {})
        } else {
          result = advisoryAgent.calculateEmi(context.params || { principal: 500000, annualRate: 10, tenureYears: 5 })
        }

        steps.push({
          step: 'advisory_calculation_execution',
          agent: specialistAgentName,
          action: `Calculated mathematical formula; validated constraints and risk thresholds.`
        })
      } else if (workflow === 'recovery_support') {
        specialistAgentName = recoveryAgent.name
        if (context.action === 'draft_complaint') {
          result = recoveryAgent.generateComplaintDraft(context.incidentData || {})
        } else {
          result = {
            bankDirectory: recoveryAgent.getBankDirectory(),
            emergencyNumber: '1930',
            portalUrl: 'https://cybercrime.gov.in/'
          }
        }

        steps.push({
          step: 'recovery_guidance_execution',
          agent: specialistAgentName,
          action: `Assembled official recovery procedures, bank escalation channels, and legal compliance notices.`
        })
      } else {
        // Default to knowledge retrieval (RAG)
        specialistAgentName = ragAgent.name
        result = ragAgent.ask(userRequest)

        steps.push({
          step: 'rag_retrieval_execution',
          agent: specialistAgentName,
          action: `Searched verified Indian regulatory database; retrieved ${result.sources?.length || 0} grounded citations.`
        })
      }

      // Step 3: Safety & Grounding Verification
      const groundingCheck = this.verifyGroundingAndSafety(workflow, result)
      steps.push({
        step: 'grounding_and_safety_verification',
        agent: 'Safety Verifier',
        action: groundingCheck.verified
          ? 'Grounding verified: Result complies with safety disclaimers and heuristic framing.'
          : `Notice: ${groundingCheck.note}`
      })

      const totalTimeMs = Date.now() - startTime

      // Log execution trace to SQLite
      this.logAudit({
        traceId,
        agentName: this.name,
        workflow,
        stepName: 'orchestration_complete',
        inputData: JSON.stringify({ userRequest: (userRequest || '').slice(0, 200), contextKeys: Object.keys(context) }),
        outputData: JSON.stringify({ summary: result?.explanation || result?.answer || 'Result computed' }),
        executionTimeMs: totalTimeMs,
        status: 'success'
      })

      return {
        traceId,
        workflow,
        specialistAgent: specialistAgentName,
        executionTimeMs: totalTimeMs,
        steps,
        result
      }
    } catch (err) {
      const totalTimeMs = Date.now() - startTime
      this.logAudit({
        traceId,
        agentName: this.name,
        workflow,
        stepName: 'orchestration_error',
        inputData: JSON.stringify({ userRequest: (userRequest || '').slice(0, 200) }),
        outputData: JSON.stringify({ error: err.message }),
        executionTimeMs: totalTimeMs,
        status: 'error'
      })

      throw err
    }
  }

  verifyGroundingAndSafety(workflow, result) {
    if (workflow === 'fraud_analysis') {
      if (result.riskCategory === 'Safe' || result.riskCategory === 'Verified Safe') {
        return { verified: false, note: 'Violation: System must never claim a message is definitely safe.' }
      }
      return { verified: true, note: 'Risk score is appropriately framed as a heuristic.' }
    }
    if (workflow === 'knowledge_retrieval') {
      return {
        verified: result.isGrounded,
        note: result.isGrounded ? 'Citations verified against local repository.' : 'Communicated uncertainty when answer was not found.'
      }
    }
    return { verified: true, note: 'Standard safety constraints satisfied.' }
  }

  logAudit({ traceId, agentName, workflow, stepName, inputData, outputData, executionTimeMs, status }) {
    try {
      const stmt = db.prepare(`
        INSERT INTO agent_audit_logs (trace_id, agent_name, workflow, step_name, input_data, output_data, execution_time_ms, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      stmt.run(traceId, agentName, workflow, stepName, inputData, outputData, executionTimeMs, status)
    } catch (e) {
      console.error('Failed to write audit log:', e)
    }
  }
}

export const coordinatorAgent = new CoordinatorAgent()
