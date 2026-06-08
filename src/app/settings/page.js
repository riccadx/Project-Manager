'use client';

import { useState } from 'react';
import AppLayout from '@/components/AppLayout';
import { useLocale } from '@/lib/localeContext';
import { translations } from '@/lib/i18n/translations';
import { useChatNotifications } from '@/lib/chatNotificationContext';
import { useUser } from '@/lib/userContext';

export default function SettingsPage() {
  const { locale, setLocale, t } = useLocale();
  const { enabled: chatSoundEnabled, setEnabled: setChatSoundEnabled } = useChatNotifications();
  const { user } = useUser();
  const [toast, setToast] = useState(null);

  function showToast(message) {
    setToast(message);
    setTimeout(() => setToast(null), 2000);
  }

  async function handleChatSoundToggle() {
    await setChatSoundEnabled(!chatSoundEnabled);
    showToast(t('settings.saved'));
  }

  function handleLocaleChange(next) {
    setLocale(next);
    showToast(translations[next]['settings.saved']);
  }

  return (
    <AppLayout>
      <div className="page-container settings-page">
        <header className="settings-header">
          <h1 className="settings-title">⚙️ {t('settings.title')}</h1>
          <p className="settings-subtitle">{t('settings.subtitle')}</p>
        </header>

        <section className="settings-card card">
          <h2 className="settings-section-title">{t('settings.language')}</h2>
          <p className="settings-section-desc">{t('settings.languageDesc')}</p>
          <div className="settings-toggle-group" role="group" aria-label={t('settings.language')}>
            <button
              type="button"
              className={`settings-option-btn ${locale === 'ja' ? 'is-active' : ''}`}
              onClick={() => handleLocaleChange('ja')}
            >
              🇯🇵 {t('settings.langJa')}
            </button>
            <button
              type="button"
              className={`settings-option-btn ${locale === 'en' ? 'is-active' : ''}`}
              onClick={() => handleLocaleChange('en')}
            >
              🇺🇸 {t('settings.langEn')}
            </button>
          </div>
        </section>

        <section className="settings-card card">
          <h2 className="settings-section-title">{t('settings.notifications')}</h2>
          <p className="settings-section-desc">{t('settings.notificationsDesc')}</p>
          {!user ? (
            <p className="settings-muted">{t('chat.loginToSend')}</p>
          ) : (
            <div className="settings-row">
              <div className="settings-row-text">
                <div className="settings-row-label">🔔 {t('settings.chatSound')}</div>
                <div className="settings-row-hint">
                  {chatSoundEnabled ? t('settings.chatSoundOn') : t('settings.chatSoundOff')}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={chatSoundEnabled}
                className={`settings-switch ${chatSoundEnabled ? 'is-on' : ''}`}
                onClick={handleChatSoundToggle}
              >
                <span className="settings-switch-thumb" />
              </button>
            </div>
          )}
          <p className="settings-footnote">{t('settings.chatSoundHint')}</p>
        </section>
      </div>

      {toast && (
        <div className="toast toast-success settings-toast">{toast}</div>
      )}
    </AppLayout>
  );
}
