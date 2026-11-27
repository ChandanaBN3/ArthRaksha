import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { t } from '../i18n.js';
import { api } from '../api.js';
import Login from './Login.jsx';
import Signup from './Signup.jsx';
import Profile from './Profile.jsx';

export default function AuthModal({ user, setUser, onClose, initialMode = 'login', toast }) {
  const { language } = useLanguage();
  const [mode, setMode] = useState(user ? (initialMode || 'profile') : (initialMode === 'profile' ? 'login' : initialMode));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && initialMode === 'profile') {
      setMode('profile');
    } else if (!user && initialMode === 'profile') {
      setMode('login');
    } else if (initialMode) {
      setMode(initialMode);
    }
  }, [initialMode, user]);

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
      const userData = res.user || (await api.authMe()).user;
      setUser(userData);
      if (toast) toast(t('loginSuccess', language));
      onClose();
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
      const res = await api.authRegister(data);
      const userData = res.user || (await api.authMe()).user;
      setUser(userData);
      if (toast) toast(t('loginSuccess', language));
      onClose();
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
      if (toast) toast(t('logoutSuccess', language));
      onClose();
    } catch (e) {
      console.warn('Logout error', e);
      setError(e.message || t('logoutFailed', language));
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
