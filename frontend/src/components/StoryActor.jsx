
import React, { Suspense, useEffect, useMemo } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import * as THREE from "three";

const MODEL_PATH = "/models/codetoon-character.glb";

// Keep the camera focused on the complete character.
function CharacterCamera() {
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(0, 1.0, 4.2);
    camera.lookAt(0, 0.92, 0);
    camera.updateProjectionMatrix();
  }, [camera]);

  return null;
}

function AnimatedCharacter({ mood = "idle", design = {} }) {
  const gltf = useLoader(GLTFLoader, MODEL_PATH);

  const model = useMemo(
    () => clone(gltf.scene),
    [gltf.scene]
  );

  const mixer = useMemo(
    () => new THREE.AnimationMixer(model),
    [model]
  );

  const animationName = useMemo(() => {
    const value = String(mood || "idle").toLowerCase();

    if (/walk|move/.test(value)) return "walk";
    if (/run/.test(value)) return "run";
    if (/cheer|celebrat|excited/.test(value)) return "jump";

    if (/talk|speak|explain|give|take|happy|wave/.test(value)) {
      return "wave";
    }

    return "idle";
  }, [mood]);

  const selectedClip = useMemo(
    () =>
      gltf.animations.find(
        (clip) => clip.name.toLowerCase() === animationName
      ) ||
      gltf.animations.find(
        (clip) => clip.name.toLowerCase() === "idle"
      ),
    [gltf.animations, animationName]
  );

  useEffect(() => {
    if (!selectedClip) return;

    mixer.stopAllAction();

    const action = mixer.clipAction(selectedClip);

    action.reset();
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.fadeIn(0.25);
    action.play();

    return () => {
      action.fadeOut(0.2);
    };
  }, [mixer, selectedClip]);

  useFrame((_, delta) => {
    mixer.update(Math.min(delta, 0.05));
  });

  // Clothing colour customization.
  useEffect(() => {
    if (!/^#[0-9a-fA-F]{6}$/.test(design.color || "")) return;

    model.traverse((object) => {
      if (!object.isMesh || !object.material) return;

      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];

      materials.forEach((material) => {
        const name = material.name.toLowerCase();

        if (
          name.includes("top_primary") ||
          name.includes("top_secondary")
        ) {
          material.color.set(design.color);
        }
      });
    });
  }, [model, design.color]);

  return (
    <primitive
      object={model}
      position={[0, -0.02, 0]}
      scale={1.75}
    />
  );
}

function LoadingCharacter() {
  return null;
}

export default function StoryActor({
  design = {},
  mood = "idle",
  className = "",
}) {
  return (
    <div className={className} aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{
          position: [0, 1.0, 4.2],
          fov: 30,
          near: 0.1,
          far: 100,
        }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
      >
        <CharacterCamera />

        <ambientLight intensity={1.4} />

        <hemisphereLight
          skyColor="#ffffff"
          groundColor="#b9a58e"
          intensity={1.1}
        />

        <directionalLight
          position={[-3, 5, 5]}
          intensity={2}
        />

        <directionalLight
          position={[3, 2, -3]}
          intensity={0.7}
        />

        <Suspense fallback={<LoadingCharacter />}>
          <AnimatedCharacter
            mood={mood}
            design={design}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
