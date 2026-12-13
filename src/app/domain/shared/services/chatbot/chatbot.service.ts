import { Injectable } from '@angular/core';
import { UtilService } from '../util/util.service';
import { EngineState, respond } from './chat-engine';
import { SUGGESTED_QUESTIONS } from './chat-suggestions';

/**
 * everit.ai: answers questions about Everit from his CV and portfolio data.
 * All the matching and the grounded answers live in `chat-engine.ts`.
 */
@Injectable({
  providedIn: 'root',
})
export class ChatbotService {
  private state: EngineState = { lastHit: null };

  constructor(private utilService: UtilService) {}

  getResponse(input: string): string {
    return respond(input, this.utilService.langIsEs() ? 'es' : 'en', this.state);
  }

  /** Suggestions shown under the chat. Every one maps to a grounded answer. */
  getSuggestedQuestions(): { es: string; en: string }[] {
    return SUGGESTED_QUESTIONS;
  }

  getWelcomeMessage(): { es: string; en: string } {
    return {
      es: 'Soy la <b>IA de Everit</b>. Te cuento su experiencia, su rol actual, sus proyectos y su stack. ¿Qué te gustaría saber?',
      en: 'I\'m <b>Everit\'s AI</b>. I can tell you about his experience, current role, projects and stack. What would you like to know?',
    };
  }
}
