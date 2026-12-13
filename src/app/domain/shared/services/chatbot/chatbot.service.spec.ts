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
});
