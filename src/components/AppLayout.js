'use client';

import { usePathname } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import SidebarToggleButton from '@/components/SidebarToggleButton';
import { useSidebarNav } from '@/lib/sidebarNavContext';
import { useLocale } from '@/lib/localeContext';

export default function AppLayout({ children }) {
  const pathname = usePathname();
  const { open, close, isMobile } = useSidebarNav();
  const { t } = useLocale();
  const hideFixedToggle = pathname === '/chat';

  return (
    <div className={`app-layout${open ? ' sidebar-open' : ' sidebar-collapsed'}`}>
      {!hideFixedToggle && <SidebarToggleButton />}
      {isMobile && open && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label={t('mobile.closeMenu')}
          onClick={close}
        />
      )}
      <Sidebar />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
