'use client';

import { useState, useEffect } from 'react';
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
  
  // Addons states
  const [addons, setAddons] = useState([]);
  const [newAddon, setNewAddon] = useState({ name: '', url: '', icon: '🔗' });
  const [loading, setLoading] = useState(false);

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

  // Fetch Addons
  async function fetchAddons() {
    try {
      const res = await fetch('/api/addons');
      const json = await res.json();
      if (json.data) {
        setAddons(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch addons:', err);
    }
  }

  useEffect(() => {
    fetchAddons();
  }, []);

  // Add Addon
  async function handleAddAddon(e) {
    e.preventDefault();
    if (!newAddon.name.trim() || !newAddon.url.trim()) {
      alert(t('settings.addonRequired'));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/addons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAddon),
      });
      if (res.ok) {
        setNewAddon({ name: '', url: '', icon: '🔗' });
        showToast(t('settings.saved'));
        await fetchAddons();
        // Dispatch custom event to let Sidebar know they need to re-fetch
        window.dispatchEvent(new Event('addons-updated'));
      } else {
        const errJson = await res.json();
        alert(`Error: ${errJson.error}`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to save add-on link');
    } finally {
      setLoading(false);
    }
  }

  // Delete Addon
  async function handleDeleteAddon(id) {
    if (!confirm(t('chat.revokeConfirm') || 'Are you sure?')) return;
    try {
      const res = await fetch(`/api/addons?id=${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        showToast(t('settings.saved'));
        await fetchAddons();
        window.dispatchEvent(new Event('addons-updated'));
      }
    } catch (err) {
      console.error(err);
    }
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

        <section className="settings-card card">
          <h2 className="settings-section-title">🔌 {t('settings.addons')}</h2>
          <p className="settings-section-desc">{t('settings.addonsDesc')}</p>

          <form onSubmit={handleAddAddon} className="addon-form" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)', marginBottom: 'var(--sp-4)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr', gap: 'var(--sp-2)' }}>
              <div>
                <label className="form-label" style={{ fontSize: '12px' }}>{t('settings.addonIcon')}</label>
                <input
                  type="text"
                  className="form-input"
                  style={{ textAlign: 'center' }}
                  value={newAddon.icon}
                  onChange={e => setNewAddon({ ...newAddon, icon: e.target.value })}
                  placeholder="🔗"
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '12px' }}>{t('settings.addonName')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={newAddon.name}
                  onChange={e => setNewAddon({ ...newAddon, name: e.target.value })}
                  placeholder="Slack Workspace"
                  required
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '12px' }}>{t('settings.addonUrl')}</label>
                <input
                  type="url"
                  className="form-input"
                  value={newAddon.url}
                  onChange={e => setNewAddon({ ...newAddon, url: e.target.value })}
                  placeholder="https://slack.com"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ alignSelf: 'flex-end', padding: 'var(--sp-2) var(--sp-4)' }}
            >
              {loading ? '...' : t('settings.addonAdd')}
            </button>
          </form>

          {addons.length > 0 && (
            <div className="table-scroll-wrap" style={{ marginTop: 'var(--sp-3)' }}>
              <table className="project-list-table task-list-table">
                <thead>
                  <tr>
                    <th style={{ width: '60px', textAlign: 'center' }}>Icon</th>
                    <th>{t('settings.addonName')}</th>
                    <th>{t('settings.addonUrl')}</th>
                    <th style={{ width: '80px', textAlign: 'center' }}>{t('settings.addonDelete')}</th>
                  </tr>
                </thead>
                <tbody>
                  {addons.map(addon => (
                    <tr key={addon.id}>
                      <td style={{ textAlign: 'center', fontSize: '18px' }}>{addon.icon}</td>
                      <td style={{ fontWeight: 'bold' }}>{addon.name}</td>
                      <td>
                        <a href={addon.url} target="_blank" rel="noopener noreferrer" className="link-hover" style={{ color: 'var(--accent)' }}>
                          {addon.url}
                        </a>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '2px 8px', fontSize: '11px', color: 'var(--danger)' }}
                          onClick={() => handleDeleteAddon(addon.id)}
                        >
                          {t('settings.addonDelete')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {toast && (
        <div className="toast toast-success settings-toast">{toast}</div>
      )}
    </AppLayout>
  );
}

