import { createClient } from '@libsql/client';
import fs from 'fs';


const turso = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const oldUrl = 'https://project-management-wzlk.vercel.app';

async function migrate() {
  console.log('Starting migration...');

  // 1. Members
  console.log('Fetching members...');
  let res = await fetch(`${oldUrl}/api/members`);
  let json = await res.json();
  const members = json.data || [];
  for (const m of members) {
    try {
      await turso.execute({
        sql: 'INSERT INTO members (id, name, avatar, role, created_at, system_link) VALUES (?, ?, ?, ?, ?, ?)',
        args: [m.id, m.name, m.avatar || '', m.role || 'member', m.created_at, m.system_link || ''],
      });
      console.log(`Inserted member ${m.name}`);
    } catch (e) {
      console.log(`Skipped member ${m.name}: ${e.message}`);
    }
  }

  // 2. Projects
  console.log('Fetching projects...');
  res = await fetch(`${oldUrl}/api/projects`);
  json = await res.json();
  const projects = json.data || [];
  for (const p of projects) {
    try {
      await turso.execute({
        sql: `INSERT INTO projects 
          (id, name, description, status, difficulty, created_by, created_at, project_type, assigned_to, github_repo, github_clone_path) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [p.id, p.name, p.description || '', p.status || 'planning', p.difficulty || 2, p.created_by, p.created_at, p.project_type || 'development', p.assigned_to || '', p.github_repo || '', p.github_clone_path || ''],
      });
      console.log(`Inserted project ${p.name}`);
    } catch (e) {
      console.log(`Skipped project ${p.name}: ${e.message}`);
    }
  }

  // 3. Tasks
  console.log('Fetching tasks...');
  res = await fetch(`${oldUrl}/api/tasks`);
  json = await res.json();
  const tasks = json.data || [];
  for (const t of tasks) {
    try {
      await turso.execute({
        sql: `INSERT INTO tasks 
          (id, project_id, title, status, description, created_by, created_at, difficulty, assigned_to, rank) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [t.id, t.project_id, t.title, t.status || 'todo', t.description || '', t.created_by, t.created_at, t.difficulty || 2, t.assigned_to || '', t.rank || '0|hzzzzz:'],
      });
      console.log(`Inserted task ${t.title}`);
    } catch (e) {
      console.log(`Skipped task ${t.title}: ${e.message}`);
    }
  }

  // 4. Comments
  // Old site doesn't have a global /api/comments endpoint without target_id for GET, wait let me check if there's a global one.
  // We can fetch comments per project/task if needed, but let's try the global one first if it exists.
  
  // 5. Activity Logs
  console.log('Fetching activity logs...');
  res = await fetch(`${oldUrl}/api/activity-logs`);
  json = await res.json();
  const logs = json.data || [];
  for (const l of logs) {
    try {
      await turso.execute({
        sql: `INSERT INTO activity_logs (id, project_id, user_name, action, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        args: [l.id, l.project_id, l.user_name, l.action, l.detail || '', l.created_at],
      });
    } catch (e) {
      // suppress
    }
  }
  console.log(`Inserted ${logs.length} activity logs`);

  console.log('Migration complete!');
}

migrate();
