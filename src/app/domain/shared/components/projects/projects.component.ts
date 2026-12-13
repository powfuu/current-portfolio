import { AfterViewInit, Component, ElementRef, OnInit, OnDestroy, signal, computed, inject, NgZone, ChangeDetectorRef } from '@angular/core';
import { Subscription, Observable } from 'rxjs';
import { Projects } from '../../models/projects.model';
import { ModalService } from '../../services/modal/modal.service';
import { TranslationService, UiText } from '../../services/translation/translation.service';
import { ProjectsModalComponent } from '../projects-modal/projects-modal.component';
import { AsyncPipe } from '@angular/common';
import { UtilService } from '../../services/util/util.service';
import { NgIcon } from '@ng-icons/core';
import { MotionService } from '../../services/motion/motion.service';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TiltOnHoverDirective } from '../../directives/tilt-on-hover.directive';

@Component({
  selector: 'app-projects',
  templateUrl: './projects.component.html',
  styleUrls: ['./projects.component.scss'],
  standalone: true,
  imports: [ProjectsModalComponent, AsyncPipe, NgIcon, TiltOnHoverDirective],
})
export class ProjectsComponent implements OnInit, AfterViewInit, OnDestroy {
  private motion = inject(MotionService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private ngZone = inject(NgZone);
  private cdr = inject(ChangeDetectorRef);
  private ctx?: { revert(): void };
  private pageCtx?: { revert(): void };
  private destroyed = false;
  private rafId = 0;
  ui$!: Observable<UiText>;
  projectsText$!: Observable<string>;
  projectSelected!: Projects;

  private sub!: Subscription;
  private readonly allProjects = signal<Projects[]>([]);
  private readonly pageSize = 6;

  readonly currentPage = signal(1);
  readonly totalPages = computed(() => Math.ceil(this.allProjects().length / this.pageSize));

  readonly paginatedProjects = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.allProjects().slice(start, start + this.pageSize);
  });

  readonly visiblePages = computed<(number | null)[]>(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | null)[] = [1];
    if (current > 3) pages.push(null);
    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i);
    if (current < total - 2) pages.push(null);
    pages.push(total);
    return pages;
  });

  constructor(
    private modalService: ModalService,
    private translationService: TranslationService,
    private utilService: UtilService
  ) {}

  ngOnInit(): void {
    this.projectsText$ = this.translationService.getProjectsText();
    this.ui$ = this.translationService.getUiText();
    this.sub = this.translationService.getProjectsData().subscribe(projects => {
      this.allProjects.set(projects);
      this.currentPage.set(1);
      if (this.viewReady) this.scheduleEntrance();
    });
  }

  private viewReady = false;

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.scheduleEntrance();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.sub?.unsubscribe();
    this.pageCtx?.revert();
    cancelAnimationFrame(this.rafId);
    this.ctx?.revert();
  }

  /** One entrance. Cards are already hidden (.is-pending), so this only plays forward. */
  private reveal(g: { fromTo: Function }, els: ArrayLike<Element>): void {
    const fresh = Array.from(els).filter(el => !el.hasAttribute('data-revealed'));
    if (!fresh.length) return;
    fresh.forEach(el => {
      el.setAttribute('data-revealed', '');
      el.classList.remove('is-pending');
    });
    g.fromTo(fresh,
      { autoAlpha: 0, y: 16 },
      {
        autoAlpha: 1, y: 0,
        stagger: 0.05, duration: 0.6, ease: 'power3.out', overwrite: 'auto',
        clearProps: 'opacity,visibility,transform',
      });
  }

  /** Scroll-driven card entrance. clearProps hands `transform` back to the tilt directive. */
  private scheduleEntrance(): void {
    this.ctx?.revert();
    this.ctx = undefined;
    cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame(() => {
      if (this.destroyed || this.motion.mode() === 'reduced') return;
      const root = this.host.nativeElement;
      const cards = root.querySelectorAll('.project-card');
      if (!cards.length) return;
      this.ctx = this.motion.context(g => {
        ScrollTrigger.batch(cards, {
          start: 'top 90%',
          once: true,
          onEnter: batch => this.reveal(g, batch),
        });
      }, root);
    });
  }

  changePage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    const swap = () => {
      this.currentPage.set(page);
      this.motion.scrollTo('#projects');
    };
    const cards = this.host.nativeElement.querySelectorAll('.project-card');
    if (this.motion.mode() === 'reduced' || !cards.length) {
      swap();
      return;
    }
    this.pageCtx?.revert();
    this.pageCtx = this.motion.context(g => {
      g.to(cards, {
        autoAlpha: 0, y: -10, stagger: 0.02, duration: 0.2, ease: 'power2.in',
        // GSAP ticks outside the zone: re-enter it so the swap renders, then animate the NEW cards.
        onComplete: () => this.ngZone.run(() => {
          if (this.destroyed) return;
          swap();
          this.cdr.detectChanges(); // new cards mount already hidden (.is-pending)
          this.reveal(g, this.host.nativeElement.querySelectorAll('.project-card'));
        }),
      });
    }, this.host.nativeElement);
  }

  openProjectsModal(project: Projects): void {
    this.projectSelected = project;
    this.modalService.openProjectsModal();
  }

  cover(p: Projects): string {
    return p.imgs?.[0] ?? p.img;
  }

  isSvg(path: string): boolean {
    return path.endsWith('.svg');
  }

  imgSmall(path: string): string {
    return this.utilService.imgSmall(path);
  }

  imgSrcset(path: string): string | null {
    return this.utilService.imgSrcset(path);
  }

  getSkillIcon(skill: string): string {
    return this.utilService.getIconForSkill(skill);
  }

  getSkillColor(skill: string): string {
    return this.utilService.getIconColorForSkill(skill);
  }

  trackByFn(index: number, _item: unknown): number {
    return index;
  }
}
