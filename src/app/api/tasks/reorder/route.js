import { turso } from '@/lib/turso';
import { NextResponse } from 'next/server';

// PUT /api/tasks/reorder — Reorder tasks (for kanban drag & drop)
export async function PUT(request) {
  if (!turso) {
    return NextResponse.json({ success: true });
  }

  try {
    const { taskId, newStatus, newSortOrder } = await request.json();
    const now = new Date().toISOString();

    await turso.execute({
      sql: 'UPDATE tasks SET status = ?, sort_order = ?, updated_at = ? WHERE id = ?',
      args: [newStatus, newSortOrder, now, taskId],
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
