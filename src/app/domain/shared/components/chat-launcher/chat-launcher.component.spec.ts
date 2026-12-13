import { signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ChatLauncherComponent } from './chat-launcher.component';
import { ChatMessage, ChatStateService } from '../../services/chat-state/chat-state.service';

class FakeIO {
  static last: FakeIO;
  constructor(public cb: (e: Partial<IntersectionObserverEntry>[]) => void) {
    FakeIO.last = this;
  }
  observe(): void {
    return;
  }
  disconnect(): void {
    return;
  }
}

describe('ChatLauncherComponent', () => {
  let fixture: ComponentFixture<ChatLauncherComponent>;
  const origIO = window.IntersectionObserver;
  let hero: HTMLElement;

  beforeEach(() => {
    hero = document.createElement('div');
    hero.id = 'about';
    document.body.appendChild(hero);
    (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = FakeIO;
    TestBed.configureTestingModule({
      imports: [ChatLauncherComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ChatStateService,
          useValue: {
            messages: signal<ChatMessage[]>([{ id: 0, from: 'bot', html: 'Bienvenido', welcome: true }]),
            busy: signal(false),
            thinking: signal(false),
            suggestions: signal([]),
            ask: () => undefined,
            placeholder: () => '',
          },
        },
      ],
    });
    fixture = TestBed.createComponent(ChatLauncherComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    hero.remove();
    (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = origIO;
  });

  const el = (): HTMLElement => fixture.nativeElement;
  const btn = (): HTMLButtonElement => el().querySelector('.chat-launcher') as HTMLButtonElement;

  // cv-visual-v2-AC-6
  it('launcher is always rendered and focusable', () => {
    expect(btn()).not.toBeNull();
    expect(btn().disabled).toBeFalse();
  });

  // cv-visual-v2-AC-6
  it('opens a panel with the shared conversation, toggles aria-expanded and closes on Escape', fakeAsync(() => {
    expect(btn().getAttribute('aria-expanded')).toBe('false');
    btn().click();
    fixture.detectChanges();
    expect(btn().getAttribute('aria-expanded')).toBe('true');
    const panel = el().querySelector('.chat-panel') as HTMLElement;
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.hasAttribute('data-lenis-prevent')).toBeTrue();
    expect(panel.textContent).toContain('Bienvenido');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    // closes logically at once, but the panel stays to play its exit animation
    expect(btn().getAttribute('aria-expanded')).toBe('false');
    expect(el().querySelector('.chat-panel')!.classList).toContain('is-closing');
    tick(ChatLauncherComponent.CLOSE_MS);
    fixture.detectChanges();
    expect(el().querySelector('.chat-panel')).toBeNull();
    tick(400);
  }));
});
