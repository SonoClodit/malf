import { readJson, writeStorage } from './storage';

// The last view of the palazzo, kept on this device: the city is there at once while the real one gets ready behind it.
// It is the first frame of the scene, so the two match exactly. Size, dress and app version must be the same, or it
// is not used.
const KEY = 'malf_vista_v1';
const WIDTH = 1.5; // image pixels per screen pixel
const CALM_MS = 3000;
type View = { of: string; image: string };
const name = (christmas: boolean) => `${window.innerWidth}x${window.innerHeight}${christmas ? ' natale' : ''} ${import.meta.url.split('/').pop()}`;

export function lastView(christmas: boolean): string | null {
  const view = readJson<View | null>(KEY, null);
  return view?.of === name(christmas) ? view.image : null;
}

// The frame is taken now but read later: reading it at once would hold the phone until it is fully drawn.
export function rememberView(christmas: boolean, canvas: HTMLCanvasElement) {
  if (lastView(christmas)) return;
  const of = name(christmas);
  const scale = Math.min(1, (WIDTH * canvas.clientWidth) / canvas.width);
  createImageBitmap(canvas).then((frame) => {
    window.setTimeout(() => {
      const copy = document.createElement('canvas');
      copy.width = Math.round(frame.width * scale);
      copy.height = Math.round(frame.height * scale);
      copy.getContext('2d')!.drawImage(frame, 0, 0, copy.width, copy.height);
      frame.close();
      writeStorage(KEY, { of, image: copy.toDataURL('image/jpeg', 0.82) } satisfies View);
    }, CALM_MS);
  }).catch(() => undefined); // without it the city fades in as usual
}
