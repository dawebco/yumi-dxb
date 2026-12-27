import { can3D } from "./motionUtils";

/**
 * Photographs with depth. One small WebGL canvas is shared by every photo on
 * the page: it lies over the photo being looked at and shifts near and far
 * parts against each other, so the picture opens up as the pointer moves (or,
 * on a phone, as the page scrolls). At rest it matches the photo exactly, and
 * the photo is never enlarged, cropped or recoloured.
 *
 * People never bend. Everyone in a photo has one single value in its depth map,
 * the same as `focus`, which is the depth that stays still: only the room
 * behind and in front of them moves.
 */
const VERTEX = `#version 300 es
in vec2 p; out vec2 v;
void main() { v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D photo; uniform sampler2D depth;
uniform vec2 shift; uniform float focus;
in vec2 v; out vec4 color;
void main() {
  // the edges of the picture stay where they are
  vec2 rim = min(v, 1.0 - v);
  vec2 go = shift * smoothstep(0.0, 0.07, rim.x) * smoothstep(0.0, 0.07, rim.y);
  // walk from near to far until the ray meets the picture
  float z = 1.0; float last = 1.0; float dLast = 0.0; vec2 s = v;
  const int N = 40;
  for (int i = 0; i <= N; i++) {
    z = 1.0 - float(i) / float(N);
    s = v - go * (z - focus);
    float d = texture(depth, s).r;
    if (d >= z) {
      float a = last - dLast; float b = d - z;
      z = mix(last, z, a / max(a + b, 1e-4));
      s = v - go * (z - focus);
      break;
    }
    last = z; dLast = d;
  }
  color = vec4(texture(photo, s).rgb, 1.0);
}`;

const REACH = 0.036; // the most a point can move, as a share of the photo

class PhotoLens {
  constructor() {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "yh-lens";
    this.canvas.setAttribute("aria-hidden", "true");
    const gl = this.canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    const make = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, make(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, make(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("lens program");
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    this.at = Object.fromEntries(["photo", "depth", "shift", "focus"].map((n) => [n, gl.getUniformLocation(program, n)]));
    gl.uniform1i(this.at.photo, 0);
    gl.uniform1i(this.at.depth, 1);
    this.textures = new Map();
    this.now = { x: 0, y: 0 };
    this.goal = { x: 0, y: 0 };
    // if the browser takes the graphics away, leave the plain photo in place
    this.canvas.addEventListener("webglcontextlost", () => {
      cancelAnimationFrame(this.raf);
      this.canvas.remove();
      this.view = null;
      if (lens === this) lens = null;
    });
  }

  texture(key, image, mips) {
    const known = this.textures.get(key);
    if (known) return known;
    const { gl } = this;
    // keep the last few photos only
    if (this.textures.size > 11) {
      const [oldest, tex] = this.textures.entries().next().value;
      gl.deleteTexture(tex);
      this.textures.delete(oldest);
    }
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.textures.set(key, tex);
    return tex;
  }

  async show(view) {
    if (this.view?.host === view.host) return;
    this.wanted = view.host;
    const depth = new Image();
    depth.src = view.depth;
    await Promise.all([depth.decode(), view.image.complete ? null : view.image.decode()]);
    if (this.wanted !== view.host) return;
    this.view = view;
    const { gl } = this;
    this.photo = this.texture(view.image.currentSrc || view.image.src, view.image, true);
    this.depth = this.texture(view.depth, depth, false);
    this.now.x = this.now.y = 0;
    this.size();
    this.canvas.classList.remove("is-on");
    view.host.appendChild(this.canvas);
    gl.uniform1f(this.at.focus, view.focus);
    this.draw();
    requestAnimationFrame(() => this.canvas.classList.add("is-on"));
    this.run();
  }

  aim(x, y) {
    this.goal.x = x;
    this.goal.y = y;
    this.run();
  }

  /** Come back to rest, then leave the photo as it was. */
  hide(host) {
    if (this.wanted === host) this.wanted = null;
    if (this.view?.host !== host) return;
    this.goal.x = this.goal.y = 0;
    this.leaving = true;
    this.run();
  }

  size() {
    const { host } = this.view;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(host.clientWidth * dpr);
    const h = Math.round(host.clientHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
  }

  draw() {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.photo);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.depth);
    gl.uniform2f(this.at.shift, -this.now.x * REACH, this.now.y * REACH * 0.7);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  run() {
    if (this.raf || !this.view) return;
    const tick = () => {
      this.raf = 0;
      if (!this.view) return;
      const dx = this.goal.x - this.now.x;
      const dy = this.goal.y - this.now.y;
      this.now.x += dx * 0.085;
      this.now.y += dy * 0.085;
      this.draw();
      const still = Math.abs(dx) + Math.abs(dy) < 0.004;
      if (still && this.leaving) {
        this.leaving = false;
        this.canvas.remove();
        this.view = null;
        return;
      }
      if (!still) this.raf = requestAnimationFrame(tick);
    };
    if (this.goal.x || this.goal.y) this.leaving = false;
    this.raf = requestAnimationFrame(tick);
  }
}

let lens = null;
function getLens() {
  if (lens === null) {
    try {
      lens = new PhotoLens();
    } catch {
      lens = false;
    }
  }
  return lens;
}

/* ---------- who is being looked at ---------- */

const watched = new Set();
let frame = 0;

// On a phone there is no pointer: the photo nearest the middle of the screen
// opens up, and turns as it travels past.
function follow() {
  frame = 0;
  const middle = window.innerHeight / 2;
  let best = null;
  let near = Infinity;
  for (const view of watched) {
    const r = view.host.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) continue;
    const away = r.top + r.height / 2 - middle;
    if (Math.abs(away) < near) {
      near = Math.abs(away);
      best = { view, away };
    }
  }
  const l = best && getLens();
  if (!l) return;
  if (l.view && l.view !== best.view) l.canvas.remove();
  if (l.view !== best.view) l.view = null;
  l.show(best.view).then(() => l.aim(Math.sin(best.away / 170) * 0.55, Math.max(-1, Math.min(1, best.away / middle)))).catch(() => {});
}
const onScroll = () => {
  if (!frame) frame = requestAnimationFrame(follow);
};

/** Give a photo depth. Returns a function that takes it away again. */
export function giveDepth(host, image, { depth, focus = 0.45 }) {
  if (!can3D()) return () => {};
  const view = { host, image, depth, focus };

  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    watched.add(view);
    if (watched.size === 1) window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      watched.delete(view);
      if (!watched.size) window.removeEventListener("scroll", onScroll);
      if (lens?.view === view) {
        lens.canvas.remove();
        lens.view = null;
      }
    };
  }

  const enter = () => {
    const l = getLens();
    if (l) l.show(view).catch(() => {});
  };
  const move = (e) => {
    const r = host.getBoundingClientRect();
    if (lens) lens.aim(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const leave = () => lens && lens.hide(host);
  host.addEventListener("pointerenter", enter);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  return () => {
    host.removeEventListener("pointerenter", enter);
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    if (lens?.view?.host === host) {
      lens.canvas.remove();
      lens.view = null;
    }
  };
}
