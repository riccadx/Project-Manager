const URL_RE = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/gi;
const TRAILING_PUNCT = /[.,;:!?)]+$/;

export function normalizeChatLink(url) {
  const trimmed = url.replace(TRAILING_PUNCT, '');
  const href = trimmed.startsWith('www.') ? `https://${trimmed}` : trimmed;
  return { text: trimmed, href };
}

/** メッセージをテキストとリンクに分割 */
export function splitMessageWithLinks(text) {
  if (!text) return [];

  const segments = [];
  let lastIndex = 0;
  const re = new RegExp(URL_RE.source, URL_RE.flags);
  let match;

  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const link = normalizeChatLink(match[0]);
    segments.push({ type: 'link', value: link.text, href: link.href });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return segments.length ? segments : [{ type: 'text', value: text }];
}
