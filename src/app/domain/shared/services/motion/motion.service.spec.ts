import { TestBed } from '@angular/core/testing';
import { MotionService } from './motion.service';

function mockMatchMedia(reduce: boolean, coarse: boolean) {
  return spyOn(window, 'matchMedia').and.callFake(((q: string) => ({
    matches: q.includes('reduced-motion') ? reduce : q.includes('coarse') ? coarse : false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
  })) as any);
}

describe('MotionService', () => {
  let service: MotionService;
  const html = document.documentElement;

  function create() {
    service = TestBed.inject(MotionService);
  }

  afterEach(() => {
    service?.ngOnDestroy();
    html.classList.remove('modal-open', 'motion-ready', 'lenis', 'wheel-scrolling');
  });

  it('ignores the OS reduced-motion preference: animations always run', () => {
    mockMatchMedia(true, false);
    create();
    service.init();
    expect(service.mode()).toBe('full');
    expect(html.classList.contains('motion-ready')).toBeTrue();
    const fn = jasmine.createSpy('setup');
    const ctx = service.context(fn);
    expect(fn).toHaveBeenCalled();
    expect(() => ctx.revert()).not.toThrow();
  });

  it('turns hover off while the wheel scrolls and back on with the first real mouse move', () => {
    mockMatchMedia(false, false);
    create();
    service.init();
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: 100 }));
    expect(html.classList.contains('wheel-scrolling')).toBeTrue();
    // synthetic move fired by the browser after a scroll: no movement → stays off
    window.dispatchEvent(new MouseEvent('mousemove', { movementX: 0, movementY: 0 }));
    expect(html.classList.contains('wheel-scrolling')).toBeTrue();
    window.dispatchEvent(new MouseEvent('mousemove', { movementX: 3, movementY: 1 }));
    expect(html.classList.contains('wheel-scrolling')).toBeFalse();
  });

  it('keeps hover on when the wheel scrolls an inner scroller (chat log)', () => {
    mockMatchMedia(false, false);
    create();
    service.init();
    const log = document.createElement('div');
    log.setAttribute('data-lenis-prevent', '');
    document.body.appendChild(log);
    log.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, bubbles: true }));
    expect(html.classList.contains('wheel-scrolling')).toBeFalse();
    log.remove();
  });

  it('before init the mode is reduced and context does not run setup', () => {
    create();
    expect(service.mode()).toBe('reduced');
    const fn = jasmine.createSpy('setup');
    service.context(fn);
    expect(fn).not.toHaveBeenCalled();
  });

  // cv-redesign-AC-5
  // cv-redesign-AC-15
  it('coarse pointer -> lite mode without Lenis', () => {
    mockMatchMedia(true, true);
    create();
    service.init();
    expect(service.mode()).toBe('lite');
    expect(html.classList.contains('lenis')).toBeFalse();
  });

  // cv-redesign-AC-4
  it('lock/unlock toggles modal-open on html', () => {
    mockMatchMedia(false, false);
    create();
    service.init();
    service.lock();
    expect(html.classList.contains('modal-open')).toBeTrue();
    service.unlock();
    expect(html.classList.contains('modal-open')).toBeFalse();
  });

  // cv-redesign-AC-5
  it('pointer change re-evaluates mode and bumps epoch so consumers re-init', () => {
    let coarse = true;
    let onChange: () => void = () => {};
    spyOn(window, 'matchMedia').and.callFake(((q: string) => ({
      get matches() { return q.includes('coarse') ? coarse : false; },
      media: q,
      addEventListener(_: string, cb: () => void) { if (q.includes('coarse')) onChange = cb; },
      removeEventListener() {},
    })) as any);
    create();
    service.init();
    expect(service.mode()).toBe('lite');
    const e0 = service.epoch();
    coarse = false;
    onChange();
    expect(service.mode()).toBe('full');
    expect(service.epoch()).toBe(e0 + 1);
  });
});
