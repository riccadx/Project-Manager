import { createClient } from '@libsql/client';

async function main() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  if (!url || !authToken) {
    console.error('❌ TURSO_DATABASE_URL と TURSO_AUTH_TOKEN を .env.local に設定してください');
    process.exit(1);
  }

  const client = createClient({ url, authToken });

  console.log('🔧 DevSync データベースを初期化中...\n');

  // Create projects table
  await client.execute(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT DEFAULT 'planning',
      progress_percent INTEGER DEFAULT 0,
      difficulty INTEGER DEFAULT 2,
      ai_tools TEXT DEFAULT '[]',
      created_by TEXT DEFAULT '',
      assigned_to TEXT DEFAULT '',
      github_repo TEXT DEFAULT '',
      github_clone_path TEXT DEFAULT '',
      system_link TEXT DEFAULT '',
      architecture_overview TEXT DEFAULT '',
      setup_guide TEXT DEFAULT '',
      next_actions TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);
  console.log('✅ projects テーブルを作成しました');

  // Add new columns if they don't exist (for existing DBs)
  const newCols = [
    { name: 'assigned_to', type: "TEXT DEFAULT ''" },
    { name: 'github_repo', type: "TEXT DEFAULT ''" },
    { name: 'github_clone_path', type: "TEXT DEFAULT ''" },
    { name: 'project_type', type: "TEXT DEFAULT 'development'" },
    { name: 'system_link', type: "TEXT DEFAULT ''" },
  ];
  for (const col of newCols) {
    try {
      await client.execute(`ALTER TABLE projects ADD COLUMN ${col.name} ${col.type}`);
      console.log(`  ＋ projects.${col.name} 列を追加`);
    } catch {
      // Column already exists — ignore
    }
  }

  // Create members table
  await client.execute(`
    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      avatar TEXT DEFAULT '👨‍💻',
      role TEXT DEFAULT 'member',
      system_link TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);
  console.log('✅ members テーブルを作成しました');

  try {
    await client.execute("ALTER TABLE members ADD COLUMN system_link TEXT DEFAULT ''");
    console.log("  ＋ members.system_link 列を追加");
  } catch {
    // Column already exists
  }

  // Create handoff_notes table
  await client.execute(`
    CREATE TABLE IF NOT EXISTS handoff_notes (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_avatar TEXT DEFAULT '👨‍💻',
      done_items TEXT DEFAULT '',
      issues TEXT DEFAULT '',
      next_items TEXT DEFAULT '',
      memo TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ handoff_notes テーブルを作成しました');

  // Create activity_logs table
  await client.execute(`
    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      actor_avatar TEXT DEFAULT '👨‍💻',
      action TEXT NOT NULL,
      details TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ activity_logs テーブルを作成しました');

  await client.execute(`
    CREATE TABLE IF NOT EXISTS memos (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_avatar TEXT DEFAULT '👨‍💻',
      title TEXT DEFAULT '',
      content TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ memos テーブルを作成しました');

  // Create tasks table
  await client.execute(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT DEFAULT 'todo',
      priority TEXT DEFAULT 'medium',
      category TEXT DEFAULT 'general',
      assigned_to TEXT DEFAULT '',
      project_id TEXT DEFAULT '',
      due_date TEXT DEFAULT '',
      tags TEXT DEFAULT '[]',
      sort_order INTEGER DEFAULT 0,
      created_by TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);
  console.log('✅ tasks テーブルを作成しました');

  // Create comments table
  await client.execute(`
    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      author_name TEXT NOT NULL,
      author_avatar TEXT DEFAULT '👤',
      message TEXT NOT NULL,
      attachments TEXT DEFAULT '[]',
      read_by TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ comments テーブルを作成しました');

  await client.execute(`
    CREATE TABLE IF NOT EXISTS project_folders (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      parent_id TEXT DEFAULT '',
      name TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ project_folders テーブルを作成しました');

  await client.execute(`
    CREATE TABLE IF NOT EXISTS project_items (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      folder_id TEXT DEFAULT '',
      item_type TEXT NOT NULL,
      name TEXT NOT NULL,
      content TEXT DEFAULT '',
      file_url TEXT DEFAULT '',
      link_url TEXT DEFAULT '',
      mime_type TEXT DEFAULT '',
      file_size INTEGER DEFAULT 0,
      created_by TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ project_items テーブルを作成しました');

  await client.execute(`
    CREATE TABLE IF NOT EXISTS uploaded_files (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      mime_type TEXT DEFAULT '',
      file_size INTEGER DEFAULT 0,
      data BLOB NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);
  console.log('✅ uploaded_files テーブルを作成しました');

  // Create system_addons table
  await client.execute(`
    CREATE TABLE IF NOT EXISTS system_addons (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      icon TEXT DEFAULT '🔗',
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);
  console.log('✅ system_addons テーブルを作成しました');

  // Seed demo data if table is empty
  const countRes = await client.execute('SELECT COUNT(*) as count FROM system_addons');
  if (countRes.rows[0].count === 0) {
    await client.execute(`
      INSERT INTO system_addons (id, name, url, icon) VALUES 
      ('addon-1', 'Slack Workspace', 'https://slack.com', '💬'),
      ('addon-2', 'Figma Design', 'https://figma.com', '🎨')
    `);
    console.log('🌱 system_addons テーブルにデモデータを挿入しました');
  }

  // Add new columns for comments if they don't exist
  const newCommentCols = [
    { name: 'attachments', type: "TEXT DEFAULT '[]'" },
    { name: 'read_by', type: "TEXT DEFAULT '[]'" },
  ];
  for (const col of newCommentCols) {
    try {
      await client.execute(`ALTER TABLE comments ADD COLUMN ${col.name} ${col.type}`);
      console.log(`  ＋ comments.${col.name} 列を追加`);
    } catch {
      // Column already exists — ignore
    }
  }

  console.log('\n🎉 データベースの初期化が完了しました！');
}

main().catch(err => {
  console.error('❌ エラー:', err.message);
  process.exit(1);
});
