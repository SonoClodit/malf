import { useEffect, useState } from 'react';
import type { Photo } from '../lib/api';
import { useAlbums } from './albums';

const MAX_PHOTOS = 24;
const FALLBACK: Photo[] = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'hands'].map((id) => ({ id, data: `/media/${id}.jpeg` }));

// The photos told by the gift: chosen once the albums are here, evenly across all of them.
// Later syncs must not restart the story.
export function useStoryPhotos() {
  const { albums, status } = useAlbums();
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  useEffect(() => {
    if (photos || status === 'loading') return;
    const all = albums.flatMap((album) => album.photos);
    const count = Math.min(MAX_PHOTOS, all.length);
    setPhotos(count ? Array.from({ length: count }, (_, i) => all[Math.floor((i * all.length) / count)]) : FALLBACK);
  }, [albums, status, photos]);
  return photos;
}
