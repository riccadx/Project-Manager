import { turso } from '@/lib/turso';

export function parseAssignedTo(assigned_to) {
  return (assigned_to || '').split(/,\s*/).filter(Boolean);
}

/** 管理者名を assigned_to に含める（既存の並びは維持、未登録のみ末尾に追加） */
export function mergeAdminsIntoAssignedTo(assigned_to, adminNames) {
  const list = parseAssignedTo(assigned_to);
  for (const name of adminNames) {
    if (name && !list.includes(name)) list.push(name);
  }
  return list.join(', ');
}

export async function fetchAdminMemberNames() {
  if (!turso) return [];
  const result = await turso.execute({
    sql: "SELECT name FROM members WHERE role = 'admin'",
  });
  return result.rows.map(row => row.name);
}

/** 全プロジェクトの assigned_to に管理者を追加 */
export async function ensureAllProjectsIncludeAdmins() {
  if (!turso) return;
  const adminNames = await fetchAdminMemberNames();
  if (adminNames.length === 0) return;

  const projects = await turso.execute({
    sql: 'SELECT id, assigned_to FROM projects',
  });

  for (const row of projects.rows) {
    const merged = mergeAdminsIntoAssignedTo(row.assigned_to, adminNames);
    if (merged !== (row.assigned_to || '')) {
      await turso.execute({
        sql: 'UPDATE projects SET assigned_to = ? WHERE id = ?',
        args: [merged, row.id],
      });
    }
  }
}

export async function ensureProjectIncludesAdmins(projectId, assigned_to) {
  const adminNames = await fetchAdminMemberNames();
  const merged = mergeAdminsIntoAssignedTo(assigned_to, adminNames);
  if (!turso || merged === (assigned_to || '')) {
    return merged;
  }
  await turso.execute({
    sql: 'UPDATE projects SET assigned_to = ? WHERE id = ?',
    args: [merged, projectId],
  });
  return merged;
}
