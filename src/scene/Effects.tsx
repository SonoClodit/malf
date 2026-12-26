import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { compileScene } from './compile';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

// Colour grading: burgundy in the shadows, amber in the lights, a little more saturation, darker corners.
const GRADE = {
  uniforms: { tDiffuse: { value: null }, saturation: { value: 1.1 }, low: { value: new THREE.Color(1.03, 0.97, 1.02) }, high: { value: new THREE.Color(1.03, 1, 0.94) } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float saturation; uniform vec3 low; uniform vec3 high; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float light = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = max(mix(vec3(light), c, saturation), 0.0);
      float k = smoothstep(0.0, 0.7, light);
      c = c * mix(low, high, k) + vec3(0.012, 0.002, 0.006) * (1.0 - k);
      vec2 d = vUv - 0.5;
      gl_FragColor = vec4(c * (1.0 - 0.55 * dot(d, d)), 1.0);
    }`,
};

// The scene is drawn in high dynamic range; bright emissive parts bloom, then ACES filmic tone mapping
// brings everything to the screen. The priority in useFrame replaces the default render.
// `low` and `high` tint the shadows and the lights: every film of the cinema has its own.
export type Grade = { low: THREE.Color; high: THREE.Color };
export function Effects({ grade, bloom = 0.42, exposure = 1.15, onReady }: { grade?: Grade; bloom?: number; exposure?: number; onReady?: () => void }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const composer = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const c = new EffectComposer(gl, target);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), bloom, 0.55, 0.95));
    const look = new ShaderPass(GRADE);
    if (grade) { look.uniforms.saturation.value = 1.14; (look.uniforms.low.value as THREE.Color).copy(grade.low); (look.uniforms.high.value as THREE.Color).copy(grade.high); }
    c.addPass(look);
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, grade, bloom]);
  useEffect(() => {
    composer.setPixelRatio(viewport.dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, viewport.dpr]);
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    const before = gl.toneMappingExposure;
    gl.toneMappingExposure = exposure;
    return () => { gl.toneMappingExposure = before; composer.passes.forEach((pass) => pass.dispose()); composer.dispose(); };
  }, [gl, composer, exposure]);
  // With `onReady` it first compiles in the background everything it will draw, and until then nothing is drawn.
  const idle = useRef(onReady !== undefined);
  useEffect(() => {
    if (!onReady) return;
    let over = false;
    idle.current = true;
    const start = () => { if (!over && idle.current) { idle.current = false; onReady(); } };
    const stop = compileScene(gl, scene, camera, composer.renderTarget1, start);
    const id = window.setTimeout(start, 6000);
    return () => { over = true; stop(); window.clearTimeout(id); };
  }, [gl, scene, camera, composer, onReady]);
  useFrame((_, dt) => { if (!idle.current) composer.render(dt); }, 1);
  return null;
}
