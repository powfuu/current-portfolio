import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { TranslationService } from './translation.service';

describe('TranslationService', () => {
  let service: TranslationService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), provideRouter([])], });
    service = TestBed.inject(TranslationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // cv-redesign-AC-13
  it('emits the CV url for the active language', () => {
    const urls: string[] = [];
    service.getCvUrl().subscribe((u) => urls.push(u));
    localStorage.setItem('lang', 'es');
    service.refreshTranslations();
    localStorage.setItem('lang', 'en');
    service.refreshTranslations();
    expect(urls[urls.length - 2]).toBe('assets/cv-es.pdf');
    expect(urls[urls.length - 1]).toBe('assets/cv-en.pdf');
  });

  // cv-redesign-AC-13
  it('provides UI text per language with all 7 categories', () => {
    let ui: any;
    service.getUiText().subscribe((u) => (ui = u));
    localStorage.setItem('lang', 'en');
    service.refreshTranslations();
    expect(ui.viewProject).toBe('View project');
    expect(Object.keys(ui.categories).length).toBe(7);
    localStorage.setItem('lang', 'es');
    service.refreshTranslations();
    expect(ui.viewProject).toBe('Ver proyecto');
  });
});
