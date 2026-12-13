import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AuroraBackgroundComponent } from './aurora-background.component';
import { MotionService } from '../../services/motion/motion.service';

function setup(mode: 'full' | 'lite' | 'reduced', finePointer: boolean) {
  spyOn(window, 'matchMedia').and.callFake((q: string) => ({
    matches: q.includes('pointer: fine') ? finePointer : false,
    media: q, addEventListener() {}, removeEventListener() {},
  }) as any);
  TestBed.configureTestingModule({
    imports: [AuroraBackgroundComponent],
    providers: [{ provide: MotionService, useValue: { mode: signal(mode), context: () => ({ revert() {} }) } }],
  });
  const fixture = TestBed.createComponent(AuroraBackgroundComponent);
  fixture.detectChanges();
  return fixture;
}

describe('AuroraBackgroundComponent', () => {
  // cv-visual-v2-AC-3
  it('renders aurora blobs and an enabled spotlight on fine pointer in full mode', () => {
    const f = setup('full', true);
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelectorAll('.aurora-blob').length).toBeGreaterThanOrEqual(3);
    expect(f.componentInstance.spotlightEnabled).toBeTrue();
    expect(el.querySelector('.aurora-spotlight')).not.toBeNull();
  });

  // cv-visual-v2-AC-3
  it('disables the spotlight on coarse pointers', () => {
    const f = setup('lite', false);
    expect(f.componentInstance.spotlightEnabled).toBeFalse();
    expect(f.nativeElement.querySelector('.aurora-spotlight')).toBeNull();
  });

  // cv-visual-v2-AC-3
  it('disables the spotlight and marks static under reduced motion', () => {
    const f = setup('reduced', true);
    expect(f.componentInstance.spotlightEnabled).toBeFalse();
    expect(f.nativeElement.querySelector('.aurora').classList).toContain('is-static');
  });
});
