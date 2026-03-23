'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AppLayout from '@/components/AppLayout';
import { useUser } from '@/lib/userContext';
import { PRESET_AVATARS } from '@/lib/constants';

export default function AdminPage() {
  const { user, isAdmin, members, addMember, removeMember } = useUser();
  const router = useRouter();

  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState('👨‍💻');
  const [newRole, setNewRole] = useState('member');
  const [toast, setToast] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  // Redirect non-admin users
  if (!isAdmin) {
    return (
      <AppLayout>
        <div className="page-container" style={{ maxWidth: '800px' }}>
          <div className="empty-state">
            <div className="empty-state-icon">🔒</div>
            <h2 className="empty-state-title">アクセス制限</h2>
            <p className="empty-state-desc">このページは管理者のみアクセスできます</p>
            <button className="btn btn-primary" onClick={() => router.push('/')}>
              ダッシュボードに戻る
            </button>
          </div>
        </div>
      </AppLayout>
    );
  }

  async function handleAddMember(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    // Prevent duplicate names
    if (members.some(m => m.name === newName.trim())) {
      showToast('同じ名前のメンバーが既に存在します', 'error');
      return;
    }
    const savedName = newName.trim();
    const { error } = await addMember(savedName, newAvatar, newRole);
    if (error) {
      showToast(error, 'error');
      return;
    }
    setNewName('');
    setNewAvatar('👨‍💻');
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

  async function confirmRemove() {
    if (confirmDelete) {
      await removeMember(confirmDelete.id);
      showToast(`${confirmDelete.name} を削除しました`, 'success');
      setConfirmDelete(null);
    }
  }

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  return (
    <AppLayout>
      <div className="page-container" style={{ maxWidth: '800px' }}>
        <div className="page-header">
          <div className="page-header-row">
            <div>
              <h1 className="page-title">👥 メンバー管理</h1>
              <p className="page-description">チームメンバーの追加・削除を行います</p>
            </div>
          </div>
        </div>

        {/* Add Member Form */}
        <div className="card admin-add-card">
          <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: 'var(--sp-4)' }}>
            ＋ メンバーを追加
          </h2>
          <form onSubmit={handleAddMember}>
            <div style={{ marginBottom: 'var(--sp-4)' }}>
              <label className="form-label">アバター</label>
              <div className="login-avatars" style={{ justifyContent: 'flex-start' }}>
                {PRESET_AVATARS.map(emoji => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setNewAvatar(emoji)}
                    className={`login-avatar-btn ${newAvatar === emoji ? 'selected' : ''}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-row" style={{ marginBottom: 'var(--sp-4)' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">名前 *</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="メンバー名を入力"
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

        {/* Member List */}
        <div className="card" style={{ marginTop: 'var(--sp-5)' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600, marginBottom: 'var(--sp-4)' }}>
            登録メンバー（{members.length}名）
          </h2>
          <div className="admin-member-list">
            {members.map(member => (
              <div key={member.id} className="admin-member-row">
                <div className="admin-member-info">
                  <div className="admin-member-avatar">{member.avatar}</div>
                  <div>
                    <div className="admin-member-name">
                      {member.name}
                      {member.id === user.id && (
                        <span className="admin-you-badge">あなた</span>
                      )}
                    </div>
                    <div className="admin-member-meta">
                      <span className={`admin-role-badge ${member.role === 'admin' ? 'admin-role-admin' : 'admin-role-member'}`}>
                        {member.role === 'admin' ? '👑 管理者' : '👤 メンバー'}
                      </span>
                    </div>
                  </div>
                </div>
                {member.id !== user.id && (
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleRemoveMember(member)}
                  >
                    削除
                  </button>
                )}
              </div>
            ))}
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
              <strong>{confirmDelete.avatar} {confirmDelete.name}</strong> を削除しますか？<br />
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
