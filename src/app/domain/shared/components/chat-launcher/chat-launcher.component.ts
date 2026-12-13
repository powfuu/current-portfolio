import { ChangeDetectionStrategy, ChangeDetectorRef, Component, HostListener, ViewChild, inject } from '@angular/core';
import { ChatThreadComponent } from '../chat-thread/chat-thread.component';

/**
 * Always-visible floating orb that opens a panel showing the same conversation
 * as the hero chat (shared ChatStateService).
 */
@Component({
  selector: 'app-chat-launcher',
  standalone: true,
  imports: [ChatThreadComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './chat-launcher.component.html',
  styleUrls: ['./chat-launcher.component.scss'],
})
export class ChatLauncherComponent {
  @ViewChild(ChatThreadComponent) thread?: ChatThreadComponent;

  /** Exit animation length; keep in sync with panelOut / sheetOut in the SCSS (ms). */
  static readonly CLOSE_MS = 260;

  /** Logical state (aria-expanded, launcher icon). */
  open = false;
  /** Panel is in the DOM: stays true while the exit animation plays. */
  rendered = false;
  closing = false;

  private cdr = inject(ChangeDetectorRef);
  private closeTimer = 0;

  toggle(): void {
    if (this.open) return this.close();
    clearTimeout(this.closeTimer);
    this.open = true;
    this.rendered = true;
    this.closing = false;
    // autofocus only with a fine pointer: on phones it would pop the keyboard over the sheet
    const fine = window.matchMedia?.('(pointer: fine)')?.matches ?? false;
    if (fine) setTimeout(() => this.thread?.focus(), 350);
  }

  close(): void {
    if (!this.open) return;
    this.open = false;
    this.closing = true;
    this.cdr.markForCheck();
    this.closeTimer = window.setTimeout(() => {
      this.rendered = false;
      this.closing = false;
      this.cdr.markForCheck();
    }, ChatLauncherComponent.CLOSE_MS);
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape' && this.open) this.close();
  }
}
