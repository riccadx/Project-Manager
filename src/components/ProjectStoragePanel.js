'use client';

import { useState, useEffect, useRef } from 'react';
import {
  getProjectStorage,
  createProjectFolder,
  createProjectItem,
  updateProjectStorage,
  deleteProjectStorage,
} from '@/lib/data';
import { formatDateTime } from '@/lib/constants';

const ITEM_ICONS = { note: '📝', file: '📎', link: '🔗' };

export default function ProjectStoragePanel({ projectId, projectName, user }) {
  const [folders, setFolders] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentFolderId, setCurrentFolderId] = useState('');
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [noteForm, setNoteForm] = useState({ name: '', content: '' });
  const [saving, setSaving] = useState(false);
  const [storageError, setStorageError] = useState(null);
  const [isDemo, setIsDemo] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setCurrentFolderId('');
    setFolders([]);
    setItems([]);
    loadStorage();
  }, [projectId]);

  async function loadStorage() {
    setLoading(true);
    setStorageError(null);
    let { data, error, isDemo: demo } = await getProjectStorage(projectId);
    if (error) {
      setStorageError(error);
      setFolders([]);
      setItems([]);
      setIsDemo(demo);
      setLoading(false);
      return;
    }
    if (data?.project_id && data.project_id !== projectId) {
      setStorageError('プロジェクトIDが一致しません。再読み込みしてください。');
      setLoading(false);
      return;
    }
    setFolders(data?.folders || []);
    setItems(data?.items || []);
    setIsDemo(demo);
    setLoading(false);
  }

  const childFolders = folders
    .filter(f => (f.parent_id || '') === currentFolderId)
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0) || a.name.localeCompare(b.name));

  const folderItems = items
    .filter(i => (i.folder_id || '') === currentFolderId)
    .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));

  function getFolderPath() {
    const path = [];
    let id = currentFolderId;
    while (id) {
      const f = folders.find(x => x.id === id);
      if (!f) break;
      path.unshift(f);
      id = f.parent_id || '';
    }
    return path;
  }

  async function handleNewFolder() {
    const name = window.prompt('フォルダ名を入力');
    if (!name?.trim()) return;
    const { error } = await createProjectFolder(projectId, { name: name.trim(), parent_id: currentFolderId });
    if (error) { alert(error); return; }
    loadStorage();
  }

  function openNewNote() {
    setEditingItem(null);
    setNoteForm({ name: '', content: '' });
    setShowNoteModal(true);
  }

  function openEditNote(item) {
    setEditingItem(item);
    setNoteForm({ name: item.name, content: item.content || '' });
    setShowNoteModal(true);
  }

  async function handleSaveNote(e) {
    e.preventDefault();
    if (!noteForm.name.trim()) return;
    setSaving(true);
    if (editingItem) {
      await updateProjectStorage(projectId, {
        kind: 'item',
        id: editingItem.id,
        name: noteForm.name.trim(),
        content: noteForm.content,
      });
    } else {
      const { error } = await createProjectItem(projectId, {
        item_type: 'note',
        name: noteForm.name.trim(),
        content: noteForm.content,
        folder_id: currentFolderId,
        created_by: user?.name || '',
      });
      if (error) {
        setSaving(false);
        alert(error);
        return;
      }
    }
    setSaving(false);
    setShowNoteModal(false);
    loadStorage();
  }

  async function handleNewLink() {
    const name = window.prompt('リンクの表示名');
    if (!name?.trim()) return;
    const link_url = window.prompt('URL（https://...）');
    if (!link_url?.trim()) return;
    const { error } = await createProjectItem(projectId, {
      item_type: 'link',
      name: name.trim(),
      link_url: link_url.trim(),
      folder_id: currentFolderId,
      created_by: user?.name || '',
    });
    if (error) { alert(error); return; }
    loadStorage();
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'アップロード失敗');
      const { error } = await createProjectItem(projectId, {
        item_type: 'file',
        name: json.name || file.name,
        file_url: json.url,
        mime_type: json.type || file.type,
        file_size: json.size || file.size,
        folder_id: currentFolderId,
        created_by: user?.name || '',
      });
      if (error) throw new Error(error);
      loadStorage();
    } catch (err) {
      alert(err.message);
    }
    e.target.value = '';
  }

  async function handleDeleteFolder(folderId, folderName) {
    if (!confirm(`フォルダ「${folderName}」と中身をすべて削除しますか？`)) return;
    await deleteProjectStorage(projectId, 'folder', folderId);
    if (currentFolderId === folderId) setCurrentFolderId('');
    loadStorage();
  }

  async function handleDeleteItem(itemId, itemName) {
    if (!confirm(`「${itemName}」を削除しますか？`)) return;
    await deleteProjectStorage(projectId, 'item', itemId);
    loadStorage();
  }

  function openItem(item) {
    if (item.item_type === 'note') openEditNote(item);
    else if (item.item_type === 'file' && item.file_url) window.open(item.file_url, '_blank');
    else if (item.item_type === 'link' && item.link_url) window.open(item.link_url, '_blank');
  }

  const path = getFolderPath();

  if (loading) {
    return (
      <div className="loading-container" style={{ padding: 'var(--sp-8) 0' }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="project-storage">
      <p className="project-storage-scope" style={{
        fontSize: '12px', color: 'var(--text-3)', marginBottom: 'var(--sp-4)',
        padding: 'var(--sp-2) var(--sp-3)', background: 'var(--bg-raised)',
        borderRadius: 'var(--r-sm)', border: '1px solid var(--border)',
      }}>
        このプロジェクト専用のデータ領域です
        {projectName ? ` — ${projectName}` : ''}
        <span className="mono" style={{ marginLeft: '8px', fontSize: '10px', opacity: 0.7 }}>{projectId}</span>
      </p>
      {storageError && (
        <div className="demo-banner" style={{ marginBottom: 'var(--sp-4)', color: 'var(--error)' }}>
          <span>⚠</span>
          <span>データの読み込みに失敗しました: {storageError}</span>
        </div>
      )}
      {isDemo && !storageError && (
        <div className="demo-banner" style={{ marginBottom: 'var(--sp-4)' }}>
          <span>ℹ</span>
          <span>デモモード — データはサーバー再起動で消える場合があります。Turso 設定で永続化できます。</span>
        </div>
      )}
      <div className="project-storage-toolbar">
        <nav className="project-storage-breadcrumb" aria-label="フォルダパス">
          <button type="button" className="breadcrumb-link" onClick={() => setCurrentFolderId('')}>
            📁 ルート
          </button>
          {path.map(f => (
            <span key={f.id} className="breadcrumb-segment">
              <span className="breadcrumb-sep">/</span>
              <button type="button" className="breadcrumb-link" onClick={() => setCurrentFolderId(f.id)}>
                {f.name}
              </button>
            </span>
          ))}
        </nav>
        <div className="project-storage-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleNewFolder}>＋ フォルダ</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={openNewNote}>＋ メモ</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileInputRef.current?.click()}>＋ ファイル</button>
          <input ref={fileInputRef} type="file" hidden onChange={handleFileUpload} />
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleNewLink}>＋ リンク</button>
        </div>
      </div>

      {childFolders.length > 0 && (
        <section className="project-storage-section">
          <h4 className="project-storage-section-title">フォルダ</h4>
          <div className="project-storage-folder-grid">
            {childFolders.map(folder => (
              <div key={folder.id} className="storage-folder-card">
                <button
                  type="button"
                  className="storage-folder-open"
                  onClick={() => setCurrentFolderId(folder.id)}
                >
                  <span className="storage-folder-icon">📂</span>
                  <span className="storage-folder-name">{folder.name}</span>
                </button>
                <button
                  type="button"
                  className="storage-delete-btn"
                  title="フォルダを削除"
                  onClick={() => handleDeleteFolder(folder.id, folder.name)}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="project-storage-section">
        <h4 className="project-storage-section-title">
          データ {folderItems.length > 0 && `(${folderItems.length})`}
        </h4>
        {folderItems.length === 0 ? (
          <p className="project-storage-empty">
            {currentFolderId === '' && childFolders.length === 0
              ? 'フォルダもデータもまだありません。「＋ フォルダ」や「＋ メモ」から追加できます。'
              : 'このフォルダにはまだデータがありません。メモ・ファイル・リンクを追加できます。'}
          </p>
        ) : (
          <ul className="project-storage-item-list">
            {folderItems.map(item => (
              <li key={item.id} className="storage-item-row">
                <button type="button" className="storage-item-open" onClick={() => openItem(item)}>
                  <span className="storage-item-icon">{ITEM_ICONS[item.item_type] || '📄'}</span>
                  <span className="storage-item-body">
                    <span className="storage-item-name">{item.name}</span>
                    <span className="storage-item-meta">
                      {item.created_by && `${item.created_by} · `}
                      {formatDateTime(item.updated_at)}
                      {item.item_type === 'file' && item.file_size > 0 && ` · ${Math.round(item.file_size / 1024)}KB`}
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className="storage-delete-btn"
                  title="削除"
                  onClick={() => handleDeleteItem(item.id, item.name)}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showNoteModal && (
        <div className="task-modal-overlay" onClick={() => setShowNoteModal(false)}>
          <div className="task-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <div className="task-modal-header">
              <h2>{editingItem ? 'メモを編集' : '新規メモ'}</h2>
              <button type="button" className="btn btn-ghost" onClick={() => setShowNoteModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSaveNote}>
              <div className="task-modal-body">
                <div className="form-group">
                  <label className="form-label">タイトル *</label>
                  <input
                    type="text"
                    value={noteForm.name}
                    onChange={e => setNoteForm(p => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">内容</label>
                  <textarea
                    value={noteForm.content}
                    onChange={e => setNoteForm(p => ({ ...p, content: e.target.value }))}
                    rows={8}
                  />
                </div>
              </div>
              <div className="task-modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowNoteModal(false)}>キャンセル</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !noteForm.name.trim()}>
                  {saving ? '保存中...' : '保存'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
