import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { Christmas, GIFT } from './Christmas';

export type Zone = 'album' | 'bistro' | 'universe' | 'gift';

// Night-only palette from the MALF identity: burgundy depth, dusty rose, warm ivory, candlelight.
const PALETTE = {
  skyTop: '#2A0A14',
  horizon: '#3D1120',
  wall: '#4A1A2A',
  trim: '#E9D9C8',
  stone: '#241017',
  iron: '#1A0A10',
  glass: '#2B1A22',
  candle: '#FFB86C',
  rose: '#C5949E',
  roseLight: '#E2BCC3',
  ivory: '#F9F4EA',
  ground: '#2A0A14',
};

// Anchors are in building-local space (the group is offset by BASE_Y).
const BASE_Y = -0.55;
// Badge anchors, each centred on its point: the shopfronts on the sidewalk just under the windows, the
// rooftop on the front of the cornice, so no badge covers a sign, a window or the terrace.
const ANCHOR: Record<Zone, THREE.Vector3> = {
  album: new THREE.Vector3(-1.05, -0.27, 1.9),
  bistro: new THREE.Vector3(1.05, -0.27, 1.9),
  universe: new THREE.Vector3(0, 2.95, 1.38),
  gift: GIFT.clone().setY(GIFT.y + 0.88),
};
export const ANCHOR_WORLD: Record<Zone, THREE.Vector3> = Object.fromEntries(
  (Object.keys(ANCHOR) as Zone[]).map((z) => [z, ANCHOR[z].clone().add(new THREE.Vector3(0, BASE_Y, 0))]),
) as Record<Zone, THREE.Vector3>;

// Camera poses for the cinematic fly-in: position and look-at point for each zone.
const ZONE_POSE: Record<Zone, { pos: THREE.Vector3; look: THREE.Vector3 }> = {
  album: { pos: new THREE.Vector3(-1.05, 0.2, 3.7), look: ANCHOR_WORLD.album.clone().setY(0.45) },
  bistro: { pos: new THREE.Vector3(1.05, 0.2, 3.7), look: ANCHOR_WORLD.bistro.clone().setY(0.45) },
  universe: { pos: new THREE.Vector3(0, 3.7, 5.2), look: new THREE.Vector3(0, 2.7, 0) },
  gift: { pos: new THREE.Vector3(1.5, 3.75, 2.7), look: new THREE.Vector3(0.62, 3.05, 0.3) },
};
const HOME_POSE = { pos: new THREE.Vector3(7.2, 5.2, 10.4), look: new THREE.Vector3(0, 0.6, 0) };

const tmpV = new THREE.Vector3();
const UNIT = new THREE.Vector3(1, 1, 1);
const HOVER = new THREE.Vector3(1.04, 1.04, 1.04);

// Night sky: a vertical gradient dome in the palette, so the horizon matches the fog.
const SKY_VERTEX = 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SKY_FRAGMENT = `
  varying vec3 vDir;
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    gl_FragColor = vec4(mix(uHorizon, uTop, smoothstep(0.0, 0.35, h)), 1.0);
  }`;

function NightSky() {
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    uniforms: {
      uTop: { value: new THREE.Color(PALETTE.skyTop) },
      uHorizon: { value: new THREE.Color(PALETTE.horizon) },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  }), []);
  return (
    <mesh renderOrder={-1} material={material}>
      <sphereGeometry args={[400, 48, 24]} />
    </mesh>
  );
}

// Painted signage: drawn once on a canvas texture, so no remote font is needed.
function useSignTexture(text: string) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = PALETTE.skyTop;
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = PALETTE.roseLight;
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, 492, 108);
      ctx.fillStyle = PALETTE.rose;
      ctx.font = '500 58px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 256, 68);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [text]);
}

function Zone3D({ zone, position, onZone, children }: { zone: Zone; position: [number, number, number]; onZone: (z: Zone) => void; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const hover = useRef(false);
  useFrame((_, dt) => {
    if (ref.current) ref.current.scale.lerp(tmpV.copy(hover.current ? HOVER : UNIT), 1 - Math.exp(-dt * 13));
  });
  const stop = (e: ThreeEvent<PointerEvent | MouseEvent>) => e.stopPropagation();
  return (
    <group
      ref={ref}
      position={position}
      onPointerOver={(e) => { stop(e); hover.current = true; document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { hover.current = false; document.body.style.cursor = ''; }}
      onClick={(e) => { stop(e); onZone(zone); }}
    >
      {children}
    </group>
  );
}

// Pavement: a lit, shadow-receiving disc. Its alpha is a grey radial map, so it fades to nothing at the
// rim and no edge can show on the horizon. The colour is lifted from the sky so the sidewalk reads.
function Pavement({ snow }: { snow: boolean }) {
  const alpha = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgb(255, 255, 255)');
      g.addColorStop(0.3, 'rgb(255, 255, 255)');
      g.addColorStop(1, 'rgb(0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.92, 0]} receiveShadow>
      <planeGeometry args={[60, 60]} />
      <meshStandardMaterial color={snow ? '#8D6C76' : '#4A2632'} roughness={1} alphaMap={alpha} transparent depthWrite={false} />
    </mesh>
  );
}

function Building({ onZone, christmas, opening }: { onZone: (z: Zone) => void; christmas: boolean; opening: boolean }) {
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: PALETTE.glass, roughness: 0.08, metalness: 0.55, emissive: PALETTE.candle, emissiveIntensity: 1.9 }), []);
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ color: PALETTE.wall, roughness: 0.86 }), []);
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: PALETTE.stone, roughness: 0.9 }), []);
  const trim = useMemo(() => new THREE.MeshStandardMaterial({ color: PALETTE.trim, roughness: 0.6 }), []);
  const iron = useMemo(() => new THREE.MeshStandardMaterial({ color: PALETTE.iron, roughness: 0.5, metalness: 0.6 }), []);
  const candle = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FFE0B0', emissive: PALETTE.candle, emissiveIntensity: 2.6 }), []);
  const rooftopLight = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FFD9A8', emissive: PALETTE.candle, emissiveIntensity: 3.2 }), []);
  const albumSign = useSignTexture('MALF STUDIO');
  const bistroSign = useSignTexture('BISTROT');
  const windowsUpper = [-1.42, -0.48, 0.48, 1.42];
  const bulbs = Array.from({ length: 14 }, (_, i) => -1.7 + (i * 3.4) / 13);

  return (
    <group position={[0, BASE_Y, 0]}>
      {/* plinth, brownstone block, cornice and parapet */}
      <mesh position={[0, -0.23, 0]} receiveShadow material={stone}><boxGeometry args={[5.4, 0.22, 3.5]} /></mesh>
      <mesh position={[0, 1.34, 0]} castShadow receiveShadow material={wall}><boxGeometry args={[3.95, 2.9, 2.25]} /></mesh>
      <mesh position={[0, 2.83, 0]} castShadow material={trim}><boxGeometry args={[4.22, 0.16, 2.5]} /></mesh>
      <mesh position={[0, 3.04, 0]} castShadow material={stone}><boxGeometry args={[4.5, 0.18, 2.75]} /></mesh>
      <mesh position={[0, 1.63, 1.17]} material={trim}><boxGeometry args={[3.9, 0.055, 0.07]} /></mesh>
      <mesh position={[0, 0.82, 1.17]} material={trim}><boxGeometry args={[3.9, 0.04, 0.06]} /></mesh>

      {/* upper floor: framed windows with reflective glass, lit from within */}
      {windowsUpper.map((x) => (
        <group key={x}>
          <mesh position={[x, 2.05, 1.16]} castShadow material={iron}><boxGeometry args={[0.6, 0.74, 0.05]} /></mesh>
          <mesh position={[x, 2.05, 1.195]} material={glass}><boxGeometry args={[0.5, 0.64, 0.02]} /></mesh>
          <mesh position={[x, 2.05, 1.23]} material={iron}><boxGeometry args={[0.5, 0.03, 0.02]} /></mesh>
          <mesh position={[x, 2.43, 1.2]} material={trim}><boxGeometry args={[0.74, 0.07, 0.12]} /></mesh>
        </group>
      ))}

      {/* fire escape on the east face */}
      <group position={[2.0, 0, 0.25]}>
        {[0.84, 1.72, 2.5].map((y) => (
          <group key={y}>
            <mesh position={[0.38, y, 0]} castShadow material={iron}><boxGeometry args={[0.8, 0.045, 0.7]} /></mesh>
            <mesh position={[0.38, y + 0.36, 0.35]} material={iron}><boxGeometry args={[0.8, 0.02, 0.02]} /></mesh>
            <mesh position={[0.38, y + 0.36, -0.35]} material={iron}><boxGeometry args={[0.8, 0.02, 0.02]} /></mesh>
            <mesh position={[0.77, y + 0.36, 0]} material={iron}><boxGeometry args={[0.02, 0.02, 0.7]} /></mesh>
          </group>
        ))}
        {[0, 1].map((i) => (
          <mesh key={i} position={[0.02 + i * 0.3, 1.28, 0.18 - i * 0.36]} rotation={[0, 0, 0.9]} material={iron} castShadow>
            <boxGeometry args={[0.03, 0.95, 0.03]} />
          </mesh>
        ))}
        {[0.42, 1.3].map((y) => <mesh key={y} position={[0.02, y, 0]} material={iron}><boxGeometry args={[0.03, 0.9, 0.03]} /></mesh>)}
      </group>

      {/* Album shopfront with its sign */}
      <Zone3D zone="album" position={[-1.05, 0.48, 1.25]} onZone={onZone}>
        <mesh castShadow material={wall}><boxGeometry args={[1.5, 1.32, 0.18]} /></mesh>
        <mesh position={[0, -0.02, 0.1]} material={iron}><boxGeometry args={[1.2, 0.94, 0.05]} /></mesh>
        <mesh position={[-0.3, 0.14, 0.14]} material={candle}><boxGeometry args={[0.36, 0.44, 0.02]} /></mesh>
        <mesh position={[0.3, 0.14, 0.14]} material={candle}><boxGeometry args={[0.36, 0.44, 0.02]} /></mesh>
        <mesh position={[0, 0.79, 0.14]}><planeGeometry args={[1.3, 0.32]} /><meshStandardMaterial map={albumSign} emissiveMap={albumSign} emissive="#FFFFFF" emissiveIntensity={1.2} /></mesh>
      </Zone3D>

      {/* Bistrot shopfront: an open niche (1.2 x 0.94, z from -0.12 to 0.12) with the table standing inside it */}
      <Zone3D zone="bistro" position={[1.05, 0.48, 1.25]} onZone={onZone}>
        <mesh position={[0, 0.555, 0]} castShadow material={wall}><boxGeometry args={[1.5, 0.21, 0.18]} /></mesh>
        <mesh position={[0, -0.575, 0]} castShadow material={wall}><boxGeometry args={[1.5, 0.17, 0.18]} /></mesh>
        {[-0.675, 0.675].map((x) => <mesh key={x} position={[x, -0.02, 0]} castShadow material={wall}><boxGeometry args={[0.15, 0.94, 0.18]} /></mesh>)}
        {[-0.585, 0.585].map((x) => <mesh key={x} position={[x, -0.02, 0.1]} material={iron}><boxGeometry args={[0.03, 0.94, 0.05]} /></mesh>)}
        {[-0.475, 0.435].map((y) => <mesh key={y} position={[0, y, 0.1]} material={iron}><boxGeometry args={[1.2, 0.03, 0.05]} /></mesh>)}
        <mesh position={[0, -0.02, -0.11]}><planeGeometry args={[1.2, 0.94]} /><meshStandardMaterial color="#6B2A2A" emissive={PALETTE.candle} emissiveIntensity={0.16} roughness={0.9} /></mesh>
        <mesh position={[0, -0.2, 0]} scale={[1, 1, 0.26]}><cylinderGeometry args={[0.32, 0.32, 0.03, 32]} /><meshStandardMaterial color="#B98A6E" roughness={0.5} /></mesh>
        <mesh position={[0, -0.34, 0]} material={iron}><cylinderGeometry args={[0.02, 0.03, 0.27, 10]} /></mesh>
        {[-0.12, 0.12].map((x) => <mesh key={x} position={[x, -0.105, 0]} material={candle}><cylinderGeometry args={[0.018, 0.018, 0.16, 8]} /></mesh>)}
        <mesh position={[0, 0.79, 0.14]}><planeGeometry args={[1.3, 0.32]} /><meshStandardMaterial map={bistroSign} emissiveMap={bistroSign} emissive="#FFFFFF" emissiveIntensity={1.2} /></mesh>
      </Zone3D>

      {/* Rooftop: pergola with warm string lights */}
      {/* Rooftop terrace: deck seated on the parapet (top at y 3.13), slim railing, pergola, one table, two stools */}
      <Zone3D zone="universe" position={[0, 3.19, 0]} onZone={onZone}>
        <mesh receiveShadow><boxGeometry args={[2.7, 0.12, 1.85]} /><meshStandardMaterial color="#5A3A34" roughness={0.8} /></mesh>
        {/* railing: thin iron rail on posts around the deck edge */}
        <mesh position={[0, 0.17, 0.915]} material={iron}><boxGeometry args={[2.7, 0.03, 0.03]} /></mesh>
        <mesh position={[0, 0.17, -0.915]} material={iron}><boxGeometry args={[2.7, 0.03, 0.03]} /></mesh>
        <mesh position={[1.335, 0.17, 0]} material={iron}><boxGeometry args={[0.03, 0.03, 1.85]} /></mesh>
        <mesh position={[-1.335, 0.17, 0]} material={iron}><boxGeometry args={[0.03, 0.03, 1.85]} /></mesh>
        {[-1.335, 1.335].flatMap((x) => [-0.915, 0.915].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.08, z]} material={iron}><boxGeometry args={[0.03, 0.18, 0.03]} /></mesh>
        )))}
        {/* pergola over the back of the deck */}
        {[-1.05, 1.05].map((x) => <mesh key={x} position={[x, 0.48, -0.58]} castShadow material={iron}><boxGeometry args={[0.07, 1.05, 0.07]} /></mesh>)}
        <mesh position={[0, 1.0, -0.58]} material={iron}><boxGeometry args={[2.2, 0.07, 0.07]} /></mesh>
        {bulbs.map((x, i) => <mesh key={i} position={[x * 0.62, 0.98 - Math.sin((x + 1.7) * 0.9) * 0.05, -0.58]} material={rooftopLight}><sphereGeometry args={[0.028, 8, 8]} /></mesh>)}
        {/* low round table with a candle lantern */}
        <mesh position={[0, 0.178, 0.3]} castShadow material={iron}><cylinderGeometry args={[0.025, 0.025, 0.235, 10]} /></mesh>
        <mesh position={[0, 0.31, 0.3]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.03, 28]} /><meshStandardMaterial color="#8E5F48" roughness={0.5} /></mesh>
        <mesh position={[0, 0.355, 0.3]} material={candle}><cylinderGeometry args={[0.04, 0.05, 0.08, 12]} /></mesh>
        {/* two minimal stools */}
        {[-0.45, 0.45].map((x) => (
          <group key={x} position={[x, 0, 0.3]}>
            <mesh position={[0, 0.09, 0]} material={iron}><cylinderGeometry args={[0.02, 0.02, 0.06, 10]} /></mesh>
            <mesh position={[0, 0.15, 0]} castShadow material={iron}><cylinderGeometry args={[0.09, 0.09, 0.04, 20]} /></mesh>
          </group>
        ))}
      </Zone3D>

      {christmas && <Christmas opening={opening} onOpen={() => onZone('gift')} />}

      {/* street lamps */}
      {[-2.2, 2.2].map((x) => (
        <group key={x} position={[x, -0.35, 1.9]}>
          <mesh position={[0, 0.55, 0]} castShadow material={iron}><cylinderGeometry args={[0.035, 0.05, 1.1, 10]} /></mesh>
          <mesh position={[0, 1.13, 0]} material={candle}><sphereGeometry args={[0.13, 16, 16]} /></mesh>
        </group>
      ))}
    </group>
  );
}

// Camera: home orbit by default; when a zone is chosen it flies in with a damped lerp.
function CameraRig({ flyTo }: { flyTo: Zone | null }) {
  const controls = useRef<React.ElementRef<typeof OrbitControls>>(null);
  useFrame((state, dt) => {
    const c = controls.current;
    if (!c) return;
    if (flyTo) {
      const pose = ZONE_POSE[flyTo];
      const k = 1 - Math.exp(-dt * 3.4);
      state.camera.position.lerp(pose.pos, k);
      c.target.lerp(pose.look, k);
      c.enabled = false;
      c.update();
    } else {
      const k = 1 - Math.exp(-dt * 2.2);
      state.camera.position.lerp(HOME_POSE.pos, k * 0.08);
      c.target.lerp(HOME_POSE.look, k * 0.08);
      c.enabled = true;
      c.update();
    }
  });
  useEffect(() => { if (controls.current) controls.current.enabled = !flyTo; }, [flyTo]);
  return (
    <OrbitControls
      ref={controls}
      enablePan={false}
      enableDamping
      dampingFactor={0.085}
      autoRotate={!flyTo}
      autoRotateSpeed={0.35}
      minPolarAngle={Math.PI / 3.5}
      maxPolarAngle={Math.PI / 2.05}
      minDistance={5}
      maxDistance={14}
      rotateSpeed={0.6}
      target={[0, 0.6, 0]}
    />
  );
}

// Projects each zone anchor to screen space and moves the DOM badges there. No drei Html involved.
// Keeps each badge fully inside the screen, however the palazzo is turned.
const SCREEN_MARGIN = 14;
function BadgeProjector({ refs }: { refs: Record<Zone, HTMLElement | null> }) {
  const { camera, size } = useThree();
  // Badge widths are measured once per badge, not every frame, to avoid forcing layout in the loop.
  const widths = useRef<Partial<Record<Zone, number>>>({});
  useFrame(() => {
    (Object.keys(ANCHOR_WORLD) as Zone[]).forEach((zone) => {
      const el = refs[zone];
      if (!el) return;
      if (widths.current[zone] === undefined) widths.current[zone] = el.offsetWidth;
      const half = (widths.current[zone] ?? 0) / 2;
      tmpV.copy(ANCHOR_WORLD[zone]).project(camera);
      const raw = (tmpV.x * 0.5 + 0.5) * size.width;
      const min = half + SCREEN_MARGIN;
      const max = Math.max(min, size.width - half - SCREEN_MARGIN);
      const x = Math.min(Math.max(raw, min), max);
      const y = (-tmpV.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      el.style.opacity = tmpV.z > 1 ? '0' : '1';
    });
  });
  return null;
}

// Night lighting: low warm ambient, a cool moon for contrast, and candlelight inside the shopfronts.
function Lighting() {
  return (
    <>
      <ambientLight intensity={0.32} color="#FFD9B0" />
      <hemisphereLight args={['#7A5A78', '#1A1218', 0.45]} />
      <directionalLight position={[-6, 9, 4]} intensity={0.55} color="#F5C9B0" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-far={28} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-bias={-0.0006} />
      <pointLight position={[-1.05, 0.2, 1.9]} color={PALETTE.candle} intensity={6} distance={4} decay={2} />
      <pointLight position={[1.05, 0.2, 1.9]} color={PALETTE.candle} intensity={7} distance={4} decay={2} />
    </>
  );
}

// Mounted only on the home. Night only: no day code path.
export function PalazzoScene({ flyTo, onZone, badgeRefs, christmas }: { flyTo: Zone | null; christmas: boolean; onZone: (z: Zone) => void; badgeRefs: Record<Zone, HTMLElement | null> }) {
  return (
    <div className="palazzo-canvas">
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 2]}
        performance={{ min: 0.6 }}
        camera={{ position: [HOME_POSE.pos.x, HOME_POSE.pos.y, HOME_POSE.pos.z], fov: 40, near: 0.1, far: 2000 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <NightSky />
        <fog attach="fog" args={[PALETTE.horizon, 12, 30]} />
        <Stars radius={80} depth={40} count={900} factor={3} fade speed={0.3} />
        <Lighting />
        <Building onZone={onZone} christmas={christmas} opening={flyTo === 'gift'} />
        <Pavement snow={christmas} />
        <ContactShadows position={[0, -0.9, 0]} opacity={0.35} scale={14} blur={2.6} far={5} color="#000000" />
        <Environment frames={1} resolution={256}>
          <color attach="background" args={[PALETTE.horizon]} />
          <Lightformer form="rect" intensity={0.6} position={[0, 6, -4]} scale={[12, 4, 1]} color={PALETTE.rose} />
          <Lightformer form="rect" intensity={1.4} position={[-6, 2, 4]} scale={[4, 6, 1]} color={PALETTE.candle} />
          <Lightformer form="rect" intensity={0.5} position={[6, 1, 2]} scale={[3, 5, 1]} color="#D5BEC3" />
        </Environment>
        <CameraRig flyTo={flyTo} />
        <BadgeProjector refs={badgeRefs} />
      </Canvas>
    </div>
  );
}
