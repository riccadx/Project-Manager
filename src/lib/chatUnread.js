export function parseReadBy(read_by) {
  try {
    const readers = JSON.parse(read_by || '[]');
    return Array.isArray(readers) ? readers : [];
  } catch {
    return [];
  }
}

export function isCommentUnread(comment, readerName) {
  if (!readerName || !comment) return false;
  if (comment.author_name === readerName) return false;
  return !parseReadBy(comment.read_by).includes(readerName);
}

export function summarizeProjectChat(comments, readerName, labels = {}) {
  const list = comments || [];
  const unread = list.filter((c) => isCommentUnread(c, readerName));
  const latest = list.length ? list[list.length - 1] : null;

  let preview = '';
  if (latest) {
    if (latest.message?.trim()) {
      preview = latest.message.trim();
    } else {
      try {
        const atts = JSON.parse(latest.attachments || '[]');
        if (atts?.length) preview = labels.filePreview || '📎 ファイル';
      } catch {
        // ignore
      }
    }
  }

  let previewLine = '';
  if (preview && latest) {
    if (latest.author_name === readerName) {
      const you = labels.youPrefix || 'あなた: ';
      previewLine = `${you}${preview}`;
    } else {
      previewLine = `${latest.author_name}: ${preview}`;
    }
  } else if (!latest) {
    previewLine = labels.noMessagesYet || '';
  }

  return {
    unreadCount: unread.length,
    preview: previewLine.slice(0, 120),
    latestAt: latest?.created_at || null,
    latestAuthor: latest?.author_name || '',
  };
}
