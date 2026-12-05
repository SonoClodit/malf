import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, OrbitControls, Stars, Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { Room } from '../components/FloatingDock';
function ExternalBuildingModel(){ const gltf=useGLTF('/models/malf-building.glb'); return <primitive object={gltf.scene} scale={1.8} position={[0,-1,0]}/>; }
function Building({onEnter,night,activeRoom}:{onEnter:(r:Room)=>void;night:boolean;activeRoom:Room}) {
 const group=useRef<THREE.Group>(null);
 useFrame((_,dt)=>{ if(group.current){const target=activeRoom==='studio'?.34:activeRoom==='bistro'?-.34:0;group.current.rotation.y=THREE.MathUtils.damp(group.current.rotation.y,target,2,dt);if(activeRoom==='building')group.current.rotation.y+=dt*.035;} });
 const wall=night?'#48333a':'#b78d72'; const trim='#e2c7a6';
 return <group ref={group} position={[0,-.55,0]}>
  <mesh position={[0,-.16,0]} receiveShadow><boxGeometry args={[4.5,.25,2.7]}/><meshStandardMaterial color="#282326" roughness={.9}/></mesh>
  <mesh position={[0,1.35,0]} castShadow><boxGeometry args={[3.8,2.8,2.15]}/><meshStandardMaterial color={wall} roughness={.8}/></mesh>
  <mesh position={[0,2.82,0]} castShadow><boxGeometry args={[4.05,.16,2.35]}/><meshStandardMaterial color={trim}/></mesh>
  {[-1.28,-.43,.43,1.28].map(x=><mesh key={x} position={[x,1.45,1.09]}><boxGeometry args={[.53,1.05,.05]}/><meshStandardMaterial color={night?'#e6b77c':'#d7c6a9'} emissive="#d99c57" emissiveIntensity={night?1.4:.22}/></mesh>)}
  <mesh position={[0,.05,1.13]}><boxGeometry args={[3.45,.12,.08]}/><meshStandardMaterial color={trim}/></mesh>
  <mesh position={[0,3.05,0]} castShadow><boxGeometry args={[4.35,.14,2.65]}/><meshStandardMaterial color="#262226"/></mesh>
  <mesh position={[0,3.22,0]}><boxGeometry args={[2.8,.18,1.7]}/><meshStandardMaterial color="#8e6d5e"/></mesh>
  <mesh position={[0,3.46,0]}><coneGeometry args={[.2,.35,4]}/><meshStandardMaterial color={trim}/></mesh>
  <group position={[-1.05,.5,1.25]} onClick={e=>{e.stopPropagation();onEnter('studio')}}>
   <mesh><boxGeometry args={[1.45,1.25,.18]}/><meshStandardMaterial color="#b88b69" emissive="#b88b69" emissiveIntensity={night?.16:.03}/></mesh>
   <mesh position={[0,-.02,.12]}><boxGeometry args={[1.18,.92,.05]}/><meshStandardMaterial color="#3a2a2a"/></mesh>
   <Html position={[0,-.83,.15]} center><button className="scene-label" onClick={()=>onEnter('studio')}>STUDIO · ALBUM</button></Html>
  </group>
  <group position={[1.05,.5,1.25]} onClick={e=>{e.stopPropagation();onEnter('bistro')}}>
   <mesh><boxGeometry args={[1.45,1.25,.18]}/><meshStandardMaterial color="#704b42" emissive="#b7774d" emissiveIntensity={night?.45:.08}/></mesh>
   <mesh position={[0,-.02,.12]}><boxGeometry args={[1.18,.92,.05]}/><meshStandardMaterial color="#241b1b"/></mesh>
   <Html position={[0,-.83,.15]} center><button className="scene-label" onClick={()=>onEnter('bistro')}>BISTROT · MENU</button></Html>
  </group>
  <group position={[0,3.55,0]} onClick={e=>{e.stopPropagation();onEnter('rooftop')}}>
   <mesh><cylinderGeometry args={[.35,.35,.08,24]}/><meshStandardMaterial color="#c5a77d" emissive="#c5a77d" emissiveIntensity={night?1:.2}/></mesh>
   <Html position={[0,.42,0]} center><button className="scene-label" onClick={()=>onEnter('rooftop')}>ROOFTOP</button></Html>
  </group>
 </group>;
}
function CameraRig({activeRoom}:{activeRoom:Room}){const controls=useRef<any>(null);useFrame(({camera},dt)=>{const positions:Record<Room,THREE.Vector3>={building:new THREE.Vector3(6,4.2,8),studio:new THREE.Vector3(-1.55,1.15,4.1),bistro:new THREE.Vector3(1.55,1.15,4.1),rooftop:new THREE.Vector3(0,5.2,5.5)};const targets:Record<Room,THREE.Vector3>={building:new THREE.Vector3(0,1,0),studio:new THREE.Vector3(-1,.65,1.05),bistro:new THREE.Vector3(1,.65,1.05),rooftop:new THREE.Vector3(0,3.1,0)};camera.position.lerp(positions[activeRoom],1-Math.exp(-dt*2.7));if(controls.current){controls.current.target.lerp(targets[activeRoom],1-Math.exp(-dt*2.7));controls.current.update();}});return <OrbitControls ref={controls} enabled={activeRoom==='building'} enablePan={false} minPolarAngle={Math.PI/3.5} maxPolarAngle={Math.PI/2.05} minDistance={6} maxDistance={12} enableDamping dampingFactor={.08}/>;}
export function NYCBuildingScene({onEnter,night,activeRoom}:{onEnter:(r:Room)=>void;night:boolean;activeRoom:Room}) { return <div className="scene-canvas"><Canvas shadows dpr={[1,1.7]} camera={{position:[6,4.2,8],fov:36}} gl={{antialias:true,alpha:true}}><color attach="background" args={[night?'#17151d':'#796e68']}/><fog attach="fog" args={[night?'#17151d':'#796e68',12,24]}/><ambientLight intensity={night?.45:1.05}/><directionalLight position={[5,8,6]} intensity={night?1.2:2.1} castShadow/><pointLight position={[-2,2,4]} color="#e9ad78" intensity={night?12:3}/>{night&&<Stars radius={80} depth={35} count={900} factor={3} fade/>}<Suspense fallback={null}><Building onEnter={onEnter} night={night} activeRoom={activeRoom}/></Suspense><Environment preset="city"/><CameraRig activeRoom={activeRoom}/></Canvas></div>; }
