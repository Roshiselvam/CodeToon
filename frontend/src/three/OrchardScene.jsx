import React from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import OrchardWorld from "./OrchardWorld.jsx";
import ApplePile from "./ApplePile.jsx";
import ClayCharacter from "./ClayCharacter.jsx";

// A slow, gentle camera sway so the 3D world feels alive
function CameraRig() {
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const camera = state.camera;
    camera.position.x = Math.sin(t * 0.18) * 0.7;
    camera.position.y = 1.9 + Math.sin(t * 0.13) * 0.1;
    camera.lookAt(0, 1.2, 0);
  });

  return null;
}

// characters: [{ id, design, mood, talking, position, rotationY, scale }]
export default function OrchardScene({ characters = [], apples = 0, applePosition = [0, 0, 1.3] }) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      flat
      camera={{ position: [0, 1.9, 7.6], fov: 40, near: 0.1, far: 200 }}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      onCreated={({ gl, scene }) => {
        gl.setClearColor(new THREE.Color("#a9d8ff"));
        scene.fog = new THREE.Fog("#d9f0ff", 28, 70);
      }}
    >
      <hemisphereLight args={["#cfeaff", "#8fd45a", 1.15]} />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[6, 11, 7]}
        intensity={2.1}
        color="#fff4dc"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-bias={-0.0004}
        shadow-radius={5}
      />

      <CameraRig />
      <OrchardWorld />
      <ApplePile count={apples} position={applePosition} />

      {characters.map((c, i) => (
        <ClayCharacter
          key={c.id || i}
          design={c.design}
          mood={c.mood}
          talking={c.talking}
          position={c.position || [0, 0, 0]}
          rotationY={c.rotationY || 0}
          scale={c.scale || 1}
          seed={i + 1}
        />
      ))}
    </Canvas>
  );
}
