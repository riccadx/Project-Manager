'use client';

import { useSidebarNav } from '@/lib/sidebarNavContext';
import { useLocale } from '@/lib/localeContext';

export default function SidebarToggleButton({ className = '', inline = false }) {
  const { open, toggle } = useSidebarNav();
  const { t } = useLocale();

  if (open) return null;

  return (
    <button
      type="button"
      className={`sidebar-toggle-btn${inline ? ' sidebar-toggle-btn--inline' : ''}${className ? ` ${className}` : ''}`}
      onClick={toggle}
      aria-label={t('sidebar.show')}
      aria-expanded={false}
    >
      <span aria-hidden>☰</span>
    </button>
  );
}
