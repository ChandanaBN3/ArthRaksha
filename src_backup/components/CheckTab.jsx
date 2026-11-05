import { useState } from 'react'
import {
  ShieldCheck, AlertTriangle, Sparkles, ChevronRight, Zap,
  Fingerprint, Search, ExternalLink, ShieldAlert, CheckCircle2,
  HelpCircle, BookOpen, Clock, Loader2
} from 'lucide-react'
import { api } from '../api.js'

const SAMPLE_MESSAGES = [
  {
    label: 'Electricity bill threat',
    text: 'Dear consumer, your electricity will be disconnected tonight at 09:30 PM due to previous month unpaid bill. Immediately contact power officer at 9876543210 or install updates APK from http://bill-update-state.xyz.'
  },
  {
    label: 'Fake UPI collect request',
    text: 'Congratulations! You have won ₹4,500 cashback on Google Pay. Click this link and enter your UPI PIN to instantly credit the amount to your bank account: http://upi-reward.club/claim'
  },
  {
    label: 'Telegram guaranteed profit',
    text: 'VIP Stock Market Insider Club: Earn guaranteed 35% weekly profits with our zero-risk intraday calls! Deposit ₹10,000 to get ₹25,000 in 7 days. Join official telegram: t.me/vip_signals_india'
  },
  {
    label: 'Genuine bank alert',
    text: 'Your account XX4510 was debited with ₹1,840 at FreshMart on 04-Nov-2026. Avail balance is ₹84,650. If not done by you, call official customer care 1800 1234.'
  }
]

export default function CheckTab({ toast }) {
  const [inputText, setInputText] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const handleAnalyze = async () => {
    if (!inputText.trim()) return
    setError('')
    setAnalyzing(true)

    try {
      const data = await api.checkMessage(inputText.trim())
      setResult(data)
      toast('Analysis complete. Review heuristic warning signs.')
    } catch (err) {
      setError(err.message || 'Could not complete analysis.')
    } finally {
      setAnalyzing(false)
    }
  }

  const loadSample = (sample) => {
    setInputText(sample.text)
    setResult(null)
    setError('')
  }

  const getRiskBadge = (category) => {
    switch (category) {
      case 'Likely scam':
        return { bg: '#ffebe6', text: '#bf2600', border: '#ffbdad', icon: AlertTriangle }
      case 'Suspicious – verify independently':
        return { bg: '#fff4e5', text: '#b76e00', border: '#ffe2b3', icon: ShieldAlert }
      case 'No major warning signs found':
        return { bg: '#e3fcef', text: '#006644', border: '#abf5d1', icon: CheckCircle2 }
      default:
        return { bg: '#f4f5f7', text: '#42526e', border: '#dfe1e6', icon: HelpCircle }
    }
  }

  const badgeStyle = result ? getRiskBadge(result.riskCategory) : null

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">MESSAGE & PAYMENT SAFETY</div>
          <h1>Check before you act</h1>
          <p>Analyze suspicious SMS, WhatsApp messages, payment requests, or investment offers before taking any action.</p>
        </div>
      </div>

      <div className="notice-banner" style={{ background: '#f0f7f6', borderColor: '#d3ebe6' }}>
        <ShieldCheck size={20} style={{ color: '#0c9587', flexShrink: 0 }}/>
        <div>
          <strong>Educational Heuristic Safety Checker</strong>
          <p>ArthRaksha scans for known deception patterns. It never opens submitted links automatically and never stores sensitive details.</p>
        </div>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '11px', fontWeight: 600, color: '#4a5568', marginBottom: '8px' }}>
          Try evaluating a sample scenario:
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {SAMPLE_MESSAGES.map((s, idx) => (
            <button
              key={idx}
              className="button button-secondary"
              style={{ fontSize: '10px', padding: '6px 11px' }}
              onClick={() => loadSample(s)}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="feature-layout">
        <section className="panel checker-panel">
          <div className="feature-heading">
            <div className="feature-icon teal"><ShieldCheck size={21}/></div>
            <div>
              <h3>Paste message or offer details</h3>
              <p>Include sender address or links if present. Never paste real passwords or live banking OTPs.</p>
            </div>
          </div>

          <label className="field-label" htmlFor="suspicious-input">MESSAGE CONTENT OR URL AS TEXT</label>
          <textarea
            id="suspicious-input"
            className="message-input"
            placeholder="Example: Dear customer your electricity will be disconnected tonight due to bill pending. Call 9876543210 or install APK from..."
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value)
              if (result) setResult(null)
            }}
          />

          <div className="input-meta">
            <span>{inputText.length} characters</span>
            <span><ShieldCheck size={13}/> Evaluated using local deterministic heuristic rules</span>
          </div>

          {error && (
            <div style={{ padding: '10px 14px', background: '#ffebe6', color: '#bf2600', borderRadius: '8px', fontSize: '11px', marginBottom: '14px' }}>
              <AlertTriangle size={14} style={{ display: 'inline', marginRight: '6px' }}/>
              {error}
            </div>
          )}

          <button
            className="button button-primary full-button"
            disabled={!inputText.trim() || analyzing}
            onClick={handleAnalyze}
          >
            {analyzing ? (
              <>
                <Loader2 size={16} className="spin"/> Analyzing message patterns...
              </>
            ) : (
              <>
                <Sparkles size={16}/> Analyze message heuristics <ChevronRight size={16}/>
              </>
            )}
          </button>

          <div className="privacy-note">
            <ShieldCheck size={16}/>
            <div>
              <strong>Privacy and safety guardrail:</strong> Analysis runs locally through our agentic rule coordinator. No financial credentials are saved or transmitted to third-party ad networks.
            </div>
          </div>
        </section>

        <aside className="panel side-info">
          <h3>What will be evaluated?</h3>
          <div className="info-line">
            <div className="info-line-icon"><Zap size={17}/></div>
            <div>
              <strong>Urgency & coercive pressure</strong>
              <p>Threats of immediate electricity disconnection, SIM blocking, or police action.</p>
            </div>
          </div>
          <div className="info-line">
            <div className="info-line-icon"><Fingerprint size={17}/></div>
            <div>
              <strong>Sensitive credential traps</strong>
              <p>Requests for OTPs, UPI PINs, passwords, or installing remote screen-sharing tools.</p>
            </div>
          </div>
          <div className="info-line">
            <div className="info-line-icon"><Search size={17}/></div>
            <div>
              <strong>Unrealistic gains & masked links</strong>
              <p>Guaranteed stock market returns, lottery wins, or shortened URLs (.xyz, .apk, bit.ly).</p>
            </div>
          </div>

          <div className="side-tip">
            <strong>Golden Rule of UPI</strong>
            <p>You need to enter your UPI PIN <b>only when paying money out</b>. You never need to enter a UPI PIN or scan a QR code to receive money.</p>
          </div>
        </aside>
      </div>

      {result && (
        <section className="panel" style={{ marginTop: '22px', borderLeft: `5px solid ${badgeStyle.text}`, background: '#fff' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', marginBottom: '18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: badgeStyle.bg, color: badgeStyle.text, display: 'grid', placeItems: 'center' }}>
                <badgeStyle.icon size={22}/>
              </div>
              <div>
                <span className="eyebrow" style={{ color: badgeStyle.text }}>DETECTION VERDICT</span>
                <h3 style={{ fontSize: '18px', margin: '2px 0 0', color: '#172b4d' }}>{result.riskCategory}</h3>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '9px', fontWeight: 700, color: '#7a869a', letterSpacing: '0.8px' }}>HEURISTIC RISK SCORE</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: badgeStyle.text }}>
                  {result.riskScore} <span style={{ fontSize: '12px', fontWeight: 500, color: '#7a869a' }}>/ 100</span>
                </div>
              </div>
              <div style={{ width: '65px', height: '8px', background: '#ebecf0', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${result.riskScore}%`, background: badgeStyle.text, borderRadius: '4px' }}/>
              </div>
            </div>
          </div>

          <p style={{ fontSize: '12px', color: '#42526e', lineHeight: 1.6, marginBottom: '18px' }}>
            {result.explanation}
          </p>

          <div style={{ fontSize: '10px', color: '#6b778c', background: '#f4f5f7', padding: '9px 12px', borderRadius: '6px', marginBottom: '20px' }}>
            <HelpCircle size={13} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '5px' }}/>
            {result.scoreExplanation}
          </div>

          {result.indicatorsFound && result.indicatorsFound.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ fontSize: '12px', color: '#172b4d', margin: '0 0 10px' }}>
                Specific warning signs identified ({result.indicatorsFound.length}):
              </h4>
              <div style={{ display: 'grid', gap: '9px' }}>
                {result.indicatorsFound.map((ind, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', background: '#fafbfc', border: '1px solid #ebecf0', padding: '10px 12px', borderRadius: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: ind.severity === 'critical' ? '#bf2600' : '#de350b', marginTop: '5px', flexShrink: 0 }}/>
                    <div>
                      <strong style={{ fontSize: '11px', color: '#172b4d' }}>{ind.name}</strong>
                      <p style={{ fontSize: '10px', color: '#5e6c84', margin: '3px 0 0', lineHeight: 1.5 }}>{ind.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.recommendations && result.recommendations.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ fontSize: '12px', color: '#172b4d', margin: '0 0 10px' }}>
                Recommended immediate actions:
              </h4>
              <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '11px', color: '#42526e', lineHeight: 1.7 }}>
                {result.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          )}

          {result.officialSources && result.officialSources.length > 0 && (
            <div style={{ borderTop: '1px solid #ebecf0', paddingTop: '15px', marginTop: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px', fontWeight: 700, color: '#0c9587', marginBottom: '8px' }}>
                <BookOpen size={14}/> OFFICIAL REGULATORY CITATIONS
              </div>
              <div style={{ display: 'grid', gap: '8px' }}>
                {result.officialSources.map((src, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f7faf9', padding: '9px 12px', borderRadius: '7px', fontSize: '10px' }}>
                    <div>
                      <strong style={{ color: '#172b4d' }}>{src.source}</strong>: {src.title}
                      {src.reference && <span style={{ color: '#7a869a', marginLeft: '6px' }}>({src.reference})</span>}
                    </div>
                    {src.officialUrl && (
                      <a href={src.officialUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#0c9587', fontWeight: 700, textDecoration: 'none' }}>
                        Official site <ExternalLink size={12}/>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.workflowSteps && (
            <div style={{ marginTop: '16px', fontSize: '9px', color: '#7a869a', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Clock size={12}/> Agentic Trace: {result.traceId} · Executed in {result.executionTimeMs}ms across {result.workflowSteps.length} orchestrated steps.
            </div>
          )}
        </section>
      )}

      <div className="bottom-guidance">
        <ShieldCheck size={18}/>
        <div>
          <strong>When in doubt, always pause.</strong>
          <p>Never rush to resolve an urgent warning. Banks and utility boards will never demand that you click an SMS link, download an APK, or share an OTP.</p>
        </div>
      </div>
    </>
  )
}
