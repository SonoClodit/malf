import { get, put } from '@vercel/blob';
import { createHash } from 'node:crypto';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});
const roomHash = (room) => createHash('sha256').update(room).digest('hex');
const paths = (room) => { const key = roomHash(room); return { data: `malf/rooms/${key}/albums.json`, meta: `malf/rooms/${key}/meta.json` }; };

async function handler(request) {
  const url = new URL(request.url, 'https://malf.local');
  const room = (url.searchParams.get('room') || '').trim();
  if (!room || room.length > 200) return json({ error: "Parametro 'room' mancante o non valido" }, 400);
  const p = paths(room);
  try {
    if (request.method === 'GET') {
      if (url.searchParams.get('mode') === 'meta') {
        const file = await get(p.meta, { access: 'private' });
        if (!file) return json({ updatedAt: 0 });
        const meta = await new Response(file.stream).json();
        return json({ updatedAt: Number(meta.updatedAt) || 0 });
      }
      const file = await get(p.data, { access: 'private' });
      if (!file) return json({ albums: [], updatedAt: 0 });
      const payload = await new Response(file.stream).json();
      return json({ albums: Array.isArray(payload.albums) ? payload.albums : [], updatedAt: Number(payload.updatedAt) || 0 });
    }
    if (request.method === 'PUT') {
      const raw = await request.text();
      if (raw.length > 4_000_000) return json({ error: 'Archivio troppo grande: carica le foto tramite l’interfaccia aggiornata.' }, 413);
      let albums;
      try { albums = JSON.parse(raw); } catch { return json({ error: 'JSON non valido' }, 400); }
      if (!Array.isArray(albums)) return json({ error: 'Il body deve essere un array di album' }, 400);
      const updatedAt = Date.now();
      const payload = JSON.stringify({ albums, updatedAt });
      await put(p.data, payload, { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
      await put(p.meta, JSON.stringify({ updatedAt }), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
      return json({ updatedAt });
    }
    return json({ error: 'Metodo non supportato' }, 405);
  } catch (error) {
    console.error('MALF album API error', error);
    return json({ error: 'Errore temporaneo del servizio Album' }, 500);
  }
}

export const GET = handler;\nexport const PUT = handler;\n