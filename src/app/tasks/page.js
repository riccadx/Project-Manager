'use client';

import { useState, useEffect, useRef } from 'react';
import AppLayout from '@/components/AppLayout';
import { getTasks, createTask, updateTask, deleteTask, reorderTask, getMembers, getProjects } from '@/lib/data';
import { TASK_STATUSES, TASK_PRIORITIES, TASK_CATEGORIES, getTaskStatusInfo, getTaskPriorityInfo, getTaskCategoryInfo, isTaskAssignedTo } from '@/lib/constants';
import { sortTasksForDisplay, nextSortOrderAtBottom } from '@/lib/taskOrder';
import TaskAssigneePicker from '@/components/TaskAssigneePicker';
import TaskAssigneeBadges from '@/components/TaskAssigneeBadges';
import { useUser } from '@/lib/userContext';

export default function TasksPage() {
  const { user } = useUser();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('kanban'); // kanban | list
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [membersList, setMembersList] = useState([]);
  const [projectsList, setProjectsList] = useState([]);
  const [toast, setToast] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterAssignee, setFilterAssignee] = useState('all');
  const [saving, setSaving] = useState(false);
  const dragItem = useRef(null);

  const emptyForm = {
    title: '', description: '', status: 'todo', priority: 'medium',
    category: 'general', assigned_to: '', project_id: '', due_date: '', tags: [],
  };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => { loadAll(); }, [user?.name]);

  async function loadAll() {
    setLoading(true);
    const [tasksRes, membersRes, projectsRes] = await Promise.all([
      getTasks(), getMembers(), getProjects(),
    ]);
    setTasks(tasksRes.data || []);
    setMembersList(membersRes.data || []);
    setProjectsList(projectsRes.data || []);
    setLoading(false);
  }

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  const showOnlyMine = filterAssignee === 'mine' && !!user?.name;

  const filtered = tasks.filter(t => {
    const matchAssignee = !showOnlyMine || isTaskAssignedTo(t, user.name);
    const matchSearch = !searchQuery ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchCategory = filterCategory === 'all' || t.category === filterCategory;
    const matchPriority = filterPriority === 'all' || t.priority === filterPriority;
    return matchAssignee && matchSearch && matchCategory && matchPriority;
  });

  const stats = TASK_STATUSES.map(s => ({
    ...s, count: filtered.filter(t => t.status === s.value).length,
  }));

  // -- Modal --
  function openCreate() {
    setEditingTask(null);
    setForm({ ...emptyForm, created_by: user?.name || '', assigned_to: user?.name || '' });
    setShowModal(true);
  }
  function openEdit(task) {
    setEditingTask(task);
    setForm({ ...task });
    setShowModal(true);
  }
  function closeModal() { setShowModal(false); setEditingTask(null); }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    if (editingTask) {
      const { data, error } = await updateTask(editingTask.id, form, user);
      if (!error) { showToast('タスクを更新しました'); }
    } else {
      const { data, error } = await createTask(form);
      if (!error) { showToast('タスクを作成しました'); }
    }
    setSaving(false);
    closeModal();
    loadAll();
  }

  async function handleDelete(id) {
    if (!confirm('このタスクを削除しますか？')) return;
    await deleteTask(id);
    showToast('タスクを削除しました');
    closeModal();
    loadAll();
  }

  // -- Drag & Drop --
  function onDragStart(e, task) {
    dragItem.current = task;
    e.dataTransfer.effectAllowed = 'move';
    e.currentTarget.classList.add('dragging');
  }
  function onDragEnd(e) {
    e.currentTarget.classList.remove('dragging');
    dragItem.current = null;
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
  }
  function onDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
  }
  function onDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
  }
  async function onDrop(e, newStatus) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    if (!dragItem.current || dragItem.current.status === newStatus) return;
    const task = dragItem.current;
    const sortOrder = newStatus === 'done'
      ? nextSortOrderAtBottom(tasks, task.project_id || undefined)
      : 0;
    setTasks(prev => sortTasksForDisplay(
      prev.map(t => (t.id === task.id ? { ...t, status: newStatus, sort_order: sortOrder } : t))
    ));
    await reorderTask(task.id, newStatus, sortOrder, user);
    dragItem.current = null;
  }

  // -- Render helpers --
  function renderCard(task) {
    const pri = getTaskPriorityInfo(task.priority);
    const cat = getTaskCategoryInfo(task.category);
    const overdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done';

    return (
      <div
        key={task.id}
        className="kanban-card"
        draggable
        onDragStart={(e) => onDragStart(e, task)}
        onDragEnd={onDragEnd}
        onClick={() => openEdit(task)}
      >
        <div className="kanban-card-header">
          <span className={`priority-badge priority-${task.priority}`}>
            {pri.icon} {pri.label}
          </span>
          <span className="category-tag">{cat.icon} {cat.label}</span>
        </div>
        <div className="kanban-card-title">{task.title}</div>
        <div className="kanban-card-assignees">
          <TaskAssigneeBadges task={task} membersList={membersList} compact />
        </div>
        <div className="kanban-card-footer">
          {task.due_date && (
            <span style={{ color: overdue ? 'var(--error)' : 'inherit' }}>
              📅 {new Date(task.due_date).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' })}
            </span>
          )}
          {task.project_id && <span>📊</span>}
        </div>
      </div>
    );
  }

  return (
    <AppLayout>
      <div className="page-container">
        {/* Header */}
        <div className="page-header">
          <div className="page-header-row">
            <div>
              <h1 className="page-title">タスクボード</h1>
              <p className="page-description">
                {showOnlyMine ? `${user.name} さん担当のタスクを表示中` : '全メンバーのタスクを表示中'}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 'var(--sp-3)', alignItems: 'center' }}>
              <div className="view-toggle">
                <button className={`view-toggle-btn ${view === 'kanban' ? 'active' : ''}`} onClick={() => setView('kanban')}>
                  ☰ ボード
                </button>
                <button className={`view-toggle-btn ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}>
                  ☰ リスト
                </button>
              </div>
              <button className="btn btn-primary" onClick={openCreate}>＋ 新規タスク</button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="task-stats">
          {stats.map(s => (
            <div key={s.value} className="stat-card">
              <div className="stat-label">{s.label}</div>
              <div className="stat-value" style={{ color: s.color }}>{s.count}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="filter-bar">
          <input
            type="text"
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
            <option value="all">全カテゴリ</option>
            {TASK_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.icon} {c.label}</option>)}
          </select>
          <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}>
            <option value="all">全優先度</option>
            {TASK_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.icon} {p.label}</option>)}
          </select>
          {user?.name && (
            <select value={filterAssignee} onChange={(e) => setFilterAssignee(e.target.value)}>
              <option value="all">すべて</option>
              <option value="mine">自分のタスク</option>
            </select>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="loading-container"><div className="loading-spinner" /></div>
        ) : view === 'kanban' ? (
          /* ── Kanban View ── */
          <div className="kanban-board">
            {TASK_STATUSES.map(status => {
              const columnTasks = sortTasksForDisplay(
                filtered.filter(t => t.status === status.value)
              );
              return (
                <div key={status.value} className="kanban-column">
                  <div className="kanban-column-header">
                    <div className="kanban-column-title" style={{ color: status.color }}>
                      <span style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: status.color, display: 'inline-block',
                      }} />
                      {status.label}
                    </div>
                    <span className="kanban-column-count">{columnTasks.length}</span>
                  </div>
                  <div
                    className="kanban-column-body"
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={(e) => onDrop(e, status.value)}
                  >
                    {columnTasks.map(renderCard)}
                    {columnTasks.length === 0 && (
                      <div style={{
                        textAlign: 'center', padding: 'var(--sp-5)', color: 'var(--text-3)',
                        fontSize: '12px', fontStyle: 'italic',
                      }}>
                        タスクなし
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* ── List View ── */
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="task-list-table">
              <thead className="task-list-header">
                <tr>
                  <th>タイトル</th>
                  <th>ステータス</th>
                  <th>優先度</th>
                  <th>カテゴリ</th>
                  <th>担当者</th>
                  <th>期日</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 'var(--sp-6)', color: 'var(--text-3)' }}>
                    {showOnlyMine ? '担当のタスクがありません' : 'タスクがありません'}
                  </td></tr>
                ) : sortTasksForDisplay(filtered).map(task => {
                  const si = getTaskStatusInfo(task.status);
                  const pri = getTaskPriorityInfo(task.priority);
                  const cat = getTaskCategoryInfo(task.category);
                  const overdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done';
                  return (
                    <tr key={task.id} className="task-list-row" onClick={() => openEdit(task)}>
                      <td style={{ fontWeight: 600 }}>{task.title}</td>
                      <td><span className={`status-badge ${si.className}`}>{si.label}</span></td>
                      <td><span className={`priority-badge priority-${task.priority}`}>{pri.icon} {pri.label}</span></td>
                      <td><span className="category-tag">{cat.icon} {cat.label}</span></td>
                      <td>
                        <div className="task-list-assignees">
                          <TaskAssigneeBadges task={task} membersList={membersList} compact />
                        </div>
                      </td>
                      <td style={{ color: overdue ? 'var(--error)' : 'var(--text-2)' }}>
                        {task.due_date ? new Date(task.due_date).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' }) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Task Modal */}
        {showModal && (
          <div className="task-modal-overlay" onClick={closeModal}>
            <div className="task-modal" onClick={(e) => e.stopPropagation()}>
              <div className="task-modal-header">
                <h2>{editingTask ? 'タスク編集' : '新規タスク'}</h2>
                <button className="btn btn-ghost" onClick={closeModal} style={{ fontSize: '18px' }}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="task-modal-body">
                  <div className="form-group">
                    <label className="form-label">タイトル *</label>
                    <input type="text" value={form.title} onChange={(e) => setForm(p => ({ ...p, title: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">説明</label>
                    <textarea value={form.description} onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))} rows={3} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">ステータス</label>
                      <select value={form.status} onChange={(e) => setForm(p => ({ ...p, status: e.target.value }))}>
                        {TASK_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">優先度</label>
                      <select value={form.priority} onChange={(e) => setForm(p => ({ ...p, priority: e.target.value }))}>
                        {TASK_PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.icon} {p.label}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">カテゴリ</label>
                      <select value={form.category} onChange={(e) => setForm(p => ({ ...p, category: e.target.value }))}>
                        {TASK_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.icon} {c.label}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">期日</label>
                      <input type="date" value={form.due_date} onChange={(e) => setForm(p => ({ ...p, due_date: e.target.value }))} />
                    </div>
                  </div>
                  <TaskAssigneePicker
                    membersList={membersList}
                    value={form.assigned_to}
                    onChange={(assigned_to) => setForm(p => ({ ...p, assigned_to }))}
                  />
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">プロジェクト紐付け</label>
                      <select value={form.project_id} onChange={(e) => setForm(p => ({ ...p, project_id: e.target.value }))}>
                        <option value="">-- なし --</option>
                        {projectsList.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
                <div className="task-modal-footer">
                  {editingTask && (
                    <button type="button" className="btn btn-danger" onClick={() => handleDelete(editingTask.id)} style={{ marginRight: 'auto' }}>
                      削除
                    </button>
                  )}
                  <button type="button" className="btn btn-secondary" onClick={closeModal}>キャンセル</button>
                  <button type="submit" className="btn btn-primary" disabled={saving || !form.title.trim()}>
                    {saving ? '保存中...' : (editingTask ? '更新' : '作成')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Toast */}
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
