import { get, put } from '@vercel/blob';
import { createHash } from 'node:crypto';

const MAX_PART_BYTES = 4 * 1024 * 1024;
const MAX_PARTS = 64;
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

// The film of a room, kept private and in parts: a function cannot receive more than about 4 MB at a time.
// The list of parts is written last, so a half-finished upload never replaces the film that is there.
async function handler(request) {
  const url = new URL(request.url, 'https://malf.local');
  const room = (url.searchParams.get('room') || '').trim();
  const version = url.searchParams.get('version') || '';
  const part = url.searchParams.get('part');
  if (!room || room.length > 200) return json({ error: "Parametro 'room' mancante o non valido" }, 400);
  if (part !== null && (!/^\d{1,2}$/.test(part) || Number(part) >= MAX_PARTS || !/^[a-z0-9]{8,64}$/.test(version))) return json({ error: 'Parte non valida' }, 400);
  const folder = `malf/rooms/${createHash('sha256').update(room).digest('hex')}`;
  const path = part === null ? `${folder}/film.json` : `${folder}/film/${version}/${Number(part)}.bin`;
  const options = { access: 'private', addRandomSuffix: false, allowOverwrite: true };
  try {
    if (request.method === 'GET') {
      const file = await get(path, { access: 'private', useCache: part !== null }); // parts never change, the list does
      if (!file) return json({ error: 'Nessun film' }, 404);
      if (part === null) return json(JSON.parse(await new Response(file.stream).text()));
      return new Response(file.stream, { headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'private, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
    }
    if (request.method === 'PUT') {
      const body = await request.arrayBuffer();
      if (!body.byteLength || body.byteLength > MAX_PART_BYTES) return json({ error: 'Parte vuota o troppo grande' }, 413);
      if (part !== null) {
        await put(path, body, { ...options, contentType: 'application/octet-stream' });
        return json({ saved: Number(part) });
      }
      let film;
      try { film = JSON.parse(new TextDecoder().decode(body)); } catch { return json({ error: 'JSON non valido' }, 400); }
      const { parts, size } = film ?? {};
      if (!/^[a-z0-9]{8,64}$/.test(film?.version || '') || !Number.isInteger(parts) || parts < 1 || parts > MAX_PARTS || !Number.isInteger(size)) return json({ error: 'Film non valido' }, 400);
      await put(path, JSON.stringify({ version: film.version, parts, size }), { ...options, contentType: 'application/json' });
      return json({ version: film.version, parts, size });
    }
    return json({ error: 'Metodo non supportato' }, 405);
  } catch (error) {
    console.error('MALF film API error', error);
    return json({ error: 'Errore temporaneo' }, 500);
  }
}

export const GET = handler;
export const PUT = handler;
