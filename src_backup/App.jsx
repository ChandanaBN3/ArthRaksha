import { useState } from 'react'
import {
  Activity, Bell, Bot, CheckCircle2, ChevronDown, ChevronRight,
  CircleHelp, Fingerprint, IndianRupee, LayoutDashboard, LifeBuoy,
  Menu, Shield, ShieldCheck, Wallet, X
} from 'lucide-react'

import DashboardTab from './components/DashboardTab.jsx'
import CheckTab from './components/CheckTab.jsx'
import TransactionsTab from './components/TransactionsTab.jsx'
import AdvisorTab from './components/AdvisorTab.jsx'
import AssistantTab from './components/AssistantTab.jsx'
import RecoveryTab from './components/RecoveryTab.jsx'
import AnalystTab from './components/AnalystTab.jsx'

const navGroups = [
  {
    label: 'WORKSPACE',
    items: [
      { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
      { id: 'check', label: 'Check before you act', icon: ShieldCheck, tag: 'AI' },
      { id: 'transactions', label: 'Transaction monitor', icon: Activity },
      { id: 'advisor', label: 'Financial advisor', icon: Wallet },
    ]
  },
  {
    label: 'SUPPORT & SAFETY',
    items: [
      { id: 'assistant', label: 'AI assistant', icon: Bot, tag: 'RAG' },
      { id: 'recovery', label: 'Fraud recovery', icon: LifeBuoy, tag: '1930' },
    ]
  },
  {
    label: 'GOVERNANCE',
    items: [
      { id: 'analyst', label: 'Analyst console', icon: Fingerprint, tag: 'Audit' },
    ]
  },
]

export default function App() {
  const [active, setActive] = useState('dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notice, setNotice] = useState('')

  function toast(text) {
    setNotice(text)
    window.setTimeout(() => setNotice(''), 3200)
  }

  function navigate(id) {
    setActive(id)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><ShieldCheck size={22} strokeWidth={2.4}/></div>
          <div>
            <div className="brand-name">ArthRaksha</div>
            <div className="brand-sub">FINANCIAL SAFETY & ADVISORY</div>
          </div>
          <button className="icon-button close-mobile" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X size={19}/>
          </button>
        </div>

        <div className="workspace-switch">
          <div className="workspace-avatar">AR</div>
          <div className="workspace-copy">
            <strong>Personal safety workspace</strong>
            <span>Active local SQLite database</span>
          </div>
          <ChevronDown size={15} className="muted-icon"/>
        </div>

        <nav className="navigation">
          {navGroups.map(group => (
            <div className="nav-group" key={group.label}>
              <div className="nav-label">{group.label}</div>
              {group.items.map(item => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    className={`nav-item ${active === item.id ? 'active' : ''}`}
                    onClick={() => navigate(item.id)}
                  >
                    <Icon size={18}/>
                    <span>{item.label}</span>
                    {item.tag && <span className="nav-tag">{item.tag}</span>}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><CircleHelp size={17}/></div>
            <strong>Need guidance?</strong>
            <p>ArthRaksha helps ordinary Indian citizens identify scams and calculate safe loan commitments.</p>
            <button onClick={() => navigate('assistant')}>
              Ask AI assistant <ChevronRight size={14}/>
            </button>
          </div>
          <div className="profile-row">
            <div className="profile-avatar">C</div>
            <div className="profile-copy">
              <strong>College Design Project</strong>
              <span>Demo user account</span>
            </div>
            <ChevronDown size={15}/>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <button
          className="mobile-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        />
      )}

      {/* Main Area */}
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-button" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu size={20}/>
            </button>
            <div className="breadcrumb">
              Workspace <ChevronRight size={14}/>{' '}
              <strong>
                {navGroups.flatMap(g => g.items).find(i => i.id === active)?.label || 'Overview'}
              </strong>
            </div>
          </div>
          <div className="topbar-actions">
            <div className="secure-indicator">
              <span className="secure-dot"/>
              <span>Local environment active</span>
            </div>
            <button
              className="icon-button notification-button"
              onClick={() => toast('All safety alert queues are up to date.')}
              aria-label="Notifications"
            >
              <Bell size={18}/>
              <i/>
            </button>
            <div className="top-avatar">AR</div>
          </div>
        </header>

        <div className="page-content">
          {active === 'dashboard' && <DashboardTab navigate={navigate} toast={toast}/>}
          {active === 'check' && <CheckTab toast={toast}/>}
          {active === 'transactions' && <TransactionsTab toast={toast}/>}
          {active === 'advisor' && <AdvisorTab toast={toast}/>}
          {active === 'assistant' && <AssistantTab toast={toast}/>}
          {active === 'recovery' && <RecoveryTab toast={toast}/>}
          {active === 'analyst' && <AnalystTab toast={toast}/>}
        </div>

        <footer className="footer">
          <span>© 2026 ArthRaksha · AI-Powered Financial Safety and Advisory System</span>
          <span><Shield size={13}/> Educational Assistant · Not certified financial advice</span>
          <span>Grounded in RBI, SEBI, NPCI & I4C guidance</span>
        </footer>
      </main>

      {/* Toast Notification */}
      {notice && (
        <div className="toast">
          <CheckCircle2 size={17}/>
          <span>{notice}</span>
        </div>
      )}
    </div>
  )
}
