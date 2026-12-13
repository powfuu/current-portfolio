import {
  ChangeDetectionStrategy, Component, ElementRef, Input, ViewChild, effect, inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ChatStateService } from '../../services/chat-state/chat-state.service';
import { TranslationService } from '../../services/translation/translation.service';

const COPY = {
  es: { thinking: 'Pensando…', disclaimer: 'Asistente IA de Everit Jhon.' },
  en: { thinking: 'Thinking…', disclaimer: 'Everit Jhon’s AI assistant.' },
};

/** Messages + suggestions + composer bound to the shared ChatStateService. */
@Component({
  selector: 'app-chat-thread',
  templateUrl: './chat-thread.component.html',
  styleUrls: ['./chat-thread.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatThreadComponent {
  @Input() compact = false;
  @ViewChild('log', { static: true }) log!: ElementRef<HTMLElement>;
  @ViewChild('field', { static: true }) field!: ElementRef<HTMLInputElement>;

  readonly state = inject(ChatStateService);
  /** Small UI strings in the active language. */
  readonly copy = toSignal(inject(TranslationService).getLang().pipe(map(l => COPY[l])), { initialValue: COPY.es });
  draft = '';

  constructor() {
    effect(() => {
      this.state.messages();
      this.state.thinking();
      queueMicrotask(() => this.scroll());
    });
  }

  submit(event?: Event): void {
    event?.preventDefault();
    this.state.ask(this.draft);
    this.draft = '';
    this.field.nativeElement.value = '';
  }

  pick(q: string): void {
    this.state.ask(q);
  }

  focus(): void {
    this.field.nativeElement.focus();
  }

  /** Follow new content only if the reader is already near the bottom (or just sent a message). */
  private scroll(): void {
    const el = this.log?.nativeElement;
    if (!el) return;
    const list = this.state.messages();
    const userJustAsked = list[list.length - 1]?.from === 'user';
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
    if (userJustAsked || nearBottom) el.scrollTop = el.scrollHeight;
  }
}
