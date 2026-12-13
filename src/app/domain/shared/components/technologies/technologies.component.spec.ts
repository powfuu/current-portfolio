import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { BehaviorSubject } from 'rxjs';

import { TechnologiesComponent } from './technologies.component';
import { TranslationService, UiText } from '../../services/translation/translation.service';
import { MotionService } from '../../services/motion/motion.service';
import { TechCategory, Technologies } from '../../models/technologies.model';

const CATS: TechCategory[] = ['frontend', 'mobile', 'backend', 'testing', 'tooling', 'ai', 'practices'];
const LABELS: Record<TechCategory, string> = {
  frontend: 'Frontend', mobile: 'Mobile', backend: 'Backend & Data', testing: 'Testing',
  tooling: 'Tooling & DevOps', ai: 'AI', practices: 'Architecture & Practices',
};
const TECHS: Technologies[] = Array.from({ length: 47 }, (_, i) => ({
  tech: `Tech${i}`, src: '', id: i, category: CATS[i % 7],
}));
const UI = { dragHint: 'Drag to explore', categories: LABELS } as UiText;

class FakeIO {
  static last: FakeIO;
  constructor(public cb: (e: any[]) => void) { FakeIO.last = this; }
  observe() {}
  unobserve() {}
  disconnect() {}
}

describe('TechnologiesComponent', () => {
  let fixture: ComponentFixture<TechnologiesComponent>;
  let mode: ReturnType<typeof signal<'full' | 'lite' | 'reduced'>>;
  const origIO = (window as any).IntersectionObserver;

  function setup(m: 'full' | 'reduced') {
    mode = signal(m);
    TestBed.configureTestingModule({
      imports: [TechnologiesComponent],
      providers: [
        provideNoopAnimations(),
        { provide: MotionService, useValue: { mode, context: () => ({ revert() {} }) } },
        {
          provide: TranslationService,
          useValue: {
            getTech: () => new BehaviorSubject('technologies'),
            getTechnologiesData: () => new BehaviorSubject(TECHS),
            getUiText: () => new BehaviorSubject(UI),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(TechnologiesComponent);
  }

  afterEach(() => ((window as any).IntersectionObserver = origIO));

  // cv-redesign-AC-7
  it('renders 7 groups with labels and 47 unique chips', () => {
    setup('reduced');
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const titles = Array.from(el.querySelectorAll('.tech-group h3')).map(h => h.textContent?.trim());
    expect(titles).toEqual(CATS.map(c => LABELS[c]));
    expect(el.querySelectorAll('.tech-chip').length).toBe(47);
  });

  // cv-redesign-AC-5
  it('reduced mode: no canvas and loadScene never called', () => {
    setup('reduced');
    const spy = spyOn<any>(fixture.componentInstance, 'loadScene');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('canvas')).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });

  // cv-redesign-AC-7
  it('full mode: loads scene once on intersect and disposes on destroy', async () => {
    setup('full');
    (window as any).IntersectionObserver = FakeIO;
    const handle = { setActive: jasmine.createSpy(), highlight: jasmine.createSpy(), resize: jasmine.createSpy(), dispose: jasmine.createSpy() };
    const c: any = fixture.componentInstance;
    c.webglAvailable = () => true;
    const spy = spyOn<any>(c, 'loadScene').and.resolveTo(handle);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('canvas')).not.toBeNull();
    FakeIO.last.cb([{ isIntersecting: true }]);
    await fixture.whenStable();
    FakeIO.last.cb([{ isIntersecting: true }]);
    await fixture.whenStable();
    expect(spy).toHaveBeenCalledTimes(1);
    fixture.destroy();
    expect(handle.dispose).toHaveBeenCalled();
  });

  // cv-redesign-AC-7
  it('disposes the scene immediately when destroyed during the dynamic import', async () => {
    setup('full');
    (window as any).IntersectionObserver = FakeIO;
    const handle = { setActive: jasmine.createSpy(), highlight: jasmine.createSpy(), resize: jasmine.createSpy(), dispose: jasmine.createSpy() };
    const c: any = fixture.componentInstance;
    c.webglAvailable = () => true;
    let resolve!: (h: typeof handle) => void;
    spyOn<any>(c, 'loadScene').and.returnValue(new Promise(r => (resolve = r)));
    fixture.detectChanges();
    FakeIO.last.cb([{ isIntersecting: true }]);
    fixture.destroy();
    resolve(handle);
    await new Promise(r => setTimeout(r));
    expect(handle.dispose).toHaveBeenCalledTimes(1);
    expect(c.handle).toBeUndefined();
  });
});
