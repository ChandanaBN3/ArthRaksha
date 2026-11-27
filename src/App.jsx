import { useState, useEffect } from 'react'
import { useLanguage } from './context/LanguageContext.jsx'
import { t } from './i18n.js'
import { api } from './api.js'
import AuthModal from './components/AuthModal.jsx'
import {
  Activity, Bell, Bot, CheckCircle2, ChevronDown, ChevronRight,
  CircleHelp, Fingerprint, IndianRupee, LayoutDashboard, LifeBuoy,
  LogOut, Menu, Shield, ShieldCheck, Wallet, X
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
    labelKey: 'workspaceGroup',
    label: 'WORKSPACE',
    items: [
      { id: 'dashboard', labelKey: 'navHome', fallback: 'Overview', icon: LayoutDashboard },
      { id: 'check', labelKey: 'navCheckMessage', fallback: 'Check before you act', icon: ShieldCheck, tag: 'AI' },
      { id: 'transactions', labelKey: 'navTransactions', fallback: 'Transaction monitor', icon: Activity },
      { id: 'advisor', labelKey: 'navAdvisor', fallback: 'Financial advisor', icon: Wallet },
    ]
  },
  {
    labelKey: 'supportSafetyGroup',
    label: 'SUPPORT & SAFETY',
    items: [
      { id: 'assistant', labelKey: 'navAssistant', fallback: 'AI assistant', icon: Bot, tag: 'RAG' },
      { id: 'recovery', labelKey: 'navRecovery', fallback: 'Fraud recovery', icon: LifeBuoy, tag: '1930' },
    ]
  },
  {
    labelKey: 'governanceGroup',
    label: 'GOVERNANCE',
    items: [
      { id: 'analyst', labelKey: 'navAnalyst', fallback: 'Analyst console', icon: Fingerprint, tag: 'Audit' },
    ]
  },
]

export default function App() {
  const { language, setLanguage, LANGUAGES } = useLanguage();
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup' | 'profile'

  // Load current user on mount
  useEffect(() => {
    api.authMe().then((res) => {
      if (res && res.authenticated && res.user) {
        setUser(res.user);
      } else if (res && res.user) {
        setUser(res.user);
      } else {
        setUser(null);
      }
    }).catch(() => {
      setUser(null);
    });
  }, []);

  const openAuth = (mode = null) => {
    if (mode) {
      setAuthMode(mode);
    } else {
      setAuthMode(user ? 'profile' : 'login');
    }
    setAuthOpen(true);
  };
  const closeAuth = () => setAuthOpen(false);

  const handleDirectLogout = async () => {
    try {
      await api.authLogout();
      setUser(null);
      toast(t('logoutSuccess', language));
    } catch (err) {
      console.warn('Direct logout error:', err);
      toast(t('logoutFailed', language));
    }
  };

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
            <div className="brand-sub">{t('brandSub', language)}</div>
          </div>
          <button className="icon-button close-mobile" onClick={() => setMobileOpen(false)} aria-label={t('closeMenu', language)}>
            <X size={19}/>
          </button>
        </div>

        <div className="workspace-switch">
          <div className="workspace-avatar">AR</div>
          <div className="workspace-copy">
            <strong>{t('workspaceTitle', language)}</strong>
            <span>{t('workspaceSub', language)}</span>
          </div>
          <ChevronDown size={15} className="muted-icon"/>
        </div>

        <nav className="navigation">
          {navGroups.map(group => (
            <div className="nav-group" key={group.labelKey || group.label}>
              <div className="nav-label">{group.labelKey ? t(group.labelKey, language) : group.label}</div>
              {group.items.map(item => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    className={`nav-item ${active === item.id ? 'active' : ''}`}
                    onClick={() => navigate(item.id)}
                  >
                    <Icon size={18}/>
                    <span>{item.labelKey ? t(item.labelKey, language) : item.fallback}</span>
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
            <strong>{t('needGuidance', language)}</strong>
            <p>{t('needGuidanceDesc', language)}</p>
            <button onClick={() => navigate('assistant')}>
              {t('askAiAssistant', language)} <ChevronRight size={14}/>
            </button>
          </div>
          <div
            className="profile-row"
            onClick={() => openAuth(user ? 'profile' : 'login')}
            role="button"
            tabIndex={0}
            aria-label={user ? (user.full_name || user.fullName) : t('guestUser', language)}
          >
            <div className="profile-avatar">
              {user ? (user.full_name?.[0]?.toUpperCase() || user.fullName?.[0]?.toUpperCase() || 'U') : 'AR'}
            </div>
            <div className="profile-copy">
              {user ? (
                <>
                  <strong title={user.full_name || user.fullName}>{user.full_name || user.fullName}</strong>
                  <span title={user.email}>{user.email}</span>
                </>
              ) : (
                <>
                  <strong>{t('guestUser', language)}</strong>
                  <span>{t('clickToLogin', language)}</span>
                </>
              )}
            </div>
            {user ? (
              <button
                type="button"
                className="profile-logout-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDirectLogout();
                }}
                title={t('logout', language)}
                aria-label={t('logout', language)}
              >
                <LogOut size={15}/>
              </button>
            ) : (
              <ChevronRight size={15} className="muted-icon"/>
            )}
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <button
          className="mobile-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-label={t('closeMenu', language)}
        />
      )}

      {/* Main Area */}
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-button" onClick={() => setMobileOpen(true)} aria-label={t('openMenu', language)}>
              <Menu size={20}/>
            </button>
            <div className="breadcrumb">
              {t('workspaceBreadcrumb', language)} <ChevronRight size={14}/>{' '}
              <strong>
                {(() => {
                  const curr = navGroups.flatMap(g => g.items).find(i => i.id === active);
                  return curr ? (curr.labelKey ? t(curr.labelKey, language) : curr.fallback) : t('navHome', language);
                })()}
              </strong>
            </div>
          </div>
          <div className="topbar-actions">
            <div className="secure-indicator">
              <span className="secure-dot"/>
              <span>{t('localEnvActive', language)}</span>
            </div>
            <button
              className="icon-button notification-button"
              onClick={() => toast(t('safetyAlertsUpToDate', language))}
              aria-label={t('notifications', language)}
            >
              <Bell size={18}/>
              <i/>
            </button>
            <select
              className="lang-selector"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label={t('languageLabel', language)}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName}
                </option>
              ))}
            </select>
            {user ? (
              <button
                type="button"
                className="top-account-btn"
                onClick={() => openAuth('profile')}
                title={user.full_name || user.fullName}
                aria-label={t('account', language)}
              >
                <span className="top-avatar">
                  {user.full_name?.[0]?.toUpperCase() || user.fullName?.[0]?.toUpperCase() || 'U'}
                </span>
                <span className="top-user-name">
                  {user.full_name || user.fullName}
                </span>
              </button>
            ) : (
              <button
                type="button"
                className="top-login-btn"
                onClick={() => openAuth('login')}
                aria-label={t('login', language)}
              >
                <span className="top-avatar top-avatar-guest">AR</span>
                <span className="top-login-text">{t('login', language)}</span>
              </button>
            )}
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
          <span>{t('footerCopyright', language)}</span>
          <span><Shield size={13}/> {t('footerEducational', language)}</span>
          <span>{t('footerGrounded', language)}</span>
        </footer>
      </main>

      {authOpen && (
        <AuthModal
          user={user}
          setUser={setUser}
          initialMode={authMode}
          onClose={closeAuth}
          toast={toast}
        />
      )}
    </div>
  );
}
