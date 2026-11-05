import { useState, useEffect } from 'react'
import {
  ShieldCheck, AlertTriangle, ArrowDownLeft, ArrowUpRight, Wallet,
  ShieldAlert, Clock3, ChevronRight, Sparkles, Activity, IndianRupee,
  LifeBuoy, Check, RefreshCw
} from 'lucide-react'
import { api } from '../api.js'

export default function DashboardTab({ navigate, toast }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadOverview = async () => {
    try {
      setLoading(true)
      const res = await api.getOverview()
      setData(res)
    } catch (err) {
      toast('Using local demo data (Backend connection optional)')
      // Local fallback data
      setData({
        totalBalance: 84650,
        totalIncome: 42000,
        totalSpent: 18450,
        transactionCount: 8,
        itemsToReview: 2,
        recentTransactions: [
          { date: '04 Nov 2026, 10:42 AM', description: 'FreshMart Supermarket', category: 'Groceries', amount: 1840, type: 'debit', status: 'Completed', initials: 'FM', color: 'mint' },
          { date: '04 Nov 2026, 09:18 AM', description: 'Monthly Salary Credit', category: 'Income', amount: 42000, type: 'credit', status: 'Completed', initials: 'SC', color: 'blue' },
          { date: '03 Nov 2026, 07:35 PM', description: 'QuickRide Mobility', category: 'Transport', amount: 245, type: 'debit', status: 'Completed', initials: 'QR', color: 'purple' },
          { date: '03 Nov 2026, 02:12 PM', description: 'Express Pay Online', category: 'Online Payment', amount: 3299, type: 'debit', status: 'Review', initials: 'EP', color: 'orange' }
        ],
        alerts: [
          { id: 1, title: 'Unusual online payment detected', subtitle: '₹3,299 to Express Pay Online', risk_level: 'medium', status: 'needs_review' },
          { id: 2, title: 'Suspicious electricity bill SMS', subtitle: 'Demands immediate APK download', risk_level: 'high', status: 'needs_review' }
        ]
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOverview()
  }, [])

  const money = n => `₹${Math.abs(Number(n) || 0).toLocaleString('en-IN')}`

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">WEDNESDAY, 04 NOVEMBER 2026</div>
          <h1>Good afternoon, Demo User</h1>
          <p>Here is your real-time financial safety snapshot and alert overview.</p>
        </div>
        <button className="button button-secondary" onClick={loadOverview} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spin' : ''}/> Refresh overview
        </button>
      </div>

      <div className="welcome-banner">
        <div className="banner-content">
          <div className="banner-kicker"><Sparkles size={14}/> ARTHRAKSHA AI SAFETY SYSTEM</div>
          <h2>Make confident moves.<br/><span>Stay one step ahead.</span></h2>
          <p>Educational financial protection: verify suspicious SMS or payment requests, monitor transaction anomalies, and plan loan borrowing safely.</p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button className="button button-white" onClick={() => navigate('check')}>
              Check suspicious message <ChevronRight size={15}/>
            </button>
            <button className="button" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }} onClick={() => navigate('recovery')}>
              Recovery steps (1930) <LifeBuoy size={14}/>
            </button>
          </div>
        </div>
        <div className="banner-art">
          <div className="art-orbit orbit-one"/>
          <div className="art-orbit orbit-two"/>
          <div className="art-shield"><ShieldCheck size={76}/></div>
          <div className="art-chip chip-one"><Check size={14}/> Heuristic analysis</div>
          <div className="art-chip chip-two"><Activity size={14}/> MAD anomaly baselines</div>
        </div>
      </div>

      <div className="section-title-row">
        <div>
          <h2>Financial overview</h2>
          <p>Real-time statistics stored in your local SQLite database.</p>
        </div>
        <span className="period-pill"><Clock3 size={13}/> Sample dataset (Fictional demo)</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top"><span>Net balance</span><div className="stat-icon blue"><Wallet size={18}/></div></div>
          <div className="stat-value">{money(data?.totalBalance || 84650)}</div>
          <div className="stat-change">Active account baseline</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Money received</span><div className="stat-icon green"><ArrowDownLeft size={18}/></div></div>
          <div className="stat-value">{money(data?.totalIncome || 42000)}</div>
          <div className="stat-change">Total credits tracked</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Money spent</span><div className="stat-icon orange"><ArrowUpRight size={18}/></div></div>
          <div className="stat-value">{money(data?.totalSpent || 18450)}</div>
          <div className="stat-change">Across {data?.transactionCount || 8} transactions</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Items to review</span><div className="stat-icon purple"><ShieldAlert size={18}/></div></div>
          <div className="stat-value" style={{ color: (data?.itemsToReview || 0) > 0 ? '#c78139' : '#23364e' }}>
            {String(data?.itemsToReview || 0).padStart(2, '0')}
          </div>
          <div className="stat-change">Requires your verification</div>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="panel transactions-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent transactions</h3>
              <p>Latest statement activity</p>
            </div>
            <button className="text-button" onClick={() => navigate('transactions')}>
              View all & upload CSV <ChevronRight size={15}/>
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>TRANSACTION</th>
                  <th>DATE</th>
                  <th>AMOUNT</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recentTransactions || []).map((t, idx) => (
                  <tr key={idx}>
                    <td>
                      <div className="transaction-name">
                        <div className={`transaction-avatar ${t.color || 'blue'}`}>{t.initials || 'TX'}</div>
                        <div>
                          <strong>{t.description}</strong>
                          <span>{t.category}</span>
                        </div>
                      </div>
                    </td>
                    <td className="date-cell">{t.date}</td>
                    <td className={`amount-cell ${t.type === 'credit' ? 'positive' : ''}`}>
                      {t.type === 'credit' ? '+' : '−'}{money(t.amount)}
                    </td>
                    <td>
                      <span className={`status-pill ${t.status === 'Review' ? 'status-review' : 'status-complete'}`}>
                        <i/>{t.status === 'Review' ? 'Review' : 'Completed'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="table-footnote">
              <ShieldCheck size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px', color: '#0c9587' }}/>
              Notice: All sample balances and transactions displayed are synthetic demo data.
            </div>
          </div>
        </section>

        <section className="panel alerts-panel">
          <div className="panel-heading">
            <div>
              <h3>Safety alerts queue</h3>
              <p>Pending verification prompts</p>
            </div>
            <span className="count-badge">{data?.alerts?.length || 0}</span>
          </div>

          {(data?.alerts || []).length === 0 ? (
            <div style={{ padding: '25px', textAlign: 'center', color: '#7e8b9b', fontSize: '11px' }}>
              <ShieldCheck size={28} style={{ color: '#0c9587', marginBottom: '8px' }}/>
              <div>No alerts pending review.</div>
            </div>
          ) : (
            (data?.alerts || []).map((alert, i) => (
              <div className="alert-item" key={i}>
                <div className={`alert-icon ${alert.risk_level === 'high' ? 'alert-orange' : 'alert-blue'}`}>
                  <AlertTriangle size={17}/>
                </div>
                <div className="alert-copy">
                  <strong>{alert.title}</strong>
                  <p>{alert.subtitle}</p>
                  <span className={`alert-status ${alert.risk_level === 'high' ? '' : 'alert-status-blue'}`}>
                    {alert.status === 'needs_review' ? 'Needs review' : alert.status}
                  </span>
                </div>
                <button className="small-arrow" onClick={() => navigate('analyst')} title="View in Analyst Console">
                  <ChevronRight size={17}/>
                </button>
              </div>
            ))
          )}

          <div className="alert-note">
            <ShieldCheck size={15}/> Alerts are prompts to review, not definitive proof of fraud.
          </div>
        </section>
      </div>

      <div className="quick-actions">
        <div>
          <h3>What would you like to do?</h3>
          <p>Quick access to all ArthRaksha financial safety tools.</p>
        </div>
        <div className="quick-grid">
          <button className="quick-action" onClick={() => navigate('check')}>
            <div className="quick-icon"><ShieldCheck size={19}/></div>
            <div>
              <strong>Check message</strong>
              <span>Detect scam heuristics</span>
            </div>
            <ChevronRight size={16} className="quick-chevron"/>
          </button>
          <button className="quick-action" onClick={() => navigate('transactions')}>
            <div className="quick-icon"><Activity size={19}/></div>
            <div>
              <strong>Upload statement</strong>
              <span>MAD baseline outlier checks</span>
            </div>
            <ChevronRight size={16} className="quick-chevron"/>
          </button>
          <button className="quick-action" onClick={() => navigate('advisor')}>
            <div className="quick-icon"><IndianRupee size={19}/></div>
            <div>
              <strong>Loan & budget advisor</strong>
              <span>EMI, DTI & stress tests</span>
            </div>
            <ChevronRight size={16} className="quick-chevron"/>
          </button>
          <button className="quick-action" onClick={() => navigate('recovery')}>
            <div className="quick-icon"><LifeBuoy size={19}/></div>
            <div>
              <strong>Fraud recovery</strong>
              <span>1930 & complaint generator</span>
            </div>
            <ChevronRight size={16} className="quick-chevron"/>
          </button>
        </div>
      </div>
    </>
  )
}
