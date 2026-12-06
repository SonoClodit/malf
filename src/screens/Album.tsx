import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ImageOff, Pencil, RefreshCw, Trash2, Upload } from 'lucide-react';
import { ALBUM_LETTER } from '../data/content';
import { ApiError, deletePhotoUrl, fetchAlbums, fetchUpdatedAt, keepStoredPhotos, saveAlbums, uploadPhoto, type Album } from '../lib/api';
import { compressImage } from '../lib/image';
import { readJsonStorage, writeStorage, STORAGE, DEFAULT_ROOM_KEY } from '../lib/storage';
import { formatDate } from '../lib/time';
import { glowFollow } from '../lib/glow';
import { Sheet } from '../components/Sheet';
import { Stagger } from '../components/Stagger';
import { MalfLogo } from '../components/MalfLogo';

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

  useEffect(() => {
    const id = window.setInterval(async () => {
      try {
        if ((await fetchUpdatedAt(room)) > updatedAt.current) void load();
      } catch { /* the next tick retries */ }
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [room, load]);

  // Whole-list writes, guarded by updatedAt: a stale device gets a 409 and reloads instead of overwriting.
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
    try {
      const added: { id: string; data: string; caption: string; createdAt: number }[] = [];
      for (const file of files) {
        const blob = await compressImage(file);
        const id = `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        added.push({ id, data: await uploadPhoto(room, id, blob), caption: 'Momento speciale ❤️', createdAt: Date.now() });
      }
      await commit(albumsRef.current.map((album) => (album.id === albumId ? { ...album, photos: [...album.photos, ...added] } : album)));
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
      const photo = current.find((a) => a.id === pending.albumId)?.photos.find((p) => p.id === pending.photoId);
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

  const rename = (albumId: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    void commit(albumsRef.current.map((album) => (album.id === albumId ? { ...album, title: clean } : album)));
  };

  const setCaption = (albumId: string, photoId: string, caption: string) => {
    const current = albumsRef.current.find((a) => a.id === albumId)?.photos.find((p) => p.id === photoId)?.caption ?? '';
    if (caption === current) return;
    void commit(albumsRef.current.map((album) => (album.id === albumId
      ? { ...album, photos: album.photos.map((photo) => (photo.id === photoId ? { ...photo, caption } : photo)) }
      : album)));
  };

  const pendingAlbum = pending && albums.find((a) => a.id === pending.albumId);

  return (
    <>
      <Stagger className="screen-inner album">
      <header className="hero">
        <MalfLogo variant="full" className="section-logo" title="MALF" />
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

      <section className="card glow letter" onPointerMove={glowFollow}>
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
        <button type="button" className="pill-button gold wide" disabled={!form.title.trim()} onClick={createAlbum}>Crea album</button>
      </section>

      {albums.length === 0 && (
        <div className="empty"><span>📸</span><h2>Nessun album ancora</h2><p>Inizia a raccogliere i vostri ricordi creando il primo album.</p></div>
      )}

      <div className="album-grid">
        {albums.map((album, index) => (
          <AlbumCard
            key={album.id}
            album={album}
            index={index}
            count={albums.length}
            uploading={uploading}
            onMove={(delta) => move(index, delta)}
            onRename={(title) => rename(album.id, title)}
            onDelete={() => setPending({ kind: 'album', albumId: album.id })}
            onDeletePhoto={(photoId) => setPending({ kind: 'photo', albumId: album.id, photoId })}
            onUpload={(files) => void addPhotos(album.id, files)}
            onCaption={(photoId, caption) => setCaption(album.id, photoId, caption)}
          />
        ))}
      </div>

      </Stagger>

      <Sheet open={pending !== null} onClose={() => setPending(null)} label="Conferma eliminazione">
        <span className="eyebrow">Conferma eliminazione</span>
        <h2>{pending?.kind === 'album' ? 'Rimuovere l’album?' : 'Rimuovere questa foto?'}</h2>
        <p>{pending?.kind === 'album' ? `«${pendingAlbum ? pendingAlbum.title : ''}» e tutte le sue foto verranno eliminati per tutti.` : 'La foto verrà eliminata per tutti.'}</p>
        <div className="sheet-actions">
          <button type="button" className="pill-button" onClick={() => setPending(null)}>Annulla</button>
          <button type="button" className="pill-button danger" onClick={() => void confirmDelete()}><Check size={14} /> Elimina</button>
        </div>
      </Sheet>
    </>
  );
}

// One album: snap-scrolling photo track with light parallax, dots, arrows, and tools.
function AlbumCard({ album, index, count, uploading, onMove, onRename, onDelete, onDeletePhoto, onUpload, onCaption }: {
  album: Album; index: number; count: number; uploading: boolean;
  onMove: (delta: number) => void; onRename: (title: string) => void; onDelete: () => void;
  onDeletePhoto: (photoId: string) => void; onUpload: (files: File[]) => void; onCaption: (photoId: string, caption: string) => void;
}) {
  const [active, setActive] = useState(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(album.title);
  const track = useRef<HTMLDivElement>(null);
  const photos = album.photos;

  // Keep the newest photo in view after an upload.
  useEffect(() => {
    const el = track.current;
    if (el) el.scrollTo({ left: active * el.clientWidth, behavior: 'auto' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos.length]);

  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const w = el.clientWidth || 1;
    const idx = Math.round(el.scrollLeft / w);
    if (idx !== active) setActive(idx);
    // Parallax: each slide reports how far it is from the centre (-1 … 1).
    Array.from(el.children).forEach((child) => {
      const slide = child as HTMLElement;
      const offset = Math.max(-1, Math.min(1, (slide.offsetLeft - el.scrollLeft) / w));
      slide.style.setProperty('--o', offset.toFixed(3));
    });
  };

  const go = (idx: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: idx * el.clientWidth, behavior: 'smooth' });
  };

  const current = photos[Math.min(active, Math.max(0, photos.length - 1))];

  return (
    <section className="card glow album-card" onPointerMove={glowFollow}>
      <div className="album-inner">
      <div className="album-head">
        <span className="album-emoji" aria-hidden="true">{album.emoji || '📍'}</span>
        <div className="album-title">
          {editing ? (
            <input autoFocus aria-label="Titolo" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { setEditing(false); onRename(draft); } }} onBlur={() => { setEditing(false); onRename(draft); }} />
          ) : (
            <h2>{album.title}</h2>
          )}
          {album.description && <p>{album.description}</p>}
        </div>
      </div>
      <div className="album-tools">
        <button type="button" className="icon-button" aria-label="Rinomina album" onClick={() => { setDraft(album.title); setEditing(true); }}><Pencil size={14} /></button>
        <button type="button" className="icon-button" aria-label="Sposta su" disabled={index === 0} onClick={() => onMove(-1)}><ChevronUp size={15} /></button>
        <button type="button" className="icon-button" aria-label="Sposta giù" disabled={index === count - 1} onClick={() => onMove(1)}><ChevronDown size={15} /></button>
        <button type="button" className="icon-button danger" aria-label="Elimina album" onClick={onDelete}><Trash2 size={14} /></button>
        {current && <button type="button" className="icon-button danger" aria-label="Elimina questa foto" onClick={() => onDeletePhoto(current.id)}><ImageOff size={14} /></button>}
        <label className={`pill-button small upload ${uploading ? 'disabled' : ''}`}>
          <Upload size={14} /> {uploading ? 'Carico…' : 'Foto'}
          <input type="file" accept="image/*" multiple disabled={uploading} onChange={(e) => { if (e.target.files?.length) onUpload(Array.from(e.target.files)); e.currentTarget.value = ''; }} />
        </label>
      </div>

      {!current ? (
        <p className="empty-photos">Ancora nessuna foto in questo album.</p>
      ) : (
        <>
          <div className="carousel">
            <div className="carousel-track" ref={track} onScroll={onScroll}>
              {photos.map((photo) => (
                <div className="carousel-slide" key={photo.id}>
                  <img src={photo.data} alt={photo.caption || 'Ricordo'} loading="lazy" />
                  <div className="carousel-caption">
                    <span>{photo.caption || 'Momento speciale ❤️'}</span>
                    <small>{photo.createdAt ? formatDate(photo.createdAt) : 'Ricordo'}</small>
                  </div>
                </div>
              ))}
            </div>
            {photos.length > 1 && (
              <>
                <button type="button" className="carousel-arrow left" aria-label="Foto precedente" onClick={() => go(Math.max(0, active - 1))}><ChevronLeft size={20} /></button>
                <button type="button" className="carousel-arrow right" aria-label="Foto successiva" onClick={() => go(Math.min(photos.length - 1, active + 1))}><ChevronRight size={20} /></button>
              </>
            )}
          </div>
          {photos.length > 1 && (
            <div className="dots">
              {photos.map((p, i) => <button key={p.id} type="button" className={i === active ? 'active' : ''} aria-label={`Mostra foto ${i + 1}`} onClick={() => go(i)} />)}
            </div>
          )}
          <label className="caption-editor">
            <small>Didascalia del ricordo</small>
            <input key={current.id} defaultValue={current.caption || ''} placeholder="Aggiungi una didascalia…" onBlur={(e) => onCaption(current.id, e.target.value.trim())} />
          </label>
        </>
      )}
      </div>
    </section>
  );
}
