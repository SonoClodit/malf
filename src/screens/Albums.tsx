import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Check, Ellipsis, GripHorizontal, ImagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { Page } from '../components/Page';
import { PhotoSorter } from '../components/PhotoSorter';
import { PhotoViewer } from '../components/PhotoViewer';
import { ConfirmSheet, Sheet } from '../components/Sheet';
import { BUILT_IN_ALBUM } from '../data/content';
import type { Album } from '../lib/api';
import { albumPath, goBack, navigate } from '../lib/router';
import { useAlbums, type AlbumFields } from '../state/albums';

const photoCount = (n: number) => (n === 0 ? 'Nessuna foto' : `${n} foto`);

export function AlbumsScreen() {
  const { albums, status, create } = useAlbums();
  const [creating, setCreating] = useState(false);
  return (
    <Page id="albums" title="Studio" action={<button type="button" className="bar-button" aria-label="Nuovo album" onClick={() => setCreating(true)}><Plus size={24} /></button>}>
      {status === 'offline' && <p className="notice">Sei offline: vedi l’ultima copia salvata su questo telefono.</p>}
      <div className="library">
        {albums.map((album) => <AlbumTile key={album.id} album={album} />)}
        <AlbumTile album={BUILT_IN_ALBUM} />
        <button type="button" className="album-tile new" onClick={() => setCreating(true)}>
          <span className="cover"><Plus size={28} strokeWidth={1.6} /></span>
          <b>Nuovo album</b>
          <small>{albums.length ? 'Un altro capitolo' : 'Il vostro primo capitolo'}</small>
        </button>
      </div>
      <Sheet open={creating} onClose={() => setCreating(false)} title="Nuovo album">
        <AlbumForm action="Crea album" onSave={(fields) => { setCreating(false); navigate(albumPath(create(fields))); }} />
      </Sheet>
    </Page>
  );
}

function AlbumTile({ album }: { album: Album }) {
  const cover = album.photos[0];
  return (
    <button type="button" className="album-tile" onClick={() => navigate(albumPath(album.id))}>
      <span className="cover">{cover ? <img src={cover.thumb ?? cover.data} alt="" loading="lazy" /> : <span className="cover-emoji">{album.emoji || '📍'}</span>}</span>
      <b>{album.title}</b>
      <small>{photoCount(album.photos.length)}</small>
    </button>
  );
}

function AlbumForm({ album, action, onSave }: { album?: Album; action: string; onSave: (fields: AlbumFields) => void }) {
  const [form, setForm] = useState<AlbumFields>({ title: album?.title ?? '', description: album?.description ?? '', emoji: album?.emoji ?? '📍' });
  const field = (key: keyof AlbumFields) => ({ value: form[key], onChange: (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value }) });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (form.title.trim()) onSave({ title: form.title.trim(), description: form.description.trim(), emoji: form.emoji.trim() || '📍' });
  };
  return (
    <form className="form" onSubmit={submit}>
      <div className="form-row">
        <label>Titolo<input autoFocus={!album} maxLength={80} placeholder="Trieste" {...field('title')} /></label>
        <label>Emoji<input className="center" maxLength={8} {...field('emoji')} /></label>
      </div>
      <label>Descrizione<input maxLength={200} placeholder="Facoltativa" {...field('description')} /></label>
      <button type="submit" className="button primary" disabled={!form.title.trim()}>{action}</button>
    </form>
  );
}

export function AlbumScreen({ albumId, photoId }: { albumId: string; photoId?: string }) {
  const { albums, status, upload, edit, move, remove, addPhotos } = useAlbums();
  const [panel, setPanel] = useState<'menu' | 'edit' | 'delete' | null>(null);
  const [sorting, setSorting] = useState(false);
  const readOnly = albumId === BUILT_IN_ALBUM.id;
  const position = albums.findIndex((item) => item.id === albumId);
  const album = readOnly ? BUILT_IN_ALBUM : albums[position];

  if (!album) {
    return (
      <Page id={`album:${albumId}`} title="Studio" back="/album" backLabel="Torna allo Studio">
        <div className="empty"><p>{status === 'loading' ? 'Apro l’album…' : 'Questo album non c’è più.'}</p></div>
      </Page>
    );
  }

  if (sorting) {
    const done = () => setSorting(false);
    return (
      <Page
        id={`album:${albumId}`}
        title="Riordina foto"
        back="/album"
        onBack={done}
        backLabel="Torna all’album"
        action={<button type="button" className="bar-button" aria-label="Fine" onClick={done}><Check size={23} /></button>}
      >
        <p className="lead">Tieni premuta una foto e trascinala. La prima è la copertina dell’album.</p>
        <PhotoSorter album={album} />
      </Page>
    );
  }

  const uploading = upload?.albumId === album.id ? upload : null;
  const picker = !readOnly && (
    <label className={upload ? 'add-photos busy' : 'add-photos'}>
      <ImagePlus size={24} strokeWidth={1.6} />
      <span>{uploading ? `${uploading.done} di ${uploading.total}` : 'Aggiungi foto'}</span>
      <input type="file" accept="image/*" multiple disabled={upload !== null} onChange={(event) => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = '';
        if (files.length) void addPhotos(album.id, files);
      }} />
    </label>
  );

  return (
    <Page
      id={`album:${albumId}`}
      title={album.title}
      subtitle={photoCount(album.photos.length)}
      back="/album"
      backLabel="Torna allo Studio"
      action={!readOnly && <button type="button" className="bar-button" aria-label="Opzioni album" onClick={() => setPanel('menu')}><Ellipsis size={22} /></button>}
    >
      {album.description && <p className="lead">{album.description}</p>}
      <div className="photo-grid">
        {picker}
        {album.photos.map((photo, i) => (
          <button type="button" key={photo.id} aria-label={photo.caption || `Apri foto ${i + 1}`} onClick={() => navigate(albumPath(album.id, photo.id))}>
            <img src={photo.thumb ?? photo.data} alt="" loading="lazy" />
          </button>
        ))}
      </div>

      {photoId && album.photos.length > 0 && <PhotoViewer album={album} photoId={photoId} readOnly={readOnly} />}

      <Sheet open={panel === 'menu'} onClose={() => setPanel(null)} title={album.title}>
        <div className="menu">
          <button type="button" onClick={() => setPanel('edit')}><Pencil size={18} /> Modifica album</button>
          <button type="button" disabled={album.photos.length < 2} onClick={() => { setPanel(null); setSorting(true); }}><GripHorizontal size={18} /> Riordina foto</button>
          <button type="button" disabled={position <= 0} onClick={() => { move(album.id, -1); setPanel(null); }}><ArrowUp size={18} /> Sposta album prima</button>
          <button type="button" disabled={position === albums.length - 1} onClick={() => { move(album.id, 1); setPanel(null); }}><ArrowDown size={18} /> Sposta album dopo</button>
          <button type="button" className="danger" onClick={() => setPanel('delete')}><Trash2 size={18} /> Elimina album</button>
        </div>
      </Sheet>
      <Sheet open={panel === 'edit'} onClose={() => setPanel(null)} title="Modifica album">
        <AlbumForm album={album} action="Salva" onSave={(fields) => { edit(album.id, fields); setPanel(null); }} />
      </Sheet>
      <ConfirmSheet
        open={panel === 'delete'}
        onClose={() => setPanel(null)}
        title={`Eliminare «${album.title}»?`}
        text="L’album e tutte le sue foto spariranno da entrambi i telefoni."
        action="Elimina"
        onConfirm={() => { goBack('/album'); remove(album.id); }}
      />
    </Page>
  );
}
