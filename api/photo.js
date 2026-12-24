import { del, get, put } from '@vercel/blob';
import { createHash } from 'node:crypto';

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});
const pathnameFor = (room, id) => `malf/photos/${createHash('sha256').update(`${room}:${id}`).digest('hex')}.jpg`;

async function handler(request) {
  const url = new URL(request.url, 'https://malf.local');
  const room = (url.searchParams.get('room') || '').trim();
  const id = (url.searchParams.get('id') || '').trim();
  if (!room || room.length > 200 || !id || id.length > 200) return json({ error: 'Room o ID foto non valido' }, 400);
  const pathname = pathnameFor(room, id);
  const publicUrl = `/api/photo?room=${encodeURIComponent(room)}&id=${encodeURIComponent(id)}`;
  try {
    if (request.method === 'PUT') {
      const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_TYPES.includes(type)) return json({ error: 'Sono accettate solo immagini JPEG, PNG, WebP o GIF' }, 415);
      const declared = Number(request.headers.get('content-length') || 0);
      if (declared > MAX_PHOTO_BYTES) return json({ error: 'Foto troppo grande (max 8 MB)' }, 413);
      const body = await request.arrayBuffer();
      if (body.byteLength > MAX_PHOTO_BYTES) return json({ error: 'Foto troppo grande (max 8 MB)' }, 413);
      await put(pathname, body, { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: type });
      return json({ url: publicUrl });
    }
    if (request.method === 'GET') {
      const file = await get(pathname, { access: 'private' });
      if (!file) return new Response('Not found', { status: 404 });
      return new Response(file.stream, {
        headers: {
          'Content-Type': file.blob.contentType || 'image/jpeg',
          'Cache-Control': 'private, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }
    if (request.method === 'DELETE') {
      await del(pathname, { access: 'private' });
      return json({ deleted: true });
    }
    return json({ error: 'Metodo non supportato' }, 405);
  } catch (error) {
    console.error('MALF photo API error', error);
    return json({ error: 'Errore temporaneo del servizio foto' }, 500);
  }
}

export const GET = handler;
export const PUT = handler;
export const DELETE = handler;
