import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { t } from '../i18n.js';

export default function Login({ onSubmit, loading, error, switchTo }) {
  const { language } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      return;
    }
    onSubmit({ email: email.trim(), password });
  };

  return (
    <div className="auth-form login-form">
      <h2>{t('login', language)}</h2>
      {error && <div className="auth-error">{error}</div>}
      <form onSubmit={handleSubmit}>
        <label>
          {t('emailLabel', language)}
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
              autoComplete="current-password"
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
        <button type="submit" className="button-primary" disabled={loading}>
          {loading ? t('loggingIn', language) : t('login', language)}
        </button>
      </form>
      <p className="auth-switch">
        {t('noAccountPrompt', language)}{' '}
        <button type="button" className="text-button" onClick={switchTo}>
          {t('signupBtn', language)}
        </button>
      </p>
    </div>
  );
}
