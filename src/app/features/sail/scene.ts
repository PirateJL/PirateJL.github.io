import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DodecahedronGeometry,
  DoubleSide,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  NormalBlending,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three';

import { WAVES_GLSL, waveVectors } from './waves';

// Everything three.js: renderer, sky, sea, and the low-poly models. No game rules here.

export const PALETTE = {
  skyTop: '#2f6f9a',
  horizon: '#cfe3e6',
  deep: '#0b3d52',
  shallow: '#2a8a96',
  foam: '#f4f1e4',
  wood: '#6b4626',
  deck: '#c89b62',
  sail: '#f3e6c4',
  gold: '#e8b84a',
  red: '#b8322a',
  rock: '#77706a',
  sand: '#e3cf9b',
  ink: '#1d1a17',
};

const FOG_NEAR = 60;
const FOG_FAR = 235;
export const SUN = new Vector3(0.45, 0.6, -0.65).normalize();
/** Max gusts drawn on the water. */
export const MAX_GUSTS = 4;

export interface SeaView {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  sea: Mesh<PlaneGeometry, ShaderMaterial>;
  sky: Mesh;
}

export function createView(canvas: HTMLCanvasElement): SeaView {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new Scene();
  const horizon = new Color(PALETTE.horizon);
  scene.background = horizon;
  scene.fog = new Fog(horizon, FOG_NEAR, FOG_FAR);

  const camera = new PerspectiveCamera(55, 16 / 9, 0.5, 900);

  scene.add(new HemisphereLight('#dff1ff', '#1b4b5a', 1.6));
  const sun = new DirectionalLight('#fff1d6', 2.4);
  sun.position.copy(SUN).multiplyScalar(100);
  scene.add(sun);

  const sky = createSky();
  scene.add(sky);
  const sea = createSea();
  scene.add(sea);
  return { renderer, scene, camera, sea, sky };
}

/** Gradient dome, from the horizon haze to a deep blue, with a soft sun glow. It follows the camera. */
function createSky(): Mesh {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new Color(PALETTE.skyTop) },
      uHorizon: { value: new Color(PALETTE.horizon) },
      uSun: { value: SUN },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uSun;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 color = mix(uHorizon, uTop, pow(h, 0.55));
        float sun = max(dot(normalize(vDir), uSun), 0.0);
        color += vec3(1.0, 0.86, 0.6) * (pow(sun, 600.0) * 2.5 + pow(sun, 12.0) * 0.25);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = new Mesh(new SphereGeometry(800, 32, 16), material);
  sky.renderOrder = -1;
  return sky;
}

/** Sea patch: it follows the boat; the waves are computed from world positions, so they do not move with it. */
export const SEA_SIZE = 500;
const SEA_SEGMENTS = 300;
export const SEA_CELL = SEA_SIZE / SEA_SEGMENTS;

function createSea(): Mesh<PlaneGeometry, ShaderMaterial> {
  const geometry = new PlaneGeometry(SEA_SIZE, SEA_SIZE, SEA_SEGMENTS, SEA_SEGMENTS);
  geometry.rotateX(-Math.PI / 2);
  const material = new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uWaves: { value: waveVectors().map((w) => new Vector4(...w)) },
      uGusts: { value: Array.from({ length: MAX_GUSTS }, () => new Vector4()) },
      uDeep: { value: new Color(PALETTE.deep) },
      uShallow: { value: new Color(PALETTE.shallow) },
      uFoam: { value: new Color(PALETTE.foam) },
      uFogColor: { value: new Color(PALETTE.horizon) },
      uFogNear: { value: FOG_NEAR },
      uFogFar: { value: FOG_FAR },
      uSun: { value: SUN },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorld;
      varying float vHeight;
      ${WAVES_GLSL}
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec3 d = gerstner(world.xz, uTime);
        world.xyz += d;
        vWorld = world.xyz;
        vHeight = d.y;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec4 uGusts[${MAX_GUSTS}];
      uniform vec3 uDeep;
      uniform vec3 uShallow;
      uniform vec3 uFoam;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec3 uSun;
      varying vec3 vWorld;
      varying float vHeight;
      void main() {
        // Faceted low-poly look: one normal per triangle, from screen-space derivatives.
        vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
        if (n.y < 0.0) n = -n;
        vec3 viewDir = normalize(cameraPosition - vWorld);

        vec3 base = mix(uDeep, uShallow, smoothstep(-1.1, 1.3, vHeight));
        // Gusts: darker, rippled water.
        float gust = 0.0;
        for (int i = 0; i < ${MAX_GUSTS}; i++) {
          vec4 g = uGusts[i];
          float d = length(vWorld.xz - g.xy);
          gust += g.w * (1.0 - smoothstep(g.z * 0.35, g.z, d));
        }
        gust = clamp(gust, 0.0, 1.0);

        float diffuse = max(dot(n, uSun), 0.0);
        vec3 color = base * (0.5 + 0.7 * diffuse);
        // Sky reflection at grazing angles.
        float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 4.0);
        color = mix(color, uFogColor, fresnel * 0.22);
        // Sun glints.
        vec3 h = normalize(uSun + viewDir);
        color += vec3(1.0, 0.9, 0.7) * pow(max(dot(n, h), 0.0), 320.0) * 0.6;
        // Gusts ("cat's paws"): dark, ruffled water with small bright streaks, so players can chase them.
        float ripple = 0.65 + 0.35 * sin(vWorld.x * 1.7 + uTime * 3.0) * sin(vWorld.z * 1.9 - uTime * 2.3);
        color = mix(color, vec3(0.01, 0.06, 0.12), gust * 0.62 * ripple);
        float streak = smoothstep(0.82, 1.0, sin(dot(vWorld.xz, vec2(0.9, 1.3)) * 2.2 + uTime * 5.0) * sin(vWorld.x * 0.7 - uTime * 1.3));
        color += vec3(0.7, 0.85, 0.9) * streak * gust * 0.35;
        // Foam on the crests.
        color = mix(color, uFoam, smoothstep(0.95, 1.35, vHeight) * 0.55);

        float dist = length(cameraPosition - vWorld);
        color = mix(color, uFogColor, smoothstep(uFogNear, uFogFar, dist));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const sea = new Mesh(geometry, material);
  sea.frustumCulled = false;
  return sea;
}

const flat = (color: string, extra: Partial<MeshStandardMaterial> = {}) =>
  Object.assign(new MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 }), extra);

export interface BoatModel {
  root: Group;
  boom: Object3D;
  sail: Mesh;
  pennant: Object3D;
}

/**
 * Low-poly sloop. The origin is at the waterline, the bow points to +z and port is +x.
 * Built from primitives: no model files to download.
 */
export function createBoat(): BoatModel {
  const root = new Group();

  // Hull: a box pinched into a bow, narrowed at the stern, with a V-shaped bottom.
  const hull = new BoxGeometry(2.1, 1.1, 5.8, 1, 1, 6);
  const p = hull.attributes['position'] as BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    let y = p.getY(i);
    const z = p.getZ(i);
    const t = (z + 2.9) / 5.8; // 0 = stern, 1 = bow
    let width = t > 0.55 ? 1 - Math.pow((t - 0.55) / 0.45, 1.5) * 0.94 : 1 - (0.55 - t) * 0.35;
    if (y < 0) {
      width *= 0.42;
      y += Math.pow(t, 3) * 0.55; // The keel line rises at the bow.
    } else {
      y += Math.max(0, t - 0.6) * 0.7; // Sheer: the deck rises at the bow.
    }
    p.setXYZ(i, x * width, y + 0.1, z);
  }
  hull.computeVertexNormals();
  const wood = flat(PALETTE.wood);
  const deck = flat(PALETTE.deck);
  // BoxGeometry groups: +x, -x, +y (deck), -y, +z, -z.
  root.add(new Mesh(hull, [wood, wood, deck, wood, wood, wood]));

  // A gold stripe along the hull and a small cabin.
  const cabin = new Mesh(new BoxGeometry(1.1, 0.45, 1.6), flat(PALETTE.deck));
  cabin.position.set(0, 0.85, -0.6);
  root.add(cabin);

  const mastHeight = 7.2;
  const mast = new Mesh(new CylinderGeometry(0.07, 0.11, mastHeight, 6), flat(PALETTE.ink));
  mast.position.set(0, 0.65 + mastHeight / 2, 0.7);
  root.add(mast);

  // Boom pivot at the mast; the boom and the sail swing together.
  const boom = new Group();
  boom.position.set(0, 1.35, 0.7);
  root.add(boom);
  const boomLength = 3.4;
  const boomBar = new Mesh(new CylinderGeometry(0.06, 0.06, boomLength, 5), flat(PALETTE.ink));
  boomBar.rotation.x = Math.PI / 2;
  boomBar.position.z = -boomLength / 2;
  boom.add(boomBar);
  const sail = new Mesh(
    createSailGeometry(boomLength, mastHeight - 1.1),
    flat(PALETTE.sail, { side: DoubleSide, emissive: new Color(PALETTE.sail), emissiveIntensity: 0.28 }),
  );
  sail.position.y = 0.05;
  boom.add(sail);

  // Jib, fixed: it gives the boat a fuller silhouette.
  const jib = new Mesh(
    createJibGeometry(),
    flat(PALETTE.sail, { side: DoubleSide, emissive: new Color(PALETTE.sail), emissiveIntensity: 0.28 }),
  );
  jib.position.set(0, 0.75, 0.7);
  root.add(jib);

  // Black pennant at the masthead: it shows where the wind blows.
  const pennant = new Group();
  pennant.position.set(0, 0.65 + mastHeight, 0.7);
  const flagGeometry = new BufferGeometry();
  flagGeometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([0, 0.25, 0, 0, -0.25, 0, 0, 0, -1.3]), 3),
  );
  flagGeometry.computeVertexNormals();
  pennant.add(new Mesh(flagGeometry, flat(PALETTE.ink, { side: DoubleSide })));
  root.add(pennant);

  return { root, boom, sail, pennant };
}

/** Mainsail: a grid between the mast (luff), the boom (foot) and the leech, curved in x. Scale x to set the camber. */
function createSailGeometry(foot: number, height: number): BufferGeometry {
  const rows = 6;
  const cols = 4;
  const positions: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const width = foot * (1 - v) * (1 - v * 0.15) + 0.15 * v;
      positions.push(Math.sin(Math.PI * u) * (1 - v * 0.6) * 0.55, v * height, -u * width);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      const b = a + cols + 1;
      index.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function createJibGeometry(): BufferGeometry {
  const geometry = new BufferGeometry();
  // Tack at the bow, head on the mast, clew near the mast foot.
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([0, 0.1, 2.75, 0, 5.6, 0.1, 0.25, 0.15, 0.35]), 3),
  );
  geometry.computeVertexNormals();
  return geometry;
}

/** Course buoy with a flag pole. `glow` is the gold ring that marks the next gate. */
export function createBuoy(): {
  root: Group;
  body: Mesh<CylinderGeometry, MeshStandardMaterial>;
  flag: Mesh;
} {
  const root = new Group();
  const body = new Mesh(new CylinderGeometry(0.55, 0.75, 1.3, 8), flat(PALETTE.red));
  body.position.y = 0.3;
  root.add(body);
  const top = new Mesh(new ConeGeometry(0.55, 0.6, 8), flat(PALETTE.foam));
  top.position.y = 1.25;
  root.add(top);
  const pole = new Mesh(new CylinderGeometry(0.04, 0.04, 3.2, 4), flat(PALETTE.ink));
  pole.position.y = 2.9;
  root.add(pole);
  const flagGeometry = new BufferGeometry();
  flagGeometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([0, 4.4, 0, 0, 3.6, 0, 0, 4.0, -1.1]), 3),
  );
  flagGeometry.computeVertexNormals();
  const flag = new Mesh(flagGeometry, flat(PALETTE.red, { side: DoubleSide }));
  root.add(flag);
  return { root, body, flag };
}

/** Rocky islet with a sand ring: scenery and an obstacle. Seeded, so the same seed draws the same rock. */
export function createRock(radius: number, seed: number): Group {
  const random = mulberry32(seed);
  const root = new Group();
  const rock = new DodecahedronGeometry(radius, 1);
  const p = rock.attributes['position'] as BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const k = 0.75 + random() * 0.45;
    p.setXYZ(i, p.getX(i) * k, Math.max(-radius * 0.3, p.getY(i) * k * 0.8), p.getZ(i) * k);
  }
  rock.computeVertexNormals();
  const mesh = new Mesh(rock, flat(PALETTE.rock));
  mesh.position.y = radius * 0.15;
  mesh.rotation.y = random() * Math.PI;
  root.add(mesh);
  const sand = new Mesh(new CylinderGeometry(radius * 1.25, radius * 1.45, 1.4, 9), flat(PALETTE.sand));
  sand.position.y = -0.35;
  root.add(sand);
  // A few palms on the bigger islets.
  if (radius > 6) {
    for (let i = 0; i < 2; i++) {
      root.add(createPalm(random, radius));
    }
  }
  return root;
}

function createPalm(random: () => number, radius: number): Group {
  const palm = new Group();
  const height = 4 + random() * 2;
  const trunk = new Mesh(new CylinderGeometry(0.15, 0.25, height, 5), flat('#7a5532'));
  trunk.position.y = height / 2;
  trunk.rotation.z = (random() - 0.5) * 0.4;
  palm.add(trunk);
  for (let i = 0; i < 5; i++) {
    const leaf = new Mesh(new ConeGeometry(0.5, 3, 4), flat('#3f7d3a'));
    leaf.position.y = height;
    leaf.rotation.set(Math.PI / 2.6, (i / 5) * Math.PI * 2, 0, 'YXZ');
    leaf.translateY(1.3);
    palm.add(leaf);
  }
  const angle = random() * Math.PI * 2;
  palm.position.set(Math.cos(angle) * radius * 0.7, radius * 0.45, Math.sin(angle) * radius * 0.7);
  return palm;
}

/** Ring that floats around the next gate's buoys. */
export function createGlow(): Mesh {
  const ring = new Mesh(
    new IcosahedronGeometry(1.6, 1),
    new MeshStandardMaterial({
      color: PALETTE.gold,
      emissive: PALETTE.gold,
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.35,
      flatShading: true,
    }),
  );
  return ring;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Foam particles: the wake behind the boat. A fixed pool, recycled. */
export class Wake {
  static readonly COUNT = 600;
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  private readonly positions = new Float32Array(Wake.COUNT * 3);
  private readonly life = new Float32Array(Wake.COUNT);
  private readonly velocity = new Float32Array(Wake.COUNT * 2);
  private readonly alpha = new Float32Array(Wake.COUNT);
  private readonly size = new Float32Array(Wake.COUNT);
  private cursor = 0;

  constructor() {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.positions, 3));
    geometry.setAttribute('alpha', new BufferAttribute(this.alpha, 1));
    geometry.setAttribute('size', new BufferAttribute(this.size, 1));
    const material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: { uColor: { value: new Color(PALETTE.foam) } },
      vertexShader: /* glsl */ `
        attribute float alpha;
        attribute float size;
        varying float vAlpha;
        void main() {
          vAlpha = alpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * (300.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          gl_FragColor = vec4(uColor, vAlpha * smoothstep(0.5, 0.15, d) * 0.5);
          #include <colorspace_fragment>
        }
      `,
    });
    this.points = new Points(geometry, material);
    this.points.frustumCulled = false;
  }

  emit(x: number, z: number, vx: number, vz: number, size: number): void {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % Wake.COUNT;
    this.positions[i * 3] = x;
    this.positions[i * 3 + 2] = z;
    this.velocity[i * 2] = vx;
    this.velocity[i * 2 + 1] = vz;
    this.life[i] = 1;
    this.size[i] = size;
  }

  update(dt: number, height: (x: number, z: number) => number): void {
    for (let i = 0; i < Wake.COUNT; i++) {
      if (this.life[i] <= 0) {
        this.alpha[i] = 0;
        continue;
      }
      this.life[i] -= dt / 2.6;
      const x = (this.positions[i * 3] += this.velocity[i * 2] * dt);
      const z = (this.positions[i * 3 + 2] += this.velocity[i * 2 + 1] * dt);
      this.velocity[i * 2] *= 1 - dt * 0.8;
      this.velocity[i * 2 + 1] *= 1 - dt * 0.8;
      this.positions[i * 3 + 1] = height(x, z) + 0.08;
      this.size[i] += dt * 0.8;
      this.alpha[i] = Math.max(0, this.life[i]);
    }
    const attributes = this.points.geometry.attributes;
    attributes['position'].needsUpdate = true;
    attributes['alpha'].needsUpdate = true;
    attributes['size'].needsUpdate = true;
  }
}
