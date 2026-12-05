import { useRef, useState, type ReactNode } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Room } from '../components/FloatingDock';

type BuildingProps = { onEnter: (room: Room) => void; night: boolean; activeRoom: Room };
type HotspotProps = { room: Room; position: [number, number, number]; onEnter: (room: Room) => void; children: (hovered: boolean) => ReactNode };

function RoomHotspot({ room, position, onEnter, children }: HotspotProps) {
  const ref = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const scale = pressed ? 0.965 : hovered ? 1.045 : 1;
    ref.current.scale.lerp(new THREE.Vector3(scale, scale, scale), 1 - Math.exp(-dt * 13));
  });
  return (
    <group
      ref={ref}
      position={position}
      onPointerOver={(event) => { event.stopPropagation(); setHovered(true); }}
      onPointerOut={() => { setHovered(false); setPressed(false); }}
      onPointerDown={(event) => { event.stopPropagation(); setPressed(true); }}
      onPointerUp={() => setPressed(false)}
      onClick={(event) => { event.stopPropagation(); onEnter(room); }}
    >
      {children(hovered)}
    </group>
  );
}

export function NYCBuildingModel({ onEnter, night, activeRoom }: BuildingProps) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!group.current) return;
    const target = activeRoom === 'studio' ? 0.34 : activeRoom === 'bistro' ? -0.34 : 0;
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, target, 2, dt);
    if (activeRoom === 'building') group.current.rotation.y += dt * 0.018;
  });
  const wall = night ? '#49363a' : '#bd987e';
  const trim = '#e6cba8';
  const windowGlow = night ? 2.2 : 0.18;
  const interior = night ? 5.2 : 0.55;
  return (
    <group ref={group} position={[0, -0.55, 0]}>
      {/* Sidewalk, plinth and the warm brownstone facade */}
      <mesh position={[0, -0.23, 0]} receiveShadow><boxGeometry args={[5.2, 0.22, 3.35]} /><meshStandardMaterial color="#292326" roughness={0.92} /></mesh>
      <mesh position={[0, 1.34, 0]} castShadow receiveShadow><boxGeometry args={[3.95, 2.9, 2.25]} /><meshStandardMaterial color={wall} roughness={0.82} /></mesh>
      <mesh position={[0, 1.34, 1.14]}><boxGeometry args={[3.98, 2.82, 0.035]} /><meshStandardMaterial color={wall} roughness={0.9} /></mesh>
      <mesh position={[0, 2.83, 0]} castShadow><boxGeometry args={[4.2, 0.16, 2.48]} /><meshStandardMaterial color={trim} roughness={0.62} /></mesh>
      <mesh position={[0, -0.04, 1.19]}><boxGeometry args={[4.05, 0.16, 0.12]} /><meshStandardMaterial color={trim} /></mesh>
      <mesh position={[0, 3.04, 0]} castShadow><boxGeometry args={[4.5, 0.18, 2.75]} /><meshStandardMaterial color="#292326" roughness={0.8} /></mesh>
      <mesh position={[0, 3.22, 0]}><boxGeometry args={[2.8, 0.16, 1.7]} /><meshStandardMaterial color="#967363" /></mesh>
      <mesh position={[0, 3.45, 0]}><coneGeometry args={[0.2, 0.34, 4]} /><meshStandardMaterial color={trim} /></mesh>
      {/* Cornices, brick bands and upper windows */}
      {[-1.42, -0.48, 0.48, 1.42].map((x) => (
        <group key={x}>
          <mesh position={[x, 2.05, 1.16]} castShadow><boxGeometry args={[0.58, 0.72, 0.055]} /><meshStandardMaterial color={night ? '#29242a' : '#59433d'} emissive="#d99c67" emissiveIntensity={windowGlow * 0.5} /></mesh>
          <mesh position={[x, 2.05, 1.195]}><boxGeometry args={[0.48, 0.62, 0.025]} /><meshStandardMaterial color="#302a2b" emissive="#d99c67" emissiveIntensity={windowGlow} /></mesh>
          <mesh position={[x, 2.43, 1.18]}><boxGeometry args={[0.7, 0.07, 0.09]} /><meshStandardMaterial color={trim} /></mesh>
        </group>
      ))}
      <mesh position={[0, 1.63, 1.17]}><boxGeometry args={[3.9, 0.055, 0.07]} /><meshStandardMaterial color="#8d6958" /></mesh>
      {/* Warm interior spill on the facade */}
      <pointLight position={[-1.05, 0.65, 1.75]} color="#ffc58e" intensity={night ? 5.5 : 0.65} distance={4} decay={2} />
      <pointLight position={[1.05, 0.65, 1.75]} color="#ffb36f" intensity={night ? 6.5 : 0.7} distance={4} decay={2} />
      <pointLight position={[0, 3.48, 0.2]} color="#f3cda4" intensity={night ? 3.1 : 0.45} distance={4} />

      {/* Studio: picture frames, warm portrait light and illuminated sign */}
      <RoomHotspot room="studio" position={[-1.05, 0.48, 1.25]} onEnter={onEnter}>
        {(hovered) => <>
          <mesh castShadow><boxGeometry args={[1.48, 1.3, 0.18]} /><meshStandardMaterial color="#b88d70" emissive="#d89a6a" emissiveIntensity={hovered ? 0.48 : night ? 0.2 : 0.035} /></mesh>
          <mesh position={[0, -0.02, 0.12]}><boxGeometry args={[1.19, 0.93, 0.055]} /><meshStandardMaterial color="#302326" roughness={0.7} /></mesh>
          <mesh position={[-0.3, 0.18, 0.16]}><boxGeometry args={[0.36, 0.43, 0.025]} /><meshStandardMaterial color="#c49a78" emissive="#d58b69" emissiveIntensity={night ? 0.4 : 0.08} /></mesh>
          <mesh position={[0.3, 0.18, 0.16]}><boxGeometry args={[0.36, 0.43, 0.025]} /><meshStandardMaterial color="#e4c9a8" emissive="#e5b783" emissiveIntensity={night ? 0.45 : 0.08} /></mesh>
          <mesh position={[0, -0.42, 0.18]}><boxGeometry args={[0.92, 0.035, 0.03]} /><meshStandardMaterial color={trim} /></mesh>
          <pointLight position={[0, 0.22, 0.5]} color="#ffc58f" intensity={night ? 5.2 : 1.1} distance={2.8} />
          <mesh position={[0, 0.62, 0.2]}><boxGeometry args={[0.2, 0.34, 0.1]} /><meshStandardMaterial color="#fff0c8" emissive="#ffc47e" emissiveIntensity={night ? 2.8 : 0.25} /></mesh>
          <Html position={[0, -0.84, 0.2]} center distanceFactor={8} style={{ pointerEvents: 'none' }}><div className={`scene-label neon-label ${hovered ? 'is-hot' : ''}`}>✦ MALF STUDIO</div></Html>
        </>}
      </RoomHotspot>

      {/* Bistrot: table, chairs and candle points of light */}
      <RoomHotspot room="bistro" position={[1.05, 0.48, 1.25]} onEnter={onEnter}>
        {(hovered) => <>
          <mesh castShadow><boxGeometry args={[1.48, 1.3, 0.18]} /><meshStandardMaterial color="#765044" emissive="#c17b51" emissiveIntensity={hovered ? 0.5 : night ? 0.34 : 0.07} /></mesh>
          <mesh position={[0, -0.02, 0.12]}><boxGeometry args={[1.19, 0.93, 0.055]} /><meshStandardMaterial color="#241b1b" roughness={0.9} /></mesh>
          <mesh position={[0, -0.35, 0.2]} castShadow><cylinderGeometry args={[0.38, 0.38, 0.045, 24]} /><meshStandardMaterial color="#9b6b4c" roughness={0.55} /></mesh>
          <mesh position={[0, -0.61, 0.2]}><cylinderGeometry args={[0.055, 0.07, 0.48, 10]} /><meshStandardMaterial color="#604336" /></mesh>
          {[-0.23, 0.23].map((x) => <group key={x} position={[x, -0.25, 0.22]}>
            <mesh position={[0, 0.11, 0]}><cylinderGeometry args={[0.025, 0.03, 0.16, 8]} /><meshStandardMaterial color="#f0d7b3" emissive="#ffc06f" emissiveIntensity={night ? 1.2 : 0.25} /></mesh>
            <mesh position={[0, 0.22, 0]}><sphereGeometry args={[0.035, 8, 8]} /><meshBasicMaterial color="#ffd18b" /></mesh>
            <pointLight position={[0, 0.22, 0.04]} color="#ffb96e" intensity={night ? 1.35 : 0.35} distance={1.35} />
          </group>)}
          <pointLight position={[0, 0.05, 0.58]} color="#ff9e59" intensity={night ? 4.6 : 0.9} distance={2.8} />
          <Html position={[0, -0.84, 0.2]} center distanceFactor={8} style={{ pointerEvents: 'none' }}><div className={`scene-label neon-label ${hovered ? 'is-hot' : ''}`}>✦ BISTROT</div></Html>
        </>}
      </RoomHotspot>

      {/* Rooftop terrace: pergola, seating and soft ambient lanterns */}
      <RoomHotspot room="rooftop" position={[0, 3.55, 0]} onEnter={onEnter}>
        {(hovered) => <>
          <mesh position={[0, -0.13, 0]} receiveShadow><boxGeometry args={[2.7, 0.12, 1.85]} /><meshStandardMaterial color="#6e5147" roughness={0.8} /></mesh>
          {[-1.05, 1.05].map((x) => <mesh key={x} position={[x, 0.48, -0.58]}><boxGeometry args={[0.07, 1.05, 0.07]} /><meshStandardMaterial color="#49372f" /></mesh>)}
          <mesh position={[0, 1.0, -0.58]}><boxGeometry args={[2.2, 0.07, 0.07]} /><meshStandardMaterial color="#49372f" /></mesh>
          <mesh position={[0, 0.02, 0.35]}><cylinderGeometry args={[0.36, 0.36, 0.07, 24]} /><meshStandardMaterial color="#c3a47c" emissive="#c3a47c" emissiveIntensity={hovered ? 0.75 : night ? 0.5 : 0.12} /></mesh>
          <mesh position={[-0.65, 0.12, -0.18]}><boxGeometry args={[0.55, 0.22, 0.32]} /><meshStandardMaterial color="#725147" /></mesh>
          <mesh position={[0.65, 0.12, -0.18]}><boxGeometry args={[0.55, 0.22, 0.32]} /><meshStandardMaterial color="#725147" /></mesh>
          <pointLight position={[0, 0.78, 0.25]} color="#e9c39b" intensity={night ? 3.3 : 0.65} distance={3.5} />
          <Html position={[0, 1.22, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}><div className={`scene-label neon-label ${hovered ? 'is-hot' : ''}`}>✦ ROOFTOP</div></Html>
        </>}
      </RoomHotspot>

      {/* Street lamps automatically glow after sunset */}
      {[-1.85, 1.85].map((x) => <group key={x} position={[x, -0.02, 1.82]}>
        <mesh position={[0, 0.55, 0]} castShadow><cylinderGeometry args={[0.035, 0.05, 1.1, 10]} /><meshStandardMaterial color="#292326" /></mesh>
        <mesh position={[0, 1.13, 0]}><sphereGeometry args={[0.13, 14, 14]} /><meshStandardMaterial color={night ? '#ffd49a' : '#d7c6a9'} emissive="#ffc47d" emissiveIntensity={night ? 3 : 0.08} /></mesh>
        <pointLight position={[0, 1.13, 0]} color="#ffc47d" intensity={night ? 2.8 : 0} distance={3.4} />
      </group>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.355, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial color={night ? '#211e23' : '#625953'} roughness={1} /></mesh>
    </group>
  );
}
