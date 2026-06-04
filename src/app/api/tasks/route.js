import { turso } from '@/lib/turso';
import { DEMO_TASKS } from '@/lib/constants';
import { NextResponse } from 'next/server';

// GET /api/tasks — List all tasks
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get('status');
  const categoryFilter = searchParams.get('category');
  const projectIdFilter = searchParams.get('project_id');

  if (!turso) {
    let tasks = [...DEMO_TASKS];
    if (statusFilter) tasks = tasks.filter(t => t.status === statusFilter);
    if (categoryFilter) tasks = tasks.filter(t => t.category === categoryFilter);
    if (projectIdFilter) tasks = tasks.filter(t => t.project_id === projectIdFilter);
    return NextResponse.json({ data: tasks, isDemo: true });
  }

  try {
    let sql = 'SELECT * FROM tasks';
    const conditions = [];
    const args = [];

    if (statusFilter) {
      conditions.push('status = ?');
      args.push(statusFilter);
    }
    if (categoryFilter) {
      conditions.push('category = ?');
      args.push(categoryFilter);
    }
    if (projectIdFilter) {
      conditions.push('project_id = ?');
      args.push(projectIdFilter);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ` ORDER BY CASE WHEN status = 'done' THEN 1 ELSE 0 END ASC, sort_order ASC, updated_at DESC`;

    const result = await turso.execute({ sql, args });
    const tasks = result.rows.map(row => ({
      ...row,
      tags: JSON.parse(row.tags || '[]'),
      sort_order: Number(row.sort_order),
    }));
    return NextResponse.json({ data: tasks, isDemo: false });
  } catch (error) {
    return NextResponse.json({ data: [], error: error.message, isDemo: false }, { status: 500 });
  }
}

// POST /api/tasks — Create a task
export async function POST(request) {
  if (!turso) {
    const body = await request.json();
    const newTask = {
      ...body,
      id: `task-${Date.now()}`,
      tags: body.tags || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    DEMO_TASKS.unshift(newTask);
    return NextResponse.json({ data: newTask });
  }

  try {
    const body = await request.json();
    const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();

    await turso.execute({
      sql: `INSERT INTO tasks (id, title, description, status, priority, category, assigned_to, project_id, due_date, tags, sort_order, created_by, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        body.title || '',
        body.description || '',
        body.status || 'todo',
        body.priority || 'medium',
        body.category || 'general',
        body.assigned_to || '',
        body.project_id || '',
        body.due_date || '',
        JSON.stringify(body.tags || []),
        body.sort_order || 0,
        body.created_by || '',
        now,
        now,
      ],
    });

    const result = await turso.execute({ sql: 'SELECT * FROM tasks WHERE id = ?', args: [id] });
    const task = result.rows[0];
    return NextResponse.json({
      data: { ...task, tags: JSON.parse(task.tags || '[]'), sort_order: Number(task.sort_order) },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
