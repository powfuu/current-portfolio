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

    // cv-visual-v2-AC-4
    for (const lang of ['es', 'en']) {
      it(`${lang} experience entries have company and an existing logo, icon or monogram`, async () => {
        const exp = await load(`${lang}/experience.json`);
        for (const e of exp) {
          expect(e.company).toBeTruthy();
          if (e.logo) {
            const res = await fetch('/' + e.logo, { method: 'HEAD' });
            expect(res.ok).withContext(e.logo).toBeTrue();
          } else {
            expect(e.icon || e.monogram).toBeTruthy();
          }
        }
        expect(exp.map((e: { logo?: string }) => e.logo)).toEqual([
          'assets/companies/capitole.webp',
          'assets/companies/profile.webp',
          'assets/companies/noru.webp',
          'assets/companies/genius-plus.webp',
          undefined,
        ]);
        expect(exp[4].icon).toBe('ionLaptopOutline');
        expect(exp[0].title).toContain('Madrid');
        expect(exp[0].skills).toEqual(exp[1].skills);
        for (const e of exp) {
          for (const l of e.links ?? []) expect(l.iconUrl).withContext(`${e.company} ${l.label}`).toBeTruthy();
        }
      });
    }

    it('technologies all have a valid category', async () => {
      const t = await load('technologies.json');
      const cats = ['frontend', 'mobile', 'backend', 'testing', 'tooling', 'ai', 'practices'];
      expect(t.length).toBe(66);
      const names = t.map((x: { tech: string }) => x.tech);
      for (const n of ['Tauri', 'Electron', 'Java', 'Spring Boot', 'Grok', 'Gemini', 'DeepSeek', 'Cursor', 'ChatGPT', 'MCP', 'AI Agents']) {
        expect(names).withContext(n).toContain(n);
      }
      expect(new Set(t.map((x: { id: number }) => x.id)).size).toBe(66);
      expect(t.every((x: any) => cats.includes(x.category))).toBeTrue();
    });
  });
});
