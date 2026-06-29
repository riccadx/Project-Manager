'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUser } from '@/lib/userContext';
import { useLocale } from '@/lib/localeContext';
import { useChatNotifications } from '@/lib/chatNotificationContext';
import { useSidebarNav } from '@/lib/sidebarNavContext';
import ProfileAvatarModal from '@/components/ProfileAvatarModal';
import MemberAvatar from '@/components/MemberAvatar';

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout, isAdmin } = useUser();
  const { t } = useLocale();
  const { totalUnread } = useChatNotifications();
  const { open, close, isMobile } = useSidebarNav();

  function handleNavClick() {
    if (isMobile) close();
  }
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [addons, setAddons] = useState([]);

  async function fetchAddons() {
    try {
      const res = await fetch('/api/addons');
      const json = await res.json();
      if (json.data) {
        setAddons(json.data);
      }
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    fetchAddons();
    window.addEventListener('addons-updated', fetchAddons);
    return () => window.removeEventListener('addons-updated', fetchAddons);
  }, []);


  const navItems = [
    { href: '/', icon: '📊', labelKey: 'nav.dashboard' },
    { href: '/chat', icon: '💬', labelKey: 'nav.chat' },
    { href: '/memos', icon: '📝', labelKey: 'nav.memos' },
    { href: '/projects/new', icon: '＋', labelKey: 'nav.newProject' },
  ];

  return (
    <aside className={`sidebar${open ? ' open' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">D</div>
          <div>
            <div className="sidebar-logo-text">大森部屋</div>
            <div className="sidebar-logo-sub">Project Manager</div>
          </div>
        </div>
        <button
          type="button"
          className="sidebar-close-btn"
          onClick={close}
          aria-label={t('sidebar.hide')}
          title={t('sidebar.hide')}
        >
          ‹
        </button>
      </div>
      <nav className="sidebar-nav">
        <div className="sidebar-section-title">{t('nav.menu')}</div>
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`sidebar-link ${pathname === item.href ? 'active' : ''}`}
            onClick={handleNavClick}
          >
            <span className="sidebar-link-icon">{item.icon}</span>
            <span className="sidebar-link-label">{t(item.labelKey)}</span>
            {item.href === '/chat' && totalUnread > 0 && (
              <span className="sidebar-unread-badge">
                {totalUnread > 99 ? '99+' : totalUnread}
              </span>
            )}
          </Link>
        ))}

        <div className="sidebar-section-title" style={{ marginTop: 'var(--sp-4)' }}>{t('nav.settings')}</div>
        <Link
          href="/settings"
          className={`sidebar-link ${pathname === '/settings' ? 'active' : ''}`}
          onClick={handleNavClick}
        >
          <span className="sidebar-link-icon">⚙️</span>
          <span>{t('nav.appSettings')}</span>
        </Link>
        {user && (
          <Link
            href="/admin"
            className={`sidebar-link ${pathname === '/admin' ? 'active' : ''}`}
            onClick={handleNavClick}
          >
            <span className="sidebar-link-icon">👥</span>
            <span>{t('nav.memberAdmin')}</span>
          </Link>
        )}

        {addons.length > 0 && (
          <>
            <div className="sidebar-section-title" style={{ marginTop: 'var(--sp-4)' }}>{t('settings.addons')}</div>
            {addons.map((addon) => (
              <a
                key={addon.id}
                href={addon.url}
                target="_blank"
                rel="noopener noreferrer"
                className="sidebar-link"
                onClick={handleNavClick}
              >
                <span className="sidebar-link-icon">{addon.icon}</span>
                <span>{addon.name}</span>
              </a>
            ))}
          </>
        )}
      </nav>

      {user && (
        <div className="sidebar-user">
          <button
            type="button"
            className="sidebar-user-info sidebar-user-info--clickable"
            onClick={() => setShowProfileModal(true)}
            title={t('sidebar.editAvatarTitle')}
          >
            <div className="sidebar-avatar-wrap sidebar-avatar--editable">
              <MemberAvatar avatar={user.avatar} alt={user.name} size="sm" className="sidebar-member-avatar" />
              <span className="sidebar-avatar-edit" aria-hidden>✎</span>
            </div>
            <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
              <div className="sidebar-user-name">{user.name}</div>
              <div className="sidebar-user-status">{t('sidebar.editAvatar')}</div>
            </div>
          </button>
          <button onClick={logout} className="sidebar-logout">
            {t('sidebar.logout')}
          </button>
        </div>
      )}

      <ProfileAvatarModal open={showProfileModal} onClose={() => setShowProfileModal(false)} />
    </aside>
  );
}
