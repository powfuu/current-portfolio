import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject, of } from 'rxjs';

import { ExperienceComponent } from './experience.component';
import { TranslationService } from '../../services/translation/translation.service';
import { ModalService } from '../../services/modal/modal.service';
import { Experience } from '../../models/experience.model';

const items = [0, 1, 2, 3, 4].map(
  i =>
    ({
      title: `T${i}`,
      company: `C${i}`,
      date: `D${i}`,
      description: 'd',
      skills: ['Angular'],
      ...(i < 2
        ? { logo: `assets/companies/c${i}.webp`, brand: '#123456', logoCover: i === 1 }
        : i === 3
          ? { icon: 'ionLaptopOutline' }
          : { monogram: `M${i}` }),
    }) as Experience
);

describe('ExperienceComponent', () => {
  let component: ExperienceComponent;
  let fixture: ComponentFixture<ExperienceComponent>;
  let modal: ModalService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ExperienceComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideRouter([]),
        {
          provide: TranslationService,
          useValue: {
            getExperienceData: () => new BehaviorSubject(items),
            getUiText: () => of({ current: 'Actual', technologies: 'TECNOLOGÍAS' }),
          },
        },
      ],
    });
    modal = TestBed.inject(ModalService);
    fixture = TestBed.createComponent(ExperienceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // cv-redesign-AC-10
  it('renders 5 timeline items, first is current with badge', () => {
    const el: HTMLElement = fixture.nativeElement;
    const li = el.querySelectorAll('.timeline-item');
    expect(li.length).toBe(5);
    expect(li[0].classList).toContain('is-current');
    expect(li[0].querySelector('.current-badge')?.textContent?.trim()).toBe('Actual');
    expect(li[1].querySelector('.current-badge')).toBeNull();
  });

  // cv-visual-v2-AC-4
  it('renders a company logo with alt, or a monogram when no logo', () => {
    const li = (fixture.nativeElement as HTMLElement).querySelectorAll('.timeline-item');
    const logo = li[0].querySelector('img.company-logo') as HTMLImageElement;
    expect(logo.getAttribute('src')).toBe('assets/companies/c0.webp');
    expect(logo.alt).toBe('C0');
    expect(li[2].querySelector('img.company-logo')).toBeNull();
    expect(li[2].querySelector('.company-monogram')?.textContent?.trim()).toBe('M2');
  });

  // cv-visual-v2-AC-4
  it('fills the tile for cover logos and renders an icon when given one', () => {
    const li = (fixture.nativeElement as HTMLElement).querySelectorAll('.timeline-item');
    expect(li[0].querySelector('.company-tile')?.classList).not.toContain('is-cover');
    expect(li[1].querySelector('.company-tile')?.classList).toContain('is-cover');
    expect(li[3].querySelector('ng-icon.company-icon')).not.toBeNull();
    expect(li[3].querySelector('.company-monogram')).toBeNull();
  });

  it('opens modal on Enter', () => {
    const spy = spyOn(modal, 'openExperienceModal');
    const card = fixture.nativeElement.querySelector('.timeline-item [role=button]') as HTMLElement;
    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(spy).toHaveBeenCalled();
  });
});
