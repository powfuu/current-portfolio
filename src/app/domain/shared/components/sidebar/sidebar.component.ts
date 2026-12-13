import { AfterViewInit, Component, ElementRef, HostListener, NgZone, OnDestroy, OnInit, effect, inject, untracked } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { TranslationService } from '../../services/translation/translation.service';
import { PortfolioService } from '../../services/portfolio/portfolio.service';
import { CurrentRole, toCurrentRole } from '../../models/current-role';
import { NgIcon } from '@ng-icons/core';
import { MotionService } from '../../services/motion/motion.service';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss'],
  standalone: true,
  imports: [NgIcon, AsyncPipe],
})
export class SidebarComponent implements OnInit, AfterViewInit, OnDestroy {
  private motion = inject(MotionService);
  private ngZone = inject(NgZone);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private ctx?: { revert(): void };
  private triggers: ScrollTrigger[] = [];
  private cleanups: (() => void)[] = [];
  private destroyed = false;
  private lastEpoch = 0;
  private epochFx = effect(() => {
    const e = this.motion.epoch();
    if (e === this.lastEpoch) return;
    this.lastEpoch = e;
    untracked(() => this.restartMotion());
  });
  private portfolio = inject(PortfolioService);
  current$!: Observable<CurrentRole | null>;
  cvUrl$!: Observable<string>;
  activeSection: string = 'about';
  description$!: Observable<string>;
  about$!: Observable<string>;
  experience$!: Observable<string>;
  projects$!: Observable<string>;
  technologies$!: Observable<string>;

  navItems: { id: string; icon: string; label$: Observable<string> }[] = [];

  constructor(
    private router: Router,
    private translationService: TranslationService
  ) {}

  ngOnInit(): void {
    this.cvUrl$ = this.translationService.getCvUrl();
    this.current$ = this.translationService.getLang().pipe(
      switchMap(lang =>
        this.portfolio.getExperience().pipe(
          map(list => (list.length ? toCurrentRole(list[0], lang) : null)),
          catchError(() => of(null))
        )
      )
    );
    this.description$ = this.translationService.getDescription();
    this.about$ = this.translationService.getAboutSideBar();
    this.experience$ = this.translationService.getExperience();
    this.projects$ = this.translationService.getProjects();
    this.technologies$ = this.translationService.getTech();

    this.navItems = [
      { id: 'about', icon: 'ionPersonOutline', label$: this.about$ },
      { id: 'experience', icon: 'ionBriefcaseOutline', label$: this.experience$ },
      { id: 'projects', icon: 'ionGridOutline', label$: this.projects$ },
      { id: 'technologies', icon: 'ionCodeSlashOutline', label$: this.technologies$ },
    ];
  }

  ngAfterViewInit(): void {
    this.motion.whenReady().then(() => {
      if (this.destroyed || this.motion.mode() === 'reduced') return;
      const root = document.documentElement;
      if (root.dataset['intro'] === 'done') return this.startMotion();
      const go = () => {
        document.removeEventListener('app:intro', go);
        clearTimeout(t);
        if (!this.destroyed && !this.ctx) this.startMotion();
      };
      // ponytail: safety timeout if the loader never signals | upgrade: drop once app:intro is guaranteed
      const t = setTimeout(go, 4000);
      document.addEventListener('app:intro', go);
      this.cleanups.push(() => { document.removeEventListener('app:intro', go); clearTimeout(t); });
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.cleanups.forEach(fn => fn());
    this.triggers.forEach(t => t.kill());
    this.ctx?.revert();
  }

  /** Reduced-motion changed mid-session: MotionService already reverted contexts and killed triggers; rebuild ours. */
  private restartMotion(): void {
    if (this.destroyed) return;
    this.cleanups.forEach(fn => fn());
    this.cleanups = [];
    this.triggers.forEach(t => t.kill());
    this.triggers = [];
    this.ctx?.revert();
    this.ctx = undefined;
    this.host.nativeElement.querySelector('.sidebar-content')?.classList.remove('intro-done');
    if (this.motion.mode() !== 'reduced') this.startMotion();
  }

  private startMotion(): void {
    const el = this.host.nativeElement;
    const wrap = el.querySelector('.sidebar-content');
    const q = (n: string) => el.querySelectorAll(`[data-anim="${n}"]`);
    this.ctx = this.motion.context(gsap => {
      gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => wrap?.classList.add('intro-done') })
        .fromTo(q('name'), { clipPath: 'inset(0 100% 0 0)', opacity: 1 }, { clipPath: 'inset(0 0% 0 0)', duration: 1 }, 0)
        .fromTo(q('title'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.7 }, 0.2)
        .fromTo(q('desc'), { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.8 }, 0.4)
        .fromTo(q('nav'), { x: -24, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.06, duration: 0.6 }, 0.5)
        .fromTo(q('social'), { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, stagger: 0.05, duration: 0.6, ease: 'back.out(2)' }, 0.9);

      if (window.matchMedia?.('(pointer: fine)').matches) {
        el.querySelectorAll<HTMLElement>('.social-icon').forEach(icon => {
          const x = gsap.quickTo(icon, 'x', { duration: 0.4, ease: 'power3' });
          const y = gsap.quickTo(icon, 'y', { duration: 0.4, ease: 'power3' });
          const move = (e: PointerEvent) => {
            const r = icon.getBoundingClientRect();
            const k = (v: number, c: number, s: number) => Math.max(-6, Math.min(6, ((v - c) / s) * 12));
            x(k(e.clientX, r.left + r.width / 2, r.width));
            y(k(e.clientY, r.top + r.height / 2, r.height));
          };
          const leave = () => { x(0); y(0); };
          icon.addEventListener('pointermove', move);
          icon.addEventListener('pointerleave', leave);
          this.cleanups.push(() => {
            icon.removeEventListener('pointermove', move);
            icon.removeEventListener('pointerleave', leave);
          });
        });
      }
    }, el);

    this.triggers = this.navItems.flatMap(({ id }) => {
      const trigger = document.getElementById(id);
      if (!trigger) return [];
      return [ScrollTrigger.create({
        trigger, start: 'top center', end: 'bottom center',
        onToggle: s => s.isActive && this.ngZone.run(() => this.setActive(id)),
      })];
    });
  }

  private setActive(id: string) {
    if (id === this.activeSection) return;
    this.activeSection = id;
    this.router.navigate([], { fragment: id });
  }

  scrollToSection(sectionId: string) {
    this.motion.scrollTo(sectionId === 'about' ? 0 : '#' + sectionId);
  }

  @HostListener('window:scroll')
  onScroll() {
    if (this.triggers.length && window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 50) return;

    const atBottom = (window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight - 50;

    if (atBottom) {
      this.setActive('technologies');
      return;
    }

    const offset = window.innerHeight * 0.55;
    const above = (id: string) => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top <= offset : false;
    };

    let active = 'about';
    if (above('technologies')) active = 'technologies';
    else if (above('projects')) active = 'projects';
    else if (above('experience')) active = 'experience';

    this.setActive(active);
  }
}
