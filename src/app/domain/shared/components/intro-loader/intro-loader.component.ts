import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  NgZone,
  OnDestroy,
  Output,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { PortfolioService } from '../../services/portfolio/portfolio.service';
import { UtilService } from '../../services/util/util.service';
import { CurrentRole, toCurrentRole } from '../../models/current-role';

/**
 * Minimal full-screen intro: the name rises into place, a hairline fills and a
 * green percentage runs to 100. Progress follows the real page load (holds at
 * 96 until `load` fires). Then `reveal` fires so the app mounts underneath, the
 * overlay fades away, and `done` fires.
 * Runs outside Angular; only the two outputs re-enter the zone.
 */
@Component({
  selector: 'app-intro-loader',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './intro-loader.component.html',
  styleUrls: ['./intro-loader.component.scss'],
})
export class IntroLoaderComponent implements AfterViewInit, OnDestroy {
  /** Minimum time the counter takes to reach 100 (ms). */
  static readonly MIN_DURATION = 1900;
  /** Hold after 100 before leaving (ms). */
  static readonly HOLD = 180;
  /** Exit fade duration; keep in sync with the SCSS transition (ms). */
  static readonly EXIT = 700;
  /** Never wait for `load` longer than this (ms). */
  static readonly MAX_WAIT = 4000;

  @Output() reveal = new EventEmitter<void>();
  @Output() done = new EventEmitter<void>();

  @ViewChild('root', { static: true }) rootRef!: ElementRef<HTMLElement>;
  @ViewChild('count', { static: true }) countRef!: ElementRef<HTMLElement>;
  @ViewChild('bar', { static: true }) barRef!: ElementRef<HTMLElement>;

  /** Current position, presented under the role once the data arrives. */
  readonly current = signal<CurrentRole | null>(null);

  private zone = inject(NgZone);
  private portfolio = inject(PortfolioService);
  private util = inject(UtilService);
  private sub?: Subscription;
  private raf = 0;
  private timers: number[] = [];
  private start = 0;
  private loaded = false;
  private finished = false;
  private onLoad = () => (this.loaded = true);

  ngAfterViewInit(): void {
    this.sub = this.portfolio.getExperience().subscribe({
      next: list => list.length && this.current.set(toCurrentRole(list[0], this.util.lang())),
      error: () => this.current.set(null),
    });
    this.loaded = typeof document === 'undefined' || document.readyState === 'complete';
    if (!this.loaded) window.addEventListener('load', this.onLoad, { once: true });
    this.start = Date.now();
    this.zone.runOutsideAngular(() => {
      this.raf = requestAnimationFrame(this.frame);
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    cancelAnimationFrame(this.raf);
    this.timers.forEach(t => clearTimeout(t));
    window.removeEventListener('load', this.onLoad);
  }

  private frame = (): void => {
    const t = Date.now() - this.start;
    const ready = this.loaded || t > IntroLoaderComponent.MAX_WAIT;
    const k = Math.min(1, t / IntroLoaderComponent.MIN_DURATION);
    const eased = 1 - Math.pow(1 - k, 3);
    const p = Math.round(ready ? eased * 100 : Math.min(96, eased * 100));

    this.countRef.nativeElement.textContent = String(p);
    this.barRef.nativeElement.style.transform = `scaleX(${p / 100})`;

    if (p >= 100 && !this.finished) {
      this.finished = true;
      this.rootRef.nativeElement.classList.add('is-complete');
      this.timers.push(window.setTimeout(() => this.exit(), IntroLoaderComponent.HOLD));
      return;
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  private exit(): void {
    this.zone.run(() => this.reveal.emit());
    this.rootRef.nativeElement.classList.add('is-leaving');
    this.timers.push(
      window.setTimeout(() => this.zone.run(() => this.done.emit()), IntroLoaderComponent.EXIT)
    );
  }
}
