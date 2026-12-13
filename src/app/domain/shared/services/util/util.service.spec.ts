import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';

import { UtilService } from './util.service';

describe('UtilService', () => {
  let service: UtilService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideNoopAnimations(), provideRouter([])], });
    service = TestBed.inject(UtilService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // cv-redesign-AC-8
  it('imgSmall derives the -sm variant only for webp', () => {
    expect(service.imgSmall('assets/projects/a.webp')).toBe('assets/projects/a-sm.webp');
    expect(service.imgSmall('assets/projects/a.svg')).toBe('assets/projects/a.svg');
    expect(service.imgSmall('assets/projects/a.png')).toBe('assets/projects/a.png');
  });

  // cv-redesign-AC-8
  it('imgSrcset returns a srcset only for webp', () => {
    expect(service.imgSrcset('assets/projects/a.webp')).toBe(
      'assets/projects/a-sm.webp 800w, assets/projects/a.webp 1600w'
    );
    expect(service.imgSrcset('assets/projects/a.svg')).toBeNull();
    expect(service.imgSrcset('assets/projects/a.png')).toBeNull();
  });
});
