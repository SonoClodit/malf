import { get, put } from '@vercel/blob';
import { createHash, randomUUID } from 'node:crypto';

const MAX_BODY_BYTES = 20_000;
const MAX_ORDERS = 200;
const STATUSES = ['nuovo', 'in preparazione', 'servito'];
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});
const pathFor = (room) => `malf/rooms/${createHash('sha256').update(room).digest('hex')}/orders.json`;

async function load(path) {
  const file = await get(path, { access: 'private', useCache: false });
  if (!file) return { orders: [], updatedAt: 0 };
  const payload = JSON.parse(await new Response(file.stream).text());
  return { orders: Array.isArray(payload.orders) ? payload.orders : [], updatedAt: Number(payload.updatedAt) || 0 };
}

async function save(path, data) {
  await put(path, JSON.stringify(data), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
}

// Keeps only well-formed lines; prices and quantities are bounded so a client cannot store absurd values.
function parseLines(lines) {
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > 40) return null;
  const clean = [];
  for (const line of lines) {
    const name = typeof line?.name === 'string' ? line.name.trim() : '';
    const qty = Number(line?.qty);
    const price = Number(line?.price);
    if (!name || name.length > 120) return null;
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) return null;
    if (!Number.isInteger(price) || price < 0 || price > 999) return null;
    clean.push({ name, qty, price });
  }
  return clean;
}

async function handler(request) {
  const url = new URL(request.url, 'https://malf.local');
  const room = (url.searchParams.get('room') || '').trim();
  if (!room || room.length > 200) return json({ error: "Parametro 'room' mancante o non valido" }, 400);
  const path = pathFor(room);
  try {
    if (request.method === 'GET') {
      const data = await load(path);
      return json({ orders: data.orders, updatedAt: data.updatedAt });
    }

    if (request.method === 'POST') {
      const raw = await request.text();
      if (raw.length > MAX_BODY_BYTES) return json({ error: 'Ordine troppo grande' }, 413);
      let body;
      try { body = JSON.parse(raw); } catch { return json({ error: 'JSON non valido' }, 400); }
      const lines = parseLines(body?.lines);
      if (!lines) return json({ error: 'Ordine non valido' }, 400);
      const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
      const order = { id: randomUUID(), createdAt: Date.now(), status: 'nuovo', lines, total };
      const data = await load(path);
      const next = { orders: [order, ...data.orders].slice(0, MAX_ORDERS), updatedAt: Date.now() };
      await save(path, next);
      return json({ order, updatedAt: next.updatedAt }, 201);
    }

    if (request.method === 'PATCH') {
      const raw = await request.text();
      if (raw.length > MAX_BODY_BYTES) return json({ error: 'Richiesta troppo grande' }, 413);
      let body;
      try { body = JSON.parse(raw); } catch { return json({ error: 'JSON non valido' }, 400); }
      if (typeof body?.id !== 'string' || !STATUSES.includes(body?.status)) return json({ error: 'Stato non valido' }, 400);
      const data = await load(path);
      const index = data.orders.findIndex((order) => order.id === body.id);
      if (index === -1) return json({ error: 'Ordine non trovato' }, 404);
      data.orders[index] = { ...data.orders[index], status: body.status };
      data.updatedAt = Date.now();
      await save(path, data);
      return json({ updatedAt: data.updatedAt });
    }

    return json({ error: 'Metodo non supportato' }, 405);
  } catch (error) {
    console.error('MALF orders API error', error);
    return json({ error: 'Errore temporaneo del servizio ordini' }, 500);
  }
}

export const GET = handler;
export const POST = handler;
export const PATCH = handler;
