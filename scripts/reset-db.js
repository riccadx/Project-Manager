import { createClient } from '@libsql/client';

async function main() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url || !authToken) {
    console.error('❌ TURSO_DATABASE_URL と TURSO_AUTH_TOKEN を .env.local に設定してください');
    process.exit(1);
  }

  const client = createClient({ url, authToken });

  console.log('🧹 データベースのデータをリフレッシュ（削除）中...\n');

  const tables = [
    'comments',
    'tasks',
    'activity_logs',
    'handoff_notes',
    'projects'
    // members は残す場合はここに含めない
  ];

  for (const table of tables) {
    try {
      await client.execute(`DELETE FROM ${table}`);
      console.log(`✅ ${table} のデータを削除しました`);
    } catch (err) {
      console.error(`❌ ${table} の削除に失敗しました:`, err.message);
    }
  }

  console.log('\n✨ リフレッシュが完了しました！');
}

main().catch(err => {
  console.error('❌ エラー:', err.message);
  process.exit(1);
});
