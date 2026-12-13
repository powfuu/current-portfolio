import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, inject } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { Experience } from '../../models/experience.model';
import { ModalService } from '../../services/modal/modal.service';
import { TranslationService, UiText } from '../../services/translation/translation.service';
import { ExperienceModalComponent } from '../experience-modal/experience-modal.component';
import { AsyncPipe } from '@angular/common';
import { UtilService } from '../../services/util/util.service';
import { NgIcon } from '@ng-icons/core';
import { TiltOnHoverDirective } from '../../directives/tilt-on-hover.directive';
import { MotionService } from '../../services/motion/motion.service';

@Component({
  selector: 'app-experience',
  templateUrl: './experience.component.html',
  styleUrls: ['./experience.component.scss'],
  standalone: true,
  imports: [ExperienceModalComponent, AsyncPipe, NgIcon, TiltOnHoverDirective],
})
export class ExperienceComponent implements OnInit, AfterViewInit, OnDestroy {
  private modalService = inject(ModalService);
  private translationService = inject(TranslationService);
  private utilService = inject(UtilService);
  private motion = inject(MotionService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  experience$!: Observable<Experience[]>;
  ui$!: Observable<UiText>;
  experienceSelected!: Experience;
  private sub?: Subscription;
  private ctx?: { revert(): void };
  private rafId = 0;

  ngOnInit(): void {
    this.experience$ = this.translationService.getExperienceData();
    this.ui$ = this.translationService.getUiText();
  }

  ngAfterViewInit(): void {
    // Rebuild whenever the data (language) changes; wait a frame for DOM render.
    this.sub = this.experience$.subscribe(list => {
      this.ctx?.revert();
      this.ctx = undefined;
      cancelAnimationFrame(this.rafId);
      if (list?.length) this.rafId = requestAnimationFrame(() => this.build());
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    cancelAnimationFrame(this.rafId);
    this.ctx?.revert();
  }

  private build(): void {
    const root = this.host.nativeElement;
    this.ctx = this.motion.context(gsap => {
      const timeline = root.querySelector('.timeline');
      const progress = root.querySelector('.timeline-progress');
      if (!timeline) return;
      if (progress) {
        gsap.fromTo(
          progress,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: { trigger: timeline, start: 'top 70%', end: 'bottom 60%', scrub: 0.6 },
          }
        );
      }
      root.querySelectorAll<HTMLElement>('.timeline-item').forEach(item => {
        const set = (on: boolean) => item.classList.toggle('is-active', on);
        const card = item.querySelector('.card');
        const st = { trigger: item, start: 'top 75%' };
        gsap.timeline({
          scrollTrigger: { ...st, onEnter: () => set(true), onEnterBack: () => set(true), onLeaveBack: () => set(false) },
        });
        if (card) {
          gsap.from(card, {
            y: 16,
            opacity: 0,
            duration: 0.6,
            ease: 'expo.out',
            clearProps: 'transform,opacity', // hand the transform back to the tilt directive
            scrollTrigger: { trigger: item, start: 'top 97%', once: true },
          });
        }
      });
      this.motion.refresh();
    }, root);
  }

  openExperienceModal(experience: Experience): void {
    this.experienceSelected = experience;
    this.modalService.openExperienceModal();
  }

  onCardKey(event: Event, experience: Experience): void {
    event.preventDefault();
    this.openExperienceModal(experience);
  }

  getSkillIcon(skill: string): string {
    return this.utilService.getIconForSkill(skill);
  }

  getSkillColor(skill: string): string {
    return this.utilService.getIconColorForSkill(skill);
  }

  /** Role part of "Role ― Company, City". */
  role(exp: Experience): string {
    return exp.title.split('―')[0].trim();
  }

  /** Company/location part of "Role ― Company, City". */
  place(exp: Experience): string {
    return exp.title.split('―')[1]?.trim() ?? exp.company;
  }
}
