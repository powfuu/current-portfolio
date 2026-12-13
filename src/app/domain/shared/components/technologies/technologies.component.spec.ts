import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { BehaviorSubject } from 'rxjs';

import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TechnologiesComponent } from './technologies.component';
import { TranslationService, UiText } from '../../services/translation/translation.service';
import { MotionService } from '../../services/motion/motion.service';
import { TechCategory, Technologies } from '../../models/technologies.model';

const CATS: TechCategory[] = ['frontend', 'ai', 'mobile', 'backend', 'testing', 'tooling', 'practices'];
const LABELS: Record<TechCategory, string> = {
  frontend: 'Frontend', mobile: 'Mobile', backend: 'Backend & Data', testing: 'Testing',
  tooling: 'Tooling & DevOps', ai: 'AI', practices: 'Architecture & Practices',
};
const TECHS: Technologies[] = Array.from({ length: 47 }, (_, i) => ({
  tech: `Tech${i}`, src: '', id: i, category: CATS[i % 7],
}));
const UI = { categories: LABELS, allCategories: 'All' } as UiText;

describe('TechnologiesComponent', () => {
  let fixture: ComponentFixture<TechnologiesComponent>;
  let ctxSpy: jasmine.Spy;

  function setup(m: 'full' | 'lite' | 'reduced', context?: jasmine.Spy): HTMLElement {
    ctxSpy = context ?? jasmine.createSpy('context').and.returnValue({ revert() {} });
    TestBed.configureTestingModule({
      imports: [TechnologiesComponent],
      providers: [
        provideNoopAnimations(),
        { provide: MotionService, useValue: { mode: signal(m), context: ctxSpy } },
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
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  // cv-visual-v2-AC-1
  it('has no WebGL scene: no canvas and no loadScene', () => {
    const el = setup('full');
    expect(el.querySelector('canvas')).toBeNull();
    expect((fixture.componentInstance as unknown as Record<string, unknown>)['loadScene']).toBeUndefined();
  });

  // cv-visual-v2-AC-2
  it('renders at least 3 tilted rows containing all 47 technologies exactly once (plus aria-hidden loop copies)', () => {
    const el = setup('full');
    expect(el.querySelector('.tech-stage')).not.toBeNull();
    const rows = el.querySelectorAll('.tech-row');
    expect(rows.length).toBeGreaterThanOrEqual(3);
    const primary = Array.from(el.querySelectorAll('.tech-track:not(.is-copy) .tech-pill-name')).map(n => n.textContent?.trim());
    expect(new Set(primary).size).toBe(47);
    expect(primary.length).toBe(47);
    el.querySelectorAll('.tech-track.is-copy').forEach(c => expect(c.getAttribute('aria-hidden')).toBe('true'));
  });

  // cv-visual-v2-AC-2
  it('reduced motion: marquee is static and no animation context is created', () => {
    const el = setup('reduced');
    expect(el.querySelector('.tech-stage')?.classList).toContain('is-static');
    expect(ctxSpy).not.toHaveBeenCalled();
  });

  // cv-visual-v2-AC-2
  it('keeps an accessible grouped list with the 7 category labels', () => {
    const el = setup('full');
    const labels = Array.from(el.querySelectorAll('.tech-legend .legend-btn[data-cat]')).map(b => b.getAttribute('data-cat'));
    expect(labels).toEqual(CATS);
    expect(el.querySelectorAll('.sr-only li').length).toBe(47);
  });

  // cv-visual-v2-AC-2
  it('parks every row when the pointer enters the stage, and resumes on leave', () => {
    const speeds: number[] = [];
    spyOn(ScrollTrigger, 'create').and.stub();
    const el = setup('full', jasmine.createSpy('context').and.callFake((fn: (g: object) => void) => {
      fn({
        to: (_obj: { v: number }, vars: { v: number }) => speeds.push(vars.v),
        from: () => {},
        utils: { clamp: () => 0, wrap: () => (n: number) => n },
        ticker: { deltaRatio: () => 1, add() {} },
      });
      return { revert() {} };
    }));
    const stage = el.querySelector('.tech-stage') as HTMLElement;
    stage.dispatchEvent(new Event('pointerenter'));
    stage.dispatchEvent(new Event('pointerleave'));
    expect(speeds).toEqual([0, 1]);
  });

  it('switches to a static list without removing the marquee markup', () => {
    const el = setup('full');
    (el.querySelector('[data-view="list"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('.tech-list')?.classList).toContain('is-on');
    expect(el.querySelector('.tech-stage')?.classList).toContain('is-off');
    expect(el.querySelectorAll('.tech-list .tech-pill').length).toBe(47);
  });

  it('filtering by category dims pills from other categories', () => {
    const el = setup('full');
    (el.querySelector('.legend-btn[data-cat="mobile"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    const primary = Array.from(el.querySelectorAll<HTMLElement>('.tech-track:not(.is-copy) .tech-pill'));
    const dim = primary.filter(p => p.classList.contains('is-dim')).length;
    const mobileCount = TECHS.filter(t => t.category === 'mobile').length;
    expect(dim).toBe(47 - mobileCount);
  });

  it('keeps every marquee row flat so all pills can be hovered', () => {
    const el = setup('full');
    document.body.appendChild(el);
    const rows = Array.from(el.querySelectorAll<HTMLElement>('.tech-row'));
    expect(rows.length).toBeGreaterThan(1);
    for (const row of rows) {
      expect(getComputedStyle(row).transform).toBe('none');
      expect(getComputedStyle(row).transformStyle).toBe('flat');
    }
    el.remove();
  });
});
