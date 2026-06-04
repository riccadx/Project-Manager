'use client';

import { useState, useEffect, useRef } from 'react';
import AvatarPicker from '@/components/AvatarPicker';
import MemberAvatar from '@/components/MemberAvatar';
import { useUser } from '@/lib/userContext';
import { isAvatarImageUrl } from '@/lib/avatarUtils';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ACCEPT_IMAGES = 'image/jpeg,image/png,image/webp,image/gif';

export default function ProfileAvatarModal({ open, onClose }) {
  const { user, updateMyAvatar } = useUser();
  const [avatar, setAvatar] = useState(user?.avatar || '👨‍💻');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (open && user) {
      setAvatar(user.avatar || '👨‍💻');
      setError('');
    }
  }, [open, user]);

  if (!open || !user) return null;

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!file.type.startsWith('image/')) {
      setError('JPEG / PNG / WebP / GIF の画像を選んでください');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('画像は 2MB 以下にしてください');
      return;
    }

    setUploading(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'アップロードに失敗しました');
      setAvatar(json.url);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    if (avatar === user.avatar) {
      onClose();
      return;
    }
    setSaving(true);
    setError('');
    const { error: err } = await updateMyAvatar(avatar);
    setSaving(false);
    if (err) {
      setError(err);
      return;
    }
    onClose();
  }

  return (
    <div className="task-modal-overlay" onClick={onClose}>
      <div className="profile-avatar-modal" onClick={ev => ev.stopPropagation()}>
        <div className="profile-avatar-modal-header">
          <h2>プロフィールアイコン</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="閉じる">✕</button>
        </div>
        <form onSubmit={handleSave}>
          <div className="profile-avatar-preview">
            <MemberAvatar avatar={avatar} alt={user.name} size="xl" />
            <div>
              <div className="profile-avatar-preview-name">{user.name}</div>
              <div className="profile-avatar-preview-hint">プレビュー</div>
            </div>
          </div>

          <section className="profile-avatar-section">
            <p className="profile-avatar-label">画像をアップロード</p>
            <div className="profile-avatar-upload">
              <MemberAvatar avatar={avatar} alt="" size="lg" className="profile-avatar-upload-thumb" />
              <div className="profile-avatar-upload-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? 'アップロード中...' : '画像を選ぶ'}
                </button>
                <p className="profile-avatar-upload-hint">JPEG / PNG / WebP / GIF · 最大 2MB</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPT_IMAGES}
                hidden
                onChange={handleImageUpload}
              />
            </div>
          </section>

          <section className="profile-avatar-section">
            <p className="profile-avatar-label">または絵文字から選ぶ</p>
            <AvatarPicker
              value={isAvatarImageUrl(avatar) ? '' : avatar}
              onChange={setAvatar}
              size="lg"
            />
          </section>

          {error && <p className="profile-avatar-error" role="alert">{error}</p>}
          <div className="profile-avatar-modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>キャンセル</button>
            <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
              {saving ? '保存中...' : '保存する'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
