import { turso } from '@/lib/turso';
import { NextResponse } from 'next/server';

// GET /api/handoff-notes?project_id=xxx — List handoff notes
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('project_id');

  if (!projectId) {
    return NextResponse.json({ error: 'project_id is required' }, { status: 400 });
  }

  if (!turso) {
    return NextResponse.json({ data: [], isDemo: true });
  }

  try {
    const result = await turso.execute({
      sql: 'SELECT * FROM handoff_notes WHERE project_id = ? ORDER BY created_at DESC',
      args: [projectId],
    });
    return NextResponse.json({ data: result.rows });
  } catch (error) {
    return NextResponse.json({ data: [], error: error.message }, { status: 500 });
  }
}

// POST /api/handoff-notes — Create a handoff note
export async function POST(request) {
  if (!turso) {
    return NextResponse.json({ error: 'デモモードでは引き継ぎノートを作成できません' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const id = `hn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();

    await turso.execute({
      sql: `INSERT INTO handoff_notes (id, project_id, author_name, author_avatar, done_items, issues, next_items, memo, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        body.project_id,
        body.author_name || '',
        body.author_avatar || '👨‍💻',
        body.done_items || '',
        body.issues || '',
        body.next_items || '',
        body.memo || '',
        now,
      ],
    });

    // Also record in activity log
    const logId = `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await turso.execute({
      sql: `INSERT INTO activity_logs (id, project_id, actor_name, actor_avatar, action, details, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        logId,
        body.project_id,
        body.author_name || '',
        body.author_avatar || '👨‍💻',
        'handoff_created',
        '引き継ぎノートを作成しました',
        now,
      ],
    });

    const result = await turso.execute({ sql: 'SELECT * FROM handoff_notes WHERE id = ?', args: [id] });
    return NextResponse.json({ data: result.rows[0] });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
