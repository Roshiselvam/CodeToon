import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

// The bright clay-style village orchard behind the characters.

const clay = (color, roughness = 0.7) => <meshStandardMaterial color={color} roughness={roughness} />;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- sky: a big inside-out sphere with a blue gradient ----------
function Sky() {
  const geometry = useMemo(() => {
    const g = new THREE.SphereGeometry(90, 32, 24);
    const top = new THREE.Color("#5aa6f0");
    const mid = new THREE.Color("#a9d8ff");
    const low = new THREE.Color("#e3f4ff");
    const colors = [];
    const position = g.attributes.position;

    for (let i = 0; i < position.count; i += 1) {
      const t = THREE.MathUtils.clamp((position.getY(i) + 10) / 70, 0, 1);
      const c = t < 0.5 ? low.clone().lerp(mid, t * 2) : mid.clone().lerp(top, (t - 0.5) * 2);
      colors.push(c.r, c.g, c.b);
    }

    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return g;
  }, []);

  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} />
    </mesh>
  );
}

// ---------- ground and soft hills ----------
function Ground() {
  const hills = [
    { p: [-13, -1.2, -14], s: [9, 4.2, 6], c: "#7fcf5a" },
    { p: [-4, -1.5, -17], s: [10, 4.8, 6], c: "#9bdc63" },
    { p: [8, -1.4, -15], s: [9, 4.4, 6], c: "#6fc552" },
    { p: [17, -1.2, -11], s: [8, 5, 6], c: "#88d45c" },
    { p: [-19, -1.2, -8], s: [7, 4, 6], c: "#93d95f" },
    { p: [2, -2, -10], s: [12, 2.6, 4], c: "#a8e26c" },
  ];

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[60, 64]} />
        {clay("#97dd5c", 0.9)}
      </mesh>

      {hills.map((hill, i) => (
        <mesh key={i} position={hill.p} scale={hill.s} receiveShadow castShadow>
          <sphereGeometry args={[1, 32, 20]} />
          {clay(hill.c, 0.9)}
        </mesh>
      ))}
    </group>
  );
}

// ---------- puffy clay trees ----------
function Tree({ position, scale = 1, tone = 0 }) {
  const greens = [
    ["#5fbf4a", "#78d15a", "#4aa63e"],
    ["#7cc94f", "#95db62", "#63b142"],
    ["#4fae6a", "#69c583", "#3d9657"],
  ][tone % 3];

  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 1, 0]}>
        <cylinderGeometry args={[0.2, 0.32, 2, 14]} />
        {clay("#8a5a3b", 0.85)}
      </mesh>
      <mesh castShadow position={[0, 2.7, 0]} scale={[1, 0.9, 1]}>
        <sphereGeometry args={[1.35, 28, 20]} />
        {clay(greens[0])}
      </mesh>
      <mesh castShadow position={[-0.9, 2.2, 0.3]}>
        <sphereGeometry args={[0.9, 24, 18]} />
        {clay(greens[2])}
      </mesh>
      <mesh castShadow position={[0.85, 3.2, 0.1]}>
        <sphereGeometry args={[0.85, 24, 18]} />
        {clay(greens[1])}
      </mesh>
    </group>
  );
}

// ---------- tiny village houses ----------
function House({ position, rotationY = 0, wall, roof, scale = 1 }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh castShadow position={[0, 1, 0]}>
        <boxGeometry args={[2.2, 2, 2]} />
        {clay(wall, 0.8)}
      </mesh>
      <mesh castShadow position={[0, 2.55, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.8, 1.3, 4]} />
        {clay(roof, 0.75)}
      </mesh>
      <mesh position={[0, 0.55, 1.01]}>
        <boxGeometry args={[0.5, 0.9, 0.05]} />
        {clay("#7a4a2c")}
      </mesh>
      <mesh position={[0.65, 1.25, 1.01]}>
        <boxGeometry args={[0.45, 0.45, 0.05]} />
        {clay("#bfe9ff", 0.3)}
      </mesh>
      <mesh position={[-0.65, 1.25, 1.01]}>
        <boxGeometry args={[0.45, 0.45, 0.05]} />
        {clay("#bfe9ff", 0.3)}
      </mesh>
    </group>
  );
}

// ---------- clouds that drift slowly ----------
function Cloud({ start, speed, scale, seed }) {
  const group = useRef();
  const puffs = useMemo(() => {
    const rand = mulberry32(seed);
    return Array.from({ length: 5 }, (_, i) => ({
      p: [(i - 2) * 0.9 + rand() * 0.3, rand() * 0.5, rand() * 0.4],
      r: 0.8 + rand() * 0.55,
    }));
  }, [seed]);

  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.position.x += delta * speed;
    if (group.current.position.x > 40) group.current.position.x = -40;
  });

  return (
    <group ref={group} position={start} scale={scale}>
      {puffs.map((puff, i) => (
        <mesh key={i} position={puff.p} scale={[1, 0.8, 0.8]}>
          <sphereGeometry args={[puff.r, 20, 14]} />
          <meshStandardMaterial color="#ffffff" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

// ---------- foreground flowers ----------
function Flower({ position, scale = 1, color = "#ffffff" }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.04, 0.05, 1, 8]} />
        {clay("#5fae45")}
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const angle = (i / 5) * Math.PI * 2;
        return (
          <mesh
            key={i}
            castShadow
            position={[Math.cos(angle) * 0.2, 1.05, Math.sin(angle) * 0.2]}
            rotation={[0, -angle, Math.PI / 5]}
            scale={[1.4, 0.45, 0.9]}
          >
            <sphereGeometry args={[0.17, 14, 10]} />
            {clay(color, 0.55)}
          </mesh>
        );
      })}
      <mesh position={[0, 1.05, 0]}>
        <sphereGeometry args={[0.1, 14, 10]} />
        {clay("#ffd23f", 0.5)}
      </mesh>
    </group>
  );
}

export default function OrchardWorld() {
  return (
    <group>
      <Sky />
      <Ground />

      {/* trees */}
      <Tree position={[-7.5, 0, -3.5]} scale={1.25} tone={0} />
      <Tree position={[-10.5, 0, -7]} scale={1.5} tone={1} />
      <Tree position={[7.5, 0, -5]} scale={1.3} tone={2} />
      <Tree position={[11, 0, -9]} scale={1.6} tone={0} />
      <Tree position={[-3.5, 0, -11]} scale={1.2} tone={1} />
      <Tree position={[3, 0, -13]} scale={1.4} tone={2} />

      {/* village */}
      <House position={[-1.5, 0, -9]} rotationY={0.2} wall="#ffd1a1" roof="#e0455f" scale={1.1} />
      <House position={[2.2, 0, -10.5]} rotationY={-0.15} wall="#bfe6ff" roof="#8a63f0" scale={1.25} />
      <House position={[5.4, 0, -9.2]} rotationY={0.1} wall="#ffe9a0" roof="#27b6cc" scale={1} />

      {/* clouds */}
      <Cloud start={[-18, 13, -22]} speed={0.35} scale={1.8} seed={1} />
      <Cloud start={[6, 16, -26]} speed={0.22} scale={2.3} seed={2} />
      <Cloud start={[24, 11, -20]} speed={0.3} scale={1.5} seed={3} />

      {/* flowers near the camera */}
      <Flower position={[4.2, 0, 2.4]} scale={0.9} color="#ffffff" />
      <Flower position={[5.0, 0, 1.6]} scale={0.7} color="#ff8fb1" />
      <Flower position={[-4.6, 0, 2.2]} scale={0.85} color="#ffffff" />
      <Flower position={[-5.3, 0, 1.4]} scale={0.7} color="#c77dff" />
    </group>
  );
}
