/** 未完了を上、完了を下 — 同一グループ内は sort_order → 更新日時 */
export function compareTasksForDisplay(a, b) {
  const aDone = a.status === 'done' ? 1 : 0;
  const bDone = b.status === 'done' ? 1 : 0;
  if (aDone !== bDone) return aDone - bDone;
  const orderDiff = (a.sort_order || 0) - (b.sort_order || 0);
  if (orderDiff !== 0) return orderDiff;
  return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
}

export function sortTasksForDisplay(tasks) {
  return [...tasks].sort(compareTasksForDisplay);
}

/** 一覧の末尾（完了タスクの積み上げ用） */
export function nextSortOrderAtBottom(tasks, projectId) {
  const pool = projectId
    ? tasks.filter(t => (t.project_id || '') === projectId)
    : tasks;
  if (pool.length === 0) return 0;
  return Math.max(...pool.map(t => Number(t.sort_order) || 0)) + 1;
}

export function bumpTaskToBottomInList(tasks, taskId, newStatus) {
  const maxOrder = Math.max(-1, ...tasks.map(t => Number(t.sort_order) || 0));
  return tasks.map(t =>
    t.id === taskId
      ? { ...t, status: newStatus, sort_order: newStatus === 'done' ? maxOrder + 1 : t.sort_order }
      : t
  );
}

export async function getNextBottomSortOrderForProject(turso, projectId) {
  if (!projectId) return 0;
  const maxRes = await turso.execute({
    sql: 'SELECT COALESCE(MAX(sort_order), -1) AS m FROM tasks WHERE project_id = ?',
    args: [projectId],
  });
  return Number(maxRes.rows[0]?.m ?? -1) + 1;
}

export async function assignTaskSortOrderToBottom(turso, taskId, projectId) {
  const next = await getNextBottomSortOrderForProject(turso, projectId);
  await turso.execute({
    sql: 'UPDATE tasks SET sort_order = ? WHERE id = ?',
    args: [next, taskId],
  });
  return next;
}

export function demoAssignTaskSortOrderToBottom(allTasks, taskId) {
  const task = allTasks.find(t => t.id === taskId);
  if (!task) return;
  const projectId = task.project_id || '';
  const next = nextSortOrderAtBottom(allTasks, projectId || undefined);
  task.sort_order = next;
}
