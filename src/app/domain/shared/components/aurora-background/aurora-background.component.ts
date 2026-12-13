import { ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { MotionService } from '../../services/motion/motion.service';

/**
 * Fixed full-viewport backdrop: drifting aurora blobs, grain, vignette and a
 * cursor spotlight.
 */
@Component({
  selector: 'app-aurora-background',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="aurora" [class.is-static]="isStatic" aria-hidden="true">
      <div class="aurora-blob b1"></div>
      <div class="aurora-blob b2"></div>
      <div class="aurora-blob b3"></div>
      <div class="aurora-blob b4"></div>
      <div class="aurora-mesh"></div>
      @if (spotlightEnabled) {
        <div class="aurora-spotlight" #spot></div>
      }
      <div class="aurora-grain"></div>
      <div class="aurora-vignette"></div>
    </div>
  `,
  styles: [`
    :host { position: fixed; inset: 0; z-index: -1; pointer-events: none; }
    .aurora { position: absolute; inset: 0; overflow: hidden; background: var(--aurora-base); }
    .aurora-blob {
      position: absolute; border-radius: 50%; opacity: var(--aurora-opacity); will-change: transform;
      mix-blend-mode: var(--aurora-blend);
    }
    .b1 { width: 62vmax; height: 62vmax; left: -18vmax; top: -24vmax; background: radial-gradient(circle, var(--aurora-1) 0%, transparent 68%); animation: drift1 36s ease-in-out infinite alternate; }
    .b2 { width: 54vmax; height: 54vmax; right: -16vmax; top: 8vmax; background: radial-gradient(circle, var(--aurora-2) 0%, transparent 68%); animation: drift2 44s ease-in-out infinite alternate; }
    .b3 { width: 58vmax; height: 58vmax; left: 18vmax; bottom: -30vmax; background: radial-gradient(circle, var(--aurora-3) 0%, transparent 68%); animation: drift3 52s ease-in-out infinite alternate; }
    .b4 { width: 36vmax; height: 36vmax; left: 38vmax; top: 18vmax; background: radial-gradient(circle, var(--aurora-4) 0%, transparent 70%); animation: drift4 40s ease-in-out infinite alternate; opacity: calc(var(--aurora-opacity) * .8); }
    .aurora-mesh {
      position: absolute; inset: -1px;
      background-image: linear-gradient(var(--aurora-line) 1px, transparent 1px), linear-gradient(90deg, var(--aurora-line) 1px, transparent 1px);
      background-size: 72px 72px;
      mask-image: radial-gradient(ellipse 70% 60% at 50% 30%, #000 10%, transparent 75%);
      -webkit-mask-image: radial-gradient(ellipse 70% 60% at 50% 30%, #000 10%, transparent 75%);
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
    .is-static .aurora-blob { animation: none; }
    @keyframes drift1 { to { transform: translate3d(8vmax, 6vmax, 0) rotate(12deg); } }
    @keyframes drift2 { to { transform: translate3d(-7vmax, 8vmax, 0) rotate(-10deg); } }
    @keyframes drift3 { to { transform: translate3d(6vmax, -7vmax, 0); } }
    @keyframes drift4 { to { transform: translate3d(-8vmax, 5vmax, 0); } }
    @media (max-width: 768px) { .aurora-mesh { background-size: 48px 48px; } .b4 { display: none; } }
    @media (prefers-reduced-motion: reduce) { .aurora-blob { animation: none; } }
  `],
})
export class AuroraBackgroundComponent implements OnInit, OnDestroy {
  private motion = inject(MotionService);
  private zone = inject(NgZone);
  @ViewChild('spot') spot?: ElementRef<HTMLElement>;

  isStatic = false;
  spotlightEnabled = false;

  private raf = 0;
  private cleanup: (() => void) | null = null;

  ngOnInit(): void {
    const reduced = this.motion.mode() === 'reduced';
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches ?? false;
    this.isStatic = reduced;
    this.spotlightEnabled = !reduced && fine;
    if (this.spotlightEnabled) this.zone.runOutsideAngular(() => this.trackPointer());
  }

  private trackPointer(): void {
    let tx = innerWidth / 2, ty = innerHeight / 3, x = tx, y = ty;
    const onMove = (e: PointerEvent) => {
      tx = e.clientX; ty = e.clientY;
      this.spot?.nativeElement.classList.add('on');
      if (!this.raf) this.raf = requestAnimationFrame(tick);
    };
    const onLeave = () => this.spot?.nativeElement.classList.remove('on');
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

  ngOnDestroy(): void {
    cancelAnimationFrame(this.raf);
    this.cleanup?.();
  }
}
