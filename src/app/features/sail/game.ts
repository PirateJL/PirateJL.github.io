import { Schedule, World, type SystemFn, type WorldApi } from 'archetype-ecs-lib';
import {
  CylinderGeometry,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Points,
  type Material,
  type Object3D,
  type Vector4,
} from 'three';

import {
  Clock,
  Controls,
  Feedback,
  Floats,
  Gate,
  GateBuoy,
  Gust,
  Hull,
  MeshRef,
  Obstacle,
  Player,
  Pose,
  Race,
  Rig,
  Rudder,
  Sail,
  Transform,
  Velocity,
  Wind,
  type SailState,
} from './ecs';
import {
  PALETTE,
  MAX_GUSTS,
  SEA_CELL,
  Wake,
  createBoat,
  createBuoy,
  createRock,
  createView,
  mulberry32,
} from './scene';
import {
  angleDiff,
  buoyancySystem,
  clockSystem,
  collisionSystem,
  controlSystem,
  gateSystem,
  gustPresence,
  gustSystem,
  integrateSystem,
  raceSystem,
  resetTracking,
  sailingSystem,
  steeringSystem,
  windSystem,
} from './systems';
import { seaHeight } from './waves';

/** What the HUD shows. Angles are in degrees, positive to port (left of the bow). */
export interface HudState {
  windAngle: number;
  windKnots: number;
  gust: boolean;
  knots: number;
  trim: number;
  sail: SailState;
  gate: number;
  gates: number;
  gateAngle: number;
  gateDistance: number;
  time: number;
  running: boolean;
  finished: boolean;
  best: number | null;
  /** True for a second after a gate is passed. */
  gateFlash: boolean;
}

export type Control = keyof Controls;

export interface GameHandle {
  press(control: Control, down: boolean): void;
  pause(): void;
  resume(): void;
  restart(): void;
  destroy(): void;
}

export interface GameOptions {
  onHud(state: HudState): void;
  onPausedChange(paused: boolean): void;
}

const PHASES = ['input', 'sim', 'rules', 'render'];
// No dot in the name: the translation test reads dotted single-quoted strings as keys.
const BEST_KEY = 'sailBestTime';
/** Where the wind comes from at the start. The course is laid out around it. */
const WIND_BASE = 0.5;
/** Course, in (upwind, crosswind) metres from the start: a reach, a beat, a reach, a run, then home. */
const COURSE: [number, number][] = [
  [8, 62],
  [150, 40],
  [120, -88],
  [-18, -64],
  [-6, 16],
];
const GATE_WIDTH = 22;

const KEYS: Record<string, Control> = {
  ArrowLeft: 'port',
  KeyA: 'port', // Physical key: Q on AZERTY keyboards.
  ArrowRight: 'starboard',
  KeyD: 'starboard',
  ArrowUp: 'trimIn',
  KeyW: 'trimIn', // Z on AZERTY.
  ArrowDown: 'easeOut',
  KeyS: 'easeOut',
};

export function createGame(canvas: HTMLCanvasElement, stage: HTMLElement, options: GameOptions): GameHandle {
  const view = createView(canvas);
  const world = new World();
  const schedule = new Schedule();

  const wind = new Wind();
  wind.base = WIND_BASE;
  wind.from = WIND_BASE;
  world.setResource(Wind, wind);
  world.setResource(Controls, new Controls());
  world.setResource(Clock, new Clock());
  world.setResource(Feedback, new Feedback());
  const race = new Race();
  race.gates = COURSE.length;
  race.best = readBest();
  world.setResource(Race, race);

  // ---------- Course frame: upwind axis (u) and crosswind axis (v) ----------
  const ux = Math.sin(WIND_BASE);
  const uz = Math.cos(WIND_BASE);
  const vx = Math.cos(WIND_BASE);
  const vz = -Math.sin(WIND_BASE);
  const at = ([u, v]: [number, number]) => ({ x: u * ux + v * vx, z: u * uz + v * vz });
  const startHeading = WIND_BASE + Math.PI / 2; // Beam reach toward the first gate.

  // ---------- Player ----------
  const boat = createBoat();
  view.scene.add(boat.root);
  const player = world.spawnWith(
    [Transform, new Transform(0, 0, startHeading)],
    [Velocity, new Velocity()],
    [Sail, new Sail()],
    [Rudder, new Rudder()],
    [Hull, new Hull()],
    [Floats, new Floats(5.2, 2, 0.12)],
    [Pose, new Pose()],
    [Player, new Player()],
    [MeshRef, new MeshRef(boat.root)],
    [Rig, new Rig(boat.boom, boat.sail, boat.pennant)],
  );

  // ---------- Gates ----------
  const buoyBodies: { gate: number; body: Mesh<CylinderGeometry, MeshStandardMaterial>; flag: Mesh }[] = [];
  const points = COURSE.map(at);
  const legs: { ax: number; az: number; bx: number; bz: number }[] = [];
  const gateEnds: { ax: number; az: number; bx: number; bz: number }[] = [];
  points.forEach((p, i) => {
    const prev = i === 0 ? { x: 0, z: 0 } : points[i - 1];
    legs.push({ ax: prev.x, az: prev.z, bx: p.x, bz: p.z });
    const len = Math.hypot(p.x - prev.x, p.z - prev.z);
    // The gate line is square to the leg.
    const nx = -(p.z - prev.z) / len;
    const nz = (p.x - prev.x) / len;
    const half = GATE_WIDTH / 2;
    const a = { x: p.x + nx * half, z: p.z + nz * half };
    const b = { x: p.x - nx * half, z: p.z - nz * half };
    world.spawnWith([Gate, new Gate(i, a.x, a.z, b.x, b.z)]);
    gateEnds.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z });
    for (const end of [a, b]) {
      const buoy = createBuoy();
      view.scene.add(buoy.root);
      buoyBodies.push({ gate: i, body: buoy.body, flag: buoy.flag });
      world.spawnWith(
        [Transform, new Transform(end.x, end.z, Math.random() * 6)],
        [Floats, new Floats(1.3, 1.3, 0.35)],
        [Pose, new Pose()],
        [Obstacle, new Obstacle(0.8)],
        [GateBuoy, new GateBuoy(i)],
        [MeshRef, new MeshRef(buoy.root)],
      );
    }
  });

  // A gold beam over the next gate, visible from far away (no fog).
  const beacon = new Mesh(
    new CylinderGeometry(0.35, 1.1, 60, 10, 1, true),
    new MeshBasicMaterial({
      color: PALETTE.gold,
      transparent: true,
      opacity: 0.28,
      fog: false,
      depthWrite: false,
    }),
  );
  view.scene.add(beacon);

  // A line of small gold floats between the next gate's buoys: the line to cross.
  const floatGeometry = new IcosahedronGeometry(0.3, 0);
  const floatMaterial = new MeshStandardMaterial({
    color: PALETTE.gold,
    emissive: PALETTE.gold,
    emissiveIntensity: 0.4,
    flatShading: true,
  });
  const lineFloats = Array.from({ length: 11 }, () => {
    const float = new Mesh(floatGeometry, floatMaterial);
    view.scene.add(float);
    return float;
  });

  // ---------- Rocks: seeded, kept away from the course legs ----------
  const random = mulberry32(7);
  let placed = 0;
  for (let tries = 0; tries < 400 && placed < 22; tries++) {
    const r = 2.5 + random() * 7.5;
    const angle = random() * Math.PI * 2;
    const dist = 45 + Math.sqrt(random()) * 340;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (legs.some((leg) => distanceToSegment(x, z, leg) < r + 16)) continue;
    const rock = createRock(r, 100 + placed);
    rock.position.set(x, 0, z);
    view.scene.add(rock);
    world.spawnWith([Transform, new Transform(x, z, 0)], [Obstacle, new Obstacle(r * 1.15)]);
    placed++;
  }

  // ---------- Gusts ----------
  for (let i = 0; i < MAX_GUSTS; i++) {
    const p = at([40 + i * 45, (i % 2 ? 1 : -1) * 30 + i * 10]);
    world.spawnWith([Transform, new Transform(p.x, p.z, 0)], [Gust, new Gust(30, 0.4, 2 + i * 6, 30)]);
  }

  const wake = new Wake();
  view.scene.add(wake.points);

  // ---------- Render systems (three.js side) ----------
  function syncMeshes(w: WorldApi): void {
    w.queryEach<Transform, Pose, MeshRef>(Transform, Pose, MeshRef, (_e, t, pose, ref) => {
      ref.object.position.set(t.x, pose.y, t.z);
      ref.object.rotation.set(-pose.pitch, t.heading, pose.roll + pose.heel, 'YXZ');
    });
  }

  function rigSystem(w: WorldApi): void {
    const time = w.requireResource(Clock).elapsed;
    const windNow = w.requireResource(Wind);
    w.queryEach<Transform, Sail, Rig>(Transform, Sail, Rig, (_e, t, sail, rig) => {
      rig.boom.rotation.y = sail.boom;
      // Camber to leeward; a luffing sail flaps, a boat in irons shakes.
      const side = sail.boom >= 0 ? -1 : 1;
      const flap = sail.state === 'luffing' || sail.state === 'irons' ? Math.sin(time * 22) * 0.35 : 0;
      const camber = sail.state === 'irons' ? 0.15 : 0.35 + sail.efficiency * 0.75;
      rig.sail.scale.x = side * (camber + flap);
      // The pennant points downwind, and flutters. Its flag extends along -z, so the rotation is the
      // wind's own angle from the bow: -z then points the opposite way, downwind.
      rig.pennant.rotation.y = angleDiff(t.heading, windNow.from) + Math.sin(time * 9) * 0.12;
    });
  }

  function gateLights(w: WorldApi): void {
    const r = w.requireResource(Race);
    const time = w.requireResource(Clock).elapsed;
    for (const { gate, body, flag } of buoyBodies) {
      const next = gate === r.next && !r.finished;
      const done = gate < r.next;
      const material = body.material;
      material.color.set(next ? PALETTE.gold : done ? PALETTE.foam : PALETTE.red);
      material.emissive.set(next ? PALETTE.gold : '#000000');
      material.emissiveIntensity = next ? 0.35 + 0.25 * Math.sin(time * 4) : 0;
      (flag.material as MeshStandardMaterial).color.set(next ? PALETTE.gold : PALETTE.red);
    }
    const target = points[r.next];
    const ends = gateEnds[r.next];
    const show = !!target && !!ends && !r.finished;
    beacon.visible = show;
    lineFloats.forEach((float) => (float.visible = show));
    if (!show) return;
    beacon.position.set(target.x, 28, target.z);
    // The beam fades out when the boat is close, so it never hides the gate.
    const t = w.get(player, Transform);
    const dist = t ? Math.hypot(target.x - t.x, target.z - t.z) : 100;
    beacon.material.opacity = 0.3 * Math.min(1, Math.max(0, (dist - 20) / 60));
    lineFloats.forEach((float, k) => {
      const f = (k + 1) / (lineFloats.length + 1);
      const x = ends.ax + (ends.bx - ends.ax) * f;
      const z = ends.az + (ends.bz - ends.az) * f;
      float.position.set(x, seaHeight(x, z, time) + 0.12, z);
    });
  }

  const gustUniforms = view.sea.material.uniforms['uGusts'].value as Vector4[];
  function seaSystem(w: WorldApi): void {
    const time = w.requireResource(Clock).elapsed;
    view.sea.material.uniforms['uTime'].value = time;
    let i = 0;
    w.queryEach<Transform, Gust>(Transform, Gust, (_e, t, gust) => {
      if (i < MAX_GUSTS) gustUniforms[i++].set(t.x, t.z, gust.radius, gustPresence(gust));
    });
    // The sea patch follows the boat in whole cells, so its triangles do not slide over the waves.
    const t = w.get(player, Transform);
    if (t)
      view.sea.position.set(Math.round(t.x / SEA_CELL) * SEA_CELL, 0, Math.round(t.z / SEA_CELL) * SEA_CELL);
  }

  let wakeTimer = 0;
  function wakeSystem(w: WorldApi, dt: number): void {
    const time = w.requireResource(Clock).elapsed;
    const t = w.get(player, Transform);
    const v = w.get(player, Velocity);
    if (t && v && v.speed > 2.5) {
      wakeTimer += dt * v.speed * 2.2;
      const fx = Math.sin(t.heading);
      const fz = Math.cos(t.heading);
      while (wakeTimer > 1) {
        wakeTimer--;
        for (const s of [1, -1]) {
          // Stern corners, drifting outward; bow spray at speed.
          const px = t.x - fx * 2.6 + fz * s * 0.7;
          const pz = t.z - fz * 2.6 - fx * s * 0.7;
          wake.emit(px, pz, fz * s * 0.5, -fx * s * 0.5, 0.45);
          if (v.speed > 6)
            wake.emit(
              t.x + fx * 2.2 + fz * s * 0.45,
              t.z + fz * 2.2 - fx * s * 0.45,
              fz * s * 1.6,
              -fx * s * 1.6,
              0.35,
            );
        }
      }
    }
    wake.update(dt, (x, z) => seaHeight(x, z, time));
  }

  let camReady = false;
  const cam = { x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0 };
  function cameraSystem(w: WorldApi, dt: number): void {
    const t = w.get(player, Transform);
    const v = w.get(player, Velocity);
    const pose = w.get(player, Pose);
    const hull = w.get(player, Hull);
    if (!t || !v || !pose || !hull) return;
    const fx = Math.sin(t.heading);
    const fz = Math.cos(t.heading);
    const pace = v.speed / hull.maxSpeed;
    // Portrait screens see less to the sides: pull the camera back and up.
    const portrait = view.camera.aspect < 1 ? 1.4 : 1;
    const back = (11.5 + pace * 3) * portrait;
    const target = { x: t.x - fx * back, y: (4.6 + pace * 0.6) * portrait, z: t.z - fz * back };
    const look = { x: t.x + fx * 8, y: pose.y + 2.2, z: t.z + fz * 8 };
    const k = camReady ? 1 - Math.exp(-3 * dt) : 1;
    camReady = true;
    cam.x += (target.x - cam.x) * k;
    cam.y += (target.y - cam.y) * k;
    cam.z += (target.z - cam.z) * k;
    cam.lx += (look.x - cam.lx) * k;
    cam.ly += (look.y - cam.ly) * k;
    cam.lz += (look.z - cam.lz) * k;
    const shake = w.requireResource(Feedback).shake;
    const jitter = () => (Math.random() - 0.5) * shake * 0.9;
    view.camera.position.set(cam.x + jitter(), cam.y + jitter(), cam.z + jitter());
    view.camera.lookAt(cam.lx, cam.ly, cam.lz);
    const fov = (55 + pace * 9) * (portrait > 1 ? 1.15 : 1);
    if (Math.abs(view.camera.fov - fov) > 0.05) {
      view.camera.fov = fov;
      view.camera.updateProjectionMatrix();
    }
    view.sky.position.copy(view.camera.position);
  }

  function drawSystem(): void {
    view.renderer.render(view.scene, view.camera);
  }

  let hudTimer = 0;
  let lastGate = -1;
  let lastFinished = false;
  function hudSystem(w: WorldApi, dt: number): void {
    const r = w.requireResource(Race);
    hudTimer -= dt;
    const changed = r.next !== lastGate || r.finished !== lastFinished;
    if (hudTimer > 0 && !changed) return;
    hudTimer = 0.1;
    if (r.finished && !lastFinished) writeBest(r.best);
    lastGate = r.next;
    lastFinished = r.finished;
    const t = w.get(player, Transform);
    const v = w.get(player, Velocity);
    const sail = w.get(player, Sail);
    const windNow = w.requireResource(Wind);
    if (!t || !v || !sail) return;
    const target = points[Math.min(r.next, points.length - 1)];
    const toGate = Math.atan2(target.x - t.x, target.z - t.z);
    options.onHud({
      windAngle: deg(angleDiff(t.heading, windNow.from)),
      windKnots: Math.round(windNow.felt * 22),
      gust: windNow.felt - windNow.strength > 0.12,
      knots: v.speed * 1.944,
      trim: sail.trim,
      sail: sail.state,
      gate: r.next,
      gates: r.gates,
      gateAngle: deg(angleDiff(t.heading, toGate)),
      gateDistance: Math.hypot(target.x - t.x, target.z - t.z),
      time: r.time,
      running: r.running,
      finished: r.finished,
      best: r.best,
      gateFlash: w.requireResource(Feedback).gateFlash > 0,
    });
  }

  // Phases run in this order; within a phase, systems run in the order they are added.
  const systems: [string, SystemFn][] = [
    ['input', controlSystem],
    ['sim', clockSystem],
    ['sim', windSystem],
    ['sim', gustSystem],
    ['sim', sailingSystem],
    ['sim', steeringSystem],
    ['sim', integrateSystem],
    ['sim', collisionSystem],
    ['sim', gateSystem],
    ['sim', buoyancySystem],
    ['rules', raceSystem],
    ['render', syncMeshes],
    ['render', rigSystem],
    ['render', gateLights],
    ['render', seaSystem],
    ['render', wakeSystem],
    ['render', cameraSystem],
    ['render', drawSystem],
    ['render', hudSystem],
  ];
  for (const [phase, system] of systems) schedule.add(world, phase, system);

  // ---------- Size ----------
  const resize = () => {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    view.renderer.setSize(width, height, false);
    view.camera.aspect = width / height;
    view.camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();

  // ---------- Input ----------
  const controls = world.requireResource(Controls);
  const press = (control: Control, down: boolean) => (controls[control] = down);
  const releaseAll = () => {
    controls.port = controls.starboard = controls.trimIn = controls.easeOut = false;
  };
  const onKey = (event: KeyboardEvent) => {
    const control = KEYS[event.code];
    if (control) {
      event.preventDefault();
      press(control, event.type === 'keydown');
    } else if (event.type === 'keydown' && (event.code === 'Escape' || event.code === 'KeyP')) {
      event.preventDefault();
      if (paused) resume();
      else pause();
    } else if (event.type === 'keydown' && event.code === 'KeyR' && race.finished) {
      restart();
    }
  };
  stage.addEventListener('keydown', onKey);
  stage.addEventListener('keyup', onKey);
  // Release held keys when the focus leaves the game (not when it moves to one of its own buttons).
  const onFocusOut = (event: FocusEvent) => {
    if (!(event.relatedTarget instanceof Node && stage.contains(event.relatedTarget))) releaseAll();
  };
  stage.addEventListener('focusout', onFocusOut);
  const onVisibility = () => {
    if (document.hidden) pause();
  };
  document.addEventListener('visibilitychange', onVisibility);

  // ---------- Loop ----------
  let frame = 0;
  let last = 0;
  let paused = false;
  const tick = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    schedule.run(world, dt, PHASES);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  function pause(): void {
    if (paused) return;
    paused = true;
    cancelAnimationFrame(frame);
    releaseAll();
    options.onPausedChange(true);
  }

  function resume(): void {
    if (!paused) return;
    paused = false;
    last = 0;
    frame = requestAnimationFrame(tick);
    options.onPausedChange(false);
  }

  function restart(): void {
    const t = world.get(player, Transform);
    const v = world.get(player, Velocity);
    const sail = world.get(player, Sail);
    if (t && v && sail) {
      t.x = 0;
      t.z = 0;
      t.heading = startHeading;
      v.speed = 0;
      sail.trim = 0.45;
    }
    race.next = 0;
    race.time = 0;
    race.running = false;
    race.finished = false;
    resetTracking();
    camReady = false;
    lastGate = -1;
    resume();
  }

  return {
    press,
    pause,
    resume,
    restart,
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      stage.removeEventListener('keydown', onKey);
      stage.removeEventListener('keyup', onKey);
      stage.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('visibilitychange', onVisibility);
      view.scene.traverse((object: Object3D) => {
        if (object instanceof Mesh || object instanceof Points) {
          object.geometry.dispose();
          const materials: Material[] = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((m) => m.dispose());
        }
      });
      view.renderer.dispose();
      world.destroy();
      resetTracking();
    },
  };
}

const deg = (radians: number) => (radians * 180) / Math.PI;

function distanceToSegment(
  x: number,
  z: number,
  s: { ax: number; az: number; bx: number; bz: number },
): number {
  const dx = s.bx - s.ax;
  const dz = s.bz - s.az;
  const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - (s.ax + t * dx), z - (s.az + t * dz));
}

function readBest(): number | null {
  try {
    const value = Number(localStorage.getItem(BEST_KEY));
    return value > 0 ? value : null;
  } catch {
    return null;
  }
}

function writeBest(best: number | null): void {
  if (best === null) return;
  try {
    localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Storage blocked: the best time lives for this visit only.
  }
}
