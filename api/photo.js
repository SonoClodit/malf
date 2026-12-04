import { del, get, put } from '@vercel/blob';
import { createHash } from 'node:crypto';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const safeKey = (room, id) => createHash('sha256').update(`${room}:${id}`).digest('hex');

async function handler(request) {
  const url = new URL(request.url, 'https://malf.local');
  const room = (url.searchParams.get('room') || '').trim();
  const id = (url.searchParams.get('id') || '').trim();
  if (!room || room.length > 200 || !id || id.length > 200) return json({ error: 'Room o ID foto non valido' }, 400);
  const pathname = `malf/photos/${safeKey(room, id)}.jpg`;
  try {
    if (request.method === 'PUT') {
      const type = request.headers.get('content-type') || 'image/jpeg';
      if (!type.startsWith('image/')) return json({ error: 'Sono accettate solo immagini' }, 415);
      const blob = await put(pathname, request.body, { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: type });
      return json({ url: `/api/photo?room=${encodeURIComponent(room)}&id=${encodeURIComponent(id)}` });
    }
    if (request.method === 'GET') {
      const file = await get(pathname, { access: 'private' });
      if (!file) return new Response('Not found', { status: 404 });
      return new Response(file.stream, { headers: { 'Content-Type': file.blob.contentType || 'image/jpeg', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' } });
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

export const GET = handler;\nexport const PUT = handler;\nexport const DELETE = handler;\n