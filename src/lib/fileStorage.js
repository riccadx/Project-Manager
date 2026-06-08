import { randomUUID } from 'crypto';
import { turso } from '@/lib/turso';

let schemaReady = false;

export async function ensureUploadedFilesTable() {
  if (!turso || schemaReady) return;
  await turso.execute(`
    CREATE TABLE IF NOT EXISTS uploaded_files (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      mime_type TEXT DEFAULT '',
      file_size INTEGER DEFAULT 0,
      data BLOB NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);
  schemaReady = true;
}

export async function saveUploadedFile({ buffer, name, mimeType, size }) {
  if (!turso) return null;
  await ensureUploadedFilesTable();
  const id = randomUUID();
  await turso.execute({
    sql: `INSERT INTO uploaded_files (id, name, mime_type, file_size, data, created_at)
          VALUES (?, ?, ?, ?, ?, ?)`,
    args: [id, name, mimeType || '', size, buffer, new Date().toISOString()],
  });
  return { id, url: `/api/files/${id}` };
}

export async function getUploadedFile(id) {
  if (!turso) return null;
  await ensureUploadedFilesTable();
  const result = await turso.execute({
    sql: 'SELECT name, mime_type, file_size, data FROM uploaded_files WHERE id = ?',
    args: [id],
  });
  return result.rows[0] || null;
}
