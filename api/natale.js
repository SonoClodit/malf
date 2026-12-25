import { get, put } from '@vercel/blob';
import { createHash } from 'node:crypto';

const MAX_LETTER = 6000;
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

// Christmas surprise of a room: when it was started and when its film was over (0 = not yet; from
// then on the palazzo has a cinema), and the letter, if it was edited.
async function handler(request) {
  const url = new URL(request.url, 'https://malf.local');
  const room = (url.searchParams.get('room') || '').trim();
  if (!room || room.length > 200) return json({ error: "Parametro 'room' mancante o non valido" }, 400);
  const path = `malf/rooms/${createHash('sha256').update(room).digest('hex')}/natale-2026.json`;
  try {
    const file = await get(path, { access: 'private', useCache: false });
    const saved = file ? JSON.parse(await new Response(file.stream).text()) : {};
    const current = { startedAt: Number(saved.startedAt) || 0, cinemaAt: Number(saved.cinemaAt) || 0, letter: typeof saved.letter === 'string' ? saved.letter : '' };
    if (request.method === 'GET') return json(current);
    if (request.method === 'PATCH') {
      let body;
      try { body = await request.json(); } catch { return json({ error: 'JSON non valido' }, 400); }
      const next = { ...current };
      if (typeof body?.letter === 'string') {
        if (body.letter.length > MAX_LETTER) return json({ error: 'Lettera troppo lunga' }, 413);
        next.letter = body.letter.trim();
      }
      if (typeof body?.started === 'boolean') next.startedAt = body.started ? current.startedAt || Date.now() : 0;
      if (body?.cinema === true) next.cinemaAt = current.cinemaAt || Date.now();
      if (!next.startedAt) next.cinemaAt = 0;
      await put(path, JSON.stringify(next), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
      return json(next);
    }
    return json({ error: 'Metodo non supportato' }, 405);
  } catch (error) {
    console.error('MALF natale API error', error);
    return json({ error: 'Errore temporaneo' }, 500);
  }
}

export const GET = handler;
export const PATCH = handler;
