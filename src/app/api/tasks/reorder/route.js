import { turso } from '@/lib/turso';
import { DEMO_TASKS } from '@/lib/constants';
import { logTaskStatusChange, resolveLogProjectId } from '@/lib/activityLog';
import {
  demoAssignTaskSortOrderToBottom,
  getNextBottomSortOrderForProject,
} from '@/lib/taskOrder';
import { NextResponse } from 'next/server';

// PUT /api/tasks/reorder — Reorder tasks (for kanban drag & drop)
export async function PUT(request) {
  try {
    const { taskId, newStatus, newSortOrder, actor_name, actor_avatar, log_project_id } = await request.json();
    const now = new Date().toISOString();

    if (!turso) {
      const index = DEMO_TASKS.findIndex(t => t.id === taskId);
      if (index >= 0) {
        const prev = DEMO_TASKS[index];
        let sortOrder = newSortOrder;
        if (newStatus === 'done' && prev.status !== 'done') {
          demoAssignTaskSortOrderToBottom(DEMO_TASKS, taskId);
          sortOrder = DEMO_TASKS[index].sort_order;
        }
        DEMO_TASKS[index] = { ...prev, status: newStatus, sort_order: sortOrder, updated_at: now };
        const logProjectId = resolveLogProjectId(prev.project_id, log_project_id);
        if (actor_name && logProjectId && newStatus !== prev.status) {
          await logTaskStatusChange({
            project_id: logProjectId,
            task_title: prev.title,
            actor_name,
            actor_avatar,
            previousStatus: prev.status,
            newStatus,
          });
        }
      }
      return NextResponse.json({ success: true, isDemo: true });
    }

    const prevRes = await turso.execute({
      sql: 'SELECT status, title, project_id FROM tasks WHERE id = ?',
      args: [taskId],
    });
    const prev = prevRes.rows[0];

    let sortOrder = newSortOrder;
    const logProjectId = resolveLogProjectId(prev?.project_id, log_project_id);
    if (newStatus === 'done' && prev?.status !== 'done') {
      sortOrder = await getNextBottomSortOrderForProject(turso, logProjectId || prev?.project_id);
    }

    await turso.execute({
      sql: 'UPDATE tasks SET status = ?, sort_order = ?, updated_at = ? WHERE id = ?',
      args: [newStatus, sortOrder, now, taskId],
    });

    if (actor_name && logProjectId && newStatus !== prev?.status) {
      await logTaskStatusChange({
        project_id: logProjectId,
        task_title: prev.title,
        actor_name,
        actor_avatar,
        previousStatus: prev.status,
        newStatus,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
