import React from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { t } from '../i18n.js';

export default function Profile({ user, onLogout, loading }) {
  const { language } = useLanguage();

  return (
    <div className="auth-form profile-form">
      <h2>{t('account', language)}</h2>
      <p><strong>{t('nameLabel', language)}</strong> {user.full_name || user.fullName}</p>
      <p><strong>{t('emailLabel', language)}:</strong> {user.email}</p>
      <button className="button-primary" onClick={onLogout} disabled={loading}>
        {loading ? t('loggingOut', language) : t('logout', language)}
      </button>
    </div>
  );
}
