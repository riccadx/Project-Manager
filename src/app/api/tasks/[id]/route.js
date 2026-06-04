import { turso } from '@/lib/turso';
import { DEMO_TASKS } from '@/lib/constants';
import { logTaskStatusChange, resolveLogProjectId } from '@/lib/activityLog';
import {
  assignTaskSortOrderToBottom,
  demoAssignTaskSortOrderToBottom,
} from '@/lib/taskOrder';
import { NextResponse } from 'next/server';

// GET /api/tasks/[id]
export async function GET(request, { params }) {
  const { id } = await params;

  if (!turso) {
    const task = DEMO_TASKS.find(t => t.id === id);
    if (!task) return NextResponse.json({ error: 'Not found', isDemo: true }, { status: 404 });
    return NextResponse.json({ data: task, isDemo: true });
  }

  try {
    const result = await turso.execute({ sql: 'SELECT * FROM tasks WHERE id = ?', args: [id] });
    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const row = result.rows[0];
    return NextResponse.json({
      data: { ...row, tags: JSON.parse(row.tags || '[]'), sort_order: Number(row.sort_order) },
      isDemo: false,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT /api/tasks/[id]
export async function PUT(request, { params }) {
  const { id } = await params;

  if (!turso) {
    const index = DEMO_TASKS.findIndex(t => t.id === id);
    if (index === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const body = await request.json();
    const prev = DEMO_TASKS[index];
    const updated = { ...prev, ...body, updated_at: new Date().toISOString() };
    DEMO_TASKS[index] = updated;
    const newStatus = body.status !== undefined ? body.status : prev.status;
    if (newStatus === 'done' && prev.status !== 'done') {
      demoAssignTaskSortOrderToBottom(DEMO_TASKS, id);
    }
    const logProjectId = resolveLogProjectId(prev.project_id, body.log_project_id);
    if (body.actor_name && logProjectId && body.status !== undefined && body.status !== prev.status) {
      await logTaskStatusChange({
        project_id: logProjectId,
        task_title: body.title !== undefined ? body.title : prev.title,
        actor_name: body.actor_name,
        actor_avatar: body.actor_avatar,
        previousStatus: prev.status,
        newStatus: body.status,
      });
    }
    return NextResponse.json({ data: DEMO_TASKS[index], isDemo: true });
  }

  try {
    const body = await request.json();
    const now = new Date().toISOString();
    const actorName = body.actor_name;
    const actorAvatar = body.actor_avatar;

    const prevRes = await turso.execute({
      sql: 'SELECT status, title, project_id FROM tasks WHERE id = ?',
      args: [id],
    });
    const prev = prevRes.rows[0];

    const fields = ['title', 'description', 'status', 'priority', 'category', 'assigned_to', 'project_id', 'due_date', 'tags', 'sort_order', 'created_by'];
    const setClauses = [];
    const args = [];

    for (const field of fields) {
      if (body[field] !== undefined) {
        setClauses.push(`${field} = ?`);
        if (field === 'tags') {
          args.push(JSON.stringify(body[field]));
        } else {
          args.push(body[field]);
        }
      }
    }

    setClauses.push('updated_at = ?');
    args.push(now);
    args.push(id);

    await turso.execute({
      sql: `UPDATE tasks SET ${setClauses.join(', ')} WHERE id = ?`,
      args,
    });

    const newStatus = body.status !== undefined ? body.status : prev?.status;
    const logProjectId = resolveLogProjectId(prev?.project_id, body.log_project_id);
    const projectIdForOrder = logProjectId || prev?.project_id;
    if (newStatus === 'done' && prev?.status !== 'done' && projectIdForOrder) {
      await assignTaskSortOrderToBottom(turso, id, projectIdForOrder);
    }

    if (
      actorName &&
      logProjectId &&
      body.status !== undefined &&
      body.status !== prev?.status
    ) {
      await logTaskStatusChange({
        project_id: logProjectId,
        task_title: body.title !== undefined ? body.title : prev.title,
        actor_name: actorName,
        actor_avatar: actorAvatar,
        previousStatus: prev.status,
        newStatus: body.status,
      });
    }

    const result = await turso.execute({ sql: 'SELECT * FROM tasks WHERE id = ?', args: [id] });
    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const row = result.rows[0];
    return NextResponse.json({
      data: { ...row, tags: JSON.parse(row.tags || '[]'), sort_order: Number(row.sort_order) },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/tasks/[id]
export async function DELETE(request, { params }) {
  const { id } = await params;

  if (!turso) {
    const index = DEMO_TASKS.findIndex(t => t.id === id);
    if (index === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    DEMO_TASKS.splice(index, 1);
    return NextResponse.json({ success: true });
  }

  try {
    await turso.execute({ sql: 'DELETE FROM tasks WHERE id = ?', args: [id] });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
