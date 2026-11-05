import { useState, useEffect } from 'react'
import { useLanguage } from '../context/LanguageContext.jsx'
import { t } from '../i18n.js'
import {
  Fingerprint, AlertTriangle, CheckCircle2, Bot, FileText, Search,
  Clock, ShieldCheck, ChevronRight, Check, XCircle, RefreshCw,
  HelpCircle, MessageSquareText, ShieldAlert
} from 'lucide-react'
import { api } from '../api.js'

export default function AnalystTab({ toast }) {
  const { language } = useLanguage()
  const [alerts, setAlerts] = useState([])
  const [counts, setCounts] = useState({ total: 0, needs_review: 0, under_investigation: 0, dismissed: 0, confirmed_fraud: 0 })
  const [auditLogs, setAuditLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedStatus, setSelectedStatus] = useState('')
  const [selectedAlert, setSelectedAlert] = useState(null)
  const [analystNotes, setAnalystNotes] = useState('')
  const [updating, setUpdating] = useState(false)

  const loadData = async () => {
    try {
      setLoading(true)
      const res = await api.getAnalystAlerts(selectedStatus)
      setAlerts(res.alerts || [])
      setCounts(res.counts || {})

      const logsRes = await api.getAuditLogs(15)
      setAuditLogs(logsRes || [])
    } catch (err) {
      console.warn('Fallback analyst data:', err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [selectedStatus])

  const handleDisposition = async (status) => {
    if (!selectedAlert) return
    setUpdating(true)
    try {
      await api.submitDisposition(selectedAlert.id, status, analystNotes)
      toast(`Alert #${selectedAlert.id}: ${status}`)
      setSelectedAlert(null)
      setAnalystNotes('')
      loadData()
    } catch (err) {
      toast(err.message || 'Disposition update failed.')
    } finally {
      setUpdating(false)
    }
  }

  const getStatusBadge = (status) => {
    switch (status) {
      case 'needs_review':
        return { label: t('statusNeedsReview', language), bg: '#fff4e5', text: '#b76e00' }
      case 'under_investigation':
        return { label: t('statusInReview', language), bg: '#deebff', text: '#0747a6' }
      case 'dismissed':
        return { label: t('statusDismissed', language), bg: '#e3fcef', text: '#006644' }
      case 'confirmed_fraud':
        return { label: t('statusConfirmedFraud', language), bg: '#ffebe6', text: '#bf2600' }
      default:
        return { label: status, bg: '#f4f5f7', text: '#42526e' }
    }
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">{t('analystEyebrow', language)}</div>
          <h1>{t('navAnalyst', language)}</h1>
          <p>{t('analystSubtitle', language)}</p>
        </div>
        <button className="button button-secondary" onClick={loadData} disabled={loading}>
          <RefreshCw size={15} className={loading ? 'spin' : ''}/> {t('refreshQueue', language)}
        </button>
      </div>

      <div className="notice-banner">
        <Fingerprint size={20} style={{ color: '#0c9587', flexShrink: 0 }}/>
        <div>
          <strong>{t('humanSupervisionTitle', language)}</strong>
          <p>{t('humanSupervisionDesc', language)}</p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-top"><span>{t('queuePending', language)}</span><div className="stat-icon orange"><AlertTriangle size={18}/></div></div>
          <div className="stat-value">{counts.needs_review || 0}</div>
          <div className="stat-change">{t('requiresReviewAction', language)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>{t('underInvestigation', language)}</span><div className="stat-icon blue"><Clock size={18}/></div></div>
          <div className="stat-value">{counts.under_investigation || 0}</div>
          <div className="stat-change">{t('activeAnalysis', language)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>{t('confirmedFraud', language)}</span><div className="stat-icon purple"><ShieldAlert size={18}/></div></div>
          <div className="stat-value">{counts.confirmed_fraud || 0}</div>
          <div className="stat-change">{t('flaggedMalicious', language)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>{t('dismissedBenign', language)}</span><div className="stat-icon green"><CheckCircle2 size={18}/></div></div>
          <div className="stat-value">{counts.dismissed || 0}</div>
          <div className="stat-change">{t('resolvedBenign', language)}</div>
        </div>
      </div>

      {/* Main Review Queue & Detail Inspector */}
      <div style={{ display: 'grid', gridTemplateColumns: selectedAlert ? '1.2fr 1fr' : '1fr', gap: '18px', marginBottom: '24px' }}>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>{t('alertReviewQueue', language)}</h3>
              <p>{t('alertReviewQueueSub', language)}</p>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <select
                value={selectedStatus}
                onChange={e => setSelectedStatus(e.target.value)}
                style={{ height: '32px', padding: '0 8px', border: '1px solid #dfe1e6', borderRadius: '6px', fontSize: '11px', background: '#fff' }}
              >
                <option value="">{t('allTriageStatuses', language)}</option>
                <option value="needs_review">{t('statusNeedsReview', language)}</option>
                <option value="under_investigation">{t('underInvestigation', language)}</option>
                <option value="dismissed">{t('statusDismissed', language)}</option>
                <option value="confirmed_fraud">{t('statusConfirmedFraud', language)}</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '8px' }}>
            {alerts.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', color: '#7a869a', fontSize: '11px' }}>
                {t('noAlertsFoundFilter', language)}
              </div>
            ) : (
              alerts.map((a) => {
                const badge = getStatusBadge(a.status)
                const isSelected = selectedAlert?.id === a.id
                return (
                  <div
                    key={a.id}
                    className="queue-item"
                    style={{
                      cursor: 'pointer',
                      background: isSelected ? '#f4faf8' : '#fff',
                      border: isSelected ? '1px solid #0c9587' : '1px solid #ebecf0',
                      borderRadius: '8px',
                      padding: '12px 14px',
                      marginBottom: '4px'
                    }}
                    onClick={() => {
                      setSelectedAlert(a)
                      setAnalystNotes(a.analyst_notes || '')
                    }}
                  >
                    <div className={`alert-icon ${a.risk_level === 'high' ? 'alert-orange' : 'alert-blue'}`}>
                      {a.type === 'message' ? <MessageSquareText size={17}/> : <AlertTriangle size={17}/>}
                    </div>
                    <div className="queue-copy">
                      <strong>{a.title}</strong>
                      <span>{a.subtitle || t('heuristicAlert', language)} · {new Date(a.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <span
                      style={{
                        padding: '4px 8px',
                        borderRadius: '12px',
                        fontSize: '9px',
                        fontWeight: 700,
                        background: badge.bg,
                        color: badge.text
                      }}
                    >
                      {badge.label}
                    </span>
                  </div>
                )
              })
            )}
          </div>
        </section>

        {/* Selected Alert Disposition Panel */}
        {selectedAlert && (
          <section className="panel" style={{ borderLeft: '4px solid #0c9587', background: '#fafbfc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <span className="eyebrow">{t('alertDetailsEyebrow', language, { id: selectedAlert.id })}</span>
                <h3 style={{ margin: '3px 0 0', fontSize: '15px', color: '#172b4d' }}>{selectedAlert.title}</h3>
              </div>
              <button
                onClick={() => setSelectedAlert(null)}
                style={{ border: 0, background: 'none', cursor: 'pointer', color: '#7a869a' }}
                aria-label={t('close', language)}
              >
                ✕
              </button>
            </div>

            <div style={{ fontSize: '11px', color: '#42526e', marginBottom: '14px', lineHeight: 1.5 }}>
              <b>{t('contextLabel', language)}</b> {selectedAlert.subtitle}
            </div>

            {selectedAlert.details && (
              <div style={{ background: '#fff', border: '1px solid #dfe1e6', borderRadius: '8px', padding: '12px', marginBottom: '14px', fontSize: '10px' }}>
                <div style={{ fontWeight: 700, color: '#172b4d', marginBottom: '6px' }}>{t('technicalPayload', language)}</div>
                <pre style={{ margin: 0, fontFamily: 'monospace', whiteSpace: 'pre-wrap', color: '#5e6c84', maxHeight: '140px', overflowY: 'auto' }}>
                  {JSON.stringify(selectedAlert.details, null, 2)}
                </pre>
              </div>
            )}

            <div style={{ marginBottom: '14px' }}>
              <label className="field-label">{t('analystNotesLabel', language)}</label>
              <textarea
                rows={3}
                placeholder={t('analystNotesPlaceholder', language)}
                value={analystNotes}
                onChange={e => setAnalystNotes(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', border: '1px solid #dfe1e6', borderRadius: '6px', fontSize: '11px', resize: 'vertical' }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              <button
                className="button button-secondary"
                style={{ fontSize: '10px', padding: '8px 6px', color: '#0747a6' }}
                disabled={updating}
                onClick={() => handleDisposition('under_investigation')}
              >
                {t('btnInInvestigation', language)}
              </button>
              <button
                className="button button-secondary"
                style={{ fontSize: '10px', padding: '8px 6px', color: '#006644' }}
                disabled={updating}
                onClick={() => handleDisposition('dismissed')}
              >
                {t('btnDismiss', language)}
              </button>
              <button
                className="button button-primary"
                style={{ fontSize: '10px', padding: '8px 6px', background: '#bf2600', borderColor: '#bf2600' }}
                disabled={updating}
                onClick={() => handleDisposition('confirmed_fraud')}
              >
                {t('btnConfirmFraud', language)}
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Agent Activity Execution Trace & Audit Log */}
      <section className="panel full-panel">
        <div className="panel-heading">
          <div>
            <h3>{t('auditTrailTitle', language)}</h3>
            <p>{t('auditTrailSub', language)}</p>
          </div>
          <span className="count-badge">{t('auditEventsCount', language, { count: auditLogs.length })}</span>
        </div>

        <div style={{ display: 'grid', gap: '8px' }}>
          {auditLogs.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#7a869a', fontSize: '11px' }}>
              {t('noAuditLogs', language)}
            </div>
          ) : (
            auditLogs.map((log) => (
              <div
                key={log.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: '#f8fafc',
                  border: '1px solid #edf2f7',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  flexWrap: 'wrap',
                  gap: '8px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '28px', height: '28px', borderRadius: '7px', background: '#e2f6ee', color: '#0c9587', display: 'grid', placeItems: 'center' }}>
                    <Bot size={15}/>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#1a202c' }}>
                      {log.agent_name} · <span style={{ color: '#0c9587', textTransform: 'capitalize' }}>{log.workflow?.replace('_', ' ')}</span>
                    </div>
                    <div style={{ fontSize: '9px', color: '#718096' }}>
                      {t('auditStep', language)} {log.step_name} · {t('auditTrace', language)} <code>{log.trace_id}</code>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '10px', color: '#718096' }}>
                    <Clock size={11} style={{ display: 'inline', marginRight: '3px' }}/>
                    {log.execution_time_ms}ms
                  </span>
                  <span style={{ fontSize: '9px', fontWeight: 700, padding: '3px 7px', borderRadius: '4px', background: log.status === 'success' ? '#e6fffa' : '#ffebe6', color: log.status === 'success' ? '#234e52' : '#bf2600' }}>
                    {log.status.toUpperCase()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </>
  )
}
