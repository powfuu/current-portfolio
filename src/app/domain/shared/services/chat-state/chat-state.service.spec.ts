import { TestBed, fakeAsync, tick, flush } from '@angular/core/testing';
import { signal } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ChatStateService, streamSteps } from './chat-state.service';
import { ChatbotService } from '../chatbot/chatbot.service';
import { MotionService } from '../motion/motion.service';
import { TranslationService } from '../translation/translation.service';
import { UtilService } from '../util/util.service';

const ANSWER = 'Hola <b>soy Everit</b> y trabajo en Capitole Consulting desde 2027';

function setup(mode: 'full' | 'reduced'): ChatStateService {
  TestBed.configureTestingModule({
    providers: [
      { provide: MotionService, useValue: { mode: signal(mode) } },
      { provide: TranslationService, useValue: { lang$: new BehaviorSubject('es') } },
      { provide: UtilService, useValue: { langIsEs: () => true } },
      {
        provide: ChatbotService,
        useValue: {
          getResponse: () => ANSWER,
          getWelcomeMessage: () => ({ es: 'Bienvenido', en: 'Welcome' }),
          getSuggestedQuestions: () => [{ es: 'P1', en: 'Q1' }, { es: 'P2', en: 'Q2' }],
        },
      },
    ],
  });
  return TestBed.inject(ChatStateService);
}

describe('ChatStateService', () => {
  // cv-visual-v2-AC-5
  it('streamSteps splits html into growing word steps keeping tags balanced', () => {
    const steps = streamSteps(ANSWER);
    expect(steps.length).toBeGreaterThan(5);
    expect(steps[steps.length - 1]).toBe(ANSWER);
    const mid = steps.find(s => s.includes('<b>') && !s.includes('Everit'))!;
    expect(mid.endsWith('</b>')).toBeTrue();
    for (let i = 1; i < steps.length; i++) expect(steps[i].length).toBeGreaterThanOrEqual(steps[i - 1].length);
  });

  // cv-visual-v2-AC-5
  it('streams the answer word by word in full motion mode', fakeAsync(() => {
    const s = setup('full');
    expect(s.messages().length).toBe(1);
    s.ask('hola');
    expect(s.busy()).toBeTrue();
    expect(s.thinking()).toBeTrue();
    tick(450);
    const bot = s.messages()[2];
    tick(60);
    const partial = s.messages()[2].html;
    expect(partial.length).toBeGreaterThan(0);
    expect(partial.length).toBeLessThan(ANSWER.length);
    flush();
    expect(s.messages()[2].html).toBe(ANSWER);
    expect(s.messages()[2].streaming).toBeFalse();
    expect(s.busy()).toBeFalse();
    expect(bot).toBeDefined();
  }));

  // cv-visual-v2-AC-5
  it('shows the full answer at once under reduced motion', fakeAsync(() => {
    const s = setup('reduced');
    s.ask('hola');
    tick(0);
    expect(s.messages()[2].html).toBe(ANSWER);
    expect(s.busy()).toBeFalse();
    flush();
  }));

  it('removes asked question from suggestions', fakeAsync(() => {
    const s = setup('reduced');
    s.ask('P1');
    flush();
    expect(s.suggestions()).not.toContain('P1');
  }));
});
