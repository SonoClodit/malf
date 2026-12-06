import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Environment, Lightformer, OrbitControls, Stars } from '@react-three/drei';
import type { Room } from '../components/FloatingDock';
import { NYCBuildingModel } from './NYCBuildingModel';

// Procedural environment: no external HDR download, so the scene never depends on a third-party CDN.
function ProceduralEnvironment() {
  return (
    <Environment frames={1} resolution={256}>
      <color attach="background" args={['#8d7d72']} />
      <Lightformer form="rect" intensity={2.2} position={[0, 6, -4]} scale={[12, 4, 1]} color="#fff3e2" />
      <Lightformer form="rect" intensity={0.9} position={[-6, 2, 4]} scale={[4, 6, 1]} color="#ffd9b0" />
      <Lightformer form="rect" intensity={0.5} position={[6, 1, 2]} scale={[3, 5, 1]} color="#cfe0ff" />
    </Environment>
  );
}

// Paused (frameloop never, hidden) while a room is open: no GPU work behind the rooms.
export function NYCBuildingScene({ onEnter, night, active }: { onEnter: (room: Room) => void; night: boolean; active: boolean }) {
  const sky = night ? '#17151d' : '#796e68';
  return (
    <div className="scene-canvas" style={{ visibility: active ? 'visible' : 'hidden', pointerEvents: active ? 'auto' : 'none' }}>
      <Canvas
        frameloop={active ? 'always' : 'never'}
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 2]}
        performance={{ min: 0.65, max: 1 }}
        camera={{ position: [6.6, 4.8, 9.6], fov: 44 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[sky]} />
        <fog attach="fog" args={[sky, 12, 25]} />
        <ambientLight intensity={night ? 0.3 : 0.82} />
        <hemisphereLight args={[night ? '#8a789b' : '#d9e7ff', night ? '#251d29' : '#806b5d', night ? 0.48 : 0.78]} />
        <directionalLight
          position={[5, 8, 6]}
          intensity={night ? 0.55 : 1.9}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-far={24}
          shadow-radius={7}
        />
        {night && <Stars radius={80} depth={35} count={620} factor={3} fade speed={0.35} />}
        <Suspense fallback={null}><NYCBuildingModel onEnter={onEnter} night={night} /></Suspense>
        <ProceduralEnvironment />
        <OrbitControls enablePan={false} minPolarAngle={Math.PI / 3.5} maxPolarAngle={Math.PI / 2.05} minDistance={6} maxDistance={14} rotateSpeed={0.62} enableDamping dampingFactor={0.085} />
      </Canvas>
    </div>
  );
}
