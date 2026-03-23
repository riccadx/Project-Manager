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
