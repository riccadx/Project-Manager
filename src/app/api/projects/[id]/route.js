import { turso } from '@/lib/turso';
import { DEMO_PROJECTS } from '@/lib/constants';
import { ensureProjectsSchema } from '@/lib/dbSchema';
import {
  ensureProjectIncludesAdmins,
  mergeAdminsIntoAssignedTo,
  fetchAdminMemberNames,
} from '@/lib/adminProjects';
import { NextResponse } from 'next/server';

// GET /api/projects/[id] — Get single project
export async function GET(request, { params }) {
  const { id } = await params;

  if (!turso) {
    const project = DEMO_PROJECTS.find(p => p.id === id);
    if (!project) return NextResponse.json({ error: 'Not found', isDemo: true }, { status: 404 });
    return NextResponse.json({ data: project, isDemo: true });
  }

  try {
    await ensureProjectsSchema();
    const result = await turso.execute({ 
      sql: `
        SELECT 
          p.*,
          (
            SELECT 
              CASE 
                WHEN COUNT(*) = 0 THEN 0
                ELSE ROUND(SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) * 100.0 / COUNT(*))
              END
            FROM tasks 
            WHERE project_id = p.id
          ) as computed_progress
        FROM projects p
        WHERE p.id = ?
      `, 
      args: [id] 
    });
    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const row = result.rows[0];
    const assigned_to = await ensureProjectIncludesAdmins(id, row.assigned_to);
    return NextResponse.json({
      data: {
        ...row,
        assigned_to,
        ai_tools: JSON.parse(row.ai_tools || '[]'),
        progress_percent: row.computed_progress !== null ? Number(row.computed_progress) : 0,
        difficulty: Number(row.difficulty),
      },
      isDemo: false,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT /api/projects/[id] — Update project
export async function PUT(request, { params }) {
  const { id } = await params;

  if (!turso) {
    const index = DEMO_PROJECTS.findIndex(p => p.id === id);
    if (index === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const body = await request.json();
    DEMO_PROJECTS[index] = {
      ...DEMO_PROJECTS[index],
      ...body,
      updated_at: new Date().toISOString(),
    };
    return NextResponse.json({ data: DEMO_PROJECTS[index] });
  }

  try {
    await ensureProjectsSchema();
    const body = await request.json();
    const now = new Date().toISOString();

    // Build SET clause dynamically
    const fields = ['name', 'description', 'status', 'progress_percent', 'difficulty', 'ai_tools', 'created_by', 'assigned_to', 'github_repo', 'github_clone_path', 'project_type', 'architecture_overview', 'setup_guide', 'next_actions', 'system_link'];
    const setClauses = [];
    const args = [];

    const adminNames = await fetchAdminMemberNames();

    for (const field of fields) {
      if (body[field] !== undefined) {
        setClauses.push(`${field} = ?`);
        if (field === 'ai_tools') {
          args.push(JSON.stringify(body[field]));
        } else if (field === 'assigned_to') {
          args.push(mergeAdminsIntoAssignedTo(body[field], adminNames));
        } else {
          args.push(body[field]);
        }
      }
    }

    setClauses.push('updated_at = ?');
    args.push(now);
    args.push(id);

    await turso.execute({
      sql: `UPDATE projects SET ${setClauses.join(', ')} WHERE id = ?`,
      args,
    });

    const current = await turso.execute({
      sql: 'SELECT assigned_to FROM projects WHERE id = ?',
      args: [id],
    });
    if (current.rows.length > 0) {
      await ensureProjectIncludesAdmins(id, current.rows[0].assigned_to);
    }

    const result = await turso.execute({ sql: 'SELECT * FROM projects WHERE id = ?', args: [id] });
    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const row = result.rows[0];
    return NextResponse.json({
      data: {
        ...row,
        ai_tools: JSON.parse(row.ai_tools || '[]'),
        progress_percent: Number(row.progress_percent),
        difficulty: Number(row.difficulty),
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/projects/[id] — Delete project
export async function DELETE(request, { params }) {
  const { id } = await params;

  if (!turso) {
    const index = DEMO_PROJECTS.findIndex(p => p.id === id);
    if (index === -1) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    DEMO_PROJECTS.splice(index, 1);
    return NextResponse.json({ success: true });
  }

  try {
    await turso.execute({ sql: 'DELETE FROM projects WHERE id = ?', args: [id] });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
