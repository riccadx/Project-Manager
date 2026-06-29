import { turso } from '@/lib/turso';
import { DEMO_PROJECTS } from '@/lib/constants';
import { ensureProjectsSchema } from '@/lib/dbSchema';
import {
  ensureAllProjectsIncludeAdmins,
  mergeAdminsIntoAssignedTo,
  fetchAdminMemberNames,
} from '@/lib/adminProjects';
import { NextResponse } from 'next/server';

// GET /api/projects — List all projects
export async function GET() {
  if (!turso) {
    return NextResponse.json({ data: DEMO_PROJECTS, isDemo: true });
  }

  try {
    await ensureProjectsSchema();
    await ensureAllProjectsIncludeAdmins();
    const result = await turso.execute(`
      SELECT 
        p.*,
        (
          SELECT link_url 
          FROM project_items 
          WHERE project_id = p.id AND item_type = 'link' 
          ORDER BY created_at DESC 
          LIMIT 1
        ) as uploaded_link,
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
      ORDER BY p.updated_at DESC
    `);
    const projects = result.rows.map(row => ({
      ...row,
      ai_tools: JSON.parse(row.ai_tools || '[]'),
      progress_percent: row.computed_progress !== null ? Number(row.computed_progress) : 0,
      difficulty: Number(row.difficulty),
    }));
    return NextResponse.json({ data: projects, isDemo: false });
  } catch (error) {
    return NextResponse.json({ data: [], error: error.message, isDemo: false }, { status: 500 });
  }
}

// POST /api/projects — Create a project
export async function POST(request) {
  try {
    await ensureProjectsSchema();
    const body = await request.json();
    const id = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();

    const projectType = body.project_type === 'general' ? 'general' : 'development';
    const githubRepo = projectType === 'general' ? '' : (body.github_repo || '');
    const systemLink = body.system_link || '';
    const adminNames = await fetchAdminMemberNames();
    const assignedTo = mergeAdminsIntoAssignedTo(body.assigned_to || '', adminNames);

    if (!turso) {
      const newProject = {
        ...body,
        project_type: projectType,
        github_repo: githubRepo,
        system_link: systemLink,
        id: `demo-${Date.now()}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      DEMO_PROJECTS.unshift(newProject);
      return NextResponse.json({ data: newProject });
    }

    await turso.execute({
      sql: `INSERT INTO projects (id, name, description, status, progress_percent, difficulty, ai_tools, created_by, assigned_to, github_repo, project_type, system_link, architecture_overview, setup_guide, next_actions, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id,
        body.name || '',
        body.description || '',
        body.status || 'planning',
        body.progress_percent || 0,
        body.difficulty || 2,
        JSON.stringify(body.ai_tools || []),
        body.created_by || '',
        assignedTo,
        githubRepo,
        projectType,
        systemLink,
        body.architecture_overview || '',
        body.setup_guide || '',
        body.next_actions || '',
        now,
        now,
      ],
    });

    const result = await turso.execute({ sql: 'SELECT * FROM projects WHERE id = ?', args: [id] });
    const project = result.rows[0];
    return NextResponse.json({
      data: { ...project, ai_tools: JSON.parse(project.ai_tools || '[]'), progress_percent: Number(project.progress_percent), difficulty: Number(project.difficulty) },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
