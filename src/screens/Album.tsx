import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Pencil, RefreshCw, Trash2, Upload } from 'lucide-react';
import { ALBUM_LETTER } from '../data/content';
import { ApiError, deletePhotoUrl, fetchAlbums, fetchUpdatedAt, keepStoredPhotos, saveAlbums, uploadPhoto, type Album, type Photo } from '../lib/api';
import { compressImage } from '../lib/image';
import { readJsonStorage, writeStorage, STORAGE, DEFAULT_ROOM_KEY } from '../lib/storage';
import { formatDate } from '../lib/time';
import { Sheet } from '../components/Sheet';

type Pending = { kind: 'album'; albumId: string } | { kind: 'photo'; albumId: string; photoId: string };
type Status = 'syncing' | 'synced' | 'local';

const POLL_MS = 10_000;

export function AlbumScreen() {
  const [roomInput, setRoomInput] = useState(() => localStorage.getItem(STORAGE.roomKey) || DEFAULT_ROOM_KEY);
  const [room, setRoom] = useState(roomInput);
  const [albums, setAlbums] = useState<Album[]>(() => keepStoredPhotos(readJsonStorage<Album[]>(STORAGE.albumsCache, [])));
  const [status, setStatus] = useState<Status>('syncing');
  const [notice, setNotice] = useState('');
  const [uploading, setUploading] = useState(false);
  const [slides, setSlides] = useState<Record<string, number>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const [form, setForm] = useState({ title: '', description: '', emoji: '📍' });
  const updatedAt = useRef(0);
  const albumsRef = useRef(albums);
  albumsRef.current = albums;

  const applyRemote = useCallback((payload: { albums: Album[]; updatedAt: number }) => {
    updatedAt.current = payload.updatedAt;
    const clean = keepStoredPhotos(payload.albums);
    setAlbums(clean);
    writeStorage(STORAGE.albumsCache, clean);
    setStatus('synced');
  }, []);

  const load = useCallback(async () => {
    setStatus('syncing');
    try {
      applyRemote(await fetchAlbums(room));
      setNotice('');
    } catch {
      setStatus('local');
      setNotice('Cloud non raggiungibile: mostro la copia su questo dispositivo.');
    }
  }, [room, applyRemote]);

  useEffect(() => { void load(); }, [load]);

  // Light polling keeps two devices in sync without a realtime connection.
  useEffect(() => {
    const id = window.setInterval(async () => {
      try {
        const remoteAt = await fetchUpdatedAt(room);
        if (remoteAt > updatedAt.current) void load();
      } catch { /* the next tick retries */ }
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [room, load]);

  // Writes the whole album list. The server rejects stale writes (409) so two devices never overwrite each other silently.
  const commit = async (draftAlbums: Album[]) => {
    const next = keepStoredPhotos(draftAlbums);
    setAlbums(next);
    writeStorage(STORAGE.albumsCache, next);
    setStatus('syncing');
    try {
      updatedAt.current = await saveAlbums(room, next, updatedAt.current);
      setStatus('synced');
      setNotice('');
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && error.remote) {
        applyRemote(error.remote);
        setNotice('Un altro dispositivo ha aggiornato gli album: ho caricato la versione più recente. Ripeti la modifica.');
      } else {
        setStatus('local');
        setNotice('Salvato su questo dispositivo. Sincronizzazione cloud non riuscita.');
      }
    }
  };

  const useRoomCode = () => {
    const key = roomInput.trim();
    if (!key) return;
    writeStorage(STORAGE.roomKey, key);
    setRoom(key);
  };

  const createAlbum = () => {
    const title = form.title.trim();
    if (!title) return;
    const album: Album = { id: crypto.randomUUID(), title, description: form.description.trim(), emoji: form.emoji.trim() || '📍', photos: [] };
    setForm({ title: '', description: '', emoji: '📍' });
    void commit([...albumsRef.current, album]);
  };

  const addPhotos = async (albumId: string, files: File[]) => {
    if (!files.length) return;
    setUploading(true);
    setNotice('');
    const added: Photo[] = [];
    try {
      for (const file of files) {
        const blob = await compressImage(file);
        const id = `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const url = await uploadPhoto(room, id, blob);
        added.push({ id, data: url, caption: 'Momento speciale ❤️', createdAt: Date.now() });
      }
      const next = albumsRef.current.map((album) => (album.id === albumId ? { ...album, photos: [...album.photos, ...added] } : album));
      setSlides((current) => ({ ...current, [albumId]: (next.find((a) => a.id === albumId)?.photos.length ?? 1) - 1 }));
      await commit(next);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Caricamento non riuscito');
    } finally {
      setUploading(false);
    }
  };

  const confirmDelete = async () => {
    if (!pending) return;
    const current = albumsRef.current;
    if (pending.kind === 'album') {
      const album = current.find((item) => item.id === pending.albumId);
      await Promise.all((album?.photos ?? []).map((photo) => deletePhotoUrl(photo.data)));
      await commit(current.filter((item) => item.id !== pending.albumId));
    } else {
      const album = current.find((item) => item.id === pending.albumId);
      const photo = album?.photos.find((item) => item.id === pending.photoId);
      if (photo) await deletePhotoUrl(photo.data);
      await commit(current.map((item) => (item.id === pending.albumId ? { ...item, photos: item.photos.filter((p) => p.id !== pending.photoId) } : item)));
    }
    setPending(null);
  };

  const move = (index: number, delta: number) => {
    const next = [...albumsRef.current];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    void commit(next);
  };

  const rename = (albumId: string) => {
    const title = draft.trim();
    setEditingId(null);
    if (!title) return;
    void commit(albumsRef.current.map((album) => (album.id === albumId ? { ...album, title } : album)));
  };

  const setCaption = (albumId: string, photoId: string, caption: string) => {
    const current = albumsRef.current.find((a) => a.id === albumId)?.photos.find((p) => p.id === photoId)?.caption ?? '';
    if (caption === current) return;
    void commit(albumsRef.current.map((album) => (album.id === albumId
      ? { ...album, photos: album.photos.map((photo) => (photo.id === photoId ? { ...photo, caption } : photo)) }
      : album)));
  };

  const step = (albumId: string, count: number, delta: number) => {
    setSlides((current) => ({ ...current, [albumId]: (((current[albumId] ?? 0) + delta) % count + count) % count }));
  };

  const pendingAlbum = pending && albums.find((a) => a.id === pending.albumId);

  return (
    <div className="screen-inner album">
      <header className="hero">
        <span className="eyebrow">Malf · studio photography</span>
        <h1>Il nostro <em>album.</em></h1>
        <p>Ogni fotografia tiene al sicuro un momento.</p>
        <div className="sync-line">
          <span className={`sync-dot ${status}`} aria-hidden="true" />
          <span>{status === 'syncing' ? 'Sincronizzazione…' : status === 'synced' ? 'Sincronizzato col cloud' : 'Solo su questo dispositivo'}</span>
          <button type="button" className="pill-button small" onClick={() => void load()}><RefreshCw size={13} /> Aggiorna</button>
        </div>
        <div className="room-code">
          <label htmlFor="room-code">Codice coppia</label>
          <input id="room-code" value={roomInput} onChange={(event) => setRoomInput(event.target.value)} />
          <button type="button" className="pill-button small" disabled={!roomInput.trim() || roomInput.trim() === room} onClick={useRoomCode}>Usa codice</button>
        </div>
      </header>

      <section className="card letter">
        <span className="eyebrow">Una lettera · i primi sei mesi</span>
        <h2>Per la mia Mary</h2>
        {ALBUM_LETTER.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
        <strong>Mary, ti amo.</strong>
      </section>

      {notice && <p className="notice" role="status">{notice}</p>}

      <section className="card create">
        <div><b>Un nuovo capitolo</b><small>Crea un album e raccogli i vostri ricordi.</small></div>
        <div className="create-fields">
          <input aria-label="Titolo album" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Titolo album" />
          <input aria-label="Descrizione" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Descrizione" />
          <input aria-label="Emoji" className="emoji-input" value={form.emoji} maxLength={4} onChange={(e) => setForm({ ...form, emoji: e.target.value })} />
        </div>
        <button type="button" className="pill-button wide gold" disabled={!form.title.trim()} onClick={createAlbum}>Crea album</button>
      </section>

      {albums.length === 0 && (
        <div className="empty"><span>📸</span><h2>Nessun album ancora</h2><p>Inizia a raccogliere i vostri ricordi creando il primo album.</p></div>
      )}

      {albums.map((album, index) => {
        const photos = album.photos;
        const active = photos.length ? Math.min(slides[album.id] ?? 0, photos.length - 1) : 0;
        const photo = photos[active];
        return (
          <section className="card album-card" key={album.id}>
            <div className="album-head">
              <span className="album-emoji" aria-hidden="true">{album.emoji || '📍'}</span>
              <div className="album-title">
                {editingId === album.id ? (
                  <input autoFocus aria-label="Titolo" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && rename(album.id)} onBlur={() => rename(album.id)} />
                ) : (
                  <h2>{album.title}</h2>
                )}
                {album.description && <p>{album.description}</p>}
              </div>
            </div>
            <div className="album-tools">
              <button type="button" className="icon-button" aria-label="Rinomina album" onClick={() => { setEditingId(album.id); setDraft(album.title); }}><Pencil size={14} /></button>
              <button type="button" className="icon-button" aria-label="Sposta su" disabled={index === 0} onClick={() => move(index, -1)}><ChevronUp size={15} /></button>
              <button type="button" className="icon-button" aria-label="Sposta giù" disabled={index === albums.length - 1} onClick={() => move(index, 1)}><ChevronDown size={15} /></button>
              <button type="button" className="icon-button danger" aria-label="Elimina album" onClick={() => setPending({ kind: 'album', albumId: album.id })}><Trash2 size={14} /></button>
              <label className={`pill-button small upload ${uploading ? 'disabled' : ''}`}>
                <Upload size={14} /> {uploading ? 'Carico…' : 'Aggiungi foto'}
                <input type="file" accept="image/*" multiple disabled={uploading} onChange={(e) => { if (e.target.files?.length) void addPhotos(album.id, Array.from(e.target.files)); e.currentTarget.value = ''; }} />
              </label>
            </div>

            {!photo ? (
              <p className="empty-photos">Ancora nessuna foto in questo album.</p>
            ) : (
              <>
                <div
                  className="carousel"
                  onTouchStart={(e) => { e.currentTarget.dataset.x = String(e.touches[0].clientX); }}
                  onTouchEnd={(e) => {
                    const delta = e.changedTouches[0].clientX - Number(e.currentTarget.dataset.x || 0);
                    if (Math.abs(delta) > 40) step(album.id, photos.length, delta < 0 ? 1 : -1);
                  }}
                >
                  <AnimatePresence mode="wait">
                    <motion.img key={photo.id} src={photo.data} alt={photo.caption || `Ricordo ${active + 1}`} loading="lazy" initial={{ opacity: 0, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} />
                  </AnimatePresence>
                  <div className="carousel-caption">
                    <span>{photo.caption || 'Momento speciale ❤️'}</span>
                    <small>{photo.createdAt ? formatDate(photo.createdAt) : 'Ricordo'}</small>
                  </div>
                  {photos.length > 1 && (
                    <>
                      <button type="button" className="carousel-arrow left" aria-label="Foto precedente" onClick={() => step(album.id, photos.length, -1)}><ChevronLeft size={20} /></button>
                      <button type="button" className="carousel-arrow right" aria-label="Foto successiva" onClick={() => step(album.id, photos.length, 1)}><ChevronRight size={20} /></button>
                    </>
                  )}
                  <button type="button" className="carousel-delete" aria-label="Elimina questa foto" onClick={() => setPending({ kind: 'photo', albumId: album.id, photoId: photo.id })}><Trash2 size={14} /></button>
                </div>
                {photos.length > 1 && (
                  <div className="dots">
                    {photos.map((p, i) => (
                      <button key={p.id} type="button" className={i === active ? 'active' : ''} aria-label={`Mostra foto ${i + 1}`} onClick={() => setSlides((c) => ({ ...c, [album.id]: i }))} />
                    ))}
                  </div>
                )}
                <label className="caption-editor">
                  <small>Didascalia del ricordo</small>
                  <input key={photo.id} defaultValue={photo.caption || ''} placeholder="Aggiungi una didascalia…" onBlur={(e) => setCaption(album.id, photo.id, e.target.value.trim())} />
                </label>
              </>
            )}
          </section>
        );
      })}

      <Sheet open={pending !== null} onClose={() => setPending(null)} label="Conferma eliminazione">
        <span className="eyebrow">Conferma eliminazione</span>
        <h2>{pending?.kind === 'album' ? 'Rimuovere l’album?' : 'Rimuovere questa foto?'}</h2>
        <p>{pending?.kind === 'album' ? `«${pendingAlbum ? pendingAlbum.title : ''}» e tutte le sue foto verranno eliminati per tutti.` : 'La foto verrà eliminata per tutti.'}</p>
        <div className="sheet-actions">
          <button type="button" className="pill-button" onClick={() => setPending(null)}>Annulla</button>
          <button type="button" className="pill-button danger" onClick={() => void confirmDelete()}><Check size={14} /> Elimina</button>
        </div>
      </Sheet>
    </div>
  );
}
