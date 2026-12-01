import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

import { Language, injectT } from '../core/language';
import { Motion } from '../core/motion';
import { profile, socials } from '../data/profile';
import { CompassRose } from '../shared/art/compass-rose';
import { Icon } from '../shared/icon';

/** Chart size, in SVG units. */
const W = 1000;
const H = 600;
const MAX_ZOOM = 4;
/** Zoom level when the chart sails to an island. */
const ISLAND_ZOOM = 2.2;

type Point = readonly [number, number];

interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where an island lies and how it looks. The shapes are generated from `seed`, so they never change. */
interface Isle {
  id: string;
  /** Translation key of the pirate name. */
  name: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  seed: number;
  /** Outline point where the pier starts (0 = east, then clockwise in steps of 36°). */
  port: number;
  /** A ring of sand around a lagoon. */
  atoll?: boolean;
  labelAbove?: boolean;
  /** Palm trees, relative to the island centre. */
  palms: Point[];
}

const ISLES: Isle[] = [
  {
    id: 'linkedin',
    name: 'contact.chart.islands.linkedin',
    x: 250,
    y: 175,
    rx: 100,
    ry: 62,
    seed: 3,
    port: 0,
    palms: [
      [-45, -8],
      [-20, 14],
    ],
  },
  {
    id: 'github',
    name: 'contact.chart.islands.github',
    x: 640,
    y: 150,
    rx: 110,
    ry: 70,
    seed: 11,
    port: 3,
    labelAbove: true,
    palms: [
      [40, -6],
      [58, 14],
      [-60, 6],
    ],
  },
  {
    id: 'codepen',
    name: 'contact.chart.islands.codepen',
    x: 805,
    y: 330,
    rx: 85,
    ry: 78,
    seed: 7,
    port: 5,
    atoll: true,
    palms: [
      [10, -62],
      [52, 38],
    ],
  },
  {
    id: 'instagram',
    name: 'contact.chart.islands.instagram',
    x: 610,
    y: 470,
    rx: 95,
    ry: 58,
    seed: 21,
    port: 7,
    palms: [
      [30, 4],
      [50, -14],
    ],
  },
  {
    id: 'email',
    name: 'contact.chart.islands.email',
    x: 300,
    y: 430,
    rx: 105,
    ry: 66,
    seed: 5,
    port: 0,
    palms: [
      [-40, -14],
      [-58, 10],
      [-18, 18],
    ],
  },
];

/** Envelope drawn as strokes in a 16×16 box, like the social icons. */
const ENVELOPE = 'M1.5 3.5h13v9h-13z M1.5 3.5l6.5 5 6.5-5';

const POINTS = 10;
const PIER = 34;
const SEAL_GAP = 28;

/** Small deterministic random generator (mulberry32): the same seed always draws the same island. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (n: number) => Math.round(n * 10) / 10;

/** Irregular closed outline around (0, 0): `count` points, evenly spaced in angle. */
function outline(rx: number, ry: number, seed: number, count = POINTS, wobble = 0.18): Point[] {
  const rand = random(seed);
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 2 * Math.PI;
    const k = 1 + (rand() * 2 - 1) * wobble;
    return [Math.cos(angle) * rx * k, Math.sin(angle) * ry * k] as const;
  });
}

/** Smooth closed path through the points (Catmull-Rom spline written as cubic Bézier curves). */
function smooth(points: Point[], scale = 1, [dx, dy]: Point = [0, 0]): string {
  const p = points.map(([x, y]) => [x * scale + dx, y * scale + dy] as const);
  const at = (i: number) => p[(i + p.length) % p.length];
  let d = `M${round(p[0][0])} ${round(p[0][1])}`;
  for (let i = 0; i < p.length; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${round(c1[0])} ${round(c1[1])} ${round(c2[0])} ${round(c2[1])} ${round(p2[0])} ${round(p2[1])}`;
  }
  return `${d}Z`;
}

/** Island drawing, in coordinates relative to the island centre. */
function draw(isle: Isle) {
  const coast = outline(isle.rx, isle.ry, isle.seed);
  const angle = (isle.port / POINTS) * 2 * Math.PI;
  const dir: Point = [Math.cos(angle), Math.sin(angle)];
  const shore = coast[isle.port];
  const along = (d: number): Point => [round(shore[0] + dir[0] * d), round(shore[1] + dir[1] * d)];
  const lagoon = isle.atoll ? smooth(outline(isle.rx * 0.55, isle.ry * 0.5, isle.seed + 2, 8)) : '';
  const labelY = isle.labelAbove ? -isle.ry - 44 : isle.ry + 38;
  const seal = along(PIER + SEAL_GAP);
  return {
    shoal: smooth(coast, 1.16),
    // An atoll is a ring: the lagoon is cut out of the land (even-odd fill).
    land: smooth(coast) + (isle.atoll ? ` ${lagoon}` : ''),
    lagoon,
    hills: isle.atoll
      ? ''
      : smooth(outline(isle.rx * 0.42, isle.ry * 0.38, isle.seed + 1, 7, 0.25), 1, [0, -6]),
    pier: [along(-6), along(PIER)] as const,
    flag: along(-14),
    seal,
    labelY,
    /** Island, seal and labels: what the chart frames when it sails to the island. */
    box: {
      x0: Math.min(-isle.rx * 1.2, seal[0] - 30, -90),
      x1: Math.max(isle.rx * 1.2, seal[0] + 30, 90),
      y0: Math.min(-isle.ry * 1.2, seal[1] - 30, labelY - 30),
      y1: Math.max(isle.ry * 1.2, seal[1] + 30, labelY + 30),
    },
  };
}

const DRAWINGS = new Map(ISLES.map((isle) => [isle.id, draw(isle)]));

const SHIP: Point = [165, 350];

/** Dashed route from the ship to every port, with gently curved legs. */
function route(points: Point[]): string {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const bend = i % 2 ? 0.2 : -0.2;
    const cx = (ax + bx) / 2 - (by - ay) * bend;
    const cy = (ay + by) / 2 + (bx - ax) * bend;
    d += ` Q${round(cx)} ${round(cy)} ${bx} ${by}`;
  }
  return d;
}

const absoluteSeal = (id: string): Point => {
  const isle = ISLES.find((i) => i.id === id)!;
  const [sx, sy] = DRAWINGS.get(id)!.seal;
  return [round(isle.x + sx), round(isle.y + sy)];
};

const ROUTE = route([SHIP, ...['linkedin', 'github', 'codepen', 'instagram', 'email'].map(absoluteSeal)]);

/** Wave marks scattered over open water (away from the islands, the ship and the kraken). */
const WAVES: Point[] = (() => {
  const rand = random(42);
  const clear: { x: number; y: number; rx: number; ry: number }[] = [
    ...ISLES.map((i) => ({ x: i.x, y: i.y + (i.labelAbove ? -20 : 20), rx: i.rx + 80, ry: i.ry + 70 })),
    { x: SHIP[0], y: SHIP[1] + 15, rx: 75, ry: 70 },
    { x: 470, y: 310, rx: 80, ry: 75 },
  ];
  const waves: Point[] = [];
  for (let tries = 0; waves.length < 26 && tries < 2000; tries++) {
    const x = 30 + rand() * (W - 60);
    const y = 30 + rand() * (H - 60);
    const free = clear.every((c) => ((x - c.x) / c.rx) ** 2 + ((y - c.y) / c.ry) ** 2 > 1);
    const spaced = waves.every(([wx, wy]) => Math.hypot(wx - x, wy - y) > 70);
    if (free && spaced) waves.push([round(x), round(y)]);
  }
  return waves;
})();

/** Rhumb lines, as on old portolan charts: 16 lines from the middle of the chart. */
const RHUMBS: Point[] = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * 2 * Math.PI;
  return [round(W / 2 + Math.cos(angle) * 1200), round(H / 2 + Math.sin(angle) * 1200)];
});

interface Port {
  isle: Isle;
  art: ReturnType<typeof draw>;
  island: string;
  name: string;
  handle: string;
  description: string;
  url: string;
  icon: string;
  /** The icon is drawn with strokes (envelope) instead of a fill. */
  stroked: boolean;
  external: boolean;
}

/**
 * Interactive sea chart of the "Find me" page: one island per profile, each with a port and a seal.
 * The pre-rendered SVG is a complete, static chart; once hydrated, it can be dragged and zoomed
 * (buttons, pinch, Ctrl + wheel, double click, keyboard), and picking an island sails to it and
 * opens its port card. The list of profiles below the chart stays the plain, accessible version.
 */
@Component({
  selector: 'section[app-sea-chart]',
  imports: [TranslatePipe, CompassRose, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'sea-chart', '[attr.aria-label]': 'label()' },
  templateUrl: './sea-chart.html',
})
export class SeaChart {
  protected readonly W = W;
  protected readonly H = H;
  protected readonly ship = SHIP;
  protected readonly route = ROUTE;
  protected readonly waves = WAVES;
  protected readonly rhumbs = RHUMBS;

  private readonly language = inject(Language);
  private readonly motion = inject(Motion);
  private readonly t = injectT();
  private readonly chart = viewChild.required<ElementRef<SVGSVGElement>>('chart');

  protected readonly label = computed(() => {
    this.language.current();
    return this.t('contact.chart.label');
  });

  /** Ports with their texts in the current language (the page is reused on a language switch). */
  protected readonly ports = computed<Port[]>(() => {
    this.language.current();
    const port = (isle: Isle, rest: Omit<Port, 'isle' | 'art' | 'island'>): Port => ({
      isle,
      art: DRAWINGS.get(isle.id)!,
      island: this.t(isle.name),
      ...rest,
    });
    return ISLES.map((isle) => {
      if (isle.id === 'email') {
        return port(isle, {
          name: this.t('contact.email'),
          handle: profile.email,
          description: this.t('contact.channels.email'),
          url: `mailto:${profile.email}`,
          icon: ENVELOPE,
          stroked: true,
          external: false,
        });
      }
      const social = socials.find((s) => s.name.toLowerCase() === isle.id)!;
      return port(isle, {
        name: social.name,
        handle: social.handle,
        description: this.t(social.description),
        url: social.url,
        icon: social.iconPath,
        stroked: false,
        external: true,
      });
    });
  });

  protected readonly view = signal<View>({ x: 0, y: 0, w: W, h: H });
  protected readonly viewBox = computed(() => {
    const { x, y, w, h } = this.view();
    return `${round(x)} ${round(y)} ${round(w)} ${round(h)}`;
  });
  protected readonly zoom = computed(() => W / this.view().w);
  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(
    () => this.ports().find((p) => p.isle.id === this.selectedId()) ?? null,
  );
  protected readonly dragging = signal(false);

  /** Pointers on the chart (one: drag, two: pinch), in screen pixels. */
  private readonly pointers = new Map<number, Point>();
  /** Distance moved since the last pointer down: a click after a drag does not pick an island. */
  private moved = 0;
  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopAnimation());
  }

  protected zoomBy(factor: number): void {
    const v = this.view();
    this.animateTo(this.zoomed(v, factor, v.x + v.w / 2, v.y + v.h / 2));
  }

  protected reset(): void {
    this.selectedId.set(null);
    this.animateTo({ x: 0, y: 0, w: W, h: H });
  }

  protected pick(port: Port, event?: Event): void {
    if (event?.type === 'click' && this.moved > 4) return;
    event?.preventDefault();
    this.selectedId.set(port.isle.id);
    const chart = this.chart().nativeElement;
    const ratio = chart.clientWidth / chart.clientHeight || W / H;
    // With "slice", a screen narrower than the chart shows only the middle of the view (and the reverse).
    const fx = Math.min(1, ratio / (W / H));
    const fy = Math.min(1, W / H / ratio);
    // On wide screens the port card covers the left of the chart: frame the island right of it.
    const wide = chart.clientWidth >= 720;
    const room = wide ? 0.56 : 0.9;
    const at = wide ? 0.68 : 0.5;
    const { x0, x1, y0, y1 } = port.art.box;
    const w = Math.max(W / ISLAND_ZOOM, (x1 - x0) / (fx * room), ((y1 - y0) * W) / H / (fy * 0.9));
    const h = (w * H) / W;
    const cx = port.isle.x + (x0 + x1) / 2;
    const cy = port.isle.y + (y0 + y1) / 2;
    this.animateTo(this.clamp(w, cx - w * (0.5 + (at - 0.5) * fx), cy - h / 2));
  }

  protected close(): void {
    this.selectedId.set(null);
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    this.stopAnimation();
    if (this.pointers.size === 0) this.moved = 0;
    this.pointers.set(event.pointerId, [event.clientX, event.clientY]);
  }

  protected onPointerMove(event: PointerEvent): void {
    const previous = this.pointers.get(event.pointerId);
    if (!previous) return;
    const next: Point = [event.clientX, event.clientY];
    const scale = this.pixelsPerUnit();
    if (this.pointers.size === 1) {
      this.moved += Math.hypot(next[0] - previous[0], next[1] - previous[1]);
      if (this.moved > 4) {
        if (!this.dragging()) {
          // Capture only once dragging: capturing on pointer down would steal the click from the island.
          this.chart().nativeElement.setPointerCapture(event.pointerId);
          this.dragging.set(true);
        }
        const v = this.view();
        this.view.set(
          this.clamp(v.w, v.x - (next[0] - previous[0]) / scale, v.y - (next[1] - previous[1]) / scale),
        );
      }
    } else {
      // Pinch: zoom around the middle of the two fingers, and follow it.
      const other = [...this.pointers.entries()].find(([id]) => id !== event.pointerId)![1];
      const before = Math.hypot(previous[0] - other[0], previous[1] - other[1]);
      const after = Math.hypot(next[0] - other[0], next[1] - other[1]);
      const middle = this.toChart((next[0] + other[0]) / 2, (next[1] + other[1]) / 2);
      this.moved += 10;
      if (before > 0) this.view.set(this.zoomed(this.view(), after / before, ...middle));
      const v = this.view();
      const shift = [(next[0] - previous[0]) / 2 / scale, (next[1] - previous[1]) / 2 / scale];
      this.view.set(this.clamp(v.w, v.x - shift[0], v.y - shift[1]));
    }
    this.pointers.set(event.pointerId, next);
  }

  protected onPointerUp(event: PointerEvent): void {
    this.pointers.delete(event.pointerId);
    if (this.pointers.size === 0) this.dragging.set(false);
  }

  /** Ctrl + wheel (and the trackpad pinch, which browsers send as Ctrl + wheel) zooms; the plain wheel scrolls the page. */
  protected onWheel(event: WheelEvent): void {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    this.stopAnimation();
    this.view.set(
      this.zoomed(
        this.view(),
        Math.exp(-event.deltaY * 0.0025),
        ...this.toChart(event.clientX, event.clientY),
      ),
    );
  }

  protected onDoubleClick(event: MouseEvent): void {
    this.animateTo(this.zoomed(this.view(), 2, ...this.toChart(event.clientX, event.clientY)));
  }

  protected onKey(event: KeyboardEvent): void {
    const v = this.view();
    const step = v.w / 8;
    switch (event.key) {
      case '+':
      case '=':
        this.zoomBy(1.5);
        break;
      case '-':
      case '_':
        this.zoomBy(1 / 1.5);
        break;
      case '0':
        this.reset();
        break;
      case 'ArrowLeft':
        this.animateTo(this.clamp(v.w, v.x - step, v.y));
        break;
      case 'ArrowRight':
        this.animateTo(this.clamp(v.w, v.x + step, v.y));
        break;
      case 'ArrowUp':
        this.animateTo(this.clamp(v.w, v.x, v.y - step));
        break;
      case 'ArrowDown':
        this.animateTo(this.clamp(v.w, v.x, v.y + step));
        break;
      case 'Escape':
        if (!this.selectedId()) return;
        this.close();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  /** Keeps the view inside the chart, between the whole chart and the maximum zoom. */
  private clamp(width: number, x: number, y: number): View {
    const w = Math.min(W, Math.max(W / MAX_ZOOM, width));
    const h = (w * H) / W;
    return { w, h, x: Math.min(W - w, Math.max(0, x)), y: Math.min(H - h, Math.max(0, y)) };
  }

  /** View zoomed by `factor` around the chart point (cx, cy), which stays in place on screen. */
  private zoomed(v: View, factor: number, cx: number, cy: number): View {
    const w = Math.min(W, Math.max(W / MAX_ZOOM, v.w / factor));
    const k = w / v.w;
    return this.clamp(w, cx - (cx - v.x) * k, cy - (cy - v.y) * k);
  }

  private toChart(clientX: number, clientY: number): Point {
    const matrix = this.chart().nativeElement.getScreenCTM();
    if (!matrix) {
      const v = this.view();
      return [v.x + v.w / 2, v.y + v.h / 2];
    }
    const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    return [point.x, point.y];
  }

  private pixelsPerUnit(): number {
    return this.chart().nativeElement.getScreenCTM()?.a || 1;
  }

  /** Sails smoothly to the view, or jumps there when animations are paused. */
  private animateTo(target: View): void {
    this.stopAnimation();
    if (this.motion.paused()) {
      this.view.set(target);
      return;
    }
    const from = this.view();
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 600);
      const e = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      const mix = (a: number, b: number) => a + (b - a) * e;
      this.view.set({
        x: mix(from.x, target.x),
        y: mix(from.y, target.y),
        w: mix(from.w, target.w),
        h: mix(from.h, target.h),
      });
      this.frame = t < 1 ? requestAnimationFrame(step) : 0;
    };
    this.frame = requestAnimationFrame(step);
  }

  private stopAnimation(): void {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
}
