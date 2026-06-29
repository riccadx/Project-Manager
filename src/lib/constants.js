// Project types
export const PROJECT_TYPES = [
  { value: 'development', label: '開発', icon: '💻', description: 'GitHub連携＋データ管理向け' },
  { value: 'general', label: '一般', icon: '📁', description: 'データ管理・運営業務向け' },
];

export function getProjectTypeInfo(type) {
  return PROJECT_TYPES.find(t => t.value === type) || PROJECT_TYPES[0];
}

/** デモ用サンプルプロジェクト（demo-5）の初期フォルダ名のみ */
export const DEFAULT_PROJECT_STORAGE_FOLDERS = ['ドキュメント', '資料', 'メモ'];
export const DEFAULT_GENERAL_FOLDERS = DEFAULT_PROJECT_STORAGE_FOLDERS;

// Status options for projects
export const PROJECT_STATUSES = [
  { value: 'planning', label: '企画中', className: 'status-planning' },
  { value: 'development', label: '開発中', className: 'status-dev' },
  { value: 'testing', label: 'テスト中', className: 'status-testing' },
  { value: 'done', label: '完了', className: 'status-done' },
  { value: 'hold', label: '保留', className: 'status-hold' },
];

// Common AI tools
export const AI_TOOLS = [
  'Gemini',
  'Claude',
  'ChatGPT',
  'GitHub Copilot',
  'Cursor',
  'Cody',
  'その他',
];

// Difficulty levels
export const DIFFICULTY_LEVELS = [
  { value: 1, label: '簡単', icon: '🟢', flames: '🔥', color: '#10b981' },
  { value: 2, label: '普通', icon: '🟡', flames: '🔥🔥', color: '#84cc16' },
  { value: 3, label: 'やや難', icon: '🟠', flames: '🔥🔥🔥', color: '#f59e0b' },
  { value: 4, label: '難しい', icon: '🔴', flames: '🔥🔥🔥🔥', color: '#ef4444' },
  { value: 5, label: '超難', icon: '🟣', flames: '🔥🔥🔥🔥🔥', color: '#dc2626' },
];

export function getDifficultyInfo(level) {
  return DIFFICULTY_LEVELS.find(d => d.value === level) || DIFFICULTY_LEVELS[1];
}

export function getStatusInfo(status) {
  return PROJECT_STATUSES.find(s => s.value === status) || PROJECT_STATUSES[0];
}

/** 担当者リスト（カンマ区切り）を配列に */
export function parseAssigneeList(assigned_to) {
  return (assigned_to || '').split(/,\s*/).filter(Boolean);
}

export function joinAssigneeList(names) {
  return names.filter(Boolean).join(', ');
}

/** タスクが指定ユーザーに割り当てられているか（担当が未設定なら作成者） */
export function isTaskAssignedTo(task, userName) {
  if (!userName) return true;
  const assignees = parseAssigneeList(task.assigned_to);
  if (assignees.length > 0) return assignees.includes(userName);
  return (task.created_by || '') === userName;
}

/** 表示用の担当者名（assigned_to が空なら created_by） */
export function getTaskAssigneeNames(task) {
  const list = parseAssigneeList(task?.assigned_to);
  if (list.length > 0) return list;
  if (task?.created_by) return [task.created_by];
  return [];
}

export function formatTaskAssignees(assigned_to, createdBy) {
  const list = parseAssigneeList(assigned_to);
  const names = list.length > 0 ? list : (createdBy ? [createdBy] : []);
  if (names.length === 0) return '';
  return names.length > 1 ? `👥 ${names.join(', ')}` : `👤 ${names[0]}`;
}

/** プロジェクトに指定ユーザーが参加しているか（リーダー・メンバー）。管理者は常に true */
export function isProjectAssignedTo(project, userName, isAdmin = false) {
  if (!userName) return true;
  if (isAdmin) return true;
  const members = (project.assigned_to || '').split(/,\s*/).filter(Boolean);
  if (members.length > 0) return members.includes(userName);
  return (project.created_by || '') === userName;
}

/** ログイン等：管理者を先頭、それ以外は五十音順 */
export function sortMembersForDisplay(members) {
  const byGojuon = (a, b) => a.name.localeCompare(b.name, 'ja');
  const admins = members.filter(m => m.role === 'admin').sort(byGojuon);
  const rest = members.filter(m => m.role !== 'admin').sort(byGojuon);
  return [...admins, ...rest];
}

export const JST_TIMEZONE = 'Asia/Tokyo';

/** DB の UTC 文字列（タイムゾーンなし）を正しく解釈する */
export function parseAppDate(dateString) {
  if (!dateString) return null;
  const v = String(dateString).trim();
  if (!v) return null;
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(v)) return new Date(v);
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/.test(v)) {
    const iso = v.includes('T') ? v : v.replace(' ', 'T');
    return new Date(`${iso}Z`);
  }
  const parsed = new Date(v);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatJstParts(date, options) {
  return new Intl.DateTimeFormat('ja-JP', {
    timeZone: JST_TIMEZONE,
    hour12: false,
    ...options,
  }).formatToParts(date);
}

function pickPart(parts, type) {
  return parts.find((p) => p.type === type)?.value || '';
}

function formatJstClock(date) {
  const parts = formatJstParts(date, { hour: '2-digit', minute: '2-digit' });
  return `${pickPart(parts, 'hour')}:${pickPart(parts, 'minute')}`;
}

export function formatDate(dateString, locale = 'ja') {
  if (!dateString) return '';
  const date = parseAppDate(dateString);
  if (!date) return '';
  return date.toLocaleDateString(intlLocale(locale), {
    timeZone: JST_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateString, locale = 'ja') {
  if (!dateString) return '';
  const date = parseAppDate(dateString);
  if (!date) return '';
  const datePart = date.toLocaleDateString(intlLocale(locale), {
    timeZone: JST_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const timePart = date.toLocaleTimeString(intlLocale(locale), {
    timeZone: JST_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart} ${timePart}`;
}

function intlLocale(locale = 'ja') {
  return locale === 'en' ? 'en-US' : 'ja-JP';
}

function jstDayKey(date) {
  const parts = formatJstParts(date, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${pickPart(parts, 'year')}-${pickPart(parts, 'month')}-${pickPart(parts, 'day')}`;
}

/** チャットメッセージ用（日本時間・24時間表記） */
export function formatChatMessageTime(dateString, locale = 'ja') {
  if (!dateString) return '';
  const date = parseAppDate(dateString);
  if (!date) return '';
  const intl = intlLocale(locale);
  const now = new Date();

  if (jstDayKey(date) === jstDayKey(now)) {
    return formatJstClock(date);
  }

  const dateParts = formatJstParts(date, {
    year: 'numeric',
    month: locale === 'en' ? 'short' : 'short',
    day: 'numeric',
  });
  const nowYear = pickPart(formatJstParts(now, { year: 'numeric' }), 'year');
  const year = pickPart(dateParts, 'year');
  const month = pickPart(dateParts, 'month');
  const day = pickPart(dateParts, 'day');
  const clock = formatJstClock(date);

  if (year !== nowYear) {
    return locale === 'en'
      ? `${month} ${day}, ${year} ${clock}`
      : `${year}年${month}${day} ${clock}`;
  }
  return locale === 'en' ? `${month} ${day} ${clock}` : `${month}${day} ${clock}`;
}

export function formatChatDateDivider(dateString, locale = 'ja') {
  if (!dateString) return '';
  const date = parseAppDate(dateString);
  if (!date) return '';
  const parts = formatJstParts(date, { year: 'numeric', month: 'long', day: 'numeric' });
  const year = pickPart(parts, 'year');
  const month = pickPart(parts, 'month');
  const day = pickPart(parts, 'day');
  return locale === 'en' ? `${month} ${day}, ${year}` : `${year}年${month}${day}`;
}

export function isSameJstDay(a, b) {
  if (!a || !b) return false;
  const da = parseAppDate(a);
  const db = parseAppDate(b);
  if (!da || !db) return false;
  return jstDayKey(da) === jstDayKey(db);
}

// Demo data for when Turso is not configured
export const DEMO_PROJECT_FOLDERS = [];
export const DEMO_PROJECT_ITEMS = [];
export const DEMO_ACTIVITY_LOGS = [];
export const DEMO_MEMOS = [];

export const DEMO_PROJECTS = [
  {
    id: 'demo-1',
    project_type: 'development',
    github_repo: 'example/ai-chatbot',
    name: 'AIチャットボット開発',
    description: '社内問い合わせ対応用のAIチャットボット。RAGを使って社内ドキュメントから回答を生成する。',
    status: 'development',
    progress_percent: 65,
    difficulty: 4,
    ai_tools: ['Claude', 'GitHub Copilot'],
    created_by: '田中',
    architecture_overview: '## 技術構成\n- Frontend: Next.js\n- Backend: Python FastAPI\n- Vector DB: Pinecone\n- LLM: Claude 3.5 Sonnet',
    setup_guide: '1. リポジトリをクローン\n2. `npm install`\n3. `.env.local` を設定\n4. `npm run dev` で起動',
    next_actions: '- [ ] RAGパイプラインの精度改善\n- [ ] UIのレスポンシブ対応\n- [ ] テスト追加',
    created_at: '2026-02-15T10:00:00Z',
    updated_at: '2026-03-12T14:30:00Z',
  },
  {
    id: 'demo-2',
    project_type: 'development',
    name: 'ECサイトリニューアル',
    description: '既存ECサイトのフルリニューアル。AIを活用した商品レコメンド機能を追加。',
    status: 'planning',
    progress_percent: 20,
    difficulty: 3,
    ai_tools: ['Gemini', 'Cursor'],
    created_by: '鈴木',
    architecture_overview: '',
    setup_guide: '',
    next_actions: '- [ ] 要件定義書の作成\n- [ ] デザインモック作成',
    created_at: '2026-03-01T09:00:00Z',
    updated_at: '2026-03-10T16:00:00Z',
  },
  {
    id: 'demo-3',
    project_type: 'development',
    name: '自動テスト生成ツール',
    description: 'ソースコードからテストケースを自動生成するCLIツール。',
    status: 'testing',
    progress_percent: 85,
    difficulty: 2,
    ai_tools: ['ChatGPT', 'Claude'],
    created_by: '佐藤',
    architecture_overview: '',
    setup_guide: '',
    next_actions: '- [ ] E2Eテストの実行\n- [ ] ドキュメント整備',
    created_at: '2026-01-20T08:00:00Z',
    updated_at: '2026-03-11T11:00:00Z',
  },
  {
    id: 'demo-4',
    project_type: 'development',
    name: 'データ分析ダッシュボード',
    description: '売上データのリアルタイム分析ダッシュボード。AIによる予測分析機能付き。',
    status: 'done',
    progress_percent: 100,
    difficulty: 1,
    ai_tools: ['Gemini'],
    created_by: '高橋',
    architecture_overview: '',
    setup_guide: '',
    next_actions: '',
    created_at: '2025-11-10T10:00:00Z',
    updated_at: '2026-02-28T17:00:00Z',
  },
  {
    id: 'demo-5',
    project_type: 'general',
    name: '店舗運営マニュアル整備',
    description: '新店舗オープンに向けた運営資料・チェックリストの管理',
    status: 'planning',
    progress_percent: 30,
    difficulty: 2,
    ai_tools: [],
    created_by: '田中',
    assigned_to: '田中',
    github_repo: '',
    architecture_overview: '',
    setup_guide: '',
    next_actions: '',
    created_at: '2026-03-01T09:00:00Z',
    updated_at: '2026-03-15T10:00:00Z',
  },
];

// Demo general project default folders (seeded once)
(function seedDemoGeneralStorage() {
  if (DEMO_PROJECT_FOLDERS.some(f => f.project_id === 'demo-5')) return;
  const now = '2026-03-15T10:00:00Z';
  DEFAULT_GENERAL_FOLDERS.forEach((name, i) => {
    DEMO_PROJECT_FOLDERS.push({
      id: `df-demo5-${i}`,
      project_id: 'demo-5',
      parent_id: '',
      name,
      sort_order: i,
      created_at: now,
    });
  });
  DEMO_PROJECT_ITEMS.push({
    id: 'di-demo5-1',
    project_id: 'demo-5',
    folder_id: 'df-demo5-0',
    item_type: 'note',
    name: 'オープン準備チェックリスト',
    content: '## オープン2週間前\n- [ ] スタッフ研修\n- [ ] 備品発注',
    file_url: '',
    link_url: '',
    mime_type: '',
    file_size: 0,
    created_by: '田中',
    created_at: now,
    updated_at: now,
  });
})();

// ── Task Management ──

// Task statuses
export const TASK_STATUSES = [
  { value: 'todo', label: '未着手', className: 'task-status-todo', color: '#f59e0b' },
  { value: 'in_progress', label: '進行中', className: 'task-status-progress', color: '#818cf8' },
  { value: 'review', label: 'レビュー', className: 'task-status-review', color: '#a78bfa' },
  { value: 'done', label: '完了', className: 'task-status-done', color: '#34d399' },
];

// Task priorities
export const TASK_PRIORITIES = [
  { value: 'low', label: '低', icon: '🔽', color: '#6b7280' },
  { value: 'medium', label: '中', icon: '➡️', color: '#f59e0b' },
  { value: 'high', label: '高', icon: '🔼', color: '#ef4444' },
  { value: 'urgent', label: '緊急', icon: '🔥', color: '#dc2626' },
];

// Task categories
export const TASK_CATEGORIES = [
  { value: 'general', label: '一般', icon: '📋' },
  { value: 'business', label: 'ビジネス', icon: '💼' },
  { value: 'marketing', label: 'マーケティング', icon: '📣' },
  { value: 'operations', label: '運営', icon: '⚙️' },
  { value: 'design', label: 'デザイン', icon: '🎨' },
  { value: 'other', label: 'その他', icon: '📌' },
];

export function getTaskStatusInfo(status) {
  return TASK_STATUSES.find(s => s.value === status) || TASK_STATUSES[0];
}

export function getTaskPriorityInfo(priority) {
  return TASK_PRIORITIES.find(p => p.value === priority) || TASK_PRIORITIES[1];
}

export function getTaskCategoryInfo(category) {
  return TASK_CATEGORIES.find(c => c.value === category) || TASK_CATEGORIES[0];
}

// Demo tasks
export const DEMO_TASKS = [
  {
    id: 'task-demo-1',
    title: '営業資料の更新',
    description: '2026年Q2向けの営業プレゼン資料を更新する',
    status: 'todo',
    priority: 'high',
    category: 'business',
    assigned_to: '',
    project_id: '',
    due_date: '2026-04-20',
    tags: ['営業', 'Q2'],
    sort_order: 0,
    created_by: '',
    created_at: '2026-04-10T10:00:00Z',
    updated_at: '2026-04-10T10:00:00Z',
  },
  {
    id: 'task-demo-2',
    title: 'SNS投稿スケジュール作成',
    description: '4月分のSNS投稿カレンダーを作成',
    status: 'in_progress',
    priority: 'medium',
    category: 'marketing',
    assigned_to: '',
    project_id: '',
    due_date: '2026-04-15',
    tags: ['SNS'],
    sort_order: 0,
    created_by: '',
    created_at: '2026-04-08T09:00:00Z',
    updated_at: '2026-04-12T14:00:00Z',
  },
  {
    id: 'task-demo-3',
    title: '請求書の送付',
    description: '3月分の請求書を全クライアントに送付',
    status: 'done',
    priority: 'urgent',
    category: 'operations',
    assigned_to: '',
    project_id: '',
    due_date: '2026-04-05',
    tags: ['経理'],
    sort_order: 0,
    created_by: '',
    created_at: '2026-04-01T08:00:00Z',
    updated_at: '2026-04-04T17:00:00Z',
  },
  {
    id: 'task-demo-4',
    title: 'チームミーティング議事録整理',
    description: '先週の定例MTGの議事録をまとめてSlackに共有',
    status: 'review',
    priority: 'low',
    category: 'general',
    assigned_to: '',
    project_id: '',
    due_date: '2026-04-14',
    tags: [],
    sort_order: 0,
    created_by: '',
    created_at: '2026-04-11T10:00:00Z',
    updated_at: '2026-04-13T09:00:00Z',
  },
];

export const DEMO_ADDONS = [
  {
    id: 'addon-1',
    name: 'Slack Workspace',
    url: 'https://slack.com',
    icon: '💬',
  },
  {
    id: 'addon-2',
    name: 'Figma Design',
    url: 'https://figma.com',
    icon: '🎨',
  },
];

