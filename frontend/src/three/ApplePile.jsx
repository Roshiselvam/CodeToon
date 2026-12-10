import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

// A pile of shiny clay apples. `count` is the REAL number from the program run.
// Up to MAX_APPLES are drawn; the label on the stage shows the true number.

export const MAX_APPLES = 300;

const COLORS = ["#e63b2e", "#d62f2f", "#f6c432", "#8fd14f", "#ff9a2e", "#f4d03f", "#ee5a3a", "#a6d94c"];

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

// fixed random numbers: the same apple always sits at the same place
function makeSeeds() {
  const rand = mulberry32(2024);
  const seeds = [];
  for (let i = 0; i < MAX_APPLES; i += 1) {
    seeds.push({
      u: Math.sqrt(rand()),
      theta: rand() * Math.PI * 2,
      jitter: rand(),
      color: Math.floor(rand() * COLORS.length),
      yaw: rand() * Math.PI * 2,
      tiltX: (rand() - 0.5) * 0.7,
      tiltZ: (rand() - 0.5) * 0.7,
      size: 0.9 + rand() * 0.25,
      leaf: rand() < 0.35,
    });
  }
  return seeds;
}

const SEEDS = makeSeeds();

export function pileSize(count) {
  const n = Math.min(Math.max(count, 0), MAX_APPLES);
  return { radius: 0.3 + 0.075 * Math.sqrt(n), height: 0.25 + 0.1 * Math.sqrt(n) };
}

export default function ApplePile({ count = 10, position = [0, 0, 0] }) {
  const n = Math.min(Math.max(Math.round(count), 0), MAX_APPLES);
  const apples = useRef();
  const stems = useRef();
  const leaves = useRef();

  const { radius, height } = pileSize(n);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    if (!apples.current || !stems.current || !leaves.current) return;

    let leafCount = 0;

    for (let i = 0; i < n; i += 1) {
      const s = SEEDS[i];
      const x = Math.cos(s.theta) * s.u * radius;
      const z = Math.sin(s.theta) * s.u * radius * 0.85;
      const y = height * (1 - s.u * s.u) + 0.15 + s.jitter * 0.08;
      const r = 0.2 * s.size;

      dummy.position.set(x, y, z);
      dummy.rotation.set(s.tiltX, s.yaw, s.tiltZ);
      dummy.scale.set(s.size, 0.92 * s.size, s.size);
      dummy.updateMatrix();
      apples.current.setMatrixAt(i, dummy.matrix);
      apples.current.setColorAt(i, color.set(COLORS[s.color]));

      // stem on top of the apple (it follows the apple's tilt)
      dummy.position.set(x, y, z);
      dummy.rotation.set(s.tiltX, s.yaw, s.tiltZ);
      dummy.translateY(r * 0.88);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      stems.current.setMatrixAt(i, dummy.matrix);

      if (s.leaf) {
        dummy.position.set(x, y, z);
        dummy.rotation.set(s.tiltX, s.yaw, s.tiltZ);
        dummy.translateY(r * 0.95);
        dummy.translateX(0.05);
        dummy.rotateZ(-0.7);
        dummy.scale.set(1.4, 0.22, 0.8);
        dummy.updateMatrix();
        leaves.current.setMatrixAt(leafCount, dummy.matrix);
        leafCount += 1;
      }
    }

    apples.current.count = n;
    stems.current.count = n;
    leaves.current.count = leafCount;

    apples.current.instanceMatrix.needsUpdate = true;
    stems.current.instanceMatrix.needsUpdate = true;
    leaves.current.instanceMatrix.needsUpdate = true;
    if (apples.current.instanceColor) apples.current.instanceColor.needsUpdate = true;
  }, [n, radius, height, dummy, color]);

  return (
    <group position={position}>
      <instancedMesh ref={apples} args={[null, null, MAX_APPLES]} castShadow receiveShadow frustumCulled={false}>
        <sphereGeometry args={[0.2, 24, 18]} />
        <meshStandardMaterial roughness={0.38} metalness={0} />
      </instancedMesh>

      <instancedMesh ref={stems} args={[null, null, MAX_APPLES]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.015, 0.02, 0.11, 8]} />
        <meshStandardMaterial color="#6b4423" roughness={0.8} />
      </instancedMesh>

      <instancedMesh ref={leaves} args={[null, null, MAX_APPLES]} castShadow frustumCulled={false}>
        <sphereGeometry args={[0.085, 12, 8]} />
        <meshStandardMaterial color="#4fae45" roughness={0.6} />
      </instancedMesh>
    </group>
  );
}
