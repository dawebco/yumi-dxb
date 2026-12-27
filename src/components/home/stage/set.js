import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  Group,
  LineSegments,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  PlaneGeometry,
  Points,
  RepeatWrapping,
  ShaderMaterial,
  Vector3,
} from "three";

// One metre is one unit. The podium is four metres round, so the tape measure
// on its edge is true to scale.
const PODIUM = { radius: 4 / (2 * Math.PI), height: 0.055 };

/* ---------- the studio: wall, floor and one overhead light ---------- */

export function makeStudio() {
  const material = new ShaderMaterial({
    vertexShader: /* glsl */ `
      uniform mat4 uUnproject;
      varying vec3 vFar;
      void main() {
        vec4 f = uUnproject * vec4(position.xy, 1.0, 1.0);
        vFar = f.xyz / f.w;
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uLit;
      uniform float uBloom;
      uniform float uTime;
      uniform vec2 uAim;
      uniform float uDepthOfFloor;
      varying vec3 vFar;

      float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }

      void main() {
        vec3 r = normalize(vFar - cameraPosition);
        vec3 dark = vec3(0.105, 0.077, 0.063);
        vec3 taupe = vec3(0.455, 0.374, 0.309);

        // wall, two and a half metres behind her
        float tw = (-2.5 - cameraPosition.z) / r.z;
        vec3 w = cameraPosition + r * tw;
        vec2 g = (w.xy - vec2(uAim.x * 0.5, 1.12)) / vec2(1.95, w.y < 1.12 ? 3.4 : 1.6);
        float glow = exp(-dot(g, g));
        vec3 wall = mix(dark, taupe, glow * uLit * 0.95);
        // before the light comes up, a low warmth behind the silk
        vec2 h = (w.xy - vec2(0.3, 1.0)) / vec2(2.4, 1.3);
        wall += vec3(0.085, 0.06, 0.045) * exp(-dot(h, h)) * uBloom;

        // floor
        vec3 c = wall;
        if (r.y < -0.0005) {
          float tf = (uDepthOfFloor - cameraPosition.y) / r.y;
          vec3 f = cameraPosition + r * tf;
          float d = length((f.xz - vec2(uAim.x * 0.18, 0.0)) * vec2(1.0, 0.86));
          float pool = exp(-d * d * 0.42);
          float inner = exp(-d * d * 1.25);
          vec3 lit = mix(dark * 0.9, vec3(0.5, 0.415, 0.345), pool);
          lit += vec3(0.16, 0.135, 0.11) * inner;
          vec3 floorC = mix(dark * 0.86, lit, uLit);
          floorC += vec3(0.03, 0.021, 0.016) * uBloom * exp(-d * d * 0.2);
          float far = smoothstep(0.15, -1.9, f.z);
          c = mix(floorC, wall, far);
        }

        // the beam from above
        float tb = -cameraPosition.z / r.z;
        vec3 b = cameraPosition + r * tb;
        float up = clamp((3.3 - b.y) / 3.3, 0.0, 1.2);
        float wide = 0.1 + up * 0.72;
        float x = (b.x - mix(uAim.x * 0.55, 0.0, up)) / wide;
        float beam = exp(-x * x * 2.2) * smoothstep(-0.25, 0.7, b.y);
        c += vec3(1.0, 0.93, 0.82) * beam * uLit * (0.05 + 0.13 * smoothstep(1.2, 3.0, b.y));

        c += (grain(gl_FragCoord.xy) - 0.5) * 0.018;
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    uniforms: {
      uUnproject: { value: null },
      uLit: { value: 0 },
      uBloom: { value: 1 },
      uTime: { value: 0 },
      uAim: { value: new Vector3(0, 0, 0) },
      uDepthOfFloor: { value: -PODIUM.height },
    },
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(new PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return mesh;
}

/* ---------- the fitting podium, edged with a tape measure ---------- */

function tapeTexture() {
  const cm = 20; // pixels per centimetre
  const w = 100 * cm;
  const h = 110;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#efe4d2";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#3b2b23";
  for (let i = 0; i < 100; i++) {
    const tall = i % 10 === 0 ? 46 : i % 5 === 0 ? 34 : 20;
    ctx.fillRect(i * cm - 1, h - tall, i % 10 === 0 ? 3 : 2, tall);
  }
  ctx.font = "400 44px Inter, 'Helvetica Neue', Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  for (let i = 10; i <= 100; i += 10) ctx.fillText(String(i), ((i % 100) * cm) + 10, 12);
  ctx.fillRect(0, 0, w, 3);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.repeat.set(4, 1);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;
  return texture;
}

export function makePodium() {
  const { radius, height } = PODIUM;
  const group = new Group();
  const shared = { uLit: { value: 0 }, uShow: { value: 0 } };
  const tape = tapeTexture();

  const edge = new Mesh(
    new CylinderGeometry(radius, radius, height, 180, 1, true),
    new ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vN;
        void main() { vUv = vec2(uv.x * 4.0, uv.y); vN = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTape; uniform float uLit; uniform float uShow;
        varying vec2 vUv; varying vec3 vN;
        void main() {
          vec3 c = texture2D(uTape, vUv).rgb;
          float l = 0.3 + 0.62 * max(0.0, dot(normalize(vN), normalize(vec3(-0.25, 0.0, 1.0))));
          gl_FragColor = vec4(c * l * (0.25 + 0.75 * uLit) * uShow, uShow);
        }
      `,
      uniforms: { ...shared, uTape: { value: tape } },
      transparent: true,
      premultipliedAlpha: true,
    })
  );
  edge.position.y = -height / 2;
  edge.renderOrder = 3;

  const top = new Mesh(
    new CircleGeometry(radius, 96).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec3 vP;
        void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w; }
      `,
      fragmentShader: /* glsl */ `
        uniform float uLit; uniform float uShow; uniform float uUnder;
        varying vec3 vP;
        void main() {
          float r = length(vP.xz) / ${radius.toFixed(4)};
          vec3 c = mix(vec3(0.2, 0.155, 0.13), vec3(0.8, 0.71, 0.61), uLit * (0.62 + 0.38 * exp(-r * r * 1.6)));
          vec2 f = vP.xz / vec2(0.32, 0.24);
          c *= 1.0 - uUnder * 0.3 * exp(-dot(f, f));
          c += 0.1 * uLit * smoothstep(0.975, 0.995, r);
          float a = uShow * 0.86;
          gl_FragColor = vec4(c * a, a);
        }
      `,
      uniforms: { ...shared, uUnder: { value: 0 } },
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
    })
  );
  top.renderOrder = 2;

  group.add(edge, top);
  return {
    group,
    edge,
    set(lit, show, under) {
      shared.uLit.value = lit;
      shared.uShow.value = show;
      top.material.uniforms.uUnder.value = under;
      group.visible = show > 0.004;
    },
    dispose() {
      tape.dispose();
      edge.geometry.dispose();
      edge.material.dispose();
      top.geometry.dispose();
      top.material.dispose();
    },
  };
}

/* ---------- lint in the light ---------- */

export function makeDust(count = 70) {
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  let s = 7;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < count; i++) {
    position[i * 3] = (rnd() - 0.5) * 2.6;
    position[i * 3 + 1] = rnd() * 2.6;
    position[i * 3 + 2] = (rnd() - 0.5) * 2.4;
    seed[i] = rnd();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("seed", new BufferAttribute(seed, 1));
  const points = new Points(
    geometry,
    new ShaderMaterial({
      vertexShader: /* glsl */ `
        attribute float seed; uniform float uTime; uniform float uScale; varying float vA;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uTime * (0.012 + seed * 0.03), 2.6);
          p.x += 0.12 * sin(uTime * 0.21 + seed * 40.0);
          p.z += 0.1 * cos(uTime * 0.17 + seed * 23.0);
          vA = (0.25 + 0.75 * seed) * smoothstep(0.0, 0.3, p.y) * smoothstep(2.6, 2.0, p.y) * exp(-p.x * p.x * 0.7);
          vec4 m = viewMatrix * vec4(p, 1.0);
          gl_PointSize = uScale * (0.004 + 0.006 * seed) / -m.z;
          gl_Position = projectionMatrix * m;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uShow; varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vec3(1.0, 0.94, 0.85) * vA * uShow * smoothstep(1.0, 0.1, d) * 0.34, 1.0);
        }
      `,
      uniforms: { uTime: { value: 0 }, uScale: { value: 1000 }, uShow: { value: 0 } },
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    })
  );
  points.frustumCulled = false;
  points.renderOrder = 5; // under everything else: never a speck on her face
  return points;
}

/* ---------- threads the cut pieces hang from ---------- */

export function makeStrings(count) {
  const geometry = new BufferGeometry();
  const array = new Float32Array(count * 6);
  const fade = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    fade[i * 2] = 1;
    fade[i * 2 + 1] = 0.15;
  }
  geometry.setAttribute("position", new BufferAttribute(array, 3));
  geometry.setAttribute("fade", new BufferAttribute(fade, 1));
  const lines = new LineSegments(
    geometry,
    new ShaderMaterial({
      vertexShader: `attribute float fade; varying float vF; void main(){ vF = fade; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uShow; varying float vF; void main(){ gl_FragColor = vec4(0.95, 0.88, 0.78, uShow * vF); }`,
      uniforms: { uShow: { value: 0 } },
      transparent: true,
      depthWrite: false,
    })
  );
  lines.frustumCulled = false;
  lines.renderOrder = 9;
  return lines;
}

/* ---------- pencilled names on the pattern ---------- */

export function makeLabel(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.font = "italic 400 74px 'Cormorant Garamond', 'Cormorant Garamond Variable', Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText(text, 256, 64);
  const texture = new CanvasTexture(canvas);
  const mesh = new Mesh(
    new PlaneGeometry(0.36, 0.09),
    new ShaderMaterial({
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uShow; varying vec2 vUv; void main(){ gl_FragColor = vec4(0.95, 0.89, 0.8, texture2D(uMap, vUv).a * uShow); }`,
      uniforms: { uMap: { value: texture }, uShow: { value: 0 } },
      transparent: true,
      depthWrite: false,
    })
  );
  mesh.frustumCulled = false;
  return mesh;
}
