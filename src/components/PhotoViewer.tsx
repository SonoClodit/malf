import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { Trash2, X } from 'lucide-react';
import type { Album } from '../lib/api';
import { albumPath, goBack, navigate } from '../lib/router';
import { formatDate } from '../lib/time';
import { useAlbums } from '../state/albums';
import { ConfirmSheet, Sheet } from './Sheet';

// Full-screen photos: swipe between them, edit the caption, delete. The URL follows the photo on screen.
export function PhotoViewer({ album, photoId, readOnly }: { album: Album; photoId: string; readOnly: boolean }) {
  const { setCaption, removePhoto } = useAlbums();
  const track = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { photos } = album;
  const index = Math.max(0, photos.findIndex((photo) => photo.id === photoId));
  const photo = photos[index];
  const close = () => goBack(albumPath(album.id));

  const align = () => { const el = track.current; if (el) el.scrollLeft = index * el.clientWidth; };
  // Only when the list changes or the viewer opens: during a swipe the finger is in charge.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(align, [photos.length]);

  const go = (to: number) => track.current?.scrollTo({ left: to * track.current.clientWidth, behavior: 'smooth' });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || document.querySelector('.sheet')) return;
      if (event.key === 'Escape') close();
      if (event.key === 'ArrowLeft') go(index - 1);
      if (event.key === 'ArrowRight') go(index + 1);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', align);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('resize', align); };
  });

  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const next = photos[Math.round(el.scrollLeft / (el.clientWidth || 1))];
    if (next && next.id !== photoId) navigate(albumPath(album.id, next.id), { replace: true });
  };

  const remove = () => {
    const neighbour = photos[index + 1] ?? photos[index - 1];
    if (neighbour) navigate(albumPath(album.id, neighbour.id), { replace: true });
    else close();
    removePhoto(album.id, photo.id);
  };

  return createPortal(
    <motion.div className="viewer" role="dialog" aria-modal="true" aria-label={`Foto di ${album.title}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
      <div className="viewer-track" ref={track} onScroll={onScroll}>
        {photos.map((item, i) => (
          <div className="viewer-slide" key={item.id}>
            {Math.abs(i - index) <= 2 && <img src={item.data} alt={item.caption || `Foto ${i + 1} di ${album.title}`} draggable={false} />}
          </div>
        ))}
      </div>
      <header className="viewer-bar">
        <button type="button" className="bar-button" aria-label="Chiudi" onClick={close}><X size={22} /></button>
        <span>{index + 1} di {photos.length}</span>
        {readOnly
          ? <span className="bar-space" />
          : <button type="button" className="bar-button" aria-label="Elimina foto" onClick={() => setConfirming(true)}><Trash2 size={19} /></button>}
      </header>
      {!readOnly && (
        <footer className="viewer-caption">
          <button type="button" onClick={() => setEditing(true)}>
            <b className={photo.caption ? '' : 'muted'}>{photo.caption || 'Aggiungi una didascalia'}</b>
            {photo.createdAt ? <small>Aggiunta il {formatDate(photo.createdAt)}</small> : null}
          </button>
        </footer>
      )}
      <Sheet open={editing} onClose={() => setEditing(false)} title="Didascalia">
        <CaptionForm value={photo.caption ?? ''} onSave={(caption) => { setEditing(false); if (caption !== (photo.caption ?? '')) setCaption(album.id, photo.id, caption); }} />
      </Sheet>
      <ConfirmSheet open={confirming} onClose={() => setConfirming(false)} title="Eliminare la foto?" text="Sparirà da entrambi i telefoni." action="Elimina" onConfirm={remove} />
    </motion.div>,
    document.body,
  );
}

function CaptionForm({ value, onSave }: { value: string; onSave: (caption: string) => void }) {
  const [caption, setCaption] = useState(value);
  const submit = (event: FormEvent) => { event.preventDefault(); onSave(caption.trim()); };
  return (
    <form className="form" onSubmit={submit}>
      <input autoFocus aria-label="Didascalia" value={caption} maxLength={300} placeholder="Cosa ricorda questa foto?" onChange={(event) => setCaption(event.target.value)} />
      <button type="submit" className="button primary">Salva</button>
    </form>
  );
}
