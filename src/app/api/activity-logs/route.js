import { turso } from '@/lib/turso';
import { DEMO_ACTIVITY_LOGS } from '@/lib/constants';
import { ensureActivityLogsTable } from '@/lib/activityLogsSchema';
import { NextResponse } from 'next/server';

// GET /api/activity-logs?project_id=xxx — List activity logs
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('project_id');

  if (!projectId) {
    return NextResponse.json({ error: 'project_id is required' }, { status: 400 });
  }

  if (!turso) {
    const data = DEMO_ACTIVITY_LOGS
      .filter(l => l.project_id === projectId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 50);
    return NextResponse.json({ data, isDemo: true });
  }

  try {
    await ensureActivityLogsTable();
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
  try {
    const body = await request.json();
    const { recordActivityLog } = await import('@/lib/activityLog');
    await recordActivityLog({
      project_id: body.project_id,
      actor_name: body.actor_name || '',
      actor_avatar: body.actor_avatar,
      action: body.action || 'update',
      details: body.details || '',
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
