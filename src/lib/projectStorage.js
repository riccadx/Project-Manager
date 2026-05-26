import { turso } from '@/lib/turso';
import { DEFAULT_GENERAL_FOLDERS, DEMO_PROJECT_FOLDERS, DEMO_PROJECT_ITEMS } from '@/lib/constants';

function newId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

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

export async function seedGeneralProjectFolders(projectId) {
  const now = new Date().toISOString();

  if (!turso) {
    DEFAULT_GENERAL_FOLDERS.forEach((name, i) => {
      DEMO_PROJECT_FOLDERS.push({
        id: newId('df'),
        project_id: projectId,
        parent_id: '',
        name,
        sort_order: i,
        created_at: now,
      });
    });
    return;
  }

  await ensureProjectStorageTables();

  for (let i = 0; i < DEFAULT_GENERAL_FOLDERS.length; i++) {
    await turso.execute({
      sql: `INSERT INTO project_folders (id, project_id, parent_id, name, sort_order, created_at)
            VALUES (?, ?, '', ?, ?, ?)`,
      args: [newId('df'), projectId, DEFAULT_GENERAL_FOLDERS[i], i, now],
    });
  }
}

export function getDemoStorage(projectId) {
  return {
    folders: DEMO_PROJECT_FOLDERS.filter(f => f.project_id === projectId),
    items: DEMO_PROJECT_ITEMS.filter(i => i.project_id === projectId),
  };
}

export function deleteDemoFolderRecursive(folderId) {
  const childFolders = DEMO_PROJECT_FOLDERS.filter(f => f.parent_id === folderId);
  childFolders.forEach(cf => deleteDemoFolderRecursive(cf.id));
  const idxItems = DEMO_PROJECT_ITEMS.filter(i => i.folder_id === folderId);
  idxItems.forEach(item => {
    const i = DEMO_PROJECT_ITEMS.findIndex(x => x.id === item.id);
    if (i >= 0) DEMO_PROJECT_ITEMS.splice(i, 1);
  });
  const fi = DEMO_PROJECT_FOLDERS.findIndex(f => f.id === folderId);
  if (fi >= 0) DEMO_PROJECT_FOLDERS.splice(fi, 1);
}
