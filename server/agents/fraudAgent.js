import { ragRetriever } from '../rag/retriever.js'

export class FraudAnalysisAgent {
  constructor() {
    this.name = 'Fraud Analysis Agent'
  }

  analyze(inputText) {
    if (!inputText || !inputText.trim()) {
      return {
        status: 'error',
        riskCategory: 'Cannot determine',
        riskScore: 0,
        explanation: 'No content was provided for analysis. Please paste an SMS, message, offer, or payment request.',
        warningSigns: [],
        recommendations: ['Provide the text of the message or payment request you wish to examine.'],
        officialSources: [],
        disclaimer: 'This heuristic tool checks for common deception patterns. It is not a guarantee of safety or fraud prevention.'
      }
    }

    const text = inputText.trim()
    const lower = text.toLowerCase()

    // If input is too short or lacks sufficient context to evaluate
    const hasFinancialOrTechKeywords = /\b(bank|account|bill|loan|emi|otp|pin|cvv|upi|pay|money|credit|debit|rupee|rs|inr|cashback|prize|lottery|invest|profit|telegram|apk|card|kyc|sim)\b/i.test(text)

    if (text.length < 15 || (!hasFinancialOrTechKeywords && text.length < 35)) {
      return {
        status: 'incomplete',
        riskCategory: 'Cannot determine',
        riskScore: 0,
        explanation: 'The provided text is too brief or contains no financial, banking, or transactional context to evaluate reliably.',
        warningSigns: [],
        recommendations: ['Paste the complete message or offer details, including sender information and links if available.'],
        officialSources: [],
        disclaimer: 'Heuristic pattern evaluation requires sufficient message context.'
      }
    }

    const detectedIndicators = []
    let scoreAccumulator = 0

    // 1. Urgency and Threats
    const urgencyPatterns = [
      { regex: /(immediately|urgent|within\s+\d+\s*(hours|hrs|minutes|mins)|today\s*itself|before\s*\d+\s*(pm|am)|last\s*warning)/i, weight: 20, name: 'Urgent deadline pressure', desc: 'Demands action within tight deadlines to create panic and bypass rational checks.' },
      { regex: /(will\s*be\s*blocked|account\s*suspended|electricity\s*(cut|bill|disconnect)|power\s*(cut|off|disconnect)|sim\s*block|deactivated|court\s*order|police\s*case|arrest)/i, weight: 25, name: 'Fear and punitive threats', desc: 'Threatens suspension of essential services (electricity, bank account, SIM card) or legal penalties.' }
    ]

    for (const pat of urgencyPatterns) {
      if (pat.regex.test(text)) {
        detectedIndicators.push({ name: pat.name, description: pat.desc, severity: 'high' })
        scoreAccumulator += pat.weight
      }
    }

    // 2. Sensitive Credential Requests (OTP, PIN, Password, CVV)
    const credentialPatterns = [
      { regex: /\b(otp|one\s*time\s*password|upi\s*pin|atm\s*pin|cvv|password|secret\s*code)\b/i, weight: 35, name: 'Request for sensitive financial credentials', desc: 'Legitimate banks and government departments NEVER ask you to disclose OTPs, PINs, or passwords.' },
      { regex: /(share\s*otp|forward\s*sms|send\s*pin|enter\s*pin\s*to\s*receive)/i, weight: 35, name: 'Direct prompt to share or enter security credentials', desc: 'Prompts to input or share OTP/PIN, often falsely disguised as a prerequisite to receive funds or refunds.' }
    ]

    for (const pat of credentialPatterns) {
      if (pat.regex.test(text)) {
        detectedIndicators.push({ name: pat.name, description: pat.desc, severity: 'critical' })
        scoreAccumulator += pat.weight
      }
    }

    // 3. Remote Access & APK Installation
    const remoteAppPatterns = [
      { regex: /\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*share|airdroid)\b/i, weight: 35, name: 'Remote access software solicitation', desc: 'Criminals use screen-sharing apps to view your screen, capture passwords, and steal OTPs in real time.' },
      { regex: /(\bapk\b|\.apk\b|install\s*app|download\s*file\s*from\s*link|update\s*apk|sideload)/i, weight: 30, name: 'Unverified APK sideloading request', desc: 'Urges downloading application packages outside official stores (Google Play), commonly housing banking Trojans.' }
    ]

    for (const pat of remoteAppPatterns) {
      if (pat.regex.test(text)) {
        detectedIndicators.push({ name: pat.name, description: pat.desc, severity: 'critical' })
        scoreAccumulator += pat.weight
      }
    }

    // 4. Impersonation of Regulators, Banks & Government
    const impersonationPatterns = [
      { regex: /\b(reserve\s*bank|rbi|income\s*tax|trai|customs\s*officer|cbi|cyber\s*crime\s*cell|sbi|hdfc|icici|punjab\s*national|axis\s*bank)\b/i, weight: 15, name: 'Authority / Institutional impersonation', desc: 'Uses respected institutional names to manufacture credibility.' },
      { regex: /(kyc\s*update|pan\s*link|aadhaar\s*verify|account\s*kyc\s*expired|credit\s*card\s*points)/i, weight: 20, name: 'KYC / Credential expiration pretext', desc: 'False claim that KYC has expired and must be updated via a non-official portal.' }
    ]

    for (const pat of impersonationPatterns) {
      if (pat.regex.test(text)) {
        detectedIndicators.push({ name: pat.name, description: pat.desc, severity: 'medium' })
        scoreAccumulator += pat.weight
      }
    }

    // 5. Unrealistic Financial Gains & Investment Schemes
    const investmentPatterns = [
      { regex: /(guarante(e|ed)\s*[\w\s%]*?(return|profit|income)|double\s*your\s*money|daily\s*\d+%\s*profit|zero\s*risk|no\s*risk|risk\s*free|work\s*from\s*home\s*earn|part\s*time\s*telegram|crypto\s*mining|vip\s*(stock|signals|trading|telegram))/i, weight: 35, name: 'Unrealistic or guaranteed return promises', desc: 'SEBI regulations prohibit promising guaranteed stock or crypto returns. High promised yields indicate Ponzi or task-based fraud.' },
      { regex: /(lottery|won\s*₹?\s*\d+|congratulations\s*you\s*won|claim\s*prize|kbc\s*winner)/i, weight: 30, name: 'Unsolicited prize or lottery claim', desc: 'Fabricated prizes demanding advance processing fees or credential verification.' }
    ]

    for (const pat of investmentPatterns) {
      if (pat.regex.test(text)) {
        detectedIndicators.push({ name: pat.name, description: pat.desc, severity: 'high' })
        scoreAccumulator += pat.weight
      }
    }

    // 6. Suspicious Links & Contacts
    const urlMatches = text.match(/(https?:\/\/[^\s]+|www\.[^\s]+|bit\.ly\/[^\s]+|t\.me\/[^\s]+|wa\.me\/[^\s]+|[a-zA-Z0-9-]+\.(xyz|top|ru|vip|club|apk))/gi) || []
    if (urlMatches.length > 0) {
      const suspiciousDomains = /(bit\.ly|tinyurl|t\.me|wa\.me|ngrok|\.xyz|\.top|\.ru|\.vip|\.club|sbi-.*|hdfc-.*|kyc-.*|update-.*)/i
      const hasSuspiciousDomain = urlMatches.some(u => suspiciousDomains.test(u))
      
      if (hasSuspiciousDomain) {
        detectedIndicators.push({
          name: 'Suspicious or shortened destination URL',
          description: `Contains non-official or masking URL(s): ${urlMatches.join(', ')}. Do not click.`,
          severity: 'high'
        })
        scoreAccumulator += 25
      } else {
        detectedIndicators.push({
          name: 'External web link present',
          description: 'Contains a hyperlink. Always verify domain authenticity directly before typing any information.',
          severity: 'medium'
        })
        scoreAccumulator += 10
      }
    }

    // Heuristic Score normalization (capped at 98 to reinforce it is a heuristic indicator, never 100% absolute proof)
    const heuristicScore = Math.min(98, Math.max(5, scoreAccumulator))

    // Determine Risk Category
    let riskCategory = 'Cannot determine'
    if (heuristicScore >= 60) {
      riskCategory = 'Likely scam'
    } else if (heuristicScore >= 25) {
      riskCategory = 'Suspicious – verify independently'
    } else {
      riskCategory = 'No major warning signs found'
    }

    // Generate Contextual Explanation
    let explanation = ''
    if (riskCategory === 'Likely scam') {
      explanation = `This communication exhibits ${detectedIndicators.length} high-severity warning signs typical of financial fraud campaigns. It combines urgency or threats with requests for sensitive actions (credentials, app downloads, or non-official links).`
    } else if (riskCategory === 'Suspicious – verify independently') {
      explanation = `Several irregular characteristics were identified (${detectedIndicators.length} indicator(s)). While it may not conclusively match an aggressive scam script, it deviates from safe institutional communication standards.`
    } else {
      explanation = `No overt deception heuristics (such as threats, OTP solicitations, or known remote access app names) were identified in this text. However, this does NOT guarantee safety, as fraudsters constantly devise novel schemes.`
    }

    // Recommended Actions
    const recommendations = []
    if (riskCategory === 'Likely scam' || riskCategory === 'Suspicious – verify independently') {
      recommendations.push('Do NOT click on any links or download attached files or APKs.')
      recommendations.push('Never share OTPs, passwords, or your UPI PIN with anyone, including bank representatives.')
      recommendations.push('Do NOT call phone numbers supplied inside the message itself. Always lookup official bank branch numbers via your physical card or official bank website.')
      recommendations.push('If this was received via WhatsApp or SMS, report and block the sender on your phone.')
    } else {
      recommendations.push('Verify the sender identity directly through their official website or customer helpline.')
      recommendations.push('Remember that legitimate banks never require you to enter a UPI PIN to receive incoming money.')
    }

    // Retrieve Relevant Official References via RAG
    const ragQuery = detectedIndicators.map(i => i.name).join(' ') || text.slice(0, 80)
    const ragResult = ragRetriever.search(ragQuery, 2)
    const officialSources = ragResult.matches.map(m => ({
      source: m.source,
      title: m.title,
      reference: m.reference,
      officialUrl: m.officialUrl
    }))

    return {
      status: 'success',
      riskCategory,
      riskScore: heuristicScore,
      scoreExplanation: 'This risk score (out of 100) is a deterministic pattern heuristic, NOT a statistical probability of guilt or innocence.',
      indicatorsFound: detectedIndicators,
      explanation,
      recommendations,
      officialSources,
      disclaimer: 'ArthRaksha is an educational safety tool. Never consider a message safe solely because no warning signs were flagged.'
    }
  }
}

export const fraudAgent = new FraudAnalysisAgent()
