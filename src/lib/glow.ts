import type { PointerEvent } from 'react';

// Writes the pointer position into CSS variables so a card can light up under the finger.
export function glowFollow(event: PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--gx', `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty('--gy', `${event.clientY - rect.top}px`);
}
