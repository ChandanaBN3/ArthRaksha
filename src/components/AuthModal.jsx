import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { t } from '../i18n.js';
import { api } from '../api.js';
import Login from './Login.jsx';
import Signup from './Signup.jsx';
import Profile from './Profile.jsx';

export default function AuthModal({ user, setUser, onClose }) {
  const { language } = useLanguage();
  const [mode, setMode] = useState(user ? 'profile' : 'login'); // 'login' | 'signup' | 'profile'
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Switch between login and signup when not authenticated
  const switchTo = (newMode) => {
    setError('');
    setMode(newMode);
  };

  const handleLogin = async (data) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.authLogin(data);
      // res contains userId and role
      const me = await api.authMe();
      setUser(me.user);
      setMode('profile');
    } catch (e) {
      setError(e.message || t('loginFailed', language));
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (data) => {
    setLoading(true);
    setError('');
    try {
      await api.authRegister(data);
      const me = await api.authMe();
      setUser(me.user);
      setMode('profile');
    } catch (e) {
      setError(e.message || t('registrationFailed', language));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await api.authLogout();
      setUser(null);
      setMode('login');
    } catch (e) {
      console.warn('Logout error', e);
    } finally {
      setLoading(false);
    }
  };

  // Close modal on Escape
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  return (
    <div className="auth-modal-backdrop" onClick={onClose} aria-modal="true" role="dialog">
      <div className="auth-modal" onClick={e => e.stopPropagation()}>
        {mode === 'login' && (
          <Login onSubmit={handleLogin} loading={loading} error={error} switchTo={() => switchTo('signup')} />
        )}
        {mode === 'signup' && (
          <Signup onSubmit={handleSignup} loading={loading} error={error} switchTo={() => switchTo('login')} />
        )}
        {mode === 'profile' && (
          <Profile user={user} onLogout={handleLogout} loading={loading} />
        )}
        <button className="auth-modal-close" onClick={onClose} aria-label={t('close', language)}>✕</button>
      </div>
    </div>
  );
}
