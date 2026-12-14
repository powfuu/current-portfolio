import { Component, ElementRef, Injector, OnDestroy, OnInit, afterNextRender, inject } from '@angular/core';
import { Observable, combineLatest } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { AsyncPipe, NgTemplateOutlet, TitleCasePipe } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TranslationService, UiText } from '../../services/translation/translation.service';
import { TechCategory, Technologies } from '../../models/technologies.model';
import { UtilService } from '../../services/util/util.service';
import { MotionService } from '../../services/motion/motion.service';

export interface TechGroup {
  category: TechCategory;
  label: string;
  items: Technologies[];
}

export interface TechRow {
  items: Technologies[];
  /** -1 scrolls left, 1 scrolls right. */
  dir: 1 | -1;
  /** Base speed in % of one track per second. */
  speed: number;
}

// AI sits right after frontend: it is part of the daily workflow, not an afterthought
const CATEGORY_ORDER: TechCategory[] = ['frontend', 'ai', 'mobile', 'backend', 'testing', 'tooling', 'practices'];
const ROW_COUNT = 4;
const ROW_SPEEDS = [1.1, 0.8, 1.3, 0.95];
/** Copies per row: one track must cover the visible span plus the wrap distance. */
const COPIES = 3;

export const CATEGORY_ICONS: Record<TechCategory | 'all', string> = {
  all: 'ionAppsOutline',
  frontend: 'ionCodeSlashOutline',
  mobile: 'ionPhonePortraitOutline',
  backend: 'ionServerOutline',
  testing: 'ionFlaskOutline',
  tooling: 'ionConstructOutline',
  ai: 'ionSparklesOutline',
  practices: 'ionLayersOutline',
};

/**
 * Technologies as infinite marquee rows. Rows drift in alternating directions,
 * accelerate with scroll velocity and slow down on hover. A category legend
 * filters (dims) the rest. Hovering the stage parks every row: the rows
 * themselves move, so a hover on a row slips off the cursor. The list toggle
 * parks the marquee and shows a wrapped catalog. Under reduced motion that
 * list is the default.
 */
@Component({
  selector: 'app-technologies',
  templateUrl: './technologies.component.html',
  styleUrls: ['./technologies.component.scss'],
  standalone: true,
  imports: [AsyncPipe, NgTemplateOutlet, TitleCasePipe, NgIcon],
})
export class TechnologiesComponent implements OnInit, OnDestroy {
  private translationService = inject(TranslationService);
  private utilService = inject(UtilService);
  private motion = inject(MotionService);
  private injector = inject(Injector);
  private host: HTMLElement = inject(ElementRef).nativeElement;

  technologiesText$!: Observable<string>;
  ui$!: Observable<UiText>;
  groups$!: Observable<TechGroup[]>;
  rows: TechRow[] = [];

  readonly icons = CATEGORY_ICONS;
  readonly copies = Array.from({ length: COPIES }, (_, i) => i > 0);
  isStatic = false;
  /** User-picked catalog: moving plane, or a still wrapped list. */
  listed = false;
  activeCategory: TechCategory | null = null;

  private ctx?: { revert(): void };
  private tick?: () => void;
  private unpark?: () => void;
  private started = false;

  ngOnInit(): void {
    this.isStatic = this.motion.mode() === 'reduced';
    this.listed = this.isStatic;
    this.technologiesText$ = this.translationService.getTech();
    this.ui$ = this.translationService.getUiText();
    this.groups$ = combineLatest([this.translationService.getTechnologiesData(), this.ui$]).pipe(
      map(([techs, ui]) =>
        CATEGORY_ORDER.map(category => ({
          category,
          label: ui.categories[category],
          items: techs.filter(t => t.category === category),
        })).filter(g => g.items.length)
      ),
      tap(groups => {
        this.rows = this.buildRows(groups);
        if (!this.isStatic && !this.started) {
          this.started = true;
          afterNextRender(() => this.startMarquee(), { injector: this.injector });
        }
      })
    );
  }

  /** Round-robin so every row mixes categories. */
  private buildRows(groups: TechGroup[]): TechRow[] {
    const flat = groups.flatMap(g => g.items);
    return Array.from({ length: ROW_COUNT }, (_, r) => ({
      items: flat.filter((_, i) => i % ROW_COUNT === r),
      dir: r % 2 === 0 ? -1 : 1,
      speed: ROW_SPEEDS[r],
    }));
  }

  private startMarquee(): void {
    const stage = this.host.querySelector<HTMLElement>('.tech-stage');
    if (!stage) return;
    this.ctx = this.motion.context(g => {
      const inners = Array.from(stage.querySelectorAll<HTMLElement>('.tech-row-inner'));
      const pos = inners.map(() => 0);
      // one cruise for the whole plane: a per-row hover slips off as that row scrolls
      const cruise = { v: 1 };
      let boost = 0; // eased current boost
      let boostTo = 0; // target fed by scroll velocity, eased into `boost` so spikes don't snap
      let visible = false;

      const park = () => g.to(cruise, { v: 0, duration: 0.16, ease: 'power3.out', overwrite: true });
      const resume = () => g.to(cruise, { v: 1, duration: 0.55, ease: 'power2.out', overwrite: true });
      stage.addEventListener('pointerenter', park);
      stage.addEventListener('pointerleave', resume);
      this.unpark = () => {
        stage.removeEventListener('pointerenter', park);
        stage.removeEventListener('pointerleave', resume);
      };

      ScrollTrigger.create({
        trigger: stage,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: self => (visible = self.isActive),
        onUpdate: self => (boostTo = Math.max(boostTo, g.utils.clamp(0, 1.4, Math.abs(self.getVelocity()) / 900))),
      });

      g.from(stage.querySelectorAll('.tech-row'), {
        opacity: 0,
        xPercent: i => (i % 2 ? 18 : -18),
        stagger: 0.08,
        duration: 1.2,
        ease: 'expo.out',
        scrollTrigger: { trigger: stage, start: 'top 80%', once: true },
      });

      // seamless: each copy is identical, so wrapping by exactly one copy is invisible
      const wrap = g.utils.wrap(-100 / COPIES, 0);
      this.tick = () => {
        if (!visible || this.listed) return;
        const dt = g.ticker.deltaRatio(60) / 60;
        if (cruise.v < 0.001) { boost = 0; boostTo = 0; }
        else { boostTo *= 0.9; boost += (boostTo - boost) * 0.12; }
        this.rows.forEach((row, i) => {
          const v = row.speed * cruise.v * (1 + boost);
          pos[i] = wrap(pos[i] + row.dir * v * dt);
          inners[i].style.transform = `translate3d(${pos[i]}%, 0, 0)`;
        });
      };
      g.ticker.add(this.tick);
    }, stage);
  }

  setView(list: boolean): void {
    this.listed = list;
  }

  toggleCategory(cat: TechCategory | null): void {
    this.activeCategory = this.activeCategory === cat ? null : cat;
  }

  countOf(groups: TechGroup[], cat: TechCategory): number {
    return groups.find(g => g.category === cat)?.items.length ?? 0;
  }

  ngOnDestroy(): void {
    this.unpark?.();
    if (this.tick) gsap.ticker.remove(this.tick);
    this.ctx?.revert();
  }

  getSkillIcon(skill: string): string {
    return this.utilService.getIconForSkill(skill);
  }

  getSkillColor(skill: string): string {
    return this.utilService.getIconColorForSkill(skill);
  }
}
