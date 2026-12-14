import { Injectable, NgZone, OnDestroy, Signal, inject, signal } from '@angular/core';
import { merge, Subscription } from 'rxjs';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ModalService } from '../modal/modal.service';

export type MotionMode = 'full' | 'lite' | 'reduced';

@Injectable({ providedIn: 'root' })
export class MotionService implements OnDestroy {
  private ngZone = inject(NgZone);
  private modal = inject(ModalService);

  private _mode = signal<MotionMode>('reduced');
  readonly mode: Signal<MotionMode> = this._mode.asReadonly();

  private _epoch = signal(0);
  /** Increments whenever the mode is re-evaluated after init (e.g. reduced-motion toggled); consumers re-init animations. */
  readonly epoch: Signal<number> = this._epoch.asReadonly();
  private contexts = new Set<{ revert(): void }>();

  private lenis: Lenis | null = null;
  private initialized = false;
  private registered = false;
  private pointerMq: MediaQueryList | null = null;
  private sub?: Subscription;
  private resolveReady!: () => void;
  private ready = new Promise<void>(r => (this.resolveReady = r));

  private tick = (t: number) => this.lenis?.raf(t * 1000);
  private onMqChange = () => this.setup(true);

  /**
   * Wheel scrolling slides content under a still cursor, and the browser hovers
   * whatever passes by (cards tilt, overlays flash). While the wheel drives the
   * page, `html.wheel-scrolling` switches hover off; the first REAL mouse move
   * (non-zero movement, unlike the synthetic moves fired after a scroll) brings
   * it straight back, so hovers never feel dead.
   */
  private onWheel = (e: WheelEvent): void => {
    // inner scrollers (chat log, modals) keep their own wheel handling
    if ((e.target as Element | null)?.closest?.('[data-lenis-prevent]')) return;
    document.documentElement.classList.add('wheel-scrolling');
  };
  private onMouseMove = (e: MouseEvent): void => {
    if (e.movementX || e.movementY) document.documentElement.classList.remove('wheel-scrolling');
  };

  init(): void {
    if (this.initialized) return;
    this.initialized = true;
    this.ngZone.runOutsideAngular(() => {
      this.pointerMq = this.mq('(pointer: coarse)');
      this.pointerMq?.addEventListener?.('change', this.onMqChange);
      window.addEventListener('wheel', this.onWheel, { passive: true });
      window.addEventListener('mousemove', this.onMouseMove, { passive: true });
      this.setup(false);
      this.sub = merge(
        this.modal.experienceModalStatus$,
        this.modal.projectsModalStatus$
      ).subscribe(open => (open ? this.lock() : this.unlock()));
    });
    this.resolveReady();
  }

  whenReady(): Promise<void> {
    return this.ready;
  }

  context(setup: (gsapRef: typeof gsap) => void, scope?: Element): { revert(): void } {
    if (this._mode() === 'reduced') return { revert() {} };
    return this.ngZone.runOutsideAngular(() => {
      const ctx = gsap.context(() => setup(gsap), scope);
      this.contexts.add(ctx);
      return { revert: () => { this.contexts.delete(ctx); ctx.revert(); } };
    });
  }

  scrollTo(target: string | number | HTMLElement): void {
    const reduced = this._mode() === 'reduced';
    if (this.lenis) {
      this.lenis.scrollTo(target as any, { offset: -24, duration: 1.2 });
      return;
    }
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';
    if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior });
      return;
    }
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    el?.scrollIntoView({ behavior });
  }

  refresh(): void {
    if (this.registered) ScrollTrigger.refresh();
  }

  lock(): void {
    this.lenis?.stop();
    document.documentElement.classList.add('modal-open');
  }

  unlock(): void {
    this.lenis?.start();
    document.documentElement.classList.remove('modal-open');
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.pointerMq?.removeEventListener?.('change', this.onMqChange);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.teardownLenis();
    document.documentElement.classList.remove('motion-ready', 'modal-open', 'wheel-scrolling');
    this.initialized = false;
  }

  private mq(query: string): MediaQueryList | null {
    return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query) : null;
  }

  private teardownLenis(): void {
    gsap.ticker.remove(this.tick);
    this.lenis?.destroy();
    this.lenis = null;
  }

  private setup(rerun: boolean): void {
    this.ngZone.runOutsideAngular(() => {
      if (rerun) {
        this.teardownLenis();
        // revert every live context (restores inline styles set by gsap.from) before killing leftovers
        this.contexts.forEach(c => c.revert());
        this.contexts.clear();
        if (this.registered) ScrollTrigger.getAll().forEach(t => t.kill(true));
      }
      // Animations always run: the OS "reduce motion" preference is intentionally ignored.
      // 'reduced' is only the pre-init state (or an environment without matchMedia).
      const coarse = this.mq('(pointer: coarse)');
      const mode: MotionMode = typeof window === 'undefined' || !window.matchMedia ? 'reduced' : coarse?.matches ? 'lite' : 'full';
      this._mode.set(mode);
      const root = document.documentElement;
      root.classList.toggle('motion-ready', mode !== 'reduced');

      if (mode !== 'reduced') {
        if (!this.registered) {
          gsap.registerPlugin(ScrollTrigger);
          gsap.defaults({ ease: 'power3.out', duration: 0.8 });
          this.registered = true;
        }
      }
      if (mode === 'full') {
        // Native wheel/trackpad scrolling: Lenis' smoothed wheel felt laggy/floaty next to the
        // browser's own scrollbar. Lenis stays on for programmatic scrollTo() and ScrollTrigger sync.
        this.lenis = new Lenis({ smoothWheel: false, wheelMultiplier: 1, respectReducedMotion: false });
        this.lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(this.tick);
        gsap.ticker.lagSmoothing(0);
      }
      if (rerun && this.registered) ScrollTrigger.refresh();
      if (rerun) this.ngZone.run(() => this._epoch.update(n => n + 1));
    });
  }
}
