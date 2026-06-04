'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import { getProjects, getMemos, createMemo } from '@/lib/data';
import { isProjectAssignedTo } from '@/lib/constants';
import { formatDateTime } from '@/lib/constants';
import { useUser } from '@/lib/userContext';
import MemberAvatar from '@/components/MemberAvatar';

export default function MemosPage() {
  const { user, isAdmin } = useUser();
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [memos, setMemos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({ title: '', content: '' });

  const visibleProjects = useMemo(() => {
    if (!user?.name) return [];
    if (isAdmin) return projects;
    return projects.filter(p => isProjectAssignedTo(p, user.name, false));
  }, [projects, user?.name, isAdmin]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data } = await getProjects();
      setProjects(data || []);
      setLoading(false);
    }
    load();
  }, [user?.name, isAdmin]);

  useEffect(() => {
    if (visibleProjects.length === 0) {
      setSelectedProjectId('');
      setMemos([]);
      return;
    }
    if (!selectedProjectId || !visibleProjects.some(p => p.id === selectedProjectId)) {
      setSelectedProjectId(visibleProjects[0].id);
    }
  }, [visibleProjects, selectedProjectId]);

  useEffect(() => {
    if (!selectedProjectId) return;
    loadMemos(selectedProjectId);
  }, [selectedProjectId]);

  async function loadMemos(projectId) {
    const { data } = await getMemos(projectId);
    setMemos(data || []);
  }

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedProjectId || !user || !form.content.trim()) return;
    setSaving(true);
    const { error } = await createMemo({
      project_id: selectedProjectId,
      author_name: user.name,
      author_avatar: user.avatar,
      title: form.title.trim(),
      content: form.content.trim(),
    });
    setSaving(false);
    if (error) {
      showToast(error, 'error');
      return;
    }
    setForm({ title: '', content: '' });
    await loadMemos(selectedProjectId);
    showToast('メモを記録しました（活動ログにも反映されます）');
  }

  const selectedProject = visibleProjects.find(p => p.id === selectedProjectId);

  return (
    <AppLayout>
      <div className="page-container" style={{ maxWidth: '900px' }}>
        <div className="page-header">
          <h1 className="page-title">📝 メモ</h1>
          <p className="page-description">
            プロジェクトごとにメモを残せます。記録すると活動ログにも表示されます。
          </p>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner" />
          </div>
        ) : visibleProjects.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <p className="empty-state-desc">参加しているプロジェクトがありません</p>
            </div>
          </div>
        ) : (
          <>
            <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">プロジェクト</label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                >
                  {visibleProjects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              {selectedProject && (
                <p style={{ fontSize: '12px', color: 'var(--text-3)', marginTop: 'var(--sp-3)' }}>
                  <Link href={`/projects/${selectedProject.id}`}>プロジェクト詳細を開く</Link>
                  {' · '}
                  <Link href={`/projects/${selectedProject.id}`}>活動ログを見る</Link>
                </p>
              )}
            </div>

            <div className="card admin-add-card" style={{ marginBottom: 'var(--sp-5)' }}>
              <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: 'var(--sp-4)' }}>
                ＋ メモを記録
              </h2>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">タイトル（任意）</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">内容 *</label>
                  <textarea
                    value={form.content}
                    onChange={(e) => setForm(f => ({ ...f, content: e.target.value }))}
                    rows={5}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving || !form.content.trim() || !user}
                >
                  {saving ? '保存中…' : '記録する'}
                </button>
              </form>
            </div>

            <div className="card">
              <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: 'var(--sp-4)' }}>
                メモ一覧（{memos.length}件）
              </h2>
              {memos.length === 0 ? (
                <p style={{ color: 'var(--text-3)', fontSize: '14px' }}>まだメモがありません</p>
              ) : (
                <div className="memo-list">
                  {memos.map(memo => (
                    <article key={memo.id} className="memo-card">
                      <header className="memo-card-header">
                        <span className="memo-card-author">
                          <MemberAvatar avatar={memo.author_avatar} alt="" size="xs" />
                          {memo.author_name}
                        </span>
                        <time className="memo-card-time">{formatDateTime(memo.created_at)}</time>
                      </header>
                      {memo.title && <h3 className="memo-card-title">{memo.title}</h3>}
                      <p className="memo-card-content">{memo.content}</p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.type === 'success' ? '✅' : '⚠️'} {toast.message}
        </div>
      )}
    </AppLayout>
  );
}
