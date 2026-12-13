import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { LanguageSelectorComponent } from './language-selector.component';
import { UtilService } from '../../services/util/util.service';
import { TranslationService } from '../../services/translation/translation.service';

describe('LanguageSelectorComponent', () => {
  let fixture: ComponentFixture<LanguageSelectorComponent>;
  let util: jasmine.SpyObj<UtilService>;
  let translation: jasmine.SpyObj<TranslationService>;

  beforeEach(() => {
    util = jasmine.createSpyObj('UtilService', ['langIsEs', 'setLang']);
    util.langIsEs.and.returnValue(true);
    translation = jasmine.createSpyObj('TranslationService', ['refreshTranslations']);
    TestBed.configureTestingModule({
      imports: [LanguageSelectorComponent],
      providers: [
        provideNoopAnimations(),
        { provide: UtilService, useValue: util },
        { provide: TranslationService, useValue: translation },
      ],
    });
    fixture = TestBed.createComponent(LanguageSelectorComponent);
    fixture.detectChanges();
  });

  it('shows the current flag and switches language from the menu', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector<HTMLImageElement>('.current-flag-img')?.getAttribute('src')).toBe('assets/flags/es.jpg');
    (el.querySelector('.pill-trigger') as HTMLElement).click();
    fixture.detectChanges();
    const en = Array.from(el.querySelectorAll<HTMLElement>('.menu-item')).find(i => i.textContent?.includes('en'))!;
    en.click();
    fixture.detectChanges();
    expect(util.setLang).toHaveBeenCalledWith('en');
    expect(translation.refreshTranslations).toHaveBeenCalled();
    expect(el.querySelector('.current-code')?.textContent?.trim()).toBe('en');
  });
});
