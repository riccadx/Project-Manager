'use client';

import { PRESET_AVATARS } from '@/lib/constants';

export default function AvatarPicker({ value, onChange, size = 'md' }) {
  return (
    <div className={`avatar-picker avatar-picker--${size}`} role="listbox" aria-label="アイコンを選択">
      {PRESET_AVATARS.map(emoji => (
        <button
          key={emoji}
          type="button"
          role="option"
          aria-selected={value === emoji}
          className={`avatar-picker-btn${value === emoji ? ' is-selected' : ''}`}
          onClick={() => onChange(emoji)}
          title={emoji}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
