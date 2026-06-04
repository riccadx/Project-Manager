import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

const MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return Response.json({ error: 'ファイルが選択されていません' }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return Response.json({ error: 'ファイルサイズは 5MB 以下にしてください' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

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

    return Response.json({ 
      url: `/uploads/${filename}`, 
      name: file.name,
      type: file.type,
      size: file.size
    });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
