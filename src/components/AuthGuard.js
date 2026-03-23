'use client';

import { useUser } from '@/lib/userContext';
import LoginPage from './LoginPage';

export default function AuthGuard({ children }) {
  const { user, loading } = useUser();

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-primary)',
      }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return children;
}
