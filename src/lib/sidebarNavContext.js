'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';

const STORAGE_KEY = 'devsync_sidebar_open';
const MOBILE_MQ = '(max-width: 768px)';

const SidebarNavContext = createContext(null);

function readDesktopPreference() {
  if (typeof window === 'undefined') return true;
  return localStorage.getItem(STORAGE_KEY) !== '0';
}

function getInitialOpen() {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia(MOBILE_MQ).matches) return false;
  return readDesktopPreference();
}

export function SidebarNavProvider({ children }) {
  const [open, setOpen] = useState(getInitialOpen);
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(MOBILE_MQ).matches;
  });
  const pathname = usePathname();

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const onChange = () => {
      const mobile = mq.matches;
      setIsMobile(mobile);
      if (mobile) {
        setOpen(false);
      } else {
        setOpen(readDesktopPreference());
      }
    };
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (isMobile) setOpen(false);
  }, [pathname, isMobile]);

  useEffect(() => {
    if (!isMobile || !open) {
      document.body.style.overflow = '';
      return undefined;
    }
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open, isMobile]);

  const setOpenPersisted = useCallback((next) => {
    setOpen((prev) => {
      const value = typeof next === 'function' ? next(prev) : next;
      if (!isMobile && typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, value ? '1' : '0');
      }
      return value;
    });
  }, [isMobile]);

  const toggle = useCallback(() => {
    setOpenPersisted((v) => !v);
  }, [setOpenPersisted]);

  const close = useCallback(() => {
    setOpenPersisted(false);
  }, [setOpenPersisted]);

  const show = useCallback(() => {
    setOpenPersisted(true);
  }, [setOpenPersisted]);

  return (
    <SidebarNavContext.Provider value={{ open, isMobile, toggle, close, show }}>
      {children}
    </SidebarNavContext.Provider>
  );
}

export function useSidebarNav() {
  const ctx = useContext(SidebarNavContext);
  if (!ctx) {
    throw new Error('useSidebarNav must be used within SidebarNavProvider');
  }
  return ctx;
}
