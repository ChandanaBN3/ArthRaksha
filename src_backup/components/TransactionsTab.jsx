import { useState, useEffect } from 'react'
import {
  Activity, Upload, AlertTriangle, ArrowDownLeft, ArrowUpRight,
  ShieldCheck, Search, Filter, RefreshCw, FileText, Download, CheckCircle2,
  TrendingUp, HelpCircle
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend
} from 'recharts'
import { api } from '../api.js'

const SAMPLE_CSV_CONTENT = `Date,Description,Debit,Credit
04/11/2026,FreshMart Supermarket,1840,
04/11/2026,Monthly Salary Credit,,42000
03/11/2026,QuickRide Mobility,245,
03/11/2026,Express Pay Online - Unregistered,3299,
02/11/2026,Café Coffee Brew,320,
02/11/2026,Café Coffee Brew,320,
01/11/2026,Electricity Bill BESCOM,1450,
31/10/2026,Zomato Dining & Delivery,680,
30/10/2026,Amazon Marketplace,2150,
29/10/2026,International Digital Services,24500,
`

const CATEGORY_COLORS = {
  Groceries: '#0c9587',
  'Food & Dining': '#e48d55',
  Transport: '#8973ca',
  Shopping: '#6483ce',
  Utilities: '#23ae83',
  'Online Payment': '#d88a46',
  Income: '#1b9b73',
  General: '#7d899a'
}

export default function TransactionsTab({ toast }) {
  const [transactions, setTransactions] = useState([])
  const [baseline, setBaseline] = useState(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedStatus, setSelectedStatus] = useState('')
  const [csvError, setCsvError] = useState('')
  const [uploadSuccess, setUploadSuccess] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)
      const res = await api.getTransactions({
        search,
        category: selectedCategory,
        status: selectedStatus
      })
      setTransactions(res.transactions || [])
      setBaseline(res.baseline || null)
    } catch (err) {
      console.warn('Using local fallback for transactions:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [search, selectedCategory, selectedStatus])

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    setCsvError('')
    setUploadSuccess('')
    setUploading(true)

    try {
      const reader = new FileReader()
      reader.onload = async () => {
        try {
          const content = String(reader.result)
          const result = await api.uploadCsv(content, file.name)
          setUploadSuccess(`Successfully imported ${result.importedCount} transactions. ${result.anomaliesCount} item(s) flagged for your review.`)
          toast(`Loaded ${file.name}`)
          loadData()
        } catch (err) {
          setCsvError(err.message || 'Failed to parse CSV. Please verify column headers.')
        } finally {
          setUploading(false)
        }
      }
      reader.readAsText(file)
    } catch (err) {
      setCsvError('Could not read the selected file.')
      setUploading(false)
    }
  }

  const handleLoadSampleCsv = async () => {
    setCsvError('')
    setUploadSuccess('')
    setUploading(true)
    try {
      const result = await api.uploadCsv(SAMPLE_CSV_CONTENT, 'sample_bank_statement.csv')
      setUploadSuccess(`Loaded sample statement (${result.importedCount} rows). Flagged ${result.anomaliesCount} items.`)
      toast('Sample bank statement loaded!')
      loadData()
    } catch (err) {
      setCsvError(err.message || 'Error uploading sample CSV.')
    } finally {
      setUploading(false)
    }
  }

  const handleReset = async () => {
    try {
      await api.resetTransactions()
      toast('Demo transactions reset to default state.')
      loadData()
    } catch (err) {
      toast('Reset failed.')
    }
  }

  const money = n => `₹${Math.abs(Number(n) || 0).toLocaleString('en-IN')}`

  // Prepare chart data from baseline category breakdown
  const categoryChartData = Object.entries(baseline?.categoryBreakdown || {}).map(([cat, amt]) => ({
    name: cat,
    amount: amt
  })).sort((a, b) => b.amount - a.amount)

  const reviewTransactions = transactions.filter(t => t.status === 'Review' || t.anomaly_flag === 1)

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">SPENDING & BEHAVIORAL ACTIVITY</div>
          <h1>Transaction monitor</h1>
          <p>Review bank statements, detect unusual debits with statistical Median Absolute Deviation (MAD), and spot duplicates.</p>
        </div>
        <div style={{ display: 'flex', gap: '9px', flexWrap: 'wrap' }}>
          <button className="button button-secondary" onClick={handleLoadSampleCsv} disabled={uploading}>
            <Download size={15}/> Load sample CSV
          </button>
          <label className="button button-primary upload-button">
            <Upload size={15}/> Upload bank statement CSV
            <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} hidden/>
          </label>
        </div>
      </div>

      <div className="notice-banner">
        <ShieldCheck size={20} style={{ color: '#0c9587', flexShrink: 0 }}/>
        <div>
          <strong>Privacy first: bank data stays on your machine</strong>
          <p>ArthRaksha parses statement CSVs locally and stores them in your private SQLite database. No external APIs receive your transactions.</p>
        </div>
      </div>

      {csvError && (
        <div style={{ padding: '12px 16px', background: '#ffebe6', color: '#bf2600', border: '1px solid #ffbdad', borderRadius: '8px', fontSize: '11px', marginBottom: '16px' }}>
          <AlertTriangle size={15} style={{ display: 'inline', marginRight: '6px' }}/>
          <strong>Invalid CSV:</strong> {csvError}
        </div>
      )}

      {uploadSuccess && (
        <div style={{ padding: '12px 16px', background: '#e3fcef', color: '#006644', border: '1px solid #abf5d1', borderRadius: '8px', fontSize: '11px', marginBottom: '16px' }}>
          <CheckCircle2 size={15} style={{ display: 'inline', marginRight: '6px' }}/>
          {uploadSuccess}
        </div>
      )}

      {/* Baseline Metric Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top"><span>Transactions reviewed</span><div className="stat-icon blue"><Activity size={18}/></div></div>
          <div className="stat-value">{transactions.length}</div>
          <div className="stat-change">Total in SQLite database</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Spending median</span><div className="stat-icon green"><TrendingUp size={18}/></div></div>
          <div className="stat-value">{money(baseline?.medianDebit || 0)}</div>
          <div className="stat-change">MAD variance: ±{money(baseline?.mad || 0)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Anomaly threshold</span><div className="stat-icon orange"><AlertTriangle size={18}/></div></div>
          <div className="stat-value">{money(baseline?.upperThreshold || 0)}</div>
          <div className="stat-change">Median + 3.5× MAD boundary</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Needs review</span><div className="stat-icon purple"><AlertTriangle size={18}/></div></div>
          <div className="stat-value" style={{ color: reviewTransactions.length > 0 ? '#c78139' : '#23364e' }}>
            {reviewTransactions.length}
          </div>
          <div className="stat-change">Flagged for verification</div>
        </div>
      </div>

      {/* Flagged Anomaly Explanations */}
      {reviewTransactions.length > 0 && (
        <section className="panel" style={{ marginBottom: '22px', borderLeft: '4px solid #c78139', background: '#fffcf7' }}>
          <div className="panel-heading">
            <div>
              <h3 style={{ color: '#8f4f00' }}>Unusual activity requiring review ({reviewTransactions.length})</h3>
              <p>Each alert below explains the exact mathematical or pattern rule that triggered it.</p>
            </div>
            <span className="count-badge" style={{ background: '#fff0db', color: '#8f4f00' }}>
              {reviewTransactions.length} alerts
            </span>
          </div>

          <div style={{ display: 'grid', gap: '10px' }}>
            {reviewTransactions.map((tx, idx) => (
              <div key={idx} style={{ background: '#fff', border: '1px solid #f4e3cd', padding: '12px 14px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="status-pill status-review">Needs review</span>
                    <strong style={{ fontSize: '12px', color: '#172b4d' }}>{tx.description}</strong>
                    <span style={{ fontSize: '10px', color: '#7a869a' }}>({tx.date})</span>
                  </div>
                  <p style={{ fontSize: '11px', color: '#5e6c84', margin: '4px 0 0' }}>
                    <b>Reason:</b> {tx.anomaly_reason || 'Unusually high amount compared to your spending baseline.'}
                  </p>
                </div>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#c78139' }}>
                  −{money(tx.amount)}
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '14px', fontSize: '10px', color: '#7a869a', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <HelpCircle size={14}/> Note: An unusual transaction is not automatically fraud. Legitimate one-time purchases (appliances, travel) often exceed baselines.
          </div>
        </section>
      )}

      {/* Category Spending Baseline Visualization */}
      {categoryChartData.length > 0 && (
        <section className="panel" style={{ marginBottom: '22px' }}>
          <div className="panel-heading">
            <div>
              <h3>Personal spending baseline by category</h3>
              <p>Breakdown of debits across identified merchant categories</p>
            </div>
          </div>
          <div style={{ height: '220px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: 10, bottom: 25 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6b778c' }} interval={0} angle={-15} textAnchor="end"/>
                <YAxis tick={{ fontSize: 10, fill: '#6b778c' }} tickFormatter={(val) => `₹${val}`}/>
                <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Spent']}/>
                <Bar dataKey="amount" radius={[5, 5, 0, 0]}>
                  {categoryChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name] || '#0c9587'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Search and Filters */}
      <section className="panel full-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1', minWidth: '220px' }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <Search size={15} style={{ position: 'absolute', left: '10px', top: '12px', color: '#9ba5b1' }}/>
              <input
                type="text"
                placeholder="Search transactions by payee or category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ width: '100%', height: '38px', paddingLeft: '32px', paddingRight: '12px', border: '1px solid #e3e9ef', borderRadius: '8px', fontSize: '11px', outline: 'none' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{ height: '38px', padding: '0 10px', border: '1px solid #e3e9ef', borderRadius: '8px', fontSize: '11px', color: '#4a5568', background: '#fff' }}
            >
              <option value="">All Categories</option>
              <option value="Groceries">Groceries</option>
              <option value="Food & Dining">Food & Dining</option>
              <option value="Transport">Transport</option>
              <option value="Shopping">Shopping</option>
              <option value="Utilities">Utilities</option>
              <option value="Online Payment">Online Payment</option>
              <option value="Income">Income</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              style={{ height: '38px', padding: '0 10px', border: '1px solid #e3e9ef', borderRadius: '8px', fontSize: '11px', color: '#4a5568', background: '#fff' }}
            >
              <option value="">All Statuses</option>
              <option value="Completed">Completed</option>
              <option value="Review">Needs Review</option>
            </select>

            <button className="button button-secondary" onClick={handleReset} title="Reset to initial sample">
              <RefreshCw size={14}/> Reset
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>TRANSACTION DETAILS</th>
                <th>DATE</th>
                <th>CATEGORY</th>
                <th>AMOUNT</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: '#9ba5b1' }}>
                    No transactions match the selected filters.
                  </td>
                </tr>
              ) : (
                transactions.map((t, i) => (
                  <tr key={i} style={{ background: t.status === 'Review' ? '#fffaf4' : 'transparent' }}>
                    <td>
                      <div className="transaction-name">
                        <div className={`transaction-avatar ${t.color || 'blue'}`}>{t.initials || 'TX'}</div>
                        <div>
                          <strong>{t.description}</strong>
                          {t.anomaly_reason && (
                            <span style={{ color: '#c78139', fontSize: '9px' }}>{t.anomaly_reason}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="date-cell">{t.date}</td>
                    <td>
                      <span style={{ display: 'inline-block', padding: '3px 7px', background: '#f4f5f7', borderRadius: '4px', fontSize: '9px', fontWeight: 600, color: '#42526e' }}>
                        {t.category}
                      </span>
                    </td>
                    <td className={`amount-cell ${t.type === 'credit' ? 'positive' : ''}`}>
                      {t.type === 'credit' ? '+' : '−'}{money(t.amount)}
                    </td>
                    <td>
                      <span className={`status-pill ${t.status === 'Review' ? 'status-review' : 'status-complete'}`}>
                        <i/>{t.status === 'Review' ? 'Needs review' : 'Completed'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
