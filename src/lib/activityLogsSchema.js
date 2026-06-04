import { turso } from '@/lib/turso';

let activityLogsSchemaReady = false;

export async function ensureActivityLogsTable() {
  if (!turso || activityLogsSchemaReady) return;
  await turso.execute(`
    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      actor_avatar TEXT DEFAULT '👨‍💻',
      action TEXT NOT NULL,
      details TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);
  activityLogsSchemaReady = true;
}
