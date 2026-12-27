import {
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  NoColorSpace,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  TextureLoader,
  Vector3,
  WebGLRenderer,
} from "three";
import { Silk, silkShadow } from "./silk";
import { Threads } from "./threads";
import { Pace } from "./pace";
import { pixelRatio } from "../motionUtils";
import wallUrl from "../../../assets/images/home/front/hero-wall.webp";
import front1600 from "../../../assets/images/home/front/hero-1600.webp";
import front2400 from "../../../assets/images/home/front/hero-2400.webp";
import depthUrl from "../../../assets/images/home/depth/hero.webp";

// The photo is one unit tall and 1.6 wide, centred on 0,0. The two models
// stand on the picture plane; the wall is behind it, the near rocks in front.
const RATIO = 1.6;
const EYE = 2.6;
const WALL = -0.5;

const PLACE = /* glsl */ `
  uniform vec3 uEye; // where the photo was taken from: seen from here, nothing has moved
  vec3 atDepth(vec2 p, float z) {
    return vec3(uEye.xy + (p - uEye.xy) * (uEye.z - z) / uEye.z, z);
  }
`;

/**
 * The campaign photograph as a real space. The wall, the silk and the two
 * models on their rocks are separate layers, so a length of silk can pass
 * behind the models and the view shifts gently with the pointer. The models
 * themselves stay exactly as photographed: they stand on the one plane that
 * never moves (0.5 in the depth map), and only what is around them does.
 */
export class HeroScene {
  constructor(canvas, { dprCap = 2 } = {}) {
    this.dprCap = dprCap;
    this.pace = new Pace({ limit: 45 });
    this.clock = 0;
    this.enter = 0;
    this.scroll = 0;
    this.pointer = { x: 0, y: 0, sx: 0, sy: 0, speed: 0 };
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(30, 1, 0.1, 20);
    this.eye = new Vector3(0, 0, EYE);
    this.v = new Vector3();
  }

  /** `width` is how wide the photograph is drawn, in CSS pixels. */
  async load(width) {
    const loader = new TextureLoader();
    const get = (url, mips) =>
      new Promise((resolve, reject) => {
        loader.load(
          url,
          (t) => {
            t.colorSpace = NoColorSpace;
            t.generateMipmaps = mips;
            t.minFilter = mips ? LinearMipmapLinearFilter : LinearFilter;
            t.magFilter = LinearFilter;
            resolve(t);
          },
          undefined,
          reject
        );
      });
    const dense = width * Math.min(window.devicePixelRatio || 1, this.dprCap) > 1700;
    const [wall, front, depth] = await Promise.all([get(wallUrl, false), get(dense ? front2400 : front1600, true), get(depthUrl, false)]);
    if (this.gone) return;
    this.textures = [wall, front, depth];

    this.wall = new Mesh(
      new PlaneGeometry(RATIO * 1.3, 3.2),
      new ShaderMaterial({
        vertexShader: /* glsl */ `
          ${PLACE}
          varying vec2 vUv;
          void main() {
            vUv = vec2(position.x / ${RATIO.toFixed(1)} + 0.5, position.y + 0.5);
            gl_Position = projectionMatrix * viewMatrix * vec4(atDepth(position.xy, ${WALL.toFixed(2)}), 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap; uniform float uTime; varying vec2 vUv;
          void main() {
            vec3 c = texture2D(uMap, clamp(vUv, 0.002, 0.998)).rgb;
            // above the photograph the wall goes on darkening the way it was
            c -= vec3(0.058, 0.059, 0.057) * (1.0 - exp(-max(vUv.y - 0.998, 0.0) * 8.5));
            c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453) - 0.5) * 0.014;
            gl_FragColor = vec4(c, 1.0);
          }
        `,
        uniforms: { uMap: { value: wall }, uEye: { value: this.eye }, uTime: { value: 0 } },
        depthWrite: false,
        depthTest: false,
      })
    );
    this.wall.renderOrder = 0;

    this.silk = new Silk({ along: 300, across: 36, length: 5.4, fray: 0.07, seed: 3.3, threads: 72, color: "#efe2d6", deep: "#b48e7c", sheen: 0.7 });
    this.silk.uniforms.uShine.value.set(1, 0.965, 0.935);
    this.silk.uniforms.uRim.value = 0.62;
    this.silk.uniforms.uKey.value.set(-0.5, 0.65, 0.8);
    this.silk.mesh.renderOrder = 2;
    this.fringe = new Threads(this.silk, { count: 72, reach: 0.2, fan: 0.24, width: 0.0009 });
    this.fringe.mesh.renderOrder = 3;

    // its shadow, thrown on the wall by the light at the left
    this.shadow = silkShadow(this.silk, { wall: WALL + 0.004 });
    this.shadow.renderOrder = 1;

    this.front = new Mesh(
      new PlaneGeometry(RATIO, 1, 240, 150),
      new ShaderMaterial({
        vertexShader: /* glsl */ `
          ${PLACE}
          uniform sampler2D uDepth;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            float d = texture2D(uDepth, uv).r;
            float z = (d - 0.5) * 0.72;
            vec2 rim = min(uv, 1.0 - uv);
            z *= smoothstep(0.0, 0.07, min(rim.x, uv.y)); // the picture's edges stay put
            gl_Position = projectionMatrix * viewMatrix * vec4(atDepth(position.xy, z), 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap; varying vec2 vUv;
          void main() {
            vec4 c = texture2D(uMap, vUv);
            if (c.a < 0.003) discard;
            gl_FragColor = vec4(c.rgb * c.a, c.a);
          }
        `,
        uniforms: { uMap: { value: front }, uDepth: { value: depth }, uEye: { value: this.eye } },
        transparent: true,
        premultipliedAlpha: true,
        depthTest: false,
        depthWrite: false,
      })
    );
    this.front.renderOrder = 10;
    for (const m of [this.wall, this.front]) m.frustumCulled = false;
    this.scene.add(this.wall, this.shadow, this.silk.mesh, this.fringe.mesh, this.front);
    this.ready = true;
  }

  /**
   * Follow the still photo exactly: same size, same crop. `photo` is where the
   * image element sits in the canvas; on tall phones there is more wall above it.
   */
  resize(width, height, photo) {
    if (!width || !height) return;
    this.renderer.setPixelRatio(pixelRatio(width, height, this.dprCap) * this.pace.quality);
    this.renderer.setSize(width, height, false);
    const px = Math.max(width / RATIO, photo.height);
    const left = (width - px * RATIO) * photo.x;
    const top = photo.top + (photo.height - px) * photo.y;
    this.view = {
      w: width / px,
      h: height / px,
      x: (width / 2 - left) / px - RATIO / 2,
      y: 0.5 - (height / 2 - top) / px,
      portrait: width / height <= 1,
    };
    this.eye.set(this.view.x, this.view.y, EYE);
  }

  update(dt) {
    this.clock += dt;
    const t = this.clock;
    const p = this.pointer;
    const ease = 1 - Math.exp(-dt * 3.2);
    p.sx += (p.x - p.sx) * ease;
    p.sy += (p.y - p.sy) * ease;
    p.speed *= Math.exp(-dt * 2.6);
    this.enter = Math.min(1, this.enter + dt / 3.4);
    const come = 1 - Math.pow(1 - this.enter, 3);

    // look round the picture; the plane the models stand on never moves
    const v = this.view;
    const dx = p.sx * 0.085 + 0.018 * Math.sin(t * 0.32);
    const dy = -p.sy * 0.045 + 0.008 * Math.sin(t * 0.27 + 1);
    const cam = this.camera;
    cam.position.set(v.x + dx, v.y + dy, EYE);
    cam.updateMatrixWorld();
    const n = cam.near / EYE;
    cam.projectionMatrix.makePerspective((-v.w / 2 - dx) * n, (v.w / 2 - dx) * n, (v.h / 2 - dy) * n, (-v.h / 2 - dy) * n, cam.near, cam.far, cam.coordinateSystem);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

    this.wall.material.uniforms.uTime.value = t % 10;
    this.silk.uniforms.uTime.value = t;
    this.v.set(v.x + p.sx * v.w * 0.5, v.y - p.sy * v.h * 0.5, -0.2);
    this.silk.uniforms.uGust.value.set(this.v.x, this.v.y, this.v.z, Math.min(1, p.speed) * 0.09);

    // in high from the right, down behind both of them at the waist, and out
    // under the wordmark, where it comes apart into threads
    const fall = this.scroll;
    const tight = v.portrait ? 0.7 : 1;
    // on a wide, low window the wordmark reaches further down: pass below it
    const rise = v.portrait ? 0.1 : 0.1 - 0.17 * Math.min(1, Math.max(0, (1 - v.h) / 0.22));
    const soft = (k) => {
      const c = Math.min(1, Math.max(0, k));
      return c * c * (3 - 2 * c);
    };
    this.silk.lay((k) => {
      const x = 1.05 - 1.98 * k + (1 - come) * 2.1;
      const y =
        0.2 - 0.31 * soft(k / 0.56) + rise * soft((k - 0.56) / 0.44) - fall * 0.32 +
        0.016 * Math.sin(t * 0.46 + k * 6) + 0.01 * Math.sin(t * 0.83 - k * 11);
      const z = -0.24 + 0.1 * Math.cos(k * 4.4 + t * 0.16);
      const a = 0.9 + 2.2 * k + 0.32 * Math.sin(t * 0.23 + k * 2);
      return { p: [x * mixTo(tight, k), y, z], side: [0.12, Math.cos(a), Math.sin(a)], half: 0.115 * (v.portrait ? 0.86 : 1), fold: 0.047 };
    });
    this.silk.uniforms.uRange.value.set(0.0, 0.86, 0);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  start(onFrame) {
    if (this.running || !this.ready) return;
    this.running = true;
    let last = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(tick);
      const ms = now - last;
      last = now;
      this.update(Math.min(ms / 1000, 0.05));
      this.render();
      onFrame?.(this);
      if (this.pace.frame(ms)) this.onSlow?.();
      if (this.pace.struggling) {
        this.stop();
        this.onStruggle?.();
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
    this.gone = true;
    this.textures?.forEach((t) => t.dispose());
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
  }
}

// on tall screens the path is drawn in toward the models
function mixTo(tight, k) {
  return tight + (1 - tight) * Math.abs(k - 0.5) * 2;
}
