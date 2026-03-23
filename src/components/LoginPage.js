'use client';

import { useState } from 'react';
import { useUser } from '@/lib/userContext';
import { useTheme } from '@/lib/themeContext';
import { PRESET_AVATARS } from '@/lib/constants';

export default function LoginPage() {
  const { login, members, needsSetup, setupAdmin } = useUser();
  const { theme, toggleTheme } = useTheme();

  // Setup state
  const [setupName, setSetupName] = useState('');
  const [setupAvatar, setSetupAvatar] = useState('👨‍💻');

  // Login state
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSetup(e) {
    e.preventDefault();
    if (setupName.trim()) {
      const admin = await setupAdmin(setupName.trim(), setupAvatar);
      if (admin) {
        // Auto-login after setup
        setSelectedMemberId(admin.id);
      }
      setError('');
    }
  }

  function handleLogin(e) {
    e.preventDefault();
    setError('');
    if (!selectedMemberId) {
      setError('メンバーを選択してください');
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
          <p className="login-subtitle">AI開発プロジェクト管理</p>

          <div className="login-form-card">
            <h1 className="login-form-title">🛠️ 初期セットアップ</h1>
            <p className="login-form-desc">管理者アカウントを作成してDevSyncを始めましょう</p>

            <form onSubmit={handleSetup}>
              <div style={{ marginBottom: 'var(--sp-5)' }}>
                <label className="form-label">アバター</label>
                <div className="login-avatars">
                  {PRESET_AVATARS.map(emoji => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setSetupAvatar(emoji)}
                      className={`login-avatar-btn ${setupAvatar === emoji ? 'selected' : ''}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">管理者名 *</label>
                <input
                  type="text"
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  placeholder="例：田中"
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
                🚀 管理者として登録
              </button>
            </form>
          </div>

          <p className="login-hint">最初のユーザーが管理者になります</p>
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
        <p className="login-subtitle">AI開発プロジェクト管理</p>

        <div className="login-form-card">
          <h1 className="login-form-title">ログイン</h1>
          <p className="login-form-desc">メンバーを選択してログイン</p>

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">メンバー *</label>
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                required
              >
                <option value="">-- 名前を選択 --</option>
                {members.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.avatar} {m.name}{m.role === 'admin' ? '（管理者）' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">パスワード *</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="パスワードを入力"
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
              🔐 ログイン
            </button>
          </form>
        </div>

        <p className="login-hint">全メンバー共通パスワードです</p>
      </div>
    </div>
  );
}
