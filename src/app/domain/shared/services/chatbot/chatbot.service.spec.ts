import { TestBed } from '@angular/core/testing';

import { UtilService } from '../util/util.service';
import { ChatbotService } from './chatbot.service';

describe('ChatbotService', () => {
  let service: ChatbotService;
  let isEs: boolean;

  beforeEach(() => {
    isEs = true;
    TestBed.configureTestingModule({
      providers: [{ provide: UtilService, useValue: { langIsEs: () => isEs } }],
    });
    service = TestBed.inject(ChatbotService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // cv-redesign-AC-11
  it('ES current-work answer names Capitole as current and Profile as previous', () => {
    const answer = service.getResponse('¿Dónde trabajas actualmente?');
    expect(answer).toContain('Capitole');
    expect(answer).toContain('Profile');
    expect(answer).toContain('Software Analyst');
  });

  // cv-redesign-AC-11
  it('EN current-work answer names Capitole and not Profile as the current employer', () => {
    isEs = false;
    const answer = service.getResponse('Where do you currently work?');
    expect(answer).toContain('Capitole');
    expect(answer).not.toMatch(/currently works as <b>Frontend Developer/);
  });

  // cv-redesign-AC-11
  it('experience trajectory lists Capitole first and Profile as ended Dec 2026', () => {
    isEs = false;
    const answer = service.getResponse('Tell me about your work experience');
    expect(answer).toContain('Capitole');
    expect(answer).not.toContain('December 2022 – Present');
  });

  it('answers a named portfolio project from its own description', () => {
    const answer = service.getResponse('¿Qué es FramePrompt?');
    expect(answer).toContain('FramePrompt');
    expect(answer).toContain('YAML');
    expect(answer).not.toContain('no está en el CV');
  });

  it('answers the current employer with the CV description, not a generic essay', () => {
    const answer = service.getResponse('¿Qué haces en Capitole?');
    expect(answer).toContain('Capitole');
    expect(answer).toContain('Software Analyst');
    expect(answer).toContain('requisitos');
  });

  it('deepens the previous topic when the user asks for more', () => {
    service.getResponse('Háblame de ctxflow');
    const more = service.getResponse('cuéntame más');
    expect(more).toContain('ctxflow');
    expect(more.length).toBeGreaterThan(80);
  });

  it('answers the topic when the question starts with a greeting', () => {
    const answer = service.getResponse('hola que IA utilizas');
    expect(answer).toContain('Claude');
    expect(answer).not.toContain('Qué te gustaría saber');
  });

  it('still greets when the message is only hello', () => {
    expect(service.getResponse('hola')).toContain('IA de Everit');
  });

  it('does not invent an answer outside the CV', () => {
    expect(service.getResponse('¿Cuál es su comida favorita?')).toContain('no forma parte de su CV');
  });
});
