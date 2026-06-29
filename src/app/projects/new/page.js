'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import { createProject, getMembers } from '@/lib/data';
import { PROJECT_TYPES } from '@/lib/constants';
import { useUser } from '@/lib/userContext';
import MemberAvatar from '@/components/MemberAvatar';
import { avatarSelectLabel } from '@/lib/avatarUtils';
import { useLocale } from '@/lib/localeContext';

export default function NewProject() {
  const router = useRouter();
  const { user } = useUser();
  const { t } = useLocale();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [membersList, setMembersList] = useState([]);
  const [form, setForm] = useState({
    project_type: 'development',
    name: '',
    description: '',
    status: 'planning',
    progress_percent: 0,
    difficulty: 2,
    ai_tools: [],
    created_by: user?.name || '',
    assigned_to: user?.name || '',
    github_repo: '',
    system_link: '',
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

  useEffect(() => {
    if (user?.name && !form.created_by) {
      setForm(prev => ({
        ...prev,
        created_by: user.name,
        assigned_to: prev.assigned_to || user.name,
      }));
    }
  }, [user]);

  const isDevelopment = form.project_type === 'development';

  function handleChange(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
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
    setError(null);
    const assignedTo = (form.assigned_to || '').trim() || user?.name || '';
    const payload = {
      ...form,
      created_by: form.created_by || user?.name || '',
      assigned_to: assignedTo,
      github_repo: isDevelopment ? form.github_repo : '',
    };
    const { data, error: createError } = await createProject(payload);
    setSaving(false);
    if (createError) {
      setError(createError);
      return;
    }
    if (data) router.push(`/projects/${data.id}`);
  }

  return (
    <AppLayout>
      <div className="page-container" style={{ maxWidth: '720px' }}>
        <Link href="/" className="back-link">← ダッシュボードに戻る</Link>

        <div className="page-header">
          <h1 className="page-title">新規プロジェクト</h1>
          <p className="page-description">種別を選んでから基本情報を入力してください</p>
        </div>

        {error && (
          <div className="demo-banner" style={{ marginBottom: 'var(--sp-5)', color: 'var(--error)' }}>
            <span>⚠</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
            <h2 style={{ marginBottom: 'var(--sp-4)' }}>プロジェクト種別 *</h2>
            <div className="project-type-picker">
              {PROJECT_TYPES.map(type => (
                <button
                  key={type.value}
                  type="button"
                  className={`project-type-option${form.project_type === type.value ? ' is-selected' : ''}`}
                  onClick={() => handleChange('project_type', type.value)}
                >
                  <span className="project-type-option-icon">{type.icon}</span>
                  <span className="project-type-option-label">{type.label}プロジェクト</span>
                  <span className="project-type-option-desc">{type.description}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
            <h2 style={{ marginBottom: 'var(--sp-5)' }}>基本情報</h2>

            <div className="form-group">
              <label className="form-label">プロジェクト名 *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">概要</label>
              <textarea
                value={form.description}
                onChange={(e) => handleChange('description', e.target.value)}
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
                  <option key={m.id} value={m.name}>{avatarSelectLabel(m.avatar, m.name)}</option>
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
                      <MemberAvatar avatar={m?.avatar || '👤'} alt="" size="xs" />
                      {name}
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
                    <option key={m.id} value={m.name}>{avatarSelectLabel(m.avatar, m.name)}</option>
                  ))
                }
              </select>
            </div>

            <p className="form-help" style={{ marginTop: 'var(--sp-2)' }}>
              作成後、「データ管理」タブに「ドキュメント」「資料」「メモ」フォルダが自動作成されます。メモ・ファイル・リンクを保存できます。
            </p>
            <div className="form-group" style={{ marginTop: 'var(--sp-4)' }}>
              <label className="form-label">{t('project.systemLink')}</label>
              <input
                type="url"
                value={form.system_link}
                onChange={(e) => handleChange('system_link', e.target.value)}
                placeholder="https://example.com"
              />
              <p className="form-help">{t('project.systemLinkHint')}</p>
            </div>
            {isDevelopment && (
              <div className="form-group" style={{ marginTop: 'var(--sp-4)' }}>
                <label className="form-label">GitHubリポジトリ（任意）</label>
                <input
                  type="text"
                  value={form.github_repo}
                  onChange={(e) => handleChange('github_repo', e.target.value)}
                />
                <p className="form-help">GitHubのリポジトリを owner/repo 形式で入力</p>
              </div>
            )}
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
