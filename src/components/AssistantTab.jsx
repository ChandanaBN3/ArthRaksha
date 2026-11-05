import { useState } from 'react'
import { useLanguage } from '../context/LanguageContext.jsx'
import { t } from '../i18n.js'
import {
  Bot, Send, ShieldCheck, BookOpen, ChevronRight, ExternalLink,
  HelpCircle, Sparkles, Loader2, User, Clock
} from 'lucide-react'
import { api } from '../api.js'

const SUGGESTIONS = [
  'suggestion1',
  'suggestion2',
  'suggestion3',
  'suggestion4',
  'suggestion5',
  'suggestion6'
]

export default function AssistantTab({ toast }) {
  const { language } = useLanguage()
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      isDefault: true,
      textKey: 'assistantWelcome',
      isGrounded: true,
      sources: []
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSend = async (e) => {
    if (e) e.preventDefault()
    if (!input.trim() || loading) return

    const userText = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: userText }])
    setLoading(true)

    try {
      const res = await api.sendChatMessage(userText)
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: res.answer,
          isGrounded: res.isGrounded,
          sources: res.sources || [],
          confidenceNote: res.confidenceNote,
          traceId: res.traceId,
          executionTimeMs: res.executionTimeMs
        }
      ])
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: t('assistantFallbackOffline', language),
          isGrounded: false,
          sources: []
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleSelectSuggestion = (suggestionKey) => {
    setInput(t(suggestionKey, language))
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">{t('assistantEyebrow', language)}</div>
          <h1>{t('assistantTitle', language)}</h1>
          <p>{t('assistantSub', language)}</p>
        </div>
      </div>

      <div className="assistant-layout">
        <section className="panel chat-panel">
          <div className="chat-top">
            <div className="chat-avatar"><Bot size={20}/></div>
            <div>
              <strong>{t('assistantHeaderTitle', language)}</strong>
              <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#23ae83' }}/>
                {t('localRagActive', language)}
              </span>
            </div>
            <span className="chat-secure" style={{ color: '#0c9587', fontWeight: 600 }}>
              <ShieldCheck size={15}/> {t('groundedAnswersOnly', language)}
            </span>
          </div>

          <div className="chat-messages" style={{ minHeight: '380px', maxHeight: '520px', overflowY: 'auto' }}>
            {messages.map((m, idx) => (
              <div className={`chat-message ${m.role}`} key={idx} style={{ marginBottom: '18px' }}>
                <div className="message-avatar">
                  {m.role === 'assistant' ? <Bot size={16}/> : <User size={16}/>}
                </div>
                <div style={{ maxWidth: '82%' }}>
                  <div className="message-bubble" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                    {m.textKey ? t(m.textKey, language) : m.text}
                  </div>

                  {/* Grounded Sources Cards */}
                  {m.sources && m.sources.length > 0 && (
                    <div style={{ marginTop: '8px', padding: '10px 12px', background: '#f4faf8', border: '1px solid #d4ede6', borderRadius: '8px', fontSize: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#0c9587', fontWeight: 700, marginBottom: '6px' }}>
                        <BookOpen size={13}/> {t('verifiedOfficialCitations', language, { count: m.sources.length })}
                      </div>
                      <div style={{ display: 'grid', gap: '6px' }}>
                        {m.sources.map((s, sIdx) => (
                          <div key={sIdx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', color: '#33445b' }}>
                            <div>
                              <strong>{s.source}</strong> · <span>{s.title}</span> {s.date && <span style={{ color: '#8898aa' }}>({s.date})</span>}
                            </div>
                            {s.officialUrl && (
                              <a
                                href={s.officialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: '#0c9587', display: 'flex', alignItems: 'center', gap: '3px', fontWeight: 700, textDecoration: 'none', flexShrink: 0 }}
                              >
                                {t('viewCircular', language)} <ExternalLink size={11}/>
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {m.traceId && (
                    <div style={{ fontSize: '8px', color: '#8c9ba5', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={10}/> {t('groundedTrace', language)} {m.traceId} ({m.executionTimeMs}ms)
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="chat-message assistant">
                <div className="message-avatar"><Bot size={16}/></div>
                <div className="message-bubble" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#7a869a' }}>
                  <Loader2 size={15} className="spin"/> {t('assistantSearching', language)}
                </div>
              </div>
            )}
          </div>

          <form className="chat-compose" onSubmit={handleSend}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={t('assistantPlaceholder', language)}
              disabled={loading}
            />
            <button className="send-button" type="submit" disabled={!input.trim() || loading} aria-label={t('assistantSend', language)}>
              <Send size={16}/>
            </button>
          </form>

          <div className="chat-footnote">
            <ShieldCheck size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle', color: '#0c9587' }}/>
            {t('assistantPrivacyNotice', language)}
          </div>
        </section>

        <aside className="panel suggested-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <Sparkles size={16} style={{ color: '#0c9587' }}/>
            <h3 style={{ margin: 0 }}>{t('faqSafetyQueries', language)}</h3>
          </div>
          <p>{t('faqClickPrompt', language)}</p>

          <div style={{ display: 'grid', gap: '8px' }}>
            {SUGGESTIONS.map((qKey, idx) => (
              <button
                key={idx}
                className="suggestion"
                onClick={() => handleSelectSuggestion(qKey)}
                style={{ textAlign: 'left', lineHeight: 1.4 }}
              >
                <span>{t(qKey, language)}</span>
                <ChevronRight size={14}/>
              </button>
            ))}
          </div>

          <div className="source-note">
            <BookOpen size={16}/>
            <div>
              <strong>{t('ragGuaranteeTitle', language)}</strong> {t('ragGuaranteeDesc', language)}
            </div>
          </div>
        </aside>
      </div>
    </>
  )
}
