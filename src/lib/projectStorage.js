import { turso } from '@/lib/turso';
import { DEMO_PROJECT_FOLDERS, DEMO_PROJECT_ITEMS } from '@/lib/constants';

let storageSchemaReady = false;

/** Turso 利用時に project_folders / project_items を用意する */
export async function ensureProjectStorageTables() {
  if (!turso || storageSchemaReady) return;
  await turso.execute(`
    CREATE TABLE IF NOT EXISTS project_folders (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      parent_id TEXT DEFAULT '',
      name TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);
  await turso.execute(`
    CREATE TABLE IF NOT EXISTS project_items (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      folder_id TEXT DEFAULT '',
      item_type TEXT NOT NULL,
      name TEXT NOT NULL,
      content TEXT DEFAULT '',
      file_url TEXT DEFAULT '',
      link_url TEXT DEFAULT '',
      mime_type TEXT DEFAULT '',
      file_size INTEGER DEFAULT 0,
      created_by TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);
  storageSchemaReady = true;
}

export function getDemoStorage(projectId) {
  return {
    folders: DEMO_PROJECT_FOLDERS.filter(f => f.project_id === projectId),
    items: DEMO_PROJECT_ITEMS.filter(i => i.project_id === projectId),
  };
}

export function deleteDemoFolderRecursive(projectId, folderId) {
  const folder = DEMO_PROJECT_FOLDERS.find(f => f.id === folderId && f.project_id === projectId);
  if (!folder) return;
  const childFolders = DEMO_PROJECT_FOLDERS.filter(
    f => f.parent_id === folderId && f.project_id === projectId
  );
  childFolders.forEach(cf => deleteDemoFolderRecursive(projectId, cf.id));
  for (let i = DEMO_PROJECT_ITEMS.length - 1; i >= 0; i--) {
    if (DEMO_PROJECT_ITEMS[i].project_id === projectId && DEMO_PROJECT_ITEMS[i].folder_id === folderId) {
      DEMO_PROJECT_ITEMS.splice(i, 1);
    }
  }
  const fi = DEMO_PROJECT_FOLDERS.findIndex(f => f.id === folderId && f.project_id === projectId);
  if (fi >= 0) DEMO_PROJECT_FOLDERS.splice(fi, 1);
}

/** 親フォルダが同じプロジェクトに属するか（空文字はルート） */
export async function assertFolderInProject(projectId, folderId) {
  if (!folderId) return true;
  if (!turso) {
    return DEMO_PROJECT_FOLDERS.some(f => f.id === folderId && f.project_id === projectId);
  }
  const res = await turso.execute({
    sql: 'SELECT id FROM project_folders WHERE id = ? AND project_id = ?',
    args: [folderId, projectId],
  });
  return res.rows.length > 0;
}
