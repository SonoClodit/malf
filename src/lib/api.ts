export type Photo = { id: string; data: string; thumb?: string; caption?: string; createdAt?: number };
export type Album = { id: string; title: string; description?: string; emoji?: string; photos: Photo[] };
export type AlbumsPayload = { albums: Album[]; updatedAt: number };

export class ApiError extends Error {
  constructor(message: string, public status: number, public remote?: AlbumsPayload) {
    super(message);
  }
}

const roomQuery = (room: string) => `room=${encodeURIComponent(room)}`;

export async function fetchAlbums(room: string): Promise<AlbumsPayload> {
  const response = await fetch(`/api/album?${roomQuery(room)}`, { cache: 'no-store' });
  if (!response.ok) throw new ApiError('Cloud non raggiungibile', response.status);
  const payload = await response.json();
  return { albums: Array.isArray(payload.albums) ? payload.albums : [], updatedAt: Number(payload.updatedAt) || 0 };
}

export async function fetchUpdatedAt(room: string): Promise<number> {
  const response = await fetch(`/api/album?${roomQuery(room)}&mode=meta`, { cache: 'no-store' });
  if (!response.ok) throw new ApiError('Cloud non raggiungibile', response.status);
  return Number((await response.json()).updatedAt) || 0;
}

export async function saveAlbums(room: string, albums: Album[], expectedUpdatedAt: number): Promise<number> {
  const response = await fetch(`/api/album?${roomQuery(room)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-expected-updated-at': String(expectedUpdatedAt) },
    body: JSON.stringify(albums),
  });
  const payload = await response.json().catch(() => ({}));
  if (response.status === 409) {
    throw new ApiError('conflict', 409, { albums: payload.albums || [], updatedAt: Number(payload.updatedAt) || 0 });
  }
  if (!response.ok) throw new ApiError(payload.error || 'Salvataggio non riuscito', response.status);
  return Number(payload.updatedAt) || Date.now();
}

export async function uploadPhoto(room: string, id: string, blob: Blob): Promise<string> {
  const response = await fetch(`/api/photo?${roomQuery(room)}&id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': blob.type || 'image/jpeg' },
    body: blob,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(payload.error || 'Caricamento foto non riuscito', response.status);
  return payload.url as string;
}

export async function deletePhotoUrl(url: string): Promise<void> {
  if (!url.startsWith('/api/photo?')) return;
  await fetch(url, { method: 'DELETE' }).catch(() => undefined);
}

// Older builds could cache photos that never reached the cloud (base64). They cannot be saved, so they are dropped.
export function keepStoredPhotos(albums: Album[]): Album[] {
  return albums.map((album) => ({ ...album, photos: album.photos.filter((photo) => photo.data.startsWith('/api/photo?')) }));
}

export type OrderStatus = 'nuovo' | 'in preparazione' | 'servito';
export type OrderLine = { name: string; qty: number; price: number };
export type Order = { id: string; createdAt: number; status: OrderStatus; lines: OrderLine[]; total: number };
export const ORDER_STATUSES: OrderStatus[] = ['nuovo', 'in preparazione', 'servito'];

export async function fetchOrders(room: string): Promise<{ orders: Order[]; updatedAt: number }> {
  const response = await fetch(`/api/orders?${roomQuery(room)}`, { cache: 'no-store' });
  if (!response.ok) throw new ApiError('Ordini non disponibili', response.status);
  const payload = await response.json();
  return { orders: Array.isArray(payload.orders) ? payload.orders : [], updatedAt: Number(payload.updatedAt) || 0 };
}

export async function sendOrder(room: string, lines: OrderLine[]): Promise<Order> {
  const response = await fetch(`/api/orders?${roomQuery(room)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lines }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(payload.error || 'Ordine non inviato', response.status);
  return payload.order as Order;
}

export async function setOrderStatus(room: string, id: string, status: OrderStatus): Promise<void> {
  const response = await fetch(`/api/orders?${roomQuery(room)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, status }),
  });
  if (!response.ok) throw new ApiError('Aggiornamento non riuscito', response.status);
}
