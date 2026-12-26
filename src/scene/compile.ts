import * as THREE from 'three';

// Compiles in the background every shader of the scene, then calls `done`. three's own compileAsync breaks when a
// material is thrown away while it waits (leaving a room that is still getting ready): here such a material is skipped.
// Returns how to stop waiting.
export function compileScene(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, target: THREE.WebGLRenderTarget | null, done: () => void) {
  const before = gl.getRenderTarget();
  if (target) gl.setRenderTarget(target);
  const waiting = gl.compile(scene, camera);
  if (target) gl.setRenderTarget(before);
  const check = () => {
    waiting.forEach((material) => {
      const program = (gl.properties.get(material) as { currentProgram?: { isReady: () => boolean } }).currentProgram;
      if (!program || program.isReady()) waiting.delete(material);
    });
    if (waiting.size === 0) { window.clearInterval(id); done(); }
  };
  const id = window.setInterval(check, 10);
  return () => window.clearInterval(id);
}
