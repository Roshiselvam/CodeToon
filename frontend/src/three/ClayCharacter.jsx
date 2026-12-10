import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// One 3D "clay" character, built from the same design the AI writes in the screenplay:
//   design = { body, color, accessory, face }
//   mood   = happy | think | surprised | oops | cheer | null
//   talking = true while the character speaks

const BODIES = {
  round: { kind: "ellipsoid", a: 0.62, b: 0.58, c: 0.6, cy: 0.72 },
  tall: { kind: "ellipsoid", a: 0.44, b: 0.8, c: 0.44, cy: 0.92, capsule: true },
  square: { kind: "box", w: 1.15, h: 1.0, d: 0.95, cy: 0.68, r: 0.28 },
  bean: { kind: "ellipsoid", a: 0.5, b: 0.7, c: 0.5, cy: 0.82, tilt: 0.1 },
  tiny: { kind: "ellipsoid", a: 0.42, b: 0.42, c: 0.42, cy: 0.5 },
};

const INK = "#1a1630";
const CREAM = "#fff1c9";
const PINK = "#ff8fb1";

const clay = (color, extra = {}) => ({ color, roughness: 0.55, metalness: 0, ...extra });

function darker(hex, amount) {
  const c = new THREE.Color(/^#[0-9a-fA-F]{6}$/.test(hex || "") ? hex : "#7c5cff");
  return `#${c.clone().multiplyScalar(1 - amount).getHexString()}`;
}

// z of the body surface at (x, y) (y is measured from the body centre)
function frontZ(body, x, y) {
  if (body.kind === "box") return body.d / 2;
  const t = 1 - (x / body.a) ** 2 - (y / body.b) ** 2;
  return body.c * Math.sqrt(Math.max(t, 0.02));
}

function Clay({ color, children, ...props }) {
  return (
    <mesh castShadow {...props}>
      {children}
      <meshStandardMaterial {...clay(color)} />
    </mesh>
  );
}

function Eye({ x, y, z, r, look, big, pupilScale, glint, eyeRef }) {
  const lookX = look[0] * r;
  const lookY = look[1] * r;
  const pr = r * 0.6 * pupilScale;

  return (
    <group position={[x, y, z]} ref={eyeRef}>
      <mesh scale={[big, 1.1 * big, 0.78 * big]}>
        <sphereGeometry args={[r, 28, 20]} />
        <meshStandardMaterial color="#ffffff" roughness={0.25} />
      </mesh>
      <mesh position={[lookX * 0.55, lookY * 0.55, r * 0.62]}>
        <sphereGeometry args={[pr, 20, 16]} />
        <meshStandardMaterial color={INK} roughness={0.2} />
      </mesh>
      {glint && (
        <mesh position={[lookX * 0.55 + pr * 0.35, lookY * 0.55 + pr * 0.4, r * 0.62 + pr * 0.8]}>
          <sphereGeometry args={[pr * 0.28, 10, 8]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      )}
    </group>
  );
}

function Accessory({ kind, body, eyeX, eyeY, eyeR, eyeZ }) {
  const isBox = body.kind === "box";
  const top = isBox ? body.h / 2 : body.b;
  const hw = isBox ? body.w / 2 : body.a;
  const front = isBox ? body.d / 2 : body.c;

  switch (kind) {
    case "cap": {
      const rr = hw * 0.88;
      return (
        <group position={[0, top - rr * 0.32, 0]}>
          <mesh castShadow scale={[1, 0.8, front / hw + 0.1]}>
            <sphereGeometry args={[rr, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial {...clay("#2f6bff")} />
          </mesh>
          <mesh castShadow position={[0, 0.02, front * 0.55]} rotation={[0.1, 0, 0]}>
            <cylinderGeometry args={[rr * 0.78, rr * 0.78, 0.05, 28, 1, false, -Math.PI / 2, Math.PI]} />
            <meshStandardMaterial {...clay("#1d4fc4")} />
          </mesh>
          <mesh position={[0, rr * 0.8, 0]}>
            <sphereGeometry args={[0.06, 12, 10]} />
            <meshStandardMaterial {...clay("#ffd23f")} />
          </mesh>
        </group>
      );
    }

    case "glasses":
      return (
        <group position={[0, eyeY, eyeZ + eyeR * 0.5]}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * eyeX, 0, 0]}>
              <torusGeometry args={[eyeR * 1.45, 0.035, 12, 32]} />
              <meshStandardMaterial {...clay("#222a3f")} />
            </mesh>
          ))}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.025, eyeX * 2 - eyeR * 2.9, 4, 8]} />
            <meshStandardMaterial {...clay("#222a3f")} />
          </mesh>
        </group>
      );

    case "bow":
      return (
        <group position={[hw * 0.45, top - 0.02, front * 0.25]} rotation={[0.3, 0, -0.35]}>
          {[-1, 1].map((side) => (
            <mesh key={side} castShadow position={[side * 0.13, 0, 0]} rotation={[0, 0, side * -Math.PI / 2]}>
              <coneGeometry args={[0.13, 0.26, 4]} />
              <meshStandardMaterial {...clay("#ff5d8f")} />
            </mesh>
          ))}
          <mesh castShadow>
            <sphereGeometry args={[0.075, 14, 12]} />
            <meshStandardMaterial {...clay("#e0306d")} />
          </mesh>
        </group>
      );

    case "crown":
      return (
        <group position={[0, top - 0.02, 0]}>
          <mesh castShadow position={[0, 0.06, 0]}>
            <cylinderGeometry args={[hw * 0.5, hw * 0.55, 0.12, 24, 1, true]} />
            <meshStandardMaterial color="#ffd23f" roughness={0.35} metalness={0.25} side={THREE.DoubleSide} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => {
            const angle = (i / 5) * Math.PI * 2;
            return (
              <mesh
                key={i}
                castShadow
                position={[Math.sin(angle) * hw * 0.5, 0.2, Math.cos(angle) * hw * 0.5]}
              >
                <coneGeometry args={[0.07, 0.2, 8]} />
                <meshStandardMaterial color="#ffd23f" roughness={0.35} metalness={0.25} />
              </mesh>
            );
          })}
        </group>
      );

    case "scarf": {
      const y = isBox ? -body.h * 0.34 : -body.b * 0.42;
      const radius = isBox ? hw * 0.98 : body.a * Math.sqrt(1 - 0.42 ** 2) * 1.02;
      return (
        <group position={[0, y, 0]}>
          <mesh castShadow rotation={[Math.PI / 2, 0, 0]} scale={[1, front / hw, 1]}>
            <torusGeometry args={[radius, 0.1, 16, 36]} />
            <meshStandardMaterial {...clay("#ff6b7a")} />
          </mesh>
          <mesh castShadow position={[hw * 0.35, -0.2, front * 0.86]} rotation={[0.1, 0, 0.12]}>
            <capsuleGeometry args={[0.09, 0.26, 6, 12]} />
            <meshStandardMaterial {...clay("#e04a5b")} />
          </mesh>
        </group>
      );
    }

    case "headband": {
      const y = isBox ? body.h * 0.34 : body.b * 0.62;
      const radius = isBox ? hw * 0.98 : body.a * Math.sqrt(1 - 0.62 ** 2) * 1.01;
      return (
        <mesh castShadow position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, front / hw, 1]}>
          <torusGeometry args={[radius, 0.055, 12, 36]} />
          <meshStandardMaterial {...clay("#ff9f43")} />
        </mesh>
      );
    }

    case "antenna":
      return (
        <group position={[0, top - 0.02, 0]}>
          <mesh castShadow position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.3, 10]} />
            <meshStandardMaterial {...clay("#2b3350")} />
          </mesh>
          <mesh castShadow position={[0, 0.32, 0]}>
            <sphereGeometry args={[0.085, 16, 12]} />
            <meshStandardMaterial {...clay("#3dd6a3", { emissive: "#1d8a68", emissiveIntensity: 0.4 })} />
          </mesh>
        </group>
      );

    default:
      return null;
  }
}

export default function ClayCharacter({
  design,
  mood = null,
  talking = false,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  seed = 0,
}) {
  const body = BODIES[design && design.body] || BODIES.round;
  const color = design && /^#[0-9a-fA-F]{6}$/.test(design.color || "") ? design.color : "#7c5cff";
  const face = (design && design.face) || "happy";
  const accessory = (design && design.accessory) || "none";
  const isBox = body.kind === "box";

  const root = useRef();
  const inner = useRef();
  const armL = useRef();
  const armR = useRef();
  const eyeL = useRef();
  const eyeR = useRef();

  const boxGeometry = useMemo(
    () => (isBox ? new RoundedBoxGeometry(body.w, body.h, body.d, 8, body.r) : null),
    [isBox, body]
  );

  // ---------- face layout ----------
  const eyeRadius = isBox ? 0.17 : Math.min(0.17, body.a * 0.3);
  const eyeY = isBox ? 0.2 : body.b * 0.22;
  const eyeX = isBox ? 0.3 : body.a * 0.38;
  const eyeZ = frontZ(body, eyeX, eyeY) - eyeRadius * 0.28;
  const mouthY = eyeY - eyeRadius * 2.05;
  const mouthW = eyeRadius * 0.95;
  const mouthZ = frontZ(body, 0, mouthY) + 0.02;
  const cheekY = eyeY - eyeRadius * 1.25;
  const cheekX = eyeX + eyeRadius * 1.25;
  const cheekZ = frontZ(body, cheekX, cheekY) - 0.03;
  const halfW = isBox ? body.w / 2 : body.a;
  const armX = halfW * (isBox ? 1.0 : 0.94);
  const armY = isBox ? 0.05 : body.b * 0.05;

  // ---------- expression ----------
  let look = [0, -0.05];
  let big = 1;
  let pupil = 1;
  let glint = face === "excited";
  if (face === "shy") look = [-0.35, -0.32];
  if (face === "excited") big = 1.18;
  if (mood === "think") look = [0.42, 0.42];
  if (mood === "surprised") {
    big = 1.28;
    pupil = 0.65;
  }
  if (mood === "oops") {
    pupil = 0.55;
    look = [0, -0.1];
  }
  if (mood === "cheer") glint = true;

  const sunglasses = face === "cool" && !mood;
  const sleepy = face === "sleepy" && !mood;

  let mouth = "smile";
  if (mood === "cheer" || mood === "surprised" || (face === "excited" && !mood)) mouth = "open";
  else if (mood === "think") mouth = "flat";
  else if (mood === "oops") mouth = "frown";
  else if (face === "sleepy") mouth = "tiny";
  else if (face === "shy") mouth = "shy";
  else if (face === "cool") mouth = "smirk";

  const feet = darker(color, 0.35);
  const blinkOffset = seed * 1.7;

  useFrame((state) => {
    const t = state.clock.elapsedTime + seed * 3.1;
    if (!root.current || !inner.current) return;

    // breathing and bobbing
    const talk = talking ? Math.abs(Math.sin(t * 9)) * 0.06 : 0;
    const breathe = Math.sin(t * 2.1) * 0.015;
    inner.current.scale.set(1 - breathe * 0.5, 1 + breathe + talk * 0.4, 1 - breathe * 0.5);

    let jump = 0;
    if (mood === "cheer") jump = Math.abs(Math.sin(t * 6)) * 0.35;
    root.current.position.y = position[1] + jump + talk * 0.5;

    root.current.rotation.z = mood === "oops" ? Math.sin(t * 22) * 0.05 : Math.sin(t * 1.3) * 0.015;

    // arms
    if (armL.current && armR.current) {
      const wave = Math.sin(t * 2.4) * 0.08;
      if (mood === "cheer") {
        armL.current.rotation.z = -2.7 + Math.sin(t * 12) * 0.25;
        armR.current.rotation.z = 2.7 - Math.sin(t * 12) * 0.25;
      } else if (talking) {
        armL.current.rotation.z = -0.35 + wave;
        armR.current.rotation.z = 0.9 + Math.sin(t * 8) * 0.35;
      } else {
        armL.current.rotation.z = -0.3 + wave;
        armR.current.rotation.z = 0.3 - wave;
      }
    }

    // blinking
    const blinkPhase = (t + blinkOffset) % 3.4;
    const blink = blinkPhase > 3.28 ? 0.1 : 1;
    if (eyeL.current) eyeL.current.scale.y = blink;
    if (eyeR.current) eyeR.current.scale.y = blink;
  });

  const bodyMaterial = <meshStandardMaterial {...clay(color)} />;

  return (
    <group ref={root} position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* feet */}
      {[-1, 1].map((side) => (
        <mesh key={side} castShadow position={[side * 0.26, 0.09, 0.12]} scale={[1, 0.55, 1.35]}>
          <sphereGeometry args={[0.2, 20, 14]} />
          <meshStandardMaterial {...clay(feet)} />
        </mesh>
      ))}

      <group position={[0, body.cy, 0]} rotation={[0, 0, body.tilt || 0]}>
        <group ref={inner}>
          {/* body */}
          {isBox ? (
            <mesh castShadow geometry={boxGeometry}>
              {bodyMaterial}
            </mesh>
          ) : body.capsule ? (
            <mesh castShadow>
              <capsuleGeometry args={[body.a, (body.b - body.a) * 2, 12, 32]} />
              {bodyMaterial}
            </mesh>
          ) : (
            <mesh castShadow scale={[body.a, body.b, body.c]}>
              <sphereGeometry args={[1, 40, 28]} />
              {bodyMaterial}
            </mesh>
          )}

          {/* belly */}
          <mesh position={[0, isBox ? -0.36 : -body.b * 0.66, frontZ(body, 0, isBox ? -0.36 : -body.b * 0.66) - 0.06]}
            scale={[isBox ? 0.32 : body.a * 0.5, isBox ? 0.12 : body.b * 0.17, 0.12]}>
            <sphereGeometry args={[1, 24, 16]} />
            <meshStandardMaterial {...clay(CREAM)} />
          </mesh>

          {/* eyes */}
          {sunglasses ? (
            <group>
              {[-1, 1].map((side) => (
                <mesh key={side} position={[side * eyeX, eyeY, eyeZ + eyeRadius * 0.55]} castShadow>
                  <sphereGeometry args={[eyeRadius * 1.05, 20, 14]} />
                  <meshStandardMaterial color={INK} roughness={0.15} />
                </mesh>
              ))}
              <mesh position={[0, eyeY, eyeZ + eyeRadius * 0.6]} rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.025, eyeX * 1.4, 4, 8]} />
                <meshStandardMaterial color={INK} />
              </mesh>
            </group>
          ) : sleepy ? (
            <group>
              {[-1, 1].map((side) => (
                <mesh key={side} position={[side * eyeX, eyeY, eyeZ + eyeRadius * 0.45]} rotation={[0, 0, Math.PI]}>
                  <torusGeometry args={[eyeRadius * 0.85, 0.032, 10, 20, Math.PI]} />
                  <meshStandardMaterial color={INK} />
                </mesh>
              ))}
            </group>
          ) : (
            <>
              <Eye x={-eyeX} y={eyeY} z={eyeZ} r={eyeRadius} look={look} big={big} pupilScale={pupil} glint={glint} eyeRef={eyeL} />
              <Eye x={eyeX} y={eyeY} z={eyeZ} r={eyeRadius} look={look} big={big} pupilScale={pupil} glint={glint} eyeRef={eyeR} />
            </>
          )}

          {/* cheeks */}
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * cheekX, cheekY, cheekZ]} scale={[1, 0.7, 0.35]}>
              <sphereGeometry args={[eyeRadius * 0.62 * (face === "shy" ? 1.3 : 1), 16, 12]} />
              <meshStandardMaterial color={PINK} roughness={0.8} transparent opacity={face === "shy" ? 0.95 : 0.7} />
            </mesh>
          ))}

          {/* mouth */}
          <group position={[0, mouthY, mouthZ]}>
            {mouth === "smile" && (
              <mesh position={[0, mouthW * 0.5, 0]} rotation={[0, 0, Math.PI]}>
                <torusGeometry args={[mouthW, 0.03, 10, 24, Math.PI]} />
                <meshStandardMaterial color={INK} />
              </mesh>
            )}
            {mouth === "shy" && (
              <mesh position={[0, mouthW * 0.3, 0]} rotation={[0, 0, Math.PI]}>
                <torusGeometry args={[mouthW * 0.6, 0.028, 10, 20, Math.PI]} />
                <meshStandardMaterial color={INK} />
              </mesh>
            )}
            {mouth === "smirk" && (
              <mesh position={[0.03, mouthW * 0.5, 0]} rotation={[0, 0, Math.PI + 0.25]}>
                <torusGeometry args={[mouthW, 0.03, 10, 24, Math.PI]} />
                <meshStandardMaterial color={INK} />
              </mesh>
            )}
            {mouth === "frown" && (
              <mesh position={[0, -mouthW * 0.45, 0]}>
                <torusGeometry args={[mouthW * 0.8, 0.03, 10, 24, Math.PI]} />
                <meshStandardMaterial color={INK} />
              </mesh>
            )}
            {mouth === "flat" && (
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.027, mouthW * 1.1, 4, 8]} />
                <meshStandardMaterial color={INK} />
              </mesh>
            )}
            {mouth === "tiny" && (
              <mesh scale={[1, 0.8, 0.4]}>
                <sphereGeometry args={[mouthW * 0.38, 14, 10]} />
                <meshStandardMaterial color="#c2185b" />
              </mesh>
            )}
            {mouth === "open" && mood === "surprised" && (
              <mesh scale={[1, 1.15, 0.4]}>
                <sphereGeometry args={[mouthW * 0.55, 20, 14]} />
                <meshStandardMaterial color="#7a1230" roughness={0.4} />
              </mesh>
            )}
            {mouth === "open" && mood !== "surprised" && (
              <mesh position={[0, mouthW * 0.3, 0]} scale={[1.25, 1.05, 0.5]}>
                <sphereGeometry args={[mouthW * 0.8, 24, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
                <meshStandardMaterial color="#7a1230" roughness={0.4} side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>

          {/* a sweat drop when something goes wrong */}
          {mood === "oops" && (
            <mesh position={[halfW * 0.72, (isBox ? body.h / 2 : body.b) * 0.7, frontZ(body, 0, 0) * 0.4]} scale={[1, 1.5, 1]}>
              <sphereGeometry args={[0.06, 12, 10]} />
              <meshStandardMaterial color="#4cc9f0" roughness={0.2} />
            </mesh>
          )}

          <Accessory kind={accessory} body={body} eyeX={eyeX} eyeY={eyeY} eyeR={eyeRadius} eyeZ={eyeZ} />
        </group>

        {/* arms */}
        {[
          { side: -1, ref: armL },
          { side: 1, ref: armR },
        ].map(({ side, ref }) => (
          <group key={side} ref={ref} position={[side * armX, armY, 0]}>
            <mesh castShadow position={[0, -0.2, 0]}>
              <capsuleGeometry args={[0.09, 0.22, 8, 14]} />
              {bodyMaterial}
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
