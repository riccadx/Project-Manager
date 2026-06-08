import { getUploadedFile } from '@/lib/fileStorage';

export const dynamic = 'force-dynamic';

function toBodyBuffer(data) {
  if (!data) return null;
  if (Buffer.isBuffer(data)) return data;
  if (data instanceof Uint8Array) return Buffer.from(data);
  if (data instanceof ArrayBuffer) return Buffer.from(data);
  if (typeof data === 'string') return Buffer.from(data, 'base64');
  return null;
}

function buildContentDisposition(filename, asDownload) {
  const name = filename || 'file';
  const safeAscii = name.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_') || 'file';
  const mode = asDownload ? 'attachment' : 'inline';
  return `${mode}; filename="${safeAscii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    if (!id) {
      return Response.json({ error: 'id is required' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const asDownload = searchParams.get('download') === '1';

    const row = await getUploadedFile(id);
    if (!row) {
      return Response.json({ error: 'ファイルが見つかりません' }, { status: 404 });
    }

    const body = toBodyBuffer(row.data);
    if (!body) {
      return Response.json({ error: 'ファイルデータが不正です' }, { status: 500 });
    }

    return new Response(body, {
      headers: {
        'Content-Type': row.mime_type || 'application/octet-stream',
        'Content-Length': String(body.length),
        'Content-Disposition': buildContentDisposition(row.name, asDownload),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
