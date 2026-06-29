'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import { useUser } from '@/lib/userContext';
import { sortMembersForDisplay } from '@/lib/constants';
import MemberAvatar from '@/components/MemberAvatar';

export default function AdminPage() {
  const { user, isAdmin, members, addMember, removeMember, renameMember } = useUser();
  const router = useRouter();

  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('member');
  const [toast, setToast] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editSystemLink, setEditSystemLink] = useState('');
  const [savingRename, setSavingRename] = useState(false);

  const sortedMembers = useMemo(
    () => sortMembersForDisplay(members),
    [members]
  );

  async function handleAddMember(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    // Prevent duplicate names
    if (members.some(m => m.name === newName.trim())) {
      showToast('同じ名前のメンバーが既に存在します', 'error');
      return;
    }
    const savedName = newName.trim();
    const { error } = await addMember(savedName, '', newRole);
    if (error) {
      showToast(error, 'error');
      return;
    }
    setNewName('');
    setNewRole('member');
    showToast(`${savedName} を追加しました`, 'success');
  }

  function handleRemoveMember(member) {
    if (member.id === user.id) {
      showToast('自分自身は削除できません', 'error');
      return;
    }
    setConfirmDelete(member);
  }

  function startRename(member) {
    setEditingId(member.id);
    setEditName(member.name);
    setEditSystemLink(member.system_link || '');
  }

  function cancelRename() {
    setEditingId(null);
    setEditName('');
    setEditSystemLink('');
  }

  async function saveRename(member) {
    const trimmed = editName.trim();
    if (!trimmed) {
      showToast('名前を入力してください', 'error');
      return;
    }
    if (members.some((m) => m.id !== member.id && m.name === trimmed)) {
      showToast('同じ名前のメンバーが既に存在します', 'error');
      return;
    }

    setSavingRename(true);
    const { error } = await renameMember(member.id, trimmed, editSystemLink.trim());
    setSavingRename(false);

    if (error) {
      showToast(error, 'error');
      return;
    }

    showToast('更新しました', 'success');
    cancelRename();
  }

  return (
    <AppLayout>
      <div className="page-container" style={{ maxWidth: '800px' }}>
        <div className="page-header">
          <div className="page-header-row">
            <div>
              <h1 className="page-title">👥 メンバー</h1>
              <p className="page-description">チームメンバーの一覧表示およびプロフィールの管理を行います</p>
            </div>
          </div>
        </div>

        {/* Add Member Form (Admin only) */}
        {isAdmin && (
          <div className="card admin-add-card">
            <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: 'var(--sp-4)' }}>
              ＋ メンバーを追加
            </h2>
            <form onSubmit={handleAddMember}>
              <div className="form-row" style={{ marginBottom: 'var(--sp-4)' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">名前 *</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">ロール</label>
                  <select value={newRole} onChange={(e) => setNewRole(e.target.value)}>
                    <option value="member">メンバー</option>
                    <option value="admin">管理者</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={!newName.trim()}
              >
                ＋ 追加する
              </button>
            </form>
          </div>
        )}

        {/* Member List */}
        <div className="card" style={{ marginTop: 'var(--sp-5)' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: 'var(--sp-4)' }}>
            登録メンバー（{members.length}名）
          </h2>
          <div className="admin-member-list">
            {sortedMembers.map(member => {
              const canEdit = isAdmin || (user && member.id === user.id);
              const canDelete = isAdmin && member.id !== user.id;
              
              return (
                <div key={member.id} className="admin-member-row" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="admin-member-info" style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                    <MemberAvatar avatar={member.avatar} alt={member.name} size="md" className="admin-member-avatar" />
                    <div className="admin-member-details" style={{ flex: 1 }}>
                      {editingId === member.id ? (
                        <form
                          className="admin-member-edit"
                          onSubmit={(e) => {
                            e.preventDefault();
                            saveRename(member);
                          }}
                          style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', maxWidth: '400px' }}
                        >
                          <input
                            type="text"
                            className="form-input"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            placeholder="名前"
                            autoFocus
                            required
                          />
                          <input
                            type="url"
                            className="form-input"
                            value={editSystemLink}
                            onChange={(e) => setEditSystemLink(e.target.value)}
                            placeholder="System Link (https://...)"
                          />
                          <div className="admin-member-edit-actions" style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="submit"
                              className="btn btn-primary btn-sm"
                              disabled={savingRename || !editName.trim()}
                            >
                              {savingRename ? '保存中...' : '保存'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={cancelRename}
                              disabled={savingRename}
                            >
                              キャンセル
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                          <div className="admin-member-name" style={{ fontWeight: 'bold', fontSize: '15px' }}>
                            {member.name}
                            {member.id === user?.id && (
                              <span className="admin-you-badge" style={{ marginLeft: '6px', fontSize: '11px', background: 'var(--brand)', color: 'white', padding: '2px 6px', borderRadius: '4px' }}>あなた</span>
                            )}
                          </div>
                          <div className="admin-member-meta">
                            <span className={`admin-role-badge ${member.role === 'admin' ? 'admin-role-admin' : 'admin-role-member'}`}>
                              {member.role === 'admin' ? '👑 管理者' : '👤 メンバー'}
                            </span>
                          </div>
                          {member.system_link && (
                            <a
                              href={member.system_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-secondary btn-sm"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                background: 'rgba(14, 165, 233, 0.08)',
                                borderColor: 'rgba(14, 165, 233, 0.2)',
                                color: 'var(--brand)',
                                padding: '2px 8px',
                                fontSize: '12px'
                              }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              🔗 Link
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  {editingId !== member.id && (
                    <div className="admin-member-actions" style={{ display: 'flex', gap: '8px' }}>
                      {canEdit && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => startRename(member)}
                        >
                          編集
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleRemoveMember(member)}
                        >
                          削除
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Password Info */}
        <div className="admin-password-info">
          <span>🔑</span>
          <span>全メンバー共通パスワードは環境変数 <code>NEXT_PUBLIC_APP_PASSWORD</code> で管理されています</span>
        </div>
      </div>

      {/* Confirm Delete Dialog */}
      {confirmDelete && (
        <div className="confirm-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <h3>メンバーを削除</h3>
            <p>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <MemberAvatar avatar={confirmDelete.avatar} alt="" size="xs" />
                {confirmDelete.name}
              </strong>{' '}
              を削除しますか？<br />
              この操作は取り消せません。
            </p>
            <div className="confirm-actions">
              <button className="btn btn-secondary" onClick={() => setConfirmDelete(null)}>
                キャンセル
              </button>
              <button className="btn btn-danger" onClick={confirmRemove}>
                削除する
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.type === 'success' ? '✅' : '⚠️'} {toast.message}
        </div>
      )}
    </AppLayout>
  );
}
