'use client';

import { UserProvider } from '@/lib/userContext';
import { ThemeProvider } from '@/lib/themeContext';
import { ChatNotificationProvider } from '@/lib/chatNotificationContext';
import AuthGuard from '@/components/AuthGuard';

export default function ClientProviders({ children }) {
  return (
    <ThemeProvider>
      <UserProvider>
        <ChatNotificationProvider>
          <AuthGuard>
            {children}
          </AuthGuard>
        </ChatNotificationProvider>
      </UserProvider>
    </ThemeProvider>
  );
}
