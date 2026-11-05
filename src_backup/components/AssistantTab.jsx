import { useState } from 'react'
import {
  Bot, Send, ShieldCheck, BookOpen, ChevronRight, ExternalLink,
  HelpCircle, Sparkles, Loader2, User, Clock
} from 'lucide-react'
import { api } from '../api.js'

const SUGGESTIONS = [
  'Do I ever need to enter my UPI PIN to receive money or cashbacks?',
  'What is the RBI rule for Zero Customer Liability if money is stolen from my account?',
  'How can I identify fake loan apps and verify if they are approved by RBI?',
  'What should I do immediately if I was tricked into installing AnyDesk or TeamViewer?',
  'What is the National Cybercrime Helpline 1930 and what is the Golden Hour?',
  'Are guaranteed stock market returns on Telegram legal under SEBI regulations?'
]

export default function AssistantTab({ toast }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! I am your ArthRaksha Financial Safety Assistant. I provide grounded guidance on UPI rules, scam prevention, loan calculations, and official recovery procedures backed directly by RBI, SEBI, NPCI, I4C, and CERT-In documentation. What would you like to understand?',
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
          text: 'I could not connect to the local retrieval service. For urgent cyber fraud reporting in India, dial 1930 immediately or visit https://cybercrime.gov.in/.',
          isGrounded: false,
          sources: []
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleSelectSuggestion = (q) => {
    setInput(q)
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">GROUNDED REGULATORY INTELLIGENCE</div>
          <h1>AI financial assistant</h1>
          <p>Get reliable answers grounded in official guidelines from RBI, SEBI, NPCI, I4C, and CERT-In.</p>
        </div>
      </div>

      <div className="assistant-layout">
        <section className="panel chat-panel">
          <div className="chat-top">
            <div className="chat-avatar"><Bot size={20}/></div>
            <div>
              <strong>ArthRaksha Grounded Assistant</strong>
              <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#23ae83' }}/>
                Local RAG Engine Active · Official Regulator Knowledge Base
              </span>
            </div>
            <span className="chat-secure" style={{ color: '#0c9587', fontWeight: 600 }}>
              <ShieldCheck size={15}/> Grounded Answers Only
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
                    {m.text}
                  </div>

                  {/* Grounded Sources Cards */}
                  {m.sources && m.sources.length > 0 && (
                    <div style={{ marginTop: '8px', padding: '10px 12px', background: '#f4faf8', border: '1px solid #d4ede6', borderRadius: '8px', fontSize: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#0c9587', fontWeight: 700, marginBottom: '6px' }}>
                        <BookOpen size={13}/> VERIFIED OFFICIAL CITATIONS ({m.sources.length}):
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
                                View Circular <ExternalLink size={11}/>
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {m.traceId && (
                    <div style={{ fontSize: '8px', color: '#8c9ba5', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={10}/> Grounded Trace: {m.traceId} ({m.executionTimeMs}ms)
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="chat-message assistant">
                <div className="message-avatar"><Bot size={16}/></div>
                <div className="message-bubble" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#7a869a' }}>
                  <Loader2 size={15} className="spin"/> Searching local regulatory database & grounding response...
                </div>
              </div>
            )}
          </div>

          <form className="chat-compose" onSubmit={handleSend}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask a question about UPI, bank fraud, loans, or recovery..."
              disabled={loading}
            />
            <button className="send-button" type="submit" disabled={!input.trim() || loading} aria-label="Send message">
              <Send size={16}/>
            </button>
          </form>

          <div className="chat-footnote">
            <ShieldCheck size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle', color: '#0c9587' }}/>
            Privacy notice: Never enter bank account numbers, passwords, OTPs, or credit card details.
          </div>
        </section>

        <aside className="panel suggested-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
            <Sparkles size={16} style={{ color: '#0c9587' }}/>
            <h3 style={{ margin: 0 }}>Frequently asked safety queries</h3>
          </div>
          <p>Click any prompt below to test verified answers:</p>

          <div style={{ display: 'grid', gap: '8px' }}>
            {SUGGESTIONS.map((q, idx) => (
              <button
                key={idx}
                className="suggestion"
                onClick={() => handleSelectSuggestion(q)}
                style={{ textAlign: 'left', lineHeight: 1.4 }}
              >
                <span>{q}</span>
                <ChevronRight size={14}/>
              </button>
            ))}
          </div>

          <div className="source-note">
            <BookOpen size={16}/>
            <div>
              <strong>Grounded RAG Guarantee:</strong> The assistant strictly cites authentic guidelines from RBI, SEBI, NPCI, I4C, and CERT-In. If a reliable official circular is absent, it communicates uncertainty rather than fabricating advice.
            </div>
          </div>
        </aside>
      </div>
    </>
  )
}
