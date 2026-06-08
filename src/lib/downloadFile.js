export function getDownloadUrl(fileUrl) {
  if (!fileUrl) return '';
  if (fileUrl.startsWith('/api/files/')) {
    const base = fileUrl.split('?')[0];
    return `${base}?download=1`;
  }
  return fileUrl;
}

export async function downloadProjectFile(item) {
  const url = item?.file_url;
  if (!url) throw new Error('ファイルURLがありません');

  const filename = item.name || 'download';
  const res = await fetch(getDownloadUrl(url));
  if (!res.ok) {
    let message = 'ダウンロードに失敗しました';
    try {
      const json = await res.json();
      if (json.error) message = json.error;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}
