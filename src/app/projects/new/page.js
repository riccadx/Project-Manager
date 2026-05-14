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

  function handleLeaderChange(name) {
    setForm(prev => {
      const list = prev.assigned_to ? prev.assigned_to.split(', ').filter(Boolean) : [];
      let members = list.length > 0 ? list.slice(1) : [];
      if (name) members = members.filter(m => m !== name);
      return { ...prev, assigned_to: name ? [name, ...members].join(', ') : members.join(', ') };
    });
  }

  function toggleMember(name) {
    setForm(prev => {
      const list = prev.assigned_to ? prev.assigned_to.split(', ').filter(Boolean) : [];
      const leader = list.length > 0 ? list[0] : '';
      let members = list.length > 0 ? list.slice(1) : [];
      if (members.includes(name)) members = members.filter(m => m !== name);
      else members.push(name);
      const newList = leader ? [leader, ...members] : [...members];
      return { ...prev, assigned_to: newList.join(', ') };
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

            <div className="form-group">
              <label className="form-label">プロジェクトリーダー</label>
              <select
                value={(form.assigned_to || '').split(', ').filter(Boolean)[0] || ''}
                onChange={(e) => handleLeaderChange(e.target.value)}
              >
                <option value="">-- リーダーを選択 --</option>
                {membersList.map(m => (
                  <option key={m.id} value={m.name}>{m.avatar} {m.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">チームメンバー（任意）</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', marginBottom: 'var(--sp-3)' }}>
                {(form.assigned_to || '').split(', ').filter(Boolean).slice(1).map(name => {
                  const m = membersList.find(member => member.name === name);
                  return (
                    <span key={name} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'var(--bg-raised)', color: 'var(--text-1)', padding: '4px 8px', borderRadius: 'var(--r-sm)', fontSize: '13px', border: '1px solid var(--border)' }}>
                      {m ? m.avatar : '👤'} {name}
                      <button type="button" onClick={() => toggleMember(name)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '16px', height: '16px', borderRadius: '50%', padding: 0 }}>
                        ✕
                      </button>
                    </span>
                  );
                })}
              </div>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) toggleMember(e.target.value);
                }}
              >
                <option value="">-- 追加するメンバーを選択 --</option>
                {membersList
                  .filter(m => !(form.assigned_to || '').split(', ').includes(m.name))
                  .map(m => (
                    <option key={m.id} value={m.name}>{m.avatar} {m.name}</option>
                  ))
                }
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
