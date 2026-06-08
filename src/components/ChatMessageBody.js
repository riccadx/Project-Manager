'use client';

import { useMemo } from 'react';
import { splitMessageWithLinks } from '@/lib/chatMessageLinks';

export default function ChatMessageBody({ text }) {
  const segments = useMemo(() => splitMessageWithLinks(text), [text]);

  return (
    <div className="chat-message-body">
      {segments.map((seg, i) => (
        seg.type === 'link' ? (
          <a
            key={`link-${i}`}
            href={seg.href}
            target="_blank"
            rel="noopener noreferrer"
            className="chat-message-link"
          >
            {seg.value}
          </a>
        ) : (
          <span key={`text-${i}`}>{seg.value}</span>
        )
      ))}
    </div>
  );
}
