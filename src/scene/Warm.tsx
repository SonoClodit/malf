import { useEffect, useRef } from 'react';
import { addAfterEffect, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const PATIENCE_MS = 8000;

// Shader programs are what makes a scene slow to appear: compiled at the first frame, one after the other, they
// freeze the phone. Here they compile together and in the background; the scene starts drawing when they are done.
// `onFrame` receives the first complete frame while it can still be copied.
// `offscreen` is for scenes drawn through Effects: a program made for the screen would not fit there.
export function Warm({ version = '', offscreen = false, onFrame, onReady, onShown }: { version?: string; offscreen?: boolean; onFrame?: (canvas: HTMLCanvasElement) => void; onReady: () => void; onShown: () => void }) {
  const { gl, scene, camera } = useThree();
  const done = useRef({ onFrame, onReady, onShown });
  done.current = { onFrame, onReady, onShown };
  const frames = useRef(0);

  useEffect(() => {
    let waiting = true;
    const finish = () => { if (waiting) { waiting = false; done.current.onReady(); } };
    const target = offscreen ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }) : null;
    const previous = gl.getRenderTarget();
    if (target) gl.setRenderTarget(target);
    gl.compileAsync(scene, camera).then(finish, finish);
    if (target) { gl.setRenderTarget(previous); target.dispose(); }
    const id = window.setTimeout(finish, PATIENCE_MS);
    return () => { waiting = false; window.clearTimeout(id); };
  }, [gl, scene, camera, offscreen, version]);

  useFrame(() => {
    frames.current += 1;
    if (frames.current !== 2) return; // the first one has no reflections yet
    const stop = addAfterEffect(() => {
      stop();
      done.current.onFrame?.(gl.domElement);
      requestAnimationFrame(() => done.current.onShown());
    });
  });
  return null;
}
