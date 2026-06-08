import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { saveUploadedFile } from '@/lib/fileStorage';
import { turso } from '@/lib/turso';
import { UPLOAD_MAX_BYTES, UPLOAD_MAX_MB } from '@/lib/uploadFormats';

export const maxDuration = 60;

const MAX_BYTES = UPLOAD_MAX_BYTES;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

async function saveToLocalDisk(buffer, file) {
  const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
  const isImage = IMAGE_TYPES.has(file.type);
  const ext = isImage
    ? (file.type === 'image/png' ? '.png'
      : file.type === 'image/webp' ? '.webp'
      : file.type === 'image/gif' ? '.gif'
      : '.jpg')
    : '';
  const baseName = ext && !sanitizedName.match(/\.(jpe?g|png|webp|gif)$/i)
    ? sanitizedName.replace(/\.[^.]+$/, '') + ext
    : sanitizedName;
  const filename = `${uniqueSuffix}-${baseName}`;
  const uploadsDir = join(process.cwd(), 'public', 'uploads');
  await mkdir(uploadsDir, { recursive: true });
  const path = join(uploadsDir, filename);
  await writeFile(path, buffer);
  return `/uploads/${filename}`;
}

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return Response.json({ error: 'ファイルが選択されていません' }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return Response.json({ error: `ファイルサイズは ${UPLOAD_MAX_MB}MB 以下にしてください` }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 本番（Turso 利用時）は DB に保存（Vercel 等ではローカルディスク不可）
    if (turso) {
      const saved = await saveUploadedFile({
        buffer,
        name: file.name,
        mimeType: file.type,
        size: file.size,
      });
      if (!saved) {
        return Response.json({ error: 'ファイルの保存に失敗しました' }, { status: 500 });
      }
      return Response.json({
        url: saved.url,
        name: file.name,
        type: file.type,
        size: file.size,
      });
    }

    // デモモードのみローカル保存
    const url = await saveToLocalDisk(buffer, file);
    return Response.json({
      url,
      name: file.name,
      type: file.type,
      size: file.size,
    });
  } catch (e) {
    const message = e.message?.includes('EROFS') || e.message?.includes('read-only')
      ? '本番環境ではローカル保存できません。Turso の接続設定を確認してください。'
      : (e.message || 'アップロードに失敗しました');
    return Response.json({ error: message }, { status: 500 });
  }
}
