import './globals.css';
import ClientProviders from '@/components/ClientProviders';

export const metadata = {
  title: 'DevSync — AI開発プロジェクト進捗管理',
  description: 'AI駆動開発プロジェクトを一覧管理し、チームメンバーがスムーズに引き継げるシステム',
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
