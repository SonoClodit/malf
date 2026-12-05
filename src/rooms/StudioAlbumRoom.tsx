import { useEffect, useState } from 'react';
import { RefreshCw, Plus, Upload, Trash2, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Pencil, Check, X } from 'lucide-react';

type Photo = { id: string; data: string; caption?: string; createdAt?: number };
type Album = { id: string; title: string; description?: string; emoji?: string; photos: Photo[]; activeSlide?: number; order?: number };
type PendingDelete = { kind: 'album'; albumId: string } | { kind: 'photo'; albumId: string; photoId: string };
const roomKey = () => localStorage.getItem('malf_room_key') || 'malf-2026-alfo-mary';

function compress(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossibile leggere la foto'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Formato immagine non valido'));
      image.onload = () => {
        const ratio = Math.min(1, 850 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * ratio);
        canvas.height = Math.round(image.height * ratio);
        const context = canvas.getContext('2d');
        if (!context) { reject(new Error('Compressione non disponibile')); return; }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.68));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function StudioAlbumRoom() {
  const [albums, setAlbums] = useState<Album[]>(() => {
    try { return JSON.parse(localStorage.getItem('malf_albums_local') || '[]'); } catch { return []; }
  });
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [emoji, setEmoji] = useState('📍');
  const [room, setRoom] = useState(roomKey());
  const [activeRoom, setActiveRoom] = useState(roomKey());
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [updatedAt, setUpdatedAt] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  const load = async () => {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/album?room=${encodeURIComponent(activeRoom)}`);
      if (!response.ok) throw new Error('Cloud non raggiungibile');
      const payload = await response.json();
      const data: Album[] = Array.isArray(payload.albums) ? payload.albums : [];
      setAlbums(data);
      setUpdatedAt(Number(payload.updatedAt) || 0);
      localStorage.setItem('malf_albums_local', JSON.stringify(data));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Errore di sincronizzazione');
    } finally { setBusy(false); }
  };

  useEffect(() => {
    void load();
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/album?room=${encodeURIComponent(activeRoom)}&mode=meta`);
        if (!response.ok) return;
        const meta = await response.json();
        if (Number(meta.updatedAt) > updatedAt) void load();
      } catch { /* la sincronizzazione successiva riproverà */ }
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [activeRoom, updatedAt]);

  const save = async (next: Album[]) => {
    setAlbums(next);
    localStorage.setItem('malf_albums_local', JSON.stringify(next));
    try {
      // Each image is stored separately in private Vercel Blob; the album JSON stays small.
      for (const album of next) {
        for (const photo of album.photos || []) {
          if (!photo.data?.startsWith('data:image/')) continue;
          const blob = await (await fetch(photo.data)).blob();
          const response = await fetch(`/api/photo?room=${encodeURIComponent(activeRoom)}&id=${encodeURIComponent(photo.id)}`, {
            method: 'PUT', headers: { 'Content-Type': blob.type || 'image/jpeg' }, body: blob,
          });
          if (!response.ok) throw new Error(`Caricamento foto cloud fallito: ${response.status}`);
          const result = await response.json();
          photo.data = result.url;
        }
      }
      localStorage.setItem('malf_albums_local', JSON.stringify(next));
      const response = await fetch(`/api/album?room=${encodeURIComponent(activeRoom)}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next),
      });
      if (!response.ok) throw new Error('Cloud non raggiungibile');
      const result = await response.json();
      setUpdatedAt(Number(result.updatedAt) || Date.now());
      setError('');
    } catch {
      setError('Salvato su questo dispositivo; sincronizzazione cloud non riuscita.');
    }
  };

  const create = () => {
    if (!title.trim()) return;
    const next = [...albums, { id: crypto.randomUUID(), title: title.trim(), description: description.trim(), emoji: emoji.trim() || '📍', photos: [], order: albums.length }];
    setTitle(''); setDescription(''); setEmoji('📍');
    void save(next);
  };

  const upload = async (albumId: string, files: File[]) => {
    if (!files.length) return;
    setBusy(true);
    setError('');
    try {
      const added: Photo[] = [];
      for (const file of files) {
        const data = await compress(file);
        added.push({ id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, data, caption: 'Momento speciale ❤️', createdAt: Date.now() });
      }
      const next = albums.map((album) => album.id === albumId
        ? { ...album, photos: [...(album.photos || []), ...added], activeSlide: (album.photos || []).length + added.length - 1 }
        : album);
      await save(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Caricamento non riuscito');
    } finally { setBusy(false); }
  };

  const deleteCloudPhoto = async (photo: Photo) => {
    if (!photo.data?.startsWith('/api/photo')) return;
    try { await fetch(photo.data, { method: 'DELETE' }); } catch { /* la rimozione dall'album resta valida */ }
  };
  const confirmDelete = async () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'album') {
      const album = albums.find((item) => item.id === pendingDelete.albumId);
      if (album) for (const photo of album.photos || []) await deleteCloudPhoto(photo);
      await save(albums.filter((item) => item.id !== pendingDelete.albumId));
    } else {
      const album = albums.find((item) => item.id === pendingDelete.albumId);
      const photo = album?.photos.find((item) => item.id === pendingDelete.photoId);
      if (photo) await deleteCloudPhoto(photo);
      await save(albums.map((item) => item.id === pendingDelete.albumId
        ? { ...item, photos: item.photos.filter((photoItem) => photoItem.id !== pendingDelete.photoId), activeSlide: Math.max(0, Math.min(item.activeSlide || 0, item.photos.length - 2)) }
        : item));
    }
    setPendingDelete(null);
  };

  const reorder = (index: number, delta: number) => {
    const next = [...albums];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    next.forEach((album, order) => { album.order = order; });
    void save(next);
  };
  const rename = (id: string) => {
    void save(albums.map((album) => album.id === id ? { ...album, title: draft.trim() || album.title } : album));
    setEditing(null);
  };
  const updateCaption = (albumId: string, photoId: string, caption: string) => {
    void save(albums.map((album) => album.id === albumId ? { ...album, photos: album.photos.map((photo) => photo.id === photoId ? { ...photo, caption } : photo) } : album));
  };
  const navigateSlide = (albumId: string, direction: number) => {
    setAlbums((current) => {
      const next = current.map((album) => {
        if (album.id !== albumId || !album.photos.length) return album;
        const active = album.activeSlide || 0;
        return { ...album, activeSlide: (active + direction + album.photos.length) % album.photos.length };
      });
      localStorage.setItem('malf_albums_local', JSON.stringify(next));
      return next;
    });
  };
  const setSlideIndex = (albumId: string, index: number) => {
    setAlbums((current) => {
      const next = current.map((album) => album.id === albumId ? { ...album, activeSlide: index } : album);
      localStorage.setItem('malf_albums_local', JSON.stringify(next));
      return next;
    });
  };

  return (
    <div className="room-scroll">
      <header className="room-heading">
        <span className="eyebrow">MALF · STUDIO PHOTOGRAPHY</span><h1>Il nostro <em>album.</em></h1><p>Ogni fotografia tiene al sicuro un momento.</p>
        <div className="sync-line"><span className={busy ? 'sync-dot busy' : 'sync-dot'} />{busy ? 'Sincronizzazione…' : 'Sincronizzato col Cloud'}<button onClick={() => void load()}><RefreshCw size={14} /> Aggiorna</button></div>
        <div className="room-key"><label>Codice coppia</label><input value={room} onChange={(event) => setRoom(event.target.value)} /><button className="tiny-action" disabled={!room.trim()} onClick={() => { const key = room.trim(); if (!key) return; localStorage.setItem('malf_room_key', key); setActiveRoom(key); }}>Usa codice</button></div>
      </header>

      <section className="studio-letter">
        <span className="eyebrow">UNA LETTERA · I PRIMI SEI MESI</span><h2>Per la mia Mary</h2>
        <p>Amore, oggi sono ufficialmente 6 mesi che stiamo insieme. È la metà di un anno, anche se dentro di me mi sembra di conoscerti da una vita.</p>
        <p>In questi mesi abbiamo affrontato la vita insieme, con tutte le cose, belle o meno semplici, che ha da offrirci. Abbiamo vissuto momenti stupendi, scoperto insieme Trieste e Brescia e condiviso i cibi più diversi, ma abbiamo affrontato anche i momenti difficili, uscendone ogni volta più forti di prima.</p>
        <p>Sarò sincero: sei mesi fa non avrei mai pensato di essere in grado di affrontare una relazione, di sapermi prendere cura di un’altra persona o di trovare qualcuno con cui voler condividere tutto. Ma con te è stato diverso fin dal principio.</p>
        <p>Da quel giorno di marzo mi sono ripromesso di esserci per te in un modo totalmente nuovo per me. Con te ho scoperto cosa significa amare nel modo più vero e puro, e ogni giorno voglio continuare a dimostrartelo.</p>
        <strong>Mary, ti amo.</strong>
      </section>

      {error && <p className="notice">{error}</p>}
      <section className="create-album"><div><b>Un nuovo capitolo</b><small>Crea un album e raccogli i vostri ricordi.</small></div><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Titolo album" /><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Una breve descrizione" /><input value={emoji} onChange={(event) => setEmoji(event.target.value)} placeholder="Emoji / icona" aria-label="Emoji album" /><button onClick={create} disabled={!title.trim()}><Plus size={16} /> Crea album</button></section>

      {albums.length === 0 ? <div className="empty-state"><span>📸</span><h2>Nessun Album Presente</h2><p>Inizia a raccogliere i vostri ricordi creando il primo album.</p></div> : albums.map((album, index) => {
        const photos = album.photos || [];
        const activeIndex = Math.min(album.activeSlide || 0, Math.max(0, photos.length - 1));
        const activePhoto = photos[activeIndex];
        return <section className="album-card" key={album.id}>
          <div className="album-title"><span>{album.emoji || '📍'}</span><div>{editing === album.id ? <input value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && rename(album.id)} /> : <h2>{album.title}</h2>}<p>{album.description}</p></div>
            <button className="tiny-action" aria-label="Rinomina album" onClick={() => { setEditing(album.id); setDraft(album.title); }}><Pencil size={14} /></button>
            {editing === album.id && <button className="tiny-action" aria-label="Salva titolo" onClick={() => rename(album.id)}><Check size={15} /></button>}
            <button className="tiny-action" title="Elimina album" onClick={() => setPendingDelete({ kind: 'album', albumId: album.id })}><Trash2 size={14} /></button>
            <button className="tiny-action" title="Sposta su" disabled={index === 0} onClick={() => reorder(index, -1)}><ChevronUp size={15} /></button>
            <button className="tiny-action" title="Sposta giù" disabled={index === albums.length - 1} onClick={() => reorder(index, 1)}><ChevronDown size={15} /></button>
            <label className="upload-button"><Upload size={15} /> Aggiungi foto<input type="file" accept="image/*" multiple onChange={(event) => { if (event.target.files?.length) void upload(album.id, Array.from(event.target.files)); event.currentTarget.value = ''; }} /></label>
          </div>
          {photos.length === 0 ? <p className="empty-photos">Ancora nessuna foto in questo album</p> : <>
            <div className="photo-carousel" onTouchStart={(event) => { event.currentTarget.dataset.startX = String(event.touches[0].clientX); }} onTouchEnd={(event) => { const startX = Number(event.currentTarget.dataset.startX || 0); const delta = event.changedTouches[0].clientX - startX; if (delta < -40) navigateSlide(album.id, 1); if (delta > 40) navigateSlide(album.id, -1); }}>
              <img src={activePhoto.data} alt={activePhoto.caption || `Ricordo ${activeIndex + 1}`} />
              <div className="photo-carousel-caption"><span>{activePhoto.caption || 'Momento speciale ❤️'}</span><small>{activePhoto.createdAt ? new Date(activePhoto.createdAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Ricordo'}</small></div>
              {photos.length > 1 && <><button className="photo-carousel-arrow left" aria-label="Foto precedente" onClick={() => navigateSlide(album.id, -1)}><ChevronLeft size={20} /></button><button className="photo-carousel-arrow right" aria-label="Foto successiva" onClick={() => navigateSlide(album.id, 1)}><ChevronRight size={20} /></button></>}
              <button className="photo-carousel-delete" aria-label="Elimina questa foto" onClick={() => setPendingDelete({ kind: 'photo', albumId: album.id, photoId: activePhoto.id })}><Trash2 size={14} /></button>
            </div>
            <div className="photo-dots" aria-label="Seleziona fotografia">{photos.map((photo, photoIndex) => <button key={photo.id} className={photoIndex === activeIndex ? 'active' : ''} aria-label={`Mostra foto ${photoIndex + 1}`} onClick={() => setSlideIndex(album.id, photoIndex)} />)}</div>
            <div className="photo-caption-editor"><small>DIDASCALIA DEL RICORDO</small><input key={`${activePhoto.id}-${activePhoto.caption || ''}`} defaultValue={activePhoto.caption || ''} placeholder="Aggiungi una didascalia…" onBlur={(event) => updateCaption(album.id, activePhoto.id, event.target.value)} /></div>
          </>}
        </section>;
      })}

      {pendingDelete && <div className="site-modal-backdrop" onClick={() => setPendingDelete(null)}><section className="site-modal site-delete-modal" onClick={(event) => event.stopPropagation()}>
        <span className="eyebrow">CONFERMA ELIMINAZIONE</span><h2>{pendingDelete.kind === 'album' ? 'Rimuovere l’album?' : 'Rimuovere questa foto?'}</h2><p>{pendingDelete.kind === 'album' ? 'Questo album e tutte le foto contenute verranno eliminati per tutti.' : 'La foto selezionata verrà eliminata per tutti.'}</p>
        <div className="site-modal-actions"><button onClick={() => setPendingDelete(null)}>Annulla</button><button onClick={() => void confirmDelete()}>Rimuovi</button></div>
      </section></div>}
    </div>
  );
}
