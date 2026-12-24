import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

// Colour grading: burgundy in the shadows, amber in the lights, a little more saturation, darker corners.
const GRADE = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float light = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = max(mix(vec3(light), c, 1.1), 0.0);
      float k = smoothstep(0.0, 0.7, light);
      c = c * mix(vec3(1.03, 0.97, 1.02), vec3(1.03, 1.0, 0.94), k) + vec3(0.012, 0.002, 0.006) * (1.0 - k);
      vec2 d = vUv - 0.5;
      gl_FragColor = vec4(c * (1.0 - 0.55 * dot(d, d)), 1.0);
    }`,
};

// The scene is drawn in high dynamic range; bright emissive parts bloom, then ACES filmic tone mapping
// brings everything to the screen. The priority in useFrame replaces the default render.
export function Effects() {
  const { gl, scene, camera, size, viewport } = useThree();
  const composer = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const c = new EffectComposer(gl, target);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.55, 0.95));
    c.addPass(new ShaderPass(GRADE));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera]);
  useEffect(() => {
    composer.setPixelRatio(viewport.dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, viewport.dpr]);
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.15;
    return () => { composer.passes.forEach((pass) => pass.dispose()); composer.dispose(); };
  }, [gl, composer]);
  useFrame((_, dt) => composer.render(dt), 1);
  return null;
}
