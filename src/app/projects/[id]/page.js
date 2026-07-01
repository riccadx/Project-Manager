'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import ProjectStoragePanel from '@/components/ProjectStoragePanel';
import TaskAssigneePicker from '@/components/TaskAssigneePicker';
import TaskAssigneeBadges from '@/components/TaskAssigneeBadges';
import { getProject, updateProject, deleteProject, getHandoffNotes, createHandoffNote, getActivityLogs, createActivityLog, getMembers, getTasks, createTask, updateTask, deleteTask, reorderTask, getProjectStorage, createProjectItem, updateProjectStorage, deleteProjectStorage } from '@/lib/data';
import { getStatusInfo, formatDate, formatDateTime, PROJECT_STATUSES, PROJECT_TYPES, TASK_STATUSES, TASK_PRIORITIES, TASK_CATEGORIES, getTaskStatusInfo, getTaskPriorityInfo, getTaskCategoryInfo, isTaskAssignedTo, getProjectTypeInfo } from '@/lib/constants';
import { sortTasksForDisplay, bumpTaskToBottomInList } from '@/lib/taskOrder';
import { useUser } from '@/lib/userContext';
import MemberAvatar from '@/components/MemberAvatar';
import { avatarSelectLabel } from '@/lib/avatarUtils';
import { useLocale } from '@/lib/localeContext';

export default function ProjectDetail({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useUser();
  const { locale, t } = useLocale();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState('tasks');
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

  // Tasks
  const [projectTasks, setProjectTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [editingTaskItem, setEditingTaskItem] = useState(null);
  const [savingTask, setSavingTask] = useState(false);
  const dragItemRef = { current: null };
  const emptyTaskForm = {
    title: '', description: '', status: 'todo', priority: 'medium',
    category: 'general', assigned_to: '', due_date: '', tags: [],
  };
  const [taskForm, setTaskForm] = useState(emptyTaskForm);
  const [taskAssigneeFilter, setTaskAssigneeFilter] = useState('all');

  // Project feedback comments (Overview tab bottom)
  const [projectComments, setProjectComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  async function loadProjectComments() {
    setCommentsLoading(true);
    try {
      const res = await fetch(`/api/comments?project_id=${id}`);
      const json = await res.json();
      if (json.data) {
        setProjectComments(json.data);
        const unread = json.data.some(c => c.author_name !== user?.name && !JSON.parse(c.read_by || '[]').includes(user?.name));
        if (unread && user?.name) {
          await fetch('/api/comments', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ project_id: id, reader_name: user.name }),
          });
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setCommentsLoading(false);
    }
  }

  async function handleSendFeedbackComment(e) {
    e.preventDefault();
    if (!newCommentText.trim() || sendingComment) return;
    setSendingComment(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: id,
          author_name: user?.name || 'Guest',
          author_avatar: user?.avatar || '👤',
          message: newCommentText.trim(),
          attachments: []
        }),
      });
      const json = await res.json();
      if (json.data) {
        setNewCommentText('');
        showToast(t('settings.saved'));
        await loadProjectComments();
        await createActivityLog({
          project_id: id,
          actor_name: user?.name || 'System',
          actor_avatar: user?.avatar || '👨‍💻',
          action: 'comment_posted',
          details: newCommentText.trim().substring(0, 60),
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSendingComment(false);
    }
  }

  // Project link items (under Links tab)
  const [projectLinks, setProjectLinks] = useState([]);
  const [linksLoading, setLinksLoading] = useState(false);
  const [newLinkName, setNewLinkName] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [addingLink, setAddingLink] = useState(false);
  const [isEditingLink, setIsEditingLink] = useState(false);
  const [editingLinkId, setEditingLinkId] = useState('');

  async function loadProjectLinks() {
    setLinksLoading(true);
    const { data } = await getProjectStorage(id);
    if (data && data.items) {
      const links = data.items.filter(item => item.item_type === 'link');
      setProjectLinks(links);
      if (links.length > 0) {
        setNewLinkName(links[0].name);
        setNewLinkUrl(links[0].link_url);
        setIsEditingLink(true);
        setEditingLinkId(links[0].id);
      } else {
        setNewLinkName('');
        setNewLinkUrl('');
        setIsEditingLink(false);
        setEditingLinkId('');
      }
    }
    setLinksLoading(false);
  }

  async function handleAddProjectLink(e) {
    e.preventDefault();
    if (!newLinkName.trim() || !newLinkUrl.trim()) return;
    setAddingLink(true);

    const isEdit = isEditingLink && editingLinkId;
    if (isEdit) {
      const { error: updateError } = await updateProjectStorage(id, {
        kind: 'item',
        id: editingLinkId,
        name: newLinkName.trim(),
        link_url: newLinkUrl.trim()
      });
      setAddingLink(false);
      if (updateError) {
        alert(`Error: ${updateError}`);
        return;
      }
      setIsEditingLink(false);
      setEditingLinkId('');
    } else {
      const payload = {
        item_type: 'link',
        name: newLinkName.trim(),
        link_url: newLinkUrl.trim(),
        folder_id: '',
        created_by: user?.name || '',
      };
      const { error: createError } = await createProjectItem(id, payload);
      setAddingLink(false);
      if (createError) {
        alert(`Error: ${createError}`);
        return;
      }
    }

    setNewLinkName('');
    setNewLinkUrl('');
    showToast(t('settings.saved'));
    await loadProjectLinks();
    
    // Record activity log
    await createActivityLog({
      project_id: id,
      actor_name: user?.name || 'System',
      actor_avatar: user?.avatar || '👨‍💻',
      action: isEdit ? 'link_updated' : 'link_created',
      details: `${newLinkName.trim()} (${newLinkUrl.trim()})`,
    });
  }

  async function handleDeleteProjectLink(itemId, linkName) {
    if (!confirm(t('chat.revokeConfirm') || 'Are you sure?')) return;
    const { error: deleteError } = await deleteProjectStorage(id, 'item', itemId);
    if (deleteError) {
      alert(`Error: ${deleteError}`);
      return;
    }
    setIsEditingLink(false);
    setEditingLinkId('');
    setNewLinkName('');
    setNewLinkUrl('');
    showToast(t('settings.saved'));
    await loadProjectLinks();

    // Record activity log
    await createActivityLog({
      project_id: id,
      actor_name: user?.name || 'System',
      actor_avatar: user?.avatar || '👨‍💻',
      action: 'link_deleted',
      details: linkName,
    });
  }

  const showOnlyMyTasks = taskAssigneeFilter === 'mine' && !!user?.name;
  const visibleProjectTasks = showOnlyMyTasks
    ? projectTasks.filter(t => isTaskAssignedTo(t, user.name))
    : projectTasks;

  // Auto-calc progress from tasks
  const taskProgress = projectTasks.length > 0
    ? Math.round((projectTasks.filter(t => t.status === 'done').length / projectTasks.length) * 100)
    : (project?.progress_percent || 0);

  useEffect(() => { loadProject(); loadMembers(); }, [id]);

  useEffect(() => {
    if (!editing) return;
    const t = editForm.project_type || project?.project_type || 'development';
    if (t === 'general' && activeTab === 'github') setActiveTab('storage');
  }, [editing, editForm.project_type, project?.project_type, activeTab]);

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

  /** タスク完了などで活動ログを更新したあと、表示中なら再取得 */
  async function refreshActivityLogsAfterTaskChange() {
    await loadActivityLogs();
  }

  async function loadProjectTasks() {
    setTasksLoading(true);
    const { data } = await getTasks({ project_id: id });
    setProjectTasks(data || []);
    setTasksLoading(false);
  }

  async function handleClone() {
    if (!project?.github_repo) return;
    setCloning(true);
    showToast('デスクトップへクローンを開始しました...');
    try {
      const res = await fetch('/api/github/clone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repo: project.github_repo })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'クローンに失敗しました');
      showToast(json.data?.message || 'クローンが完了しました');
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setCloning(false);
    }
  }

  // Load data when tab changes
  useEffect(() => {
    if (activeTab === 'handoff') loadHandoffNotes();
    if (activeTab === 'activity') loadActivityLogs();
    if (activeTab === 'tasks') loadProjectTasks();
    if (activeTab === 'links') loadProjectLinks();
    if (activeTab === 'overview') loadProjectComments();
  }, [activeTab, id]);

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  function handleEditChange(field, value) {
    setEditForm(prev => ({ ...prev, [field]: value }));
  }

  function handleEditProjectTypeChange(type) {
    setEditForm(prev => ({
      ...prev,
      project_type: type,
      github_repo: type === 'general' ? '' : prev.github_repo,
    }));
  }

  function handleEditLeaderChange(name) {
    setEditForm(prev => {
      const list = prev.assigned_to ? prev.assigned_to.split(', ').filter(Boolean) : [];
      let members = list.length > 0 ? list.slice(1) : [];
      if (name) members = members.filter(m => m !== name);
      return { ...prev, assigned_to: name ? [name, ...members].join(', ') : members.join(', ') };
    });
  }

  function toggleEditMember(name) {
    setEditForm(prev => {
      const list = prev.assigned_to ? prev.assigned_to.split(', ').filter(Boolean) : [];
      const leader = list.length > 0 ? list[0] : '';
      let members = list.length > 0 ? list.slice(1) : [];
      if (members.includes(name)) members = members.filter(m => m !== name);
      else members.push(name);
      const newList = leader ? [leader, ...members] : [...members];
      return { ...prev, assigned_to: newList.join(', ') };
    });
  }

  async function handleSave() {
    setSaving(true);
    const projectType = editForm.project_type === 'general' ? 'general' : 'development';
    const payload = {
      ...editForm,
      project_type: projectType,
      github_repo: projectType === 'general' ? '' : (editForm.github_repo || ''),
    };
    const { data, error } = await updateProject(id, payload);
    setSaving(false);
    if (!error && data) {
      await createActivityLog({
        project_id: id,
        actor_name: user?.name || '',
        actor_avatar: user?.avatar || '👨‍💻',
        action: 'project_updated',
        details: 'プロジェクト情報を更新しました',
      });
      setProject(data);
      setEditForm({ ...data });
      setEditing(false);
      if (projectType === 'general' && activeTab === 'github') setActiveTab('storage');
      showToast('プロジェクトを更新しました');
    } else {
      showToast('更新に失敗しました', 'error');
    }
  }

  async function handleStatusChange(e) {
    const newStatus = e.target.value;
    const oldStatus = project.status;
    
    setProject(prev => ({ ...prev, status: newStatus }));
    
    const { error } = await updateProject(id, { status: newStatus });
    if (error) {
      setProject(prev => ({ ...prev, status: oldStatus }));
      showToast('更新に失敗しました', 'error');
    } else {
      showToast('ステータスを変更しました');
      await createActivityLog({
        project_id: id,
        actor_name: user?.name || '',
        actor_avatar: user?.avatar || '👨‍💻',
        action: 'status_changed',
        details: `${getStatusInfo(oldStatus).label} から ${getStatusInfo(newStatus).label} に変更しました`,
      });
      loadActivities();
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
            <h2 className="empty-state-title">{t('project.notFound')}</h2>
            <Link href="/" className="btn btn-primary" style={{ marginTop: 'var(--sp-4)' }}>
              {t('project.backToDashboard')}
            </Link>
          </div>
        </div>
      </AppLayout>
    );
  }

  const statusInfo = getStatusInfo(project.status);
  const displayType = editing ? (editForm.project_type || project.project_type || 'development') : (project.project_type || 'development');
  const typeInfo = getProjectTypeInfo(displayType);
  const isDevelopment = typeInfo.value === 'development';
  const editIsDevelopment = (editForm.project_type || project.project_type || 'development') === 'development';

  const tabs = [
    { key: 'tasks', label: t('project.tabTasks'), icon: '✅' },
    { key: 'storage', label: t('project.tabStorage'), icon: '📁' },
    { key: 'overview', label: t('project.tabOverview'), icon: '📋' },
    { key: 'activity', label: t('project.tabActivity'), icon: '📜' },
    { key: 'links', label: t('project.tabLinks'), icon: '🔗' },
    ...(isDevelopment ? [{ key: 'github', label: t('project.tabGithub'), icon: '🔗' }] : []),
  ];

  const ACTION_LABELS = {
    handoff_created: '📝 引き継ぎノートを作成',
    memo_created: '📝 メモを記録',
    task_completed: '✅ タスクを完了',
    task_reopened: '↩️ タスクを未完了に戻した',
    project_updated: '✏️ プロジェクトを更新',
    status_changed: '🔄 ステータスを変更',
    push: '📤 プッシュ',
    pull: '📥 プル',
    clone: '📥 クローン',
  };

  return (
    <AppLayout>
      <div className="page-container">
        <Link href="/" className="back-link">{t('project.backToDashboard')}</Link>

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
              <span className={`project-type-badge type-${typeInfo.value}`}>
                {typeInfo.icon} {t(`type.${typeInfo.value}`) || typeInfo.label}
              </span>
              <span className="detail-meta-item" style={{display:'flex', gap:'8px', alignItems:'center'}}>
                <span>👑 {t('project.leader')}: {(project.assigned_to || '').split(', ').filter(Boolean)[0] || project.created_by || t('chat.unassigned')}</span>
                {(project.assigned_to || '').split(', ').filter(Boolean).length > 1 && (
                  <span style={{ color: 'var(--text-3)' }}>|  👥 {t('project.members')}: {(project.assigned_to || '').split(', ').filter(Boolean).slice(1).join(', ')}</span>
                )}
              </span>
              {isDevelopment && project.github_repo && (
                <span className="detail-meta-item">🔗 {project.github_repo}</span>
              )}
              {project.system_link && (
                <span className="detail-meta-item">
                  🔌 <a href={project.system_link} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', textDecoration: 'underline' }}>
                    {t('project.systemLink')}
                  </a>
                </span>
              )}
              <span className="detail-meta-item">{t('project.updated')}: {formatDateTime(project.updated_at, locale)}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--sp-2)', flexShrink: 0 }}>
            {editing ? (
              <>
                <button className="btn btn-secondary" onClick={() => { setEditing(false); setEditForm({ ...project }); }}>
                  {t('project.cancel')}
                </button>
                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                  {saving ? t('project.saving') : t('project.save')}
                </button>
              </>
            ) : (
              <>
                <button className="btn btn-secondary" onClick={() => setEditing(true)}>{t('project.edit')}</button>
                <button className="btn btn-danger" onClick={() => setShowDeleteConfirm(true)}>{t('project.delete')}</button>
              </>
            )}
          </div>
        </div>

        {/* Progress */}
        <div className="card" style={{ marginBottom: 'var(--sp-5)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--sp-3)', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)', margin: 0, whiteSpace: 'nowrap' }}>
              {t('project.progress')}
              <select 
                className={`status-badge ${statusInfo.className}`}
                value={project.status}
                onChange={handleStatusChange}
                style={{ appearance: 'none', WebkitAppearance: 'none', border: 'none', outline: 'none', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', fontSize: '13px', paddingTop: '2px', paddingBottom: '2px' }}
                title={t('project.editTitle')}
              >
                {PROJECT_STATUSES.map(s => (
                  <option key={s.value} value={s.value} style={{color: 'initial'}}>{t(`dashboard.status.${s.value}`) || s.label}</option>
                ))}
              </select>
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
              <span className="progress-text">{taskProgress}%</span>
              {projectTasks.length > 0 && (
                <span style={{ fontSize: '12px', color: 'var(--text-3)' }}>
                  {projectTasks.filter(t => t.status === 'done').length}/{projectTasks.length} {t('project.tasksCompleted')}
                </span>
              )}
            </div>
          </div>
          <div className="progress-bar-container">
            <div className="progress-bar-fill" style={{ width: `${taskProgress}%` }} />
          </div>
          {editing && (
            <>
              <div style={{ marginTop: 'var(--sp-4)' }}>
                <label className="form-label">プロジェクト種別</label>
                <div className="project-type-picker" style={{ marginTop: 'var(--sp-2)' }}>
                  {PROJECT_TYPES.map(type => (
                    <button
                      key={type.value}
                      type="button"
                      className={`project-type-option${(editForm.project_type || project.project_type || 'development') === type.value ? ' is-selected' : ''}`}
                      onClick={() => handleEditProjectTypeChange(type.value)}
                    >
                      <span className="project-type-option-icon">{type.icon}</span>
                      <span className="project-type-option-label">{type.label}プロジェクト</span>
                      <span className="project-type-option-desc">{type.description}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginTop: 'var(--sp-4)' }}>
                <label className="form-label">プロジェクトリーダー</label>
                <select
                  value={(editForm.assigned_to || '').split(', ').filter(Boolean)[0] || ''}
                  onChange={(e) => handleEditLeaderChange(e.target.value)}
                >
                  <option value="">-- リーダーを選択 --</option>
                  {membersList.map(m => (
                    <option key={m.id} value={m.name}>{avatarSelectLabel(m.avatar, m.name)}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginTop: 'var(--sp-4)' }}>
                <label className="form-label">チームメンバー（任意）</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-2)', marginBottom: 'var(--sp-3)' }}>
                  {(editForm.assigned_to || '').split(', ').filter(Boolean).slice(1).map(name => {
                    const m = membersList.find(member => member.name === name);
                    return (
                      <span key={name} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: 'var(--bg-raised)', color: 'var(--text-1)', padding: '4px 8px', borderRadius: 'var(--r-sm)', fontSize: '13px', border: '1px solid var(--border)' }}>
                        <MemberAvatar avatar={m?.avatar || '👤'} alt="" size="xs" />
                        {name}
                        <button type="button" onClick={() => toggleEditMember(name)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '16px', height: '16px', borderRadius: '50%', padding: 0 }}>
                          ✕
                        </button>
                      </span>
                    );
                  })}
                </div>
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) toggleEditMember(e.target.value);
                  }}
                >
                  <option value="">-- 追加するメンバーを選択 --</option>
                  {membersList
                    .filter(m => !(editForm.assigned_to || '').split(', ').includes(m.name))
                    .map(m => (
                      <option key={m.id} value={m.name}>{avatarSelectLabel(m.avatar, m.name)}</option>
                    ))
                  }
                </select>
              </div>
              <div style={{ marginTop: 'var(--sp-4)' }}>
                <label className="form-label">{t('project.systemLink')}</label>
                <input
                  type="url"
                  value={editForm.system_link || ''}
                  onChange={(e) => handleEditChange('system_link', e.target.value)}
                  placeholder="https://example.com"
                />
                <p className="form-help">{t('project.systemLinkHint')}</p>
              </div>
              {editIsDevelopment && (
                <div style={{ marginTop: 'var(--sp-4)' }}>
                  <label className="form-label">GitHubリポジトリ</label>
                  <input
                    type="text"
                    value={editForm.github_repo || ''}
                    onChange={(e) => handleEditChange('github_repo', e.target.value)}
                  />
                  <p className="form-help">GitHubのリポジトリをowner/repo形式で入力</p>
                </div>
              )}
              <p className="form-help" style={{ marginTop: 'var(--sp-4)' }}>
                「データ管理」タブでフォルダ・メモ・ファイル・リンクを保存できます。
              </p>
            </>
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

              {/* 💬 コメントセクション */}
              <div style={{ marginTop: 'var(--sp-6)', paddingTop: 'var(--sp-5)', borderTop: '1px solid var(--border)' }}>
                <h4 className="detail-section-title" style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: 'var(--sp-4)' }}>
                  💬 {t('project.feedbackTitle')}
                </h4>

                {/* コメント投稿フォーム */}
                <form onSubmit={handleSendFeedbackComment} style={{ display: 'flex', gap: 'var(--sp-3)', marginBottom: 'var(--sp-5)', alignItems: 'flex-start' }}>
                  <div style={{ flexShrink: 0, marginTop: '4px' }}>
                    <MemberAvatar avatar={user?.avatar || '👤'} alt="" size="sm" />
                  </div>
                  <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                    <textarea
                      rows={2}
                      className="form-input"
                      value={newCommentText}
                      onChange={e => setNewCommentText(e.target.value)}
                      placeholder={t('project.commentPlaceholder')}
                      required
                      style={{ background: 'rgba(0, 0, 0, 0.2)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', padding: 'var(--sp-3)', color: 'var(--text-1)', fontSize: '13px' }}
                    />
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={sendingComment || !newCommentText.trim()}
                      style={{ alignSelf: 'flex-end', padding: '6px 16px', fontSize: '12px' }}
                    >
                      {sendingComment ? '...' : t('project.sendComment')}
                    </button>
                  </div>
                </form>

                {/* コメント一覧 */}
                {commentsLoading ? (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--sp-4)' }}>
                    <div className="loading-spinner" />
                  </div>
                ) : projectComments.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 'var(--sp-4) 0', color: 'var(--text-3)', fontSize: '13px' }}>
                    まだコメントはありません
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
                    {projectComments.map(c => {
                      const readers = JSON.parse(c.read_by || '[]');
                      const isUnread = c.author_name !== user?.name && !readers.includes(user?.name);
                      return (
                        <div key={c.id} style={{ display: 'flex', gap: 'var(--sp-3)', background: 'rgba(255, 255, 255, 0.02)', padding: 'var(--sp-3)', borderRadius: 'var(--r-md)', border: '1px solid var(--border)' }}>
                          <div style={{ flexShrink: 0 }}>
                            <MemberAvatar avatar={c.author_avatar} alt="" size="sm" />
                          </div>
                          <div style={{ flexGrow: 1 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontWeight: '600', color: 'var(--text-1)', fontSize: '13px' }}>{c.author_name}</span>
                                {isUnread && (
                                  <span className="badge-neon-new" style={{ fontSize: '9px', padding: '1px 4px' }}>
                                    {t('project.newBadge')}
                                  </span>
                                )}
                              </div>
                              <span style={{ color: 'var(--text-3)', fontSize: '11px' }}>{formatDateTime(c.created_at)}</span>
                            </div>
                            <p style={{ margin: 0, color: 'var(--text-2)', fontSize: '13px', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                              {c.message}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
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
                          <span className="activity-actor">
                            <MemberAvatar avatar={log.actor_avatar} alt="" size="xs" />
                            {log.actor_name}
                          </span>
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

          {/* ── システムリンクタブ ── */}
          {activeTab === 'links' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-4)', flexWrap: 'wrap', gap: 'var(--sp-2)' }}>
                <h3 className="detail-section-title" style={{ margin: 0 }}>🔗 {t('project.tabLinks')}</h3>
              </div>

              {/* Add / Edit form */}
              <form onSubmit={handleAddProjectLink} className="addon-form card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)', marginBottom: 'var(--sp-5)', background: 'var(--bg-raised)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-3)' }}>
                  <div>
                    <label className="form-label" style={{ fontSize: '12px' }}>{t('project.linkName')}</label>
                    <input
                      type="text"
                      className="form-input"
                      value={newLinkName}
                      onChange={e => setNewLinkName(e.target.value)}
                      placeholder="Slack, Notion, Staging..."
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: '12px' }}>{t('project.linkUrl')}</label>
                    <input
                      type="url"
                      className="form-input"
                      value={newLinkUrl}
                      onChange={e => setNewLinkUrl(e.target.value)}
                      placeholder="https://example.com"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={addingLink}
                  style={{ alignSelf: 'flex-end', padding: 'var(--sp-2) var(--sp-4)' }}
                >
                  {addingLink ? '...' : (isEditingLink ? 'Update Link' : t('project.addLink'))}
                </button>
              </form>

              {/* List (Only 1 item displayed as a premium card) */}
              {linksLoading ? (
                <div className="loading-container"><div className="loading-spinner" /></div>
              ) : projectLinks.length === 0 ? (
                <div className="empty-state" style={{ padding: 'var(--sp-6) 0' }}>
                  <div className="empty-state-icon">🔗</div>
                  <p className="empty-state-desc">{t('project.noLinks')}</p>
                </div>
              ) : (
                <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--sp-4)', background: 'var(--bg-raised)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                    <span style={{ fontSize: '24px' }}>🔗</span>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 'bold', color: 'var(--text-1)' }}>{projectLinks[0].name}</h4>
                      <a href={projectLinks[0].link_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '13px', color: 'var(--brand)', textDecoration: 'underline' }}>
                        {projectLinks[0].link_url}
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ color: 'var(--error)', borderColor: 'var(--error)', background: 'transparent' }}
                    onClick={() => handleDeleteProjectLink(projectLinks[0].id, projectLinks[0].name)}
                  >
                    {t('project.delete')}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── データ管理タブ ── */}
          {activeTab === 'storage' && (
            <div>
              <ProjectStoragePanel key={id} projectId={id} user={user} onToast={showToast} />
            </div>
          )}

          {/* ── Git / GitHubタブ ── */}
          {activeTab === 'github' && (
            <div>
              <h3 className="detail-section-title">🔗 Git / GitHub 連携</h3>
              {project.github_repo ? (
                <div className="github-repo-info">
                  <div className="github-repo-name">
                    <span>📦</span>
                    <a href={`https://github.com/${project.github_repo}`} target="_blank" rel="noopener noreferrer">
                      {project.github_repo}
                    </a>
                  </div>
                  <div style={{ marginTop: 'var(--sp-4)', display: 'flex', gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
                    <a
                      href={`https://github.com/${project.github_repo}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                    >
                      ↗ GitHubで開く
                    </a>
                    <button
                      className="btn btn-secondary"
                      onClick={handleClone}
                      disabled={cloning}
                    >
                      {cloning ? '📥 クローン中...' : '📥 デスクトップにクローン'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="empty-state" style={{ padding: 'var(--sp-5) 0', background: 'var(--bg-card)' }}>
                  <p style={{ fontSize: '13px', color: 'var(--text-3)' }}>
                    GitHubリポジトリが設定されていません。<br/>
                    「編集」ボタンからリポジトリ名 (例: owner/repo) を登録すると、リンクが表示されます。
                  </p>
                </div>
              )}

                <div style={{ marginTop: 'var(--sp-6)', padding: 'var(--sp-4)', background: 'var(--bg-raised)', borderRadius: 'var(--r-sm)' }}>
                  <h4 style={{ fontSize: '15px', color: 'var(--text-1)', marginBottom: 'var(--sp-4)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>🔰</span> 非エンジニア向け Git操作ガイド
                  </h4>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
                    <div style={{ background: 'var(--bg-card)', padding: 'var(--sp-3)', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }}>
                      <h5 style={{ fontSize: '13px', color: 'var(--cta)', marginBottom: 'var(--sp-2)' }}>1. 最初にプロジェクトを手元に持ってくる（初回のみ）</h5>
                      <code style={{ fontSize: '13px', background: 'var(--bg-raised)', padding: '6px 10px', borderRadius: '4px', display: 'block', color: 'var(--text-1)', marginBottom: 'var(--sp-2)', border: '1px solid var(--border)' }}>
                        git clone {project.github_repo ? `https://github.com/${project.github_repo}.git` : 'https://github.com/ユーザー名/リポジトリ名.git'}
                      </code>
                      <p style={{ fontSize: '12px', color: 'var(--text-3)', margin: 0, lineHeight: 1.6 }}>
                        これを実行すると、自分のパソコンにプロジェクトのフォルダが作られます。
                      </p>
                    </div>

                    <div style={{ background: 'var(--bg-card)', padding: 'var(--sp-3)', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }}>
                      <h5 style={{ fontSize: '13px', color: 'var(--cta)', marginBottom: 'var(--sp-2)' }}>2. 作業を始める前に最新状態にする（毎回）</h5>
                      <code style={{ fontSize: '13px', background: 'var(--bg-raised)', padding: '6px 10px', borderRadius: '4px', display: 'block', color: 'var(--text-1)', marginBottom: 'var(--sp-2)', border: '1px solid var(--border)' }}>
                        git pull
                      </code>
                      <p style={{ fontSize: '12px', color: 'var(--text-3)', margin: 0, lineHeight: 1.6 }}>
                        他の人が更新した内容を取り込みます。作業前には必ず行いましょう！
                      </p>
                    </div>

                    <div style={{ background: 'var(--bg-card)', padding: 'var(--sp-3)', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }}>
                      <h5 style={{ fontSize: '13px', color: 'var(--cta)', marginBottom: 'var(--sp-2)' }}>3. 自分の変更を保存・共有する</h5>
                      <code style={{ fontSize: '13px', background: 'var(--bg-raised)', padding: '6px 10px', borderRadius: '4px', display: 'block', color: 'var(--text-1)', marginBottom: '4px', border: '1px solid var(--border)' }}>
                        git add .
                      </code>
                      <code style={{ fontSize: '13px', background: 'var(--bg-raised)', padding: '6px 10px', borderRadius: '4px', display: 'block', color: 'var(--text-1)', marginBottom: '4px', border: '1px solid var(--border)' }}>
                        git commit -m "どんな変更をしたかのメモ"
                      </code>
                      <code style={{ fontSize: '13px', background: 'var(--bg-raised)', padding: '6px 10px', borderRadius: '4px', display: 'block', color: 'var(--text-1)', marginBottom: 'var(--sp-2)', border: '1px solid var(--border)' }}>
                        git push
                      </code>
                      <p style={{ fontSize: '12px', color: 'var(--text-3)', margin: 0, lineHeight: 1.6 }}>
                        変更を確定（=commit）し、みんなが見れる場所へ送信（=push）します。<br/>
                        <span style={{display: 'inline-block', marginTop: '6px'}}>
                          💡 <strong>分からない時は...</strong><br/>
                          AIエディタを使っているなら「このプロジェクトをクローンして」「変更をプッシュして」とチャットでお願いするだけでOKです！
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
            </div>
          )}

          {activeTab === 'tasks' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-5)', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
                <div>
                  <h3 className="detail-section-title" style={{ marginBottom: 0 }}>✅ {t('project.tasksTitle')}</h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-3)', marginTop: 'var(--sp-1)' }}>
                    {showOnlyMyTasks ? (
                      <>
                        {t('project.onlyMe')}{visibleProjectTasks.filter(t => t.status === 'done').length}/{visibleProjectTasks.length} {t('project.completed')}
                        {projectTasks.length > visibleProjectTasks.length && (
                          <span>{t('project.projectTotal')}{projectTasks.filter(t => t.status === 'done').length}/{projectTasks.length}）</span>
                        )}
                      </>
                    ) : (
                      <>{projectTasks.filter(t => t.status === 'done').length}/{projectTasks.length} {t('project.completed')}</>
                    )}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 'var(--sp-2)', alignItems: 'center', flexWrap: 'wrap' }}>
                  {user?.name && (
                    <select
                      value={taskAssigneeFilter}
                      onChange={(e) => setTaskAssigneeFilter(e.target.value)}
                      style={{ fontSize: '12px', maxWidth: '140px' }}
                    >
                      <option value="all">{t('project.filterAll')}</option>
                      <option value="mine">{t('project.myTasks')}</option>
                    </select>
                  )}
                  <button className="btn btn-primary btn-sm" onClick={() => {
                    setEditingTaskItem(null);
                    setTaskForm({
                      ...emptyTaskForm,
                      project_id: id,
                      created_by: user?.name || '',
                      assigned_to: user?.name || '',
                      sort_order: projectTasks.length,
                    });
                    setShowTaskModal(true);
                  }}>{t('project.addTask')}</button>
                </div>
              </div>

              {/* Progress bar */}
              {projectTasks.length > 0 && (
                <div style={{ marginBottom: 'var(--sp-5)' }}>
                  <div className="progress-bar-container">
                    <div className="progress-bar-fill" style={{
                      width: `${Math.round((projectTasks.filter(t => t.status === 'done').length / projectTasks.length) * 100)}%`
                    }} />
                  </div>
                </div>
              )}

              {tasksLoading ? (
                <div className="loading-container"><div className="loading-spinner" /></div>
              ) : projectTasks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 'var(--sp-8)', color: 'var(--text-3)' }}>
                  <div style={{ fontSize: '32px', opacity: 0.3, marginBottom: 'var(--sp-3)' }}>📝</div>
                  <p>まだタスクがありません</p>
                  <p style={{ fontSize: '12px', marginTop: 'var(--sp-2)' }}>「＋ タスクを追加」から始めましょう</p>
                </div>
              ) : visibleProjectTasks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 'var(--sp-8)', color: 'var(--text-3)' }}>
                  <p>担当のタスクはありません</p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: 'var(--sp-3)' }}
                    onClick={() => setTaskAssigneeFilter('all')}
                  >
                    すべてのタスクを表示
                  </button>
                </div>
              ) : (
                <div className="task-ordered-list">
                  {sortTasksForDisplay(visibleProjectTasks).map((task, index) => {
                      const isDone = task.status === 'done';
                      return (
                        <div
                          key={task.id}
                          className={`task-ordered-item ${isDone ? 'task-done' : ''}`}
                          draggable={!showOnlyMyTasks && !isDone}
                          onDragStart={(e) => {
                            if (showOnlyMyTasks || isDone) return;
                            dragItemRef.current = { task, index };
                            e.currentTarget.classList.add('dragging');
                          }}
                          onDragEnd={(e) => { e.currentTarget.classList.remove('dragging'); dragItemRef.current = null; }}
                          onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('task-drop-target'); }}
                          onDragLeave={(e) => { e.currentTarget.classList.remove('task-drop-target'); }}
                          onDrop={async (e) => {
                            e.preventDefault();
                            e.currentTarget.classList.remove('task-drop-target');
                            if (!dragItemRef.current || isDone) return;
                            const moved = dragItemRef.current.task;
                            if (moved.status === 'done') return;
                            const incomplete = sortTasksForDisplay(projectTasks).filter(t => t.status !== 'done');
                            const fromIdx = incomplete.findIndex(t => t.id === moved.id);
                            let toIdx = incomplete.findIndex(t => t.id === task.id);
                            if (toIdx < 0) toIdx = incomplete.length - 1;
                            if (fromIdx < 0 || fromIdx === toIdx) return;
                            const reordered = [...incomplete];
                            reordered.splice(fromIdx, 1);
                            reordered.splice(toIdx, 0, moved);
                            const doneTasks = sortTasksForDisplay(projectTasks).filter(t => t.status === 'done');
                            const merged = [...reordered, ...doneTasks];
                            const updated = merged.map((t, i) => ({ ...t, sort_order: i }));
                            setProjectTasks(updated);
                            await reorderTask(moved.id, moved.status, toIdx);
                            dragItemRef.current = null;
                          }}
                        >
                          {/* Step number */}
                          <div className="task-step-num" style={{ color: isDone ? 'var(--st-done)' : 'var(--text-3)' }}>
                            {index + 1}
                          </div>

                          {/* Checkbox */}
                          <button
                            className={`task-checkbox ${isDone ? 'checked' : ''}`}
                            onClick={async (e) => {
                              e.stopPropagation();
                              const newStatus = isDone ? 'todo' : 'done';
                              setProjectTasks(prev => sortTasksForDisplay(bumpTaskToBottomInList(prev, task.id, newStatus)));
                              await updateTask(task.id, { status: newStatus }, user, { projectId: id });
                              await refreshActivityLogsAfterTaskChange();
                            }}
                          >
                            {isDone && '✓'}
                          </button>

                          {/* Content */}
                          <div className="task-ordered-content" onClick={() => {
                            setEditingTaskItem(task);
                            setTaskForm({ ...task });
                            setShowTaskModal(true);
                          }}>
                            <div className="task-ordered-title" style={{ textDecoration: isDone ? 'line-through' : 'none', opacity: isDone ? 0.5 : 1 }}>
                              {task.title}
                            </div>
                            <div className="task-ordered-assignees">
                              <TaskAssigneeBadges task={task} membersList={membersList} compact />
                            </div>
                          </div>

                          {!showOnlyMyTasks && !isDone && (
                            <div className="task-drag-handle" title="ドラッグで並べ替え">⠿</div>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Task Modal */}
        {showTaskModal && (
          <div className="task-modal-overlay" onClick={() => setShowTaskModal(false)}>
            <div className="task-modal" onClick={(e) => e.stopPropagation()}>
              <div className="task-modal-header">
                <h2>{editingTaskItem ? 'タスク編集' : '新規タスク'}</h2>
                <button className="btn btn-ghost" onClick={() => setShowTaskModal(false)} style={{ fontSize: '18px' }}>✕</button>
              </div>
              <form onSubmit={async (e) => {
                e.preventDefault();
                if (!taskForm.title.trim()) return;
                setSavingTask(true);
                if (editingTaskItem) {
                  const prevStatus = editingTaskItem.status;
                  await updateTask(editingTaskItem.id, { ...taskForm, project_id: id }, user, { projectId: id });
                  if (taskForm.status !== prevStatus) {
                    await refreshActivityLogsAfterTaskChange();
                  }
                } else {
                  await createTask({ ...taskForm, project_id: id });
                }
                setSavingTask(false);
                setShowTaskModal(false);
                loadProjectTasks();
                setToast({ message: editingTaskItem ? 'タスクを更新しました' : 'タスクを作成しました', type: 'success' });
                setTimeout(() => setToast(null), 3000);
              }}>
                <div className="task-modal-body">
                  <div className="form-group">
                    <label className="form-label">タスクの内容 *</label>
                    <input type="text" value={taskForm.title} onChange={(e) => setTaskForm(p => ({ ...p, title: e.target.value }))} required />
                  </div>
                  <TaskAssigneePicker
                    membersList={membersList}
                    value={taskForm.assigned_to}
                    onChange={(assigned_to) => setTaskForm(p => ({ ...p, assigned_to }))}
                  />
                </div>
                <div className="task-modal-footer">
                  {editingTaskItem && (
                    <button type="button" className="btn btn-danger" style={{ marginRight: 'auto' }} onClick={async () => {
                      if (!confirm('このタスクを削除しますか？')) return;
                      await deleteTask(editingTaskItem.id);
                      setShowTaskModal(false);
                      loadProjectTasks();
                      setToast({ message: 'タスクを削除しました', type: 'success' });
                      setTimeout(() => setToast(null), 3000);
                    }}>削除</button>
                  )}
                  <button type="button" className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>キャンセル</button>
                  <button type="submit" className="btn btn-primary" disabled={savingTask || !taskForm.title.trim()}>
                    {savingTask ? '保存中...' : (editingTaskItem ? '更新' : '作成')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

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
