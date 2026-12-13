import {
  AfterViewInit, Component, ElementRef, Injector, NgZone, OnDestroy, OnInit, ViewChild,
  afterNextRender, inject,
} from '@angular/core';
import { Observable, combineLatest } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { AsyncPipe, TitleCasePipe } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { TranslationService, UiText } from '../../services/translation/translation.service';
import { TechCategory, Technologies } from '../../models/technologies.model';
import { UtilService } from '../../services/util/util.service';
import { MotionService } from '../../services/motion/motion.service';
import type { TechGalaxyHandle, TechGalaxyItem, TechGalaxyOptions } from './tech-galaxy.scene';

export interface TechGroup {
  category: TechCategory;
  label: string;
  items: Technologies[];
}

const CATEGORY_ORDER: TechCategory[] = ['frontend', 'mobile', 'backend', 'testing', 'tooling', 'ai', 'practices'];

@Component({
  selector: 'app-technologies',
  templateUrl: './technologies.component.html',
  styleUrls: ['./technologies.component.scss'],
  standalone: true,
  imports: [AsyncPipe, TitleCasePipe, NgIcon],
})
export class TechnologiesComponent implements OnInit, AfterViewInit, OnDestroy {
  private translationService = inject(TranslationService);
  private utilService = inject(UtilService);
  private motion = inject(MotionService);
  private ngZone = inject(NgZone);
  private injector = inject(Injector);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  @ViewChild('canvas') canvasRef?: ElementRef<HTMLCanvasElement>;

  technologiesText$!: Observable<string>;
  ui$!: Observable<UiText>;
  groups$!: Observable<TechGroup[]>;

  galaxyEnabled = false;
  galaxyFailed = false;
  highlighted: string | null = null;

  private groups: TechGroup[] = [];
  private handle?: TechGalaxyHandle;
  private loading = false;
  private destroyed = false;
  private io?: IntersectionObserver;
  private ro?: ResizeObserver;
  private ctx?: { revert(): void };
  private animated = false;
  private hlTimer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.technologiesText$ = this.translationService.getTech();
    this.ui$ = this.translationService.getUiText();
    this.groups$ = combineLatest([
      this.translationService.getTechnologiesData(),
      this.translationService.getUiText(),
    ]).pipe(
      map(([techs, ui]) =>
        CATEGORY_ORDER.map(category => ({
          category,
          label: ui.categories[category],
          items: techs.filter(t => t.category === category),
        })).filter(g => g.items.length)
      ),
      tap(groups => {
        this.groups = groups;
        if (groups.length && !this.animated) {
          this.animated = true;
          afterNextRender(() => this.animateList(), { injector: this.injector });
        }
      })
    );
    this.galaxyEnabled =
      this.motion.mode() !== 'reduced' &&
      this.webglAvailable() &&
      !(navigator as any).connection?.saveData;
  }

  ngAfterViewInit(): void {
    const canvas = this.canvasRef?.nativeElement;
    if (!this.galaxyEnabled || !canvas || typeof IntersectionObserver === 'undefined') return;
    const hostEl = canvas.parentElement as HTMLElement;
    this.ngZone.runOutsideAngular(() => {
      this.io = new IntersectionObserver(
        entries => {
          const visible = entries.some(e => e.isIntersecting);
          if (visible && !this.handle && !this.loading) this.start(canvas);
          else this.handle?.setActive(visible);
        },
        { rootMargin: '300px' }
      );
      this.io.observe(hostEl);
      if (typeof ResizeObserver !== 'undefined') {
        this.ro = new ResizeObserver(() => this.handle?.resize());
        this.ro.observe(hostEl);
      }
    });
  }

  private async start(canvas: HTMLCanvasElement): Promise<void> {
    this.loading = true;
    const compact = window.innerWidth < 768;
    const green = getComputedStyle(document.body).getPropertyValue('--green').trim() || '#64ffda';
    const items: TechGalaxyItem[] = this.groups.flatMap(g =>
      g.items.map(t => ({
        tech: t.tech,
        category: t.category,
        color: this.getSkillColor(t.tech) || green,
      }))
    );
    const opts: TechGalaxyOptions = {
      compact,
      dprCap: compact ? 1.25 : 1.5,
      onPick: tech => this.ngZone.run(() => this.pick(tech)),
    };
    try {
      const handle = await this.ngZone.runOutsideAngular(() => this.loadScene(canvas, items, opts));
      if (this.destroyed) handle.dispose();
      else this.handle = handle;
    } catch {
      if (!this.destroyed) this.ngZone.run(() => (this.galaxyFailed = true));
    } finally {
      this.loading = false;
    }
  }

  protected async loadScene(
    canvas: HTMLCanvasElement, items: TechGalaxyItem[], opts: TechGalaxyOptions
  ): Promise<TechGalaxyHandle> {
    const [{ createTechGalaxy }] = await Promise.all([import('./tech-galaxy.scene'), this.fontsReady()]);
    return createTechGalaxy(canvas, items, opts);
  }

  /** Wait (max 1.5s) for the label font so canvas textures don't fall back to another face. */
  private async fontsReady(): Promise<void> {
    const fonts = document.fonts;
    if (!fonts?.load) return;
    const load = fonts.load('600 44px Inter').then(() => fonts.ready).then(() => undefined, () => undefined);
    await Promise.race([load, new Promise<void>(r => setTimeout(r, 1500))]);
  }

  protected webglAvailable(): boolean {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl'));
    } catch {
      return false;
    }
  }

  private pick(tech: string): void {
    this.highlighted = tech;
    clearTimeout(this.hlTimer);
    this.hlTimer = setTimeout(() => (this.highlighted = null), 1200);
    const chip = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.tech-chip'))
      .find(el => el.dataset['tech'] === tech);
    chip?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  private animateList(): void {
    const root = this.host.nativeElement;
    this.ctx = this.motion.context(gsap => {
      const st = { trigger: root.querySelector('.tech-groups'), start: 'top 85%', once: true };
      gsap.from('.tech-group', { y: 30, opacity: 0, stagger: 0.1, clearProps: 'transform,opacity', scrollTrigger: st });
      gsap.from('.tech-chip', { scale: 0.85, opacity: 0, stagger: 0.015, clearProps: 'transform,opacity', scrollTrigger: st });
    }, root);
  }

  highlight(tech: string | null): void {
    this.handle?.highlight(tech);
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    clearTimeout(this.hlTimer);
    this.io?.disconnect();
    this.ro?.disconnect();
    this.handle?.dispose();
    this.ctx?.revert();
  }

  getSkillIcon(skill: string): string {
    return this.utilService.getIconForSkill(skill);
  }

  getSkillColor(skill: string): string {
    return this.utilService.getIconColorForSkill(skill);
  }
}
