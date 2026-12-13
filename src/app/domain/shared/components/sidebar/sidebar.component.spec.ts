import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SidebarComponent } from './sidebar.component';
import { MotionService } from '../../services/motion/motion.service';
import { TranslationService } from '../../services/translation/translation.service';

describe('SidebarComponent', () => {
  let component: SidebarComponent;
  let fixture: ComponentFixture<SidebarComponent>;

  beforeEach(() => {
    localStorage.setItem('lang', 'es');
    TestBed.configureTestingModule({
    imports: [SidebarComponent],
    providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), provideRouter([])],
});
    fixture = TestBed.createComponent(SidebarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // cv-visual-v2-AC-9
  it('shows a plain CV-style headline without the profile photo or greeting', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('img.profile-img')).toBeNull();
    expect(el.querySelector('.hello')).toBeNull();
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Everit Jhon Molero');
    expect(el.querySelector('h3.role')?.textContent?.trim()).toBe('Senior Frontend Engineer');
  });

  // cv-redesign-AC-13
  it('links the CV PDF by language', () => {
    const cv = () => (fixture.nativeElement.querySelector('#cv') as HTMLAnchorElement).getAttribute('href');
    expect(cv()).toMatch(/assets\/cv-es\.pdf$/);
    localStorage.setItem('lang', 'en');
    TestBed.inject(TranslationService).refreshTranslations();
    fixture.detectChanges();
    expect(cv()).toMatch(/assets\/cv-en\.pdf$/);
  });

  // cv-redesign-AC-4
  it('nav anchor click prevents the native hash jump (Lenis owns scrolling)', () => {
    TestBed.inject(TranslationService).aboutSideBar$.next('About');
    fixture.detectChanges();
    const a = fixture.nativeElement.querySelector('main li a') as HTMLAnchorElement;
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    a.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBeTrue();
  });

  // cv-redesign-AC-4
  it('scrolls through MotionService', () => {
    const spy = spyOn(TestBed.inject(MotionService), 'scrollTo');
    component.scrollToSection('projects');
    expect(spy).toHaveBeenCalledWith('#projects');
  });
});
