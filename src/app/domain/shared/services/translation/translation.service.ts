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
  dragHint: string;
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
    dragHint: 'Arrastra para explorar',
    imageN: 'Imagen',
    prevImage: 'Imagen anterior',
    nextImage: 'Imagen siguiente',
    expandImage: 'Ampliar imagen',
    close: 'Cerrar',
    closeFullscreen: 'Cerrar pantalla completa',
    categories: {
      frontend: 'Frontend',
      mobile: 'Móvil',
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
    dragHint: 'Drag to explore',
    imageN: 'Image',
    prevImage: 'Previous image',
    nextImage: 'Next image',
    expandImage: 'Expand image',
    close: 'Close',
    closeFullscreen: 'Close fullscreen',
    categories: {
      frontend: 'Frontend',
      mobile: 'Mobile',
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
    const aboutEn = `I am a Frontend Engineer with about 6 years of experience and continuous learning. I specialize in developing <span class='important'>hybrid web & mobile applications</span> using technologies like <span class='important'>Angular</span> from older versions to the latest ones, <span class='important'>RxJs, JavaScript, TypeScript, React, Ionic, Capacitor, Cordova, NgRx (Redux), Git,</span> among others.

I have solid experience implementing Agile Methodologies, especially SCRUM, and exceptional skills in <span class='important'>project management</span>. My experience also includes using <span class='important'>testing (TDD)</span> and continuously implementing integration and delivery <span class='important'>CI/CD (Jenkins)</span>, which results in excellent outcomes with high quality.

I actively integrate <span class='important'>AI-powered development tools</span> into my workflow, including <span class='important'>Claude Code CLI, GitHub Copilot, and LLM APIs (OpenAI, Anthropic Claude)</span> for code generation, architecture planning, and automated testing. I have experience building AI-driven applications and leveraging models like <span class='important'>GPT-4 and Claude 4</span> transformers for intelligent features.

I also have expertise in using management tools like <span class='important'>Jira and Confluence</span>, which are essential for coordinating teams and maintaining effective communication in multifunctional projects.

In addition to my technical focus, my <span class='important'>English B1</span> level allows me to maintain a stable conversation in an international environment, which has been invaluable in collaborations and globalized projects.

I am a completely <span class='important'>self-taught</span> and passionate person in the world of development, I love facing new challenges and solving problems creatively. My ability to quickly adapt to new technologies and environments has allowed me to confidently and effectively tackle diverse projects.
    `;
    const aboutEs = `Frontend Engineer con alrededor de 6 años de experiencia y aprendizaje continuo,
Me especializo en el desarrollo de <span class='important'>aplicaciones web & móviles híbridas</span> con tecnologías como <span class='important'>Angular</span> desde versiones más antiguas hasta las más modernas, <span class='important'>RxJs, JavaScript, TypeScript, React, Ionic, Capacitor, Cordova, NgRx (Redux), Git,</span> entre otras.

Tengo una sólida experiencia en la implementación de Metodologías Ágiles, especialmente SCRUM y habilidades excepcionales en la <span class='important'>gestión de proyectos</span>. Mi experiencia también incluye el uso de <span class='important'>testing (TDD)</span> y la implementación continua de integración y entrega <span class='important'>CI/CD (Jenkins)</span>, lo que otorga un resultado excelente con una alta calidad.

Integro activamente <span class='important'>herramientas de desarrollo con IA</span> en mi flujo de trabajo, incluyendo <span class='important'>Claude Code CLI, GitHub Copilot, y APIs de LLMs (OpenAI, Anthropic Claude)</span> para generación de código, planificación de arquitectura y testing automatizado. Tengo experiencia construyendo aplicaciones impulsadas por IA y utilizando modelos como <span class='important'>GPT-4 y Claude 4</span> transformers para funcionalidades inteligentes.

Contengo también destreza en el uso de herramientas de gestión como <span class='important'>Jira y Confluence</span>, lo que es fundamental para coordinar equipos y mantener una comunicación efectiva en proyectos multifuncionales.

Además de mi enfoque técnico, mi nivel de <span class='important'>inglés B1</span> me permite mantener una conversación estable en un entorno internacional, lo que ha sido invaluable en colaboraciones y proyectos globalizados.

Soy una persona completamente <span class='important'>autodidacta</span> y apasionada en el mundo del desarrollo, me encanta enfrentar nuevos desafíos y resolver problemas de manera creativa. Mi capacidad para adaptarme rápidamente a nuevas tecnologías y entornos me ha permitido abordar proyectos diversos con confianza y eficacia.
    `;
    this.about$.next(this.utilService.langIsEs() ? aboutEs : aboutEn);
  }
}
