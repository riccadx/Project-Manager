/** 画像URLとして保存されているか */
export function isAvatarImageUrl(avatar) {
  if (!avatar || typeof avatar !== 'string') return false;
  const v = avatar.trim();
  return v.startsWith('/') || v.startsWith('http://') || v.startsWith('https://');
}

export function normalizeAvatar(avatar) {
  return (avatar || '').trim();
}

export function getAvatarInitials(name) {
  const n = (name || '').trim();
  if (!n) return '?';
  return n.charAt(0).toUpperCase();
}

/** select 用 */
export function avatarSelectLabel(avatar, name) {
  const label = (name || '').trim();
  if (!label) return isAvatarImageUrl(avatar) ? '画像' : '—';
  return label;
}
