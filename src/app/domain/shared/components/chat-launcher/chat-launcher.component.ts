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

  open = false;

  private cdr = inject(ChangeDetectorRef);

  toggle(): void {
    this.open = !this.open;
    // autofocus only with a fine pointer: on phones it would pop the keyboard over the sheet
    const fine = window.matchMedia?.('(pointer: fine)')?.matches ?? false;
    if (this.open && fine) setTimeout(() => this.thread?.focus(), 350);
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape' && this.open) {
      this.open = false;
      this.cdr.markForCheck();
    }
  }
}
