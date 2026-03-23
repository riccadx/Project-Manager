'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUser } from '@/lib/userContext';
import { useTheme } from '@/lib/themeContext';

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout, isAdmin } = useUser();
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { href: '/', icon: '📊', label: 'ダッシュボード' },
    { href: '/projects/new', icon: '＋', label: '新規プロジェクト' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">D</div>
          <div>
            <div className="sidebar-logo-text">DevSync</div>
            <div className="sidebar-logo-sub">Project Manager</div>
          </div>
        </div>
      </div>
      <nav className="sidebar-nav">
        <div className="sidebar-section-title">メニュー</div>
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`sidebar-link ${pathname === item.href ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}

        <div className="sidebar-section-title" style={{ marginTop: 'var(--sp-4)' }}>連携</div>
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          className="sidebar-link"
        >
          <span className="sidebar-link-icon">🔗</span>
          <span>GitHub</span>
          <span style={{
            marginLeft: 'auto', fontSize: '8px', padding: '2px 6px',
            borderRadius: 'var(--r-full)', background: 'rgba(52, 211, 153, 0.1)',
            color: 'var(--success)', fontWeight: 600,
          }}>
            接続中
          </span>
        </a>

        <div className="sidebar-section-title" style={{ marginTop: 'var(--sp-4)' }}>設定</div>
        {isAdmin && (
          <Link
            href="/admin"
            className={`sidebar-link ${pathname === '/admin' ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">👥</span>
            <span>メンバー管理</span>
          </Link>
        )}
        <button onClick={toggleTheme} className="sidebar-link" style={{ width: '100%', textAlign: 'left' }}>
          <span className="sidebar-link-icon">{theme === 'dark' ? '☀️' : '🌙'}</span>
          <span>{theme === 'dark' ? 'ライトモード' : 'ダークモード'}</span>
        </button>
      </nav>

      {user && (
        <div className="sidebar-user">
          <div className="sidebar-user-info">
            <div className="sidebar-avatar">{user.avatar}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="sidebar-user-name">{user.name}</div>
              <div className="sidebar-user-status">オンライン</div>
            </div>
          </div>
          <button onClick={logout} className="sidebar-logout">
            ログアウト
          </button>
        </div>
      )}
    </aside>
  );
}
