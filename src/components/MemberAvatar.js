'use client';

import { isAvatarImageUrl, normalizeAvatar, getAvatarInitials } from '@/lib/avatarUtils';

/**
 * メンバーアイコン（アップロード画像 or 名前のイニシャル）
 * @param {'xs'|'sm'|'md'|'lg'|'xl'} size
 */
export default function MemberAvatar({
  avatar,
  alt = '',
  size = 'md',
  className = '',
  title,
}) {
  const value = normalizeAvatar(avatar);
  const cls = `member-avatar member-avatar--${size}${className ? ` ${className}` : ''}`;

  if (isAvatarImageUrl(value)) {
    return (
      <img
        src={value}
        alt={alt || 'プロフィール'}
        className={`${cls} member-avatar--image`}
        title={title}
      />
    );
  }

  const initials = getAvatarInitials(alt);
  return (
    <span
      className={`${cls} member-avatar--initials`}
      title={title || alt}
      aria-label={alt || initials}
    >
      {initials}
    </span>
  );
}
