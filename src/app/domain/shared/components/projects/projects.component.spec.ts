import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { NgZone } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush } from '@angular/core/testing';
import { BehaviorSubject, of } from 'rxjs';

import { ProjectsComponent } from './projects.component';
import { TranslationService } from '../../services/translation/translation.service';
import { MotionService } from '../../services/motion/motion.service';
import { Projects } from '../../models/projects.model';

const mk = (i: number, img: string): Projects => ({
  id: i,
  title: `P${i}`,
  description: 'd',
  stack: ['Angular'],
  img,
  className: '',
});
const projects = [
  mk(1, '/assets/projects/a.webp'),
  mk(2, '/assets/projects/b.svg'),
  mk(3, '/assets/projects/c.webp'),
  mk(4, '/assets/projects/d.webp'),
  mk(5, '/assets/projects/e.webp'),
  mk(6, '/assets/projects/f.webp'),
  mk(7, '/assets/projects/g.webp'),
];

describe('ProjectsComponent', () => {
  let component: ProjectsComponent;
  let fixture: ComponentFixture<ProjectsComponent>;
  let motion: { mode: () => string; context: jasmine.Spy; scrollTo: jasmine.Spy };

  beforeEach(() => {
    motion = {
      mode: () => 'reduced',
      context: jasmine.createSpy('context').and.returnValue({ revert() {} }),
      scrollTo: jasmine.createSpy('scrollTo'),
    };
    TestBed.configureTestingModule({
      imports: [ProjectsComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideRouter([]),
        { provide: MotionService, useValue: motion },
        {
          provide: TranslationService,
          useValue: {
            getProjectsData: () => new BehaviorSubject(projects),
            getProjectsText: () => of('Projects'),
            getUiText: () => of({ viewProject: 'View project', visit: 'Visit', stack: 'STACK' }),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(ProjectsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // cv-redesign-AC-8
  it('renders 6 cards on page 1 with lazy sized images and i18n overlay', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('.project-card').length).toBe(6);
    el.querySelectorAll('.project-card img').forEach(img => {
      expect(img.getAttribute('loading')).toBe('lazy');
      expect(img.getAttribute('width')).toBe('800');
      expect(img.getAttribute('height')).toBe('500');
    });
    expect(el.querySelector('.overlay-label')?.textContent?.trim()).toBe('View project');
  });

  // cv-redesign-AC-8
  it('uses srcset for webp and none for svg', () => {
    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll('.project-card');
    expect(cards[0].querySelector('img')?.getAttribute('srcset')).toContain('-sm.webp 800w');
    expect(cards[1].querySelector('img')?.hasAttribute('srcset')).toBeFalse();
    expect(cards[1].querySelector('.card-stage')?.classList).toContain('is-svg');
    expect(cards[0].querySelector('.card-stage')?.classList).not.toContain('is-svg');
  });

  // cv-redesign-AC-8
  it('changePage(2) shows the remaining card (reduced motion)', () => {
    component.changePage(2);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.project-card').length).toBe(1);
    expect(motion.scrollTo).toHaveBeenCalledWith('#projects');
  });

  // cv-redesign-AC-8
  it('changePage(2) renders the new page without any scroll event and animates the new cards (full mode)', fakeAsync(() => {
    const fromToSpy = jasmine.createSpy('fromTo');
    const g = {
      to: (_t: unknown, vars: { onComplete: () => void }) => vars.onComplete(),
      fromTo: fromToSpy,
    };
    motion.mode = () => 'full';
    motion.context.and.callFake((fn: (g: unknown) => void) => { fn(g); return { revert() {} }; });
    fixture.autoDetectChanges(true);
    const ngZone = TestBed.inject(NgZone);
    ngZone.runOutsideAngular(() => component.changePage(2)); // GSAP ticker context: no zone
    flush();
    fixture.detectChanges();
    const cards = (fixture.nativeElement as HTMLElement).querySelectorAll('.project-card');
    expect(cards.length).toBe(1);
    expect(fromToSpy).toHaveBeenCalledTimes(1);
    expect((fromToSpy.calls.mostRecent().args[0] as Element[])[0]).toBe(cards[0]);
  }));
});
