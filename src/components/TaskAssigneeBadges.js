'use client';

import { getTaskAssigneeNames } from '@/lib/constants';
import MemberAvatar from '@/components/MemberAvatar';

/** タスクの担当者バッジ（未設定時は作成者、どちらもなければ「未定」） */
export default function TaskAssigneeBadges({ task, membersList, compact = false }) {
  const names = getTaskAssigneeNames(task);

  if (names.length === 0) {
    return <span className={`task-assignee-badge task-assignee-unset${compact ? ' task-assignee-badge--compact' : ''}`}>未定</span>;
  }

  return (
    <>
      {names.map(name => {
        const member = membersList?.find(m => m.name === name);
        return (
          <span
            key={name}
            className={`task-assignee-badge task-assignee-badge--with-avatar${compact ? ' task-assignee-badge--compact' : ''}`}
            title={name}
          >
            {member?.avatar && (
              <MemberAvatar avatar={member.avatar} alt="" size="xs" />
            )}
            {name}
          </span>
        );
      })}
    </>
  );
}
