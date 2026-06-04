import { turso } from '@/lib/turso';

let memosSchemaReady = false;

export async function ensureMemosTable() {
  if (!turso || memosSchemaReady) return;
  await turso.execute(`
    CREATE TABLE IF NOT EXISTS memos (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_avatar TEXT DEFAULT '👨‍💻',
      title TEXT DEFAULT '',
      content TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);
  memosSchemaReady = true;
}
