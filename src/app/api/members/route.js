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
      args: [id, body.name, body.avatar || '', body.role || 'member', now],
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

// PUT /api/members — Update member (name / avatar / system_link)
export async function PUT(request) {
  if (!turso) {
    return NextResponse.json({ error: 'デモモードではAPI経由の更新できません' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { id, avatar, name, system_link } = body;

    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const updates = [];
    const args = [];

    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (!trimmed) {
        return NextResponse.json({ error: '名前を入力してください' }, { status: 400 });
      }
      updates.push('name = ?');
      args.push(trimmed);
    }

    if (avatar !== undefined) {
      updates.push('avatar = ?');
      args.push(String(avatar).trim());
    }

    if (system_link !== undefined) {
      updates.push('system_link = ?');
      args.push(String(system_link).trim());
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: '更新する項目がありません' }, { status: 400 });
    }

    const existing = await turso.execute({
      sql: 'SELECT id FROM members WHERE id = ?',
      args: [id],
    });
    if (existing.rows.length === 0) {
      return NextResponse.json({ error: 'メンバーが見つかりません' }, { status: 404 });
    }

    await turso.execute({
      sql: `UPDATE members SET ${updates.join(', ')} WHERE id = ?`,
      args: [...args, id],
    });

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
