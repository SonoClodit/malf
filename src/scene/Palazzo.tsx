import { useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';

export type Zone = 'album' | 'bistro' | 'universe';

const WALL = '#bd987e';
const TRIM = '#e6cba8';
const STONE = '#292326';
const UNIT = new THREE.Vector3(1, 1, 1);
const HOVER = new THREE.Vector3(1.045, 1.045, 1.045);
const tmp = new THREE.Vector3();

// Interactive part of the building: scales up on hover, fires onZone on tap.
function Zone({ zone, position, onZone, children }: { zone: Zone; position: [number, number, number]; onZone: (z: Zone) => void; children: (hover: boolean) => ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  useFrame((_, dt) => {
    if (ref.current) ref.current.scale.lerp(tmp.copy(hover ? HOVER : UNIT), 1 - Math.exp(-dt * 13));
  });
  const stop = (e: ThreeEvent<PointerEvent | MouseEvent>) => e.stopPropagation();
  return (
    <group
      ref={ref}
      position={position}
      onPointerOver={(e) => { stop(e); setHover(true); }}
      onPointerOut={() => setHover(false)}
      onClick={(e) => { stop(e); onZone(zone); }}
    >
      {children(hover)}
    </group>
  );
}

function Building({ night, onZone }: { night: boolean; onZone: (z: Zone) => void }) {
  const glow = night ? 2.2 : 0.18;
  const windowsUpper = [-1.42, -0.48, 0.48, 1.42];
  return (
    <group position={[0, -0.55, 0]}>
      {/* plinth and facade */}
      <mesh position={[0, -0.23, 0]} receiveShadow><boxGeometry args={[5.2, 0.22, 3.35]} /><meshStandardMaterial color={STONE} roughness={0.92} /></mesh>
      <mesh position={[0, 1.34, 0]} castShadow receiveShadow><boxGeometry args={[3.95, 2.9, 2.25]} /><meshStandardMaterial color={night ? '#49363a' : WALL} roughness={0.82} /></mesh>
      <mesh position={[0, 2.83, 0]} castShadow><boxGeometry args={[4.2, 0.16, 2.48]} /><meshStandardMaterial color={TRIM} roughness={0.62} /></mesh>
      <mesh position={[0, 3.04, 0]} castShadow><boxGeometry args={[4.5, 0.18, 2.75]} /><meshStandardMaterial color={STONE} roughness={0.8} /></mesh>
      <mesh position={[0, 1.63, 1.17]}><boxGeometry args={[3.9, 0.055, 0.07]} /><meshStandardMaterial color="#8d6958" /></mesh>

      {/* upper windows, lit at night through emissive glass */}
      {windowsUpper.map((x) => (
        <group key={x}>
          <mesh position={[x, 2.05, 1.16]} castShadow><boxGeometry args={[0.58, 0.72, 0.055]} /><meshStandardMaterial color={night ? '#29242a' : '#59433d'} /></mesh>
          <mesh position={[x, 2.05, 1.195]}><boxGeometry args={[0.48, 0.62, 0.025]} /><meshStandardMaterial color="#302a2b" emissive="#d99c67" emissiveIntensity={glow} /></mesh>
          <mesh position={[x, 2.43, 1.18]}><boxGeometry args={[0.7, 0.07, 0.09]} /><meshStandardMaterial color={TRIM} /></mesh>
        </group>
      ))}

      {/* Album: left shopfront with a warm portrait light */}
      <Zone zone="album" position={[-1.05, 0.48, 1.25]} onZone={onZone}>
        {(hover) => <>
          <mesh castShadow><boxGeometry args={[1.48, 1.3, 0.18]} /><meshStandardMaterial color="#b88d70" emissive="#d89a6a" emissiveIntensity={hover ? 0.48 : night ? 0.2 : 0.035} /></mesh>
          <mesh position={[0, -0.02, 0.12]}><boxGeometry args={[1.19, 0.93, 0.055]} /><meshStandardMaterial color="#302326" roughness={0.7} /></mesh>
          <mesh position={[-0.3, 0.18, 0.16]}><boxGeometry args={[0.36, 0.43, 0.025]} /><meshStandardMaterial color="#c49a78" emissive="#d58b69" emissiveIntensity={night ? 0.4 : 0.08} /></mesh>
          <mesh position={[0.3, 0.18, 0.16]}><boxGeometry args={[0.36, 0.43, 0.025]} /><meshStandardMaterial color="#e4c9a8" emissive="#e5b783" emissiveIntensity={night ? 0.45 : 0.08} /></mesh>
        </>}
      </Zone>

      {/* Bistrot: right shopfront with a table and candles */}
      <Zone zone="bistro" position={[1.05, 0.48, 1.25]} onZone={onZone}>
        {(hover) => <>
          <mesh castShadow><boxGeometry args={[1.48, 1.3, 0.18]} /><meshStandardMaterial color="#765044" emissive="#c17b51" emissiveIntensity={hover ? 0.5 : night ? 0.34 : 0.07} /></mesh>
          <mesh position={[0, -0.02, 0.12]}><boxGeometry args={[1.19, 0.93, 0.055]} /><meshStandardMaterial color="#241b1b" roughness={0.9} /></mesh>
          <mesh position={[0, -0.35, 0.2]} castShadow><cylinderGeometry args={[0.38, 0.38, 0.045, 24]} /><meshStandardMaterial color="#9b6b4c" roughness={0.55} /></mesh>
          <mesh position={[0, -0.61, 0.2]}><cylinderGeometry args={[0.055, 0.07, 0.48, 10]} /><meshStandardMaterial color="#604336" /></mesh>
          {[-0.23, 0.23].map((x) => (
            <group key={x} position={[x, -0.25, 0.22]}>
              <mesh position={[0, 0.11, 0]}><cylinderGeometry args={[0.025, 0.03, 0.16, 8]} /><meshStandardMaterial color="#f0d7b3" emissive="#ffc06f" emissiveIntensity={night ? 1.2 : 0.25} /></mesh>
              <mesh position={[0, 0.22, 0]}><sphereGeometry args={[0.035, 8, 8]} /><meshBasicMaterial color="#ffd18b" /></mesh>
            </group>
          ))}
        </>}
      </Zone>

      {/* Universe: rooftop pergola */}
      <Zone zone="universe" position={[0, 3.55, 0]} onZone={onZone}>
        {(hover) => <>
          <mesh position={[0, -0.13, 0]} receiveShadow><boxGeometry args={[2.7, 0.12, 1.85]} /><meshStandardMaterial color="#6e5147" roughness={0.8} /></mesh>
          {[-1.05, 1.05].map((x) => <mesh key={x} position={[x, 0.48, -0.58]}><boxGeometry args={[0.07, 1.05, 0.07]} /><meshStandardMaterial color="#49372f" /></mesh>)}
          <mesh position={[0, 1.0, -0.58]}><boxGeometry args={[2.2, 0.07, 0.07]} /><meshStandardMaterial color="#49372f" /></mesh>
          <mesh position={[0, 0.02, 0.35]}><cylinderGeometry args={[0.36, 0.36, 0.07, 24]} /><meshStandardMaterial color="#c3a47c" emissive="#c3a47c" emissiveIntensity={hover ? 0.75 : night ? 0.5 : 0.12} /></mesh>
          <mesh position={[-0.65, 0.12, -0.18]}><boxGeometry args={[0.55, 0.22, 0.32]} /><meshStandardMaterial color="#725147" /></mesh>
          <mesh position={[0.65, 0.12, -0.18]}><boxGeometry args={[0.55, 0.22, 0.32]} /><meshStandardMaterial color="#725147" /></mesh>
        </>}
      </Zone>

      {/* street lamps */}
      {[-1.85, 1.85].map((x) => (
        <group key={x} position={[x, -0.02, 1.82]}>
          <mesh position={[0, 0.55, 0]} castShadow><cylinderGeometry args={[0.035, 0.05, 1.1, 10]} /><meshStandardMaterial color={STONE} /></mesh>
          <mesh position={[0, 1.13, 0]}><sphereGeometry args={[0.13, 14, 14]} /><meshStandardMaterial color={night ? '#ffd49a' : '#d7c6a9'} emissive="#ffc47d" emissiveIntensity={night ? 3 : 0.08} /></mesh>
        </group>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.355, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial color={night ? '#211e23' : '#625953'} roughness={1} /></mesh>
    </group>
  );
}

// Mounted only while the home shows it, so no GPU work runs on the other screens.
export function PalazzoScene({ night, onZone }: { night: boolean; onZone: (z: Zone) => void }) {
  const sky = night ? '#17151d' : '#796e68';
  return (
    <div className="palazzo-canvas">
      <Canvas
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 2]}
        camera={{ position: [7.2, 5.2, 10.4], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[sky]} />
        <fog attach="fog" args={[sky, 12, 25]} />
        <ambientLight intensity={night ? 0.3 : 0.82} />
        <hemisphereLight args={[night ? '#8a789b' : '#d9e7ff', night ? '#251d29' : '#806b5d', night ? 0.48 : 0.78]} />
        <directionalLight position={[5, 8, 6]} intensity={night ? 0.55 : 1.9} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-far={24} shadow-radius={6} />
        <pointLight position={[-1.05, 0.65, 1.75]} color="#ffc58e" intensity={night ? 5.5 : 0.65} distance={4} decay={2} />
        <pointLight position={[1.05, 0.65, 1.75]} color="#ffb36f" intensity={night ? 6.5 : 0.7} distance={4} decay={2} />
        {night && <Stars radius={80} depth={35} count={620} factor={3} fade speed={0.35} />}
        <Building night={night} onZone={onZone} />
        <Environment frames={1} resolution={256}>
          <color attach="background" args={['#8d7d72']} />
          <Lightformer form="rect" intensity={2.2} position={[0, 6, -4]} scale={[12, 4, 1]} color="#fff3e2" />
          <Lightformer form="rect" intensity={0.9} position={[-6, 2, 4]} scale={[4, 6, 1]} color="#ffd9b0" />
          <Lightformer form="rect" intensity={0.5} position={[6, 1, 2]} scale={[3, 5, 1]} color="#cfe0ff" />
        </Environment>
        <OrbitControls enablePan={false} enableDamping dampingFactor={0.085} autoRotate autoRotateSpeed={0.45} minPolarAngle={Math.PI / 3.5} maxPolarAngle={Math.PI / 2.05} minDistance={6} maxDistance={14} rotateSpeed={0.6} />
      </Canvas>
    </div>
  );
}
