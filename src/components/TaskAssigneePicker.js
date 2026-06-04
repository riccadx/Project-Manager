'use client';

import { parseAssigneeList, joinAssigneeList } from '@/lib/constants';
import MemberAvatar from '@/components/MemberAvatar';
import { avatarSelectLabel } from '@/lib/avatarUtils';

export default function TaskAssigneePicker({ membersList, value, onChange }) {
  const selected = parseAssigneeList(value);

  function toggleMember(name) {
    const list = parseAssigneeList(value);
    const next = list.includes(name)
      ? list.filter(n => n !== name)
      : [...list, name];
    onChange(joinAssigneeList(next));
  }

  return (
    <div className="task-assignee-picker">
      <label className="form-label">担当者（複数可）</label>
      {selected.length > 0 ? (
        <div className="task-assignee-chips">
          {selected.map(name => {
            const m = membersList.find(member => member.name === name);
            return (
              <span key={name} className="task-assignee-chip">
                <MemberAvatar avatar={m?.avatar || '👤'} alt="" size="xs" />
                {name}
                <button
                  type="button"
                  className="task-assignee-chip-remove"
                  onClick={() => toggleMember(name)}
                  aria-label={`${name} を外す`}
                >
                  ✕
                </button>
              </span>
            );
          })}
        </div>
      ) : (
        <p className="task-assignee-picker-empty">担当者が未設定です</p>
      )}
      <select
        value=""
        onChange={(e) => {
          if (e.target.value) toggleMember(e.target.value);
        }}
      >
        <option value="">＋ 担当者を追加</option>
        {membersList
          .filter(m => !selected.includes(m.name))
          .map(m => (
            <option key={m.id} value={m.name}>{avatarSelectLabel(m.avatar, m.name)}</option>
          ))}
      </select>
    </div>
  );
}
