import './globals.css';
import ClientProviders from '@/components/ClientProviders';

export const metadata = {
  title: '大森部屋プロジェクト',
  description: '大森部屋のプロジェクト・タスク管理システム',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ja">
      <body>
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
