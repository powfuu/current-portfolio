import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ChatThreadComponent } from './chat-thread.component';
import { ChatMessage, ChatStateService } from '../../services/chat-state/chat-state.service';

function fakeState() {
  return {
    messages: signal<ChatMessage[]>([
      { id: 0, from: 'bot', html: 'Hola <b>mundo</b>', welcome: true },
      { id: 1, from: 'user', html: '<i>x</i>' },
      { id: 2, from: 'bot', html: 'parcial', streaming: true },
    ]),
    busy: signal(true),
    thinking: signal(false),
    suggestions: signal(['P1', 'P2']),
    ask: jasmine.createSpy('ask'),
    placeholder: () => 'Pregunta',
  };
}

describe('ChatThreadComponent', () => {
  let fixture: ComponentFixture<ChatThreadComponent>;
  let state: ReturnType<typeof fakeState>;

  beforeEach(() => {
    state = fakeState();
    localStorage.setItem('lang', 'es');
    TestBed.configureTestingModule({
      imports: [ChatThreadComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ChatStateService, useValue: state },
      ],
    });
    fixture = TestBed.createComponent(ChatThreadComponent);
    fixture.detectChanges();
  });

  // cv-visual-v2-AC-5
  it('renders bot html, escapes user text and marks the streaming bubble', () => {
    const el: HTMLElement = fixture.nativeElement;
    const msgs = el.querySelectorAll('.msg');
    expect(msgs.length).toBe(3);
    expect(msgs[0].querySelector('b')?.textContent).toBe('mundo');
    expect(msgs[1].querySelector('i')).toBeNull();
    expect(msgs[2].classList).toContain('is-streaming');
    expect(el.querySelector('[role="log"]')?.getAttribute('aria-live')).toBe('polite');
  });

  // cv-visual-v2-AC-5
  it('hides suggestions while busy and sends input on submit when idle', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.chip')).toBeNull();
    state.busy.set(false);
    fixture.detectChanges();
    const chips = el.querySelectorAll<HTMLButtonElement>('.chip');
    expect(chips.length).toBe(2);
    chips[0].click();
    expect(state.ask).toHaveBeenCalledWith('P1');
    const input = el.querySelector('input') as HTMLInputElement;
    input.value = 'hola';
    input.dispatchEvent(new Event('input'));
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    expect(state.ask).toHaveBeenCalledWith('hola');
  });

  it('renders the assistant as plain text under a name row and the user as a bubble', () => {
    const el: HTMLElement = fixture.nativeElement;
    const [bot, user] = Array.from(el.querySelectorAll('.msg'));
    expect(bot.classList).toContain('is-bot');
    expect(bot.querySelector('.who-name')!.textContent).toBe('everit.ai');
    expect(bot.querySelector('.text')).not.toBeNull();
    expect(bot.querySelector('.bubble')).toBeNull();
    expect(user.classList).toContain('is-user');
    expect(user.querySelector('.bubble')).not.toBeNull();
    expect(el.querySelector('.disclaimer')!.textContent).toContain('Everit Jhon');
    expect(el.querySelector('.disclaimer')!.textContent).not.toMatch(/equivoc/i);
  });

  it('shows a "thinking" placeholder while waiting for the first token', () => {
    state.thinking.set(true);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.is-thinking .shimmer')!.textContent).toBe('Pensando…');
  });
});
