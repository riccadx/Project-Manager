'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUser } from '@/lib/userContext';
import { useTheme } from '@/lib/themeContext';
import ProfileAvatarModal from '@/components/ProfileAvatarModal';
import MemberAvatar from '@/components/MemberAvatar';

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout, isAdmin } = useUser();
  const { theme, toggleTheme } = useTheme();
  const [showProfileModal, setShowProfileModal] = useState(false);

  const navItems = [
    { href: '/', icon: '📊', label: 'ダッシュボード' },
    { href: '/chat', icon: '💬', label: 'チャット' },
    { href: '/memos', icon: '📝', label: 'メモ' },
    { href: '/projects/new', icon: '＋', label: '新規プロジェクト' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">D</div>
          <div>
            <div className="sidebar-logo-text">大森部屋</div>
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
      </nav>

      {user && (
        <div className="sidebar-user">
          <button
            type="button"
            className="sidebar-user-info sidebar-user-info--clickable"
            onClick={() => setShowProfileModal(true)}
            title="プロフィールアイコンを編集"
          >
            <div className="sidebar-avatar-wrap sidebar-avatar--editable">
              <MemberAvatar avatar={user.avatar} alt={user.name} size="sm" className="sidebar-member-avatar" />
              <span className="sidebar-avatar-edit" aria-hidden>✎</span>
            </div>
            <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
              <div className="sidebar-user-name">{user.name}</div>
              <div className="sidebar-user-status">アイコンをタップして変更</div>
            </div>
          </button>
          <button onClick={logout} className="sidebar-logout">
            ログアウト
          </button>
        </div>
      )}

      <ProfileAvatarModal open={showProfileModal} onClose={() => setShowProfileModal(false)} />
    </aside>
  );
}
