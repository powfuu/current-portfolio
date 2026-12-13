import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { PortfolioService } from './portfolio.service';

describe('PortfolioService', () => {
  let service: PortfolioService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), provideRouter([])], });
    service = TestBed.inject(PortfolioService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // cv-redesign-AC-10
  describe('data integrity', () => {
    const load = (p: string) => fetch('/assets/data/' + p).then((r) => r.json());

    it('EN experience has Capitole current and Profile ended', async () => {
      const exp = await load('en/experience.json');
      expect(exp.length).toBe(5);
      expect(exp[0].title).toContain('Capitole');
      expect(exp[0].date).toBe('JANUARY 2027, PRESENT');
      expect(exp[1].date).toContain('DECEMBER 2026');
      expect(exp[1].description).not.toMatch(/currently|actualmente/i);
    });

    it('ES experience has Capitole current and Profile ended', async () => {
      const exp = await load('es/experience.json');
      expect(exp.length).toBe(5);
      expect(exp[0].title).toContain('Capitole');
      expect(exp[0].date).toBe('ENERO 2027, ACTUALIDAD');
      expect(exp[1].date).toContain('DICIEMBRE 2026');
      expect(exp[1].description).not.toMatch(/currently|actualmente/i);
    });

    it('technologies all have a valid category', async () => {
      const t = await load('technologies.json');
      const cats = ['frontend', 'mobile', 'backend', 'testing', 'tooling', 'ai', 'practices'];
      expect(t.length).toBe(47);
      expect(t.every((x: any) => cats.includes(x.category))).toBeTrue();
    });
  });
});
