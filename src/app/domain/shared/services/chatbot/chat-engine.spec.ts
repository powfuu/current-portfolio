import { DEFLECTION, INTENTS, Lang, matchIntent, proYears, respond } from './chat-engine';
import { CASES, Case, MORE_CASES } from './chat-engine.questions';
import { SUGGESTED_QUESTIONS } from './chat-suggestions';
import esProjects from '../../../../../assets/data/es/projects.json';

function rendered(id: string, lang: Lang): string {
  const it = INTENTS.find(i => i.id === id);
  if (!it) throw new Error(`unknown intent ${id}`);
  return typeof it.answer === 'function' ? it.answer(lang) : it.answer[lang];
}

function landsOn(c: Case): boolean {
  const html = respond(c.q, c.lang, { lastHit: null });
  if (c.expect.startsWith('entity:')) return html.includes(c.expect.slice(7)) && html !== DEFLECTION[c.lang];
  if (c.expect === 'missing') return /no aparece en su CV|is not in his CV/.test(html);
  if (c.expect === 'greeting') return /¿Por dónde empezamos\?|Where shall we start\?/.test(html);
  if (c.expect === 'thanks') return /Un placer|My pleasure/.test(html);
  if (c.expect === 'bye') return /Gracias por pasarte|Thanks for stopping by/.test(html);
  if (c.expect === 'deflect') return html === DEFLECTION[c.lang];
  return html === rendered(c.expect, c.lang);
}

describe('everit.ai engine', () => {
  it('answers every question of the battery with the right topic', () => {
    const wrong = [...CASES, ...MORE_CASES]
      .filter(c => !landsOn(c))
      .map(c => `[${c.lang}] ${c.q} → expected ${c.expect}, got ${matchIntent(c.q)?.intent.id ?? 'none'}`);
    expect(wrong).toEqual([]);
  });

  it('gives a real answer to every suggested question, in both languages', () => {
    const empty: string[] = [];
    for (const s of SUGGESTED_QUESTIONS) {
      for (const lang of ['es', 'en'] as const) {
        const html = respond(s[lang], lang, { lastHit: null });
        if (html === DEFLECTION[lang] || /no aparece en su CV|is not in his CV/.test(html)) empty.push(s[lang]);
      }
    }
    expect(empty).toEqual([]);
  });

  it('"¿Has hecho migraciones?" answers about migrations, not about projects', () => {
    const html = respond('¿Has hecho migraciones?', 'es', { lastHit: null });
    expect(html).toContain('migraciones y actualizaciones');
    expect(html).toContain('Capacitor');
    expect(html).not.toContain('proyectos</b>. Algunos destacados');
  });

  it('never claims technologies that are not in the CV', () => {
    for (const q of ['¿Sabes Vue?', '¿Conoces GraphQL?', '¿Tienes experiencia con AWS?', '¿Conoces NestJS?']) {
      expect(respond(q, 'es', { lastHit: null })).toContain('no aparece en su CV');
    }
  });

  it('"java" is matched as a word, so JavaScript is not answered as backend', () => {
    expect(matchIntent('¿Sabes JavaScript?')?.intent.id).toBe('typescript');
    expect(matchIntent('¿Sabes Java?')?.intent.id).toBe('backend');
  });

  it('computes years of experience from the first professional role (Feb 2019)', () => {
    expect(proYears(new Date(2026, 11, 13))).toBe(7);
    expect(proYears(new Date(2027, 1, 2))).toBe(8);
  });

  it('no answer mentions skills that were removed for not being in the CV', () => {
    const all = INTENTS.flatMap(i => (['es', 'en'] as const).map(l => rendered(i.id, l))).join(' ');
    for (const claim of ['AngularJS →', 'Apollo', 'Angular Universal', 'CommonJS', 'GraphQL']) {
      expect(all).not.toContain(claim);
    }
  });

  it('answers with professional experience: projects are only named when asked about projects', () => {
    const allowed = new Set(['projects', 'libraries', 'editor', 'this-site']);
    const names = (esProjects as { title: string }[])
      .map(p => p.title.split(/\s+[—–-]\s+/)[0].trim())
      .filter(n => n.length > 4 && !/^(AI|Luck)$/.test(n));
    const leaks: string[] = [];
    for (const i of INTENTS) {
      if (allowed.has(i.id)) continue;
      for (const lang of ['es', 'en'] as const) {
        const html = rendered(i.id, lang);
        for (const n of names) if (html.includes(n)) leaks.push(`${i.id} → ${n}`);
      }
    }
    expect(leaks).toEqual([]);
  });

  it('falls back to a useful answer for open "how many / can he" questions', () => {
    expect(respond('¿Cuánto llevas?', 'es', { lastHit: null })).toContain('Algunas cifras');
    expect(respond('¿Podría encajar?', 'es', { lastHit: null })).toContain('muy versátil');
  });
});
