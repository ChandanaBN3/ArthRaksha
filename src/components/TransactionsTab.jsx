import { useState, useEffect } from 'react'
import { useLanguage } from '../context/LanguageContext.jsx'
import { t } from '../i18n.js'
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
  const { language } = useLanguage()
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
          setUploadSuccess(t('txImportSuccess', language, { importedCount: result.importedCount, anomaliesCount: result.anomaliesCount }))
          toast(t('txLoadedToast', language, { fileName: file.name }))
          loadData()
        } catch (err) {
          setCsvError(err.message || t('txParseFailed', language))
        } finally {
          setUploading(false)
        }
      }
      reader.readAsText(file)
    } catch (err) {
      setCsvError(t('txReadFailed', language))
      setUploading(false)
    }
  }

  const handleLoadSampleCsv = async () => {
    setCsvError('')
    setUploadSuccess('')
    setUploading(true)
    try {
      const result = await api.uploadCsv(SAMPLE_CSV_CONTENT, 'sample_bank_statement.csv')
      setUploadSuccess(t('txSampleLoaded', language, { importedCount: result.importedCount, anomaliesCount: result.anomaliesCount }))
      toast(t('sampleLoadedToast', language))
      loadData()
    } catch (err) {
      setCsvError(err.message || t('txUploadSampleError', language))
    } finally {
      setUploading(false)
    }
  }

  const handleReset = async () => {
    try {
      await api.resetTransactions()
      toast(t('txResetSuccess', language))
      loadData()
    } catch (err) {
      toast(t('txResetFailed', language))
    }
  }

  const money = n => `₹${Math.abs(Number(n) || 0).toLocaleString('en-IN')}`

  // Prepare chart data from baseline category breakdown
  const categoryChartData = Object.entries(baseline?.categoryBreakdown || {}).map(([cat, amt]) => ({
    name: cat,
    amount: amt
  })).sort((a, b) => b.amount - a.amount)

  const reviewTransactions = transactions.filter(tr => tr.status === 'Review' || tr.anomaly_flag === 1)

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">{t('txEyebrow', language)}</div>
          <h1>{t('txTitle', language)}</h1>
          <p>{t('txSub', language)}</p>
        </div>
        <div style={{ display: 'flex', gap: '9px', flexWrap: 'wrap' }}>
          <button className="button button-secondary" onClick={handleLoadSampleCsv} disabled={uploading}>
            <Download size={15}/> {t('txLoadSample', language)}
          </button>
          <label className="button button-primary upload-button">
            <Upload size={15}/> {t('txUpload', language)}
            <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} hidden/>
          </label>
        </div>
      </div>

      <div className="notice-banner">
        <ShieldCheck size={20} style={{ color: '#0c9587', flexShrink: 0 }}/>
        <div>
          <strong>{t('txPrivacyTitle', language)}</strong>
          <p>{t('txPrivacyDesc', language)}</p>
        </div>
      </div>

      {csvError && (
        <div style={{ padding: '12px 16px', background: '#ffebe6', color: '#bf2600', border: '1px solid #ffbdad', borderRadius: '8px', fontSize: '11px', marginBottom: '16px' }}>
          <AlertTriangle size={15} style={{ display: 'inline', marginRight: '6px' }}/>
          <strong>{t('txInvalidCsv', language)}</strong> {csvError}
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
          <div className="stat-top"><span>{t('txReviewed', language)}</span><div className="stat-icon blue"><Activity size={18}/></div></div>
          <div className="stat-value">{transactions.length}</div>
          <div className="stat-change">{t('txTotalInDb', language)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>{t('txSpendingMedian', language)}</span><div className="stat-icon green"><TrendingUp size={18}/></div></div>
          <div className="stat-value">{money(baseline?.medianDebit || 0)}</div>
          <div className="stat-change">{t('txMadVariance', language)}{money(baseline?.mad || 0)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>{t('txAnomalyThreshold', language)}</span><div className="stat-icon orange"><AlertTriangle size={18}/></div></div>
          <div className="stat-value">{money(baseline?.upperThreshold || 0)}</div>
          <div className="stat-change">{t('txMedianBoundary', language)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>{t('txNeedsReview', language)}</span><div className="stat-icon purple"><AlertTriangle size={18}/></div></div>
          <div className="stat-value" style={{ color: reviewTransactions.length > 0 ? '#c78139' : '#23364e' }}>
            {reviewTransactions.length}
          </div>
          <div className="stat-change">{t('txFlaggedVerification', language)}</div>
        </div>
      </div>

      {/* Flagged Anomaly Explanations */}
      {reviewTransactions.length > 0 && (
        <section className="panel" style={{ marginBottom: '22px', borderLeft: '4px solid #c78139', background: '#fffcf7' }}>
          <div className="panel-heading">
            <div>
              <h3 style={{ color: '#8f4f00' }}>{t('txUnusualReviewTitle', language, { count: reviewTransactions.length })}</h3>
              <p>{t('txUnusualReviewDesc', language)}</p>
            </div>
            <span className="count-badge" style={{ background: '#fff0db', color: '#8f4f00' }}>
              {t('txAlertsCount', language, { count: reviewTransactions.length })}
            </span>
          </div>

          <div style={{ display: 'grid', gap: '10px' }}>
            {reviewTransactions.map((tx, idx) => (
              <div key={idx} style={{ background: '#fff', border: '1px solid #f4e3cd', padding: '12px 14px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="status-pill status-review">{t('statusNeedsReview', language)}</span>
                    <strong style={{ fontSize: '12px', color: '#172b4d' }}>{tx.description}</strong>
                    <span style={{ fontSize: '10px', color: '#7a869a' }}>({tx.date})</span>
                  </div>
                  <p style={{ fontSize: '11px', color: '#5e6c84', margin: '4px 0 0' }}>
                    <b>{t('txReason', language)}</b> {tx.anomaly_reason || t('txUnusualSpend', language)}
                  </p>
                </div>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#c78139' }}>
                  −{money(tx.amount)}
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '14px', fontSize: '10px', color: '#7a869a', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <HelpCircle size={14}/> {t('txUnusualNote', language)}
          </div>
        </section>
      )}

      {/* Category Spending Baseline Visualization */}
      {categoryChartData.length > 0 && (
        <section className="panel" style={{ marginBottom: '22px' }}>
          <div className="panel-heading">
            <div>
              <h3>{t('txCategoryChartTitle', language)}</h3>
              <p>{t('txCategoryChartDesc', language)}</p>
            </div>
          </div>
          <div style={{ height: '220px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: 10, bottom: 25 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6b778c' }} interval={0} angle={-15} textAnchor="end"/>
                <YAxis tick={{ fontSize: 10, fill: '#6b778c' }} tickFormatter={(val) => `₹${val}`}/>
                <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, t('txSpent', language)]}/>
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
                placeholder={t('txSearchPlaceholder', language)}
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
              <option value="">{t('catAll', language)}</option>
              <option value="Groceries">{t('catGroceries', language)}</option>
              <option value="Food & Dining">{t('catFoodDining', language)}</option>
              <option value="Transport">{t('catTransport', language)}</option>
              <option value="Shopping">{t('catShopping', language)}</option>
              <option value="Utilities">{t('catUtilities', language)}</option>
              <option value="Online Payment">{t('catOnlinePayment', language)}</option>
              <option value="Income">{t('catIncome', language)}</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              style={{ height: '38px', padding: '0 10px', border: '1px solid #e3e9ef', borderRadius: '8px', fontSize: '11px', color: '#4a5568', background: '#fff' }}
            >
              <option value="">{t('statusAllStatuses', language)}</option>
              <option value="Completed">{t('statusCompleted', language)}</option>
              <option value="Review">{t('statusNeedsReview', language)}</option>
            </select>

            <button className="button button-secondary" onClick={handleReset} title={t('reset', language)}>
              <RefreshCw size={14}/> {t('reset', language)}
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>{t('thDetails', language)}</th>
                <th>{t('thDate', language)}</th>
                <th>{t('thCategory', language)}</th>
                <th>{t('thAmount', language)}</th>
                <th>{t('thStatus', language)}</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: '#9ba5b1' }}>
                    {t('noTransactionsMatch', language)}
                  </td>
                </tr>
              ) : (
                transactions.map((tr, i) => (
                  <tr key={i} style={{ background: tr.status === 'Review' ? '#fffaf4' : 'transparent' }}>
                    <td>
                      <div className="transaction-name">
                        <div className={`transaction-avatar ${tr.color || 'blue'}`}>{tr.initials || 'TX'}</div>
                        <div>
                          <strong>{tr.description}</strong>
                          {tr.anomaly_reason && (
                            <span style={{ color: '#c78139', fontSize: '9px' }}>{tr.anomaly_reason}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="date-cell">{tr.date}</td>
                    <td>
                      <span style={{ display: 'inline-block', padding: '3px 7px', background: '#f4f5f7', borderRadius: '4px', fontSize: '9px', fontWeight: 600, color: '#42526e' }}>
                        {tr.category}
                      </span>
                    </td>
                    <td className={`amount-cell ${tr.type === 'credit' ? 'positive' : ''}`}>
                      {tr.type === 'credit' ? '+' : '−'}{money(tr.amount)}
                    </td>
                    <td>
                      <span className={`status-pill ${tr.status === 'Review' ? 'status-review' : 'status-complete'}`}>
                        <i/>{tr.status === 'Review' ? t('statusNeedsReview', language) : t('statusCompleted', language)}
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
