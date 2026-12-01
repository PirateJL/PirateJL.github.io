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

import { Icon } from '../shared/icon';
import type { Control, GameHandle, HudState } from './sail/game';

type Status = 'idle' | 'loading' | 'running' | 'paused' | 'error';

/** Literal keys, so the translation tests see them as used. */
const SAIL_STATE = {
  irons: 'sail.state.irons',
  luffing: 'sail.state.luffing',
  stalled: 'sail.state.stalled',
  drawing: 'sail.state.drawing',
} as const;

/** `83.4` → `1:23.4` */
export function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = (seconds - minutes * 60).toFixed(1).padStart(4, '0');
  return `${minutes}:${rest}`;
}

/**
 * "Trade Winds" sailing game. The page is pre-rendered with a start panel only: three.js and the
 * game code (features/sail/) load on the first click, so they cost nothing to visitors who do not play.
 */
@Component({
  selector: 'section[app-sail-game]',
  imports: [TranslatePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'sail-game' },
  template: `
    <!-- data-hud: the game state as JSON, read by the end-to-end tests. -->
    <div class="sail-stage" #stage tabindex="-1" [attr.data-hud]="hudJson()">
      <canvas
        #canvas
        class="sail-canvas"
        role="img"
        [attr.aria-label]="'sail.canvasLabel' | translate"
      ></canvas>

      @if (hud(); as h) {
        <div class="sail-hud">
          <svg class="sail-dial" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="47" class="sail-dial-face" />
            <g [attr.transform]="'rotate(' + -h.windAngle + ' 50 50)'">
              <!-- No-go zone: 34° each side of the wind. -->
              <path d="M50 50 L24.3 11.9 A46 46 0 0 1 75.7 11.9 Z" class="sail-dial-nogo" />
              <path d="M50 3 L50 30 M43 22 L50 30 L57 22" class="sail-dial-wind" />
            </g>
            @if (!h.finished) {
              <g [attr.transform]="'rotate(' + -h.gateAngle + ' 50 50)'">
                <path d="M44 97 L50 89 L56 97" class="sail-dial-gate" transform="rotate(180 50 50)" />
              </g>
            }
            <path d="M50 34 C56 42 56 58 54 66 L46 66 C44 58 44 42 50 34 Z" class="sail-dial-boat" />
          </svg>
          <div class="sail-readouts">
            <p>
              <span class="sail-label">{{ 'sail.hud.speed' | translate }}</span>
              <span class="sail-value">{{
                'sail.hud.knots' | translate: { value: h.knots.toFixed(1) }
              }}</span>
            </p>
            <p>
              <span class="sail-label">{{ 'sail.hud.wind' | translate }}</span>
              <span class="sail-value">{{ 'sail.hud.knots' | translate: { value: h.windKnots } }}</span>
              @if (h.gust) {
                <span class="sail-gust">{{ 'sail.hud.gust' | translate }}</span>
              }
            </p>
            <div class="sail-trim">
              <span class="sail-label">{{ 'sail.hud.trim' | translate }}</span>
              <span class="sail-trim-bar"><span [style.width.%]="h.trim * 100"></span></span>
            </div>
          </div>
          <p class="sail-state" [class.is-good]="h.sail === 'drawing'" aria-live="polite">
            {{ stateLabel[h.sail] | translate }}
          </p>
        </div>

        @if (h.gateFlash && h.gate > 1 && !h.finished) {
          <p class="sail-toast">
            {{ 'sail.hud.gatePassed' | translate: { n: h.gate - 1, total: h.gates - 1 } }}
          </p>
        } @else if (h.gateFlash && h.gate === 1) {
          <p class="sail-toast">{{ 'sail.hud.go' | translate }}</p>
        }
        <div class="sail-race">
          @if (h.gate === 0) {
            <p class="sail-race-goal">{{ 'sail.hud.startGate' | translate }}</p>
          } @else if (!h.finished) {
            <p class="sail-race-goal">{{ 'sail.hud.gate' | translate: { n: h.gate, total: h.gates - 1 } }}</p>
          }
          <p class="sail-race-time">{{ time() }}</p>
          @if (h.best !== null) {
            <p class="sail-label">{{ 'sail.hud.best' | translate: { time: best() } }}</p>
          }
          @if (!h.finished) {
            <p class="sail-label">{{ 'sail.hud.distance' | translate: { m: h.gateDistance.toFixed(0) } }}</p>
          }
        </div>
      }

      @if (status() === 'running' || status() === 'paused') {
        <div class="sail-tools">
          <button
            type="button"
            class="sail-tool"
            (click)="togglePause()"
            [attr.aria-label]="(status() === 'paused' ? 'sail.resume' : 'sail.pause') | translate"
          >
            <app-icon [name]="status() === 'paused' ? 'play' : 'pause'" />
          </button>
          <button
            type="button"
            class="sail-tool"
            (click)="toggleFullscreen()"
            [attr.aria-label]="'sail.fullscreen' | translate"
          >
            <app-icon name="expand" />
          </button>
        </div>
        <div class="sail-touch">
          @for (button of touchButtons; track button.control) {
            <button
              type="button"
              class="sail-touch-button"
              [attr.aria-label]="button.label | translate"
              (pointerdown)="hold(button.control, true, $event)"
              (pointerup)="hold(button.control, false)"
              (pointerleave)="hold(button.control, false)"
              (pointercancel)="hold(button.control, false)"
              (contextmenu)="$event.preventDefault()"
            >
              {{ button.symbol }}
            </button>
          }
        </div>
      }

      @switch (status()) {
        @case ('idle') {
          <div class="sail-overlay">
            <p class="sail-overlay-title">{{ 'sail.title' | translate }}</p>
            <p>{{ 'sail.intro' | translate }}</p>
            <button type="button" class="btn" (click)="start()">{{ 'sail.start' | translate }}</button>
          </div>
        }
        @case ('loading') {
          <div class="sail-overlay">
            <p class="sail-overlay-title">{{ 'sail.loading' | translate }}</p>
          </div>
        }
        @case ('error') {
          <div class="sail-overlay">
            <p>{{ 'sail.noWebgl' | translate }}</p>
          </div>
        }
        @case ('paused') {
          @if (!hud()?.finished) {
            <div class="sail-overlay">
              <p class="sail-overlay-title">{{ 'sail.paused' | translate }}</p>
              <button type="button" class="btn" (click)="resume()">{{ 'sail.resume' | translate }}</button>
            </div>
          }
        }
      }

      @if (hud()?.finished) {
        <div class="sail-overlay">
          <p class="sail-overlay-title">{{ 'sail.finished' | translate }}</p>
          <p class="sail-race-time">{{ time() }}</p>
          @if (hud()?.best === hud()?.time) {
            <p class="sail-gust">{{ 'sail.newBest' | translate }}</p>
          }
          <button type="button" class="btn" (click)="restart()">{{ 'sail.restart' | translate }}</button>
        </div>
      }
    </div>
  `,
})
export class SailGame {
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  protected readonly status = signal<Status>('idle');
  protected readonly hud = signal<HudState | null>(null);
  protected readonly time = computed(() => formatTime(this.hud()?.time ?? 0));
  protected readonly best = computed(() => formatTime(this.hud()?.best ?? 0));
  protected readonly hudJson = computed(() => JSON.stringify(this.hud()));
  protected readonly stateLabel = SAIL_STATE;
  protected readonly touchButtons: { control: Control; label: string; symbol: string }[] = [
    { control: 'port', label: 'sail.touch.port', symbol: '◀' },
    { control: 'trimIn', label: 'sail.touch.trimIn', symbol: '▲' },
    { control: 'easeOut', label: 'sail.touch.easeOut', symbol: '▼' },
    { control: 'starboard', label: 'sail.touch.starboard', symbol: '▶' },
  ];

  private game: GameHandle | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.game?.destroy());
  }

  protected async start(): Promise<void> {
    this.status.set('loading');
    try {
      const { createGame } = await import('./sail/game');
      this.game = createGame(this.canvas().nativeElement, this.stage().nativeElement, {
        onHud: (state) => this.hud.set(state),
        onPausedChange: (paused) => this.status.set(paused ? 'paused' : 'running'),
      });
      this.status.set('running');
      this.stage().nativeElement.focus();
    } catch {
      this.status.set('error');
    }
  }

  protected togglePause(): void {
    if (this.status() === 'paused') this.resume();
    else this.game?.pause();
  }

  protected resume(): void {
    this.game?.resume();
    this.stage().nativeElement.focus();
  }

  protected restart(): void {
    this.game?.restart();
    this.stage().nativeElement.focus();
  }

  protected toggleFullscreen(): void {
    const stage = this.stage().nativeElement;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void stage.requestFullscreen?.().catch(() => undefined);
    stage.focus();
  }

  protected hold(control: Control, down: boolean, event?: PointerEvent): void {
    // Keep the focus on the stage, so the keyboard keeps working and the hold is not released.
    event?.preventDefault();
    this.game?.press(control, down);
  }
}
