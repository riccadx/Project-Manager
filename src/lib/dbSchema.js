import { turso } from '@/lib/turso';

let projectsSchemaReady = false;

/** 既存 Turso DB に不足列を追加する */
export async function ensureProjectsSchema() {
  if (!turso || projectsSchemaReady) return;

  const migrations = [
    { name: 'project_type', type: "TEXT DEFAULT 'development'" },
    { name: 'assigned_to', type: "TEXT DEFAULT ''" },
    { name: 'github_repo', type: "TEXT DEFAULT ''" },
    { name: 'github_clone_path', type: "TEXT DEFAULT ''" },
  ];

  for (const col of migrations) {
    try {
      await turso.execute(`ALTER TABLE projects ADD COLUMN ${col.name} ${col.type}`);
    } catch {
      // 列が既にある場合は無視
    }
  }

  projectsSchemaReady = true;
}
