import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  WebGLRenderer,
} from "three";
import { Silk, silkShadow } from "./silk";
import { pixelRatio } from "../motionUtils";

const DISTANCE = 3.2;

/** A clear pane over the page with one length of silk in it. */
class Pane {
  constructor(canvas, silk, shadow) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(30, 1, 0.1, 20);
    this.silk = silk;
    this.shadow = silkShadow(silk, shadow);
    this.shadow.renderOrder = 0;
    silk.mesh.renderOrder = 1;
    this.scene.add(this.shadow, silk.mesh);
    this.clock = 0;
  }

  /** One unit is the height of the pane. */
  resize(width, height, dprCap = 1.5) {
    if (!width || !height) return;
    this.renderer.setPixelRatio(pixelRatio(width, height, dprCap, 2.6e6));
    this.renderer.setSize(width, height, false);
    this.wide = width / height;
    this.camera.aspect = this.wide;
    this.camera.fov = (Math.atan(0.5 / DISTANCE) * 360) / Math.PI;
    this.camera.position.set(0, 0, DISTANCE);
    this.camera.updateProjectionMatrix();
  }

  start(step) {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      this.clock += dt;
      this.silk.uniforms.uTime.value = this.clock;
      step(dt, this.clock);
      this.renderer.render(this.scene, this.camera);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  dispose() {
    this.stop();
    this.silk.dispose();
    this.shadow.material.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
  }
}

/* ---------- a length of silk that sweeps across once, uncovering what is below ---------- */

export function makeSweep(canvas) {
  const silk = new Silk({ along: 240, across: 30, length: 6, seed: 4.2, color: "#eccfc7", deep: "#bd8d84", sheen: 0.8 });
  silk.uniforms.uShine.value.set(1, 0.95, 0.92);
  silk.uniforms.uRim.value = 0.55;
  silk.uniforms.uLevel.value = 1.06;
  const pane = new Pane(canvas, silk, { wall: -0.42, fall: [0.16, -0.3], strength: 0.24, color: [0.23, 0.17, 0.14] });
  // k runs 0 to 1 over the sweep
  pane.at = (k, t) => {
    const w = pane.wide;
    const long = Math.max(1.5, w * 1.15);
    const head = -w / 2 - 0.5 + k * (w + long + 1.1);
    silk.lay((s) => {
      const x = head - long * (1 - s);
      const u = x / Math.max(1, w);
      return {
        p: [x, 0.02 + 0.34 * Math.sin(u * 4.1 + 0.5) + 0.02 * Math.sin(t * 3 + s * 9), 0.05 + 0.16 * Math.cos(u * 5.2 + 0.7)],
        side: [0.2, Math.cos(0.5 + s * 3.1 + t * 0.5), Math.sin(0.5 + s * 3.1 + t * 0.5)],
        half: 0.17 * Math.min(1, 0.3 + s * 7, 0.3 + (1 - s) * 7),
        fold: 0.05,
      };
    });
  };
  return pane;
}

/* ---------- a woven satin label running across the page ---------- */

function weave(words) {
  const h = 160;
  const probe = document.createElement("canvas").getContext("2d");
  const face = "italic 400 92px 'Cormorant Garamond', 'Cormorant Garamond Variable', Georgia, serif";
  probe.font = face;
  const gap = 58;
  const widths = words.map((w) => probe.measureText(w).width);
  const full = widths.reduce((a, b) => a + b + gap * 2, 0);
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(4096, Math.ceil(full));
  canvas.height = h;
  const scale = canvas.width / full;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f6ead8";
  ctx.fillRect(0, 0, canvas.width, h);
  ctx.scale(scale, 1);
  ctx.fillStyle = "#4a372d";
  // woven borders, as on a garment label
  ctx.fillRect(0, 13, full, 2);
  ctx.fillRect(0, h - 15, full, 2);
  ctx.font = face;
  ctx.textBaseline = "middle";
  let x = 0;
  words.forEach((w, i) => {
    ctx.fillStyle = "#3b2b23";
    ctx.fillText(w, x + gap, h / 2 - 2);
    x += widths[i] + gap * 2;
    ctx.fillStyle = "#b48688";
    ctx.beginPath();
    ctx.arc(x, h / 2 + 6, 6, 0, Math.PI * 2);
    ctx.fill();
  });
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;
  return { texture, ratio: full / h };
}

export function makeLabel(canvas, words) {
  const { texture, ratio } = weave(words);
  const silk = new Silk({ along: 260, across: 20, length: 7, seed: 0.7, sheen: 0.42 });
  const u = silk.uniforms;
  u.uPrint.value = texture;
  u.uPrintOn.value = 1;
  u.uShine.value.set(1, 0.965, 0.905);
  u.uKey.value.set(-0.25, 0.75, 0.9);
  u.uLevel.value = 1.24;
  const pane = new Pane(canvas, silk, { wall: -0.3, fall: [0.1, -0.42], strength: 0.26, color: [0.23, 0.17, 0.14] });
  const half = 0.17;
  let run = 0;
  // `push` is how fast the page is being scrolled
  pane.at = (dt, t, push) => {
    const w = pane.wide;
    const long = w + 0.9;
    run += dt * (0.055 + push * 0.5);
    u.uRepeat.value.set(1, long / (half * 2 * ratio), run);
    silk.lay((s) => {
      const x = -long / 2 + long * s;
      const y = 0.055 * Math.sin(x * 2.3 + t * 0.55) + 0.03 * Math.sin(x * 4.1 - t * 0.4);
      const z = 0.17 * Math.sin(x * 2.9 - t * 0.5) + 0.05 * Math.sin(x * 6.1 + t * 0.7);
      const a = 0.42 * Math.sin(x * 2.0 + t * 0.42);
      return { p: [x, y, z], side: [0.03 * Math.sin(x * 3 + t), Math.cos(a), Math.sin(a)], half, fold: 0.012 };
    });
  };
  const dispose = pane.dispose.bind(pane);
  pane.dispose = () => {
    texture.dispose();
    dispose();
  };
  return pane;
}
