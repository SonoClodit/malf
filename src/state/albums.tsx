import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { ApiError, deletePhotoUrl, fetchAlbums, fetchUpdatedAt, keepStoredPhotos, saveAlbums, uploadPhoto, type Album, type AlbumsPayload, type Photo } from '../lib/api';
import { compressImage } from '../lib/image';
import { holdUpdate, releaseUpdate } from '../lib/update';
import { readJson, STORAGE, writeStorage } from '../lib/storage';
import { usePolling } from './poll';
import { useToast } from './toast';

type Change = (albums: Album[]) => Album[];
export type AlbumFields = { title: string; description: string; emoji: string };
export type Upload = { albumId: string; done: number; total: number };

type AlbumsState = {
  albums: Album[];
  status: 'loading' | 'ready' | 'offline';
  upload: Upload | null;
  create: (fields: AlbumFields) => string;
  edit: (albumId: string, fields: AlbumFields) => void;
  move: (albumId: string, delta: number) => void;
  remove: (albumId: string) => void;
  addPhotos: (albumId: string, files: File[]) => Promise<void>;
  setCaption: (albumId: string, photoId: string, caption: string) => void;
  removePhoto: (albumId: string, photoId: string) => void;
  reorderPhotos: (albumId: string, ids: string[]) => void;
};

const AlbumsContext = createContext<AlbumsState | null>(null);
export const useAlbums = () => useContext(AlbumsContext)!;

const POLL_MS = 15_000;
const MAX_CONFLICTS = 4;

const editAlbum = (id: string, change: (album: Album) => Album): Change => (albums) => albums.map((album) => (album.id === id ? change(album) : album));

// Photos in the given order. Ones the list does not know (just added by the other phone) stay at the end.
export function sortPhotos(photos: Photo[], ids: string[]): Photo[] {
  const place = new Map(ids.map((id, index) => [id, index]));
  return [...photos].sort((a, b) => (place.get(a.id) ?? ids.length) - (place.get(b.id) ?? ids.length));
}

// Mounted once per couple code (keyed by room). Every edit is a function of the album list: it shows at once,
// is saved in order, and is replayed on the newest version when the other phone saved first.
export function AlbumsProvider({ room, children }: { room: string; children: ReactNode }) {
  const toast = useToast();
  const [albums, setAlbums] = useState<Album[]>(() => keepStoredPhotos(readJson<Album[]>(STORAGE.albums + room, [])));
  const [status, setStatus] = useState<AlbumsState['status']>('loading');
  const [upload, setUpload] = useState<Upload | null>(null);
  const shown = useRef(albums);
  const saved = useRef<AlbumsPayload>({ albums, updatedAt: 0 });
  const loaded = useRef(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(0);

  const show = useCallback((next: Album[]) => { shown.current = next; setAlbums(next); }, []);
  const accept = useCallback((payload: AlbumsPayload) => {
    saved.current = { albums: keepStoredPhotos(payload.albums), updatedAt: payload.updatedAt };
    loaded.current = true;
    writeStorage(STORAGE.albums + room, saved.current.albums);
  }, [room]);

  usePolling(async () => {
    if (pending.current) return;
    try {
      if (loaded.current && (await fetchUpdatedAt(room)) === saved.current.updatedAt) { setStatus('ready'); return; }
      const payload = await fetchAlbums(room);
      if (pending.current) return; // an edit started meanwhile: its own save brings the list up to date
      accept(payload);
      show(saved.current.albums);
      setStatus('ready');
    } catch {
      setStatus('offline');
    }
  }, POLL_MS);

  const save = useCallback(async (change: Change) => {
    if (!loaded.current) accept(await fetchAlbums(room));
    for (let attempt = 0; ; attempt += 1) {
      const next = change(saved.current.albums);
      try {
        accept({ albums: next, updatedAt: await saveAlbums(room, next, saved.current.updatedAt) });
        return;
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 409 || !error.remote || attempt >= MAX_CONFLICTS) throw error;
        accept(error.remote);
      }
    }
  }, [room, accept]);

  const apply = useCallback((change: Change): Promise<boolean> => {
    show(change(shown.current));
    pending.current += 1;
    holdUpdate();
    const result = queue.current.then(() => save(change)).then(() => { setStatus('ready'); return true; }, () => {
      toast('Modifica non salvata. Controlla la connessione e riprova.', { tone: 'error' });
      return false;
    }).then((ok) => {
      pending.current -= 1;
      releaseUpdate();
      if (!pending.current) show(saved.current.albums);
      return ok;
    });
    queue.current = result;
    return result;
  }, [save, show, toast]);

  const value = useMemo<AlbumsState>(() => ({
    albums,
    status,
    upload,
    create: (fields) => {
      const id = crypto.randomUUID();
      void apply((list) => [...list, { id, ...fields, photos: [] }]);
      return id;
    },
    edit: (albumId, fields) => void apply(editAlbum(albumId, (album) => ({ ...album, ...fields }))),
    move: (albumId, delta) => void apply((list) => {
      const from = list.findIndex((album) => album.id === albumId);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= list.length) return list;
      const next = [...list];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    }),
    // The files go only after the list is saved: a failed save must never leave albums with missing photos.
    remove: async (albumId) => {
      const photos = shown.current.find((album) => album.id === albumId)?.photos ?? [];
      if (await apply((list) => list.filter((album) => album.id !== albumId))) await Promise.all(photos.map((photo) => deletePhotoUrl(photo.data)));
    },
    removePhoto: async (albumId, photoId) => {
      const photo = shown.current.find((album) => album.id === albumId)?.photos.find((item) => item.id === photoId);
      const ok = await apply(editAlbum(albumId, (album) => ({ ...album, photos: album.photos.filter((item) => item.id !== photoId) })));
      if (ok && photo) await deletePhotoUrl(photo.data);
    },
    setCaption: (albumId, photoId, caption) => void apply(editAlbum(albumId, (album) => ({
      ...album, photos: album.photos.map((photo) => (photo.id === photoId ? { ...photo, caption } : photo)),
    }))),
    reorderPhotos: (albumId, ids) => void apply(editAlbum(albumId, (album) => ({ ...album, photos: sortPhotos(album.photos, ids) }))),
    addPhotos: async (albumId, files) => {
      const added: Photo[] = [];
      let failed = 0;
      holdUpdate();
      setUpload({ albumId, done: 0, total: files.length });
      for (const file of files) {
        try {
          const id = `photo_${crypto.randomUUID()}`;
          added.push({ id, data: await uploadPhoto(room, id, await compressImage(file)), caption: '', createdAt: Date.now() });
        } catch {
          failed += 1;
        }
        setUpload({ albumId, done: added.length + failed, total: files.length });
      }
      if (added.length && !(await apply(editAlbum(albumId, (album) => ({ ...album, photos: [...album.photos, ...added] }))))) {
        added.forEach((photo) => void deletePhotoUrl(photo.data));
      } else if (failed) {
        toast(failed === 1 ? 'Una foto non è stata caricata. Riprova.' : `${failed} foto non sono state caricate. Riprova.`, { tone: 'error' });
      }
      setUpload(null);
      releaseUpdate();
    },
  }), [albums, status, upload, apply, room, toast]);

  return <AlbumsContext.Provider value={value}>{children}</AlbumsContext.Provider>;
}
