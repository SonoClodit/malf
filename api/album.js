import { get, put } from '@vercel/blob';
import { createHash } from 'node:crypto';

const MAX_BODY_BYTES = 4_000_000;
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

const paths = (room) => {
  const key = createHash('sha256').update(room).digest('hex');
  return { data: `malf/rooms/${key}/albums.json`, meta: `malf/rooms/${key}/meta.json` };
};

const readJson = async (blob) => JSON.parse(await new Response(blob.stream).text());

// Only photos served by /api/photo are accepted, so the album cannot point to third-party URLs.
function validateAlbums(albums) {
  if (!Array.isArray(albums) || albums.length > 200) return 'Il body deve essere un array di album (max 200)';
  for (const album of albums) {
    if (!album || typeof album.id !== 'string' || typeof album.title !== 'string') return 'Album non valido';
    if (!Array.isArray(album.photos) || album.photos.length > 500) return 'Lista foto non valida';
    for (const photo of album.photos) {
      if (!photo || typeof photo.id !== 'string') return 'Foto non valida';
      if (typeof photo.data !== 'string' || !photo.data.startsWith('/api/photo?')) return 'Ogni foto deve essere caricata tramite /api/photo';
    }
  }
  return null;
}

async function handler(request) {
  const url = new URL(request.url, 'https://malf.local');
  const room = (url.searchParams.get('room') || '').trim();
  if (!room || room.length > 200) return json({ error: "Parametro 'room' mancante o non valido" }, 400);
  const p = paths(room);
  try {
    if (request.method === 'GET') {
      if (url.searchParams.get('mode') === 'meta') {
        const file = await get(p.meta, { access: 'private', useCache: false });
        if (!file) return json({ updatedAt: 0 });
        return json({ updatedAt: Number((await readJson(file)).updatedAt) || 0 });
      }
      const file = await get(p.data, { access: 'private', useCache: false });
      if (!file) return json({ albums: [], updatedAt: 0 });
      const payload = await readJson(file);
      return json({ albums: Array.isArray(payload.albums) ? payload.albums : [], updatedAt: Number(payload.updatedAt) || 0 });
    }

    if (request.method === 'PUT') {
      const raw = await request.text();
      if (raw.length > MAX_BODY_BYTES) return json({ error: 'Archivio troppo grande' }, 413);
      let albums;
      try { albums = JSON.parse(raw); } catch { return json({ error: 'JSON non valido' }, 400); }
      const invalid = validateAlbums(albums);
      if (invalid) return json({ error: invalid }, 400);

      // Optimistic concurrency: the client sends the updatedAt it last saw.
      const expected = request.headers.get('x-expected-updated-at');
      if (expected !== null) {
        const current = await get(p.meta, { access: 'private', useCache: false });
        const currentAt = current ? Number((await readJson(current)).updatedAt) || 0 : 0;
        if (currentAt !== Number(expected)) {
          const remote = await get(p.data, { access: 'private', useCache: false });
          const payload = remote ? await readJson(remote) : { albums: [], updatedAt: 0 };
          return json({ error: 'conflict', albums: payload.albums || [], updatedAt: currentAt }, 409);
        }
      }

      const updatedAt = Date.now();
      await put(p.data, JSON.stringify({ albums, updatedAt }), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
      await put(p.meta, JSON.stringify({ updatedAt }), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
      return json({ updatedAt });
    }

    return json({ error: 'Metodo non supportato' }, 405);
  } catch (error) {
    console.error('MALF album API error', error);
    return json({ error: 'Errore temporaneo del servizio Album' }, 500);
  }
}

export const GET = handler;
export const PUT = handler;
