// The 3D movie engine (three.js). It has no React and no voice, so it can be tested in Node.
//
//   const engine = new MovieEngine({ renderer });      // renderer: THREE.WebGLRenderer (or null in tests)
//   engine.load(script, themeId);                      // script from moviePlan.js; themeId from movieThemes.js (default "veggie")
//   await engine.go(sceneIndex);                       // plays one scene (earlier scenes are applied instantly)
//   engine.setTalker("teacher" | variableName | null); // whose mouth moves
//   engine.tick(dtSeconds); engine.render();           // call every animation frame
//
// Acts (from moviePlan.js): wave, give, print, decide, round, fast, cheer

import * as THREE from "three";
import { getTheme, decorateTheme } from "./movieThemes.js";

export const MAX_VARIABLES = 8;

const LANE_Z = 2.8; // the teacher walks along the front
const PED_Z = 1.7; // pedestals with jars stand in front of the characters
const TV_Z = -4.4;

const clipText = (t, n) => (String(t).length > n ? `${String(t).slice(0, n - 1)}…` : String(t));

export class MovieEngine {
  constructor({ renderer = null, createCanvas } = {}) {
    this.renderer = renderer;
    this.createCanvas = createCanvas || (() => document.createElement("canvas"));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    this.time = 0;
    this.run = 0;
    this.tweens = [];
    this.talker = null;
    this.chars = new Map();
    this.script = null;
    this.model = { jars: new Map(), screen: [], open: false };
    this.layout = { cx: 0, halfSpan: 6, teacherX: -5, tvX: 0 };
    this.cards = [];
    this.aspect = 16 / 9;
    this.camX = 0;
    this.theme = null;
    this.sceneryGroup = null;
    this.teacher = null;

    this.buildWorld();
  }

  // ------------------------------------------------------------------ helpers
  mat(color, rough = 0.6, metal = 0) {
    return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  }

  mesh(geo, material, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  canvasTex(w, h) {
    const canvas = this.createCanvas();
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas, ctx, tex, w, h };
  }

  static roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  static fitText(ctx, text, maxW, size, weight = "bold", family = "sans-serif") {
    let s = size;
    ctx.font = `${weight} ${s}px ${family}`;
    while (s > 12 && ctx.measureText(text).width > maxW) {
      s -= 2;
      ctx.font = `${weight} ${s}px ${family}`;
    }
  }

  // ------------------------------------------------------------------ world
  buildWorld() {
    const { scene } = this;
    scene.background = new THREE.Color(0xbfe3ff);
    scene.fog = new THREE.Fog(0xbfe3ff, 20, 52);

    // lights (intensities for three's physical light units)
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x7ccf6a, 2.6);
    scene.add(this.hemi);
    const sun = new THREE.DirectionalLight(0xfff0c8, 3.0);
    this.sun = sun;
    sun.position.set(6, 10, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 12, bottom: -12 });
    scene.add(sun);

    // TV
    this.tvTex = this.canvasTex(640, 320);
    this.tv = new THREE.Group();
    this.tv.add(this.mesh(new THREE.BoxGeometry(5.2, 3.0, 0.3), this.mat(0x2b2f3a, 0.4, 0.3), 0, 2.9, 0));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 2.5), new THREE.MeshBasicMaterial({ map: this.tvTex.tex }));
    screen.position.set(0, 2.9, 0.16);
    this.tv.add(screen);
    [-1.7, 1.7].forEach((x) => this.tv.add(this.mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.5, 10), this.mat(0x2b2f3a), x, 0.75, 0)));
    scene.add(this.tv);

    // decision / loop board
    this.bannerTex = this.canvasTex(768, 256);
    this.banner = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.13), new THREE.MeshBasicMaterial({ map: this.bannerTex.tex, transparent: true }));
    this.banner.visible = false;
    scene.add(this.banner);

    // the jar the teacher carries
    this.carryJar = this.makeJar();
    this.carryJar.group.visible = false;
    scene.add(this.carryJar.group);

    this.setTheme("veggie");
  }

  // Changes the world, the light and the teacher. (The 5 characters are made again in load().)
  setTheme(id) {
    const theme = getTheme(id);
    if (this.theme && this.theme.id === theme.id && this.teacher) return;

    // the jar the teacher carries must survive the old teacher
    if (this.carryJar) {
      this.scene.add(this.carryJar.group);
      this.carryJar.group.visible = false;
    }

    if (this.sceneryGroup) {
      this.scene.remove(this.sceneryGroup);
      MovieEngine.disposeTree(this.sceneryGroup);
    }
    if (this.teacher) {
      this.scene.remove(this.teacher.g);
      this.scene.remove(this.teacher.tag);
      MovieEngine.disposeTree(this.teacher.g);
      MovieEngine.disposeTree(this.teacher.tag);
    }

    this.theme = theme;
    this.scene.background = new THREE.Color(theme.sky);
    this.scene.fog = new THREE.Fog(theme.fog[0], theme.fog[1], theme.fog[2]);
    this.hemi.color.set(theme.hemi[0]);
    this.hemi.groundColor.set(theme.hemi[1]);
    this.hemi.intensity = theme.hemi[2];
    this.sun.color.set(theme.sun[0]);
    this.sun.intensity = theme.sun[1];

    this.sceneryGroup = theme.scenery(this);
    this.scene.add(this.sceneryGroup);

    this.teacher = this.makeChar("teacher", { ...theme.teacher });
    this.teacher.tag = this.makeTag("Teacher", "#ffffff");
  }

  static disposeTree(root) {
    root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      mats.forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    });
  }

  makeChar(id, o) {
    const c = { id, g: new THREE.Group(), hopT: 0, shakeT: 0, carrying: false, wave: false, ph: 0, goal: null, ty: 0, home: { x: 0, z: 0 } };
    const { rx, ry, rz } = o;
    const legH = 0.55;
    const by = legH + ry * 0.88;
    const b = new THREE.Group();
    b.position.y = by;
    c.g.add(b);
    c.b = b;
    c.by = by;
    c.top = by + ry;

    const body = this.mesh(new THREE.SphereGeometry(1, 40, 28), this.mat(o.color, 0.55));
    body.scale.set(rx, ry, rz);
    b.add(body);

    const sf = (x, y) => rz * Math.sqrt(Math.max(0.06, 1 - (x * x) / (rx * rx) - (y * y) / (ry * ry)));
    const ey = ry * 0.22;
    const ex = rx * 0.32;

    [-1, 1].forEach((s) => {
      const eye = this.mesh(new THREE.SphereGeometry(0.2, 20, 16), this.mat(0xffffff, 0.3), s * ex, ey, sf(s * ex, ey) - 0.02);
      eye.scale.z = 0.6;
      b.add(eye);
      b.add(this.mesh(new THREE.SphereGeometry(0.095, 16, 12), this.mat(0x111111, 0.2), s * ex, ey, sf(s * ex, ey) + 0.07));
      b.add(this.mesh(new THREE.SphereGeometry(0.11, 12, 10), this.mat(0xff9aa8, 0.8), s * rx * 0.62, -ry * 0.12, sf(s * rx * 0.62, -ry * 0.12) - 0.05));
    });

    const my = -ry * 0.3;
    c.mouth = this.mesh(new THREE.SphereGeometry(0.17, 16, 12), this.mat(0x5a1020, 0.5), 0, my, sf(0, my) - 0.02);
    c.mouth.scale.set(1, 0.3, 0.5);
    b.add(c.mouth);

    c.arms = [-1, 1].map((s) => {
      const p = new THREE.Group();
      p.position.set(s * rx * 0.97, ry * 0.05, 0);
      p.add(this.mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 12), this.mat(o.dark, 0.6), 0, -0.3, 0));
      p.add(this.mesh(new THREE.SphereGeometry(0.13, 14, 10), this.mat(o.dark, 0.6), 0, -0.62, 0));
      b.add(p);
      return p;
    });

    c.legs = [-1, 1].map((s) => {
      const p = new THREE.Group();
      p.position.set(s * rx * 0.4, legH, 0);
      p.add(this.mesh(new THREE.CylinderGeometry(0.1, 0.1, legH, 12), this.mat(o.dark, 0.6), 0, -legH / 2, 0));
      const shoe = this.mesh(new THREE.SphereGeometry(0.17, 14, 10), this.mat(0x5a3a1e, 0.7), 0, -legH + 0.05, 0.07);
      shoe.scale.set(1, 0.55, 1.5);
      p.add(shoe);
      c.g.add(p);
      return p;
    });

    c.carry = new THREE.Group();
    c.carry.position.set(0, by - 0.1, rz + 0.55);
    c.g.add(c.carry);

    this.decorate(o.id, b, rx, ry, rz);
    this.scene.add(c.g);
    return c;
  }

  decorate(kind, b, rx, ry, rz) {
    if (decorateTheme(this, kind, b, rx, ry, rz)) return;
    const g = (c, r = 0.6) => this.mat(c, r);

    if (kind === "potato") {
      for (let k = 0; k < 9; k += 1) {
        const a = k * 2.4;
        const spot = this.mesh(new THREE.SphereGeometry(0.05, 8, 6), g(0x8a6a3a), Math.sin(a) * rx * 0.8, ((k % 4) - 1.5) * ry * 0.35, Math.cos(a) * 0.7);
        spot.visible = Math.cos(a) > 0;
        b.add(spot);
      }
      const crown = new THREE.Group();
      crown.position.y = ry * 0.92;
      const gold = this.mat(0xffc938, 0.3, 0.8);
      crown.add(this.mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.22, 20, 1, true), gold));
      for (let j = 0; j < 6; j += 1) {
        const an = (j / 6) * Math.PI * 2;
        crown.add(this.mesh(new THREE.ConeGeometry(0.1, 0.3, 8), gold, Math.cos(an) * 0.4, 0.24, Math.sin(an) * 0.4));
      }
      b.add(crown);
    } else if (kind === "carrot") {
      for (let j = 0; j < 3; j += 1) {
        const leaf = this.mesh(new THREE.ConeGeometry(0.14, 0.7, 8), g(0x3aa845), (j - 1) * 0.22, ry + 0.25, 0);
        leaf.rotation.z = (1 - j) * 0.45;
        b.add(leaf);
      }
    } else if (kind === "tomato") {
      for (let j = 0; j < 5; j += 1) {
        const an = (j / 5) * Math.PI * 2;
        const leaf = this.mesh(new THREE.ConeGeometry(0.14, 0.45, 6), g(0x2e9e3f), Math.cos(an) * 0.2, ry * 0.95, Math.sin(an) * 0.2);
        leaf.rotation.set(Math.sin(an) * 1.2, 0, -Math.cos(an) * 1.2);
        b.add(leaf);
      }
    } else if (kind === "onion") {
      b.add(this.mesh(new THREE.ConeGeometry(0.16, 0.6, 8), g(0xb6d97a), 0, ry + 0.2, 0));
    } else if (kind === "pumpkin") {
      b.add(this.mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.35, 8), g(0x5a7a2a), 0, ry + 0.1, 0));
    } else if (kind === "teacher") {
      const collar = this.mesh(new THREE.TorusGeometry(0.92, 0.16, 10, 32), g(0x5aa84a, 0.8), 0, -0.05, 0);
      collar.rotation.x = Math.PI / 2;
      b.add(collar);
      [-1, 1].forEach((s) => b.add(this.mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 24), this.mat(0x222222, 0.3, 0.5), s * 0.3, ry * 0.22, rz * 0.93)));
      b.add(this.mesh(new THREE.BoxGeometry(0.18, 0.03, 0.03), g(0x222222), 0, ry * 0.22, rz * 0.93));
    }
  }

  makeTag(text, color) {
    const T = this.canvasTex(256, 90);
    const { ctx, w, h } = T;
    ctx.fillStyle = color;
    MovieEngine.roundRect(ctx, 4, 4, w - 8, h - 8, 24);
    ctx.fill();
    ctx.fillStyle = "#2d2a3e";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    MovieEngine.fitText(ctx, text, w - 30, 46);
    ctx.fillText(text, w / 2, h / 2 + 2);
    T.tex.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.46), new THREE.MeshBasicMaterial({ map: T.tex, transparent: true }));
    this.scene.add(m);
    return m;
  }

  makeJar() {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.7, 24), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.4, roughness: 0.1 })));
    group.add(this.mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 24), this.mat(0x8a5a2b, 0.7), 0, 0.4, 0));
    const T = this.canvasTex(256, 190);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshBasicMaterial({ map: T.tex }));
    label.position.z = 0.331;
    group.add(label);
    return { group, T };
  }

  drawJar(jar, name, value) {
    const { ctx, w, h, tex } = jar.T;
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2d2a3e";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    MovieEngine.fitText(ctx, name, w - 20, 54);
    ctx.fillText(name, w / 2, 50);
    ctx.fillStyle = "#b3361f";
    MovieEngine.fitText(ctx, String(value), w - 16, 46);
    ctx.fillText(String(value), w / 2, 128);
    tex.needsUpdate = true;
  }

  drawTV() {
    const { ctx, w, h, tex } = this.tvTex;
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#6b7a99";
    ctx.font = "bold 22px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("SCREEN", 18, 34);
    ctx.fillStyle = "#7CFFB2";
    const lines = this.model.screen.slice(-5);
    lines.forEach((line, k) => {
      MovieEngine.fitText(ctx, line || " ", w - 40, 38, "bold", "monospace");
      ctx.fillText(line, 20, 90 + k * 50);
    });
    tex.needsUpdate = true;
  }

  drawBanner({ title, text, result }) {
    const { ctx, w, h, tex } = this.bannerTex;
    ctx.clearRect(0, 0, w, h);
    const color = result === true ? "#1f9d55" : result === false ? "#c0392b" : "#6c5ce7";
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    MovieEngine.roundRect(ctx, 6, 6, w - 12, h - 12, 34);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    MovieEngine.fitText(ctx, title, 480, 44);
    ctx.fillText(title, 40, 66);
    ctx.fillStyle = "#2d2a3e";
    MovieEngine.fitText(ctx, text, 540, 60, "bold", "monospace");
    ctx.fillText(text, 40, 160);

    if (result !== null && result !== undefined) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(w - 100, h / 2, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 16;
      ctx.lineCap = "round";
      ctx.beginPath();
      if (result) { ctx.moveTo(w - 130, h / 2 + 2); ctx.lineTo(w - 106, h / 2 + 28); ctx.lineTo(w - 68, h / 2 - 22); }
      else { ctx.moveTo(w - 128, h / 2 - 26); ctx.lineTo(w - 72, h / 2 + 26); ctx.moveTo(w - 72, h / 2 - 26); ctx.lineTo(w - 128, h / 2 + 26); }
      ctx.stroke();
    }
    tex.needsUpdate = true;
  }

  // ------------------------------------------------------------------ loading
  load(script, themeId) {
    this.run += 1;
    this.tweens = [];
    this.setTheme(themeId || (this.theme && this.theme.id) || "veggie");

    for (const c of this.chars.values()) {
      this.scene.remove(c.g);
      this.scene.remove(c.tag);
      this.scene.remove(c.ped);
    }
    this.chars.clear();

    const vars = script.vars.slice(0, MAX_VARIABLES);
    const n = Math.max(1, vars.length);
    const spacing = n <= 3 ? 3.4 : n <= 5 ? 2.7 : 2.3;
    const xs = vars.map((_, k) => (k - (n - 1) / 2) * spacing);
    const teacherX = xs[0] - 3.2;
    const lastX = xs[xs.length - 1] ?? 0;

    vars.forEach((name, k) => {
      const types = this.theme.types;
      const type = types[k % types.length];
      const c = this.makeChar(name, { ...type, id: type.id });
      c.id = name;
      c.home = { x: xs[k], z: 0 };
      c.tag = this.makeTag(name, "#ffd166");

      const ped = new THREE.Group();
      ped.add(this.mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.5, 20), this.mat(0x9a6a3a, 0.8), 0, 0.25, 0));
      c.jar = this.makeJar();
      c.jar.group.position.set(0, 0.85, 0);
      ped.add(c.jar.group);
      ped.position.set(xs[k], 0, PED_Z);
      ped.visible = false;
      this.scene.add(ped);
      c.ped = ped;

      c.g.visible = false;
      c.g.position.set(xs[k], 0, 0);
      this.chars.set(name, c);
    });

    this.teacher.home = { x: teacherX, z: LANE_Z };
    this.layout = { cx: (teacherX + lastX) / 2, halfSpan: Math.max(Math.abs(teacherX - (teacherX + lastX) / 2), Math.abs(lastX - (teacherX + lastX) / 2)) + 2.2, teacherX, tvX: (xs[0] + lastX) / 2 };
    this.tv.position.set(this.layout.tvX, 0, TV_Z);
    this.camX = this.layout.cx;
    this.script = { ...script, vars };
    this.resize(null, null);
    this.reset(0);
  }

  resize(width, height) {
    if (width && height) {
      this.aspect = width / height;
      if (this.renderer) {
        if (this.renderer.setPixelRatio) this.renderer.setPixelRatio(Math.min(typeof devicePixelRatio === "number" ? devicePixelRatio : 1, 2));
        this.renderer.setSize(width, height, false);
      }
    }
    const fov = (this.camera.fov * Math.PI) / 180;
    const dist = Math.min(34, Math.max(11, this.layout.halfSpan / (Math.tan(fov / 2) * this.aspect) + 3));
    this.camera.aspect = this.aspect;
    this.camera.position.set(this.camX, 3.8, dist);
    this.camera.lookAt(this.camX, 1.4, 0);
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------------ state
  allChars() { return [this.teacher, ...this.chars.values()]; }

  reset(upTo) {
    this.run += 1;
    this.tweens = [];
    this.talker = null;

    this.allChars().forEach((c) => {
      c.goal = null; c.carrying = false; c.wave = false; c.hopT = 0; c.shakeT = 0; c.ty = 0; c.ph = 0;
      c.g.rotation.set(0, 0, 0);
      c.g.scale.setScalar(1);
      c.g.position.set(c.home.x, 0, c.home.z);
    });
    this.teacher.g.visible = true;
    this.carryJar.group.visible = false;
    this.cards.forEach((card) => this.scene.remove(card));
    this.cards = [];
    this.banner.visible = false;

    this.model = { jars: new Map(), screen: [], open: false };
    const scenes = this.script ? this.script.scenes : [];
    for (let s = 0; s < upTo && s < scenes.length; s += 1) scenes[s].acts.forEach((act) => this.applyInstant(act));
    this.syncVisuals();
  }

  pushScreen(text, nl) {
    const m = this.model;
    if (m.open && m.screen.length) m.screen[m.screen.length - 1] += text;
    else m.screen.push(text);
    m.open = nl === false;
  }

  applyInstant(act) {
    if (act.t === "give") this.model.jars.set(act.name, { value: act.value, vtype: act.vtype });
    else if (act.t === "print") this.pushScreen(act.text, act.nl);
    else if (act.t === "fast") act.acts.forEach((a) => this.applyInstant(a));
  }

  syncVisuals() {
    for (const [name, c] of this.chars) {
      const jar = this.model.jars.get(name);
      c.g.visible = Boolean(jar);
      c.ped.visible = Boolean(jar);
      c.jar.group.visible = Boolean(jar);
      c.jar.group.scale.setScalar(1);
      if (jar) this.drawJar(c.jar, name, jar.value);
    }
    this.drawTV();
  }

  setTalker(id) { this.talker = id; }

  // ------------------------------------------------------------------ tween helpers
  tween(ms, fn) {
    const run = this.run;
    return new Promise((resolve) => { this.tweens.push({ run, t: 0, ms, fn, resolve }); });
  }

  wait(ms) { return this.tween(ms, () => {}); }

  moveTo(c, x, z) {
    const run = this.run;
    return new Promise((resolve) => { c.goal = { x, z, run, resolve }; });
  }

  appear(c) {
    c.g.visible = true;
    if (c.ped) c.ped.visible = true;
    return this.tween(650, (k) => c.g.scale.setScalar(Math.max(0.01, 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2)));
  }

  worldPos(o) { const v = new THREE.Vector3(); o.getWorldPosition(v); return v; }

  // ------------------------------------------------------------------ playing
  async go(index) {
    this.reset(index);
    const scene = this.script && this.script.scenes[index];
    if (!scene) return;
    const run = this.run;

    for (const act of scene.acts) {
      if (run !== this.run) return;
      await this.perform(act);
    }
  }

  async perform(act) {
    switch (act.t) {
      case "wave": this.teacher.wave = true; await this.wait(2400); this.teacher.wave = false; break;
      case "give": await this.actGive(act); break;
      case "print": await this.actPrint(act); break;
      case "decide": await this.actDecide(act); break;
      case "round": await this.actRound(act); break;
      case "fast": await this.actFast(act); break;
      case "cheer": this.allChars().forEach((c) => { if (c.g.visible) c.hopT = 2.4; }); await this.wait(2600); break;
      default: break;
    }
  }

  async actGive(act) {
    const c = this.chars.get(act.name);
    if (!c) return;
    const T = this.teacher;
    const replacing = this.model.jars.has(act.name);

    if (!c.g.visible) { c.ped.visible = false; await this.appear(c); }

    this.drawJar(this.carryJar, act.name, act.value);
    T.carry.add(this.carryJar.group);
    this.carryJar.group.position.set(0, 0, 0);
    this.carryJar.group.rotation.set(0, 0, 0);
    this.carryJar.group.visible = true;
    T.carrying = true;
    c.ped.visible = true;
    c.jar.group.visible = replacing;

    await this.moveTo(T, c.home.x - 1.5, LANE_Z);
    await this.moveTo(T, c.home.x - 1.5, 2.3);

    const from = this.worldPos(this.carryJar.group);
    this.scene.attach(this.carryJar.group);
    T.carrying = false;
    const to = new THREE.Vector3(c.home.x, 0.85, PED_Z);
    await this.tween(850, (k) => {
      this.carryJar.group.position.lerpVectors(from, to, k);
      this.carryJar.group.position.y += Math.sin(k * Math.PI) * 0.7;
    });

    this.carryJar.group.visible = false;
    this.model.jars.set(act.name, { value: act.value, vtype: act.vtype });
    this.drawJar(c.jar, act.name, act.value);
    c.jar.group.visible = true;
    c.jar.group.scale.setScalar(1.35);
    c.hopT = 1.0;
    await this.tween(500, (k) => c.jar.group.scale.setScalar(1.35 - 0.35 * k));
    await this.wait(500);

    await this.moveTo(T, T.home.x, T.home.z);
  }

  async actPrint(act) {
    const carrier = (act.uses || []).map((n) => this.chars.get(n)).find((c) => c && c.g.visible) || this.teacher;
    const isTeacher = carrier === this.teacher;
    (act.uses || []).forEach((n) => { const c = this.chars.get(n); if (c && c !== carrier && c.g.visible) c.hopT = 1.0; });

    const label = act.text === "" ? "(blank line)" : clipText(act.text, 26);
    const card = this.makeCard(label);

    if (isTeacher) {
      carrier.carry.add(card);
      card.position.set(0, 0, 0);
    } else {
      card.position.copy(this.worldPos(carrier.jar.group));
      const baseY = card.position.y;
      await this.tween(600, (k) => { card.position.y = baseY + k * 0.9; });
      carrier.carry.add(card);
      card.position.set(0, 0, 0);
    }
    card.rotation.set(0, 0, 0);
    carrier.carrying = true;

    const tvX = this.layout.tvX;
    const side = carrier.g.position.x < tvX ? -1.8 : 1.8;
    if (isTeacher) await this.moveTo(carrier, carrier.home.x, -2.2);
    await this.moveTo(carrier, tvX + side, -2.2);

    const from = this.worldPos(card);
    this.scene.attach(card);
    const to = new THREE.Vector3(tvX, 2.9, TV_Z + 0.4);
    await this.tween(750, (k) => { card.position.lerpVectors(from, to, k); card.quaternion.identity(); });
    card.visible = false;
    carrier.carrying = false;

    this.pushScreen(act.text, act.nl);
    this.drawTV();
    carrier.hopT = 0.9;
    await this.wait(1000);

    await this.moveTo(carrier, carrier.home.x, isTeacher ? -2.2 : carrier.home.z);
    if (isTeacher) await this.moveTo(carrier, carrier.home.x, carrier.home.z);
  }

  showBanner(spec, y = 5.2) {
    this.drawBanner(spec);
    this.banner.position.set(this.layout.cx, y, -1.5);
    this.banner.visible = true;
  }

  react(names, yes) {
    (names || []).forEach((n) => {
      const c = this.chars.get(n);
      if (!c || !c.g.visible) return;
      if (yes) c.hopT = 1.6; else c.shakeT = 1.6;
    });
  }

  async actDecide(act) {
    const title = act.kind === "else" ? "ELSE" : act.kind === "elif" ? "ELSE IF" : "IF";
    this.showBanner({ title, text: act.kind === "else" ? "run the else block" : act.condVals, result: act.kind === "else" ? true : act.result });
    this.react(act.uses, act.result);
    await this.wait(3200);
  }

  async actRound(act) {
    const ended = act.result === false;
    const title = ended ? (act.broke ? "LOOP STOPPED (break)" : "LOOP ENDS") : `LOOP  round ${act.round}`;
    const text = act.name ? `${act.name} = ${act.value}` : act.condVals;
    this.showBanner({ title, text, result: act.name && !ended ? null : act.result });
    if (act.name) this.react([act.name], true);
    await this.wait(act.name ? 1800 : 2600);
  }

  async actFast(act) {
    this.showBanner({ title: "FAST FORWARD", text: ">> >> >>", result: null });
    await this.wait(1300);
    act.acts.forEach((a) => this.applyInstant(a));
    this.syncVisuals();
    this.banner.visible = false;
    await this.wait(500);
  }

  makeCard(text) {
    const T = this.canvasTex(256, 120);
    const { ctx, w, h } = T;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#ff9f43";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = "#2d2a3e";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    MovieEngine.fitText(ctx, text, w - 30, 52);
    ctx.fillText(text, w / 2, h / 2 + 2);
    T.tex.needsUpdate = true;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.52), new THREE.MeshBasicMaterial({ map: T.tex, side: THREE.DoubleSide }));
    this.scene.add(card);
    this.cards.push(card);
    return card;
  }

  // ------------------------------------------------------------------ every frame
  updateChar(c, dt) {
    const g = c.g;
    let moving = false;

    if (c.goal) {
      if (c.goal.run !== this.run) c.goal = null;
      else {
        const dx = c.goal.x - g.position.x;
        const dz = c.goal.z - g.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.08) { const done = c.goal.resolve; c.goal = null; done(); }
        else {
          const step = Math.min(d, 2.4 * dt);
          g.position.x += (dx / d) * step;
          g.position.z += (dz / d) * step;
          c.ty = Math.atan2(dx, dz);
          moving = true;
        }
      }
    }

    if (!c.goal && !moving) c.ty = 0;
    const diff = ((c.ty - g.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    g.rotation.y += diff * Math.min(1, dt * 8);

    if (moving) c.ph += dt * 9; else c.ph *= 0.88;
    const sw = Math.sin(c.ph);
    const t = this.time;

    let up = 0;
    if (c.hopT > 0) { c.hopT -= dt; up = Math.abs(Math.sin(t * 10)) * 0.35; }
    g.position.y = up;

    if (c.shakeT > 0) { c.shakeT -= dt; g.rotation.y += Math.sin(t * 22) * 0.18; }

    c.legs[0].rotation.x = sw * 0.8;
    c.legs[1].rotation.x = -sw * 0.8;
    c.b.position.y = c.by + Math.abs(sw) * 0.1 + Math.sin(t * 2) * 0.012;

    if (c.carrying) { c.arms[0].rotation.set(-1.25, 0, 0); c.arms[1].rotation.set(-1.25, 0, 0); }
    else if (c.wave) { c.arms[1].rotation.set(0, 0, 2.5 + Math.sin(t * 9) * 0.35); c.arms[0].rotation.set(0, 0, -0.2); }
    else if (c.hopT > 0) { c.arms[0].rotation.set(0, 0, -2.6); c.arms[1].rotation.set(0, 0, 2.6); }
    else { c.arms[0].rotation.set(sw * 0.7, 0, -0.2); c.arms[1].rotation.set(-sw * 0.7, 0, 0.2); }

    c.mouth.scale.y = this.talker === c.id ? 0.3 + Math.abs(Math.sin(t * 13)) * 0.9 : 0.3;
  }

  // Freezes the whole movie in place (Pause) and lets it go on from the same place (Play)
  setFrozen(frozen) {
    this.frozen = Boolean(frozen);
    if (this.frozen) this.allChars().forEach((c) => { if (c.mouth) c.mouth.scale.y = 0.3; });
  }

  tick(dt) {
    if (this.frozen) return;
    const step = Math.min(dt, 0.05);
    this.time += step;

    for (let k = this.tweens.length - 1; k >= 0; k -= 1) {
      const tw = this.tweens[k];
      if (tw.run !== this.run) { this.tweens.splice(k, 1); continue; }
      tw.t += step * 1000;
      const p = Math.min(1, tw.t / tw.ms);
      tw.fn(p);
      if (p >= 1) { this.tweens.splice(k, 1); tw.resolve(); }
    }

    let active = null;
    this.allChars().forEach((c) => {
      this.updateChar(c, step);
      if (c.goal || c.carrying) active = c;
      if (c.tag) {
        c.tag.visible = c.g.visible;
        c.tag.position.set(c.g.position.x, c.g.position.y + c.top + 0.75, c.g.position.z);
        c.tag.quaternion.copy(this.camera.quaternion);
      }
    });
    if (!active && this.talker) active = this.allChars().find((c) => c.id === this.talker) || null;

    const target = active ? this.layout.cx + (active.g.position.x - this.layout.cx) * 0.3 : this.layout.cx;
    this.camX += (target - this.camX) * Math.min(1, step * 2);
    this.camera.position.x = this.camX;
    this.camera.lookAt(this.camX, 1.4, -0.3);
    this.banner.quaternion.copy(this.camera.quaternion);
  }

  render() { if (this.renderer) this.renderer.render(this.scene, this.camera); }

  dispose() {
    this.run += 1;
    this.tweens = [];
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }
}
