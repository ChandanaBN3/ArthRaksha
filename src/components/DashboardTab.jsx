import { useState, useEffect } from 'react'
import { useLanguage } from '../context/LanguageContext.jsx'
import { t } from '../i18n.js'
import {
  ShieldCheck, AlertTriangle, ArrowDownLeft, ArrowUpRight, Wallet,
  ShieldAlert, Clock3, ChevronRight, Sparkles, Activity, IndianRupee,
  LifeBuoy, Check, RefreshCw
} from 'lucide-react'
import { api } from '../api.js'

export default function DashboardTab({ navigate, toast }) {
  const { language } = useLanguage()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadOverview = async () => {
    try {
      setLoading(true)
      const res = await api.getOverview()
      setData(res)
    } catch (err) {
      toast(t('usingDemoDataToast', language))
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
          <div className="eyebrow">{t('dashEyebrow', language)}</div>
          <h1>{t('dashGreeting', language)}</h1>
          <p>{t('dashSub', language)}</p>
        </div>
        <button className="button button-secondary" onClick={loadOverview} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spin' : ''}/> {t('refreshOverview', language)}
        </button>
      </div>

      <div className="welcome-banner">
        <div className="banner-content">
          <div className="banner-kicker"><Sparkles size={14}/> {t('dashBannerKicker', language)}</div>
          <h2>{t('dashBannerTitle1', language)}<br/><span>{t('dashBannerTitle2', language)}</span></h2>
          <p>{t('dashBannerDesc', language)}</p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button className="button button-white" onClick={() => navigate('check')}>
              {t('card1Btn', language)} <ChevronRight size={15}/>
            </button>
            <button className="button" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }} onClick={() => navigate('recovery')}>
              {t('navRecovery', language)} <LifeBuoy size={14}/>
            </button>
          </div>
        </div>
        <div className="banner-art">
          <div className="art-orbit orbit-one"/>
          <div className="art-orbit orbit-two"/>
          <div className="art-shield"><ShieldCheck size={76}/></div>
          <div className="art-chip chip-one"><Check size={14}/> {t('heuristicAnalysis', language)}</div>
          <div className="art-chip chip-two"><Activity size={14}/> {t('madAnomalyBaselines', language)}</div>
        </div>
      </div>

      <div className="section-title-row">
        <div>
          <h2>{t('finOverview', language)}</h2>
          <p>{t('finOverviewSub', language)}</p>
        </div>
        <span className="period-pill"><Clock3 size={13}/> {t('sampleDataset', language)}</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top"><span>{t('netBalance', language)}</span><div className="stat-icon blue"><Wallet size={18}/></div></div>
          <div className="stat-value">{money(data?.totalBalance || 84650)}</div>
          <div className="stat-change">{t('activeAccountBaseline', language)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>{t('moneyReceived', language)}</span><div className="stat-icon green"><ArrowDownLeft size={18}/></div></div>
          <div className="stat-value">{money(data?.totalIncome || 42000)}</div>
          <div className="stat-change">{t('totalCreditsTracked', language)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>{t('moneySpent', language)}</span><div className="stat-icon orange"><ArrowUpRight size={18}/></div></div>
          <div className="stat-value">{money(data?.totalSpent || 18450)}</div>
          <div className="stat-change">{t('acrossTransactions', language, { count: data?.transactionCount || 8 })}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>{t('itemsToReview', language)}</span><div className="stat-icon purple"><ShieldAlert size={18}/></div></div>
          <div className="stat-value" style={{ color: (data?.itemsToReview || 0) > 0 ? '#c78139' : '#23364e' }}>
            {String(data?.itemsToReview || 0).padStart(2, '0')}
          </div>
          <div className="stat-change">{t('requiresVerification', language)}</div>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="panel transactions-panel">
          <div className="panel-heading">
            <div>
              <h3>{t('recentTransactions', language)}</h3>
              <p>{t('latestStatementActivity', language)}</p>
            </div>
            <button className="text-button" onClick={() => navigate('transactions')}>
              {t('viewAllUploadCsv', language)} <ChevronRight size={15}/>
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t('thTransaction', language)}</th>
                  <th>{t('thDate', language)}</th>
                  <th>{t('thAmount', language)}</th>
                  <th>{t('thStatus', language)}</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recentTransactions || []).map((tr, idx) => (
                  <tr key={idx}>
                    <td>
                      <div className="transaction-name">
                        <div className={`transaction-avatar ${tr.color || 'blue'}`}>{tr.initials || 'TX'}</div>
                        <div>
                          <strong>{tr.description}</strong>
                          <span>{tr.category}</span>
                        </div>
                      </div>
                    </td>
                    <td className="date-cell">{tr.date}</td>
                    <td className={`amount-cell ${tr.type === 'credit' ? 'positive' : ''}`}>
                      {tr.type === 'credit' ? '+' : '−'}{money(tr.amount)}
                    </td>
                    <td>
                      <span className={`status-pill ${tr.status === 'Review' ? 'status-review' : 'status-complete'}`}>
                        <i/>{tr.status === 'Review' ? t('statusReview', language) : t('statusCompleted', language)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="table-footnote">
              <ShieldCheck size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px', color: '#0c9587' }}/>
              {t('demoDataNotice', language)}
            </div>
          </div>
        </section>

        <section className="panel alerts-panel">
          <div className="panel-heading">
            <div>
              <h3>{t('safetyAlertsQueue', language)}</h3>
              <p>{t('pendingVerificationPrompts', language)}</p>
            </div>
            <span className="count-badge">{data?.alerts?.length || 0}</span>
          </div>

          {(data?.alerts || []).length === 0 ? (
            <div style={{ padding: '25px', textAlign: 'center', color: '#7e8b9b', fontSize: '11px' }}>
              <ShieldCheck size={28} style={{ color: '#0c9587', marginBottom: '8px' }}/>
              <div>{t('noAlertsPending', language)}</div>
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
                    {alert.status === 'needs_review' ? t('statusNeedsReview', language) : alert.status}
                  </span>
                </div>
                <button className="small-arrow" onClick={() => navigate('analyst')} title="View in Analyst Console">
                  <ChevronRight size={17}/>
                </button>
              </div>
            ))
          )}

          <div className="alert-note">
            <ShieldCheck size={15}/> {t('alertsDisclaimer', language)}
          </div>
        </section>
      </div>

      <div className="quick-actions">
        <div>
          <h3>{t('whatWouldYouLikeTodo', language)}</h3>
          <p>{t('quickAccessSub', language)}</p>
        </div>
        <div className="quick-grid">
          <button className="quick-action" onClick={() => navigate('check')}>
            <div className="quick-icon"><ShieldCheck size={19}/></div>
            <div>
              <strong>{t('quickCheckMessage', language)}</strong>
              <span>{t('quickCheckMessageDesc', language)}</span>
            </div>
            <ChevronRight size={16} className="quick-chevron"/>
          </button>
          <button className="quick-action" onClick={() => navigate('transactions')}>
            <div className="quick-icon"><Activity size={19}/></div>
            <div>
              <strong>{t('quickUploadStatement', language)}</strong>
              <span>{t('quickUploadStatementDesc', language)}</span>
            </div>
            <ChevronRight size={16} className="quick-chevron"/>
          </button>
          <button className="quick-action" onClick={() => navigate('advisor')}>
            <div className="quick-icon"><IndianRupee size={19}/></div>
            <div>
              <strong>{t('quickLoanAdvisor', language)}</strong>
              <span>{t('quickLoanAdvisorDesc', language)}</span>
            </div>
            <ChevronRight size={16} className="quick-chevron"/>
          </button>
          <button className="quick-action" onClick={() => navigate('recovery')}>
            <div className="quick-icon"><LifeBuoy size={19}/></div>
            <div>
              <strong>{t('quickFraudRecovery', language)}</strong>
              <span>{t('quickFraudRecoveryDesc', language)}</span>
            </div>
            <ChevronRight size={16} className="quick-chevron"/>
          </button>
        </div>
      </div>
    </>
  )
}
