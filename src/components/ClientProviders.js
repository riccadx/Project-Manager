'use client';

import { UserProvider } from '@/lib/userContext';
import { ThemeProvider } from '@/lib/themeContext';
import { LocaleProvider } from '@/lib/localeContext';
import { ChatNotificationProvider } from '@/lib/chatNotificationContext';
import { SidebarNavProvider } from '@/lib/sidebarNavContext';
import AuthGuard from '@/components/AuthGuard';

export default function ClientProviders({ children }) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <UserProvider>
          <SidebarNavProvider>
            <ChatNotificationProvider>
              <AuthGuard>
                {children}
              </AuthGuard>
            </ChatNotificationProvider>
          </SidebarNavProvider>
        </UserProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
