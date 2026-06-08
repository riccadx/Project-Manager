'use client';

import { useState, useMemo, useEffect } from 'react';
import { useUser } from '@/lib/userContext';
import { useTheme } from '@/lib/themeContext';
import { sortMembersForDisplay } from '@/lib/constants';
import { avatarSelectLabel } from '@/lib/avatarUtils';
import { useLocale } from '@/lib/localeContext';

export default function LoginPage() {
  const { login, members, needsSetup, setupAdmin } = useUser();
  const defaultPassword = process.env.NEXT_PUBLIC_APP_PASSWORD || 'devsync2026';
  const { theme, toggleTheme } = useTheme();
  const { t } = useLocale();

  // Setup state
  const [setupName, setSetupName] = useState('');

  // Login state
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const sortedMembers = useMemo(
    () => sortMembersForDisplay(members),
    [members]
  );

  useEffect(() => {
    try {
      const lastId = localStorage.getItem('devsync_last_member');
      if (lastId && members.some((m) => m.id === lastId)) {
        setSelectedMemberId(lastId);
      }
    } catch {
      // ignore
    }
  }, [members]);

  async function handleSetup(e) {
    e.preventDefault();
    if (setupName.trim()) {
      const admin = await setupAdmin(setupName.trim(), '👨‍💻');
      if (admin) {
        const result = login(admin.id, password || defaultPassword, admin);
        if (!result.success) {
          setSelectedMemberId(admin.id);
        }
      }
      setError('');
    }
  }

  function handleLogin(e) {
    e.preventDefault();
    setError('');
    if (!selectedMemberId) {
      setError(t('login.selectMemberError'));
      return;
    }
    const result = login(selectedMemberId, password);
    if (!result.success) {
      setError(result.error);
    }
  }

  // ── Initial Setup Screen ──
  if (needsSetup) {
    return (
      <div className="login-page">
        <button onClick={toggleTheme} className="theme-toggle-float">
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
        <div className="login-card">
          <div className="login-brand">
            <div className="login-brand-icon">D</div>
            <span className="login-brand-name">DevSync</span>
          </div>
          <p className="login-subtitle">{t('login.subtitle')}</p>

          <div className="login-form-card">
            <h1 className="login-form-title">{t('login.setupFormTitle')}</h1>
            <p className="login-form-desc">{t('login.setupFormDesc')}</p>

            <form onSubmit={handleSetup}>
              <div className="form-group">
                <label className="form-label">{t('login.adminName')} *</label>
                <input
                  type="text"
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  autoFocus
                  required
                  style={{ textAlign: 'center' }}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={!setupName.trim()}
                style={{ width: '100%', padding: 'var(--sp-3)' }}
              >
                {t('login.registerAdmin')}
              </button>
            </form>
          </div>

          <p className="login-hint">{t('login.firstUserHint')}</p>
        </div>
      </div>
    );
  }

  // ── Login Screen ──
  return (
    <div className="login-page">
      <button onClick={toggleTheme} className="theme-toggle-float">
        {theme === 'dark' ? '☀️' : '🌙'}
      </button>
      <div className="login-card">
        <div className="login-brand">
          <div className="login-brand-icon">D</div>
          <span className="login-brand-name">DevSync</span>
        </div>
        <p className="login-subtitle">{t('login.subtitle')}</p>

        <div className="login-form-card">
          <h1 className="login-form-title">{t('login.title')}</h1>
          <p className="login-form-desc">{t('login.desc')}</p>

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">{t('login.member')} *</label>
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                required
              >
                <option value="">{t('login.selectMember')}</option>
                {sortedMembers.map(m => (
                  <option key={m.id} value={m.id}>
                    {avatarSelectLabel(m.avatar, m.name)}{m.role === 'admin' ? t('login.adminSuffix') : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">{t('login.password')} *</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ textAlign: 'center' }}
              />
            </div>

            {error && (
              <div className="login-error">
                ⚠️ {error}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={!selectedMemberId || !password}
              style={{ width: '100%', padding: 'var(--sp-3)' }}
            >
              {t('login.passwordBtn')}
            </button>
          </form>
        </div>

        <p className="login-hint">{t('login.hint')}</p>
      </div>
    </div>
  );
}
