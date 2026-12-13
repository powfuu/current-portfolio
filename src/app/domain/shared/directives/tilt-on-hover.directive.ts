import { Directive, ElementRef, Input, NgZone, OnDestroy, OnInit, inject } from '@angular/core';

/**
 * 3D tilt toward the pointer plus pointer-local CSS vars (--lx/--ly, px) that
 * `.spotlight` cards use for their glow. Listeners run outside Angular so
 * pointer moves never trigger change detection. No-op on touch / reduced motion
 * (the spotlight vars are still published on fine pointers).
 */
@Directive({
  selector: '[appTiltOnHover]',
  standalone: true,
})
export class TiltOnHoverDirective implements OnInit, OnDestroy {
  @Input() tiltIntensity: number = 8;
  @Input() tiltScale: number = 1.02;

  private el: HTMLElement = inject(ElementRef).nativeElement;
  private zone = inject(NgZone);
  private raf = 0;
  private teardown: (() => void) | null = null;

  ngOnInit(): void {
    const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches ?? false;
    if (!fine) return;
    const tilt = !(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false);
    this.zone.runOutsideAngular(() => this.listen(tilt));
  }

  private listen(tilt: boolean): void {
    let px = 0;
    let py = 0;
    const apply = (): void => {
      this.raf = 0;
      const r = this.el.getBoundingClientRect();
      const x = px - r.left;
      const y = py - r.top;
      this.el.style.setProperty('--lx', `${x}px`);
      this.el.style.setProperty('--ly', `${y}px`);
      if (!tilt) return;
      const rx = ((y - r.height / 2) / (r.height / 2)) * -this.tiltIntensity;
      const ry = ((x - r.width / 2) / (r.width / 2)) * this.tiltIntensity;
      const s = this.tiltScale;
      this.el.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) scale3d(${s}, ${s}, ${s})`;
    };
    // The transform transition exists only while hovered, so it never fights GSAP's entrance tweens.
    const ease = 'transform 0.4s cubic-bezier(0.03, 0.98, 0.52, 0.99)';
    const onEnter = (): void => {
      if (tilt) this.el.style.transition = ease;
    };
    const onEnd = (e: TransitionEvent): void => {
      if (e.target === this.el && e.propertyName === 'transform' && !this.el.matches(':hover')) {
        this.el.style.transition = '';
        this.el.style.transform = '';
      }
    };
    const onMove = (e: PointerEvent): void => {
      px = e.clientX;
      py = e.clientY;
      if (!this.raf) this.raf = requestAnimationFrame(apply);
    };
    const onLeave = (): void => {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      if (tilt) this.el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    };
    this.el.addEventListener('pointerenter', onEnter);
    this.el.addEventListener('pointermove', onMove, { passive: true });
    this.el.addEventListener('pointerleave', onLeave);
    this.el.addEventListener('transitionend', onEnd);
    this.teardown = (): void => {
      this.el.removeEventListener('pointerenter', onEnter);
      this.el.removeEventListener('pointermove', onMove);
      this.el.removeEventListener('pointerleave', onLeave);
      this.el.removeEventListener('transitionend', onEnd);
    };
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.raf);
    this.teardown?.();
  }
}
