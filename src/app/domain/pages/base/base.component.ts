import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';
import { MotionService } from '../../shared/services/motion/motion.service';
import { TranslationService } from '../../shared/services/translation/translation.service';
import { Observable } from 'rxjs';
import { TechnologiesComponent } from '../../shared/components/technologies/technologies.component';
import { ProjectsComponent } from '../../shared/components/projects/projects.component';
import { ExperienceComponent } from '../../shared/components/experience/experience.component';
import { AsyncPipe } from '@angular/common';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';
import { AiChatbotComponent } from '../../shared/components/ai-chatbot/ai-chatbot.component';
import { ChatLauncherComponent } from '../../shared/components/chat-launcher/chat-launcher.component';
@Component({
  selector: 'app-base',
  templateUrl: './base.component.html',
  styleUrls: ['./base.component.scss'],
  standalone: true,
  imports: [
    SidebarComponent,
    ExperienceComponent,
    ProjectsComponent,
    TechnologiesComponent,
    AiChatbotComponent,
    ChatLauncherComponent,
    AsyncPipe
],
})
export class BaseComponent implements OnInit, AfterViewInit, OnDestroy {
  private motion = inject(MotionService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private ctx?: { revert(): void };
  private mo?: MutationObserver;
  private destroyed = false;

  aboutContent$!: Observable<string>;

  constructor(private translationService: TranslationService) {}

  ngOnInit(): void {
    this.aboutContent$ = this.translationService.getAbout();
  }

  ngAfterViewInit(): void {
    this.motion.whenReady().then(() => {
      if (this.destroyed) return;
      this.ctx = this.motion.context(gsap => {
        const wipe = (pre: Element) =>
          gsap.fromTo(pre,
            { clipPath: 'inset(0 0 100% 0)', y: 30 },
            { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 1.1, ease: 'expo.out',
              scrollTrigger: { trigger: pre, start: 'top 85%', once: true } });
        // about content renders async: wipe when the <pre> appears
        const content = this.host.nativeElement.querySelector('.about-content');
        if (!content) return;
        const seen = new WeakSet<Element>();
        const check = () => {
          const pre = content.querySelector('pre');
          if (pre && !seen.has(pre)) { seen.add(pre); wipe(pre); }
        };
        check();
        this.mo = new MutationObserver(check);
        this.mo.observe(content, { childList: true });
        gsap.to(content, { yPercent: -6, ease: 'none',
          scrollTrigger: { trigger: content, start: 'top bottom', end: 'bottom top', scrub: true } });
      }, this.host.nativeElement);
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.mo?.disconnect();
    this.ctx?.revert();
  }
}
