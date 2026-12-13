import { ComponentFixture, TestBed, fakeAsync, tick, discardPeriodicTasks } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { IntroLoaderComponent } from './intro-loader.component';

describe('IntroLoaderComponent', () => {
  let fixture: ComponentFixture<IntroLoaderComponent>;
  let el: HTMLElement;

  function create() {
    localStorage.setItem('lang', 'es');
    TestBed.configureTestingModule({
      imports: [IntroLoaderComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(IntroLoaderComponent);
    el = fixture.nativeElement;
  }

  afterEach(() => TestBed.resetTestingModule());

  it('presents the current position with its company logo under the role', () => {
    create();
    fixture.detectChanges();
    expect(el.querySelector('.ic-logo')).toBeNull();
    TestBed.inject(HttpTestingController).expectOne('assets/data/es/experience.json').flush([
      { title: 'Software Analyst ― Capitole Consulting, Madrid', company: 'Capitole Consulting',
        logo: 'assets/companies/capitole.webp', description: '', skills: [], date: '' },
    ]);
    fixture.detectChanges();
    expect(el.querySelector('.intro-role')!.nextElementSibling!.classList).toContain('intro-current');
    expect(el.querySelector('.ic-logo img')!.getAttribute('src')).toBe('assets/companies/capitole.webp');
    expect(el.querySelector('.ic-label')!.textContent!.trim()).toBe('Actualmente');
    expect(el.querySelector('.ic-role')!.textContent!.replace(/\s+/g, ' ').trim())
      .toBe('Software Analyst en Capitole Consulting');
    fixture.destroy();
  });

  it('renders the name, the role, a hairline progress bar and a green percentage at 0', () => {
    create();
    fixture.detectChanges();
    expect(el.querySelector('.intro-name')!.textContent!.trim()).toBe('Everit Jhon');
    expect(el.querySelector('.intro-role')!.textContent!.trim()).toBe('Senior Frontend Engineer');
    expect(el.querySelector('.track .bar')).not.toBeNull();
    expect(el.querySelector('.count')!.textContent).toBe('0%');
    expect(getComputedStyle(el.querySelector('.count')!).color).not.toBe(getComputedStyle(el.querySelector('.intro-role')!).color);
    // the "E" monogram with its ring sits on the left of the name
    expect(el.querySelector('.intro-mark .letter')!.textContent).toBe('E');
    expect(el.querySelector('.intro-mark circle.ring')).not.toBeNull();
    expect(el.querySelector('.intro-inner')!.firstElementChild!.classList).toContain('intro-mark');
    expect(el.querySelector('canvas')).toBeNull();
    fixture.destroy();
  });

  it('counts to 100, emits reveal, fades out and then emits done', fakeAsync(() => {
    create();
    const reveal = jasmine.createSpy('reveal');
    const done = jasmine.createSpy('done');
    fixture.componentInstance.reveal.subscribe(reveal);
    fixture.componentInstance.done.subscribe(done);
    fixture.detectChanges();

    tick(IntroLoaderComponent.MIN_DURATION / 2);
    const mid = Number(el.querySelector('.count span')!.textContent);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(100);
    expect(reveal).not.toHaveBeenCalled();

    tick(IntroLoaderComponent.MIN_DURATION);
    expect(el.querySelector('.count')!.textContent).toBe('100%');
    expect((el.querySelector('.bar') as HTMLElement).style.transform).toBe('scaleX(1)');
    expect(el.querySelector('.intro')!.classList).toContain('is-complete');

    tick(IntroLoaderComponent.HOLD + 20);
    expect(reveal).toHaveBeenCalledTimes(1);
    expect(el.querySelector('.intro')!.classList).toContain('is-leaving');
    expect(done).not.toHaveBeenCalled();

    tick(IntroLoaderComponent.EXIT + 20);
    expect(done).toHaveBeenCalledTimes(1);
    fixture.destroy();
    discardPeriodicTasks();
  }));
});
