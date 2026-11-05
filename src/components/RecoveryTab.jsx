import { useState, useEffect } from 'react'
import { useLanguage } from '../context/LanguageContext.jsx'
import { t } from '../i18n.js'
import {
  LifeBuoy, AlertTriangle, PhoneCall, ExternalLink, CheckCircle2,
  FileText, Copy, Download, ShieldCheck, HelpCircle, X, ChevronDown,
  ChevronUp, Lock, Clock
} from 'lucide-react'
import { api } from '../api.js'

const STEP_TITLE_MAP = {
  'step-1': 'checkStep1Title',
  'step-2': 'checkStep2Title',
  'step-3': 'checkStep3Title',
  'step-4': 'checkStep4Title'
}

const STEP_DESC_MAP = {
  'step-1': 'checkStep1Desc',
  'step-2': 'checkStep2Desc',
  'step-3': 'checkStep3Desc',
  'step-4': 'checkStep4Desc'
}

export default function RecoveryTab({ toast }) {
  const { language } = useLanguage()
  const [checklist, setChecklist] = useState([])
  const [banks, setBanks] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [copied, setCopied] = useState(false)

  // Complaint Form State
  const [formData, setFormData] = useState({
    victimName: '',
    contactPhone: '',
    bankName: 'State Bank of India (SBI)',
    accountNumber: '',
    incidentDate: new Date().toISOString().split('T')[0],
    incidentTime: '11:30 AM',
    stolenAmount: '',
    utrOrRrnNumber: '',
    suspectDetails: '',
    incidentType: 'Unauthorized UPI / Phishing Debit',
    description: ''
  })
  const [generatedDraft, setGeneratedDraft] = useState(null)
  const [drafting, setDrafting] = useState(false)

  const loadData = async () => {
    try {
      setLoading(true)
      const res = await api.getRecoveryData()
      setChecklist(res.checklist || [])
      setBanks(res.banks || [])
    } catch (err) {
      console.warn('Fallback recovery data:', err.message)
      setChecklist([
        { id: 'step-1', titleKey: 'checkStep1Title', descKey: 'checkStep1Desc', priority: 'urgent', completed: 0 },
        { id: 'step-2', titleKey: 'checkStep2Title', descKey: 'checkStep2Desc', priority: 'urgent', completed: 0 },
        { id: 'step-3', titleKey: 'checkStep3Title', descKey: 'checkStep3Desc', priority: 'high', completed: 0 },
        { id: 'step-4', titleKey: 'checkStep4Title', descKey: 'checkStep4Desc', priority: 'high', completed: 0 }
      ])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleToggleChecklist = async (id, currentVal) => {
    const newVal = currentVal === 1 ? 0 : 1
    // Optimistic UI update
    setChecklist(prev => prev.map(item => item.id === id ? { ...item, completed: newVal } : item))
    try {
      await api.toggleChecklistItem(id, newVal === 1)
      toast(newVal === 1 ? t('toastStepCompleted', language) : t('toastStepUncompleted', language))
    } catch (err) {
      console.warn('Could not persist checklist toggle:', err.message)
    }
  }

  const handleGenerateDraft = async (e) => {
    e.preventDefault()
    setDrafting(true)
    try {
      const res = await api.draftComplaint(formData)
      setGeneratedDraft(res)
      toast(t('toastComplaintCreated', language))
    } catch (err) {
      toast(t('toastComplaintFailed', language))
    } finally {
      setDrafting(false)
    }
  }

  const handleCopyDraft = () => {
    if (!generatedDraft?.draftText) return
    navigator.clipboard.writeText(generatedDraft.draftText)
    setCopied(true)
    toast(t('toastDraftCopied', language))
    setTimeout(() => setCopied(false), 2500)
  }

  const handleDownloadDraft = () => {
    if (!generatedDraft?.draftText) return
    const blob = new Blob([generatedDraft.draftText], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Cybercrime_Complaint_${formData.victimName || 'Draft'}.txt`
    a.click()
    URL.revokeObjectURL(url)
    toast(t('toastDraftDownloaded', language))
  }

  const completedCount = checklist.filter(c => c.completed === 1).length

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">{t('recoveryEyebrow', language)}</div>
          <h1>{t('recoveryTitle', language)}</h1>
          <p>{t('recoverySub', language)}</p>
        </div>
        <button className="button button-primary" onClick={() => setShowModal(true)}>
          <FileText size={16}/> {t('prepareComplaintDraft', language)}
        </button>
      </div>

      {/* Urgent 1930 Banner */}
      <div className="urgent-banner">
        <div className="urgent-icon"><AlertTriangle size={24}/></div>
        <div>
          <strong>{t('recoveryUrgent', language)}</strong>
          <p>
            {t('urgentStep1', language)}<br/>
            {t('urgentStep2', language)}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
          <button
            className="button button-white"
            onClick={() => window.open('https://cybercrime.gov.in/', '_blank', 'noopener,noreferrer')}
          >
            {t('visitCybercrime', language)} <ExternalLink size={14}/>
          </button>
        </div>
      </div>

      {/* Golden Hour Information Box */}
      <div style={{ background: '#fff9f5', border: '1px solid #fed7aa', borderRadius: '10px', padding: '14px 18px', marginBottom: '22px', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
        <Clock size={20} style={{ color: '#c2410c', flexShrink: 0, marginTop: '2px' }}/>
        <div style={{ fontSize: '11px', color: '#7c2d12', lineHeight: 1.6 }}>
          <strong style={{ color: '#9a3412', fontSize: '12px' }}>{t('goldenHourTitle', language)}</strong>
          <div>
            {t('goldenHourDesc', language)}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '18px' }}>
        {/* Interactive Evidence & Action Checklist */}
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>{t('emergencyChecklistTitle', language)}</h3>
              <p>{t('emergencyChecklistDesc', language)}</p>
            </div>
            <span className="step-count">
              {t('checklistDoneCount', language, { completed: completedCount, total: checklist.length })}
            </span>
          </div>

          <div className="recovery-steps">
            {checklist.map((item, idx) => {
              const isDone = item.completed === 1
              const title = item.titleKey ? t(item.titleKey, language) : (STEP_TITLE_MAP[item.id] ? t(STEP_TITLE_MAP[item.id], language) : item.title)
              const desc = item.descKey ? t(item.descKey, language) : (STEP_DESC_MAP[item.id] ? t(STEP_DESC_MAP[item.id], language) : item.description)

              return (
                <div
                  key={item.id || idx}
                  className="recovery-step"
                  style={{
                    background: isDone ? '#f0fdf4' : '#fff',
                    padding: '12px 14px',
                    borderRadius: '8px',
                    marginBottom: '10px',
                    border: isDone ? '1px solid #bbf7d0' : '1px solid #ebecf0',
                    cursor: 'pointer'
                  }}
                  onClick={() => handleToggleChecklist(item.id, item.completed)}
                >
                  <div
                    className="step-number"
                    style={{
                      background: isDone ? '#16a34a' : '#eaf6f3',
                      color: isDone ? '#fff' : '#0b9285'
                    }}
                  >
                    {isDone ? <CheckCircle2 size={16}/> : idx + 1}
                  </div>
                  <div className="step-content">
                    <strong style={{ textDecoration: isDone ? 'line-through' : 'none', color: isDone ? '#15803d' : '#172b4d' }}>
                      {title}
                    </strong>
                    <p style={{ margin: '4px 0 0', fontSize: '10px', color: '#5e6c84' }}>{desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isDone}
                    onChange={() => {}} // handled by parent onClick
                    style={{ width: '18px', height: '18px', accentColor: '#0c9587', cursor: 'pointer' }}
                  />
                </div>
              )
            })}
          </div>

          <button className="button button-secondary" onClick={() => setShowModal(true)}>
            <FileText size={15}/> {t('draftFormalComplaint', language)}
          </button>
        </section>

        {/* Bank Directory */}
        <aside className="panel">
          <div className="panel-heading">
            <div>
              <h3>{t('bankHelplinesTitle', language)}</h3>
              <p>{t('bankHelplinesSub', language)}</p>
            </div>
            <PhoneCall size={18} style={{ color: '#0c9587' }}/>
          </div>

          <div style={{ display: 'grid', gap: '8px', maxHeight: '420px', overflowY: 'auto' }}>
            {banks.map((b, i) => (
              <div key={i} style={{ background: '#f7fafc', border: '1px solid #edf2f7', padding: '10px 12px', borderRadius: '8px', fontSize: '11px' }}>
                <strong style={{ color: '#1a202c', display: 'block', marginBottom: '3px' }}>{b.name}</strong>
                <div style={{ color: '#0c9587', fontWeight: 700, fontSize: '12px' }}>
                  <PhoneCall size={12} style={{ display: 'inline', marginRight: '4px' }}/> {b.helpline}
                </div>
                {b.blockSms && (
                  <div style={{ color: '#718096', fontSize: '9px', marginTop: '3px' }}>
                    {t('smsBlock', language)} <code style={{ background: '#e2e8f0', padding: '1px 4px', borderRadius: '3px' }}>{b.blockSms}</code>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="side-tip" style={{ marginTop: '14px' }}>
            <strong>{t('zeroLiabilityTitle', language)}</strong>
            <p>{t('zeroLiabilityDesc', language)}</p>
          </div>
        </aside>
      </div>

      {/* Complaint Generator Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(23, 43, 77, 0.65)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ background: '#fff', width: 'min(780px, 100%)', maxHeight: '90vh', overflowY: 'auto', borderRadius: '12px', padding: '24px', position: 'relative', boxShadow: '0 20px 45px rgba(0,0,0,0.25)' }}>
            <button
              onClick={() => { setShowModal(false); setGeneratedDraft(null); }}
              style={{ position: 'absolute', right: '18px', top: '18px', border: 0, background: 'none', cursor: 'pointer', color: '#7a869a' }}
              aria-label={t('close', language)}
            >
              <X size={20}/>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <div style={{ width: '38px', height: '38px', borderRadius: '9px', background: '#e5f6f2', color: '#0c9587', display: 'grid', placeItems: 'center' }}>
                <FileText size={20}/>
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#172b4d' }}>{t('complaintGenTitle', language)}</h3>
                <p style={{ margin: '3px 0 0', fontSize: '11px', color: '#7a869a' }}>
                  {t('complaintGenDesc', language)}
                </p>
              </div>
            </div>

            {!generatedDraft ? (
              <form onSubmit={handleGenerateDraft} style={{ display: 'grid', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="field-label">{t('fieldYourFullName', language)}</label>
                    <input
                      required
                      type="text"
                      placeholder={t('placeholderName', language)}
                      value={formData.victimName}
                      onChange={e => setFormData({ ...formData, victimName: e.target.value })}
                      style={{ width: '100%', height: '36px', padding: '0 10px', border: '1px solid #dfe1e6', borderRadius: '6px', fontSize: '11px' }}
                    />
                  </div>
                  <div>
                    <label className="field-label">{t('fieldContactPhone', language)}</label>
                    <input
                      required
                      type="tel"
                      placeholder={t('placeholderPhone', language)}
                      value={formData.contactPhone}
                      onChange={e => setFormData({ ...formData, contactPhone: e.target.value })}
                      style={{ width: '100%', height: '36px', padding: '0 10px', border: '1px solid #dfe1e6', borderRadius: '6px', fontSize: '11px' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="field-label">{t('fieldBankName', language)}</label>
                    <input
                      required
                      type="text"
                      placeholder={t('placeholderBank', language)}
                      value={formData.bankName}
                      onChange={e => setFormData({ ...formData, bankName: e.target.value })}
                      style={{ width: '100%', height: '36px', padding: '0 10px', border: '1px solid #dfe1e6', borderRadius: '6px', fontSize: '11px' }}
                    />
                  </div>
                  <div>
                    <label className="field-label">{t('fieldAccountNumber', language)}</label>
                    <input
                      type="text"
                      placeholder={t('placeholderAccount', language)}
                      value={formData.accountNumber}
                      onChange={e => setFormData({ ...formData, accountNumber: e.target.value })}
                      style={{ width: '100%', height: '36px', padding: '0 10px', border: '1px solid #dfe1e6', borderRadius: '6px', fontSize: '11px' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="field-label">{t('fieldAmountLost', language)}</label>
                    <input
                      required
                      type="number"
                      placeholder={t('placeholderAmount', language)}
                      value={formData.stolenAmount}
                      onChange={e => setFormData({ ...formData, stolenAmount: e.target.value })}
                      style={{ width: '100%', height: '36px', padding: '0 10px', border: '1px solid #dfe1e6', borderRadius: '6px', fontSize: '11px' }}
                    />
                  </div>
                  <div>
                    <label className="field-label">{t('fieldUtrRef', language)}</label>
                    <input
                      type="text"
                      placeholder={t('placeholderUtr', language)}
                      value={formData.utrOrRrnNumber}
                      onChange={e => setFormData({ ...formData, utrOrRrnNumber: e.target.value })}
                      style={{ width: '100%', height: '36px', padding: '0 10px', border: '1px solid #dfe1e6', borderRadius: '6px', fontSize: '11px' }}
                    />
                  </div>
                </div>

                <div>
                  <label className="field-label">{t('fieldSuspectDetails', language)}</label>
                  <input
                    type="text"
                    placeholder={t('placeholderSuspect', language)}
                    value={formData.suspectDetails}
                    onChange={e => setFormData({ ...formData, suspectDetails: e.target.value })}
                    style={{ width: '100%', height: '36px', padding: '0 10px', border: '1px solid #dfe1e6', borderRadius: '6px', fontSize: '11px' }}
                  />
                </div>

                <div>
                  <label className="field-label">{t('fieldIncidentDesc', language)}</label>
                  <textarea
                    rows={3}
                    placeholder={t('placeholderDesc', language)}
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                    style={{ width: '100%', padding: '10px', border: '1px solid #dfe1e6', borderRadius: '6px', fontSize: '11px', resize: 'vertical' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                  <button type="button" className="button button-secondary" onClick={() => setShowModal(false)}>
                    {t('cancel', language)}
                  </button>
                  <button type="submit" className="button button-primary" disabled={drafting}>
                    {t('generateComplaintDraft', language)}
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <div style={{ background: '#f4f5f7', border: '1px solid #dfe1e6', borderRadius: '8px', padding: '14px', maxHeight: '340px', overflowY: 'auto', fontSize: '11px', fontFamily: 'monospace', whiteSpace: 'pre-wrap', lineHeight: 1.5, color: '#172b4d' }}>
                  {generatedDraft.draftText}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', flexWrap: 'wrap', gap: '10px' }}>
                  <div style={{ fontSize: '10px', color: '#6b778c' }}>
                    <ShieldCheck size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px', color: '#0c9587' }}/>
                    {t('complaintCites', language)}
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="button button-secondary" onClick={() => setGeneratedDraft(null)}>
                      {t('editDetails', language)}
                    </button>
                    <button className="button button-secondary" onClick={handleDownloadDraft}>
                      <Download size={15}/> {t('downloadTxt', language)}
                    </button>
                    <button className="button button-primary" onClick={handleCopyDraft}>
                      <Copy size={15}/> {copied ? t('copiedToClipboard', language) : t('copyLetterText', language)}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="bottom-guidance" style={{ marginTop: '22px' }}>
        <HelpCircle size={18}/>
        <div>
          <strong>{t('consumerNoticeTitle', language)}</strong>
          <p>
            {t('consumerNoticeDesc', language)}
          </p>
        </div>
      </div>
    </>
  )
}
