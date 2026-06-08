import { turso } from '@/lib/turso';

// DELETE /api/comments/[id] — 自分のメッセージを取り消し
export async function DELETE(request, { params }) {
  const { id } = await params;
  if (!id) return Response.json({ error: 'id required' }, { status: 400 });

  try {
    const body = await request.json();
    const { author_name, is_admin } = body || {};
    if (!author_name) {
      return Response.json({ error: 'author_name required' }, { status: 400 });
    }

    if (!turso) {
      return Response.json({ success: true });
    }

    const existing = await turso.execute({
      sql: 'SELECT id, author_name FROM comments WHERE id = ?',
      args: [id],
    });
    if (!existing.rows.length) {
      return Response.json({ error: 'Not found' }, { status: 404 });
    }

    const comment = existing.rows[0];
    if (comment.author_name !== author_name && !is_admin) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    await turso.execute({
      sql: 'DELETE FROM comments WHERE id = ?',
      args: [id],
    });

    return Response.json({ success: true });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
