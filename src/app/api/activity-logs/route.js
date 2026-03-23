import { turso } from '@/lib/turso';
import { NextResponse } from 'next/server';

// GET /api/activity-logs?project_id=xxx — List activity logs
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
      sql: 'SELECT * FROM activity_logs WHERE project_id = ? ORDER BY created_at DESC LIMIT 50',
      args: [projectId],
    });
    return NextResponse.json({ data: result.rows });
  } catch (error) {
    return NextResponse.json({ data: [], error: error.message }, { status: 500 });
  }
}

// POST /api/activity-logs — Record an activity
export async function POST(request) {
  if (!turso) {
    return NextResponse.json({ error: 'デモモードでは活動ログを記録できません' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const id = `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();

    await turso.execute({
      sql: `INSERT INTO activity_logs (id, project_id, actor_name, actor_avatar, action, details, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        body.project_id,
        body.actor_name || '',
        body.actor_avatar || '👨‍💻',
        body.action || 'update',
        body.details || '',
        now,
      ],
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
