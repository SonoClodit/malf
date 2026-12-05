import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, OrbitControls, Stars, Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { Room } from '../components/FloatingDock';
function ExternalBuildingModel(){ const gltf=useGLTF('/models/malf-building.glb'); return <primitive object={gltf.scene} scale={1.8} position={[0,-1,0]}/>; }
function Building({onEnter,night,activeRoom}:{onEnter:(r:Room)=>void;night:boolean;activeRoom:Room}) {
 const group=useRef<THREE.Group>(null);
 useFrame((_,dt)=>{ if(group.current){const target=activeRoom==='studio'?.34:activeRoom==='bistro'?-.34:0;group.current.rotation.y=THREE.MathUtils.damp(group.current.rotation.y,target,2,dt);if(activeRoom==='building')group.current.rotation.y+=dt*.035;} });
 const wall=night?'#48333a':'#b78d72'; const trim='#e2c7a6'; const glow=night?1.8:.35;
 return <group ref={group} position={[0,-.55,0]}>
  <mesh position={[0,-.16,0]} receiveShadow><boxGeometry args={[4.5,.25,2.7]}/><meshStandardMaterial color="#282326" roughness={.9}/></mesh>
  <mesh position={[0,1.35,0]} castShadow><boxGeometry args={[3.8,2.8,2.15]}/><meshStandardMaterial color={wall} roughness={.8}/></mesh>
  <mesh position={[0,2.82,0]} castShadow><boxGeometry args={[4.05,.16,2.35]}/><meshStandardMaterial color={trim}/></mesh>
  {[-1.28,-.43,.43,1.28].map(x=><mesh key={x} position={[x,1.45,1.09]}><boxGeometry args={[.53,1.05,.05]}/><meshStandardMaterial color={night?'#e6b77c':'#d7c6a9'} emissive="#d99c57" emissiveIntensity={night?1.4:.22}/></mesh>)}
  <mesh position={[0,.05,1.13]}><boxGeometry args={[3.45,.12,.08]}/><meshStandardMaterial color={trim}/></mesh>
  <mesh position={[0,3.05,0]} castShadow><boxGeometry args={[4.35,.14,2.65]}/><meshStandardMaterial color="#262226"/></mesh>
  <mesh position={[0,3.22,0]}><boxGeometry args={[2.8,.18,1.7]}/><meshStandardMaterial color="#8e6d5e"/></mesh>
  <mesh position={[0,3.46,0]}><coneGeometry args={[.2,.35,4]}/><meshStandardMaterial color={trim}/></mesh>
  <mesh position={[0,1.35,-1.11]}><boxGeometry args={[3.5,2.55,.08]}/><meshStandardMaterial color={night?'#241d24':'#70564b'} roughness={1}/></mesh>
  <pointLight position={[-1.05,.72,1.45]} color="#ffc58d" intensity={night?5.5:1.2} distance={3.5}/>
  <pointLight position={[1.05,.72,1.45]} color="#ffb16e" intensity={night?7:1.4} distance={3.5}/>
  <pointLight position={[0,3.5,.1]} color="#f1c99b" intensity={night?3.2:.7} distance={4}/>
  <mesh position={[0,-.02,1.22]}><boxGeometry args={[1.2,.16,.08]}/><meshStandardMaterial color="#d6a56d" emissive="#d8894f" emissiveIntensity={glow}/></mesh>
  <group position={[-1.05,.5,1.25]} onClick={e=>{e.stopPropagation();onEnter('studio')}}>
   <mesh><boxGeometry args={[1.45,1.25,.18]}/><meshStandardMaterial color="#b88b69" emissive="#b88b69" emissiveIntensity={night?.16:.03}/></mesh>
   <mesh position={[0,-.02,.12]}><boxGeometry args={[1.18,.92,.05]}/><meshStandardMaterial color="#3a2a2a"/></mesh>
   <Html position={[0,-.83,.15]} center><button className="scene-label neon-label" onClick={()=>onEnter('studio')}>✦ MALF STUDIO</button></Html>
   <mesh position={[0,.66,.2]}><boxGeometry args={[.22,.42,.12]}/><meshStandardMaterial color="#fff0c8" emissive="#ffbd78" emissiveIntensity={glow}/></mesh>
  </group>
  <group position={[1.05,.5,1.25]} onClick={e=>{e.stopPropagation();onEnter('bistro')}}>
   <mesh><boxGeometry args={[1.45,1.25,.18]}/><meshStandardMaterial color="#704b42" emissive="#b7774d" emissiveIntensity={night?.45:.08}/></mesh>
   <mesh position={[0,-.02,.12]}><boxGeometry args={[1.18,.92,.05]}/><meshStandardMaterial color="#241b1b"/></mesh>
   <Html position={[0,-.83,.15]} center><button className="scene-label neon-label" onClick={()=>onEnter('bistro')}>✦ BISTROT</button></Html>
   <pointLight position={[0,.05,.35]} color="#ff9b55" intensity={night?3.5:.65} distance={2.2}/>
  </group>
  <group position={[0,3.55,0]} onClick={e=>{e.stopPropagation();onEnter('rooftop')}}>
   <mesh><cylinderGeometry args={[.35,.35,.08,24]}/><meshStandardMaterial color="#c5a77d" emissive="#c5a77d" emissiveIntensity={night?1:.2}/></mesh>
   <pointLight position={[0,3.75,.15]} color="#e6bb8a" intensity={night?4:.8} distance={3}/><Html position={[0,.42,0]} center><button className="scene-label neon-label" onClick={()=>onEnter('rooftop')}>ROOFTOP</button></Html>
  </group>
   {[-1.75,1.75].map(x=><group key={x} position={[x,-.02,1.75]}><mesh position={[0,.55,0]} castShadow><cylinderGeometry args={[.035,.045,1.1,10]}/><meshStandardMaterial color="#292326"/></mesh><mesh position={[0,1.13,0]}><sphereGeometry args={[.12,12,12]}/><meshStandardMaterial color={night?'#ffd49a':'#d7c6a9'} emissive="#ffc47d" emissiveIntensity={night?2.8:.15}/></mesh><pointLight position={[0,1.13,0]} color="#ffc47d" intensity={night?2.4:0} distance={3}/></group>)}
 </group>;
}
function CameraRig({activeRoom}:{activeRoom:Room}){const controls=useRef<any>(null);useFrame(({camera},dt)=>{const positions:Record<Room,THREE.Vector3>={building:new THREE.Vector3(6,4.2,8),studio:new THREE.Vector3(-1.55,1.15,4.1),bistro:new THREE.Vector3(1.55,1.15,4.1),rooftop:new THREE.Vector3(0,5.2,5.5)};const targets:Record<Room,THREE.Vector3>={building:new THREE.Vector3(0,1,0),studio:new THREE.Vector3(-1,.65,1.05),bistro:new THREE.Vector3(1,.65,1.05),rooftop:new THREE.Vector3(0,3.1,0)};camera.position.lerp(positions[activeRoom],1-Math.exp(-dt*2.7));if(controls.current){controls.current.target.lerp(targets[activeRoom],1-Math.exp(-dt*2.7));controls.current.update();}});return <OrbitControls ref={controls} enabled={activeRoom==='building'} enablePan={false} minPolarAngle={Math.PI/3.5} maxPolarAngle={Math.PI/2.05} minDistance={6} maxDistance={12} enableDamping dampingFactor={.08}/>;}
export function NYCBuildingScene({onEnter,night,activeRoom}:{onEnter:(r:Room)=>void;night:boolean;activeRoom:Room}) { return <div className="scene-canvas"><Canvas shadows dpr={[1,2]} performance={{min:0.65,max:1,dynamic:true}} camera={{position:[6,4.2,8],fov:36}} gl={{antialias:true,alpha:true}}><color attach="background" args={[night?'#17151d':'#796e68']}/><fog attach="fog" args={[night?'#17151d':'#796e68',12,24]}/><ambientLight intensity={night?.38:0.95}/><hemisphereLight args={[night?'#8a789b':'#d9e7ff',night?'#251d29':'#806b5d',night?.42:.75]}/><directionalLight position={[5,8,6]} intensity={night?.72:2.15} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-far={22}/><pointLight position={[-2,2,4]} color="#e9ad78" intensity={night?12:3}/>{night&&<Stars radius={80} depth={35} count={900} factor={3} fade/>}<Suspense fallback={null}><Building onEnter={onEnter} night={night} activeRoom={activeRoom}/></Suspense><Environment preset="city"/><CameraRig activeRoom={activeRoom}/></Canvas></div>; }
