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

// Preset avatars for member selection
export const PRESET_AVATARS = ['👨‍💻', '👩‍💻', '🧑‍💻', '👨‍🔬', '👩‍🔬', '🧑‍🎨', '👨‍🚀', '👩‍🚀'];

export function getDifficultyInfo(level) {
  return DIFFICULTY_LEVELS.find(d => d.value === level) || DIFFICULTY_LEVELS[1];
}

export function getStatusInfo(status) {
  return PROJECT_STATUSES.find(s => s.value === status) || PROJECT_STATUSES[0];
}

export function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Demo data for when Turso is not configured
export const DEMO_PROJECTS = [
  {
    id: 'demo-1',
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
];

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
