'use client';

import { UserProvider } from '@/lib/userContext';
import { ThemeProvider } from '@/lib/themeContext';
import { LocaleProvider } from '@/lib/localeContext';
import { ChatNotificationProvider } from '@/lib/chatNotificationContext';
import AuthGuard from '@/components/AuthGuard';

export default function ClientProviders({ children }) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <UserProvider>
          <ChatNotificationProvider>
            <AuthGuard>
              {children}
            </AuthGuard>
          </ChatNotificationProvider>
        </UserProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
