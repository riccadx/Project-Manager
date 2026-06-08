import { turso } from '@/lib/turso';
import { randomUUID } from 'crypto';

// GET /api/comments?project_id=xxx
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const project_id = searchParams.get('project_id');
  if (!project_id) return Response.json({ error: 'project_id required' }, { status: 400 });

  try {
    if (!turso) {
      return Response.json({ data: [] });
    }
    const result = await turso.execute({
      sql: 'SELECT * FROM comments WHERE project_id = ? ORDER BY created_at ASC',
      args: [project_id],
    });
    return Response.json({ data: result.rows });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

// POST /api/comments
export async function POST(request) {
  try {
    const body = await request.json();
    const { project_id, author_name, author_avatar, message, attachments } = body;
    if (!project_id || !author_name || (!message?.trim() && (!attachments || attachments.length === 0))) {
      return Response.json({ error: 'project_id, author_name, and either message or attachments required' }, { status: 400 });
    }

    const attachmentsStr = attachments ? JSON.stringify(attachments) : '[]';

    if (!turso) {
      const mock = { id: randomUUID(), project_id, author_name, author_avatar: author_avatar || '👤', message: message || '', attachments: attachmentsStr, created_at: new Date().toISOString() };
      return Response.json({ data: mock });
    }

    const id = randomUUID();
    const now = new Date().toISOString();
    await turso.execute({
      sql: `INSERT INTO comments (id, project_id, author_name, author_avatar, message, attachments, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [id, project_id, author_name, author_avatar || '👤', message ? message.trim() : '', attachmentsStr, now],
    });
    const result = await turso.execute({ sql: 'SELECT * FROM comments WHERE id = ?', args: [id] });
    return Response.json({ data: result.rows[0] }, { status: 201 });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

// PUT /api/comments
// Mark comments as read
export async function PUT(request) {
  try {
    const body = await request.json();
    const { project_id, reader_name } = body;
    
    if (!project_id || !reader_name) {
      return Response.json({ error: 'project_id and reader_name required' }, { status: 400 });
    }

    if (!turso) {
      return Response.json({ success: true });
    }

    // Get all comments in the project not authored by the reader
    const result = await turso.execute({
      sql: 'SELECT id, read_by FROM comments WHERE project_id = ? AND author_name != ?',
      args: [project_id, reader_name],
    });

    let updatedCount = 0;
    for (const row of result.rows) {
      let readers = [];
      try {
        readers = JSON.parse(row.read_by || '[]');
      } catch (e) {
        // ignore parse error
      }
      
      if (!readers.includes(reader_name)) {
        readers.push(reader_name);
        await turso.execute({
          sql: 'UPDATE comments SET read_by = ? WHERE id = ?',
          args: [JSON.stringify(readers), row.id],
        });
        updatedCount++;
      }
    }

    return Response.json({ success: true, updatedCount });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
