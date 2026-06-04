'use client';

import { isAvatarImageUrl, normalizeAvatar, DEFAULT_AVATAR } from '@/lib/avatarUtils';

/**
 * メンバーアイコン（絵文字 or アップロード画像）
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

  return (
    <span className={`${cls} member-avatar--emoji`} title={title} aria-hidden={!alt}>
      {value || DEFAULT_AVATAR}
    </span>
  );
}
