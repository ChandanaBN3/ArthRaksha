// Statistical helper functions: Median and Median Absolute Deviation (MAD)
function getMedian(numbers) {
  if (!numbers || numbers.length === 0) return 0
  const sorted = [...numbers].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

function getMedianAbsoluteDeviation(numbers, median) {
  if (!numbers || numbers.length === 0) return 0
  const deviations = numbers.map(x => Math.abs(x - median))
  return getMedian(deviations)
}

export class TransactionMonitoringAgent {
  constructor() {
    this.name = 'Transaction Monitoring Agent'
  }

  // Parse CSV text with robust delimiter and quotation handling
  parseCsv(csvText) {
    if (!csvText || typeof csvText !== 'string' || !csvText.trim()) {
      throw new Error('CSV file content is empty or unreadable.')
    }

    const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    if (lines.length < 2) {
      throw new Error('CSV must contain a header row and at least one transaction row.')
    }

    // Split CSV line respecting double quotes
    function parseCsvLine(line) {
      const result = []
      let current = ''
      let insideQuotes = false

      for (let i = 0; i < line.length; i++) {
        const char = line[i]
        if (char === '"') {
          insideQuotes = !insideQuotes
        } else if (char === ',' && !insideQuotes) {
          result.push(current.trim().replace(/^"|"$/g, ''))
          current = ''
        } else {
          current += char
        }
      }
      result.push(current.trim().replace(/^"|"$/g, ''))
      return result
    }

    const header = parseCsvLine(lines[0]).map(h => h.toLowerCase())

    // Locate column indices flexibly
    const dateIdx = header.findIndex(h => /\bdate\b|txn\s*date|value\s*date/i.test(h))
    const descIdx = header.findIndex(h => /narration|description|particulars|payee|details/i.test(h))
    const debitIdx = header.findIndex(h => /\bdebit\b|\bwithdrawal\b|\bdr\b|amount\s*spent/i.test(h))
    const creditIdx = header.findIndex(h => /\bcredit\b|\bdeposit\b|\bcr\b|amount\s*received/i.test(h))
    const amountIdx = header.findIndex(h => /^amount$/i.test(h))
    const typeIdx = header.findIndex(h => /^type$|cr\/dr/i.test(h))

    if (dateIdx === -1 || descIdx === -1 || (debitIdx === -1 && amountIdx === -1)) {
      throw new Error(
        'Could not identify required columns. Expected headers such as: Date, Description/Narration, Debit/Withdrawal or Amount.'
      )
    }

    const parsedTransactions = []

    for (let i = 1; i < lines.length; i++) {
      const cells = parseCsvLine(lines[i])
      if (cells.length <= Math.max(dateIdx, descIdx)) continue

      const rawDate = cells[dateIdx] || 'Unknown Date'
      const description = cells[descIdx] || 'Unlabeled Transaction'
      
      let amount = 0
      let type = 'debit'

      if (debitIdx !== -1 && creditIdx !== -1) {
        const debitVal = parseFloat((cells[debitIdx] || '').replace(/[^\d.-]/g, ''))
        const creditVal = parseFloat((cells[creditIdx] || '').replace(/[^\d.-]/g, ''))

        if (!isNaN(debitVal) && debitVal > 0) {
          amount = debitVal
          type = 'debit'
        } else if (!isNaN(creditVal) && creditVal > 0) {
          amount = creditVal
          type = 'credit'
        } else if (amountIdx !== -1) {
          const rawAmt = parseFloat((cells[amountIdx] || '').replace(/[^\d.-]/g, ''))
          amount = isNaN(rawAmt) ? 0 : Math.abs(rawAmt)
          type = rawAmt < 0 ? 'debit' : 'credit'
        }
      } else if (amountIdx !== -1) {
        const rawAmt = parseFloat((cells[amountIdx] || '').replace(/[^\d.-]/g, ''))
        amount = isNaN(rawAmt) ? 0 : Math.abs(rawAmt)
        
        if (typeIdx !== -1) {
          const rawType = (cells[typeIdx] || '').toLowerCase()
          type = rawType.includes('cr') || rawType.includes('deposit') ? 'credit' : 'debit'
        } else {
          type = cells[amountIdx]?.includes('-') ? 'debit' : 'debit'
        }
      }

      if (amount <= 0) continue

      // Categorize heuristically
      const category = this.categorizePayee(description)
      const initials = description.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || 'TX'
      
      const colors = ['mint', 'blue', 'purple', 'orange']
      const color = colors[Math.abs(description.charCodeAt(0) || 0) % colors.length]

      parsedTransactions.push({
        id: i,
        date: rawDate,
        description,
        category,
        amount,
        type,
        status: 'Completed',
        initials,
        color
      })
    }

    if (parsedTransactions.length === 0) {
      throw new Error('No valid financial transactions could be parsed from the provided rows.')
    }

    return parsedTransactions
  }

  categorizePayee(description) {
    const d = description.toLowerCase()
    if (/salary|bonus|dividend|interest|credit\s*from/i.test(d)) return 'Income'
    if (/mart|grocer|fresh|supermarket|bigbasket|blinkit|zepto|swiggy\s*instamart/i.test(d)) return 'Groceries'
    if (/restaurant|cafe|coffee|zomato|swiggy|mcdonald|starbucks|pizza/i.test(d)) return 'Food & Dining'
    if (/uber|ola|rapido|metro|fuel|petrol|shell|indian\s*oil|transport/i.test(d)) return 'Transport'
    if (/amazon|flipkart|myntra|retail|shopping|clothing|store/i.test(d)) return 'Shopping'
    if (/bescom|electricity|water|broadband|airtel|jio|bill|utility|gas/i.test(d)) return 'Utilities'
    if (/pharmacy|hospital|apollo|medplus|doctor|health/i.test(d)) return 'Healthcare'
    if (/upi|paytm|phonepe|gpay|razorpay|cred|transfer/i.test(d)) return 'Digital Transfer'
    return 'General'
  }

  // Calculate Robust Baseline
  computeBaseline(transactions) {
    const debits = transactions.filter(t => t.type === 'debit')
    const debitAmounts = debits.map(t => t.amount)

    const medianDebit = getMedian(debitAmounts)
    const mad = getMedianAbsoluteDeviation(debitAmounts, medianDebit)
    
    // Category Breakdown
    const categoryTotals = {}
    for (const t of debits) {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount
    }

    const totalSpent = debitAmounts.reduce((acc, curr) => acc + curr, 0)
    const totalCredits = transactions
      .filter(t => t.type === 'credit')
      .reduce((acc, curr) => acc + curr, 0)

    return {
      transactionCount: transactions.length,
      debitCount: debits.length,
      totalSpent,
      totalCredits,
      medianDebit: Math.round(medianDebit),
      mad: Math.round(mad),
      upperThreshold: Math.round(medianDebit + (mad > 0 ? 3.5 * mad : 2.5 * medianDebit)),
      categoryBreakdown: categoryTotals
    }
  }

  // Detect statistical and behavioral anomalies
  analyzeTransactions(transactions) {
    const baseline = this.computeBaseline(transactions)
    const evaluated = []
    const alertsGenerated = []

    // Helper map for duplicate/repeated detection
    const payeeHistory = new Map()

    for (let idx = 0; idx < transactions.length; idx++) {
      const tx = { ...transactions[idx] }
      let isAnomaly = false
      const reasons = []

      if (tx.type === 'debit') {
        // Rule 1: High-value statistical outlier (Median + 3.5 MAD or significant single-debit outlier)
        if ((baseline.debitCount >= 5 && tx.amount > baseline.upperThreshold && tx.amount > 2000) || (baseline.debitCount < 5 && tx.amount > 10000)) {
          isAnomaly = true
          reasons.push(`Amount ₹${tx.amount.toLocaleString('en-IN')} is unusually high compared to typical debit baseline.`)
        }

        // Rule 2: Rapid repeat transactions (same payee and identical amount within recent rows)
        const payeeKey = `${tx.description.toLowerCase().trim()}_${tx.amount}`
        if (payeeHistory.has(payeeKey)) {
          const prevIdx = payeeHistory.get(payeeKey)
          if (idx - prevIdx <= 3) {
            isAnomaly = true
            reasons.push(`Repeated identical debit of ₹${tx.amount.toLocaleString('en-IN')} to "${tx.description}" detected in close succession. Check for duplicate billing.`)
          }
        }
        payeeHistory.set(payeeKey, idx)

        // Rule 3: Unfamiliar online payment with elevated amount
        if (/unregistered|unknown|express\s*pay|intl|crypto|gaming/i.test(tx.description) && tx.amount > 1500) {
          isAnomaly = true
          reasons.push('Unfamiliar or unclassified merchant with elevated debit amount.')
        }
      }

      if (isAnomaly) {
        tx.status = 'Review'
        tx.anomaly_flag = 1
        tx.anomaly_reason = reasons.join(' ')

        alertsGenerated.push({
          title: `Unusual activity detected: ₹${tx.amount.toLocaleString('en-IN')}`,
          subtitle: `${tx.description} (${tx.category})`,
          risk_level: tx.amount > 10000 ? 'high' : 'medium',
          status: 'needs_review',
          reasons,
          transaction_id: tx.id
        })
      } else {
        tx.status = tx.status || 'Completed'
        tx.anomaly_flag = 0
        tx.anomaly_reason = null
      }

      evaluated.push(tx)
    }

    return {
      baseline,
      transactions: evaluated,
      alerts: alertsGenerated,
      summary: {
        totalEvaluated: evaluated.length,
        anomaliesCount: alertsGenerated.length,
        explanation: alertsGenerated.length > 0
          ? `${alertsGenerated.length} transaction(s) flagged as 'Needs review' based on baseline deviation and pattern heuristics. Note: Unusual activity is not proof of fraud.`
          : 'All analyzed transactions align within typical baseline distribution patterns.'
      }
    }
  }
}

export const transactionAgent = new TransactionMonitoringAgent()
