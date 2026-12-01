import type { Mesh, Object3D } from 'three';

// Components, resources and events of the sailing game. The simulation reads and writes plain data;
// only the render systems touch three.js objects (through MeshRef and Rig).

// ---------- Components ----------

/** Position on the sea plane and heading, in radians (0 = +z, π/2 = +x). */
export class Transform {
  constructor(
    public x = 0,
    public z = 0,
    public heading = 0,
  ) {}
}

/** Forward speed, in metres per second. */
export class Velocity {
  speed = 0;
}

export type SailState = 'irons' | 'luffing' | 'stalled' | 'drawing';

/** `trim`: 0 = sheeted in (close-hauled), 1 = eased out (running). The other fields are outputs. */
export class Sail {
  trim = 0.45;
  /** Boom angle from the centre line, positive to starboard. */
  boom = 0;
  /** 0 to 1: how much of the wind the sail turns into drive. */
  efficiency = 0;
  state: SailState = 'drawing';
}

export class Rudder {
  /** -1 (hard to starboard) to 1 (hard to port). */
  angle = 0;
}

export class Hull {
  maxSpeed = 11;
  /** Maximum turn rate at full speed, in radians per second. */
  maxTurn = 1.15;
  radius = 2.6;
}

/** Floats on the waves: sample points for height, pitch and roll. */
export class Floats {
  constructor(
    public length = 5,
    public beam = 2,
    /** How deep it sits: the origin goes this far below the sea surface. */
    public draft = 0.15,
  ) {}
}

/** Output of the buoyancy and sailing systems, read by the renderer. */
export class Pose {
  y = 0;
  pitch = 0;
  roll = 0;
  /** Lean from the wind on the sail, added to `roll`. */
  heel = 0;
}

/** Something the boat bumps into. */
export class Obstacle {
  constructor(public radius = 1) {}
}

/** A gate of the course: the boat must sail between its two buoys. */
export class Gate {
  constructor(
    public index: number,
    public ax: number,
    public az: number,
    public bx: number,
    public bz: number,
  ) {}
}

/** A gust: a patch of stronger wind that drifts downwind. Seen on the water as dark ripples. */
export class Gust {
  constructor(
    public radius = 30,
    public strength = 0.45,
    public age = 0,
    public life = 30,
  ) {}
}

export class Player {}

export class MeshRef {
  constructor(public object: Object3D) {}
}

/** The moving parts of a boat model. */
export class Rig {
  constructor(
    public boom: Object3D,
    public sail: Mesh,
    public pennant: Object3D,
  ) {}
}

/** Marks a gate buoy so the renderer can light up the next gate. */
export class GateBuoy {
  constructor(public gate: number) {}
}

// ---------- Resources ----------

export class Wind {
  /** Direction the wind comes from, in radians. */
  from = 0;
  /** Base direction: the wind shifts around it. */
  base = 0;
  /** 0 to 1, without gusts. */
  strength = 0.7;
  /** Strength felt by the player, with gusts. */
  felt = 0.7;
  time = 0;
}

/** Keys and buttons held down. Filled by the DOM listeners in game.ts. */
export class Controls {
  port = false;
  starboard = false;
  trimIn = false;
  easeOut = false;
}

export class Clock {
  elapsed = 0;
}

export class Race {
  /** Index of the next gate to pass. */
  next = 0;
  gates = 0;
  /** Race time, counted from the start gate (gate 0). */
  time = 0;
  running = false;
  finished = false;
  best: number | null = null;
}

/** One-off feedback for the renderer: camera shake after a bump, a flash when a gate is passed. */
export class Feedback {
  shake = 0;
  gateFlash = 0;
}

// ---------- Events ----------

export class GatePassed {
  constructor(public index: number) {}
}

export class Bump {
  constructor(public impact: number) {}
}
