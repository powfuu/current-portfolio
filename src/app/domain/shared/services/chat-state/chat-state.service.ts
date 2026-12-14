import { Injectable, NgZone, OnDestroy, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { skip } from 'rxjs/operators';
import { ChatbotService } from '../chatbot/chatbot.service';
import { MotionService } from '../motion/motion.service';
import { TranslationService } from '../translation/translation.service';
import { UtilService } from '../util/util.service';

export interface ChatMessage {
  id: number;
  from: 'user' | 'bot';
  /** Rendered HTML (bot) or plain text (user). Grows while streaming. */
  html: string;
  streaming?: boolean;
  /** For bot answers: the question, so the answer can be re-translated. */
  query?: string;
  welcome?: boolean;
}

const WORD_MS = 28;
const THINK_MS = 450;

/**
 * Cumulative word-by-word snapshots of an HTML answer. Tags are emitted with
 * the following word and any open `<b>` is closed so each step is valid HTML.
 */
export function streamSteps(html: string): string[] {
  const tokens = html.match(/<[^>]+>|[^<\s]+\s*|\s+/g) ?? [];
  const steps: string[] = [];
  let acc = '';
  for (const t of tokens) {
    acc += t;
    if (t.startsWith('<')) continue;
    const open = (acc.match(/<b>/g) ?? []).length - (acc.match(/<\/b>/g) ?? []).length;
    steps.push(open > 0 ? acc + '</b>' : acc);
  }
  if (steps[steps.length - 1] !== html) steps.push(html);
  return steps;
}

/**
 * Single conversation shared by the hero chat and the floating launcher panel.
 * Streams bot answers word by word (instant under reduced motion).
 */
@Injectable({ providedIn: 'root' })
export class ChatStateService implements OnDestroy {
  private bot = inject(ChatbotService);
  private motion = inject(MotionService);
  private util = inject(UtilService);
  private zone = inject(NgZone);

  readonly messages = signal<ChatMessage[]>([]);
  readonly busy = signal(false);
  readonly thinking = signal(false);
  readonly suggestions = signal<string[]>([]);

  private nextId = 0;
  private asked = new Set<string>();
  private timer?: ReturnType<typeof setTimeout>;
  private sub: Subscription;

  constructor() {
    this.messages.set([{ id: this.nextId++, from: 'bot', html: this.welcome(), welcome: true }]);
    this.refreshSuggestions();
    this.sub = inject(TranslationService)
      .lang$.pipe(skip(1))
      .subscribe(() => this.retranslate());
  }

  placeholder(): string {
    return this.util.langIsEs() ? 'Pregúntame sobre Everit...' : 'Ask me about Everit...';
  }

  ask(raw: string): void {
    const text = raw.trim();
    if (!text || this.busy()) return;
    this.asked.add(text);
    this.push({ id: this.nextId++, from: 'user', html: text });
    this.busy.set(true);
    const answer = this.bot.getResponse(text);
    if (this.motion.mode() === 'reduced') {
      this.push({ id: this.nextId++, from: 'bot', html: answer, query: text });
      this.finish();
      return;
    }
    this.thinking.set(true);
    this.timer = setTimeout(() => this.stream(answer, text), THINK_MS);
  }

  private stream(answer: string, query: string): void {
    this.thinking.set(false);
    const id = this.nextId++;
    this.push({ id, from: 'bot', html: '', query, streaming: true });
    const steps = streamSteps(answer);
    let i = 0;
    const step = (): void => {
      const done = i >= steps.length - 1;
      this.patch(id, { html: steps[i++], streaming: !done });
      if (done) this.finish();
      else this.timer = setTimeout(step, WORD_MS);
    };
    step();
  }

  private finish(): void {
    this.busy.set(false);
    this.refreshSuggestions();
  }

  private push(m: ChatMessage): void {
    this.messages.update(list => [...list, m]);
  }

  private patch(id: number, p: Partial<ChatMessage>): void {
    this.zone.run(() => this.messages.update(list => list.map(m => (m.id === id ? { ...m, ...p } : m))));
  }

  private retranslate(): void {
    this.messages.update(list =>
      list.map(m => {
        if (m.welcome) return { ...m, html: this.welcome() };
        if (m.from === 'bot' && m.query && !m.streaming) return { ...m, html: this.bot.getResponse(m.query) };
        return m;
      })
    );
    this.refreshSuggestions();
  }

  private welcome(): string {
    const w = this.bot.getWelcomeMessage();
    return this.util.langIsEs() ? w.es : w.en;
  }

  private refreshSuggestions(): void {
    const es = this.util.langIsEs();
    const pool = this.bot
      .getSuggestedQuestions()
      .map(q => (es ? q.es : q.en))
      .filter(q => !this.asked.has(q));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.suggestions.set(pool.slice(0, 8));
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
    this.sub.unsubscribe();
  }
}
