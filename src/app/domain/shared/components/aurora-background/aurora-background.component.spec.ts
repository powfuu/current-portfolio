import { TestBed } from '@angular/core/testing';
import { AuroraBackgroundComponent } from './aurora-background.component';

function setup(finePointer: boolean) {
  spyOn(window, 'matchMedia').and.callFake((q: string) => ({
    matches: q.includes('pointer: fine') ? finePointer : false,
    media: q, addEventListener() {}, removeEventListener() {},
  }) as any);
  TestBed.configureTestingModule({ imports: [AuroraBackgroundComponent] });
  const fixture = TestBed.createComponent(AuroraBackgroundComponent);
  fixture.detectChanges();
  return fixture;
}

describe('AuroraBackgroundComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  // cv-visual-v2-AC-3
  it('renders aurora blobs and an enabled spotlight on fine pointers', () => {
    const f = setup(true);
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelectorAll('.aurora-blob').length).toBeGreaterThanOrEqual(3);
    expect(f.componentInstance.spotlightEnabled).toBeTrue();
    expect(el.querySelector('.aurora-spotlight')).not.toBeNull();
  });

  // cv-visual-v2-AC-3
  it('disables the spotlight on coarse pointers', () => {
    const f = setup(false);
    expect(f.componentInstance.spotlightEnabled).toBeFalse();
    expect(f.nativeElement.querySelector('.aurora-spotlight')).toBeNull();
  });

  it('draws a CSS grid with registration crosses, no animated canvas', () => {
    const f = setup(true);
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('.aurora-mesh .mesh-lines')).not.toBeNull();
    expect(el.querySelector('.aurora-mesh .mesh-crosses')).not.toBeNull();
    expect(el.querySelector('canvas')).toBeNull();
  });

  it('draws the grid in once the intro finishes', () => {
    delete document.documentElement.dataset['intro'];
    const f = setup(true);
    const mesh = f.nativeElement.querySelector('.aurora-mesh') as HTMLElement;
    expect(mesh.classList).not.toContain('is-in');
    document.dispatchEvent(new CustomEvent('app:intro'));
    expect(mesh.classList).toContain('is-in');
  });

  it('selects the grid cell under the pointer with a spreadsheet-style name', () => {
    // 1200px wide: lines at 600 - 48 + k*96 → 72, 168, ... ; rows at -1 + k*96
    const a = AuroraBackgroundComponent.cellAt(600, 10, 1200);
    expect(a.left).toBe(552);
    expect(a.top).toBe(-1);
    expect(a.name).toMatch(/^[A-Z]1$/);
    const b = AuroraBackgroundComponent.cellAt(600 + 96, 10 + 96 * 2, 1200);
    expect(b.left).toBe(552 + 96);
    expect(b.top).toBe(96 * 2 - 1);
    expect(b.name.charCodeAt(0)).toBe(a.name.charCodeAt(0) + 1);
    expect(b.name.slice(1)).toBe('3');
  });

  it('shows the selected cell only on fine pointers', () => {
    expect(setup(true).nativeElement.querySelector('.grid-cell')).not.toBeNull();
    TestBed.resetTestingModule();
    (window.matchMedia as jasmine.Spy).and.callFake((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }) as any);
    TestBed.configureTestingModule({ imports: [AuroraBackgroundComponent] });
    const f = TestBed.createComponent(AuroraBackgroundComponent);
    f.detectChanges();
    expect(f.nativeElement.querySelector('.grid-cell')).toBeNull();
  });

  it('uses no mix-blend-mode on the blobs (flickers under scrolling content on some GPUs)', () => {
    const f = setup(true);
    const blob = f.nativeElement.querySelector('.aurora-blob') as HTMLElement;
    expect(getComputedStyle(blob).mixBlendMode).toBe('normal');
  });

  it('removes its pointer listener on destroy', () => {
    const f = setup(true);
    const spy = spyOn(window, 'removeEventListener').and.callThrough();
    f.destroy();
    expect(spy).toHaveBeenCalledWith('pointermove', jasmine.any(Function));
  });
});
