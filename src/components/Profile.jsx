import React from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { t } from '../i18n.js';

export default function Profile({ user, onLogout, loading }) {
  const { language } = useLanguage();

  if (!user) return null;

  return (
    <div className="auth-form profile-form">
      <h2>{t('account', language)}</h2>
      <div className="profile-details">
        <div className="profile-avatar-large">
          {(user.full_name || user.fullName || 'U')?.[0]?.toUpperCase()}
        </div>
        <div className="profile-info-group">
          <label>{t('fullNameLabel', language)}</label>
          <div className="profile-value">{user.full_name || user.fullName}</div>
        </div>
        <div className="profile-info-group">
          <label>{t('emailLabel', language)}</label>
          <div className="profile-value">{user.email}</div>
        </div>
        {user.role && (
          <div className="profile-info-group">
            <label>{t('roleLabel', language)}</label>
            <div className="profile-badge">{user.role}</div>
          </div>
        )}
      </div>
      <button className="button-primary profile-logout-btn-full" onClick={onLogout} disabled={loading}>
        {loading ? t('loggingOut', language) : t('logout', language)}
      </button>
    </div>
  );
}
