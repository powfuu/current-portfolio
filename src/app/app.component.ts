import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, NgZone, OnInit, ViewChild } from '@angular/core';
import { inject } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';
import { TranslationService } from './domain/shared/services/translation/translation.service';
import { UtilService } from './domain/shared/services/util/util.service';
import { MotionService } from './domain/shared/services/motion/motion.service';
import { RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { LanguageSelectorComponent } from './domain/shared/components/language-selector/language-selector.component';
import { AuroraBackgroundComponent } from './domain/shared/components/aurora-background/aurora-background.component';
import { CustomCursorComponent } from './domain/shared/components/custom-cursor/custom-cursor.component';
import { ScrollIndicatorComponent } from './domain/shared/components/scroll-indicator/scroll-indicator.component';
import { IntroLoaderComponent } from './domain/shared/components/intro-loader/intro-loader.component';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    standalone: true,
    imports: [
    FormsModule,
    RouterOutlet,
    LanguageSelectorComponent,
    AuroraBackgroundComponent,
    CustomCursorComponent,
    ScrollIndicatorComponent,
    IntroLoaderComponent,
],
})
export class AppComponent implements OnInit, AfterViewInit {
  langState: string = 'es';
  theme: string = 'dark';
  loadingScreen: boolean = true;
  showIntro: boolean = true;
  @ViewChild('progressBar', { static: true }) progressBar!: ElementRef<HTMLElement>;
  @ViewChild('controls') controls?: ElementRef<HTMLElement>;

  constructor(
    private ngZone: NgZone,
    private translationService: TranslationService,
    private utilService: UtilService,
    private motion: MotionService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.initVercelAnalyticsAndSpeedInsights();
    this.initTheme();
    this.initLang();
    this.applyTheme(this.theme);
    this.refreshTranslations();
  }

  ngAfterViewInit(): void {
    // scroll progress bar
    this.ngZone.runOutsideAngular(() => {
      // ponytail: direct style write, rAF-throttled; no change detection per scroll event
      let queued = false;
      const bar = this.progressBar.nativeElement;
      let lastY = window.scrollY;
      const paint = (): void => {
        queued = false;
        const y = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = `scaleX(${docHeight > 0 ? y / docHeight : 0})`;
        // mobile controls hide while scrolling down, return on scroll up (CSS scopes it to ≤1000px)
        if (Math.abs(y - lastY) > 6) {
          this.controls?.nativeElement.classList.toggle('is-hidden', y > lastY && y > 120);
          lastY = y;
        }
      };
      window.addEventListener('scroll', () => {
        if (!queued) {
          queued = true;
          requestAnimationFrame(paint);
        }
      }, { passive: true });
      paint();
    });
  }

  refreshTranslations(): void {
    this.translationService.refreshTranslations();
  }

  initVercelAnalyticsAndSpeedInsights(): void {
    inject();
    injectSpeedInsights();
  }

  changeStateLanguage(e: Event): void {
    const lang = (e.target as HTMLSelectElement).value;
    this.utilService.setLang(lang as 'es' | 'en');
    this.refreshTranslations();
  }

  initTheme(): void {
    this.theme = localStorage.getItem('theme') || 'dark';
  }

  initLang(): void {
    this.langState = this.utilService.lang();
    this.utilService.setLang(this.langState as 'es' | 'en');
  }

  /** The intro loader finished counting: mount the app under it while its iris opens. */
  onIntroReveal(): void {
    if (!this.loadingScreen) return;
    this.loadingScreen = false;
    this.motion.init();
    document.documentElement.dataset['intro'] = 'done';
    document.dispatchEvent(new CustomEvent('app:intro'));
    setTimeout(() => this.motion.refresh(), 0);
  }

  toggleTheme(event: MouseEvent): void {
    const newTheme = this.theme === 'light' ? 'dark' : 'light';
    const root = document.documentElement;
    const swap = () => {
      this.theme = newTheme;
      this.applyTheme(newTheme);
      localStorage.setItem('theme', newTheme);
    };

    // No View Transitions: cross-fade colours briefly instead of a hard cut.
    if (!(document as any).startViewTransition) {
      root.classList.add('theme-fade');
      swap();
      setTimeout(() => root.classList.remove('theme-fade'), 450);
      return;
    }

    const x = event.clientX;
    const y = event.clientY;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    // `theme-switching` kills CSS transitions while the snapshots are taken, so the
    // new view is captured with its final colours instead of mid-fade (which made
    // the page keep shifting once the reveal ended).
    root.classList.add('theme-switching');
    const transition = (document as any).startViewTransition(() => {
      swap();
      this.cdr.detectChanges();
    });

    transition.ready.then(() => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 650,
          easing: 'cubic-bezier(0.45, 0, 0.2, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    });
    transition.finished.finally(() => root.classList.remove('theme-switching'));
  }

  private applyTheme(theme: string): void {
    document.body.className = theme;
  }
}
