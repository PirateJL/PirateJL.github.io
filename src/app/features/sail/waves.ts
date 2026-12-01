/**
 * Gerstner waves, shared by the sea shader (GPU) and the buoyancy system (CPU),
 * so that boats and buoys sit exactly on the water that is drawn.
 */
export interface Wave {
  /** Travel direction, in radians (0 = +z, π/2 = +x). */
  angle: number;
  /** Crest-to-crest distance, in metres. */
  wavelength: number;
  /** 0 to 1. The sum over all waves must stay below 1, or crests loop over themselves. */
  steepness: number;
}

const GRAVITY = 9.8;

export const WAVES: readonly Wave[] = [
  { angle: 0.35, wavelength: 42, steepness: 0.13 },
  { angle: -0.3, wavelength: 26, steepness: 0.11 },
  { angle: 0.95, wavelength: 15, steepness: 0.09 },
  { angle: -0.85, wavelength: 9, steepness: 0.07 },
];

/** Per wave: direction x, direction z, wavelength, steepness. The layout of the `uWaves` shader uniform. */
export function waveVectors(waves: readonly Wave[] = WAVES): [number, number, number, number][] {
  return waves.map((w) => [Math.sin(w.angle), Math.cos(w.angle), w.wavelength, w.steepness]);
}

const vectors = waveVectors();

/** Displacement of the sea surface point that rests at (x, z). Written into `out` to avoid allocations. */
export function displacement(
  x: number,
  z: number,
  time: number,
  out: { x: number; y: number; z: number },
): void {
  out.x = 0;
  out.y = 0;
  out.z = 0;
  for (const [dx, dz, wavelength, steepness] of vectors) {
    const k = (2 * Math.PI) / wavelength;
    const c = Math.sqrt(GRAVITY / k);
    const a = steepness / k;
    const f = k * (dx * x + dz * z - c * time);
    const cos = Math.cos(f);
    out.x += dx * a * cos;
    out.z += dz * a * cos;
    out.y += a * Math.sin(f);
  }
}

const scratch = { x: 0, y: 0, z: 0 };

/**
 * Height of the sea at the world point (x, z). Gerstner waves also move points sideways, so this first
 * finds which rest point lands on (x, z), with a few fixed-point steps.
 */
export function seaHeight(x: number, z: number, time: number): number {
  let qx = x;
  let qz = z;
  for (let i = 0; i < 3; i++) {
    displacement(qx, qz, time, scratch);
    qx = x - scratch.x;
    qz = z - scratch.z;
  }
  displacement(qx, qz, time, scratch);
  return scratch.y;
}

/** GLSL version of `displacement`, for the sea vertex shader. */
export const WAVES_GLSL = /* glsl */ `
  uniform vec4 uWaves[${WAVES.length}];
  vec3 gerstner(vec2 p, float time) {
    vec3 d = vec3(0.0);
    for (int i = 0; i < ${WAVES.length}; i++) {
      vec4 w = uWaves[i];
      float k = 6.2831853 / w.z;
      float c = sqrt(${GRAVITY.toFixed(1)} / k);
      float a = w.w / k;
      float f = k * (dot(w.xy, p) - c * time);
      d.x += w.x * a * cos(f);
      d.z += w.y * a * cos(f);
      d.y += a * sin(f);
    }
    return d;
  }
`;
