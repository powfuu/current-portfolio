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
    html.classList.remove('modal-open', 'motion-ready', 'lenis');
  });

  // cv-redesign-AC-5
  it('reduced preference -> mode reduced and context does not run setup', () => {
    mockMatchMedia(true, false);
    create();
    service.init();
    expect(service.mode()).toBe('reduced');
    const fn = jasmine.createSpy('setup');
    const ctx = service.context(fn);
    expect(fn).not.toHaveBeenCalled();
    expect(() => ctx.revert()).not.toThrow();
  });

  // cv-redesign-AC-5
  // cv-redesign-AC-4
  it('reduced mode scrollTo(0) uses behavior auto', () => {
    mockMatchMedia(true, false);
    create();
    service.init();
    const spy = spyOn(window, 'scrollTo') as jasmine.Spy;
    service.scrollTo(0);
    expect(spy).toHaveBeenCalledWith(jasmine.objectContaining({ top: 0, behavior: 'auto' }));
  });

  // cv-redesign-AC-5
  // cv-redesign-AC-15
  it('coarse pointer -> lite mode without Lenis', () => {
    mockMatchMedia(false, true);
    create();
    service.init();
    expect(service.mode()).toBe('lite');
    expect(html.classList.contains('lenis')).toBeFalse();
  });

  // cv-redesign-AC-4
  it('lock/unlock toggles modal-open on html', () => {
    mockMatchMedia(true, false);
    create();
    service.init();
    service.lock();
    expect(html.classList.contains('modal-open')).toBeTrue();
    service.unlock();
    expect(html.classList.contains('modal-open')).toBeFalse();
  });

  // cv-redesign-AC-5
  it('mode change re-evaluates mode and bumps epoch so consumers re-init', () => {
    let reduce = true;
    let onChange: () => void = () => {};
    spyOn(window, 'matchMedia').and.callFake(((q: string) => ({
      get matches() { return q.includes('reduced-motion') ? reduce : false; },
      media: q,
      addEventListener(_: string, cb: () => void) { if (q.includes('reduced-motion')) onChange = cb; },
      removeEventListener() {},
    })) as any);
    create();
    service.init();
    expect(service.mode()).toBe('reduced');
    const e0 = service.epoch();
    reduce = false;
    onChange();
    expect(service.mode()).toBe('full');
    expect(service.epoch()).toBe(e0 + 1);
    reduce = true;
    onChange();
    expect(service.mode()).toBe('reduced');
  });
});
