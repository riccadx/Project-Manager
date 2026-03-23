'use client';

import { UserProvider } from '@/lib/userContext';
import { ThemeProvider } from '@/lib/themeContext';
import AuthGuard from '@/components/AuthGuard';

export default function ClientProviders({ children }) {
  return (
    <ThemeProvider>
      <UserProvider>
        <AuthGuard>
          {children}
        </AuthGuard>
      </UserProvider>
    </ThemeProvider>
  );
}
