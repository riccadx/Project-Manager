import { turso } from '@/lib/turso';
import { DEMO_MEMOS } from '@/lib/constants';
import { ensureMemosTable } from '@/lib/memosSchema';
import { recordActivityLog } from '@/lib/activityLog';
import { NextResponse } from 'next/server';

function newMemoId() {
  return `memo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// GET /api/memos?project_id=xxx
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('project_id');

  if (!projectId) {
    return NextResponse.json({ error: 'project_id is required' }, { status: 400 });
  }

  if (!turso) {
    const data = DEMO_MEMOS
      .filter(m => m.project_id === projectId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return NextResponse.json({ data, isDemo: true });
  }

  try {
    await ensureMemosTable();
    const result = await turso.execute({
      sql: 'SELECT * FROM memos WHERE project_id = ? ORDER BY created_at DESC',
      args: [projectId],
    });
    return NextResponse.json({ data: result.rows, isDemo: false });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/memos
export async function POST(request) {
  try {
    const body = await request.json();
    const { project_id, author_name, author_avatar, title, content } = body;

    if (!project_id || !author_name || !content?.trim()) {
      return NextResponse.json(
        { error: 'project_id, author_name, content are required' },
        { status: 400 }
      );
    }

    const id = newMemoId();
    const now = new Date().toISOString();
    const memoTitle = (title || '').trim();
    const memoContent = content.trim();

    if (!turso) {
      const memo = {
        id,
        project_id,
        author_name,
        author_avatar: author_avatar || '👨‍💻',
        title: memoTitle,
        content: memoContent,
        created_at: now,
        updated_at: now,
      };
      DEMO_MEMOS.unshift(memo);
      await recordActivityLog({
        project_id,
        actor_name,
        actor_avatar,
        action: 'memo_created',
        details: memoTitle
          ? `メモを記録: ${memoTitle}`
          : `メモを記録: ${memoContent.slice(0, 80)}${memoContent.length > 80 ? '…' : ''}`,
      });
      return NextResponse.json({ data: memo, isDemo: true }, { status: 201 });
    }

    await ensureMemosTable();
    await turso.execute({
      sql: `INSERT INTO memos (id, project_id, author_name, author_avatar, title, content, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        project_id,
        author_name,
        author_avatar || '👨‍💻',
        memoTitle,
        memoContent,
        now,
        now,
      ],
    });

    await recordActivityLog({
      project_id,
      actor_name,
      actor_avatar,
      action: 'memo_created',
      details: memoTitle
        ? `メモを記録: ${memoTitle}`
        : `メモを記録: ${memoContent.slice(0, 80)}${memoContent.length > 80 ? '…' : ''}`,
    });

    const result = await turso.execute({ sql: 'SELECT * FROM memos WHERE id = ?', args: [id] });
    return NextResponse.json({ data: result.rows[0], isDemo: false }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
