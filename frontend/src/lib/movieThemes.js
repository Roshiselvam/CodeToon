// Themes for the 3D movie: each theme has its own world, its own 5 characters and its own teacher.
// No React here. movieEngine.js uses it:  engine.load(script, "space")
//
// To add a theme: add an entry to THEMES (sky, light, 5 "types", a "teacher", a "scenery" function)
// and one function per new character id in DECOR (what is added to the round body).
//
// Body coordinates: the character looks towards +z, "b" is the body group, rx / ry / rz are the
// body radii, so the front of the body at (x, y) is at z = rz * sqrt(1 - x²/rx² - y²/ry²).

import * as THREE from "three";

// A repeatable "random" number between 0 and 1 (the same world every time)
const rnd = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------------------------------------------------------------- small builders
const ball = (e, r, color, x, y, z, sx = 1, sy = 1, sz = 1, rough = 0.65) => {
  const m = e.mesh(new THREE.SphereGeometry(r, 18, 14), e.mat(color, rough), x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
};
const tube = (e, rTop, rBottom, h, color, x, y, z, seg = 12, rough = 0.7) =>
  e.mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), e.mat(color, rough), x, y, z);
const cone = (e, r, h, color, x, y, z, seg = 10, rough = 0.7) =>
  e.mesh(new THREE.ConeGeometry(r, h, seg), e.mat(color, rough), x, y, z);
const box = (e, w, h, d, color, x, y, z, rough = 0.7) =>
  e.mesh(new THREE.BoxGeometry(w, h, d), e.mat(color, rough), x, y, z);
const flat = (o) => {
  o.rotation.x = -Math.PI / 2;
  o.castShadow = false;
  return o;
};

// where the front of the body is at (x, y)
const front = (rx, ry, rz, x, y) => rz * Math.sqrt(Math.max(0.06, 1 - (x * x) / (rx * rx) - (y * y) / (ry * ry)));

function glasses(e, b, rx, ry, rz, radius = 0.26) {
  const ex = rx * 0.32;
  [-1, 1].forEach((s) => b.add(e.mesh(new THREE.TorusGeometry(radius, 0.035, 8, 24), e.mat(0x222222, 0.3, 0.5), s * ex, ry * 0.22, rz * 0.93)));
  b.add(box(e, ex * 0.8, 0.03, 0.03, 0x222222, 0, ry * 0.22, rz * 0.93));
}

// ---------------------------------------------------------------- 1. Veggie village (the original world)
const VEGGIE_TYPES = [
  { id: "potato", color: 0xc9a066, dark: 0xa97f45, rx: 0.85, ry: 1.05, rz: 0.8 },
  { id: "carrot", color: 0xff8a1f, dark: 0xd96a00, rx: 0.6, ry: 1.15, rz: 0.58 },
  { id: "tomato", color: 0xe53935, dark: 0xb71c1c, rx: 0.95, ry: 0.9, rz: 0.9 },
  { id: "onion", color: 0x9c4dcc, dark: 0x7b2fa0, rx: 0.85, ry: 1.0, rz: 0.8 },
  { id: "pumpkin", color: 0xff9800, dark: 0xe65100, rx: 1.0, ry: 0.85, rz: 0.95 },
];

function sceneryVeggie(e) {
  const g = new THREE.Group();
  g.add(flat(e.mesh(new THREE.CircleGeometry(45, 48), e.mat(0x6cc04a, 1))));
  g.add(flat(e.mesh(new THREE.PlaneGeometry(40, 4.2), e.mat(0xc9a36a, 1), 0, 0.01, 2.3)));

  [[-12, -10], [-6, -13], [9, -11], [13, -7], [-14, -6], [16, -12]].forEach(([x, z]) => {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    t.add(tube(e, 0.35, 0.5, 2.2, 0x9bd36a, 0, 1.1, 0));
    [[0, 2.9, 0, 1.5], [-0.9, 2.5, 0.2, 1.1], [0.9, 2.5, -0.2, 1.1]].forEach(([bx, by, bz, r]) => {
      t.add(ball(e, r, 0x2e8b3e, bx, by, bz, 1, 1, 1, 0.9));
    });
    g.add(t);
  });

  for (let k = 0; k < 9; k += 1) {
    g.add(ball(e, 0.7 + ((k * 37) % 10) / 25, 0x8fd16a, -16 + k * 4, 0.5, 5.2 + (k % 3), 1, 1, 1, 0.8));
  }
  for (let k = 0; k < 70; k += 1) {
    const gx = -18 + ((k * 53) % 36);
    const gz = -14 + ((k * 29) % 22);
    if (gz > 0.2 && gz < 4.4) continue;
    g.add(cone(e, 0.08, 0.5, 0x4aa83a, gx, 0.25, gz, 5));
  }

  const castle = new THREE.Group();
  castle.position.set(-6, 0, -26);
  [[0, 7, 2], [3, 5, 1.5], [-3, 5, 1.5]].forEach(([x, h, r]) => {
    castle.add(tube(e, r, r, h, 0xf3b6c8, x, h / 2, 0, 16));
    castle.add(cone(e, r * 1.2, h * 0.45, 0xc0392b, x, h + h * 0.22, 0, 16));
  });
  g.add(castle);
  return g;
}

// ---------------------------------------------------------------- 2. Space aliens
const SPACE_TYPES = [
  { id: "alien_green", color: 0x7ee081, dark: 0x4fb35a, rx: 0.9, ry: 1.0, rz: 0.85 },
  { id: "alien_purple", color: 0xb07cff, dark: 0x8456d6, rx: 0.85, ry: 1.05, rz: 0.8 },
  { id: "alien_blue", color: 0x5ec8ff, dark: 0x2f9bd6, rx: 0.95, ry: 0.92, rz: 0.88 },
  { id: "alien_pink", color: 0xff8fc8, dark: 0xd95f9c, rx: 0.8, ry: 1.1, rz: 0.78 },
  { id: "robot_orange", color: 0xffa940, dark: 0x6d7385, rx: 1.0, ry: 0.88, rz: 0.92 },
];

function scenerySpace(e) {
  const g = new THREE.Group();
  g.add(flat(e.mesh(new THREE.CircleGeometry(45, 48), e.mat(0x6f759b, 1))));
  g.add(flat(e.mesh(new THREE.PlaneGeometry(40, 4.2), e.mat(0x9096b8, 1), 0, 0.01, 2.3)));

  [[-9, -5, 2.2], [7, -8, 2.8], [-15, -12, 3.2], [13, -14, 2.4], [0, -12, 2], [-5, 7.5, 1.6], [10, 7, 1.8], [-18, 3, 2.2], [18, 2, 2.6]].forEach(([x, z, r]) => {
    g.add(flat(e.mesh(new THREE.CircleGeometry(r, 24), e.mat(0x5a6086, 1), x, 0.02, z)));
    g.add(flat(e.mesh(new THREE.RingGeometry(r, r * 1.15, 24), e.mat(0x8a90b4, 1), x, 0.03, z)));
  });

  for (let k = 0; k < 14; k += 1) {
    const rock = e.mesh(new THREE.DodecahedronGeometry(0.3 + rnd(k) * 0.7), e.mat(0x8b90ad, 0.9), -20 + k * 3 + rnd(k + 30) * 2, 0.3, rnd(k + 60) > 0.5 ? -8 - rnd(k + 90) * 7 : 6 + rnd(k + 120) * 2);
    rock.rotation.set(rnd(k), rnd(k + 1), rnd(k + 2));
    g.add(rock);
  }

  // stars far behind everything
  const pos = [];
  for (let k = 0; k < 600; k += 1) pos.push(-75 + rnd(k) * 150, 6 + rnd(k + 700) * 42, -58 - rnd(k + 1400) * 12);
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.45, sizeAttenuation: true, fog: false })));

  // planets
  const planet = ball(e, 7, 0xe07a5f, -17, 15, -50, 1, 1, 1, 0.9);
  planet.castShadow = false;
  g.add(planet);
  const ring = e.mesh(new THREE.TorusGeometry(10.5, 0.55, 8, 48), e.mat(0xf2cc8f, 0.8), -17, 15, -50);
  ring.rotation.set(1.2, 0.2, 0);
  ring.scale.set(1, 1, 0.25);
  ring.castShadow = false;
  g.add(ring);
  const planet2 = ball(e, 3, 0x6ec6ff, 18, 11, -42, 1, 1, 1, 0.8);
  planet2.castShadow = false;
  g.add(planet2);
  const planet3 = ball(e, 1.6, 0xfff3a3, 4, 20, -55, 1, 1, 1, 0.5);
  planet3.castShadow = false;
  g.add(planet3);

  // rocket
  const rocket = new THREE.Group();
  rocket.position.set(12, 0, -13);
  rocket.add(tube(e, 0.9, 1.0, 5, 0xf5f5f5, 0, 2.7, 0, 20, 0.4));
  rocket.add(cone(e, 0.9, 1.8, 0xe5383b, 0, 6.1, 0, 20));
  [0, 1, 2].forEach((k) => {
    const fin = box(e, 0.2, 1.5, 1.1, 0xe5383b, Math.cos((k / 3) * Math.PI * 2) * 1.1, 0.9, Math.sin((k / 3) * Math.PI * 2) * 1.1);
    fin.rotation.y = -(k / 3) * Math.PI * 2;
    rocket.add(fin);
  });
  rocket.add(ball(e, 0.42, 0x6ec6ff, 0, 4.2, 0.85, 1, 1, 0.5, 0.2));
  g.add(rocket);

  // moon base dome
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.35, roughness: 0.1 }));
  dome.position.set(-12, 0, -15);
  g.add(dome);
  g.add(tube(e, 3.7, 3.7, 0.3, 0xdfe4f5, -12, 0.15, -15, 32));
  return g;
}

// ---------------------------------------------------------------- 3. Under the sea
const OCEAN_TYPES = [
  { id: "fish", color: 0xff8a3d, dark: 0xe06a1c, rx: 0.95, ry: 0.95, rz: 0.7 },
  { id: "crab", color: 0xf05545, dark: 0xc4301f, rx: 1.05, ry: 0.8, rz: 0.9 },
  { id: "jelly", color: 0xc58bff, dark: 0x9d5ee0, rx: 0.9, ry: 1.0, rz: 0.85 },
  { id: "starfish", color: 0xffd93d, dark: 0xe0a800, rx: 0.8, ry: 0.85, rz: 0.7 },
  { id: "octopus", color: 0xff7aa8, dark: 0xd9507f, rx: 0.85, ry: 1.0, rz: 0.82 },
];

function sceneryOcean(e) {
  const g = new THREE.Group();
  g.add(flat(e.mesh(new THREE.CircleGeometry(45, 48), e.mat(0xf0dca0, 1))));
  g.add(flat(e.mesh(new THREE.PlaneGeometry(40, 4.2), e.mat(0xf9ecc6, 1), 0, 0.01, 2.3)));

  // seaweed
  for (let k = 0; k < 16; k += 1) {
    const x = -22 + k * 2.9 + rnd(k) * 1.5;
    const z = -7 - rnd(k + 40) * 9;
    [0, 1, 2].forEach((j) => {
      const h = 2 + rnd(k * 3 + j) * 3;
      const blade = tube(e, 0.05, 0.14, h, j === 1 ? 0x2fbf71 : 0x1f9e6a, x + (j - 1) * 0.3, h / 2, z + j * 0.15, 8, 0.8);
      blade.rotation.z = (rnd(k + j * 11) - 0.5) * 0.4;
      g.add(blade);
    });
  }

  // coral
  [[-13, -9], [-4, -12], [6, -10], [15, -9], [-18, -6], [20, -13]].forEach(([x, z], k) => {
    const colors = [0xff6b9d, 0xff9f4a, 0xc77dff];
    const color = colors[k % 3];
    g.add(tube(e, 0.45, 0.6, 1, color, x, 0.5, z, 10));
    for (let j = 0; j < 5; j += 1) {
      const a = (j / 5) * Math.PI * 2;
      const branch = tube(e, 0.14, 0.2, 1.8 + rnd(k * 5 + j) * 1.2, color, x + Math.cos(a) * 0.45, 1.6, z + Math.sin(a) * 0.45, 8);
      branch.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
      g.add(branch);
      g.add(ball(e, 0.2, color, x + Math.cos(a) * 0.95, 2.6 + rnd(k + j) * 0.8, z + Math.sin(a) * 0.95));
    }
  });

  // rocks
  for (let k = 0; k < 9; k += 1) {
    const rock = e.mesh(new THREE.DodecahedronGeometry(0.4 + rnd(k + 5) * 0.8), e.mat(0x8aa0a8, 0.9), -20 + k * 5 + rnd(k) * 2, 0.35, k % 2 ? -14 : 6.5);
    rock.rotation.set(rnd(k), rnd(k + 1), 0);
    g.add(rock);
  }

  // bubbles
  for (let k = 0; k < 46; k += 1) {
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.1 + rnd(k) * 0.3, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe8faff, transparent: true, opacity: 0.45, roughness: 0.1 }));
    bubble.position.set(-24 + rnd(k + 20) * 48, 1 + rnd(k + 50) * 12, -3 - rnd(k + 80) * 24);
    g.add(bubble);
  }

  // treasure chest
  const chest = new THREE.Group();
  chest.position.set(10, 0, -8.5);
  chest.add(box(e, 2, 0.9, 1.2, 0x8a5a2b, 0, 0.45, 0));
  const lid = e.mesh(new THREE.CylinderGeometry(0.6, 0.6, 2, 16, 1, false, 0, Math.PI), e.mat(0x9a6a3a, 0.7), 0, 0.9, 0);
  lid.rotation.z = Math.PI / 2;
  lid.rotation.y = Math.PI / 2;
  chest.add(lid);
  chest.add(box(e, 2.05, 0.15, 1.25, 0xffc938, 0, 0.55, 0, 0.3));
  chest.add(ball(e, 0.16, 0xffc938, 0, 0.75, 0.62, 1, 1, 0.6, 0.3));
  g.add(chest);
  return g;
}

// ---------------------------------------------------------------- 4. Jungle friends
const JUNGLE_TYPES = [
  { id: "lion", color: 0xf2b45a, dark: 0xd2923a, rx: 0.9, ry: 0.95, rz: 0.85 },
  { id: "monkey", color: 0x9c6b3f, dark: 0x7a4f2b, rx: 0.85, ry: 1.0, rz: 0.8 },
  { id: "elephant", color: 0x9aa7b8, dark: 0x7b8798, rx: 1.0, ry: 1.0, rz: 0.9 },
  { id: "panda", color: 0xf5f5f5, dark: 0x2a2a2a, rx: 0.95, ry: 0.95, rz: 0.88 },
  { id: "frog", color: 0x69c24f, dark: 0x4a9a38, rx: 1.0, ry: 0.8, rz: 0.9 },
];

function sceneryJungle(e) {
  const g = new THREE.Group();
  g.add(flat(e.mesh(new THREE.CircleGeometry(45, 48), e.mat(0x3f8f3a, 1))));
  g.add(flat(e.mesh(new THREE.PlaneGeometry(40, 4.2), e.mat(0xb98b52, 1), 0, 0.01, 2.3)));

  // tall trees with a thick top and hanging vines
  [[-14, -9], [-8, -14], [-2, -11], [6, -15], [11, -9], [17, -13], [-19, -14], [22, -8]].forEach(([x, z], k) => {
    const h = 7 + rnd(k) * 3;
    g.add(tube(e, 0.55, 0.9, h, 0x6b4a2b, x, h / 2, z, 12, 0.9));
    [[0, h, 0, 3.0], [-1.8, h - 0.6, 0.4, 2.2], [1.9, h - 0.8, -0.3, 2.3], [0.2, h + 1.3, 0.2, 2]].forEach(([bx, by, bz, r], j) => {
      g.add(ball(e, r, j % 2 ? 0x2e9b4a : 0x1f7a3a, x + bx, by, z + bz, 1, 0.8, 1, 0.9));
    });
    [-1, 0, 1].forEach((v) => {
      const len = 3 + rnd(k * 4 + v) * 3;
      g.add(tube(e, 0.05, 0.05, len, 0x2f7d3a, x + v * 1.4, h - len / 2 - 0.3, z + 2.3, 6, 0.9));
    });
  });

  // big leaves and bushes near the front and sides
  for (let k = 0; k < 22; k += 1) {
    const leaf = ball(e, 0.9 + rnd(k) * 0.9, k % 2 ? 0x4cb050 : 0x2e8b3e, -22 + k * 2, 0.35, rnd(k + 50) > 0.45 ? -6 - rnd(k + 90) * 4 : 6 + rnd(k + 70) * 2.5, 1, 0.45, 0.7, 0.9);
    leaf.rotation.y = rnd(k + 9) * 3;
    g.add(leaf);
  }

  // flowers
  for (let k = 0; k < 26; k += 1) {
    const x = -20 + rnd(k + 10) * 40;
    const z = rnd(k + 30) > 0.5 ? -4 - rnd(k + 60) * 5 : 6 + rnd(k + 80) * 2;
    g.add(tube(e, 0.03, 0.03, 0.7, 0x2e8b3e, x, 0.35, z, 5));
    g.add(ball(e, 0.17, [0xff5d73, 0xffd93d, 0xff9ff3, 0xffffff][k % 4], x, 0.78, z));
  }

  // rocks
  [[-10, -6], [8, -6.5], [18, -4]].forEach(([x, z], k) => {
    const rock = e.mesh(new THREE.DodecahedronGeometry(0.8 + k * 0.2), e.mat(0x8a8f86, 0.95), x, 0.5, z);
    rock.rotation.set(k, k * 2, 0);
    g.add(rock);
  });
  return g;
}

// ---------------------------------------------------------------- 5. Candy land
const CANDY_TYPES = [
  { id: "cupcake", color: 0xff9ec7, dark: 0xe27aa8, rx: 0.95, ry: 0.95, rz: 0.88 },
  { id: "donut", color: 0xe8b27c, dark: 0xc78d55, rx: 1.0, ry: 0.85, rz: 0.92 },
  { id: "icecream", color: 0xfff2cc, dark: 0xf0d58a, rx: 0.85, ry: 1.05, rz: 0.82 },
  { id: "cookie", color: 0xd9a066, dark: 0xb07a3d, rx: 1.0, ry: 0.88, rz: 0.8 },
  { id: "gummy", color: 0x7bd96b, dark: 0x4fb546, rx: 0.88, ry: 1.0, rz: 0.82 },
];

function sceneryCandy(e) {
  const g = new THREE.Group();
  g.add(flat(e.mesh(new THREE.CircleGeometry(45, 48), e.mat(0xffeaf4, 1))));
  g.add(flat(e.mesh(new THREE.PlaneGeometry(40, 4.2), e.mat(0xff9ec7, 1), 0, 0.01, 2.3)));

  const swirl = [0xff5d73, 0xffffff];

  // candy canes
  [[-13, -9], [-7, -13], [4, -12], [12, -10], [18, -7], [-18, -6]].forEach(([x, z]) => {
    for (let j = 0; j < 8; j += 1) g.add(tube(e, 0.28, 0.28, 0.6, swirl[j % 2], x, 0.3 + j * 0.6, z, 12, 0.4));
    const hook = e.mesh(new THREE.TorusGeometry(0.7, 0.28, 8, 16, Math.PI), e.mat(0xff5d73, 0.4), x + 0.7, 5.1, z);
    g.add(hook);
  });

  // lollipop trees
  [[-10, -8], [0, -10], [9, -13], [16, -12], [-4, -16]].forEach(([x, z], k) => {
    g.add(tube(e, 0.14, 0.14, 4.2 + k * 0.4, 0xffffff, x, (4.2 + k * 0.4) / 2, z, 8, 0.5));
    const top = 4.2 + k * 0.4;
    g.add(ball(e, 1.5, [0xb388ff, 0x4dd0e1, 0xffb74d, 0xf06292, 0x81c784][k], x, top + 1, z, 1, 1, 0.45, 0.4));
    g.add(e.mesh(new THREE.TorusGeometry(1.0, 0.1, 8, 24), e.mat(0xffffff, 0.4), x, top + 1, z + 0.62));
  });

  // gumdrops
  for (let k = 0; k < 24; k += 1) {
    const drop = e.mesh(new THREE.SphereGeometry(0.4 + rnd(k) * 0.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), e.mat([0xff5d73, 0xffd93d, 0x6ee7b7, 0xa78bfa, 0xff9ff3][k % 5], 0.4), -22 + k * 1.9, 0, rnd(k + 40) > 0.45 ? -5 - rnd(k + 70) * 3 : 6.3 + rnd(k + 90) * 2);
    g.add(drop);
  }

  // cupcake houses
  [[-1, -19], [-16, -17], [14, -18]].forEach(([x, z]) => {
    g.add(tube(e, 2.3, 1.7, 3, 0xe2a86b, x, 1.5, z, 20, 0.8));
    g.add(ball(e, 2.5, 0xfff0f6, x, 3.6, z, 1, 0.8, 1, 0.5));
    g.add(ball(e, 1.7, 0xff9ec7, x, 4.8, z, 1, 0.7, 1, 0.5));
    g.add(ball(e, 0.45, 0xe5383b, x, 5.8, z, 1, 1, 1, 0.3));
    g.add(box(e, 0.8, 1.3, 0.2, 0x8a5a2b, x, 0.65, z + 2.1));
  });

  // cotton candy clouds
  for (let k = 0; k < 9; k += 1) {
    const cx = -34 + k * 8.5;
    const cy = 13 + rnd(k) * 6;
    const cz = -42 - rnd(k + 5) * 8;
    [-1.5, 0, 1.6].forEach((o, j) => {
      const puff = ball(e, 2.3 - Math.abs(o) * 0.35, k % 2 ? 0xffd1ec : 0xd9ecff, cx + o * 1.5, cy + (j === 1 ? 0.8 : 0), cz, 1, 0.8, 1, 1);
      puff.castShadow = false;
      g.add(puff);
    });
  }
  return g;
}

// ---------------------------------------------------------------- characters (what is added to the round body)
const DECOR = {
  // ---- space
  alien_green(e, b, rx, ry) {
    [-1, 1].forEach((s) => {
      const stem = tube(e, 0.04, 0.04, 0.6, 0x4fb35a, s * 0.3, ry + 0.25, 0, 6);
      stem.rotation.z = -s * 0.35;
      b.add(stem);
      b.add(ball(e, 0.12, 0xfff176, s * 0.42, ry + 0.55, 0));
    });
  },
  alien_purple(e, b, rx, ry) {
    [-1, 1].forEach((s) => {
      const horn = cone(e, 0.13, 0.5, 0xffe08a, s * 0.38, ry * 0.95, 0);
      horn.rotation.z = -s * 0.5;
      b.add(horn);
    });
    [-0.18, 0, 0.18].forEach((x) => b.add(cone(e, 0.06, 0.22, 0x8456d6, x, ry * 0.98, -0.1, 6)));
  },
  alien_blue(e, b, rx, ry, rz) {
    const y = ry * 0.6;
    const z = front(rx, ry, rz, 0, y);
    b.add(ball(e, 0.15, 0xffffff, 0, y, z - 0.02, 1, 1, 0.6, 0.3));
    b.add(ball(e, 0.07, 0x111111, 0, y, z + 0.05, 1, 1, 0.6, 0.2));
    const stem = tube(e, 0.04, 0.04, 0.55, 0x2f9bd6, 0, ry + 0.2, 0, 6);
    b.add(stem);
    b.add(ball(e, 0.13, 0xff6b9d, 0, ry + 0.5, 0));
  },
  alien_pink(e, b, rx, ry) {
    [-1, 1].forEach((s) => b.add(ball(e, 0.4, 0xd95f9c, s * (rx + 0.1), ry * 0.25, -0.05, 0.3, 1, 0.8)));
    [-0.3, 0, 0.3].forEach((x, j) => b.add(ball(e, 0.17 - Math.abs(x) * 0.15, 0xffe066, x, ry + 0.05 + (j === 1 ? 0.12 : 0), 0.05)));
  },
  robot_orange(e, b, rx, ry, rz) {
    const ring = e.mesh(new THREE.TorusGeometry(rx * 0.97, 0.07, 8, 32), e.mat(0x6d7385, 0.3, 0.7), 0, -ry * 0.55, 0);
    ring.rotation.x = Math.PI / 2;
    b.add(ring);
    b.add(tube(e, 0.04, 0.04, 0.5, 0x6d7385, 0, ry + 0.2, 0, 6, 0.3));
    b.add(ball(e, 0.12, 0xe5383b, 0, ry + 0.5, 0, 1, 1, 1, 0.3));
    [-1, 1].forEach((s) => b.add(ball(e, 0.08, 0x6d7385, s * rx * 0.88, ry * 0.3, front(rx, ry, rz, s * rx * 0.88, ry * 0.3) - 0.04, 1, 1, 1, 0.3)));
  },
  teacher_astro(e, b, rx, ry) {
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.22, roughness: 0.05 }));
    helmet.scale.set(rx * 1.12, ry * 1.1, rx * 1.12);
    helmet.position.y = ry * 0.08;
    b.add(helmet);
    const stripe = e.mesh(new THREE.TorusGeometry(rx * 0.97, 0.1, 8, 32), e.mat(0xff9f1c, 0.5), 0, -ry * 0.58, 0);
    stripe.rotation.x = Math.PI / 2;
    b.add(stripe);
    b.add(box(e, 0.5, 0.3, 0.06, 0x3a86ff, -rx * 0.55, -ry * 0.75, front(rx, ry, 0.9, -rx * 0.55, -ry * 0.75) - 0.02));
  },

  // ---- ocean
  fish(e, b, rx, ry, rz) {
    const fin = cone(e, 0.45, 0.8, 0xe06a1c, 0, ry + 0.2, 0, 3);
    fin.scale.z = 0.25;
    b.add(fin);
    [-1, 1].forEach((s) => {
      const side = cone(e, 0.3, 0.6, 0xe06a1c, s * (rx + 0.2), -ry * 0.15, 0, 3);
      side.rotation.z = -s * 1.2;
      side.scale.z = 0.25;
      b.add(side);
    });
    const ring = e.mesh(new THREE.TorusGeometry(rx * 0.86, 0.07, 8, 32), e.mat(0xffffff, 0.6), 0, ry * 0.52, 0);
    ring.rotation.x = Math.PI / 2;
    b.add(ring);
    b.add(ball(e, 0.12, 0xff6b9d, 0, -ry * 0.3, front(rx, ry, rz, 0, -ry * 0.3) - 0.02, 1.6, 0.6, 0.7));
  },
  crab(e, b, rx, ry) {
    [-1, 1].forEach((s) => {
      b.add(tube(e, 0.04, 0.04, 0.45, 0xc4301f, s * rx * 0.35, ry + 0.2, 0.05, 6));
      b.add(ball(e, 0.15, 0xffffff, s * rx * 0.35, ry + 0.47, 0.05));
      b.add(ball(e, 0.07, 0x111111, s * rx * 0.35, ry + 0.48, 0.17));
      b.add(ball(e, 0.34, 0xf05545, s * (rx + 0.45), ry * 0.5, 0.25, 1.1, 0.85, 1));
      b.add(cone(e, 0.12, 0.3, 0xc4301f, s * (rx + 0.45), ry * 0.5 + 0.35, 0.25, 6));
    });
  },
  jelly(e, b, rx, ry, rz) {
    [-1.2, -0.6, 0, 0.6, 1.2].forEach((x, j) => {
      const t = tube(e, 0.05, 0.03, 0.7, 0xb06cf0, x * rx * 0.55, -ry * 0.95, 0.1 + (j % 2) * 0.12, 6);
      t.rotation.z = Math.sin(j) * 0.2;
      b.add(t);
    });
    [[-0.3, 0.7], [0.35, 0.78], [0, 0.55]].forEach(([x, y]) => b.add(ball(e, 0.09, 0xe9d4ff, x * rx, y * ry, front(rx, ry, rz, x * rx, y * ry) - 0.03)));
  },
  starfish(e, b, rx, ry) {
    for (let k = 0; k < 5; k += 1) {
      const a = Math.PI / 2 + (k / 5) * Math.PI * 2;
      const arm = cone(e, 0.3, 0.85, 0xffd93d, Math.cos(a) * (ry + 0.1), Math.sin(a) * (ry + 0.1), 0, 6);
      arm.rotation.z = a - Math.PI / 2;
      arm.scale.z = 0.8;
      b.add(arm);
    }
    [[-0.25, 0.65], [0.3, 0.55], [0, -0.55]].forEach(([x, y]) => b.add(ball(e, 0.07, 0xe0a800, x, y, front(rx, ry, 0.7, x, y) - 0.02)));
  },
  octopus(e, b, rx, ry) {
    b.add(ball(e, 0.7, 0xff7aa8, 0, ry * 0.85, -0.05, 0.9, 0.85, 0.85));
    [-1, 1].forEach((s) => {
      const t = tube(e, 0.08, 0.05, 0.8, 0xd9507f, s * rx * 0.45, -ry * 0.95, 0.2, 8);
      t.rotation.z = s * 0.5;
      b.add(t);
      b.add(ball(e, 0.09, 0xff7aa8, s * rx * 0.62, -ry * 1.18, 0.2));
    });
    [[-0.3, 0.95], [0.3, 1.0], [0, 1.15]].forEach(([x, y]) => b.add(ball(e, 0.07, 0xd9507f, x, y * ry, 0.4)));
  },
  teacher_turtle(e, b, rx, ry, rz) {
    const shell = e.mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), e.mat(0x9a6a3a, 0.7), 0, ry * 0.7, -0.05);
    shell.scale.set(rx * 0.85, ry * 0.5, rz * 0.8);
    b.add(shell);
    [[-0.3, 1.12], [0.3, 1.12], [0, 1.18]].forEach(([x, y]) => b.add(ball(e, 0.12, 0x6d4c2a, x * rx, y * ry, 0.1)));
    glasses(e, b, rx, ry, rz);
  },

  // ---- jungle
  lion(e, b, rx, ry, rz) {
    b.add(ball(e, 1, 0xb5651d, 0, ry * 0.08, -0.28, rx * 1.28, ry * 1.2, rz * 0.8, 0.9));
    [-1, 1].forEach((s) => b.add(ball(e, 0.2, 0xf2b45a, s * rx * 0.62, ry * 0.88, 0.05)));
    b.add(ball(e, 0.1, 0xe58aa0, 0, -ry * 0.05, front(rx, ry, rz, 0, -ry * 0.05) - 0.02, 1.2, 0.8, 0.7));
  },
  monkey(e, b, rx, ry, rz) {
    b.add(ball(e, 1, 0xf0cfa0, 0, -ry * 0.28, front(rx, ry, rz, 0, -ry * 0.28) - 0.1, rx * 0.5, ry * 0.36, 0.14, 0.7));
    [-1, 1].forEach((s) => {
      b.add(ball(e, 0.32, 0x9c6b3f, s * (rx * 0.95), ry * 0.45, -0.02));
      b.add(ball(e, 0.17, 0xf0cfa0, s * (rx * 0.95), ry * 0.45, 0.2, 1, 1, 0.5));
    });
  },
  elephant(e, b, rx, ry, rz) {
    [-1, 1].forEach((s) => {
      const ear = ball(e, 1, 0xb4c0d0, s * (rx + 0.28), ry * 0.2, 0.0, 0.14, 0.7, 0.62, 0.8);
      ear.rotation.y = s * 0.35;
      b.add(ear);
      const tusk = cone(e, 0.07, 0.38, 0xfff8e1, s * 0.3, -ry * 0.4, front(rx, ry, rz, s * 0.3, -ry * 0.4) + 0.05, 8, 0.4);
      tusk.rotation.set(2.6, 0, s * 0.3);
      b.add(tusk);
    });
    const trunk = tube(e, 0.2, 0.13, 0.95, 0x9aa7b8, 0, -ry * 0.5, front(rx, ry, rz, 0, -ry * 0.4) + 0.22, 14, 0.8);
    trunk.rotation.x = -0.35;
    b.add(trunk);
  },
  panda(e, b, rx, ry, rz) {
    [-1, 1].forEach((s) => {
      b.add(ball(e, 0.3, 0x2a2a2a, s * rx * 0.7, ry * 0.8, -0.02));
      const x = s * rx * 0.32;
      const y = ry * 0.22;
      b.add(ball(e, 1, 0x2a2a2a, x, y, front(rx, ry, rz, x, y) - 0.07, 0.3, 0.38, 0.12, 0.7));
    });
    b.add(ball(e, 0.09, 0x2a2a2a, 0, ry * 0.0, front(rx, ry, rz, 0, 0) - 0.01, 1.3, 0.9, 0.8));
  },
  frog(e, b, rx, ry, rz) {
    [-1, 1].forEach((s) => {
      b.add(ball(e, 0.3, 0x69c24f, s * rx * 0.48, ry * 0.92, 0.12));
      b.add(ball(e, 0.2, 0xffffff, s * rx * 0.48, ry * 1.0, 0.25, 1, 1, 0.7, 0.3));
      b.add(ball(e, 0.1, 0x111111, s * rx * 0.48, ry * 1.0, 0.38, 1, 1, 0.7, 0.2));
    });
    b.add(ball(e, 1, 0xd8f5b8, 0, -ry * 0.55, front(rx, ry, rz, 0, -ry * 0.55) - 0.1, rx * 0.5, ry * 0.3, 0.14));
  },
  teacher_owl(e, b, rx, ry, rz) {
    [-1, 1].forEach((s) => {
      const tuft = cone(e, 0.14, 0.5, 0x6d4c41, s * rx * 0.55, ry * 0.95, 0, 6);
      tuft.rotation.z = -s * 0.35;
      b.add(tuft);
    });
    b.add(ball(e, 1, 0xd7ccc8, 0, -ry * 0.45, front(rx, ry, rz, 0, -ry * 0.45) - 0.1, rx * 0.55, ry * 0.4, 0.14));
    const beak = cone(e, 0.1, 0.25, 0xffa000, 0, ry * 0.05, front(rx, ry, rz, 0, ry * 0.05) + 0.08, 8, 0.5);
    beak.rotation.x = Math.PI / 2;
    b.add(beak);
    glasses(e, b, rx, ry, rz, 0.3);
  },

  // ---- candy
  cupcake(e, b, rx, ry) {
    b.add(tube(e, rx * 0.86, rx * 0.6, ry * 0.55, 0xe2a86b, 0, -ry * 0.72, 0, 24, 0.8));
    b.add(ball(e, 0.55, 0xfff0f6, 0, ry * 0.88, 0, 1.1, 0.7, 1.1, 0.5));
    b.add(ball(e, 0.38, 0xfff0f6, 0, ry * 1.18, 0, 1, 0.8, 1, 0.5));
    b.add(ball(e, 0.15, 0xe5383b, 0, ry * 1.42, 0, 1, 1, 1, 0.3));
  },
  donut(e, b, rx, ry) {
    b.add(ball(e, 1, 0xff6fae, 0, ry * 0.58, 0, rx * 1.03, ry * 0.55, 0.93, 0.4));
    [[-0.5, 0.95], [0.3, 1.02], [0.6, 0.85], [-0.2, 1.1], [0.0, 0.8], [-0.7, 0.8]].forEach(([x, y], k) => {
      const s = cone(e, 0.04, 0.2, [0xffffff, 0xffd93d, 0x4dd0e1, 0x81c784][k % 4], x * rx, y * ry, 0.2 + (k % 2) * 0.1, 5);
      s.rotation.set(rnd(k) * 3, 0, rnd(k + 4) * 3);
      b.add(s);
    });
  },
  icecream(e, b, rx, ry) {
    b.add(ball(e, 1, 0xff9ec7, 0, ry * 0.7, 0, rx * 1.05, ry * 0.5, 0.93, 0.4));
    [[-0.6, 0.45], [-0.2, 0.4], [0.35, 0.42], [0.65, 0.5]].forEach(([x, y]) => b.add(ball(e, 0.13, 0xff9ec7, x * rx, y * ry, front(rx, ry, 0.82, x * rx, y * ry) * 0.7, 1, 1.4, 1, 0.4)));
    b.add(ball(e, 0.17, 0xe5383b, 0, ry * 1.2, 0, 1, 1, 1, 0.3));
  },
  cookie(e, b, rx, ry, rz) {
    [[-0.5, 0.65], [0.45, 0.6], [0, 0.82], [-0.85, -0.2], [0.85, -0.25], [-0.4, -0.7], [0.45, -0.68]].forEach(([x, y]) => {
      const px = x * rx;
      const py = y * ry;
      const z = front(rx, ry, rz, px, py);
      if (z > 0.2) b.add(ball(e, 0.12, 0x4a2c1a, px, py, z - 0.02, 1, 1, 0.6, 0.8));
    });
    b.add(ball(e, 0.14, 0x4a2c1a, 0.1, ry * 0.97, 0.05, 1, 0.6, 1, 0.8));
  },
  gummy(e, b, rx, ry, rz) {
    [-1, 1].forEach((s) => {
      b.add(ball(e, 0.3, 0x7bd96b, s * rx * 0.62, ry * 0.88, 0));
      b.add(ball(e, 0.15, 0xb6f2aa, s * rx * 0.62, ry * 0.88, 0.14, 1, 1, 0.5));
    });
    b.add(ball(e, 1, 0xb6f2aa, 0, -ry * 0.28, front(rx, ry, rz, 0, -ry * 0.28) - 0.1, rx * 0.4, ry * 0.28, 0.12));
  },
  teacher_ginger(e, b, rx, ry, rz) {
    const collar = e.mesh(new THREE.TorusGeometry(rx * 0.97, 0.12, 10, 32), e.mat(0xffffff, 0.5), 0, -0.05, 0);
    collar.rotation.x = Math.PI / 2;
    b.add(collar);
    [[-0.58, 0xe5383b], [-0.8, 0x2ecc71], [-1.0, 0xffd93d]].forEach(([y, color]) => {
      b.add(ball(e, 0.1, color, 0, y * ry * 0.85, front(rx, ry, rz, 0, y * ry * 0.85) - 0.02, 1, 1, 0.6, 0.3));
    });
    glasses(e, b, rx, ry, rz);
  },
};

// Adds the extra parts of a themed character. Returns false for ids it does not know.
export function decorateTheme(e, kind, b, rx, ry, rz) {
  const fn = DECOR[kind];
  if (!fn) return false;
  fn(e, b, rx, ry, rz);
  return true;
}

// ---------------------------------------------------------------- the list of themes
export const THEMES = {
  veggie: {
    id: "veggie",
    label: "Veggie Village",
    emoji: "🥕",
    sky: 0xbfe3ff,
    fog: [0xbfe3ff, 20, 52],
    hemi: [0xffffff, 0x7ccf6a, 2.6],
    sun: [0xfff0c8, 3.0],
    types: VEGGIE_TYPES,
    teacher: { id: "teacher", color: 0x86c96a, dark: 0x5fa24a, rx: 0.95, ry: 0.95, rz: 0.9 },
    scenery: sceneryVeggie,
  },
  space: {
    id: "space",
    label: "Space Aliens",
    emoji: "👽",
    sky: 0x0a0e2a,
    fog: [0x0a0e2a, 45, 140],
    hemi: [0xa9b8ff, 0x3a3f66, 2.2],
    sun: [0xdfe8ff, 2.8],
    types: SPACE_TYPES,
    teacher: { id: "teacher_astro", color: 0xf2f4f8, dark: 0xb9c0cf, rx: 0.95, ry: 0.95, rz: 0.9 },
    scenery: scenerySpace,
  },
  ocean: {
    id: "ocean",
    label: "Under the Sea",
    emoji: "🐠",
    sky: 0x3fb6e8,
    fog: [0x3fb6e8, 18, 48],
    hemi: [0xdff6ff, 0x2a8fb8, 2.5],
    sun: [0xffffff, 2.4],
    types: OCEAN_TYPES,
    teacher: { id: "teacher_turtle", color: 0x59c27a, dark: 0x3a9a5a, rx: 0.95, ry: 0.95, rz: 0.9 },
    scenery: sceneryOcean,
  },
  jungle: {
    id: "jungle",
    label: "Jungle Friends",
    emoji: "🦁",
    sky: 0x9fe0c0,
    fog: [0x9fe0c0, 22, 56],
    hemi: [0xfff8e0, 0x2f6f3a, 2.4],
    sun: [0xfff2c0, 3.0],
    types: JUNGLE_TYPES,
    teacher: { id: "teacher_owl", color: 0x8d6e63, dark: 0x6d4c41, rx: 0.95, ry: 0.95, rz: 0.9 },
    scenery: sceneryJungle,
  },
  candy: {
    id: "candy",
    label: "Candy Land",
    emoji: "🍭",
    sky: 0xffd9ef,
    fog: [0xffd9ef, 24, 62],
    hemi: [0xffffff, 0xffc2e0, 2.7],
    sun: [0xffeedd, 2.8],
    types: CANDY_TYPES,
    teacher: { id: "teacher_ginger", color: 0xc98b4e, dark: 0x9a6330, rx: 0.95, ry: 0.95, rz: 0.9 },
    scenery: sceneryCandy,
  },
};

export const THEME_LIST = Object.values(THEMES).map(({ id, label, emoji }) => ({ id, label, emoji }));
export const THEME_IDS = THEME_LIST.map((t) => t.id);

export function getTheme(id) {
  return THEMES[id] || THEMES.veggie;
}
