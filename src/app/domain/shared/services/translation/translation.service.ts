import { Injectable } from '@angular/core';
import { UtilService } from '../util/util.service';
import {
  BehaviorSubject,
  distinctUntilChanged,
  first,
  forkJoin,
  map,
  Observable,
  take,
} from 'rxjs';
import { Experience } from '../../models/experience.model';
import { Projects } from '../../models/projects.model';
import { PortfolioService } from '../portfolio/portfolio.service';
import { TechCategory, Technologies } from '../../models/technologies.model';

export interface UiText {
  viewProject: string;
  visit: string;
  stack: string;
  technologies: string;
  current: string;
  allCategories: string;
  techSubtitle: string;
  techView: string;
  techViewFlow: string;
  techViewList: string;
  imageN: string;
  prevImage: string;
  nextImage: string;
  expandImage: string;
  close: string;
  closeFullscreen: string;
  categories: Record<TechCategory, string>;
}

const UI_TEXT: Record<'es' | 'en', UiText> = {
  es: {
    viewProject: 'Ver proyecto',
    visit: 'Visitar',
    stack: 'STACK',
    technologies: 'TECNOLOGÍAS',
    current: 'Actual',
    allCategories: 'Todas',
    techSubtitle: 'El stack con el que diseño, construyo y despliego productos, con la IA integrada en mi flujo de trabajo diario.',
    techView: 'Vista de tecnologías',
    techViewFlow: 'En movimiento',
    techViewList: 'Listado',
    imageN: 'Imagen',
    prevImage: 'Imagen anterior',
    nextImage: 'Imagen siguiente',
    expandImage: 'Ampliar imagen',
    close: 'Cerrar',
    closeFullscreen: 'Cerrar pantalla completa',
    categories: {
      frontend: 'Frontend',
      mobile: 'Móvil y escritorio',
      backend: 'Backend y datos',
      testing: 'Testing',
      tooling: 'Herramientas y DevOps',
      ai: 'IA',
      practices: 'Arquitectura y prácticas',
    },
  },
  en: {
    viewProject: 'View project',
    visit: 'Visit',
    stack: 'STACK',
    technologies: 'TECHNOLOGIES',
    current: 'Current',
    allCategories: 'All',
    techSubtitle: 'The stack I use to design, build and ship products, with AI built into my daily workflow.',
    techView: 'Technologies view',
    techViewFlow: 'Moving',
    techViewList: 'List',
    imageN: 'Image',
    prevImage: 'Previous image',
    nextImage: 'Next image',
    expandImage: 'Expand image',
    close: 'Close',
    closeFullscreen: 'Close fullscreen',
    categories: {
      frontend: 'Frontend',
      mobile: 'Mobile & desktop',
      backend: 'Backend & Data',
      testing: 'Testing',
      tooling: 'Tooling & DevOps',
      ai: 'AI',
      practices: 'Architecture & Practices',
    },
  },
};

@Injectable({
  providedIn: 'root',
})
export class TranslationService {
  about$: BehaviorSubject<string> = new BehaviorSubject<string>('');
  description$: BehaviorSubject<string> = new BehaviorSubject<string>('');
  aboutSideBar$: BehaviorSubject<string> = new BehaviorSubject<string>('');
  projectsText$: BehaviorSubject<string> = new BehaviorSubject<string>('');
  experience$: BehaviorSubject<string> = new BehaviorSubject<string>('');
  projects$: BehaviorSubject<string> = new BehaviorSubject<string>('');
  technologies$: BehaviorSubject<string> = new BehaviorSubject<string>('');
  lang$: BehaviorSubject<'es' | 'en'>;
  uiText$: BehaviorSubject<UiText>;
  experienceData$: BehaviorSubject<Experience[]> = new BehaviorSubject<
    Experience[]
  >([]);
  projectsData$: BehaviorSubject<Projects[]> = new BehaviorSubject<Projects[]>(
    []
  );
  technologiesData$: BehaviorSubject<Technologies[]> = new BehaviorSubject<
    Technologies[]
  >([]);

  constructor(
    private utilService: UtilService,
    private portfolioService: PortfolioService
  ) {
    const lang = this.utilService.lang();
    this.lang$ = new BehaviorSubject<'es' | 'en'>(lang);
    this.uiText$ = new BehaviorSubject<UiText>(UI_TEXT[lang]);
  }

  refreshTranslations(): void {
    const lang = this.utilService.lang();
    this.lang$.next(lang);
    this.uiText$.next(UI_TEXT[lang]);
    this.refreshAbout();
    this.refreshSideBar();
    this.refreshData();
    this.refreshProjectsTexts();
  }

  getLang(): Observable<'es' | 'en'> {
    return this.lang$;
  }

  getCvUrl(): Observable<string> {
    return this.lang$.pipe(
      map((l) => `assets/cv-${l}.pdf`),
      distinctUntilChanged()
    );
  }

  getUiText(): Observable<UiText> {
    return this.uiText$;
  }

  getExperienceData(): Observable<Experience[]> {
    return this.experienceData$;
  }

  getProjectsData(): Observable<Projects[]> {
    return this.projectsData$;
  }

  getTechnologiesData(): Observable<Technologies[]> {
    return this.technologiesData$;
  }

  getAbout(): Observable<string> {
    return this.about$;
  }

  getProjectsText(): Observable<string> {
    return this.projectsText$;
  }

  getDescription(): Observable<string> {
    return this.description$;
  }

  getAboutSideBar(): Observable<string> {
    return this.aboutSideBar$;
  }

  getExperience(): Observable<string> {
    return this.experience$;
  }

  getProjects(): Observable<string> {
    return this.projects$;
  }

  getTech(): Observable<string> {
    return this.technologies$;
  }

  refreshProjectsTexts(): void {
    if (this.utilService.langIsEs()) {
      this.projectsText$.next('Algunos de mis proyectos');
    } else {
      this.projectsText$.next('Some of my projects');
    }
  }

  refreshData(): void {
    forkJoin([
      this.portfolioService.getExperience().pipe(take(1)),
      this.portfolioService.getProjects().pipe(take(1)),
      this.portfolioService.getTechnologies().pipe(take(1)),
    ])
      .pipe(first())
      .subscribe(([experience, projects, technologies]) => {
        this.experienceData$.next(experience);
        this.projectsData$.next(projects);
        if (this.technologiesData$.getValue().length === 0) {
          this.technologiesData$.next(technologies);
        }
      });
  }

  refreshSideBar(): void {
    const langIsEs = this.utilService.langIsEs();
    if (langIsEs) {
      this.description$.next(
        'Desarrollo de soluciones IT atractivas, escalables y mantenibles.'
      );
      this.aboutSideBar$.next('ACERCA DE MÍ');
      this.experience$.next('EXPERIENCIA');
      this.projects$.next('PROYECTOS');
      this.technologies$.next('TECNOLOGÍAS');
    } else {
      this.description$.next(
        'Development of attractive, scalable, and maintainable IT solutions.'
      );
      this.aboutSideBar$.next('ABOUT ME');
      this.experience$.next('EXPERIENCE');
      this.projects$.next('PROJECTS');
      this.technologies$.next('TECHNOLOGIES');
    }
  }

  refreshAbout(): void {
    const aboutEn = `I am a Frontend Engineer specialized in <span class='important'>Angular</span> and in <span class='important'>hybrid web & mobile applications</span>. I work daily with <span class='important'>TypeScript, RxJs, NgRx, Ionic and Capacitor</span>, and also with <span class='important'>React</span> and <span class='important'>Node.js</span> when a project calls for it. I have maintained applications in production for years and taken several of them from legacy Angular versions to the current ones.

I have led frontend teams: defining the architecture, reviewing code, supporting other developers and choosing the tools we work with. I care about code that is easy to maintain, so <span class='important'>SOLID principles</span>, <span class='important'>testing</span> and <span class='important'>CI/CD</span> are a normal part of the job, not an extra.

I use <span class='important'>AI as an everyday development tool</span>. Assistants such as <span class='important'>Claude Code, Cursor and GitHub Copilot</span> help me explore code, write tests, document and automate repetitive tasks, and I work with <span class='important'>agents and MCP</span> for longer workflows. I use them with judgment: I review everything they produce and the final decision is always mine.

I work with <span class='important'>SCRUM</span>, <span class='important'>Jira and Confluence</span> in cross-functional teams and communicate in <span class='important'>English</span> in international environments.

I learned to program <span class='important'>self-taught</span> and I keep learning the same way: trying new tools, building my own projects and adapting quickly when the stack changes.
    `;
    const aboutEs = `Soy Frontend Engineer especializado en <span class='important'>Angular</span> y en <span class='important'>aplicaciones web y móviles híbridas</span>. Trabajo a diario con <span class='important'>TypeScript, RxJs, NgRx, Ionic y Capacitor</span>, y también con <span class='important'>React</span> y <span class='important'>Node.js</span> cuando el proyecto lo pide. He mantenido aplicaciones en producción durante años y he llevado varias de ellas desde versiones antiguas de Angular hasta las actuales.

He liderado equipos frontend: defino la arquitectura, reviso código, acompaño a otros desarrolladores y elijo las herramientas con las que trabajamos. Me importa que el código sea fácil de mantener, por eso los <span class='important'>principios SOLID</span>, el <span class='important'>testing</span> y el <span class='important'>CI/CD</span> son parte normal del trabajo, no un extra.

Uso la <span class='important'>IA como herramienta de desarrollo diaria</span>. Asistentes como <span class='important'>Claude Code, Cursor y GitHub Copilot</span> me ayudan a explorar código, escribir tests, documentar y automatizar tareas repetitivas, y trabajo con <span class='important'>agentes y MCP</span> para flujos más largos. La uso con criterio: reviso todo lo que genera y la decisión final siempre es mía.

Trabajo con <span class='important'>SCRUM</span>, <span class='important'>Jira y Confluence</span> en equipos multidisciplinares y me comunico en <span class='important'>inglés</span> en entornos internacionales.

Aprendí a programar de forma <span class='important'>autodidacta</span> y sigo aprendiendo igual: probando herramientas nuevas, construyendo proyectos propios y adaptándome rápido cuando cambia el stack.
    `;
    this.about$.next(this.utilService.langIsEs() ? aboutEs : aboutEn);
  }
}
