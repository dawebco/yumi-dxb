import {
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  Matrix4,
  RepeatWrapping,
  NoColorSpace,
  PerspectiveCamera,
  Scene,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from "three";
import { Silk } from "./silk";
import { Threads } from "./threads";
import { Figure, makePiece, photoToWorld } from "./figure";
import { drawLines, setLines } from "./pattern";
import { PIECES } from "./patternPaths";
import { makeDust, makeLabel, makePodium, makeStrings, makeStudio } from "./set";
import { Pace } from "./pace";
import { pixelRatio } from "../motionUtils";
import piecesSheet from "../../../assets/images/home/stage/pieces-ivory.webp";

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
/** Progress through the stretch a..b of the story, eased at both ends. */
const part = (p, a, b) => smooth(clamp((p - a) / (b - a)));
const outCubic = (t) => 1 - Math.pow(1 - t, 3);
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Where each cut piece starts (from), where it waits on the pattern (out),
// and which stretch of the story brings it in (when).
const FLIGHT = {
  legs: { from: [-1.5, -1.5, 1.1], turn: [1.5, -1.3, 0.8], out: [0, -0.17, 0], tilt: 0, when: [0.33, 0.49] },
  body: { from: [0.7, 2.3, -1.6], turn: [-1.2, 2.5, -0.5], out: [0, 0.07, 0], tilt: 0, when: [0.37, 0.54] },
  left: { from: [-2.6, 0.7, 1.3], turn: [0.7, -3.4, 1.3], out: [-0.25, 0.03, 0], tilt: 0.12, when: [0.42, 0.57] },
  right: { from: [2.6, 1.0, 0.9], turn: [-0.6, 3.6, -1.2], out: [0.25, 0.03, 0], tilt: -0.12, when: [0.45, 0.6] },
};
const ORDER = ["legs", "body", "left", "right"];
// Earlier in the story than this, the podium is still empty.
const EMPTY = 0.74;

/**
 * The 3D stage behind "Designed by us" and the fitting room.
 *
 * One scene, two ways to drive it:
 *   story  0 to 1 while the visitor scrolls: silk, pattern, cut pieces, model
 *   wear() in the fitting room: silk in the outfit's own print winds around
 *          the model and she comes out of it changed; with hold() and pull()
 *          the visitor winds it by hand
 *
 * The model is her own photograph and always faces the visitor. What turns is
 * the camera, the podium and the silk.
 */
export class FitStage {
  constructor(canvas, { rails, onReady, onFrame, onStruggle, dprCap = 2, detail = 1 } = {}) {
    this.canvas = canvas;
    this.rails = rails;
    this.onReady = onReady;
    this.onFrame = onFrame;
    this.onStruggle = onStruggle;
    this.pace = new Pace();
    this.dprCap = dprCap;
    this.running = false;
    this.disposed = false;
    this.clock = 0;
    this.goal = 0;
    this.story = 0;
    this.pointer = { x: 0, y: 0, sx: 0, sy: 0, speed: 0 };
    this.swing = { look: 0, goal: 0, tape: 0 }; // the camera's, and the podium's
    this.change = null;
    this.queue = null;
    this.grip = null; // the visitor's hand on the silk
    this.textures = new Map();
    this.fit = rails[0].fits[0];
    this.rail = rails[0];

    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = LinearSRGBColorSpace; // photos pass through untouched
    this.renderer.autoClear = false;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(26, 1, 0.1, 30);
    this.loader = new TextureLoader();
    this.unproject = new Matrix4();
    this.v = new Vector3();

    this.build(detail);
  }

  /* ---------- building ---------- */

  build(detail) {
    const { scene } = this;
    this.studio = makeStudio();
    this.studio.material.uniforms.uUnproject.value = this.unproject;
    scene.add(this.studio);

    this.podium = makePodium();
    scene.add(this.podium.group);

    this.dust = makeDust();
    scene.add(this.dust);

    this.figures = {};
    for (const rail of this.rails) {
      const figure = new Figure(rail.box);
      this.figures[rail.id] = figure;
      scene.add(figure.mesh);
      figure.mesh.visible = false;
    }

    // two lengths of silk; the second also dresses the fitting room
    const along = Math.round(320 * detail);
    this.silkA = new Silk({ along, length: 6.5, fray: 0.085, seed: 1.2, threads: 84 });
    this.silkB = new Silk({ along, length: 6.5, fray: 0.085, seed: 5.1, threads: 84, color: "#ead9c1" });
    this.wrap = new Silk({ along: Math.round(420 * detail), across: 32, length: 8.2, seed: 2.4, repeat: [1.25, 22], color: "#ecdac2", sheen: 0.85 });
    this.wrap.uniforms.uFray.value = 0;
    for (const s of [this.silkA, this.silkB, this.wrap]) {
      s.mesh.renderOrder = 6;
      scene.add(s.mesh);
    }
    this.fringeA = new Threads(this.silkA, { reach: 0.3, fan: 0.75 });
    this.fringeB = new Threads(this.silkB, { reach: 0.3, fan: 0.75 });
    for (const f of [this.fringeA, this.fringeB]) {
      f.mesh.renderOrder = 8;
      scene.add(f.mesh);
    }
    this.wrap.mesh.visible = false;

    // the paper pattern
    const box = this.rails[0].box;
    const toWorld = (pts, c) => {
      const out = pts.map(([x, y]) => {
        const [wx, wy] = photoToWorld(box, x, y);
        return [wx - c.x, wy - c.y];
      });
      out.push(out[0]);
      return out;
    };
    this.box = box;
    this.pattern = {};
    this.slots = {};
    const names = { body: "Front", left: "Sleeve", right: "Sleeve", legs: "Trousers" };
    ORDER.forEach((id) => {
      const [x0, y0, x1, y1] = PIECES[id].box;
      const [cx, cy] = photoToWorld(box, (x0 + x1) / 2, (y0 + y1) / 2);
      const centre = new Vector3(cx, cy, 0);
      const slot = new Group();
      slot.position.copy(centre);
      const cut = drawLines([toWorld(PIECES[id].line, centre)], { width: 0.0036, opacity: 0.85 });
      const seam = drawLines([toWorld(PIECES[id].seam, centre)], { width: 0.0026, dash: 0.026, duty: 0.55, opacity: 0.42 });
      const stitch = drawLines([toWorld(PIECES[id].line, centre)], { width: 0.0052, dash: 0.02, duty: 0.6, color: [0.86, 0.62, 0.62], opacity: 0.95 });
      stitch.scale.setScalar(0.994);
      stitch.position.z = 0.03; // just in front of the cloth
      const tall = ((y1 - y0) / 1796) * box.h;
      const g = tall * 0.24;
      const grain = drawLines(
        [
          [[0, -g], [0, g]],
          [[-0.012, g - 0.022], [0, g], [0.012, g - 0.022]],
          [[-0.012, -g + 0.022], [0, -g], [0.012, -g + 0.022]],
        ],
        { width: 0.0026, opacity: 0.6 }
      );
      grain.position.set(id === "legs" ? -0.1 : 0, id === "body" ? -0.12 : 0, 0);
      const label = makeLabel(names[id]);
      label.position.set(id === "legs" ? 0.09 : 0, id === "body" ? 0.12 : id === "legs" ? 0.05 : 0.02, 0.002);
      if (id === "left" || id === "right") label.rotation.z = Math.PI / 2;
      if (id === "left" || id === "right") label.position.x = 0.028;
      if (id === "body") label.position.x = 0.0;
      for (const m of [cut, seam, grain, label]) m.renderOrder = 10;
      stitch.renderOrder = 16;
      slot.add(cut, seam, grain, label, stitch);
      scene.add(slot);
      this.slots[id] = { slot, cut, seam, grain, label, stitch, centre };
    });

    // the drafting lines behind it
    const draft = [
      [[0, -0.32], [0, 2.02]],
      [[-1.05, 1.56], [1.05, 1.56]],
      [[-0.92, 1.12], [0.92, 1.12]],
      [[-0.92, 0.61], [0.92, 0.61]],
      [[-0.62, -0.12], [0.62, -0.12]],
      [[-1.05, 1.86], [0.62, -0.3]],
      [[1.05, 1.86], [-0.62, -0.3]],
      [[-1.05, 1.56], [-0.62, -0.12]],
      [[1.05, 1.56], [0.62, -0.12]],
    ];
    this.draft = drawLines(draft, { width: 0.0021, opacity: 0.3 });
    this.draft.position.z = -0.12;
    this.draft.renderOrder = 7;
    const marks = [];
    for (const [x, y] of [[-1.05, 1.56], [1.05, 1.56], [-0.92, 1.12], [0.92, 1.12], [-0.92, 0.61], [0.92, 0.61], [-0.62, -0.12], [0.62, -0.12], [0, 2.02]]) {
      marks.push([[x - 0.018, y], [x + 0.018, y]], [[x, y - 0.018], [x, y + 0.018]]);
    }
    this.marks = drawLines(marks, { width: 0.0036, opacity: 0.7 });
    this.marks.position.z = -0.12;
    this.marks.renderOrder = 7;
    scene.add(this.draft, this.marks);

    this.strings = makeStrings(8);
    scene.add(this.strings);
  }

  /* ---------- loading ---------- */

  texture(url, { photo = false, tile = false } = {}) {
    if (!this.textures.has(url)) {
      this.textures.set(
        url,
        new Promise((resolve, reject) => {
          this.loader.load(
            url,
            (t) => {
              t.colorSpace = NoColorSpace;
              t.generateMipmaps = photo || tile;
              t.minFilter = photo || tile ? LinearMipmapLinearFilter : LinearFilter;
              t.magFilter = LinearFilter;
              if (photo) t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
              if (tile) t.wrapS = t.wrapT = RepeatWrapping;
              resolve(t);
            },
            undefined,
            (error) => {
              this.textures.delete(url); // so another try can fetch it again
              reject(error);
            }
          );
        })
      );
    }
    return this.textures.get(url);
  }

  async outfit(fit) {
    const [map, print] = await Promise.all([
      this.texture(fit.src, { photo: true }),
      this.texture(fit.print, { tile: true }),
    ]);
    // upload now, not in the middle of the change
    if (!this.disposed) for (const t of [map, print]) this.renderer.initTexture(t);
    return { map, print };
  }

  async load() {
    const first = this.fit;
    const [look, sheet] = await Promise.all([this.outfit(first), this.texture(piecesSheet, { photo: true })]);
    if (this.disposed) return;
    if (this.fit === first) {
      this.look = look;
      this.figures[this.rail.id].wear(look);
    }
    this.pieces = {};
    ORDER.forEach((id, i) => {
      const piece = makePiece(PIECES[id], this.box, sheet, i * 1.7 + 0.4);
      piece.mesh.renderOrder = id === "legs" ? 12 : id === "body" ? 13 : 14;
      this.slots[id].slot.add(piece.mesh);
      this.pieces[id] = piece;
    });
    this.ready = true;
    this.onReady?.();
  }

  /** Fetch the rest of the rail quietly, so changes are instant. */
  async prefetch(fits) {
    for (const fit of fits) {
      if (this.disposed) return;
      await this.outfit(fit).catch(() => null);
    }
  }

  /* ---------- the fitting room ---------- */

  /**
   * She changes into another outfit. Resolves to false if its photo could not
   * be fetched, in which case she keeps on what she is wearing.
   */
  async wear(fit, rail) {
    this.wanted = fit.id;
    if (fit.id === (this.change?.fit.id ?? this.fit.id)) {
      this.queue = null;
      return true;
    }
    const look = await this.outfit(fit).catch(() => null);
    if (this.disposed || this.wanted !== fit.id) return true;
    if (!look) return false;
    if (this.change) {
      this.queue = { fit, rail };
      return true;
    }
    if (!this.ready || this.story < EMPTY) {
      this.settle(fit, rail, look);
      return true;
    }
    this.begin(fit, rail, look, Math.random() < 0.5 ? 1 : -1);
    return true;
  }

  /** `way` is the side the silk crosses her to: 1 for the visitor's right. */
  begin(fit, rail, look, way) {
    const from = this.figures[this.rail.id];
    const to = this.figures[rail.id];
    if (from === to) from.changeInto(look);
    else {
      to.wear(look);
      to.uniforms.uCut.value.set(-9, -9);
    }
    this.wrap.uniforms.uPrint.value = look.print;
    this.wrap.uniforms.uPrintOn.value = 1;
    this.wrap.uniforms.uLevel.value = 1.22;
    this.change = { t: 0, length: 2.5, fit, rail, look, from, to, way };
  }

  settle(fit, rail, look) {
    for (const f of Object.values(this.figures)) f.uniforms.uCut.value.set(-9, -9);
    this.figures[rail.id].wear(look);
    this.fit = fit;
    this.rail = rail;
    this.look = look;
  }

  /**
   * The visitor takes the silk and pulls it across her, toward the side given
   * by `way`. pull() says how far they have come (0 to 1); letGo() either lets
   * the change run on by itself or has the silk fall back the way it came.
   */
  async hold(fit, rail, way) {
    const grip = { pull: 0, held: true, finish: false };
    this.grip = grip;
    const look = await this.outfit(fit).catch(() => null);
    if (!look || this.disposed || this.grip !== grip || this.change || !grip.held || this.story < EMPTY) return;
    this.begin(fit, rail, look, way);
    this.change.grip = grip;
  }

  pull(k) {
    if (this.grip) this.grip.pull = clamp(k);
  }

  letGo(finish) {
    if (!this.grip) return;
    this.grip.held = false;
    this.grip.finish = finish;
    this.grip = null;
  }

  endChange() {
    const { done, back, fit, rail, look } = this.change;
    if (back) this.settle(this.fit, this.rail, this.look);
    else if (!done) this.settle(fit, rail, look);
    this.change = null;
    const next = this.queue;
    this.queue = null;
    if (next) this.wear(next.fit, next.rail);
  }

  /* ---------- silk ---------- */

  // the two lengths that cross behind and in front of the pattern
  crossing(p, t) {
    const enter = outCubic(clamp((p + 0.16) / 0.26));
    const leave = part(p, 0.24, 0.42);
    const slide = mix(-0.75, 0, enter) + leave * 1.25;
    const lift = leave * 0.55;
    const wide = this.portrait ? 0.62 : 1;
    this.silkA.lay((s) => {
      const k = s + slide * 0.2;
      const x = (-2.7 + 5.4 * k) * wide + slide * 3.6;
      const y = 0.32 + 1.15 * k + 0.33 * Math.sin(k * 5.2 - 1.3 + t * 0.22) + lift;
      const z = 0.75 * Math.cos(k * 4.6 + t * 0.12) + 0.1;
      const a = 0.8 + 1.9 * k + 0.35 * Math.sin(t * 0.3);
      return { p: [x, y, z], side: [0.15, Math.cos(a), Math.sin(a)], half: 0.48 * (this.portrait ? 0.72 : 1), fold: 0.15 };
    });
    this.silkB.lay((s) => {
      const k = s + slide * 0.2;
      const x = (2.7 - 5.4 * k) * wide - slide * 3.6;
      const y = 0.38 + 1.15 * k + 0.4 * Math.sin(k * 4.6 - 0.6 - t * 0.19) + lift * 1.3;
      const z = -0.55 + 0.55 * Math.sin(k * 5 + t * 0.1);
      const a = -0.6 - 1.7 * k + 0.3 * Math.sin(t * 0.26 + 1);
      return { p: [x, y, z], side: [0.1, Math.cos(a), Math.sin(a)], half: 0.44 * (this.portrait ? 0.72 : 1), fold: 0.14 };
    });
    const show = p < 0.44;
    for (const o of [this.silkA, this.silkB, this.fringeA, this.fringeB]) o.mesh.visible = show;
    this.silkA.uniforms.uRange.value.set(0.02, mix(0.3, 0.7, enter), 0);
    this.silkB.uniforms.uRange.value.set(0.02, mix(0.24, 0.62, enter), 0);
  }

  // one length that flies in from the side, winds up around her and flies off;
  // h is how far its leading end has come. Returns the height it has reached.
  winding(h, t, way) {
    const L = 1.06;
    const turns = 3;
    const wide = this.portrait ? 0.86 : 1;
    const climb = (q) => 0.24 + 1.36 * mix(q, smooth(q), 0.55);
    this.wrap.lay((s) => {
      const q = h - L + s * L;
      const on = clamp(q);
      const before = Math.max(0, -q);
      const after = Math.max(0, q - 1);
      const angle = on * turns * TAU;
      const r = (0.4 + 0.035 * Math.sin(on * 15 + t * 0.7) + 0.05 * Math.sin(on * Math.PI)) * wide;
      const run = turns * TAU * 0.4;
      const x = Math.sin(angle) * r - before * run + after * run;
      const z = Math.cos(angle) * r * 0.92 + before * 1.5 + after * 1.1;
      const y =
        climb(on) +
        1.1 * Math.pow(before / 0.3, 1.7) * 0.5 +
        0.95 * Math.pow(after / 0.3, 1.6) * 0.5 +
        0.05 * Math.sin((before + after) * 16 - t * 1.6) * Math.min(1, (before + after) * 6);
      const out = on > 0 && on < 1 ? 1 : 0;
      const lean = 0.16 + 0.22 * Math.sin(q * 9 + t * 0.8);
      const roll = (before + after) * 5.2;
      const taper = Math.min(1, 0.35 + s * 8, 0.35 + (1 - s) * 8);
      const side = [
        Math.sin(angle) * lean * out,
        Math.cos(roll),
        Math.cos(angle) * lean + Math.sin(roll) * 0.9,
      ];
      return { p: [x * way, y, z], side: [side[0] * way, side[1], side[2]], half: 0.32 * taper, fold: 0.055 + 0.03 * Math.min(1, (before + after) * 5) };
    });
    // hidden by the silk at every moment: below her hem until it is wrapped
    const middle = h - L * 0.5;
    return middle < 0 ? mix(-0.12, 0.24, clamp((h - 0.08) / (L * 0.5 - 0.08))) : climb(clamp(middle)) + Math.max(0, middle - 1) * 0.9;
  }

  /* ---------- one frame ---------- */

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.portrait = width <= height; // the same line yumi-stage.css draws
    const dpr = pixelRatio(width, height, this.dprCap) * this.pace.quality;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    // The whole figure always fits, from the header above her to the controls
    // below: 1.94 m from the top of her head to the podium's near edge.
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    const above = this.portrait ? 118 : Math.min(106, height * 0.16);
    const below = this.portrait ? 200 : Math.min(124, height * 0.2);
    const unit = Math.min((height - above - below) / 1.94, width / 1.4);
    const tall = height / unit;
    this.view = {
      tall,
      wide: tall * this.camera.aspect,
      distance: tall / 2 / tan,
      lookY: 1.73 + above / unit - tall / 2,
    };
    this.camera.updateProjectionMatrix();
    this.dust.material.uniforms.uScale.value = height * dpr * 2.2;
  }

  update(dt) {
    const p = this.story;
    this.clock += dt;
    const t = this.clock;
    const ptr = this.pointer;
    const ease = 1 - Math.exp(-dt * 4);
    ptr.sx += (ptr.x - ptr.sx) * ease;
    ptr.sy += (ptr.y - ptr.sy) * ease;
    ptr.speed *= Math.exp(-dt * 3);

    // scrolled back to where nobody stands on the podium: the change is simply done
    if (this.change && p < EMPTY) this.endChange();

    const lit = part(p, 0.62, 0.8);
    const room = part(p, 0.86, 1);

    // camera: pieces sit to the right of the words, she stands in the middle
    const v = this.view;
    const near = part(p, 0.06, 0.3) * (1 - part(p, 0.6, 0.78));
    const aside = this.portrait ? 0 : -v.wide * mix(0.16, 0.135, near) * (1 - part(p, 0.62, 0.84));
    const lift = this.portrait ? -0.05 * near : -0.05 * near;
    const swing = this.swing;
    swing.look += (swing.goal - swing.look) * (1 - Math.exp(-dt * 3));
    const turning = this.change ? Math.sin(Math.PI * clamp(this.change.t)) * this.change.way : 0;
    const orbit =
      0.1 * Math.sin(p * 4.4) * (1 - room) +
      ptr.sx * mix(0.055, 0.13, room) +
      room * (0.035 * Math.sin(t * 0.42) + swing.look - 0.13 * turning);
    const d = v.distance * (1 - (this.portrait ? 0.08 : 0.17) * near);
    this.camera.position.set(aside + Math.sin(orbit) * d, v.lookY + 0.16 + lift - ptr.sy * 0.09, Math.cos(orbit) * d);
    this.camera.lookAt(aside, v.lookY + lift, 0);
    this.camera.updateMatrixWorld();
    this.unproject.multiplyMatrices(this.camera.matrixWorld, this.camera.projectionMatrixInverse);

    // studio
    const s = this.studio.material.uniforms;
    s.uLit.value = lit;
    s.uBloom.value = 1 - lit;
    s.uTime.value = t % 10;
    s.uAim.value.set(ptr.sx * room, ptr.sy * room, 0);
    this.dust.material.uniforms.uTime.value = t;
    this.dust.material.uniforms.uShow.value = 0.25 + 0.75 * lit;

    // pointer as a breath of air on the silk
    this.v.set(ptr.sx * v.wide * 0.5 + aside, v.lookY - ptr.sy * v.tall * 0.5, 0.2);
    const gust = clamp(ptr.speed, 0, 1) * 0.22;
    for (const silk of [this.silkA, this.silkB, this.wrap]) {
      silk.uniforms.uTime.value = t;
      silk.uniforms.uGust.value.set(this.v.x, this.v.y, this.v.z, gust);
    }

    // 1. designed: two lengths of silk cross, the pattern draws itself
    this.crossing(p, t);
    const paper = 1 - part(p, 0.64, 0.7);
    setLines(this.draft, part(p, 0.07, 0.26), (1 - part(p, 0.6, 0.72)) * 1);
    setLines(this.marks, part(p, 0.1, 0.24), 1 - part(p, 0.6, 0.72));

    // 2. made: the pieces fly in, hang on threads, and come together
    const together = inOut(clamp((p - 0.59) / 0.1));
    const small = this.portrait ? 0.78 : 1;
    const strings = this.strings.geometry.attributes.position.array;
    let n = 0;
    ORDER.forEach((id, i) => {
      const f = FLIGHT[id];
      const part2 = this.slots[id];
      const away = 1 - together;
      part2.slot.position.set(
        part2.centre.x + f.out[0] * away * small,
        part2.centre.y + f.out[1] * away,
        f.out[2] * away
      );
      part2.slot.rotation.z = f.tilt * away;
      const from = 0.05 + i * 0.022;
      setLines(part2.cut, part(p, from, from + 0.17), paper);
      setLines(part2.seam, part(p, from + 0.05, from + 0.22), paper * (1 - part(p, 0.56, 0.64)));
      const pencil = part(p, from + 0.1, from + 0.2) * (1 - part(p, f.when[1] - 0.05, f.when[1]));
      setLines(part2.grain, part(p, from + 0.1, from + 0.2), pencil);
      part2.label.material.uniforms.uShow.value = pencil * 0.9;
      part2.label.visible = pencil > 0.01;
      setLines(part2.stitch, part(p, 0.6 + i * 0.008, 0.69 + i * 0.008), 1 - part(p, 0.71, 0.75));

      const piece = this.pieces?.[id];
      if (!piece) return;
      const raw = clamp((p - f.when[0]) / (f.when[1] - f.when[0]));
      const k = outCubic(raw);
      const left = 1 - k;
      const m = piece.mesh;
      m.position.set(f.from[0] * left, f.from[1] * left + 0.24 * Math.sin(Math.PI * k) * left, f.from[2] * left + (id === "legs" ? -0.03 : 0.02));
      m.rotation.set(f.turn[0] * left * left, f.turn[1] * left, f.turn[2] * left);
      const u = m.material.uniforms;
      u.uTime.value = t;
      u.uFlutter.value = 0.012 * (1 - part(p, 0.6, 0.7)) + 0.085 * Math.pow(left, 0.8);
      u.uShow.value = clamp(raw * 8);
      m.visible = raw > 0.001 && p < 0.97 && !this.change;
      m.updateWorldMatrix(true, false);
      for (const side of [-0.62, 0.62]) {
        const wide = id === "left" || id === "right" ? 0.12 : 1;
        this.v.set(piece.half[0] * side * wide, piece.half[1] * 0.985, 0).applyMatrix4(m.matrixWorld);
        const o = n * 6;
        strings[o] = this.v.x;
        strings[o + 1] = this.v.y;
        strings[o + 2] = this.v.z;
        strings[o + 3] = this.v.x + (this.v.x - part2.centre.x) * 0.2;
        strings[o + 4] = raw > 0.001 ? 4.2 : this.v.y;
        strings[o + 5] = this.v.z * 0.6;
        n++;
      }
    });
    this.strings.geometry.attributes.position.needsUpdate = true;
    const hung = part(p, 0.34, 0.4) * (1 - part(p, 0.6, 0.7));
    this.strings.material.uniforms.uShow.value = hung * 0.5;
    this.strings.visible = hung > 0.01;

    // 3. made for you: the light comes up and she is wearing it
    const figure = this.figures[this.rail.id];
    const wrapped = clamp((p - 0.72) / 0.25);
    const seen = part(wrapped, 0.24, 0.36);
    // the empty garment casts a shadow of its own; hers is in her photo
    this.podium.set(lit, part(p, 0.6, 0.72), part(p, 0.64, 0.72) * mix(1, 0.3, seen));

    // the silk that dresses her
    let line = -9;
    let band = 0;
    if (this.change) {
      const c = this.change;
      if (c.grip?.held) c.t += (c.grip.pull * 0.6 - c.t) * (1 - Math.exp(-dt * 11));
      else {
        c.back = Boolean(c.grip && !c.grip.finish);
        c.t += c.back ? -dt / 1.5 : dt / c.length;
      }
      const k = clamp(c.t);
      const h = mix(-0.24, 2.36, k < 0.5 ? 0.5 * Math.pow(2 * k, 1.2) : 1 - 0.5 * Math.pow(2 - 2 * k, 1.3));
      line = this.winding(h, t, c.way);
      band = Math.sin(Math.PI * clamp((h - 0.1) / 1.5));
      this.wrap.mesh.visible = true;
      if (c.from === c.to) c.from.uniforms.uWipe.value = line;
      else {
        c.from.uniforms.uCut.value.set(line, 9);
        c.to.uniforms.uCut.value.set(-9, line);
      }
      if (h - 1.06 > 1.02 && !c.done) {
        c.done = true;
        this.settle(c.fit, c.rail, c.look);
      }
      if (c.t >= 1 || (c.back && c.t <= 0)) this.endChange();
    } else if (wrapped > 0.001 && wrapped < 0.999) {
      // the first time, plain silk: the garment stands empty until it has passed
      this.wrap.uniforms.uPrintOn.value = 0;
      this.wrap.uniforms.uLevel.value = 1;
      line = this.winding(mix(-0.24, 2.36, wrapped), t, 1);
      band = Math.sin(Math.PI * clamp(wrapped * 1.3)) * 0.8;
      this.wrap.mesh.visible = true;
    } else this.wrap.mesh.visible = false;

    for (const f of Object.values(this.figures)) {
      const u = f.uniforms;
      const on = f === figure || f === this.change?.to || f === this.change?.from;
      u.uFace.value = orbit;
      u.uShow.value = wrapped > 0 ? 1 : 0;
      u.uLight.value = mix(0.86, 1, lit);
      u.uBand.value.set(line, 0.42, band * 0.34);
      f.mesh.visible = on && wrapped > 0;
    }
    if (!this.change) figure.uniforms.uCut.value.set(-9, wrapped < 0.999 ? line : 9);
    // below the silk she is wearing it, above it the pieces still hang empty
    if (this.pieces) {
      for (const id of ORDER) {
        const { mesh } = this.pieces[id];
        mesh.material.uniforms.uLine.value = line;
        if (line > 1.5) mesh.visible = false;
      }
    }
    // the podium goes round once with every change, and drifts in between
    const c = this.change;
    if (c) swing.tape += (c.t - (c.seen ?? 0)) * c.way * TAU * 0.5;
    if (c) c.seen = c.t;
    this.podium.edge.rotation.y = swing.tape - t * 0.03 * room;
    this.facing = orbit;
  }

  /** Where a point of the photo sits on screen, in CSS pixels. */
  project(x, y) {
    const b = this.rail.box;
    const px = b.x + x * b.w;
    const py = b.y + (1 - y) * b.h;
    const a = this.facing || 0;
    this.v.set(Math.cos(a) * px, py, -Math.sin(a) * px).project(this.camera);
    return [(this.v.x * 0.5 + 0.5) * this.width, (0.5 - this.v.y * 0.5) * this.height];
  }

  render() {
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
  }

  /* ---------- the loop ---------- */

  start() {
    if (this.running || this.disposed) return;
    this.running = true;
    let last = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      const ms = now - last;
      last = now;
      const dt = Math.min(ms / 1000, 0.05);
      // scrolling scrubs the story; it eases so the wheel never feels stepped
      this.story += (this.goal - this.story) * (1 - Math.exp(-dt * 7));
      if (Math.abs(this.goal - this.story) < 0.0004) this.story = this.goal;
      this.update(dt);
      this.render();
      this.onFrame?.(this);
      // a slower graphics card gets fewer pixels, not fewer frames
      if (this.pace.frame(ms)) this.resize(this.width, this.height);
      if (this.pace.struggling) {
        this.stop();
        this.onStruggle?.(this);
      }
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  dispose() {
    this.stop();
    this.disposed = true;
    this.textures.forEach((promise) => promise.then((t) => t.dispose()).catch(() => null));
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      const m = o.material;
      if (m) {
        m.uniforms?.uMap?.value?.dispose?.();
        m.dispose();
      }
    });
    this.podium.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
  }
}
