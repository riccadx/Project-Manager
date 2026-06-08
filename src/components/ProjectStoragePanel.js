'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import {
  getProjectStorage,
  createProjectFolder,
  createProjectItem,
  updateProjectStorage,
  deleteProjectStorage,
} from '@/lib/data';
import { formatDateTime } from '@/lib/constants';
import { useLocale } from '@/lib/localeContext';
import { STORAGE_FILE_FORMATS, getStorageFileAcceptAttribute, UPLOAD_MAX_MB } from '@/lib/uploadFormats';
import { downloadProjectFile } from '@/lib/downloadFile';

function formatUploadLimitText(template, mb) {
  return template.replace('{mb}', String(mb));
}

const ITEM_ICONS = { note: '📝', file: '📎', link: '🔗' };
const ITEM_LABELS = { note: 'メモ', file: 'ファイル', link: 'リンク' };
const ROOT_ID = '';

const ADD_ACTIONS = [
  { key: 'folder', icon: '📂', label: 'フォルダ' },
  { key: 'note', icon: '📝', label: 'メモ' },
  { key: 'file', icon: '📎', label: 'ファイル' },
  { key: 'link', icon: '🔗', label: 'リンク' },
];

function sortFolders(list) {
  return [...list].sort(
    (a, b) => (a.sort_order || 0) - (b.sort_order || 0) || a.name.localeCompare(b.name, 'ja')
  );
}

function sortItems(list) {
  return [...list].sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
}

function StorageTreeFolder({
  folder,
  depth,
  folders,
  items,
  expandedIds,
  selectedFolderId,
  onToggle,
  onSelectFolder,
  onDeleteFolder,
  onOpenItem,
  onDeleteItem,
  onDownloadItem,
  downloadTitle,
  downloadingId,
}) {
  const childFolders = sortFolders(
    folders.filter(f => (f.parent_id || '') === folder.id)
  );
  const childItems = sortItems(
    items.filter(i => (i.folder_id || '') === folder.id)
  );
  const isExpanded = expandedIds.has(folder.id);
  const hasChildren = childFolders.length > 0 || childItems.length > 0;
  const isSelected = selectedFolderId === folder.id;

  return (
    <div className="storage-tree-branch">
      <div
        className={`storage-tree-row storage-tree-row--folder${isSelected ? ' is-selected' : ''}`}
        style={{ paddingLeft: `${8 + depth * 18}px` }}
      >
        <button
          type="button"
          className={`storage-tree-chevron${hasChildren ? '' : ' is-leaf'}`}
          onClick={() => hasChildren && onToggle(folder.id)}
          aria-label={isExpanded ? '折りたたむ' : '展開する'}
          disabled={!hasChildren}
        >
          {hasChildren ? (isExpanded ? '▼' : '▶') : ''}
        </button>
        <button
          type="button"
          className="storage-tree-label"
          onClick={() => {
            onSelectFolder(folder.id);
            if (hasChildren) onToggle(folder.id);
          }}
          title="クリックで追加先に設定 · 展開/折りたたみ"
        >
          <span className="storage-tree-icon" aria-hidden>📂</span>
          <span className="storage-tree-name">{folder.name}</span>
        </button>
        <button
          type="button"
          className="storage-tree-delete"
          title="フォルダを削除"
          onClick={() => onDeleteFolder(folder.id, folder.name)}
        >
          ✕
        </button>
      </div>

      {isExpanded && (
        <div className="storage-tree-children">
          {childFolders.map(child => (
            <StorageTreeFolder
              key={child.id}
              folder={child}
              depth={depth + 1}
              folders={folders}
              items={items}
              expandedIds={expandedIds}
              selectedFolderId={selectedFolderId}
              onToggle={onToggle}
              onSelectFolder={onSelectFolder}
              onDeleteFolder={onDeleteFolder}
              onOpenItem={onOpenItem}
              onDeleteItem={onDeleteItem}
              onDownloadItem={onDownloadItem}
              downloadTitle={downloadTitle}
              downloadingId={downloadingId}
            />
          ))}
          {childItems.map(item => (
            <StorageTreeItem
              key={item.id}
              item={item}
              depth={depth + 1}
              onOpen={onOpenItem}
              onDelete={onDeleteItem}
              onDownload={onDownloadItem}
              downloadTitle={downloadTitle}
              isDownloading={downloadingId === item.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StorageTreeItem({ item, depth, onOpen, onDelete, onDownload, downloadTitle, isDownloading }) {
  const isFile = item.item_type === 'file' && item.file_url;

  return (
    <div
      className="storage-tree-row storage-tree-row--item"
      style={{ paddingLeft: `${8 + depth * 18}px` }}
    >
      <span className="storage-tree-chevron is-leaf" aria-hidden />
      <button type="button" className="storage-tree-label" onClick={() => onOpen(item)}>
        <span className="storage-tree-icon" aria-hidden>{ITEM_ICONS[item.item_type] || '📄'}</span>
        <span className="storage-tree-name">{item.name}</span>
        <span className="storage-tree-meta">
          {ITEM_LABELS[item.item_type] || 'データ'}
          {item.updated_at ? ` · ${formatDateTime(item.updated_at)}` : ''}
        </span>
      </button>
      {isFile && (
        <button
          type="button"
          className="storage-tree-download"
          title={downloadTitle}
          aria-label={downloadTitle}
          disabled={isDownloading}
          onClick={(e) => {
            e.stopPropagation();
            onDownload(item);
          }}
        >
          {isDownloading ? '…' : '⬇'}
        </button>
      )}
      <button
        type="button"
        className="storage-tree-delete"
        title="削除"
        onClick={() => onDelete(item.id, item.name)}
      >
        ✕
      </button>
    </div>
  );
}

export default function ProjectStoragePanel({ projectId, user, onToast }) {
  const { t } = useLocale();
  const [folders, setFolders] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [rootExpanded, setRootExpanded] = useState(true);
  const [selectedFolderId, setSelectedFolderId] = useState(ROOT_ID);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [noteForm, setNoteForm] = useState({ name: '', content: '' });
  const [saving, setSaving] = useState(false);
  const [storageError, setStorageError] = useState(null);
  const [isDemo, setIsDemo] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setSelectedFolderId(ROOT_ID);
    setExpandedIds(new Set());
    setFolders([]);
    setItems([]);
    loadStorage();
  }, [projectId]);

  const rootFolders = useMemo(
    () => sortFolders(folders.filter(f => !(f.parent_id || ''))),
    [folders]
  );
  const rootItems = useMemo(
    () => sortItems(items.filter(i => !(i.folder_id || ''))),
    [items]
  );
  const isEmpty = folders.length === 0 && items.length === 0;

  const selectedLabel = useMemo(() => {
    if (!selectedFolderId) return 'プロジェクトのトップ';
    return folders.find(f => f.id === selectedFolderId)?.name || 'プロジェクトのトップ';
  }, [selectedFolderId, folders]);

  function notify(message, type = 'success') {
    if (onToast) onToast(message, type);
    else if (type === 'error') alert(message);
  }

  function expandFolder(folderId) {
    if (!folderId) return;
    setExpandedIds(prev => new Set([...prev, folderId]));
  }

  async function loadStorage({ silent = false } = {}) {
    if (!silent) setLoading(true);
    setStorageError(null);
    const { data, error, isDemo: demo } = await getProjectStorage(projectId);
    if (error) {
      setStorageError(error);
      if (!silent) {
        setFolders([]);
        setItems([]);
      }
      setIsDemo(demo);
      if (!silent) setLoading(false);
      return;
    }
    if (data?.project_id && data.project_id !== projectId) {
      setStorageError('プロジェクトIDが一致しません。再読み込みしてください。');
      if (!silent) setLoading(false);
      return;
    }
    const nextFolders = data?.folders || [];
    const nextItems = data?.items || [];
    setFolders(nextFolders);
    setItems(nextItems);
    setIsDemo(demo);
    if (!silent) {
      setExpandedIds(new Set(nextFolders.map(f => f.id)));
      setRootExpanded(true);
    }
    if (!silent) setLoading(false);
  }

  function toggleFolder(folderId) {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  }

  async function handleNewFolder() {
    const name = window.prompt('フォルダ名を入力してください');
    if (!name?.trim()) return;
    const { data, error } = await createProjectFolder(projectId, {
      name: name.trim(),
      parent_id: selectedFolderId,
    });
    if (error) { notify(error, 'error'); return; }
    expandFolder(selectedFolderId);
    if (data?.id) expandFolder(data.id);
    notify(`フォルダ「${data.name}」を作成しました`);
    await loadStorage({ silent: true });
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
      const { error } = await updateProjectStorage(projectId, {
        kind: 'item',
        id: editingItem.id,
        name: noteForm.name.trim(),
        content: noteForm.content,
      });
      setSaving(false);
      if (error) { notify(error, 'error'); return; }
      expandFolder(editingItem.folder_id || '');
      notify('メモを更新しました');
    } else {
      const { data, error } = await createProjectItem(projectId, {
        item_type: 'note',
        name: noteForm.name.trim(),
        content: noteForm.content,
        folder_id: selectedFolderId,
        created_by: user?.name || '',
      });
      setSaving(false);
      if (error) { notify(error, 'error'); return; }
      expandFolder(selectedFolderId);
      notify(`メモ「${data.name}」を保存しました`);
    }
    setShowNoteModal(false);
    await loadStorage({ silent: true });
  }

  async function handleNewLink() {
    const name = window.prompt('リンクの名前（例: 仕様書）');
    if (!name?.trim()) return;
    const link_url = window.prompt('URL（https:// で始まるアドレス）');
    if (!link_url?.trim()) return;
    const { data, error } = await createProjectItem(projectId, {
      item_type: 'link',
      name: name.trim(),
      link_url: link_url.trim(),
      folder_id: selectedFolderId,
      created_by: user?.name || '',
    });
    if (error) { notify(error, 'error'); return; }
    expandFolder(selectedFolderId);
    notify(`リンク「${data.name}」を保存しました`);
    await loadStorage({ silent: true });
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
      const { data, error } = await createProjectItem(projectId, {
        item_type: 'file',
        name: json.name || file.name,
        file_url: json.url,
        mime_type: json.type || file.type,
        file_size: json.size || file.size,
        folder_id: selectedFolderId,
        created_by: user?.name || '',
      });
      if (error) throw new Error(error);
      expandFolder(selectedFolderId);
      notify(`ファイル「${data.name}」を保存しました`);
      await loadStorage({ silent: true });
    } catch (err) {
      notify(err.message, 'error');
    }
    e.target.value = '';
  }

  async function handleDeleteFolder(folderId, folderName) {
    if (!confirm(`フォルダ「${folderName}」と中身をすべて削除しますか？`)) return;
    const { error } = await deleteProjectStorage(projectId, 'folder', folderId);
    if (error) { notify(error, 'error'); return; }
    if (selectedFolderId === folderId) setSelectedFolderId(ROOT_ID);
    notify('フォルダを削除しました');
    await loadStorage({ silent: true });
  }

  async function handleDeleteItem(itemId, itemName) {
    if (!confirm(`「${itemName}」を削除しますか？`)) return;
    const { error } = await deleteProjectStorage(projectId, 'item', itemId);
    if (error) { notify(error, 'error'); return; }
    notify('削除しました');
    await loadStorage({ silent: true });
  }

  function openItem(item) {
    if (item.item_type === 'note') openEditNote(item);
    else if (item.item_type === 'file' && item.file_url) window.open(item.file_url, '_blank');
    else if (item.item_type === 'link' && item.link_url) window.open(item.link_url, '_blank');
  }

  async function handleDownloadItem(item) {
    if (!item?.file_url || downloadingId) return;
    setDownloadingId(item.id);
    try {
      await downloadProjectFile(item);
    } catch (err) {
      notify(err.message || t('storage.downloadFailed'), 'error');
    } finally {
      setDownloadingId(null);
    }
  }

  function handleAddAction(key) {
    if (key === 'folder') handleNewFolder();
    else if (key === 'note') openNewNote();
    else if (key === 'file') fileInputRef.current?.click();
    else if (key === 'link') handleNewLink();
  }

  if (loading) {
    return (
      <div className="loading-container" style={{ padding: 'var(--sp-6) 0' }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="storage-panel">
      {storageError && (
        <div className="storage-alert storage-alert--error" role="alert">
          読み込みに失敗しました: {storageError}
        </div>
      )}
      {isDemo && !storageError && (
        <div className="storage-alert">デモモード — データは再起動で消える場合があります</div>
      )}

      <div className="storage-tree-toolbar">
        <div className="storage-tree-actions">
          {ADD_ACTIONS.map(action => (
            <button
              key={action.key}
              type="button"
              className="storage-tree-action-btn"
              onClick={() => handleAddAction(action.key)}
              title={`${action.label}を追加`}
            >
              <span aria-hidden>{action.icon}</span>
              {action.label}
            </button>
          ))}
          <input
            ref={fileInputRef}
            type="file"
            hidden
            accept={getStorageFileAcceptAttribute()}
            onChange={handleFileUpload}
          />
        </div>
        <details className="storage-file-formats">
          <summary className="storage-file-formats-summary">
            📎 {t('storage.fileFormatsTitle')}
            <span className="storage-file-formats-limit">
              {formatUploadLimitText(t('storage.fileFormatsLimit'), UPLOAD_MAX_MB)}
            </span>
          </summary>
          <ul className="storage-file-formats-list">
            {STORAGE_FILE_FORMATS.map((group) => (
              <li key={group.categoryKey} className="storage-file-formats-item">
                <span className="storage-file-formats-category">{t(group.categoryKey)}</span>
                <span className="storage-file-formats-exts">
                  {group.extensions.map((ext) => ext.replace(/^\./, '')).join(', ')}
                </span>
              </li>
            ))}
          </ul>
          <p className="storage-file-formats-note">
            {formatUploadLimitText(t('storage.fileFormatsNote'), UPLOAD_MAX_MB)}
          </p>
        </details>
        <p className="storage-tree-target">
          追加先: <strong>📁 {selectedLabel}</strong>
          {selectedFolderId ? (
            <button type="button" className="storage-tree-target-reset" onClick={() => setSelectedFolderId(ROOT_ID)}>
              トップに戻す
            </button>
          ) : null}
        </p>
      </div>

      <div className="storage-tree-panel" role="tree" aria-label="プロジェクトデータ">
        {isEmpty ? (
          <div className="storage-tree-empty">
            <p>まだデータがありません</p>
            <p className="storage-tree-empty-hint">上のボタンからフォルダ・メモ・ファイル・リンクを追加できます</p>
          </div>
        ) : (
          <>
            <div
              className={`storage-tree-row storage-tree-row--root${selectedFolderId === ROOT_ID ? ' is-selected' : ''}`}
              style={{ paddingLeft: '8px' }}
            >
              <button
                type="button"
                className="storage-tree-chevron"
                onClick={() => setRootExpanded(v => !v)}
                aria-label={rootExpanded ? '折りたたむ' : '展開する'}
              >
                {rootExpanded ? '▼' : '▶'}
              </button>
              <button
                type="button"
                className="storage-tree-label"
                onClick={() => setSelectedFolderId(ROOT_ID)}
              >
                <span className="storage-tree-icon" aria-hidden>📁</span>
                <span className="storage-tree-name">プロジェクトデータ</span>
              </button>
            </div>

            {rootExpanded && (
              <div className="storage-tree-children">
                {rootFolders.map(folder => (
                  <StorageTreeFolder
                    key={folder.id}
                    folder={folder}
                    depth={1}
                    folders={folders}
                    items={items}
                    expandedIds={expandedIds}
                    selectedFolderId={selectedFolderId}
                    onToggle={toggleFolder}
                    onSelectFolder={setSelectedFolderId}
                    onDeleteFolder={handleDeleteFolder}
                    onOpenItem={openItem}
                    onDeleteItem={handleDeleteItem}
                    onDownloadItem={handleDownloadItem}
                    downloadTitle={t('storage.download')}
                    downloadingId={downloadingId}
                  />
                ))}
                {rootItems.map(item => (
                  <StorageTreeItem
                    key={item.id}
                    item={item}
                    depth={1}
                    onOpen={openItem}
                    onDelete={handleDeleteItem}
                    onDownload={handleDownloadItem}
                    downloadTitle={t('storage.download')}
                    isDownloading={downloadingId === item.id}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {showNoteModal && (
        <div className="task-modal-overlay" onClick={() => setShowNoteModal(false)}>
          <div className="task-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <div className="task-modal-header">
              <h2>{editingItem ? 'メモを編集' : 'メモを追加'}</h2>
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
                    placeholder="例: 議事録、仕様メモ"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">内容</label>
                  <textarea
                    value={noteForm.content}
                    onChange={e => setNoteForm(p => ({ ...p, content: e.target.value }))}
                    rows={8}
                    placeholder="メモの本文を入力"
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
