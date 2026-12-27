import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  LessDepth,
  Mesh,
  ShaderMaterial,
  Vector3,
  Vector4,
} from "three";

/**
 * A length of silk. The centre line is a handful of knots that the scene moves
 * every frame; the graphics card turns them into cloth: folds that run along
 * the length, a billow that travels down it, and satin light.
 */
export const KNOTS = 30;

export const CLOTH_GLSL = /* glsl */ `
  uniform vec4 uKnot[${KNOTS}]; // xyz: centre line, w: half width
  uniform vec4 uSide[${KNOTS}]; // xyz: across the cloth, w: fold depth
  uniform float uTime;
  uniform float uLength;        // metres, sets how many folds fit
  uniform float uSeed;
  uniform vec4 uGust;           // xyz: where the pointer brushes, w: how hard

  vec4 blend4(vec4 a, vec4 b, vec4 c, vec4 d, float t) {
    return 0.5 * ((2.0 * b) + (c - a) * t + (2.0 * a - 5.0 * b + 4.0 * c - d) * t * t
      + (3.0 * b - a - 3.0 * c + d) * t * t * t);
  }

  void along(float u, out vec4 p, out vec4 w) {
    float x = clamp(u, 0.0, 1.0) * float(${KNOTS - 1});
    int i = int(min(floor(x), float(${KNOTS - 2})));
    float t = x - float(i);
    int a = max(i - 1, 0);
    int d = min(i + 2, ${KNOTS - 1});
    p = blend4(uKnot[a], uKnot[i], uKnot[i + 1], uKnot[d], t);
    w = blend4(uSide[a], uSide[i], uSide[i + 1], uSide[d], t);
  }

  // where the silk is gathered (1) and where it lies open (0)
  float gather(float s) {
    float g = 0.5 + 0.5 * sin(s * 1.25 + uSeed * 1.7 + uTime * 0.17);
    return g * g * (3.0 - 2.0 * g);
  }

  float folds(float s, float v) {
    float drift = uTime * 0.2 + uSeed;
    float g = gather(s);
    float a = sin(v * 2.3 + 1.9 * sin(s * 0.8 + drift) + s * 0.45);
    float b = sin(v * 5.6 - 2.2 * sin(s * 1.2 - drift * 1.3) + s * 0.9 + uSeed * 2.0);
    float c = sin(v * 11.0 + 2.6 * sin(s * 1.7 + drift * 0.9) - s * 1.4);
    return a * 0.58 + b * mix(0.2, 0.42, g) + c * mix(0.03, 0.2, g);
  }

  // the cloth's surface; q.x runs along it (0 to 1), q.y across it (-1 to 1)
  vec3 cloth(vec2 q) {
    vec4 p; vec4 w; vec4 p2; vec4 w2;
    along(q.x, p, w);
    float e = 0.006;
    along(q.x < 0.5 ? q.x + e : q.x - e, p2, w2);
    vec3 T = normalize(q.x < 0.5 ? p2.xyz - p.xyz : p.xyz - p2.xyz);
    vec3 W = normalize(w.xyz - T * dot(w.xyz, T));
    vec3 N = cross(T, W);
    float s = q.x * uLength;
    float pinch = gather(s);
    float deep = w.w * (0.5 + 0.75 * pinch);
    float f = folds(s, q.y);
    float hem = smoothstep(0.72, 1.0, abs(q.y));
    float ripple = hem * 0.16 * w.w * sin(s * 7.0 - uTime * 2.6 + q.y * 3.0 + uSeed);
    vec3 pos = p.xyz + W * q.y * p.w * (1.0 - 0.42 * pinch) + N * (f * deep + ripple);
    vec3 away = pos - uGust.xyz;
    pos += N * uGust.w * exp(-dot(away, away) * 5.0) * (0.75 + 0.25 * sin(uTime * 9.0 + s * 3.0));
    return pos;
  }
`;

const VERTEX = /* glsl */ `
  ${CLOTH_GLSL}
  attribute vec2 q;
  centroid varying vec3 vPos;
  centroid varying vec3 vNormal2;
  centroid varying vec3 vAlong;
  centroid varying vec2 vQ;
  centroid varying float vFold;

  void main() {
    vec3 p = cloth(q);
    float eu = 0.0035;
    float ev = 0.03;
    float su = q.x > 0.5 ? -1.0 : 1.0;
    float sv = q.y > 0.0 ? -1.0 : 1.0;
    vec3 du = (cloth(q + vec2(eu * su, 0.0)) - p) * su;
    vec3 dv = (cloth(q + vec2(0.0, ev * sv)) - p) * sv;
    vNormal2 = normalize(cross(du, dv));
    vAlong = normalize(du);
    vFold = folds(q.x * uLength, q.y);
    vQ = q;
    vPos = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uDeep;
  uniform vec2 uRange;       // which part of the length is woven
  uniform float uFray;       // how far the ends come apart into threads
  uniform float uThreads;
  uniform float uPrintOn;
  uniform sampler2D uPrint;
  uniform vec3 uRepeat;       // repeats across, repeats along, offset along
  uniform float uSheen;
  uniform float uLevel;
  uniform vec3 uKey;
  uniform vec3 uShine;
  uniform float uRim;
  uniform float uOpacity;
  centroid varying vec3 vPos;
  centroid varying vec3 vNormal2;
  centroid varying vec3 vAlong;
  centroid varying vec2 vQ;
  centroid varying float vFold;

  // reflection of a studio softbox
  float softbox(vec3 r, vec3 dir, vec2 size, float soft) {
    float d = dot(r, dir);
    if (d <= 0.02) return 0.0;
    vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), dir));
    vec3 y = cross(dir, x);
    vec2 p = abs(vec2(dot(r, x), dot(r, y)) / d);
    vec2 e = smoothstep(size + soft, size - soft, p);
    return e.x * e.y;
  }

  void main() {
    float u = vQ.x;
    if (u < uRange.x || u > uRange.y) discard;

    // the woven edge is ragged: every thread lets go at its own length
    float edge = min(u - uRange.x, uRange.y - u);
    float v01 = vQ.y * 0.5 + 0.5;
    if (uFray > 0.0 && edge < uFray) {
      float id = floor(v01 * uThreads);
      float r = fract(sin(id * 78.23 + 3.1) * 4375.85);
      float lets = uFray * (0.08 + 0.92 * r);
      float thin = clamp((lets + uFray * 0.35 - edge) / (uFray * 0.35), 0.0, 1.0);
      if (edge < lets || abs(fract(v01 * uThreads) - 0.5) * 2.0 > 1.0 - thin * 0.55) discard;
    }

    vec3 V = normalize(cameraPosition - vPos);
    vec3 N = normalize(vNormal2);
    float back = 0.0;
    if (dot(N, V) < 0.0) { N = -N; back = 1.0; }
    vec3 T = normalize(vAlong - N * dot(vAlong, N));

    vec3 base = uColor;
    if (uPrintOn > 0.5) {
      vec3 t = texture2D(uPrint, vec2(u * uRepeat.y + uRepeat.z, v01 * uRepeat.x)).rgb;
      base = pow(t, vec3(2.2));
      if (back > 0.5) base = mix(base, vec3(dot(base, vec3(0.3, 0.5, 0.2))), 0.18) * 0.78;
    } else if (back > 0.5) base *= 0.86;

    // satin: long floats of thread smear the light along the cloth
    vec3 bent = normalize(cross(cross(T, V), T));
    vec3 Ns = normalize(mix(N, bent, 0.18));
    vec3 R = reflect(-V, Ns);
    vec3 K = normalize(uKey);
    float studio =
        1.25 * softbox(R, K, vec2(0.42, 0.9), 0.55)
      + 0.55 * softbox(R, normalize(vec3(0.9, 0.35, 0.5)), vec2(0.22, 1.1), 0.4)
      + 0.4 * softbox(R, normalize(vec3(-1.0, -0.1, 0.35)), vec2(0.18, 1.2), 0.35)
      + 0.34 * softbox(R, normalize(vec3(0.25, -0.15, 1.0)), vec2(0.5, 1.0), 0.9)
      + 0.24 * smoothstep(-0.3, 1.0, R.y);
    float facing = max(dot(N, V), 0.0);
    float rim = pow(1.0 - facing, 3.0);
    float wrap = clamp(dot(N, K) * 0.55 + 0.45, 0.0, 1.0);
    float valley = back > 0.5 ? smoothstep(1.0, -0.5, vFold) : smoothstep(-1.0, 0.5, vFold);
    float shade = mix(uPrintOn > 0.5 ? 0.6 : 0.42, 1.0, valley);

    vec3 dark = mix(uPrintOn > 0.5 ? base * 0.72 : uDeep * base * 1.6, base, wrap);
    vec3 body = dark * (0.2 + 0.58 * wrap + 0.14 * facing) * shade;
    vec3 shine = mix(base, uShine, uPrintOn > 0.5 ? 0.1 : 0.34) * studio * uSheen * (0.62 + 0.38 * shade) * (0.8 + 0.5 * rim);
    vec3 c = (body + shine * 0.92 + base * rim * uRim) * uLevel;

    // a fine rolled hem along both edges
    float hemline = smoothstep(0.955, 0.985, abs(vQ.y));
    c = mix(c, base * (0.62 + 0.42 * wrap) * uLevel, hemline * 0.85);

    c = c / (1.0 + max(c - 0.7, 0.0) * 0.75);
    gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), uOpacity);
  }
`;

export class Silk {
  constructor({
    along = 300,
    across = 40,
    color = "#e6d0b2",
    deep = "#a0704f",
    length = 6,
    seed = 0,
    sheen = 1,
    fray = 0,
    threads = 64,
    repeat = [2, 6],
  } = {}) {
    const verts = (along + 1) * (across + 1);
    const q = new Float32Array(verts * 2);
    const index = new Uint32Array(along * across * 6);
    let n = 0;
    for (let i = 0; i <= along; i++) {
      for (let j = 0; j <= across; j++) {
        q[n++] = i / along;
        q[n++] = (j / across) * 2 - 1;
      }
    }
    n = 0;
    for (let i = 0; i < along; i++) {
      for (let j = 0; j < across; j++) {
        const a = i * (across + 1) + j;
        const b = a + across + 1;
        index[n++] = a;
        index[n++] = b;
        index[n++] = a + 1;
        index[n++] = b;
        index[n++] = b + 1;
        index[n++] = a + 1;
      }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("q", new BufferAttribute(q, 2));
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(verts * 3), 3));
    geometry.setIndex(new BufferAttribute(index, 1));

    this.knots = Array.from({ length: KNOTS }, () => new Vector4(0, 0, 0, 0.2));
    this.sides = Array.from({ length: KNOTS }, () => new Vector4(0, 1, 0, 0.06));
    this.uniforms = {
      uKnot: { value: this.knots },
      uSide: { value: this.sides },
      uTime: { value: 0 },
      uLength: { value: length },
      uSeed: { value: seed },
      uGust: { value: new Vector4(0, 0, 0, 0) },
      uColor: { value: new Color(color).convertSRGBToLinear() },
      uDeep: { value: new Color(deep).convertSRGBToLinear() },
      uRange: { value: new Vector3(0, 1, 0) },
      uFray: { value: fray },
      uThreads: { value: threads },
      uPrintOn: { value: 0 },
      uPrint: { value: null },
      uRepeat: { value: new Vector3(repeat[0], repeat[1], 0) },
      uSheen: { value: sheen },
      uLevel: { value: 1 },
      uKey: { value: new Vector3(-0.45, 0.75, 0.75) },
      uShine: { value: new Vector3(1, 0.955, 0.88) },
      uRim: { value: 0.3 },
      uOpacity: { value: 1 },
    };
    this.material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: this.uniforms,
      side: DoubleSide,
    });
    this.mesh = new Mesh(geometry, this.material);
    this.mesh.frustumCulled = false;
  }

  /** Lay the silk along a path: at(s) returns { p, side, half, fold } for s in 0..1. */
  lay(at) {
    for (let i = 0; i < KNOTS; i++) {
      const k = at(i / (KNOTS - 1), i);
      this.knots[i].set(k.p[0], k.p[1], k.p[2], k.half);
      this.sides[i].set(k.side[0], k.side[1], k.side[2], k.fold);
    }
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}

/**
 * The silk's soft shadow on a wall behind it: a plain feathered band that
 * follows the same knots, so folds never darken it twice.
 */
export function silkShadow(silk, { wall = -0.5, fall = [0.34, -0.46], strength = 0.2, color = [0.2, 0.15, 0.12] } = {}) {
  const u = silk.uniforms;
  const mesh = new Mesh(
    silk.mesh.geometry,
    new ShaderMaterial({
      vertexShader: /* glsl */ `
        ${CLOTH_GLSL}
        attribute vec2 q;
        uniform float uWall;
        uniform vec2 uFall;
        varying vec2 vQ;
        void main() {
          vec4 c; vec4 w; vec4 c2; vec4 w2;
          along(q.x, c, w);
          along(q.x < 0.5 ? q.x + 0.01 : q.x - 0.01, c2, w2);
          vec2 dir = normalize(q.x < 0.5 ? c2.xy - c.xy : c.xy - c2.xy);
          vec2 out2 = vec2(-dir.y, dir.x);
          float wide = c.w * mix(0.42, 1.0, abs(dot(normalize(w.xyz).xy, out2))) * 1.45;
          vQ = q;
          gl_Position = projectionMatrix * viewMatrix * vec4(c.xy + out2 * q.y * wide + (c.z - uWall) * uFall, uWall, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec2 uRange; uniform float uStrength; uniform vec3 uTone; varying vec2 vQ;
        void main() {
          float e = min(vQ.x - uRange.x, uRange.y - vQ.x);
          if (e < 0.0) discard;
          float a = uStrength * smoothstep(1.0, 0.0, abs(vQ.y)) * smoothstep(0.0, 0.16, e);
          gl_FragColor = vec4(uTone, a);
        }
      `,
      uniforms: {
        uKnot: u.uKnot,
        uSide: u.uSide,
        uTime: u.uTime,
        uLength: u.uLength,
        uSeed: u.uSeed,
        uGust: u.uGust,
        uRange: u.uRange,
        uWall: { value: wall },
        uFall: { value: new Vector3(fall[0], fall[1], 0) },
        uStrength: { value: strength },
        uTone: { value: new Vector3(...color) },
      },
      transparent: true,
      depthFunc: LessDepth,
      side: DoubleSide,
    })
  );
  mesh.frustumCulled = false;
  return mesh;
}
