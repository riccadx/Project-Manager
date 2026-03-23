'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import { createProject, getMembers } from '@/lib/data';
import { AI_TOOLS, PROJECT_STATUSES, DIFFICULTY_LEVELS } from '@/lib/constants';
import { useUser } from '@/lib/userContext';

export default function NewProject() {
  const router = useRouter();
  const { user } = useUser();
  const [saving, setSaving] = useState(false);
  const [membersList, setMembersList] = useState([]);
  const [form, setForm] = useState({
    name: '',
    description: '',
    status: 'planning',
    progress_percent: 0,
    difficulty: 2,
    ai_tools: [],
    created_by: user?.name || '',
    assigned_to: user?.name || '',
    github_repo: '',
    architecture_overview: '',
    setup_guide: '',
    next_actions: '',
  });

  useEffect(() => {
    async function loadMembers() {
      const { data } = await getMembers();
      setMembersList(data || []);
    }
    loadMembers();
  }, []);

  function handleChange(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  function toggleAiTool(tool) {
    setForm(prev => {
      const tools = prev.ai_tools.includes(tool)
        ? prev.ai_tools.filter(t => t !== tool)
        : [...prev.ai_tools, tool];
      return { ...prev, ai_tools: tools };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    const { data, error } = await createProject(form);
    setSaving(false);
    if (!error && data) router.push(`/projects/${data.id}`);
  }

  return (
    <AppLayout>
      <div className="page-container" style={{ maxWidth: '720px' }}>
        <Link href="/" className="back-link">← ダッシュボードに戻る</Link>

        <div className="page-header">
          <h1 className="page-title">新規プロジェクト</h1>
          <p className="page-description">AI駆動開発プロジェクトの情報を入力してください</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
            <h2 style={{ marginBottom: 'var(--sp-5)' }}>基本情報</h2>

            <div className="form-group">
              <label className="form-label">プロジェクト名 *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="例: AIチャットボット開発"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">概要</label>
              <textarea
                value={form.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="プロジェクトの目的や概要を記述..."
                rows={3}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">ステータス</label>
                <select value={form.status} onChange={(e) => handleChange('status', e.target.value)}>
                  {PROJECT_STATUSES.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">進捗率 ({form.progress_percent}%)</label>
                <input
                  type="range" min="0" max="100" step="5"
                  value={form.progress_percent}
                  onChange={(e) => handleChange('progress_percent', parseInt(e.target.value))}
                  style={{ background: 'var(--bg-raised)', border: 'none', padding: 0, height: '4px', marginTop: 'var(--sp-3)' }}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">開発難易度</label>
              <div className="difficulty-selector">
                {DIFFICULTY_LEVELS.map(d => (
                  <button key={d.value} type="button"
                    onClick={() => handleChange('difficulty', d.value)}
                    className="difficulty-btn"
                    style={form.difficulty === d.value ? {
                      borderColor: d.color,
                      color: d.color,
                      background: `${d.color}12`,
                    } : {}}
                  >
                    <div>{d.flames}</div>
                    <div>{d.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">担当者</label>
              <select value={form.assigned_to} onChange={(e) => handleChange('assigned_to', e.target.value)}>
                <option value="">-- 選択してください --</option>
                {membersList.map(m => (
                  <option key={m.id} value={m.name}>{m.avatar} {m.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">GitHubリポジトリ（任意）</label>
              <input
                type="text"
                value={form.github_repo}
                onChange={(e) => handleChange('github_repo', e.target.value)}
                placeholder="例: owner/repo-name"
              />
              <p className="form-help">GitHubのリポジトリをowner/repo形式で入力</p>
            </div>

            <div className="form-group">
              <label className="form-label">使用AIツール</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', marginTop: 'var(--sp-1)' }}>
                {AI_TOOLS.map(tool => (
                  <button key={tool} type="button"
                    onClick={() => toggleAiTool(tool)}
                    className={form.ai_tools.includes(tool) ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                  >
                    {tool}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
            <h2 style={{ marginBottom: 'var(--sp-5)' }}>引き継ぎ情報（任意）</h2>

            <div className="form-group">
              <label className="form-label">アーキテクチャ概要</label>
              <textarea
                value={form.architecture_overview}
                onChange={(e) => handleChange('architecture_overview', e.target.value)}
                placeholder="技術構成やディレクトリ構造を記述..."
                rows={4}
              />
              <p className="form-help">Markdown記法が使えます</p>
            </div>

            <div className="form-group">
              <label className="form-label">環境セットアップガイド</label>
              <textarea
                value={form.setup_guide}
                onChange={(e) => handleChange('setup_guide', e.target.value)}
                placeholder="開発環境の構築手順を記述..."
                rows={4}
              />
            </div>

            <div className="form-group">
              <label className="form-label">次のアクション</label>
              <textarea
                value={form.next_actions}
                onChange={(e) => handleChange('next_actions', e.target.value)}
                placeholder="具体的にやるべきタスクを記述..."
                rows={3}
              />
            </div>
          </div>

          <div className="form-actions">
            <Link href="/" className="btn btn-secondary">キャンセル</Link>
            <button type="submit" className="btn btn-primary" disabled={saving || !form.name.trim()}>
              {saving ? '作成中...' : 'プロジェクト作成'}
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
