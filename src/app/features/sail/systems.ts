import type { WorldApi } from 'archetype-ecs-lib';

import {
  Bump,
  Clock,
  Controls,
  Feedback,
  Floats,
  Gate,
  GatePassed,
  Gust,
  Hull,
  Obstacle,
  Player,
  Pose,
  Race,
  Rudder,
  Sail,
  Transform,
  Velocity,
  Wind,
  type SailState,
} from './ecs';
import { seaHeight } from './waves';

// Simulation systems: plain data in, plain data out. No three.js here.

const TAU = Math.PI * 2;
/** Below this angle off the wind (about 34°), the sail cannot draw: the boat is "in irons". */
export const NO_GO = 0.6;
/** Radius of the sailing area, in metres. */
export const SEA_RADIUS = 420;

/** Angle from `a` to `b`, wrapped to [-π, π]. */
export function angleDiff(a: number, b: number): number {
  return ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent smoothing toward a target. */
const approach = (value: number, target: number, rate: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-rate * dt));

/**
 * Drive from the wind at `offWind` radians from the wind (0 = straight into it, π = straight downwind).
 * Close-hauled (45°) gives about 70% of the best speed, a beam reach 100%, a run about 70%.
 */
export function polar(offWind: number): number {
  if (offWind <= NO_GO) return 0;
  const rise = 1 - Math.exp(-(offWind - NO_GO) * 6);
  return rise * (0.88 + 0.12 * Math.sin(offWind)) * (1 - 0.3 * smoothstep(1.9, Math.PI, offWind));
}

/** Best sail trim at `offWind`: sheeted in when close-hauled, eased out when running. */
export function idealTrim(offWind: number): number {
  return clamp01((offWind - NO_GO) / (Math.PI - 0.35 - NO_GO));
}

/** How well the sail works at this trim, and why not. */
export function trimEfficiency(offWind: number, trim: number): { efficiency: number; state: SailState } {
  if (offWind < NO_GO) return { efficiency: 0, state: 'irons' };
  const diff = trim - idealTrim(offWind);
  if (diff > 0.1) return { efficiency: 1 - clamp01((diff - 0.1) * 2.6), state: 'luffing' };
  if (diff < -0.1) return { efficiency: 1 - 0.7 * clamp01((-diff - 0.1) * 2.4), state: 'stalled' };
  return { efficiency: 1, state: 'drawing' };
}

export function clockSystem(world: WorldApi, dt: number): void {
  world.requireResource(Clock).elapsed += dt;
}

/** The wind shifts slowly around its base direction and breathes in strength. */
export function windSystem(world: WorldApi, dt: number): void {
  const wind = world.requireResource(Wind);
  wind.time += dt;
  const t = wind.time;
  wind.from = wind.base + 0.22 * Math.sin(t * 0.045) + 0.1 * Math.sin(t * 0.13 + 1.7);
  wind.strength = 0.66 + 0.12 * Math.sin(t * 0.08 + 0.4) + 0.04 * Math.sin(t * 0.5);
}

/** Gusts drift downwind and fade. An expired gust comes back upwind of the player, so there is always one to chase. */
export function gustSystem(world: WorldApi, dt: number): void {
  const wind = world.requireResource(Wind);
  let px = 0;
  let pz = 0;
  world.queryEach<Transform>(Transform, { with: [Player] }, (_e, t) => {
    px = t.x;
    pz = t.z;
  });
  const downX = -Math.sin(wind.from);
  const downZ = -Math.cos(wind.from);
  let felt = wind.strength;
  world.queryEach<Transform, Gust>(Transform, Gust, (_e, t, gust) => {
    gust.age += dt;
    t.x += downX * 5 * dt;
    t.z += downZ * 5 * dt;
    const far = Math.hypot(t.x - px, t.z - pz) > 260;
    if (gust.age > gust.life || far) {
      // Respawn ahead of the player, somewhat upwind, so the player can sail into it.
      const side = (Math.random() - 0.5) * 2.4;
      const dist = 70 + Math.random() * 110;
      t.x = px - downX * dist + Math.cos(wind.from) * side * 60;
      t.z = pz - downZ * dist - Math.sin(wind.from) * side * 60;
      gust.age = 0;
      gust.life = 24 + Math.random() * 18;
      gust.radius = 24 + Math.random() * 22;
      gust.strength = 0.3 + Math.random() * 0.3;
    }
    felt += gust.strength * gustPresence(gust) * gustFalloff(t, gust, px, pz);
  });
  wind.felt = Math.min(1.25, felt);
}

/** 0 → 1 → 0 over the gust's life, so gusts fade in and out instead of popping. */
export function gustPresence(gust: Gust): number {
  return smoothstep(0, 4, gust.age) * (1 - smoothstep(gust.life - 5, gust.life, gust.age));
}

function gustFalloff(t: Transform, gust: Gust, x: number, z: number): number {
  return 1 - smoothstep(gust.radius * 0.45, gust.radius, Math.hypot(t.x - x, t.z - z));
}

/** Keys → rudder and sail trim. */
export function controlSystem(world: WorldApi, dt: number): void {
  const controls = world.requireResource(Controls);
  world.queryEach<Rudder, Sail>(Rudder, Sail, { with: [Player] }, (_e, rudder, sail) => {
    const steer = (controls.port ? 1 : 0) - (controls.starboard ? 1 : 0);
    rudder.angle = approach(rudder.angle, steer, steer === 0 ? 7 : 5, dt);
    const trim = (controls.easeOut ? 1 : 0) - (controls.trimIn ? 1 : 0);
    sail.trim = clamp01(sail.trim + trim * 0.55 * dt);
  });
}

/** Wind + sail → speed, boom angle and heel. */
export function sailingSystem(world: WorldApi, dt: number): void {
  const wind = world.requireResource(Wind);
  world.queryEach<Transform, Velocity, Sail, Hull, Pose>(
    Transform,
    Velocity,
    Sail,
    Hull,
    Pose,
    (_e, t, v, sail, hull, pose) => {
      const rel = angleDiff(t.heading, wind.from); // > 0: wind from port.
      const offWind = Math.abs(rel);
      const side = rel >= 0 ? 1 : -1; // Leeward side: the boom and the heel go there.
      const { efficiency, state } = trimEfficiency(offWind, sail.trim);
      sail.efficiency = efficiency;
      sail.state = state;

      const drive = wind.felt * polar(offWind) * efficiency;
      const target = drive * hull.maxSpeed;
      // Speed builds slowly and drops faster; in irons the boat stops quickly.
      // In irons the boat coasts, so a quick tack carries it through the wind.
      const rate = target > v.speed ? 0.55 : state === 'irons' ? 0.3 : 0.4;
      v.speed = approach(v.speed, target, rate, dt);

      // The boom goes as far out as the trim allows, but never past the wind.
      const maxBoom = 0.12 + sail.trim * 1.25;
      const windBoom = Math.max(0.05, Math.PI - offWind);
      sail.boom = approach(sail.boom, side * Math.min(maxBoom, windBoom), 4, dt);

      // Heel: most on a tight sail across the wind.
      const sideForce =
        wind.felt * Math.sin(offWind) * (state === 'irons' ? 0.1 : 1) * (1.1 - sail.trim * 0.8);
      pose.heel = approach(pose.heel, side * Math.min(0.42, sideForce * 0.42), 2.2, dt);
    },
  );
}

/** Rudder → heading. A boat turns better when it moves, but can always turn a little. */
export function steeringSystem(world: WorldApi, dt: number): void {
  world.queryEach<Transform, Velocity, Rudder, Hull>(
    Transform,
    Velocity,
    Rudder,
    Hull,
    (_e, t, v, rudder, hull) => {
      const grip = 0.45 + 0.55 * clamp01(v.speed / (hull.maxSpeed * 0.5));
      t.heading += rudder.angle * hull.maxTurn * grip * dt;
      // Turning bleeds a little speed.
      v.speed *= 1 - Math.abs(rudder.angle) * 0.06 * dt;
    },
  );
}

/** Last position of each moving entity, for gate crossing tests. */
const previous = new Map<number, { x: number; z: number }>();

export function integrateSystem(world: WorldApi, dt: number): void {
  world.queryEach<Transform, Velocity>(Transform, Velocity, (e, t, v) => {
    const last = previous.get(e.id) ?? { x: t.x, z: t.z };
    last.x = t.x;
    last.z = t.z;
    previous.set(e.id, last);
    t.x += Math.sin(t.heading) * v.speed * dt;
    t.z += Math.cos(t.heading) * v.speed * dt;
    const r = Math.hypot(t.x, t.z);
    if (r > SEA_RADIUS) {
      t.x *= SEA_RADIUS / r;
      t.z *= SEA_RADIUS / r;
      v.speed *= 0.9;
    }
  });
}

/** Sample the sea at the bow, stern and both sides: height, pitch and roll. */
export function buoyancySystem(world: WorldApi, dt: number): void {
  const time = world.requireResource(Clock).elapsed;
  world.queryEach<Transform, Floats, Pose>(Transform, Floats, Pose, (_e, t, floats, pose) => {
    const fx = Math.sin(t.heading);
    const fz = Math.cos(t.heading);
    const half = floats.length / 2;
    const beam = floats.beam / 2;
    const bow = seaHeight(t.x + fx * half, t.z + fz * half, time);
    const stern = seaHeight(t.x - fx * half, t.z - fz * half, time);
    // Port is +x when the heading is 0: the left-hand normal of (fx, fz) is (fz, -fx).
    const port = seaHeight(t.x + fz * beam, t.z - fx * beam, time);
    const starboard = seaHeight(t.x - fz * beam, t.z + fx * beam, time);
    const centre = (bow + stern + port + starboard) / 4;
    pose.y = approach(pose.y, centre - floats.draft, 10, dt);
    pose.pitch = approach(pose.pitch, Math.atan2(bow - stern, floats.length), 8, dt);
    pose.roll = approach(pose.roll, Math.atan2(port - starboard, floats.beam), 8, dt);
  });
}

/** The player bounces off buoys and rocks, and loses speed. */
export function collisionSystem(world: WorldApi): void {
  const obstacles: { t: Transform; r: number }[] = [];
  world.queryEach<Transform, Obstacle>(Transform, Obstacle, (_e, t, o) => obstacles.push({ t, r: o.radius }));
  world.queryEach<Transform, Velocity, Hull>(
    Transform,
    Velocity,
    Hull,
    { with: [Player] },
    (_e, t, v, hull) => {
      for (const o of obstacles) {
        const dx = t.x - o.t.x;
        const dz = t.z - o.t.z;
        const dist = Math.hypot(dx, dz);
        const min = o.r + hull.radius;
        if (dist >= min || dist === 0) continue;
        // Push out along the contact normal; the faster the hit, the more speed is lost.
        t.x = o.t.x + (dx / dist) * min;
        t.z = o.t.z + (dz / dist) * min;
        const towards = -(Math.sin(t.heading) * dx + Math.cos(t.heading) * dz) / dist;
        if (towards > 0.1) {
          world.emit(Bump, new Bump(v.speed * towards));
          v.speed *= 1 - 0.75 * towards;
        }
      }
    },
  );
}

/** Did the player cross the line between the next gate's two buoys? */
export function gateSystem(world: WorldApi): void {
  const race = world.requireResource(Race);
  if (race.finished) return;
  let gate: Gate | undefined;
  world.queryEach<Gate>(Gate, (_e, g) => {
    if (g.index === race.next) gate = g;
  });
  if (!gate) return;
  const g = gate;
  world.queryEach<Transform>(Transform, { with: [Player] }, (e, t) => {
    const last = previous.get(e.id);
    if (last && segmentsCross(last.x, last.z, t.x, t.z, g.ax, g.az, g.bx, g.bz)) {
      world.emit(GatePassed, new GatePassed(g.index));
    }
  });
}

function segmentsCross(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number,
): boolean {
  const cross = (px: number, pz: number, qx: number, qz: number, rx: number, rz: number) =>
    (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
  const d1 = cross(cx, cz, dx, dz, ax, az);
  const d2 = cross(cx, cz, dx, dz, bx, bz);
  const d3 = cross(ax, az, bx, bz, cx, cz);
  const d4 = cross(ax, az, bx, bz, dx, dz);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

/**
 * Events → game state. The start gate starts the clock, the last gate stops it.
 * Runs in the phase right after "sim": events are readable for one phase only.
 */
export function raceSystem(world: WorldApi, dt: number): void {
  const race = world.requireResource(Race);
  const feedback = world.requireResource(Feedback);
  feedback.shake = Math.max(0, feedback.shake - dt * 2.5);
  feedback.gateFlash = Math.max(0, feedback.gateFlash - dt);
  world.drainEvents(Bump, (ev) => (feedback.shake = Math.min(1, feedback.shake + ev.impact / 8)));
  if (race.running) race.time += dt;
  world.drainEvents(GatePassed, (ev) => {
    if (ev.index !== race.next) return;
    feedback.gateFlash = 1;
    if (ev.index === 0) {
      race.running = true;
      race.time = 0;
    }
    race.next++;
    if (race.next >= race.gates) {
      race.running = false;
      race.finished = true;
      if (race.best === null || race.time < race.best) race.best = race.time;
    }
  });
}

/** Clears the gate crossing memory, for a new world or a restart. */
export function resetTracking(): void {
  previous.clear();
}
