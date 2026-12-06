export type Photo = { id: string; data: string; caption?: string; createdAt?: number };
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
