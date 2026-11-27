import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { t } from '../i18n.js';

export default function Signup({ onSubmit, loading, error, switchTo }) {
  const { language } = useLanguage();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [clientError, setClientError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setClientError('');
    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) return;
    if (password !== confirmPassword) {
      setClientError(t('passwordsDontMatch', language));
      return;
    }
    if (password.length < 8) {
      setClientError(t('passwordTooShort', language));
      return;
    }
    onSubmit({ fullName: fullName.trim(), email: email.trim(), password, confirmPassword });
  };

  return (
    <div className="auth-form signup-form">
      <h2>{t('createAccount', language)}</h2>
      {(error || clientError) && <div className="auth-error">{error || clientError}</div>}
      <form onSubmit={handleSubmit}>
        <label>
          {t('fullNameLabel', language)}
          <input
            type="text"
            value={fullName}
            onChange={(e) => { setFullName(e.target.value); setClientError(''); }}
            autoComplete="name"
            required
          />
        </label>
        <label>
          {t('emailLabel', language)}
          <input
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setClientError(''); }}
            autoComplete="email"
            required
          />
        </label>
        <label>
          {t('passwordLabel', language)}
          <div className="password-input-wrapper">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="toggle-visibility"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? t('hidePassword', language) : t('showPassword', language)}
            >
              {showPassword ? '🙈' : '👁'}
            </button>
          </div>
        </label>
        <label>
          {t('confirmPasswordLabel', language)}
          <input
            type={showPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </label>
        <button type="submit" className="button-primary" disabled={loading}>
          {loading ? t('creatingAccount', language) : t('createAccount', language)}
        </button>
      </form>
      <p className="auth-switch">
        {t('hasAccountPrompt', language)}{' '}
        <button type="button" className="text-button" onClick={switchTo}>
          {t('login', language)}
        </button>
      </p>
    </div>
  );
}
