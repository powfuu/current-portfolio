import { ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';

/** Grid cell size (px) on desktop; the SCSS uses the same value. */
export const GRID = 96;

/**
 * Fixed full-viewport backdrop: drifting aurora blobs, a design-canvas grid,
 * grain, vignette and a cursor spotlight.
 *
 * The grid is a quiet nod to the craft: it draws itself in once the intro
 * finishes, carries registration crosses on every other intersection, and on
 * fine pointers the cell under the cursor is "selected" like a frame in a
 * design tool (outline, corner handles and its coordinate, e.g. "D7").
 *
 * No mix-blend-mode on purpose: blended, composited layers under scrolling
 * content flicker on some Windows GPU drivers.
 */
@Component({
  selector: 'app-aurora-background',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="aurora" aria-hidden="true">
      <div class="aurora-blob b1"></div>
      <div class="aurora-blob b2"></div>
      <div class="aurora-blob b3"></div>
      <div class="aurora-blob b4"></div>
      <div class="aurora-mesh" #mesh>
        <div class="mesh-lines"></div>
        <div class="mesh-crosses"></div>
      </div>
      @if (spotlightEnabled) {
        <div class="aurora-spotlight" #spot></div>
        <div class="grid-cell" #cell>
          <span class="cell-label" #label></span>
          <i class="h tl"></i><i class="h tr"></i><i class="h bl"></i><i class="h br"></i>
        </div>
      }
      <div class="aurora-grain"></div>
      <div class="aurora-vignette"></div>
    </div>
  `,
  styles: [`
    :host { position: fixed; inset: 0; z-index: -1; pointer-events: none; contain: strict; }
    .aurora { position: absolute; inset: 0; overflow: hidden; background: var(--aurora-base); }
    .aurora-blob {
      position: absolute; border-radius: 50%; opacity: var(--aurora-opacity); will-change: transform;
    }
    .b1 { width: 62vmax; height: 62vmax; left: -18vmax; top: -24vmax; background: radial-gradient(circle, var(--aurora-1) 0%, transparent 68%); animation: drift1 36s ease-in-out infinite alternate; }
    .b2 { width: 54vmax; height: 54vmax; right: -16vmax; top: 8vmax; background: radial-gradient(circle, var(--aurora-2) 0%, transparent 68%); animation: drift2 44s ease-in-out infinite alternate; }
    .b3 { width: 58vmax; height: 58vmax; left: 18vmax; bottom: -30vmax; background: radial-gradient(circle, var(--aurora-3) 0%, transparent 68%); animation: drift3 52s ease-in-out infinite alternate; }
    .b4 { width: 36vmax; height: 36vmax; left: 38vmax; top: 18vmax; background: radial-gradient(circle, var(--aurora-4) 0%, transparent 70%); animation: drift4 40s ease-in-out infinite alternate; opacity: calc(var(--aurora-opacity) * .8); }

    /* ----- grid: lines + registration crosses, faded from the top ----- */
    .aurora-mesh {
      --cell: 96px;
      position: absolute; inset: -1px;
      mask-image: radial-gradient(ellipse 85% 80% at 50% 0%, #000 0%, rgba(0,0,0,.4) 65%, transparent 100%);
      -webkit-mask-image: radial-gradient(ellipse 85% 80% at 50% 0%, #000 0%, rgba(0,0,0,.4) 65%, transparent 100%);
      clip-path: inset(0 0 100% 0);
    }
    .aurora-mesh.is-in { clip-path: inset(0 0 0 0); transition: clip-path 1.8s cubic-bezier(.65, 0, .35, 1); }
    .mesh-lines {
      position: absolute; inset: 0; opacity: .7;
      background-image: linear-gradient(var(--aurora-line) 1px, transparent 1px), linear-gradient(90deg, var(--aurora-line) 1px, transparent 1px);
      background-size: var(--cell) var(--cell); background-position: center top;
    }
    /* a "+" on every other intersection (tile = 2 cells, cross in its middle) */
    .mesh-crosses {
      position: absolute; inset: 0; opacity: .45;
      background: var(--stroke-strong);
      --cross: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='192' height='192'%3E%3Cpath d='M96.5 90v13M90 96.5h13' stroke='%23000' stroke-width='1'/%3E%3C/svg%3E");
      mask-image: var(--cross); -webkit-mask-image: var(--cross);
      mask-size: calc(var(--cell) * 2); -webkit-mask-size: calc(var(--cell) * 2);
      mask-position: calc(50% + var(--cell) / 2) top; -webkit-mask-position: calc(50% + var(--cell) / 2) top;
    }

    /* ----- selected cell (fine pointers) ----- */
    .grid-cell {
      position: absolute; left: 0; top: 0; width: ${GRID + 1}px; height: ${GRID + 1}px;
      border: 1px solid rgba(var(--primary-rgb), .2);
      background: rgba(var(--primary-rgb), .03);
      opacity: 0; will-change: transform;
      transition: transform .32s cubic-bezier(.16, 1, .3, 1), opacity .4s ease;
    }
    .grid-cell.on { opacity: 1; }
    .h {
      position: absolute; width: 5px; height: 5px;
      background: var(--navy); border: 1px solid rgba(var(--primary-rgb), .45);
    }
    .tl { left: -3px; top: -3px; } .tr { right: -3px; top: -3px; }
    .bl { left: -3px; bottom: -3px; } .br { right: -3px; bottom: -3px; }
    .cell-label {
      position: absolute; left: -1px; bottom: calc(100% + 5px);
      font: 500 9px/1 var(--font-mono); letter-spacing: .06em;
      color: rgba(var(--primary-rgb), .55);
    }

    .aurora-spotlight {
      position: absolute; left: 0; top: 0; width: 720px; height: 720px; margin: -360px 0 0 -360px; border-radius: 50%;
      background: radial-gradient(circle, var(--spotlight) 0%, transparent 60%);
      will-change: transform; opacity: 0; transition: opacity .6s ease;
    }
    .aurora-spotlight.on { opacity: 1; }
    .aurora-grain {
      position: absolute; inset: 0; opacity: calc(var(--grain-opacity) * .6);
      background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
      background-size: 200px;
    }
    .aurora-vignette { position: absolute; inset: 0; background: radial-gradient(ellipse 130% 100% at 50% 38%, transparent 40%, var(--aurora-vignette) 100%); }
    @keyframes drift1 { to { transform: translate3d(8vmax, 6vmax, 0) rotate(12deg); } }
    @keyframes drift2 { to { transform: translate3d(-7vmax, 8vmax, 0) rotate(-10deg); } }
    @keyframes drift3 { to { transform: translate3d(6vmax, -7vmax, 0); } }
    @keyframes drift4 { to { transform: translate3d(-8vmax, 5vmax, 0); } }
    @media (max-width: 768px) { .aurora-mesh { --cell: 64px; } .b4 { display: none; } }
  `],
})
export class AuroraBackgroundComponent implements OnInit, OnDestroy {
  private zone = inject(NgZone);
  @ViewChild('spot') spot?: ElementRef<HTMLElement>;
  @ViewChild('cell') cell?: ElementRef<HTMLElement>;
  @ViewChild('label') label?: ElementRef<HTMLElement>;
  @ViewChild('mesh', { static: true }) mesh!: ElementRef<HTMLElement>;

  spotlightEnabled = false;

  private raf = 0;
  private cleanup: (() => void) | null = null;
  private onIntro = () => this.mesh.nativeElement.classList.add('is-in');

  /**
   * Cell under a viewport point, matching the CSS grid (cells centred on the
   * viewport horizontally, starting at the top). Returns its top-left corner
   * and a spreadsheet-style name: column letter + 1-based row.
   */
  static cellAt(x: number, y: number, width: number, size = GRID): { left: number; top: number; name: string } {
    const ox = width / 2 - size / 2; // a vertical line sits half a cell left of centre
    const col = Math.floor((x - ox) / size);
    const row = Math.floor((y + 1) / size);
    const firstCol = Math.floor(-ox / size); // left-most (partly) visible column
    const c = col - firstCol;
    const letters = c < 26 ? String.fromCharCode(65 + c) : 'Z';
    return { left: ox + col * size, top: row * size - 1, name: `${letters}${row + 1}` };
  }

  ngOnInit(): void {
    this.spotlightEnabled = window.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches ?? false;
    if (document.documentElement.dataset['intro'] === 'done') this.onIntro();
    else document.addEventListener('app:intro', this.onIntro, { once: true });
    if (this.spotlightEnabled) this.zone.runOutsideAngular(() => this.trackPointer());
  }

  private trackPointer(): void {
    let tx = innerWidth / 2, ty = innerHeight / 3, x = tx, y = ty;
    let lastCell = '';
    const onMove = (e: PointerEvent) => {
      tx = e.clientX; ty = e.clientY;
      this.spot?.nativeElement.classList.add('on');
      this.moveCell(e.clientX, e.clientY, lastCell, name => (lastCell = name));
      if (!this.raf) this.raf = requestAnimationFrame(tick);
    };
    const onLeave = () => {
      this.spot?.nativeElement.classList.remove('on');
      this.cell?.nativeElement.classList.remove('on');
    };
    const tick = () => {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      const el = this.spot?.nativeElement;
      if (el) el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      this.raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(tick) : 0;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    this.cleanup = () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }

  private moveCell(px: number, py: number, last: string, set: (name: string) => void): void {
    const cell = this.cell?.nativeElement;
    if (!cell || !this.mesh.nativeElement.classList.contains('is-in')) return;
    const c = AuroraBackgroundComponent.cellAt(px, py, innerWidth);
    cell.classList.add('on');
    if (c.name === last) return;
    set(c.name);
    cell.style.transform = `translate3d(${c.left}px, ${c.top}px, 0)`;
    if (this.label) this.label.nativeElement.textContent = c.name;
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.raf);
    this.cleanup?.();
    document.removeEventListener('app:intro', this.onIntro);
  }
}
