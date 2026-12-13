import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ChatThreadComponent } from '../chat-thread/chat-thread.component';
import { TiltOnHoverDirective } from '../../directives/tilt-on-hover.directive';
import { UtilService } from '../../services/util/util.service';

/** Hero chat: orb header + the shared conversation thread. */
@Component({
  selector: 'app-ai-chatbot',
  templateUrl: './ai-chatbot.component.html',
  styleUrls: ['./ai-chatbot.component.scss'],
  standalone: true,
  imports: [ChatThreadComponent, TiltOnHoverDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AiChatbotComponent {
  private util = inject(UtilService);

  subtitle(): string {
    return this.util.langIsEs()
      ? 'Pregúntame por mi experiencia, stack o proyectos.'
      : 'Ask me about my experience, stack or projects.';
  }
}
