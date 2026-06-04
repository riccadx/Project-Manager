import { turso } from '@/lib/turso';
import { NextResponse } from 'next/server';
import {
  getDemoStorage,
  deleteDemoFolderRecursive,
  ensureProjectStorageTables,
  assertFolderInProject,
  pushDemoFolder,
  pushDemoItem,
  normalizeStorageRows,
} from '@/lib/projectStorage';

export const dynamic = 'force-dynamic';

function newId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function deleteDbFolderRecursive(projectId, folderId) {
  const children = await turso.execute({
    sql: 'SELECT id FROM project_folders WHERE parent_id = ? AND project_id = ?',
    args: [folderId, projectId],
  });
  for (const row of children.rows) {
    await deleteDbFolderRecursive(projectId, row.id);
  }
  await turso.execute({
    sql: 'DELETE FROM project_items WHERE folder_id = ? AND project_id = ?',
    args: [folderId, projectId],
  });
  await turso.execute({
    sql: 'DELETE FROM project_folders WHERE id = ? AND project_id = ?',
    args: [folderId, projectId],
  });
}

// GET /api/projects/[id]/storage — このプロジェクト専用のデータのみ
export async function GET(request, { params }) {
  const { id: projectId } = await params;

  if (!turso) {
    return NextResponse.json({ data: getDemoStorage(projectId), isDemo: true });
  }

  try {
    await ensureProjectStorageTables();
    const [foldersRes, itemsRes] = await Promise.all([
      turso.execute({
        sql: 'SELECT * FROM project_folders WHERE project_id = ? ORDER BY sort_order ASC, name ASC',
        args: [projectId],
      }),
      turso.execute({
        sql: 'SELECT * FROM project_items WHERE project_id = ? ORDER BY updated_at DESC',
        args: [projectId],
      }),
    ]);
    return NextResponse.json({
      data: normalizeStorageRows(foldersRes.rows, itemsRes.rows, projectId),
      isDemo: false,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/projects/[id]/storage
export async function POST(request, { params }) {
  const { id: projectId } = await params;

  try {
    const body = await request.json();
    const now = new Date().toISOString();

    if (turso) {
      await ensureProjectStorageTables();
    }

    if (body.kind === 'folder') {
      const parentId = body.parent_id || '';
      if (!(await assertFolderInProject(projectId, parentId))) {
        return NextResponse.json({ error: '親フォルダがこのプロジェクトに属していません' }, { status: 400 });
      }

      const folder = {
        id: newId('df'),
        project_id: projectId,
        parent_id: parentId,
        name: body.name || '新しいフォルダ',
        sort_order: body.sort_order ?? 0,
        created_at: now,
      };

      if (!turso) {
        pushDemoFolder(folder);
        return NextResponse.json({ data: folder, isDemo: true });
      }

      await turso.execute({
        sql: `INSERT INTO project_folders (id, project_id, parent_id, name, sort_order, created_at)
              VALUES (?, ?, ?, ?, ?, ?)`,
        args: [folder.id, folder.project_id, folder.parent_id, folder.name, folder.sort_order, folder.created_at],
      });
      return NextResponse.json({ data: folder });
    }

    if (body.kind === 'item') {
      const folderId = body.folder_id || '';
      if (!(await assertFolderInProject(projectId, folderId))) {
        return NextResponse.json({ error: 'フォルダがこのプロジェクトに属していません' }, { status: 400 });
      }

      const item = {
        id: newId('di'),
        project_id: projectId,
        folder_id: folderId,
        item_type: body.item_type || 'note',
        name: body.name || '無題',
        content: body.content || '',
        file_url: body.file_url || '',
        link_url: body.link_url || '',
        mime_type: body.mime_type || '',
        file_size: body.file_size || 0,
        created_by: body.created_by || '',
        created_at: now,
        updated_at: now,
      };

      if (!turso) {
        pushDemoItem(item);
        return NextResponse.json({ data: item, isDemo: true });
      }

      await turso.execute({
        sql: `INSERT INTO project_items (id, project_id, folder_id, item_type, name, content, file_url, link_url, mime_type, file_size, created_by, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          item.id, item.project_id, item.folder_id, item.item_type, item.name,
          item.content, item.file_url, item.link_url, item.mime_type, item.file_size,
          item.created_by, item.created_at, item.updated_at,
        ],
      });
      return NextResponse.json({ data: item });
    }

    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error.message || '保存に失敗しました' }, { status: 500 });
  }
}

// PUT /api/projects/[id]/storage
export async function PUT(request, { params }) {
  const { id: projectId } = await params;

  try {
    const body = await request.json();
    const now = new Date().toISOString();

    if (turso) {
      await ensureProjectStorageTables();
    }

    if (body.kind === 'folder') {
      if (!turso) {
        const folders = getDemoStorage(projectId).folders;
        const f = folders.find(x => x.id === body.id);
        if (!f) return NextResponse.json({ error: 'Not found' }, { status: 404 });
        const raw = globalThis.__devsyncDemoFolders.find(x => x.id === body.id && x.project_id === projectId);
        if (raw && body.name !== undefined) raw.name = body.name;
        return NextResponse.json({ data: { ...f, name: body.name ?? f.name }, isDemo: true });
      }
      const check = await turso.execute({
        sql: 'SELECT id FROM project_folders WHERE id = ? AND project_id = ?',
        args: [body.id, projectId],
      });
      if (check.rows.length === 0) {
        return NextResponse.json({ error: 'フォルダが見つかりません' }, { status: 404 });
      }
      await turso.execute({
        sql: 'UPDATE project_folders SET name = ? WHERE id = ? AND project_id = ?',
        args: [body.name, body.id, projectId],
      });
      const res = await turso.execute({
        sql: 'SELECT * FROM project_folders WHERE id = ? AND project_id = ?',
        args: [body.id, projectId],
      });
      return NextResponse.json({ data: res.rows[0] });
    }

    if (body.kind === 'item') {
      if (body.folder_id !== undefined && !(await assertFolderInProject(projectId, body.folder_id || ''))) {
        return NextResponse.json({ error: 'フォルダがこのプロジェクトに属していません' }, { status: 400 });
      }

      if (!turso) {
        const raw = globalThis.__devsyncDemoItems?.find(x => x.id === body.id && x.project_id === projectId);
        if (!raw) return NextResponse.json({ error: 'Not found' }, { status: 404 });
        if (body.name !== undefined) raw.name = body.name;
        if (body.content !== undefined) raw.content = body.content;
        if (body.folder_id !== undefined) raw.folder_id = body.folder_id;
        if (body.link_url !== undefined) raw.link_url = body.link_url;
        raw.updated_at = now;
        return NextResponse.json({ data: raw, isDemo: true });
      }

      const check = await turso.execute({
        sql: 'SELECT id FROM project_items WHERE id = ? AND project_id = ?',
        args: [body.id, projectId],
      });
      if (check.rows.length === 0) {
        return NextResponse.json({ error: 'データが見つかりません' }, { status: 404 });
      }

      const fields = [];
      const args = [];
      for (const key of ['name', 'content', 'folder_id', 'link_url', 'file_url']) {
        if (body[key] !== undefined) {
          fields.push(`${key} = ?`);
          args.push(body[key]);
        }
      }
      fields.push('updated_at = ?');
      args.push(now, body.id, projectId);
      await turso.execute({
        sql: `UPDATE project_items SET ${fields.join(', ')} WHERE id = ? AND project_id = ?`,
        args,
      });
      const res = await turso.execute({
        sql: 'SELECT * FROM project_items WHERE id = ? AND project_id = ?',
        args: [body.id, projectId],
      });
      return NextResponse.json({ data: res.rows[0] });
    }

    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error.message || '更新に失敗しました' }, { status: 500 });
  }
}

// DELETE /api/projects/[id]/storage?kind=folder|item&id=
export async function DELETE(request, { params }) {
  const { id: projectId } = await params;
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get('kind');
  const id = searchParams.get('id');

  if (!id || !kind) {
    return NextResponse.json({ error: 'kind and id required' }, { status: 400 });
  }

  try {
    if (turso) {
      await ensureProjectStorageTables();
    }

    if (kind === 'folder') {
      if (!turso) {
        deleteDemoFolderRecursive(projectId, id);
        return NextResponse.json({ success: true, isDemo: true });
      }
      const check = await turso.execute({
        sql: 'SELECT id FROM project_folders WHERE id = ? AND project_id = ?',
        args: [id, projectId],
      });
      if (check.rows.length === 0) {
        return NextResponse.json({ error: 'フォルダが見つかりません' }, { status: 404 });
      }
      await deleteDbFolderRecursive(projectId, id);
      return NextResponse.json({ success: true });
    }

    if (kind === 'item') {
      if (!turso) {
        const items = globalThis.__devsyncDemoItems || [];
        const i = items.findIndex(x => x.id === id && x.project_id === projectId);
        if (i >= 0) items.splice(i, 1);
        return NextResponse.json({ success: true, isDemo: true });
      }
      const check = await turso.execute({
        sql: 'SELECT id FROM project_items WHERE id = ? AND project_id = ?',
        args: [id, projectId],
      });
      if (check.rows.length === 0) {
        return NextResponse.json({ error: 'データが見つかりません' }, { status: 404 });
      }
      await turso.execute({
        sql: 'DELETE FROM project_items WHERE id = ? AND project_id = ?',
        args: [id, projectId],
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid kind' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error.message || '削除に失敗しました' }, { status: 500 });
  }
}
