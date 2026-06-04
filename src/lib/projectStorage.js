import { turso } from '@/lib/turso';

/** デモモード用（Next.js でモジュール再読み込みしてもデータが消えにくいよう global に保持） */
function getDemoFolders() {
  if (!globalThis.__devsyncDemoFolders) globalThis.__devsyncDemoFolders = [];
  return globalThis.__devsyncDemoFolders;
}

function getDemoItems() {
  if (!globalThis.__devsyncDemoItems) globalThis.__devsyncDemoItems = [];
  return globalThis.__devsyncDemoItems;
}

/** Turso 利用時に project_folders / project_items を用意する */
export async function ensureProjectStorageTables() {
  if (!turso) return;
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
}

function normalizeFolder(row) {
  return {
    ...row,
    parent_id: row.parent_id ?? '',
    sort_order: Number(row.sort_order ?? 0),
  };
}

function normalizeItem(row) {
  return {
    ...row,
    folder_id: row.folder_id ?? '',
    file_size: Number(row.file_size ?? 0),
  };
}

export function getDemoStorage(projectId) {
  return {
    project_id: projectId,
    folders: getDemoFolders()
      .filter(f => f.project_id === projectId)
      .map(normalizeFolder),
    items: getDemoItems()
      .filter(i => i.project_id === projectId)
      .map(normalizeItem),
  };
}

export function pushDemoFolder(folder) {
  getDemoFolders().push(normalizeFolder(folder));
}

export function pushDemoItem(item) {
  getDemoItems().push(normalizeItem(item));
}

export function deleteDemoFolderRecursive(projectId, folderId) {
  const folders = getDemoFolders();
  const items = getDemoItems();
  const folder = folders.find(f => f.id === folderId && f.project_id === projectId);
  if (!folder) return;
  const childFolders = folders.filter(
    f => f.parent_id === folderId && f.project_id === projectId
  );
  childFolders.forEach(cf => deleteDemoFolderRecursive(projectId, cf.id));
  for (let i = items.length - 1; i >= 0; i--) {
    if (items[i].project_id === projectId && items[i].folder_id === folderId) {
      items.splice(i, 1);
    }
  }
  const fi = folders.findIndex(f => f.id === folderId && f.project_id === projectId);
  if (fi >= 0) folders.splice(fi, 1);
}

export function normalizeStorageRows(folders, items, projectId) {
  return {
    project_id: projectId,
    folders: (folders || []).map(normalizeFolder),
    items: (items || []).map(normalizeItem),
  };
}

/** 親フォルダが同じプロジェクトに属するか（空文字はルート） */
export async function assertFolderInProject(projectId, folderId) {
  if (!folderId) return true;
  if (!turso) {
    return getDemoFolders().some(f => f.id === folderId && f.project_id === projectId);
  }
  const res = await turso.execute({
    sql: 'SELECT id FROM project_folders WHERE id = ? AND project_id = ?',
    args: [folderId, projectId],
  });
  return res.rows.length > 0;
}
