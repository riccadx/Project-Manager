/** データ管理・チャット添付の1ファイル上限（NEXT_PUBLIC_UPLOAD_MAX_MB で変更可・既定 20） */
export const UPLOAD_MAX_MB = Number(process.env.NEXT_PUBLIC_UPLOAD_MAX_MB) || 20;
export const UPLOAD_MAX_BYTES = UPLOAD_MAX_MB * 1024 * 1024;

/** データ管理で想定しているファイル形式（上限以下。API上はこれ以外も可） */
export const STORAGE_FILE_FORMATS = [
  {
    categoryKey: 'storage.format.images',
    extensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.bmp', '.heic'],
  },
  {
    categoryKey: 'storage.format.documents',
    extensions: ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.md', '.csv', '.rtf', '.odt', '.ods'],
  },
  {
    categoryKey: 'storage.format.archives',
    extensions: ['.zip', '.rar', '.7z', '.tar', '.gz'],
  },
  {
    categoryKey: 'storage.format.code',
    extensions: ['.json', '.xml', '.html', '.css', '.js', '.ts', '.py', '.java', '.sql', '.yaml', '.yml'],
  },
  {
    categoryKey: 'storage.format.media',
    extensions: ['.mp3', '.wav', '.m4a', '.mp4', '.mov', '.avi', '.webm'],
  },
];

export function getStorageFileAcceptAttribute() {
  return STORAGE_FILE_FORMATS.flatMap((c) => c.extensions).join(',');
}
