import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial } from "three";
import { CLOTH_GLSL } from "./silk";

/**
 * The loose threads at the ends of a length of silk. They share the silk's
 * knots, so they leave the weave exactly where it comes apart and then fan out.
 */
const VERTEX = /* glsl */ `
  ${CLOTH_GLSL}
  attribute vec3 t;          // x: 0..1 out from the weave, y: thread 0..1, z: side -1/1
  attribute float end;       // 0 at the start of the silk, 1 at its end
  uniform vec2 uRange;
  uniform float uReach;
  uniform float uFan;
  uniform float uWidth;
  uniform float uFray;
  varying float vT;
  varying float vTone;
  varying float vGlint;

  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

  vec3 thread(float k) {
    float id = t.y * 211.0 + end * 37.0;
    float r1 = hash(id) - 0.5;
    float r2 = hash(id + 9.7) - 0.5;
    float r3 = hash(id + 3.3);
    float reach = uReach * (0.55 + 0.45 * r3);
    float v = t.y * 2.0 - 1.0;
    float u = end < 0.5 ? uRange.x + uFray - k * (reach + uFray) : uRange.y - uFray + k * (reach + uFray);
    vec4 p; vec4 w; vec4 p2; vec4 w2;
    along(clamp(u, 0.0, 1.0), p, w);
    along(clamp(u + (u > 0.5 ? -0.01 : 0.01), 0.0, 1.0), p2, w2);
    vec3 T = normalize((u > 0.5 ? p.xyz - p2.xyz : p2.xyz - p.xyz));
    vec3 W = normalize(w.xyz - T * dot(w.xyz, T));
    vec3 N = cross(T, W);
    float s = u * uLength;
    float f = folds(s, v);
    float o = max(0.0, k - 0.16); o = o * o * 1.42;
    vec3 pos = cloth(vec2(clamp(u, 0.0, 1.0), v));
    // past the ends of the path, keep going the way the silk was heading
    float over = max(-u, u - 1.0);
    if (over > 0.0) pos += T * (u > 0.5 ? 1.0 : -1.0) * over * uLength * 0.9;
    pos += W * v * uFan * o * 0.75 + W * r1 * uFan * o * 0.7 + N * r2 * uFan * o * 0.9;
    pos += N * 0.02 * k * sin(k * 7.0 + id + uTime * (0.8 + r3));
    pos.y -= o * uFan * 0.12 * r3;
    return pos;
  }

  void main() {
    float k = t.x;
    vec3 a = thread(k);
    vec3 b = thread(min(k + 0.02, 1.02));
    vec3 dir = normalize(b - a);
    vec3 view = normalize(cameraPosition - a);
    vec3 off = normalize(cross(dir, view));
    a += off * t.z * uWidth;
    vT = k;
    vTone = hash(t.y * 91.0 + end);
    float d = dot(dir, normalize(vec3(-0.45, 0.75, 0.75)));
    vGlint = pow(sqrt(max(0.0, 1.0 - d * d)), 14.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(a, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vT;
  varying float vTone;
  varying float vGlint;
  void main() {
    vec3 c = pow(uColor * (0.3 + 0.5 * vTone + 0.75 * vGlint), vec3(1.0 / 2.2));
    float a = uOpacity * (1.0 - smoothstep(0.7, 1.0, vT)) * smoothstep(0.0, 0.05, vT + 0.02);
    gl_FragColor = vec4(min(c, 1.0), a);
  }
`;

export class Threads {
  constructor(silk, { count = 84, steps = 40, reach = 0.24, fan = 0.5, width = 0.0019, } = {}) {
    const n = count * 2 * (steps + 1) * 2;
    const t = new Float32Array(n * 3);
    const end = new Float32Array(n);
    const index = [];
    let v = 0;
    for (let e = 0; e < 2; e++) {
      for (let i = 0; i < count; i++) {
        const base = v;
        for (let j = 0; j <= steps; j++) {
          for (const side of [-1, 1]) {
            t[v * 3] = j / steps;
            t[v * 3 + 1] = (i + 0.5) / count;
            t[v * 3 + 2] = side;
            end[v] = e;
            v++;
          }
        }
        for (let j = 0; j < steps; j++) {
          const a = base + j * 2;
          index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
    geometry.setAttribute("t", new BufferAttribute(t, 3));
    geometry.setAttribute("end", new BufferAttribute(end, 1));
    geometry.setIndex(index);
    const s = silk.uniforms;
    this.uniforms = {
      uKnot: s.uKnot,
      uSide: s.uSide,
      uTime: s.uTime,
      uLength: s.uLength,
      uSeed: s.uSeed,
      uGust: s.uGust,
      uRange: s.uRange,
      uFray: s.uFray,
      uColor: s.uColor,
      uReach: { value: reach },
      uFan: { value: fan },
      uWidth: { value: width },
      uOpacity: { value: 1 },
    };
    this.material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    this.mesh = new Mesh(geometry, this.material);
    this.mesh.frustumCulled = false;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
