export const DEFAULT_AVATAR = '👨‍💻';

/** 絵文字ではなく画像URLとして保存されているか */
export function isAvatarImageUrl(avatar) {
  if (!avatar || typeof avatar !== 'string') return false;
  const v = avatar.trim();
  return v.startsWith('/') || v.startsWith('http://') || v.startsWith('https://');
}

export function normalizeAvatar(avatar) {
  const v = (avatar || '').trim();
  return v || DEFAULT_AVATAR;
}

/** select 用（画像URLはパスを出さない） */
export function avatarSelectLabel(avatar, name) {
  const label = (name || '').trim();
  if (isAvatarImageUrl(avatar)) return label ? `🖼 ${label}` : '🖼';
  return `${normalizeAvatar(avatar)} ${label}`.trim();
}
