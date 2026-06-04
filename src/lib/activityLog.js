import { turso } from '@/lib/turso';
import { DEMO_ACTIVITY_LOGS } from '@/lib/constants';
import { ensureActivityLogsTable } from '@/lib/activityLogsSchema';

export function resolveLogProjectId(taskProjectId, fallbackProjectId) {
  const fromTask = (taskProjectId || '').trim();
  if (fromTask) return fromTask;
  return (fallbackProjectId || '').trim() || null;
}

function newLogId() {
  return `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function recordActivityLog({
  project_id,
  actor_name,
  actor_avatar,
  action,
  details,
}) {
  if (!project_id || !actor_name) return;

  const entry = {
    id: newLogId(),
    project_id,
    actor_name,
    actor_avatar: actor_avatar || '👨‍💻',
    action,
    details: details || '',
    created_at: new Date().toISOString(),
  };

  if (!turso) {
    DEMO_ACTIVITY_LOGS.unshift(entry);
    return;
  }

  await ensureActivityLogsTable();
  await turso.execute({
    sql: `INSERT INTO activity_logs (id, project_id, actor_name, actor_avatar, action, details, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      entry.id,
      entry.project_id,
      entry.actor_name,
      entry.actor_avatar,
      entry.action,
      entry.details,
      entry.created_at,
    ],
  });
}

export async function logTaskStatusChange({
  project_id,
  task_title,
  actor_name,
  actor_avatar,
  previousStatus,
  newStatus,
}) {
  if (!project_id || !actor_name || !task_title) return;

  if (newStatus === 'done' && previousStatus !== 'done') {
    await recordActivityLog({
      project_id,
      actor_name,
      actor_avatar,
      action: 'task_completed',
      details: `タスクを完了: ${task_title}`,
    });
  } else if (previousStatus === 'done' && newStatus !== 'done') {
    await recordActivityLog({
      project_id,
      actor_name,
      actor_avatar,
      action: 'task_reopened',
      details: `タスクを未完了に戻した: ${task_title}`,
    });
  }
}
