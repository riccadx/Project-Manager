'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import { getProject, updateProject, deleteProject, getHandoffNotes, createHandoffNote, getActivityLogs, createActivityLog, getMembers, cloneRepo, pullRepo, pushRepo, getRepoStatus } from '@/lib/data';
import { getStatusInfo, getDifficultyInfo, formatDate, formatDateTime, PROJECT_STATUSES, AI_TOOLS, DIFFICULTY_LEVELS } from '@/lib/constants';
import { useUser } from '@/lib/userContext';

export default function ProjectDetail({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useUser();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [toast, setToast] = useState(null);
  const [editForm, setEditForm] = useState({});

  // Handoff notes
  const [handoffNotes, setHandoffNotes] = useState([]);
  const [showHandoffForm, setShowHandoffForm] = useState(false);
  const [handoffForm, setHandoffForm] = useState({ done_items: '', issues: '', next_items: '', memo: '' });
  const [savingHandoff, setSavingHandoff] = useState(false);

  // Activity logs
  const [activityLogs, setActivityLogs] = useState([]);

  // Members list for assignee
  const [membersList, setMembersList] = useState([]);

  // GitHub
  const [repoStatus, setRepoStatus] = useState(null);
  const [gitLoading, setGitLoading] = useState(false);
  const [pushMessage, setPushMessage] = useState('');

  useEffect(() => { loadProject(); loadMembers(); }, [id]);

  async function loadProject() {
    setLoading(true);
    const { data } = await getProject(id);
    if (data) { setProject(data); setEditForm({ ...data }); }
    setLoading(false);
  }

  async function loadMembers() {
    const { data } = await getMembers();
    setMembersList(data || []);
  }

  async function loadHandoffNotes() {
    const { data } = await getHandoffNotes(id);
    setHandoffNotes(data || []);
  }

  async function loadActivityLogs() {
    const { data } = await getActivityLogs(id);
    setActivityLogs(data || []);
  }

  async function loadRepoStatus() {
    if (!project?.github_repo) return;
    const { data } = await getRepoStatus(project.github_repo);
    setRepoStatus(data);
  }

  // Load data when tab changes
  useEffect(() => {
    if (activeTab === 'handoff') loadHandoffNotes();
    if (activeTab === 'activity') loadActivityLogs();
    if (activeTab === 'github') loadRepoStatus();
  }, [activeTab, id]);

  async function handleClone() {
    setGitLoading(true);
    const { data, error } = await cloneRepo(project.github_repo, id);
    setGitLoading(false);
    if (error) { showToast(error, 'error'); return; }
    await createActivityLog({
      project_id: id, actor_name: user?.name || '', actor_avatar: user?.avatar || '👨‍💻',
      action: 'clone', details: `${project.github_repo} をクローンしました`,
    });
    showToast(data.message);
    loadRepoStatus();
  }

  async function handlePull() {
    setGitLoading(true);
    const { data, error } = await pullRepo(project.github_repo);
    setGitLoading(false);
    if (error) { showToast(error, 'error'); return; }
    await createActivityLog({
      project_id: id, actor_name: user?.name || '', actor_avatar: user?.avatar || '👨‍💻',
      action: 'pull', details: data.message,
    });
    showToast(data.message);
    loadRepoStatus();
  }

  async function handlePush() {
    setGitLoading(true);
    const { data, error } = await pushRepo(project.github_repo, pushMessage || undefined, user?.name);
    setGitLoading(false);
    if (error) { showToast(error, 'error'); return; }
    await createActivityLog({
      project_id: id, actor_name: user?.name || '', actor_avatar: user?.avatar || '👨‍💻',
      action: 'push', details: data.message,
    });
    setPushMessage('');
    showToast(data.message);
    loadRepoStatus();
  }

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  function handleEditChange(field, value) {
    setEditForm(prev => ({ ...prev, [field]: value }));
  }

  function toggleEditAiTool(tool) {
    setEditForm(prev => {
      const tools = (prev.ai_tools || []).includes(tool)
        ? prev.ai_tools.filter(t => t !== tool)
        : [...(prev.ai_tools || []), tool];
      return { ...prev, ai_tools: tools };
    });
  }

  async function handleSave() {
    setSaving(true);
    const { data, error } = await updateProject(id, editForm);
    setSaving(false);
    if (!error && data) {
      // Log activity
      await createActivityLog({
        project_id: id,
        actor_name: user?.name || '',
        actor_avatar: user?.avatar || '👨‍💻',
        action: 'project_updated',
        details: 'プロジェクト情報を更新しました',
      });
      setProject(data);
      setEditing(false);
      showToast('プロジェクトを更新しました');
    } else {
      showToast('更新に失敗しました', 'error');
    }
  }

  async function handleDelete() {
    const { error } = await deleteProject(id);
    if (!error) router.push('/');
  }

  async function handleSubmitHandoff(e) {
    e.preventDefault();
    setSavingHandoff(true);
    const { data, error } = await createHandoffNote({
      project_id: id,
      author_name: user?.name || '',
      author_avatar: user?.avatar || '👨‍💻',
      ...handoffForm,
    });
    setSavingHandoff(false);
    if (!error && data) {
      setHandoffForm({ done_items: '', issues: '', next_items: '', memo: '' });
      setShowHandoffForm(false);
      loadHandoffNotes();
      showToast('引き継ぎノートを作成しました');
    } else {
      showToast(error || '作成に失敗しました', 'error');
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="page-container">
          <div className="loading-container"><div className="loading-spinner" /></div>
        </div>
      </AppLayout>
    );
  }

  if (!project) {
    return (
      <AppLayout>
        <div className="page-container">
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <h2 className="empty-state-title">プロジェクトが見つかりません</h2>
            <Link href="/" className="btn btn-primary" style={{ marginTop: 'var(--sp-4)' }}>
              ダッシュボードに戻る
            </Link>
          </div>
        </div>
      </AppLayout>
    );
  }

  const statusInfo = getStatusInfo(project.status);
  const diffInfo = getDifficultyInfo(project.difficulty || 2);

  const tabs = [
    { key: 'overview', label: '概要', icon: '📋' },
    { key: 'handoff', label: '引き継ぎ', icon: '📝' },
    { key: 'activity', label: '活動ログ', icon: '📜' },
    ...(project.github_repo ? [{ key: 'github', label: 'GitHub', icon: '🔗' }] : []),
    { key: 'settings', label: '設定', icon: '⚙️' },
  ];

  const ACTION_LABELS = {
    handoff_created: '📝 引き継ぎノートを作成',
    project_updated: '✏️ プロジェクトを更新',
    status_changed: '🔄 ステータスを変更',
    push: '📤 プッシュ',
    pull: '📥 プル',
    clone: '📥 クローン',
  };

  return (
    <AppLayout>
      <div className="page-container">
        <Link href="/" className="back-link">← ダッシュボードに戻る</Link>

        {/* Header */}
        <div className="detail-header">
          <div style={{ flex: 1, minWidth: 0 }}>
            {editing ? (
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => handleEditChange('name', e.target.value)}
                style={{ fontSize: '20px', fontWeight: 700, padding: 'var(--sp-2) var(--sp-3)' }}
              />
            ) : (
              <h1 className="detail-title" style={{ wordBreak: 'break-word' }}>{project.name}</h1>
            )}
            <div className="detail-meta">
              <span className={`status-badge ${statusInfo.className}`}>{statusInfo.label}</span>
              <span className="detail-meta-item">👤 担当: {project.assigned_to || project.created_by || '未設定'}</span>
              <span className="detail-meta-item" style={{ color: diffInfo.color, fontWeight: 600 }}>
                {diffInfo.flames} {diffInfo.label}
              </span>
              {project.github_repo && (
                <span className="detail-meta-item">🔗 {project.github_repo}</span>
              )}
              <span className="detail-meta-item">更新: {formatDateTime(project.updated_at)}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--sp-2)', flexShrink: 0 }}>
            {editing ? (
              <>
                <button className="btn btn-secondary" onClick={() => { setEditing(false); setEditForm({ ...project }); }}>
                  キャンセル
                </button>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                  {saving ? '保存中...' : '保存'}
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-secondary" onClick={() => setEditing(true)}>編集</button>
                <button className="btn btn-danger" onClick={() => setShowDeleteConfirm(true)}>削除</button>
              </>
            )}
          </div>
        </div>

        {/* Progress */}
        <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-3)' }}>
            <h3>進捗状況</h3>
            {editing ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                <select
                  value={editForm.status}
                  onChange={(e) => handleEditChange('status', e.target.value)}
                  style={{ maxWidth: '140px' }}
                >
                  {PROJECT_STATUSES.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
                <span className="mono" style={{ fontSize: '13px', color: 'var(--text-2)' }}>
                  {editForm.progress_percent}%
                </span>
                <input
                  type="range" min="0" max="100" step="5"
                  value={editForm.progress_percent}
                  onChange={(e) => handleEditChange('progress_percent', parseInt(e.target.value))}
                  style={{ width: '140px', background: 'var(--bg-raised)', border: 'none', padding: 0, height: '4px' }}
                />
              </div>
            ) : (
              <span className="progress-text">{project.progress_percent || 0}%</span>
            )}
          </div>
          <div className="progress-bar-container">
            <div className="progress-bar-fill"
              style={{ width: `${editing ? editForm.progress_percent : (project.progress_percent || 0)}%` }}
            />
          </div>
          {editing && (
            <>
              <div style={{ marginTop: 'var(--sp-4)' }}>
                <label className="form-label">開発難易度</label>
                <div className="difficulty-selector">
                  {DIFFICULTY_LEVELS.map(d => (
                    <button key={d.value} type="button"
                      onClick={() => handleEditChange('difficulty', d.value)}
                      className="difficulty-btn"
                      style={editForm.difficulty === d.value ? {
                        borderColor: d.color, color: d.color, background: `${d.color}12`,
                      } : {}}
                    >
                      <div>{d.flames}</div>
                      <div>{d.label}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ marginTop: 'var(--sp-4)' }}>
                <label className="form-label">担当者</label>
                <select
                  value={editForm.assigned_to || ''}
                  onChange={(e) => handleEditChange('assigned_to', e.target.value)}
                >
                  <option value="">-- 未設定 --</option>
                  {membersList.map(m => (
                    <option key={m.id} value={m.name}>{m.avatar} {m.name}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginTop: 'var(--sp-4)' }}>
                <label className="form-label">GitHubリポジトリ</label>
                <input
                  type="text"
                  value={editForm.github_repo || ''}
                  onChange={(e) => handleEditChange('github_repo', e.target.value)}
                  placeholder="例: owner/repo-name"
                />
                <p className="form-help">GitHubのリポジトリをowner/repo形式で入力</p>
              </div>
            </>
          )}
        </div>

        {/* AI Tools */}
        <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
          <h3 style={{ marginBottom: 'var(--sp-3)' }}>使用AIツール</h3>
          {editing ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
              {AI_TOOLS.map(tool => (
                <button key={tool} type="button"
                  onClick={() => toggleEditAiTool(tool)}
                  className={(editForm.ai_tools || []).includes(tool) ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                >
                  {tool}
                </button>
              ))}
            </div>
          ) : (
            <div className="ai-tags">
              {(project.ai_tools || []).length > 0
                ? project.ai_tools.map(tool => <span key={tool} className="ai-tag">{tool}</span>)
                : <span style={{ fontSize: '13px', color: 'var(--text-3)' }}>未設定</span>
              }
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="detail-tabs">
          {tabs.map(tab => (
            <button key={tab.key}
              className={`detail-tab ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="card animate-in" key={activeTab}>

          {/* ── 概要タブ ── */}
          {activeTab === 'overview' && (
            <div>
              <h3 className="detail-section-title">プロジェクト概要</h3>
              {editing ? (
                <textarea
                  value={editForm.description || ''}
                  onChange={(e) => handleEditChange('description', e.target.value)}
                  placeholder="プロジェクトの概要を記述..."
                  rows={6}
                />
              ) : (
                <p style={{
                  color: project.description ? 'var(--text-1)' : 'var(--text-3)',
                  lineHeight: 1.8, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                }}>
                  {project.description || '概要が設定されていません'}
                </p>
              )}
            </div>
          )}

          {/* ── 引き継ぎタブ ── */}
          {activeTab === 'handoff' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-5)' }}>
                <h3 className="detail-section-title" style={{ marginBottom: 0 }}>📝 引き継ぎノート</h3>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => setShowHandoffForm(!showHandoffForm)}
                >
                  {showHandoffForm ? 'キャンセル' : '＋ ノートを追加'}
                </button>
              </div>

              {/* Handoff form */}
              {showHandoffForm && (
                <form onSubmit={handleSubmitHandoff} className="handoff-form">
                  <div className="form-group">
                    <label className="form-label">✅ やったこと</label>
                    <textarea
                      value={handoffForm.done_items}
                      onChange={(e) => setHandoffForm(prev => ({ ...prev, done_items: e.target.value }))}
                      placeholder="完了した作業を記述..."
                      rows={3}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">⚠️ 注意点・課題</label>
                    <textarea
                      value={handoffForm.issues}
                      onChange={(e) => setHandoffForm(prev => ({ ...prev, issues: e.target.value }))}
                      placeholder="注意すべき点や問題を記述..."
                      rows={3}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">📌 次にやること</label>
                    <textarea
                      value={handoffForm.next_items}
                      onChange={(e) => setHandoffForm(prev => ({ ...prev, next_items: e.target.value }))}
                      placeholder="次の担当者がやるべきことを記述..."
                      rows={3}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">💬 メモ（任意）</label>
                    <textarea
                      value={handoffForm.memo}
                      onChange={(e) => setHandoffForm(prev => ({ ...prev, memo: e.target.value }))}
                      placeholder="その他伝えたいこと..."
                      rows={2}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={savingHandoff}>
                    {savingHandoff ? '送信中...' : '📝 引き継ぎノートを作成'}
                  </button>
                </form>
              )}

              {/* Handoff notes list */}
              {handoffNotes.length === 0 && !showHandoffForm ? (
                <div className="empty-state" style={{ padding: 'var(--sp-6) 0' }}>
                  <div className="empty-state-icon">📝</div>
                  <p className="empty-state-desc">まだ引き継ぎノートがありません</p>
                </div>
              ) : (
                <div className="handoff-list">
                  {handoffNotes.map(note => (
                    <div key={note.id} className="handoff-card">
                      <div className="handoff-card-header">
                        <span className="handoff-author">
                          {note.author_avatar} {note.author_name}
                        </span>
                        <span className="handoff-date">{formatDateTime(note.created_at)}</span>
                      </div>
                      {note.done_items && (
                        <div className="handoff-section">
                          <div className="handoff-section-label">✅ やったこと</div>
                          <div className="handoff-section-content">{note.done_items}</div>
                        </div>
                      )}
                      {note.issues && (
                        <div className="handoff-section">
                          <div className="handoff-section-label">⚠️ 注意点</div>
                          <div className="handoff-section-content">{note.issues}</div>
                        </div>
                      )}
                      {note.next_items && (
                        <div className="handoff-section">
                          <div className="handoff-section-label">📌 次にやること</div>
                          <div className="handoff-section-content">{note.next_items}</div>
                        </div>
                      )}
                      {note.memo && (
                        <div className="handoff-section">
                          <div className="handoff-section-label">💬 メモ</div>
                          <div className="handoff-section-content">{note.memo}</div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── 活動ログタブ ── */}
          {activeTab === 'activity' && (
            <div>
              <h3 className="detail-section-title">📜 活動ログ</h3>
              {activityLogs.length === 0 ? (
                <div className="empty-state" style={{ padding: 'var(--sp-6) 0' }}>
                  <div className="empty-state-icon">📜</div>
                  <p className="empty-state-desc">まだ活動ログがありません</p>
                </div>
              ) : (
                <div className="activity-timeline">
                  {activityLogs.map(log => (
                    <div key={log.id} className="activity-item">
                      <div className="activity-dot" />
                      <div className="activity-content">
                        <div className="activity-header">
                          <span className="activity-actor">{log.actor_avatar} {log.actor_name}</span>
                          <span className="activity-time">{formatDateTime(log.created_at)}</span>
                        </div>
                        <div className="activity-action">
                          {ACTION_LABELS[log.action] || log.action}
                        </div>
                        {log.details && (
                          <div className="activity-details">{log.details}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── GitHubタブ ── */}
          {activeTab === 'github' && project.github_repo && (
            <div>
              <h3 className="detail-section-title">🔗 GitHub連携</h3>

              {/* Repo info */}
              <div className="github-repo-info">
                <div className="github-repo-name">
                  <span>📦</span>
                  <a href={`https://github.com/${project.github_repo}`} target="_blank" rel="noopener noreferrer">
                    {project.github_repo}
                  </a>
                </div>
                {repoStatus?.cloned && (
                  <div className="github-repo-meta">
                    <span>📂 {repoStatus.path}</span>
                    {repoStatus.branch && <span>🌿 {repoStatus.branch}</span>}
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="github-actions">
                {!repoStatus?.cloned ? (
                  <button className="btn btn-primary github-btn" onClick={handleClone} disabled={gitLoading}>
                    {gitLoading ? '⏳ クローン中...' : '📥 クローン'}
                  </button>
                ) : (
                  <>
                    <button className="btn btn-secondary github-btn" onClick={handlePull} disabled={gitLoading}>
                      {gitLoading ? '⏳ ...' : '📥 プル'}
                    </button>
                    <div className="github-push-group">
                      <input
                        type="text"
                        value={pushMessage}
                        onChange={(e) => setPushMessage(e.target.value)}
                        placeholder="コミットメッセージ（任意）"
                        className="github-push-input"
                      />
                      <button className="btn btn-primary github-btn" onClick={handlePush} disabled={gitLoading}>
                        {gitLoading ? '⏳ ...' : '📤 プッシュ'}
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Status */}
              {repoStatus?.cloned && (
                <div className="github-status">
                  <h4>ローカルの状態</h4>
                  <div className="github-status-grid">
                    <div className="github-status-item">
                      <div className="github-status-number">{repoStatus.modified}</div>
                      <div className="github-status-label">変更</div>
                    </div>
                    <div className="github-status-item">
                      <div className="github-status-number">{repoStatus.added}</div>
                      <div className="github-status-label">追加</div>
                    </div>
                    <div className="github-status-item">
                      <div className="github-status-number">{repoStatus.deleted}</div>
                      <div className="github-status-label">削除</div>
                    </div>
                  </div>

                  {repoStatus.lastCommit && (
                    <div className="github-last-commit">
                      <span className="github-commit-hash">{repoStatus.lastCommit.hash}</span>
                      <span className="github-commit-msg">{repoStatus.lastCommit.message}</span>
                      <span className="github-commit-author">{repoStatus.lastCommit.author}</span>
                    </div>
                  )}

                  {repoStatus.files.length > 0 && (
                    <div className="github-files">
                      <h4>変更ファイル</h4>
                      {repoStatus.files.map((f, i) => (
                        <div key={i} className="github-file-item">
                          <span className={`github-file-status github-file-${f.status === 'M' ? 'modified' : f.status === '?' ? 'added' : 'deleted'}`}>
                            {f.status === 'M' ? '✏️' : f.status === '?' ? '➕' : '🗑️'}
                          </span>
                          <span>{f.path}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── 設定タブ ── */}
          {activeTab === 'settings' && (
            <div>
              <h3 className="detail-section-title" style={{ marginBottom: 'var(--sp-5)' }}>アーキテクチャ概要</h3>
              {editing ? (
                <>
                  <textarea
                    value={editForm.architecture_overview || ''}
                    onChange={(e) => handleEditChange('architecture_overview', e.target.value)}
                    placeholder="技術構成やディレクトリ構造を記述..."
                    rows={8}
                  />
                  <p className="form-help">Markdown記法が使えます</p>
                </>
              ) : (
                <pre className="mono" style={{
                  color: project.architecture_overview ? 'var(--text-1)' : 'var(--text-3)',
                  lineHeight: 1.8, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '13px',
                }}>
                  {project.architecture_overview || 'アーキテクチャ情報が設定されていません'}
                </pre>
              )}

              <h3 className="detail-section-title" style={{ marginTop: 'var(--sp-6)', marginBottom: 'var(--sp-5)' }}>セットアップガイド</h3>
              {editing ? (
                <textarea
                  value={editForm.setup_guide || ''}
                  onChange={(e) => handleEditChange('setup_guide', e.target.value)}
                  placeholder="開発環境の構築手順を記述..."
                  rows={6}
                />
              ) : (
                <pre className="mono" style={{
                  color: project.setup_guide ? 'var(--text-1)' : 'var(--text-3)',
                  lineHeight: 1.8, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '13px',
                }}>
                  {project.setup_guide || 'セットアップ情報が設定されていません'}
                </pre>
              )}

              <h3 className="detail-section-title" style={{ marginTop: 'var(--sp-6)', marginBottom: 'var(--sp-5)' }}>次のアクション</h3>
              {editing ? (
                <>
                  <textarea
                    value={editForm.next_actions || ''}
                    onChange={(e) => handleEditChange('next_actions', e.target.value)}
                    placeholder="- [ ] タスク1&#10;- [ ] タスク2"
                    rows={6}
                  />
                  <p className="form-help">チェックリスト形式で記述できます</p>
                </>
              ) : (
                <pre className="mono" style={{
                  color: project.next_actions ? 'var(--text-1)' : 'var(--text-3)',
                  lineHeight: 1.8, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '13px',
                }}>
                  {project.next_actions || '次のアクションが設定されていません'}
                </pre>
              )}
            </div>
          )}
        </div>

        {/* Delete Confirmation */}
        {showDeleteConfirm && (
          <div className="confirm-overlay" onClick={() => setShowDeleteConfirm(false)}>
            <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
              <h3>プロジェクトを削除しますか？</h3>
              <p>「{project.name}」を削除すると元に戻せません。</p>
              <div className="confirm-actions">
                <button className="btn btn-secondary" onClick={() => setShowDeleteConfirm(false)}>キャンセル</button>
                <button className="btn btn-danger" onClick={handleDelete}>削除する</button>
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div className={`toast toast-${toast.type}`}>
            <span>{toast.type === 'success' ? '✓' : '✕'}</span>
            <span>{toast.message}</span>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
