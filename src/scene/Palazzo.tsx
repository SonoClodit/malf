import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';

export type Zone = 'album' | 'bistro' | 'universe';

// Anchors are in building-local space (the group is offset by BASE_Y).
const BASE_Y = -0.55;
const ANCHOR: Record<Zone, THREE.Vector3> = {
  album: new THREE.Vector3(-1.05, 1.12, 1.4),
  bistro: new THREE.Vector3(1.05, 1.12, 1.4),
  universe: new THREE.Vector3(0, 3.95, 0),
};
export const ANCHOR_WORLD: Record<Zone, THREE.Vector3> = Object.fromEntries(
  (Object.keys(ANCHOR) as Zone[]).map((z) => [z, ANCHOR[z].clone().add(new THREE.Vector3(0, BASE_Y, 0))]),
) as Record<Zone, THREE.Vector3>;

// Camera poses for the cinematic fly-in: position and look-at point for each zone.
const ZONE_POSE: Record<Zone, { pos: THREE.Vector3; look: THREE.Vector3 }> = {
  album: { pos: new THREE.Vector3(-1.05, 0.2, 3.7), look: ANCHOR_WORLD.album.clone().setY(0.45) },
  bistro: { pos: new THREE.Vector3(1.05, 0.2, 3.7), look: ANCHOR_WORLD.bistro.clone().setY(0.45) },
  universe: { pos: new THREE.Vector3(0, 3.7, 5.2), look: ANCHOR_WORLD.universe.clone() },
};
const HOME_POSE = { pos: new THREE.Vector3(7.2, 5.2, 10.4), look: new THREE.Vector3(0, 0.6, 0) };

const tmpV = new THREE.Vector3();
const UNIT = new THREE.Vector3(1, 1, 1);
const HOVER = new THREE.Vector3(1.04, 1.04, 1.04);

// Day sky: a warm gradient dome from the theme tokens. The camera looks down at the palazzo,
// so the gradient is tuned to the low elevations that are actually on screen (0–15°).
const SKY_VERTEX = 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SKY_FRAGMENT = `
  varying vec3 vDir;
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uSun;
  void main() {
    float h = clamp(vDir.y, 0.0, 1.0);
    vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.35, h));
    float s = max(dot(normalize(vDir), normalize(uSun)), 0.0);
    col += vec3(1.0, 0.9, 0.72) * pow(s, 14.0) * 0.22;
    gl_FragColor = vec4(col, 1.0);
  }`;

function DaySky() {
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    uniforms: {
      uTop: { value: new THREE.Color('#7DB4E3') },
      uHorizon: { value: new THREE.Color('#D9EAF5') },
      uSun: { value: new THREE.Vector3(4, 2.4, 6) },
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
function useSignTexture(text: string, accent: string) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#16120F';
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, 492, 108);
      ctx.fillStyle = '#FFF1DA';
      ctx.font = '500 58px "Cormorant Garamond", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 256, 68);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }, [text, accent]);
}

function Zone3D({ zone, position, onZone, children }: { zone: Zone; position: [number, number, number]; onZone: (z: Zone) => void; children: (hover: boolean) => ReactNode }) {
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
      {children(false)}
    </group>
  );
}

function Building({ night, onZone }: { night: boolean; onZone: (z: Zone) => void }) {
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: night ? '#1B2233' : '#7C8793', roughness: 0.08, metalness: 0.55, emissive: '#FFB869', emissiveIntensity: night ? 1.9 : 0.12 }), [night]);
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ color: night ? '#4A3A3E' : '#C29B7E', roughness: 0.86 }), [night]);
  const stone = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2A2427', roughness: 0.9 }), []);
  const trim = useMemo(() => new THREE.MeshStandardMaterial({ color: '#E7D2B4', roughness: 0.6 }), []);
  const iron = useMemo(() => new THREE.MeshStandardMaterial({ color: '#15171C', roughness: 0.5, metalness: 0.6 }), []);
  const glowWarm = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FFE0B0', emissive: '#FFB869', emissiveIntensity: night ? 2.6 : 0.3 }), [night]);
  const albumSign = useSignTexture('MALF STUDIO', '#E9B977');
  const bistroSign = useSignTexture('BISTROT', '#E9B977');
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

      {/* upper floor: framed windows with reflective glass */}
      {windowsUpper.map((x) => (
        <group key={x}>
          <mesh position={[x, 2.05, 1.16]} castShadow material={iron}><boxGeometry args={[0.6, 0.74, 0.05]} /></mesh>
          <mesh position={[x, 2.05, 1.195]} material={glass}><boxGeometry args={[0.5, 0.64, 0.02]} /></mesh>
          <mesh position={[x, 2.05, 1.23]} material={iron}><boxGeometry args={[0.5, 0.03, 0.02]} /></mesh>
          <mesh position={[x, 2.43, 1.2]} material={trim}><boxGeometry args={[0.74, 0.07, 0.12]} /></mesh>
        </group>
      ))}

      {/* fire escape on the east face: platforms, railings and a zigzag stair */}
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

      {/* Album shopfront with its painted sign */}
      <Zone3D zone="album" position={[-1.05, 0.48, 1.25]} onZone={onZone}>
        {() => <>
          <mesh castShadow material={wall}><boxGeometry args={[1.5, 1.32, 0.18]} /></mesh>
          <mesh position={[0, -0.02, 0.1]} material={iron}><boxGeometry args={[1.2, 0.94, 0.05]} /></mesh>
          <mesh position={[-0.3, 0.14, 0.14]} material={glowWarm}><boxGeometry args={[0.36, 0.44, 0.02]} /></mesh>
          <mesh position={[0.3, 0.14, 0.14]} material={glowWarm}><boxGeometry args={[0.36, 0.44, 0.02]} /></mesh>
          <mesh position={[0, 0.79, 0.14]}><planeGeometry args={[1.3, 0.32]} /><meshStandardMaterial map={albumSign} emissiveMap={albumSign} emissive="#FFFFFF" emissiveIntensity={night ? 1.1 : 0.35} /></mesh>
        </>}
      </Zone3D>

      {/* Bistrot shopfront: table, candles and sign */}
      <Zone3D zone="bistro" position={[1.05, 0.48, 1.25]} onZone={onZone}>
        {() => <>
          <mesh castShadow material={wall}><boxGeometry args={[1.5, 1.32, 0.18]} /></mesh>
          <mesh position={[0, -0.02, 0.1]} material={iron}><boxGeometry args={[1.2, 0.94, 0.05]} /></mesh>
          <mesh position={[0, -0.35, 0.2]} castShadow><cylinderGeometry args={[0.38, 0.38, 0.045, 28]} /><meshStandardMaterial color="#9B6B4C" roughness={0.5} /></mesh>
          <mesh position={[0, -0.61, 0.2]}><cylinderGeometry args={[0.05, 0.07, 0.48, 10]} /><meshStandardMaterial color="#604336" /></mesh>
          {[-0.23, 0.23].map((x) => (
            <mesh key={x} position={[x, -0.14, 0.22]} material={glowWarm}><cylinderGeometry args={[0.03, 0.03, 0.2, 8]} /></mesh>
          ))}
          <mesh position={[0, 0.79, 0.14]}><planeGeometry args={[1.3, 0.32]} /><meshStandardMaterial map={bistroSign} emissiveMap={bistroSign} emissive="#FFFFFF" emissiveIntensity={night ? 1.1 : 0.35} /></mesh>
        </>}
      </Zone3D>

      {/* Universe: rooftop pergola with string lights */}
      <Zone3D zone="universe" position={[0, 3.55, 0]} onZone={onZone}>
        {() => <>
          <mesh position={[0, -0.13, 0]} receiveShadow><boxGeometry args={[2.7, 0.12, 1.85]} /><meshStandardMaterial color="#6E5147" roughness={0.8} /></mesh>
          {[-1.05, 1.05].map((x) => <mesh key={x} position={[x, 0.48, -0.58]} castShadow material={iron}><boxGeometry args={[0.07, 1.05, 0.07]} /></mesh>)}
          <mesh position={[0, 1.0, -0.58]} material={iron}><boxGeometry args={[2.2, 0.07, 0.07]} /></mesh>
          {bulbs.map((x, i) => <mesh key={i} position={[x * 0.62, 0.98 - Math.sin((x + 1.7) * 0.9) * 0.05, -0.58]} material={glowWarm}><sphereGeometry args={[0.028, 8, 8]} /></mesh>)}
          <mesh position={[0, 0.02, 0.35]}><cylinderGeometry args={[0.36, 0.36, 0.07, 28]} /><meshStandardMaterial color="#C3A47C" emissive="#C3A47C" emissiveIntensity={night ? 0.5 : 0.1} /></mesh>
          <mesh position={[-0.65, 0.12, -0.18]} castShadow><boxGeometry args={[0.55, 0.22, 0.32]} /><meshStandardMaterial color="#725147" /></mesh>
          <mesh position={[0.65, 0.12, -0.18]} castShadow><boxGeometry args={[0.55, 0.22, 0.32]} /><meshStandardMaterial color="#725147" /></mesh>
        </>}
      </Zone3D>

      {/* street lamps */}
      {[-2.2, 2.2].map((x) => (
        <group key={x} position={[x, -0.02, 1.9]}>
          <mesh position={[0, 0.55, 0]} castShadow material={iron}><cylinderGeometry args={[0.035, 0.05, 1.1, 10]} /></mesh>
          <mesh position={[0, 1.13, 0]} material={glowWarm}><sphereGeometry args={[0.13, 16, 16]} /></mesh>
        </group>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.355, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial color={night ? '#171A24' : '#CDBFAE'} roughness={1} /></mesh>
    </group>
  );
}

// Camera: home orbit by default; when a zone is chosen it flies in with a damped lerp.
function CameraRig({ flyTo, night }: { flyTo: Zone | null; night: boolean }) {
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
      autoRotate={!night && !flyTo}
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
function BadgeProjector({ refs }: { refs: Record<Zone, HTMLElement | null> }) {
  const { camera, size } = useThree();
  useFrame(() => {
    (Object.keys(ANCHOR_WORLD) as Zone[]).forEach((zone) => {
      const el = refs[zone];
      if (!el) return;
      tmpV.copy(ANCHOR_WORLD[zone]).project(camera);
      const x = (tmpV.x * 0.5 + 0.5) * size.width;
      const y = (-tmpV.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -115%)`;
      el.style.opacity = tmpV.z > 1 ? '0' : '1';
    });
  });
  return null;
}

function Lighting({ night }: { night: boolean }) {
  return (
    <>
      <ambientLight intensity={night ? 0.35 : 0.7} />
      <hemisphereLight args={[night ? '#7C86C8' : '#FFF4E4', night ? '#1A1620' : '#8C7560', night ? 0.5 : 0.9]} />
      {night ? (
        <directionalLight position={[-6, 9, 4]} intensity={0.55} color="#A9BCFF" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-far={28} shadow-bias={-0.0006} />
      ) : (
        <directionalLight position={[6, 9, 5]} intensity={2.3} color="#FFE2B8" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-far={28} shadow-bias={-0.0006} />
      )}
      <pointLight position={[-1.05, 0.2, 1.9]} color="#FFC58E" intensity={night ? 6 : 0.5} distance={4} decay={2} />
      <pointLight position={[1.05, 0.2, 1.9]} color="#FFB36F" intensity={night ? 7 : 0.5} distance={4} decay={2} />
    </>
  );
}

export function PalazzoScene({ night, flyTo, onZone, badgeRefs }: { night: boolean; flyTo: Zone | null; onZone: (z: Zone) => void; badgeRefs: Record<Zone, HTMLElement | null> }) {
  return (
    <div className="palazzo-canvas">
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 2]}
        performance={{ min: 0.6 }}
        camera={{ position: [HOME_POSE.pos.x, HOME_POSE.pos.y, HOME_POSE.pos.z], fov: 40, near: 0.1, far: 2000 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        {night ? (
          <>
            <color attach="background" args={['#0B0D18']} />
            <fog attach="fog" args={['#0B0D18', 12, 30]} />
            <Stars radius={80} depth={40} count={900} factor={3} fade speed={0.3} />
          </>
        ) : (
          <>
            <DaySky />
            <fog attach="fog" args={['#D9EAF5', 12, 30]} />
          </>
        )}
        <Lighting night={night} />
        <Building night={night} onZone={onZone} />
        <ContactShadows position={[0, -0.36, 0]} opacity={night ? 0.35 : 0.45} scale={14} blur={2.6} far={5} color={night ? '#000000' : '#4A3828'} />
        <Environment frames={1} resolution={256}>
          <color attach="background" args={[night ? '#0B0D18' : '#EAE0D0']} />
          <Lightformer form="rect" intensity={night ? 0.6 : 2.4} position={[0, 6, -4]} scale={[12, 4, 1]} color={night ? '#8FA6FF' : '#FFF3E2'} />
          <Lightformer form="rect" intensity={night ? 1.4 : 0.9} position={[-6, 2, 4]} scale={[4, 6, 1]} color="#FFD9B0" />
          <Lightformer form="rect" intensity={0.5} position={[6, 1, 2]} scale={[3, 5, 1]} color="#CFE0FF" />
        </Environment>
        <CameraRig flyTo={flyTo} night={night} />
        <BadgeProjector refs={badgeRefs} />
      </Canvas>
    </div>
  );
}
