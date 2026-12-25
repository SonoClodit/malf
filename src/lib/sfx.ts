// Small sounds made on the spot, with no files: paper, the click of a magnet. They can only start from a touch.
let context: AudioContext | null = null;

export function wakeSounds() {
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
  } catch { /* no sound, no problem */ }
}
// Released before the song starts, so it never competes with it.
export function closeSounds() {
  context?.close().catch(() => undefined);
  context = null;
}

function hiss(seconds: number, frequency: number, volume: number, q = 0.8) {
  if (!context || context.state !== 'running') return;
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2 * (0.5 + 0.5 * Math.random());
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = q;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start();
}
function thud(from: number, to: number, seconds: number, volume: number) {
  if (!context || context.state !== 'running') return;
  const now = context.currentTime;
  const tone = context.createOscillator();
  const gain = context.createGain();
  tone.frequency.setValueAtTime(from, now);
  tone.frequency.exponentialRampToValueAtTime(to, now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  tone.connect(gain).connect(context.destination);
  tone.start();
  tone.stop(now + seconds);
}

export const sounds = {
  ribbon: () => hiss(0.35, 2600, 0.25),
  tear: () => { hiss(0.42, 3400, 0.7, 0.5); hiss(0.2, 1500, 0.4); },
  // the magnet letting go, and the lid hitting its stop
  release: () => { hiss(0.025, 3800, 0.5, 2); thud(420, 160, 0.05, 0.25); },
  stop: (force: number) => { hiss(0.03, 2400, 0.8 * force, 2); thud(300, 90, 0.09, 0.6 * force); },
};
