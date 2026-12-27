import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial, Vector3 } from "three";

/**
 * Thin drawn lines, as on a paper pattern. Each path is a strip that knows how
 * far along it every point lies, so it can draw itself on, solid or dashed.
 */
const VERTEX = /* glsl */ `
  attribute vec2 side;
  attribute float run;
  uniform float uWidth;
  varying float vRun;
  void main() {
    vRun = run;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(side * uWidth, 0.0), 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uDraw;
  uniform float uTotal;
  uniform float uDash;
  uniform float uDuty;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vRun;
  void main() {
    if (vRun > uDraw * uTotal) discard;
    if (uDash > 0.0 && fract(vRun / uDash) > uDuty) discard;
    float tip = uDraw < 0.999 ? smoothstep(0.09, 0.0, uDraw * uTotal - vRun) : 0.0;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), tip * 0.7), uOpacity * (1.0 + tip));
  }
`;

/** paths: arrays of [x, y] points; closed loops repeat their first point. */
export function drawLines(paths, { width = 0.0032, dash = 0, duty = 0.6, color = [0.93, 0.87, 0.78], opacity = 0.7 } = {}) {
  const position = [];
  const side = [];
  const run = [];
  const index = [];
  let longest = 0;
  for (const path of paths) {
    let far = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, ay] = path[i];
      const [bx, by] = path[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 1e-6) continue;
      const nx = (-(by - ay) / len) * 0.5;
      const ny = ((bx - ax) / len) * 0.5;
      const v = position.length / 3;
      position.push(ax, ay, 0, ax, ay, 0, bx, by, 0, bx, by, 0);
      side.push(nx, ny, -nx, -ny, nx, ny, -nx, -ny);
      run.push(far, far, far + len, far + len);
      index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      far += len;
    }
    longest = Math.max(longest, far);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("side", new BufferAttribute(new Float32Array(side), 2));
  geometry.setAttribute("run", new BufferAttribute(new Float32Array(run), 1));
  geometry.setIndex(index);
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uWidth: { value: width },
      uDraw: { value: 0 },
      uTotal: { value: longest },
      uDash: { value: dash },
      uDuty: { value: duty },
      uColor: { value: new Vector3(...color) },
      uOpacity: { value: opacity },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.userData.opacity = opacity;
  return mesh;
}

export function setLines(mesh, draw, show = 1) {
  const u = mesh.material.uniforms;
  u.uDraw.value = draw;
  u.uOpacity.value = mesh.userData.opacity * show;
  mesh.visible = draw > 0.001 && show > 0.004;
}
