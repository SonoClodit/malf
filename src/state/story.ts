import { useEffect, useState } from 'react';
import type { Photo } from '../lib/api';
import { useAlbums } from './albums';

const MAX_PHOTOS = 24;

// The photos told by the gift: chosen once the albums are here, evenly across all of them.
// Later syncs must not restart the story.
export function useStoryPhotos() {
  const { albums, status } = useAlbums();
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  useEffect(() => {
    if (photos || status === 'loading') return;
    const all = albums.flatMap((album) => album.photos);
    const count = Math.min(MAX_PHOTOS, all.length);
    setPhotos(Array.from({ length: count }, (_, i) => all[Math.floor((i * all.length) / count)]));
  }, [albums, status, photos]);
  return photos;
}
