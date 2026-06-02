import { turso } from '@/lib/turso';
import { ensureAllProjectsIncludeAdmins } from '@/lib/adminProjects';
import { NextResponse } from 'next/server';

// GET /api/members — List all members
export async function GET() {
  if (!turso) {
    return NextResponse.json({ data: [], isDemo: true });
  }

  try {
    const result = await turso.execute('SELECT * FROM members ORDER BY created_at ASC');
    return NextResponse.json({ data: result.rows, isDemo: false });
  } catch (error) {
    return NextResponse.json({ data: [], error: error.message }, { status: 500 });
  }
}

// POST /api/members — Add a member
export async function POST(request) {
  if (!turso) {
    return NextResponse.json({ error: 'デモモードではメンバー追加できません' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const id = `member-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();

    await turso.execute({
      sql: 'INSERT INTO members (id, name, avatar, role, created_at) VALUES (?, ?, ?, ?, ?)',
      args: [id, body.name, body.avatar || '👨‍💻', body.role || 'member', now],
    });

    if ((body.role || 'member') === 'admin') {
      await ensureAllProjectsIncludeAdmins();
    }

    const result = await turso.execute({ sql: 'SELECT * FROM members WHERE id = ?', args: [id] });
    return NextResponse.json({ data: result.rows[0] });
  } catch (error) {
    if (error.message?.includes('UNIQUE')) {
      return NextResponse.json({ error: '同じ名前のメンバーが既に存在します' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/members — Remove a member
export async function DELETE(request) {
  if (!turso) {
    return NextResponse.json({ error: 'デモモードではメンバー削除できません' }, { status: 400 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    await turso.execute({ sql: 'DELETE FROM members WHERE id = ?', args: [id] });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
