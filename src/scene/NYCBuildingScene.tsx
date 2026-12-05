import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import type { Room } from '../components/FloatingDock';
import { NYCBuildingModel } from './NYCBuildingModel';

function CameraRig({ activeRoom }: { activeRoom: Room }) {
  const controls = useRef<any>(null);
  useFrame(({ camera }, dt) => {
    const positions: Record<Room, THREE.Vector3> = {
      building: new THREE.Vector3(6, 4.2, 8),
      studio: new THREE.Vector3(-1.55, 1.15, 4.1),
      bistro: new THREE.Vector3(1.55, 1.15, 4.1),
      rooftop: new THREE.Vector3(0, 5.2, 5.5),
    };
    const targets: Record<Room, THREE.Vector3> = {
      building: new THREE.Vector3(0, 1, 0),
      studio: new THREE.Vector3(-1, 0.65, 1.05),
      bistro: new THREE.Vector3(1, 0.65, 1.05),
      rooftop: new THREE.Vector3(0, 3.1, 0),
    };
    camera.position.lerp(positions[activeRoom], 1 - Math.exp(-dt * 2.7));
    if (controls.current) {
      controls.current.target.lerp(targets[activeRoom], 1 - Math.exp(-dt * 2.7));
      controls.current.update();
    }
  });
  return <OrbitControls ref={controls} enabled={activeRoom === 'building'} enablePan={false} minPolarAngle={Math.PI / 3.5} maxPolarAngle={Math.PI / 2.05} minDistance={6} maxDistance={12} rotateSpeed={0.62} enableDamping dampingFactor={0.085} />;
}

export function NYCBuildingScene({ onEnter, night, activeRoom }: { onEnter: (room: Room) => void; night: boolean; activeRoom: Room }) {
  const sky = night ? '#17151d' : '#796e68';
  return (
    <div className="scene-canvas">
      <Canvas
        shadows
        dpr={[1, 2]}
        performance={{ min: 0.65, max: 1 }}
        camera={{ position: [6, 4.2, 8], fov: 36 }}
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
        <pointLight position={[-2, 2, 4]} color="#e9ad78" intensity={night ? 3.5 : 2.2} distance={12} />
        {night && <Stars radius={80} depth={35} count={620} factor={3} fade speed={0.35} />}
        <Suspense fallback={null}><NYCBuildingModel onEnter={onEnter} night={night} activeRoom={activeRoom} /></Suspense>
        <Suspense fallback={null}><Environment preset="city" /></Suspense>
        <CameraRig activeRoom={activeRoom} />
      </Canvas>
    </div>
  );
}
