import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import { FRAME, SHEET } from "./patternPaths";

/**
 * A model from the shop's own photograph, exactly as it was shot. The photo is
 * one flat picture that always faces the visitor: her face, her body and the
 * garment are never bent, turned, relit or redrawn. The shadow she stands in
 * comes with her, out of the same photo. The depth of the scene is all around
 * her, in the silk, the podium and the camera.
 *
 * A figure holds two photos of the same model (what she has on, what she is
 * changing into) and swaps one for the other along a line that travels up.
 */
const FIGURE_VERTEX = /* glsl */ `
  uniform vec4 uBox;     // left, bottom, width, height in metres
  uniform float uFace;   // which way the visitor is
  varying vec2 vUv;
  varying float vY;

  void main() {
    vUv = uv;
    float x = uBox.x + uv.x * uBox.z;
    vY = uBox.y + uv.y * uBox.w;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(cos(uFace) * x, vY, -sin(uFace) * x, 1.0);
  }
`;

const FIGURE_FRAGMENT = /* glsl */ `
  uniform sampler2D uMapA;
  uniform sampler2D uMapB;
  uniform float uWipe;
  uniform vec2 uCut;     // visible between these heights
  uniform float uShow;
  uniform float uLight;
  uniform vec3 uBand;    // the silk's shadow: height, spread, strength
  varying vec2 vUv;
  varying float vY;

  void main() {
    float k = smoothstep(uWipe - 0.02, uWipe + 0.02, vY + 0.012 * sin(vUv.x * 41.0));
    // a touch sharper than the default, so her features stay as crisp as in the photo
    vec4 a = texture2D(uMapA, vUv, -0.6);
    vec4 b = texture2D(uMapB, vUv, -0.6);
    vec4 c = vec4(mix(b.rgb * b.a, a.rgb * a.a, k), mix(b.a, a.a, k));
    c *= smoothstep(uCut.x - 0.03, uCut.x + 0.03, vY) * (1.0 - smoothstep(uCut.y - 0.05, uCut.y + 0.05, vY));
    c *= uShow;
    float d = (vY - uBand.x) / uBand.y;
    c.rgb *= uLight * (1.0 - uBand.z * exp(-d * d));

    if (c.a < 0.004) discard;
    gl_FragColor = c;
  }
`;

export class Figure {
  constructor(box) {
    this.uniforms = {
      uMapA: { value: null },
      uMapB: { value: null },
      uBox: { value: new Vector4(box.x, box.y, box.w, box.h) },
      uFace: { value: 0 },
      uWipe: { value: -9 },
      uCut: { value: new Vector2(-9, 9) },
      uShow: { value: 0 },
      uLight: { value: 1 },
      uBand: { value: new Vector3(-9, 0.4, 0) },
    };
    this.mesh = new Mesh(
      new PlaneGeometry(1, 1),
      new ShaderMaterial({
        vertexShader: FIGURE_VERTEX,
        fragmentShader: FIGURE_FRAGMENT,
        uniforms: this.uniforms,
        transparent: true,
        premultipliedAlpha: true,
      })
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
  }

  /** Dress her in one outfit, with no change under way. */
  wear(look) {
    const u = this.uniforms;
    u.uMapA.value = look.map;
    u.uMapB.value = look.map;
    u.uWipe.value = -9;
    u.uCut.value.set(-9, 9);
  }

  /** Start swapping what she wears; the scene then raises uWipe. */
  changeInto(look) {
    this.uniforms.uMapB.value = look.map;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/* ---------- one cut piece of the garment ---------- */

const PIECE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uFlutter;
  uniform float uTop;
  uniform float uTall;
  varying vec2 vUv;
  varying float vLight;
  varying float vY;

  void main() {
    vUv = uv;
    vec3 p = position;
    float hang = clamp((uTop - p.y) / uTall, 0.0, 1.0);
    float a = uFlutter * (0.3 + 0.7 * hang);
    float t = uTime + uSeed * 5.0;
    float w1 = p.x * 8.0 + p.y * 3.0 + t * 1.7;
    float w2 = p.y * 6.5 - p.x * 2.0 - t * 1.3 + uSeed;
    float w3 = (p.x + p.y) * 13.0 + t * 2.3;
    float f = a * (sin(w1) * 0.6 + sin(w2) * 0.8 + sin(w3) * 0.2);
    float fx = a * (8.0 * cos(w1) * 0.6 - 2.0 * cos(w2) * 0.8 + 13.0 * cos(w3) * 0.2);
    float fy = a * (3.0 * cos(w1) * 0.6 + 6.5 * cos(w2) * 0.8 + 13.0 * cos(w3) * 0.2);
    p.z += f;
    vec3 n = normalize(mat3(modelMatrix) * vec3(-fx, -fy, 1.0));
    vec3 flat0 = vec3(0.0, 0.0, 1.0);
    vec3 key = normalize(vec3(-0.4, 0.55, 0.9));
    float gain = abs(dot(n, key)) / dot(flat0, key);
    vLight = clamp(0.35 + 0.65 * gain, 0.3, 1.18);
    vec4 w = modelMatrix * vec4(p, 1.0);
    vY = w.y;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const PIECE_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uShow;
  uniform float uLine;   // below this height she is already wearing it
  varying vec2 vUv;
  varying float vLight;
  varying float vY;
  void main() {
    vec4 c = texture2D(uMap, vUv);
    if (!gl_FrontFacing) {
      float l = dot(c.rgb, vec3(0.3, 0.59, 0.11));
      c.rgb = mix(c.rgb, vec3(0.93, 0.89, 0.83) * (0.45 + 0.5 * l), 0.72) * 0.82;
    }
    float a = c.a * uShow * smoothstep(uLine - 0.06, uLine, vY);
    if (a < 0.01) discard;
    gl_FragColor = vec4(c.rgb * vLight * a, a);
  }
`;

/** Photo pixels to metres, for the set the pattern was traced from. */
export function photoToWorld(box, x, y) {
  return [box.x + (x / FRAME.w) * box.w, box.y + (1 - y / FRAME.h) * box.h];
}

export function makePiece(piece, box, sheet, seed) {
  const [x0, y0, x1, y1] = piece.box;
  const [u0, v0] = piece.uv;
  const [cx, cy] = photoToWorld(box, (x0 + x1) / 2, (y0 + y1) / 2);
  const nx = Math.max(12, Math.round((x1 - x0) / 9));
  const ny = Math.max(12, Math.round((y1 - y0) / 9));
  const count = (nx + 1) * (ny + 1);
  const position = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const index = [];
  let v = 0;
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const px = x0 + ((x1 - x0) * i) / nx;
      const py = y0 + ((y1 - y0) * j) / ny;
      const [wx, wy] = photoToWorld(box, px, py);
      position[v * 3] = wx - cx;
      position[v * 3 + 1] = wy - cy;
      uv[v * 2] = (u0 + px - x0) / SHEET.w;
      uv[v * 2 + 1] = 1 - (v0 + py - y0) / SHEET.h;
      if (i < nx && j < ny) {
        const a = v;
        const b = v + nx + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
      v++;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const tall = ((y1 - y0) / FRAME.h) * box.h;
  const material = new ShaderMaterial({
    vertexShader: PIECE_VERTEX,
    fragmentShader: PIECE_FRAGMENT,
    uniforms: {
      uMap: { value: sheet },
      uTime: { value: 0 },
      uSeed: { value: seed },
      uFlutter: { value: 0 },
      uTop: { value: tall / 2 },
      uTall: { value: tall },
      uShow: { value: 1 },
      uLine: { value: -9 },
    },
    transparent: true,
    premultipliedAlpha: true,
    side: DoubleSide,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, centre: new Vector3(cx, cy, 0), half: [((x1 - x0) / FRAME.w) * box.w * 0.5, tall / 2] };
}
