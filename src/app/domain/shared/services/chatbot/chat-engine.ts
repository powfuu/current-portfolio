/**
 * everit.ai answering engine. Pure (no Angular), so it can be exercised directly.
 *
 * Every answer is grounded in the CV and in the portfolio data (experience,
 * projects, technologies). Nothing here may claim experience that is not in
 * those sources; personal projects are always presented as projects, never as
 * professional experience.
 *
 * Matching: the question is normalised and tokenised, filler words are dropped,
 * and each intent scores by word STEMS (prefix match, so "migra" covers
 * migración / migraciones / migrar / migrated) and by exact PHRASES (worth 3).
 * A stem ending in "$" must match a whole word ("java$" does not match
 * "javascript"); "stem~2" sets its weight. Specific intents come first and win ties.
 */
import esJobs from '../../../../../assets/data/es/experience.json';
import enJobs from '../../../../../assets/data/en/experience.json';
import esProjects from '../../../../../assets/data/es/projects.json';
import technologies from '../../../../../assets/data/technologies.json';
import { Hit, answerEntity, answerTech, deepen, norm } from './chat-knowledge';

export type Lang = 'es' | 'en';
type Text = { es: string; en: string };
type Answer = Text | ((lang: Lang) => string);

export interface Intent {
  id: string;
  stems?: string[];
  phrases?: string[];
  answer: Answer;
}

interface Job {
  title: string;
  company: string;
  date?: string;
}

const CONTACT = {
  email: 'everitjhon@gmail.com',
  linkedin: 'linkedin.com/in/everit-jhon',
};
/** First professional role (Genius Plus, Feb 2019). */
const PRO_START = new Date(2019, 1, 1);
/** Freelance & personal projects since Jan 2016. */
const CODE_START = 2016;

export function proYears(now = new Date()): number {
  return Math.floor((now.getTime() - PRO_START.getTime()) / (365.25 * 24 * 3600 * 1000));
}

const PROJECT_COUNT = (esProjects as unknown[]).length;

const contactLine = (lang: Lang): string =>
  lang === 'es'
    ? `Puedes escribirle a <b>${CONTACT.email}</b> o por <b>LinkedIn</b> (${CONTACT.linkedin}).`
    : `You can reach him at <b>${CONTACT.email}</b> or on <b>LinkedIn</b> (${CONTACT.linkedin}).`;

function prettyDate(date = ''): string {
  return date
    .toLowerCase()
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .map(s => s.charAt(0).toUpperCase() + s.slice(1))
    .join(' – ');
}

function role(title: string): string {
  return title.split(/\s*[―—–-]\s+/)[0].trim();
}

function trajectory(lang: Lang): string {
  const jobs = (lang === 'es' ? esJobs : enJobs) as Job[];
  const rows = jobs.map(j => `• <b>${role(j.title)}</b> — ${j.company} (${prettyDate(j.date)})`).join('<br>');
  return lang === 'es'
    ? `Su trayectoria, de la más reciente a la primera:<br><br>${rows}<br><br>Más de <b>${proYears()} años</b> de experiencia profesional. Pregúntame por cualquiera de estas etapas y te doy el detalle.`
    : `His career, most recent first:<br><br>${rows}<br><br>Over <b>${proYears()} years</b> of professional experience. Ask about any of these roles for the details.`;
}

function current(lang: Lang): string {
  const [now] = (lang === 'es' ? esJobs : enJobs) as Job[];
  const since = prettyDate(now.date).split(' – ')[0];
  return lang === 'es'
    ? `Actualmente trabaja como <b>${role(now.title)}</b> en <b>${now.company}</b> (Madrid), desde ${since.toLowerCase()}. Analiza requisitos de negocio y técnicos y los convierte en especificaciones que el equipo de desarrollo implementa sin ambigüedades, participa en el diseño de la solución y acompaña su validación hasta la entrega.<br><br>Antes fue <b>Frontend Developer &amp; Frontend Lead</b> en <b>Profile Software Services</b> para el cliente Mutua Madrileña (diciembre 2022 – diciembre 2026).`
    : `He currently works as a <b>${role(now.title)}</b> at <b>${now.company}</b> (Madrid), since ${since}. He analyses business and technical requirements and turns them into specifications the development team can implement without ambiguity, takes part in solution design and follows validation through to delivery.<br><br>Before that he was <b>Frontend Developer &amp; Frontend Lead</b> at <b>Profile Software Services</b> for the client Mutua Madrileña (December 2022 – December 2026).`;
}

/* ------------------------------------------------------------------ */
/* Technologies that are NOT in the CV or the portfolio: say so plainly */
/* ------------------------------------------------------------------ */

const MOBILE_NOTE: Text = {
  es: 'En móvil su experiencia es híbrida con <b>Ionic, Capacitor y Cordova</b> (Android e iOS), además de una app nativa en <b>SwiftUI</b>.',
  en: 'His mobile experience is hybrid with <b>Ionic, Capacitor and Cordova</b> (Android and iOS), plus a native <b>SwiftUI</b> app.',
};
const BACKEND_NOTE: Text = {
  es: 'En backend trabaja con <b>Node.js y Express</b>, y tiene <b>Java / Spring Boot</b> en su stack.',
  en: 'On the backend he works with <b>Node.js and Express</b>, and has <b>Java / Spring Boot</b> in his stack.',
};

const NOT_IN_STACK: { names: string[]; label: string; note?: Text }[] = [
  { names: ['angularjs', 'angular js', 'angular 1'], label: 'AngularJS', note: { es: 'Sus migraciones han sido entre versiones de <b>Angular</b>, Ionic, Capacitor, Cordova y jQuery.', en: 'His migrations have been between versions of <b>Angular</b>, Ionic, Capacitor, Cordova and jQuery.' } },
  { names: ['vue', 'vuejs', 'nuxt'], label: 'Vue' },
  { names: ['svelte', 'sveltekit'], label: 'Svelte' },
  { names: ['solidjs'], label: 'SolidJS' },
  { names: ['react native'], label: 'React Native', note: MOBILE_NOTE },
  { names: ['flutter', 'dart'], label: 'Flutter', note: MOBILE_NOTE },
  { names: ['kotlin'], label: 'Kotlin', note: MOBILE_NOTE },
  { names: ['nestjs', 'nest js', 'nest'], label: 'NestJS', note: BACKEND_NOTE },
  { names: ['graphql', 'apollo'], label: 'GraphQL', note: { es: 'Su trabajo con APIs ha sido con <b>REST</b>, presente en todos sus puestos.', en: 'His API work has been <b>REST</b>, present in every role he has held.' } },
  { names: ['aws', 'amazon web services', 'azure', 'gcp', 'google cloud'], label: 'Cloud (AWS, Azure, GCP)', note: { es: 'Sí trabaja con <b>CI/CD en Jenkins</b>, <b>Docker</b> y despliegues en <b>Vercel</b>.', en: 'He does work with <b>CI/CD on Jenkins</b>, <b>Docker</b> and deployments on <b>Vercel</b>.' } },
  { names: ['kubernetes', 'k8s', 'terraform'], label: 'Kubernetes / Terraform', note: { es: 'Sí trabaja con <b>Docker</b> y <b>CI/CD en Jenkins</b>.', en: 'He does work with <b>Docker</b> and <b>CI/CD on Jenkins</b>.' } },
  { names: ['php', 'laravel', 'symfony'], label: 'PHP', note: BACKEND_NOTE },
  { names: ['python', 'django', 'flask', 'fastapi'], label: 'Python', note: BACKEND_NOTE },
  { names: ['c#', 'csharp', 'net', 'dotnet', 'asp net'], label: '.NET / C#', note: BACKEND_NOTE },
  { names: ['ruby', 'rails'], label: 'Ruby', note: BACKEND_NOTE },
  { names: ['golang'], label: 'Go', note: BACKEND_NOTE },
  { names: ['rust'], label: 'Rust' },
  { names: ['mongodb', 'mongo'], label: 'MongoDB', note: { es: 'Sus bases de datos son <b>MySQL</b> a nivel profesional y <b>PostgreSQL</b> / <b>SQLite</b> en proyectos.', en: 'His databases are <b>MySQL</b> professionally and <b>PostgreSQL</b> / <b>SQLite</b> in projects.' } },
  { names: ['unity', 'unreal'], label: 'Unity / Unreal' },
  { names: ['wordpress', 'shopify'], label: 'WordPress / Shopify' },
  { names: ['salesforce', 'sap'], label: 'Salesforce / SAP' },
];

function notInStack(q: string, lang: Lang): string | null {
  const padded = ` ${q} `;
  for (const t of NOT_IN_STACK) {
    if (!t.names.some(n => padded.includes(` ${norm(n)} `))) continue;
    const note = t.note?.[lang] ?? (lang === 'es'
      ? 'Su especialidad es <b>Angular</b> (con RxJs, NgRx y TypeScript), con experiencia profesional también en <b>React</b> y en móvil híbrido con <b>Ionic</b>.'
      : 'His speciality is <b>Angular</b> (with RxJs, NgRx and TypeScript), with professional experience in <b>React</b> too and hybrid mobile with <b>Ionic</b>.');
    return lang === 'es'
      ? `<b>${t.label}</b> no aparece en su CV ni en sus proyectos, así que no te lo voy a presentar como experiencia. ${note} Su CV destaca además su <b>rápida adaptación a nuevas tecnologías</b>.`
      : `<b>${t.label}</b> is not in his CV or projects, so I won't present it as experience. ${note} His CV also highlights how <b>quickly he adapts to new technologies</b>.`;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Intents: specific first, generic last (earlier wins a tie)          */
/* ------------------------------------------------------------------ */

export const INTENTS: Intent[] = [
  {
    id: 'help',
    phrases: ['que puedo preguntar', 'que puedo preguntarte', 'what can i ask', 'que puedes hacer', 'what can you do for me', 'como funciona', 'how does this work', 'who are you', 'quien eres'],
    stems: ['ayuda', 'help'],
    answer: {
      es: 'Respondo sobre el perfil profesional de Everit a partir de su CV y su portfolio. Por ejemplo:<br><br>• Su <b>rol actual</b> en Capitole y su etapa de <b>Frontend Lead</b><br>• Su <b>stack</b>: Angular, React, móvil, backend, testing, IA…<br>• Sus <b>proyectos</b> (FramePrompt, ctxflow, Angular Initializr…)<br>• <b>Contacto</b>, CV y modalidad de trabajo',
      en: 'I answer about Everit\'s professional profile from his CV and portfolio. For example:<br><br>• His <b>current role</b> at Capitole and his years as <b>Frontend Lead</b><br>• His <b>stack</b>: Angular, React, mobile, backend, testing, AI…<br>• His <b>projects</b> (FramePrompt, ctxflow, Angular Initializr…)<br>• <b>Contact</b>, CV and working arrangements',
    },
  },
  {
    id: 'salary',
    stems: ['salar', 'sueldo', 'cobra', 'tarifa', 'remunera', 'compensa', 'pretension', 'budget', 'presupuest'],
    phrases: ['banda salarial', 'expectativa salarial', 'salary expectation', 'how much do you charge', 'cuanto cobras', 'cuanto quieres ganar', 'rango salarial'],
    answer: lang => (lang === 'es'
      ? `Las condiciones económicas las habla directamente con él, según el puesto y la modalidad. ${contactLine(lang)}`
      : `He discusses compensation directly, depending on the role and arrangement. ${contactLine(lang)}`),
  },
  {
    id: 'availability',
    stems: ['disponib', 'availab', 'remot', 'presencial', 'onsite', 'hibrid~0.6', 'reubic', 'relocat', 'incorpora', 'preaviso', 'notice', 'vacant', 'oferta', 'offer', 'interesa', 'puesto~0.6', 'barcelona', 'valencia'],
    phrases: ['cuando puedes empezar', 'when can you start', 'buscando trabajo', 'looking for a job', 'open to work', 'abierto a ofertas', 'nuevas oportunidades', 'new opportunities', 'cambio de trabajo'],
    answer: lang => (lang === 'es'
      ? `Everit vive y trabaja en <b>Madrid</b>. Disponibilidad, modalidad (remoto, híbrido o presencial) y plazos de incorporación los concreta directamente con él, según el proyecto. ${contactLine(lang)}`
      : `Everit lives and works in <b>Madrid</b>. Availability, arrangement (remote, hybrid or on-site) and start dates are agreed directly with him, depending on the project. ${contactLine(lang)}`),
  },
  {
    id: 'contact',
    stems: ['contact', 'email', 'correo', 'linkedin', 'telefon', 'phone', 'escribir'],
    phrases: ['como te contacto', 'how can i reach', 'hablar contigo', 'talk to you', 'get in touch', 'ponerme en contacto'],
    answer: lang => (lang === 'es'
      ? `${contactLine(lang)} También puedes descargar su CV en PDF desde el icono de descarga del menú lateral.`
      : `${contactLine(lang)} You can also download his CV as a PDF from the download icon in the side menu.`),
  },
  {
    id: 'cv',
    stems: ['curriculum', 'resume', 'descarg', 'download', 'pdf'],
    phrases: ['tu cv', 'su cv', 'el cv', 'your cv', 'his cv'],
    answer: {
      es: 'Su CV está disponible en <b>PDF</b> desde el icono de descarga del menú lateral, en español o en inglés según el idioma de la web.',
      en: 'His CV is available as a <b>PDF</b> from the download icon in the side menu, in Spanish or English depending on the site language.',
    },
  },
  {
    id: 'references',
    stems: ['referenc', 'recomendac', 'recommendat', 'testimon'],
    answer: lang => (lang === 'es'
      ? `Las referencias profesionales las facilita él directamente durante el proceso de selección. ${contactLine(lang)}`
      : `He shares professional references directly during the hiring process. ${contactLine(lang)}`),
  },
  {
    id: 'interview',
    stems: ['entrevist', 'interview', 'seleccion', 'recruit', 'reclut'],
    phrases: ['prueba tecnica', 'technical test', 'proceso de seleccion', 'hiring process'],
    answer: lang => (lang === 'es'
      ? `Encantado de avanzar en un proceso de selección o hacer una prueba técnica. ${contactLine(lang)}`
      : `He is happy to move forward with a hiring process or a technical test. ${contactLine(lang)}`),
  },
  {
    id: 'years',
    phrases: ['anos de experiencia', 'years of experience', 'cuantos anos llevas', 'cuantos anos trabajando', 'how many years', 'cuanto tiempo llevas', 'how long have you', 'desde cuando programas', 'since when'],
    stems: ['antiguedad', 'seniority', 'senior'],
    answer: lang => (lang === 'es'
      ? `Más de <b>${proYears()} años</b> de experiencia profesional (desde 2019): Genius Plus, NORU, Profile Software Services (como Frontend Lead) y ahora Capitole. Además programa desde <b>${CODE_START}</b> en proyectos propios y freelance, con unos <b>50 proyectos</b> a sus espaldas.`
      : `Over <b>${proYears()} years</b> of professional experience (since 2019): Genius Plus, NORU, Profile Software Services (as Frontend Lead) and now Capitole. He has also been coding since <b>${CODE_START}</b> on personal and freelance projects, around <b>50 projects</b> in total.`),
  },
  {
    id: 'projects-count',
    phrases: ['cuantos proyectos', 'how many projects', 'numero de proyectos', 'number of projects', 'proyectos a la vez', 'proyectos gestionas', 'proyectos gestionabas', 'projects do you manage', 'projects did you manage'],
    answer: lang => (lang === 'es'
      ? `En <b>Profile Software Services</b>, para Mutua Madrileña, tuvo a su cargo <b>7 proyectos</b> a la vez: mantenía y mejoraba su estabilidad, añadía funcionalidades y lideraba su arquitectura. Fuera de esa etapa suma unos <b>50 proyectos</b> propios y freelance desde ${CODE_START}, de los que <b>${PROJECT_COUNT}</b> están publicados en este portfolio.`
      : `At <b>Profile Software Services</b>, for Mutua Madrileña, he was in charge of <b>7 projects</b> at once: keeping them stable, adding features and leading their architecture. Beyond that he has around <b>50 personal and freelance projects</b> since ${CODE_START}, <b>${PROJECT_COUNT}</b> of them published on this portfolio.`),
  },
  {
    id: 'current',
    phrases: ['donde trabajas', 'where do you work', 'trabajas actualmente', 'currently work', 'trabajo actual', 'current job', 'current role', 'current position', 'puesto actual', 'empresa actual', 'current company', 'en que empresa estas', 'que empresa estas', 'a que te dedicas', 'what do you do now', 'que rol', 'what role', 'rol desempenas', 'rol actual', 'ultimo trabajo', 'ultimo empleo', 'last job', 'latest job', 'most recent job', 'current employer'],
    stems: ['actualment~0.6', 'currently~0.6', 'ahora~0.6'],
    answer: current,
  },
  {
    id: 'experience',
    phrases: ['experiencia laboral', 'work experience', 'experiencia profesional', 'professional experience', 'donde has trabajado', 'where have you worked', 'empresas', 'companies', 'tu carrera', 'your career', 'empleos anteriores', 'previous jobs', 'trabajos anteriores', 'experiencia previa', 'previous experience'],
    stems: ['trayectori', 'career', 'empleos'],
    answer: trajectory,
  },
  {
    id: 'migrations',
    stems: ['migra~3', 'upgrad~3', 'legacy', 'moderniz', 'actualiz', 'version~0.5'],
    phrases: ['actualizaciones de version', 'actualizar version', 'actualizar angular', 'version upgrade', 'subir de version', 'cambio de version'],
    answer: {
      es: 'Sí. En <b>Profile Software Services</b>, para Mutua Madrileña, fue quien realizó las <b>migraciones y actualizaciones</b> de las tecnologías de los proyectos a su cargo: <b>Angular, Ionic, Capacitor, Cordova y jQuery</b>, manteniendo la estabilidad de 7 proyectos en producción mientras evolucionaban.<br><br>Ese conocimiento de compatibilidades entre versiones también está detrás de <b>Angular Initializr</b>, su herramienta que genera proyectos Angular de la v14 a la v21 resolviendo las dependencias de cada versión.',
      en: 'Yes. At <b>Profile Software Services</b>, for Mutua Madrileña, he carried out the <b>migrations and upgrades</b> of the technologies in the projects he owned: <b>Angular, Ionic, Capacitor, Cordova and jQuery</b>, keeping 7 production projects stable while they evolved.<br><br>That knowledge of version compatibility is also behind <b>Angular Initializr</b>, his tool that generates Angular projects from v14 to v21, resolving each version\'s dependencies.',
    },
  },
  {
    id: 'leadership',
    stems: ['lider', 'lead', 'mentor', 'liderazg', 'leadership', 'manag~0.6', 'gestion~0.6', 'equipo~0.6', 'team~0.6', 'instru', 'profesor', 'teach', 'impart', 'formador', 'clases'],
    phrases: ['frontend lead', 'tech lead', 'a cargo', 'tu cargo', 'su cargo', 'in charge', 'dado formacion', 'dar formacion', 'dado clases', 'how many people', 'cuanta gente', 'team size', 'tamano del equipo'],
    answer: {
      es: 'Sí. Fue <b>Frontend Lead</b> en Profile Software Services para Mutua Madrileña: instruía a sus compañeros, analizaba qué tecnologías adoptar en el día a día del equipo, <b>lideró la arquitectura</b> de varios proyectos y tuvo <b>7 proyectos</b> a su cargo.<br><br>Antes, en NORU, tuvo un papel clave en la dirección de la arquitectura frontend, y en Genius Plus fue <b>instructor</b> de desarrollo web para perfiles junior.',
      en: 'Yes. He was <b>Frontend Lead</b> at Profile Software Services for Mutua Madrileña: he coached his teammates, evaluated which technologies the team should adopt, <b>led the architecture</b> of several projects and was in charge of <b>7 projects</b>.<br><br>Before that, at NORU, he played a key role in steering the frontend architecture, and at Genius Plus he was a web development <b>instructor</b> for junior profiles.',
    },
  },
  {
    id: 'analyst',
    stems: ['analist', 'analyst', 'requisit', 'requirement', 'especificac', 'specificat', 'funcional~0.6'],
    phrases: ['software analyst', 'analisis de requisitos', 'requirements analysis'],
    answer: current,
  },
  {
    id: 'ai-apps',
    phrases: ['apps con ia', 'aplicaciones con ia', 'apps de ia', 'ai apps', 'ai applications', 'built with ai', 'construido con ia', 'construido apps', 'openai api', 'api de openai', 'integrar ia', 'integrate ai', 'proyectos de ia', 'ai projects', 'proyectos con ia'],
    stems: ['openai~0.6', 'dall', 'gpt~0.6'],
    answer: {
      es: 'Sí, ha construido varias aplicaciones sobre la <b>API de OpenAI</b>: <b>AI Driver</b> (preparación del examen teórico de conducir), <b>AI Chat</b> (practicar inglés conversando), <b>AI Calories</b>, <b>AI Decisions</b> y <b>AI StoryBooks</b>, además de trabajo con DALL·E.<br><br>También crea herramientas para trabajar con agentes de IA: <b>FramePrompt</b> (diseñar interfaces visualmente y exportarlas como prompt), <b>ctxflow</b> (contexto de proyecto para Claude Code, Cursor, Copilot…) y <b>Jira Claude Coworker</b>.',
      en: 'Yes, he has built several apps on the <b>OpenAI API</b>: <b>AI Driver</b> (driving theory test practice), <b>AI Chat</b> (practising English through conversation), <b>AI Calories</b>, <b>AI Decisions</b> and <b>AI StoryBooks</b>, plus work with DALL·E.<br><br>He also builds tooling for AI agents: <b>FramePrompt</b> (design interfaces visually and export them as a prompt), <b>ctxflow</b> (project context for Claude Code, Cursor, Copilot…) and <b>Jira Claude Coworker</b>.',
    },
  },
  {
    id: 'ai-tools',
    stems: ['ia', 'ai', 'claude', 'copilot', 'cursor', 'chatgpt', 'gemini', 'llm', 'agente', 'agent', 'mcp', 'prompt', 'windsurf', 'codex', 'inteligencia', 'artificial'],
    answer: {
      es: 'Usa la IA a diario como apoyo al desarrollo, siempre con criterio y revisión propia: <b>Claude Code</b>, <b>Cursor</b>, <b>ChatGPT</b>, <b>Gemini</b> y <b>GitHub Copilot</b>, además de <b>agentes y MCP</b>.<br><br>En Capitole la utiliza para documentar, revisar código y agilizar tareas repetitivas. Y ha creado herramientas propias para trabajar mejor con agentes, como <b>ctxflow</b> y <b>FramePrompt</b>.',
      en: 'He uses AI every day to support development, always with his own judgement and review: <b>Claude Code</b>, <b>Cursor</b>, <b>ChatGPT</b>, <b>Gemini</b> and <b>GitHub Copilot</b>, plus <b>agents and MCP</b>.<br><br>At Capitole he uses it to document, review code and speed up repetitive tasks. He has also built his own tools for working with agents, such as <b>ctxflow</b> and <b>FramePrompt</b>.',
    },
  },
  {
    id: 'micro-frontends',
    stems: ['microfrontend', 'monorepo', 'nx'],
    phrases: ['micro frontend', 'micro frontends', 'module federation'],
    answer: {
      es: 'Lo ha trabajado en su proyecto <b>Micro-Frontends Architecture</b>: una shell en Angular 17 que orquesta 4 micro-frontends con <b>Module Federation</b> (Webpack 5), dependencias compartidas, carga remota diferida y despliegue independiente, en un <b>monorepo Nx</b>.<br><br>A nivel profesional, la modularización la ha aplicado con <b>Web Components y Stencil.js</b> en Profile y en NORU.',
      en: 'He has worked on it in his <b>Micro-Frontends Architecture</b> project: an Angular 17 shell orchestrating 4 micro-frontends with <b>Module Federation</b> (Webpack 5), shared dependencies, lazy remote loading and independent deploys, in an <b>Nx monorepo</b>.<br><br>Professionally, he has applied modularisation with <b>Web Components and Stencil.js</b> at Profile and NORU.',
    },
  },
  {
    id: 'web-components',
    stems: ['stencil', 'webcomponent'],
    phrases: ['web components', 'web component', 'libreria de componentes', 'component library', 'design system', 'sistema de diseno'],
    answer: {
      es: 'Sí. Ha trabajado con <b>Web Components y Stencil.js</b> en Profile Software Services, y en NORU participó en los web components de la plataforma interna de la empresa.<br><br>En sus proyectos tiene <b>ngx-ever-components</b> (librería de UI para Angular, con su documentación) y un <b>Design System</b> con tokens, temas claro/oscuro, accesibilidad WCAG AA y Storybook.',
      en: 'Yes. He has worked with <b>Web Components and Stencil.js</b> at Profile Software Services, and at NORU he contributed to the web components of the company\'s internal platform.<br><br>Among his projects are <b>ngx-ever-components</b> (an Angular UI library, with its docs) and a <b>Design System</b> with tokens, light/dark themes, WCAG AA accessibility and Storybook.',
    },
  },
  {
    id: 'libraries',
    stems: ['npm', 'librer', 'library', 'libraries', 'paquet', 'package', 'opensource'],
    phrases: ['open source', 'codigo abierto', 'publicado en npm'],
    answer: {
      es: 'Sí, ha creado y publicado varias: <b>ngx-ever-components</b> (componentes de UI para Angular), <b>ctxflow</b> y <b>ever-cli</b> (CLIs publicados en npm) y <b>@ever/reactive-store</b> (gestión de estado reactiva, 3,2 kB). Todas están en la sección de proyectos.',
      en: 'Yes, he has built and published several: <b>ngx-ever-components</b> (Angular UI components), <b>ctxflow</b> and <b>ever-cli</b> (CLIs on npm) and <b>@ever/reactive-store</b> (reactive state management, 3.2 kB). They are all in the projects section.',
    },
  },
  {
    id: 'modern-angular',
    stems: ['standalone'],
    phrases: ['angular 17', 'angular 18', 'angular 19', 'angular 20', 'angular 21', 'control flow', 'ultima version de angular', 'ultimas versiones de angular', 'latest angular', 'nuevas versiones de angular', 'angular moderno', 'modern angular', 'que version de angular', 'what angular version'],
    answer: {
      es: 'Trabaja con <b>Angular Standalone</b> a nivel profesional y con las versiones más recientes en sus proyectos: <b>Angular 20</b> en Lift Builder, <b>Angular 19</b> en Angular Initializr y Angular 17 con el nuevo control flow (@if, @for) en este portfolio. Su dashboard en tiempo real usa <b>NgRx Signals</b>, y Angular Initializr genera proyectos de la v14 a la v21.',
      en: 'He works with <b>Angular Standalone</b> professionally and with the latest versions in his projects: <b>Angular 20</b> in Lift Builder, <b>Angular 19</b> in Angular Initializr and Angular 17 with the new control flow (@if, @for) in this portfolio. His real-time dashboard uses <b>NgRx Signals</b>, and Angular Initializr generates projects from v14 to v21.',
    },
  },
  {
    id: 'state',
    stems: ['ngrx', 'redux', 'zustand', 'signal'],
    phrases: ['ngrx store', 'signal store', 'component store', 'gestion de estado', 'gestionas el estado', 'state management', 'manage state', 'estado global', 'global state'],
    answer: {
      es: 'Profesionalmente trabaja con <b>NgRx (Redux)</b> y <b>RxJs</b> en Angular, tanto en Profile/Mutua Madrileña como en NORU y en Capitole.<br><br>En sus proyectos ha usado también <b>Zustand</b> en React (FramePrompt, Serviobra), <b>NgRx Signals</b> y una librería propia, <b>@ever/reactive-store</b>.',
      en: 'Professionally he works with <b>NgRx (Redux)</b> and <b>RxJs</b> in Angular, at Profile/Mutua Madrileña, NORU and Capitole.<br><br>In his projects he has also used <b>Zustand</b> in React (FramePrompt, Serviobra), <b>NgRx Signals</b> and his own library, <b>@ever/reactive-store</b>.',
    },
  },
  {
    id: 'rxjs',
    stems: ['rxjs', 'observable', 'reactiv~0.6'],
    answer: {
      es: '<b>RxJs</b> está en todos sus puestos con Angular (Capitole, Profile, NORU) y en la mayoría de sus proyectos: flujos de datos, peticiones HTTP, estado con NgRx y lógica asíncrona.',
      en: '<b>RxJs</b> is part of every Angular role he has held (Capitole, Profile, NORU) and most of his projects: data streams, HTTP calls, NgRx state and async logic.',
    },
  },
  {
    id: 'typescript',
    stems: ['typescript', 'tipad', 'javascript', 'ecmascript'],
    answer: {
      es: '<b>TypeScript</b> (y JavaScript) es su lenguaje del día a día: en todos sus puestos con Angular y en casi todos sus proyectos, incluidos los de React (FramePrompt, Jira Claude Coworker) y Node.js (ctxflow, ever-cli).',
      en: '<b>TypeScript</b> (and JavaScript) is his everyday language: in every Angular role and nearly all of his projects, including React ones (FramePrompt, Jira Claude Coworker) and Node.js ones (ctxflow, ever-cli).',
    },
  },
  {
    id: 'angular-vs-react',
    phrases: ['angular vs react', 'react vs angular', 'angular o react', 'react o angular', 'angular or react', 'react or angular', 'angular y react', 'angular and react'],
    answer: {
      es: 'Trabaja con los dos. <b>Angular</b> es su especialidad (Capitole, Profile/Mutua Madrileña, NORU) y <b>React</b> lo usó profesionalmente en NORU y en proyectos como FramePrompt, Jira Claude Coworker o Serviobra (Next.js). Se mueve con soltura en ambos según lo que pida el proyecto.',
      en: 'He works with both. <b>Angular</b> is his speciality (Capitole, Profile/Mutua Madrileña, NORU) and he used <b>React</b> professionally at NORU and in projects like FramePrompt, Jira Claude Coworker or Serviobra (Next.js). He is comfortable in either, depending on what the project needs.',
    },
  },
  {
    id: 'spa',
    stems: ['spa', 'spas'],
    phrases: ['single page', 'aplicacion de una sola pagina', 'aplicaciones web', 'web apps', 'web applications'],
    answer: {
      es: 'Sí, la mayor parte de su trabajo son <b>aplicaciones web SPA</b>: en Angular en Capitole, Profile/Mutua Madrileña y NORU, y en sus proyectos tanto en Angular (Angular Initializr, Bash Routing) como en React (FramePrompt, inWork), con enrutado, carga diferida y gestión de estado.',
      en: 'Yes, most of his work is <b>single-page web apps</b>: in Angular at Capitole, Profile/Mutua Madrileña and NORU, and in his projects in both Angular (Angular Initializr, Bash Routing) and React (FramePrompt, inWork), with routing, lazy loading and state management.',
    },
  },
  {
    id: 'angular',
    stems: ['angular'],
    answer: {
      es: '<b>Angular</b> es su especialidad y la tecnología con la que más ha trabajado: en Capitole, en Profile/Mutua Madrileña (como Frontend Lead, incluidas las migraciones de versión), en NORU y en sus proyectos freelance.<br><br>Trabaja con <b>Angular Standalone</b>, <b>RxJs</b>, <b>NgRx</b>, Angular Material y PrimeNG. Ejemplos recientes: <b>Angular Initializr</b> (Angular 19), <b>Lift Builder</b> (Angular 20 + Ionic 8) y este mismo portfolio.',
      en: '<b>Angular</b> is his speciality and the technology he has used the most: at Capitole, at Profile/Mutua Madrileña (as Frontend Lead, including version migrations), at NORU and in his freelance work.<br><br>He works with <b>Angular Standalone</b>, <b>RxJs</b>, <b>NgRx</b>, Angular Material and PrimeNG. Recent examples: <b>Angular Initializr</b> (Angular 19), <b>Lift Builder</b> (Angular 20 + Ionic 8) and this portfolio itself.',
    },
  },
  {
    id: 'react',
    stems: ['react', 'nextjs', 'hooks', 'jsx'],
    phrases: ['next js'],
    answer: {
      es: 'Sí. Usó <b>React</b> profesionalmente en <b>NORU</b> (con Jest y Styled Components) y lo enseñó, junto a React Hooks, como instructor en Genius Plus.<br><br>En proyectos: <b>FramePrompt</b> y <b>Jira Claude Coworker</b> (React 18 + TypeScript + Vite), <b>Serviobra</b> (Next.js 15 y React 19), Fasfu Burgers e inWork. Angular es su especialidad, pero React es una parte sólida de su stack.',
      en: 'Yes. He used <b>React</b> professionally at <b>NORU</b> (with Jest and Styled Components) and taught it, along with React Hooks, as an instructor at Genius Plus.<br><br>In projects: <b>FramePrompt</b> and <b>Jira Claude Coworker</b> (React 18 + TypeScript + Vite), <b>Serviobra</b> (Next.js 15 and React 19), Fasfu Burgers and inWork. Angular is his speciality, but React is a solid part of his stack.',
    },
  },
  {
    id: 'app-stores',
    phrases: ['app store', 'play store', 'google play', 'publicado apps', 'publicar apps', 'published apps', 'publish apps', 'en las tiendas', 'in the stores'],
    answer: lang => (lang === 'es'
      ? `Ha desarrollado apps para <b>Android e iOS</b> con Ionic, Capacitor y Cordova en Profile/Mutua Madrileña y en NORU, y en <b>Lift Builder</b> montó el pipeline de build para ambas plataformas. Si necesitas el detalle de publicaciones concretas en tiendas, lo mejor es confirmarlo con él. ${contactLine(lang)}`
      : `He has built apps for <b>Android and iOS</b> with Ionic, Capacitor and Cordova at Profile/Mutua Madrileña and NORU, and set up the build pipeline for both platforms in <b>Lift Builder</b>. For details on specific store releases, best to confirm with him. ${contactLine(lang)}`),
  },
  {
    id: 'mobile',
    stems: ['movil', 'mobile', 'ionic', 'capacitor', 'cordova', 'android', 'ios', 'swift', 'hibrid', 'hybrid', 'nativ'],
    answer: {
      es: 'Sí, mucha. Ha desarrollado <b>apps móviles híbridas</b> profesionalmente en Profile/Mutua Madrileña y en NORU con <b>Ionic, Capacitor y Cordova</b> (Android e iOS), incluidas sus migraciones de versión.<br><br>En proyectos: <b>Lift Builder</b> (Angular 20, Ionic 8, Capacitor 7, offline-first con SQLite y Supabase), EV Spot Map, AI Driver y una app iOS nativa en <b>SwiftUI</b> (Weight Progress Tracker).',
      en: 'Yes, plenty. He has built <b>hybrid mobile apps</b> professionally at Profile/Mutua Madrileña and NORU with <b>Ionic, Capacitor and Cordova</b> (Android and iOS), including their version migrations.<br><br>In projects: <b>Lift Builder</b> (Angular 20, Ionic 8, Capacitor 7, offline-first with SQLite and Supabase), EV Spot Map, AI Driver and a native iOS app in <b>SwiftUI</b> (Weight Progress Tracker).',
    },
  },
  {
    id: 'desktop',
    stems: ['escritorio', 'desktop', 'electron', 'tauri'],
    answer: {
      es: 'En <b>NORU</b> desarrolló y mantuvo funcionalidades de aplicaciones de <b>escritorio</b> y móviles híbridas. <b>Electron</b> y <b>Tauri</b> forman parte de su stack.',
      en: 'At <b>NORU</b> he built and maintained features for <b>desktop</b> and hybrid mobile apps. <b>Electron</b> and <b>Tauri</b> are part of his stack.',
    },
  },
  {
    id: 'databases',
    stems: ['mysql', 'postgres', 'sqlite', 'supabase', 'prisma', 'redis', 'sql'],
    phrases: ['base de datos', 'bases de datos', 'database', 'databases'],
    answer: {
      es: 'Profesionalmente ha trabajado con <b>MySQL</b>. En sus proyectos usa <b>PostgreSQL</b> (con Supabase y RLS en Lift Builder, con Prisma en su API de Node.js), <b>SQLite</b> para apps offline-first y <b>Redis</b> como caché.',
      en: 'Professionally he has worked with <b>MySQL</b>. In his projects he uses <b>PostgreSQL</b> (with Supabase and RLS in Lift Builder, with Prisma in his Node.js API), <b>SQLite</b> for offline-first apps and <b>Redis</b> for caching.',
    },
  },
  {
    id: 'backend',
    stems: ['backend', 'node', 'express', 'servidor', 'server', 'fullstack', 'java$', 'spring'],
    phrases: ['full stack', 'back end'],
    answer: {
      es: 'Es un perfil frontend con capacidad backend. Trabaja con <b>Node.js y Express</b> (los enseñó en Genius Plus y los usa en proyectos como Luck, inWork y una API REST con JWT, roles, PostgreSQL, Prisma y Redis), con <b>MySQL</b> y con <b>Keycloak</b> para autenticación en Profile. <b>Java y Spring Boot</b> también están en su stack.<br><br>Su trabajo con APIs es <b>REST</b>, presente en todos sus puestos.',
      en: 'He is a frontend profile with backend skills. He works with <b>Node.js and Express</b> (he taught them at Genius Plus and uses them in projects such as Luck, inWork and a REST API with JWT, roles, PostgreSQL, Prisma and Redis), with <b>MySQL</b> and with <b>Keycloak</b> for authentication at Profile. <b>Java and Spring Boot</b> are in his stack too.<br><br>His API work is <b>REST</b>, present in every role.',
    },
  },
  {
    id: 'api',
    stems: ['api', 'apis', 'rest', 'endpoint', 'http', 'swagger', 'openapi', 'interceptor'],
    answer: {
      es: 'Ha consumido e integrado <b>APIs REST</b> en todos sus puestos. En proyectos ha diseñado una API en Node.js con autenticación JWT, roles y permisos, validación y documentación <b>OpenAPI</b>, y ha integrado la <b>Jira REST API</b> y la <b>API de OpenAI</b>.',
      en: 'He has consumed and integrated <b>REST APIs</b> in every role. In projects he designed a Node.js API with JWT auth, roles and permissions, validation and <b>OpenAPI</b> docs, and integrated the <b>Jira REST API</b> and the <b>OpenAI API</b>.',
    },
  },
  {
    id: 'security',
    stems: ['segurid', 'security', 'keycloak', 'jwt', 'oauth', 'autentic', 'authent', 'login', 'roles$'],
    phrases: ['roles y permisos', 'roles and permissions'],
    answer: {
      es: 'En Profile trabajó con <b>Keycloak</b> para la autenticación de las aplicaciones. En sus proyectos ha implementado <b>JWT</b>, roles y permisos granulares, rate limiting y validación de esquemas (API en Node.js), y seguridad a nivel de fila (<b>RLS</b>) en PostgreSQL con Supabase.',
      en: 'At Profile he worked with <b>Keycloak</b> for application authentication. In his projects he has implemented <b>JWT</b>, granular roles and permissions, rate limiting and schema validation (Node.js API), and <b>row-level security</b> in PostgreSQL with Supabase.',
    },
  },
  {
    id: 'testing',
    stems: ['testing', 'test', 'tests', 'tdd', 'jasmine', 'karma', 'cypress', 'jest', 'vitest', 'e2e', 'unitari', 'unit', 'prueba', 'calidad~0.6', 'quality~0.6'],
    answer: {
      es: 'Sí. Usa <b>Jasmine/Karma</b> en todos sus proyectos Angular profesionales, <b>Jest</b> en React (NORU) y <b>Cypress</b> para e2e en NORU; en sus CLIs usa <b>Vitest</b>. Su CV recoge además experiencia con <b>TDD</b>. Este portfolio tiene tests unitarios y e2e.',
      en: 'Yes. He uses <b>Jasmine/Karma</b> in every professional Angular project, <b>Jest</b> with React (NORU) and <b>Cypress</b> for e2e at NORU; his CLIs use <b>Vitest</b>. His CV also lists <b>TDD</b> experience. This portfolio has unit and e2e tests.',
    },
  },
  {
    id: 'cicd',
    stems: ['ci', 'cd', 'cicd', 'jenkins', 'pipeline', 'devops', 'docker', 'despliegu', 'deploy', 'vercel', 'contenedor', 'container', 'infraestructur', 'infrastructur', 'hosting', 'nginx'],
    answer: {
      es: 'Profesionalmente trabaja con <b>CI/CD en Jenkins</b>. En sus proyectos usa <b>Docker</b>, pipelines de CI/CD y despliegues en <b>Vercel</b>, donde está publicado este portfolio.',
      en: 'Professionally he works with <b>CI/CD on Jenkins</b>. In his projects he uses <b>Docker</b>, CI/CD pipelines and deployments on <b>Vercel</b>, where this portfolio is hosted.',
    },
  },
  {
    id: 'git',
    stems: ['git', 'github', 'gitlab', 'rama', 'branch', 'merge', 'rebase'],
    answer: {
      es: '<b>Git</b> está en todos sus puestos y proyectos: ramas, pull requests y revisiones de código en equipo. En su IDE (EverVim) trabaja con <b>LazyGit</b> y Diffview.',
      en: '<b>Git</b> is part of every role and project: branches, pull requests and team code reviews. In his IDE (EverVim) he works with <b>LazyGit</b> and Diffview.',
    },
  },
  {
    id: 'architecture',
    stems: ['arquitect', 'architect', 'solid', 'patron', 'pattern', 'escalab', 'scalab', 'estructur', 'clean', 'limpio', 'mantenib', 'maintainab', 'deuda', 'debt'],
    phrases: ['design patterns', 'patrones de diseno', 'clean code', 'codigo limpio', 'best practices', 'buenas practicas', 'deuda tecnica', 'tech debt'],
    answer: {
      es: 'La arquitectura es uno de sus puntos fuertes. En Profile <b>lideró la arquitectura</b> de varios proyectos para Mutua Madrileña y mantuvo la estabilidad de 7 proyectos mientras se migraban y crecían; en NORU tuvo un papel clave en la arquitectura frontend, buscando <b>robustez y escalabilidad</b>.<br><br>Trabaja con <b>principios SOLID</b> y <b>patrones de diseño</b>, componentes reutilizables y Web Components. En proyectos ha llevado esto a micro-frontends con Module Federation y a una API con arquitectura hexagonal.',
      en: 'Architecture is one of his strengths. At Profile he <b>led the architecture</b> of several projects for Mutua Madrileña and kept 7 projects stable while they were migrated and grew; at NORU he played a key role in the frontend architecture, aiming for <b>robustness and scalability</b>.<br><br>He works with <b>SOLID principles</b> and <b>design patterns</b>, reusable components and Web Components. In projects he has taken this to micro-frontends with Module Federation and to an API with hexagonal architecture.',
    },
  },
  {
    id: 'agile',
    stems: ['scrum', 'agil', 'agile', 'jira', 'confluence', 'kanban', 'sprint', 'metodolog', 'methodolog'],
    answer: {
      es: 'Trabaja con <b>metodologías ágiles (SCRUM)</b> desde NORU y en todos sus puestos posteriores, con <b>Jira y Confluence</b> como herramientas de gestión. Incluso creó <b>Jira Claude Coworker</b>, una extensión que convierte tickets de Jira en prompts estructurados para Claude.',
      en: 'He has worked with <b>agile (SCRUM)</b> since NORU and in every role after it, using <b>Jira and Confluence</b> for management. He even built <b>Jira Claude Coworker</b>, an extension that turns Jira tickets into structured prompts for Claude.',
    },
  },
  {
    id: 'workflow',
    phrases: ['flujo de trabajo', 'workflow', 'como trabajas', 'how do you work', 'dia a dia', 'day to day', 'tu proceso', 'your process', 'code review', 'code reviews', 'revision de codigo', 'revisiones de codigo'],
    answer: {
      es: 'Su día a día combina <b>SCRUM</b> con Jira y Confluence, Git con revisiones de código, tests con <b>Jasmine/Karma</b> y <b>CI/CD en Jenkins</b>. Ahora, como Software Analyst, parte de requisitos claros y especificaciones sin ambigüedades antes de desarrollar.<br><br>Usa asistentes de IA (Claude, Cursor, ChatGPT) para documentar, revisar código y agilizar tareas repetitivas, siempre con <b>criterio y revisión propia</b>.',
      en: 'His day-to-day combines <b>SCRUM</b> with Jira and Confluence, Git with code reviews, <b>Jasmine/Karma</b> tests and <b>CI/CD on Jenkins</b>. Now, as a Software Analyst, he starts from clear requirements and unambiguous specs before building.<br><br>He uses AI assistants (Claude, Cursor, ChatGPT) to document, review code and speed up repetitive work, always with <b>his own judgement and review</b>.',
    },
  },
  {
    id: 'performance',
    stems: ['rendimient', 'performance', 'optimiz', 'velocidad', 'vitals', 'lighthouse', 'bundle', 'lazy'],
    answer: {
      es: 'Ha construido herramientas centradas en rendimiento: un <b>Web Performance Monitor</b> (Core Web Vitals, tamaño de bundle e histórico con alertas) y un <b>Bundle Analyzer CLI</b> (tamaño por chunk, dependencias duplicadas y oportunidades de code splitting). En sus apps aplica lazy loading y carga diferida.',
      en: 'He has built performance-focused tools: a <b>Web Performance Monitor</b> (Core Web Vitals, bundle size and history with alerts) and a <b>Bundle Analyzer CLI</b> (size per chunk, duplicated dependencies and code-splitting opportunities). In his apps he applies lazy loading and deferred loading.',
    },
  },
  {
    id: 'build-tools',
    stems: ['webpack', 'vite', 'esbuild', 'rollup', 'babel', 'turborepo'],
    phrases: ['build tools', 'herramientas de build'],
    answer: {
      es: 'Usa <b>Vite</b> en sus proyectos React (FramePrompt, Jira Claude Coworker), <b>esbuild</b> para sus CLIs, <b>Webpack 5</b> con Module Federation en su arquitectura de micro-frontends y Turborepo en su librería de estado.',
      en: 'He uses <b>Vite</b> in his React projects (FramePrompt, Jira Claude Coworker), <b>esbuild</b> for his CLIs, <b>Webpack 5</b> with Module Federation in his micro-frontends architecture and Turborepo in his state library.',
    },
  },
  {
    id: 'design',
    stems: ['css', 'scss', 'sass', 'tailwind', 'gsap', 'framer', 'lenis', 'estilo', 'style', 'diseñ', 'disen', 'design', 'ui', 'ux', 'interfaz', 'interface', 'animac', 'animat', 'figma', 'material', 'primeng', 'bootstrap', 'responsive', 'maquet'],
    answer: {
      es: 'Domina <b>HTML, CSS y SCSS</b> y ha trabajado con <b>Angular Material, PrimeNG, Bootstrap</b> y <b>Styled Components</b>; en proyectos recientes usa <b>Tailwind CSS</b> y Framer Motion.<br><br>Ha creado un <b>Design System</b> con tokens, temas y accesibilidad WCAG AA, y esta web usa <b>GSAP</b> y scroll suave para sus animaciones.',
      en: 'He is fluent in <b>HTML, CSS and SCSS</b> and has worked with <b>Angular Material, PrimeNG, Bootstrap</b> and <b>Styled Components</b>; recent projects use <b>Tailwind CSS</b> and Framer Motion.<br><br>He has built a <b>Design System</b> with tokens, themes and WCAG AA accessibility, and this site uses <b>GSAP</b> and smooth scrolling for its animations.',
    },
  },
  {
    id: 'accessibility',
    stems: ['accesib', 'accessib', 'a11y', 'wcag', 'aria'],
    answer: {
      es: 'La trabajó en su <b>Design System</b>, construido con accesibilidad <b>WCAG AA</b>. En sus interfaces cuida la semántica HTML, las etiquetas ARIA y la navegación con teclado.',
      en: 'He worked on it in his <b>Design System</b>, built to <b>WCAG AA</b>. In his interfaces he looks after semantic HTML, ARIA labels and keyboard navigation.',
    },
  },
  {
    id: 'realtime',
    stems: ['websocket', 'socket', 'realtime', 'pwa', 'pwas', 'offline', 'service worker'],
    phrases: ['tiempo real', 'real time'],
    answer: {
      es: 'En proyectos: un <b>Real-Time Analytics Dashboard</b> con <b>WebSockets</b> y D3.js, <b>Fasfu Burgers</b> (pedidos pick-up en tiempo real), un monitor de rendimiento como <b>PWA</b> y <b>Lift Builder</b>, una app <b>offline-first</b> con SQLite local.',
      en: 'In projects: a <b>Real-Time Analytics Dashboard</b> with <b>WebSockets</b> and D3.js, <b>Fasfu Burgers</b> (real-time pick-up orders), a performance monitor built as a <b>PWA</b> and <b>Lift Builder</b>, an <b>offline-first</b> app with local SQLite.',
    },
  },
  {
    id: 'education',
    stems: ['estudi', 'study', 'studied', 'formacion', 'education', 'universidad', 'university', 'grado', 'degree', 'titul', 'certific', 'master$', 'masters$', 'autodidact', 'self taught'],
    phrases: ['como aprendiste', 'how did you learn', 'aprendiste a programar', 'learn to code', 'learned to code', 'carrera universitaria'],
    answer: {
      es: `Tiene el <b>Grado en Ingeniería Informática</b>, además de <b>certificaciones de cursos y másteres</b>. Su CV también lo define como <b>completamente autodidacta</b>: programa desde ${CODE_START} y se mantiene al día construyendo proyectos propios.`,
      en: `He holds a <b>degree in Computer Engineering</b>, plus <b>course and master's certifications</b>. His CV also describes him as <b>fully self-taught</b>: he has been coding since ${CODE_START} and keeps up to date by building his own projects.`,
    },
  },
  {
    id: 'languages',
    stems: ['ingles', 'english', 'idioma', 'language', 'languages', 'espanol~0.5', 'spanish~0.5', 'bilingu'],
    answer: {
      es: 'Trabaja en <b>español</b> y tiene un nivel de <b>inglés B1</b>, según su CV.',
      en: 'He works in <b>Spanish</b> and his <b>English level is B1</b>, according to his CV.',
    },
  },
  {
    id: 'location',
    stems: ['ubicac', 'location', 'ciudad', 'city', 'vives', 'live', 'pais', 'country', 'nacional', 'origen', 'origin', 'ecuador', 'quito'],
    phrases: ['de donde eres', 'where are you from', 'donde vives', 'where do you live'],
    answer: {
      es: 'Vive y trabaja en <b>Madrid</b>. Antes de llegar a España trabajó en <b>Quito</b> (NORU y Genius Plus), entre 2019 y 2022.',
      en: 'He lives and works in <b>Madrid</b>. Before moving to Spain he worked in <b>Quito</b> (NORU and Genius Plus), between 2019 and 2022.',
    },
  },
  {
    id: 'freelance',
    stems: ['freelanc~3', 'autonom', 'independient', 'independent', 'cliente~0.6', 'client~0.6', 'encargo', 'consultor~0.6'],
    phrases: ['por tu cuenta', 'on your own', 'proyectos personales', 'personal projects'],
    answer: {
      es: `Desde ${CODE_START} combina su trabajo con proyectos <b>freelance y personales</b>: unos <b>50 proyectos</b> con un stack habitual de Angular, React e Ionic. Algunos para clientes privados, como la landing de <b>Serviobra</b> (Next.js 15) o <b>Fasfu Burgers</b>.`,
      en: `Since ${CODE_START} he has combined his job with <b>freelance and personal projects</b>: around <b>50 projects</b> with a usual stack of Angular, React and Ionic. Some for private clients, such as the <b>Serviobra</b> landing page (Next.js 15) or <b>Fasfu Burgers</b>.`,
    },
  },
  {
    id: 'sectors',
    stems: ['sector', 'industri', 'banca', 'banco', 'bank', 'seguro', 'aseguradora', 'insurance', 'fintech'],
    phrases: ['tipo de empresas', 'kind of companies', 'que clientes', 'which clients'],
    answer: {
      es: 'Ha trabajado en varios sectores: <b>seguros</b> (Mutua Madrileña, a través de Profile Software Services), <b>educación</b> (en NORU, una plataforma para profesores y alumnos), <b>formación</b> (Genius Plus) y <b>consultoría tecnológica</b> (Capitole). Como freelance ha trabajado para clientes de construcción (Serviobra) y restauración (Fasfu Burgers).',
      en: 'He has worked across several sectors: <b>insurance</b> (Mutua Madrileña, through Profile Software Services), <b>education</b> (at NORU, a platform for teachers and students), <b>training</b> (Genius Plus) and <b>tech consulting</b> (Capitole). As a freelancer he has worked for construction (Serviobra) and restaurant (Fasfu Burgers) clients.',
    },
  },
  {
    id: 'why-left',
    phrases: ['por que dejaste', 'por que te fuiste', 'por que cambiaste', 'por que saliste', 'why did you leave', 'why did you change', 'reason for leaving', 'motivo de salida', 'por que quieres cambiar', 'why do you want to change'],
    answer: lang => (lang === 'es'
      ? `Su paso de Profile a Capitole fue una evolución de rol: de <b>Frontend Lead</b> a <b>Software Analyst</b>, con más peso en el análisis y el diseño de soluciones. Los motivos de cada cambio prefiere comentarlos en persona. ${contactLine(lang)}`
      : `His move from Profile to Capitole was a role evolution: from <b>Frontend Lead</b> to <b>Software Analyst</b>, with more weight on analysis and solution design. He prefers to discuss the reasons behind each move in person. ${contactLine(lang)}`),
  },
  {
    id: 'pressure',
    stems: ['presion', 'pressure', 'estres', 'stress', 'deadline', 'urgenc', 'prioriz', 'prioritiz', 'multitask'],
    phrases: ['plazos ajustados', 'tight deadlines', 'varios proyectos a la vez', 'several projects at once'],
    answer: {
      es: 'Como Frontend Lead tuvo <b>7 proyectos a la vez</b> para Mutua Madrileña: mantenía su estabilidad, añadía funcionalidades y hacía sus migraciones, así que priorizar y entregar con varios frentes abiertos fue su día a día.',
      en: 'As Frontend Lead he ran <b>7 projects at once</b> for Mutua Madrileña: keeping them stable, adding features and handling their migrations, so prioritising and delivering with several fronts open was his daily routine.',
    },
  },
  {
    id: 'editor',
    stems: ['editor', 'neovim', 'vim', 'ide', 'vscode'],
    phrases: ['vs code', 'visual studio code'],
    answer: {
      es: 'Trabaja con <b>EverVim</b>, su propio IDE sobre <b>Neovim</b>: LSP y Mason para casi cualquier lenguaje, Telescope, Treesitter, LazyGit y Diffview, construido a partir de años de uso profesional. Lo combina con asistentes como Claude Code o Cursor.',
      en: 'He works with <b>EverVim</b>, his own IDE built on <b>Neovim</b>: LSP and Mason for almost any language, Telescope, Treesitter, LazyGit and Diffview, shaped by years of professional use. He combines it with assistants like Claude Code or Cursor.',
    },
  },
  {
    id: 'work-permit',
    phrases: ['permiso de trabajo', 'work permit', 'permiso de residencia', 'residence permit', 'visado', 'visa', 'sponsorship', 'right to work', 'autorizacion de trabajo'],
    stems: ['nie$'],
    answer: lang => (lang === 'es'
      ? `Vive en Madrid y trabaja actualmente en Capitole. Los detalles de documentación es mejor confirmarlos directamente con él. ${contactLine(lang)}`
      : `He lives in Madrid and currently works at Capitole. Paperwork details are best confirmed with him directly. ${contactLine(lang)}`),
  },
  {
    id: 'debugging',
    stems: ['debug', 'depura', 'bug', 'bugs', 'error', 'errores', 'incidenc', 'resolver~0.6', 'resuelves', 'resuelto~0.6', 'solve~0.6', 'problem~0.6', 'dificil', 'difficult', 'desafio', 'challeng', 'reto'],
    phrases: ['resolucion de problemas', 'problem solving'],
    answer: {
      es: 'Como Frontend Lead se encargaba de <b>mantener y mejorar la estabilidad</b> de 7 proyectos en producción, así que el diagnóstico de incidencias era parte de su día a día. Su CV destaca su capacidad para <b>resolver problemas de forma creativa</b>.',
      en: 'As Frontend Lead he was responsible for <b>keeping 7 production projects stable</b>, so diagnosing issues was part of his daily work. His CV highlights his ability to <b>solve problems creatively</b>.',
    },
  },
  {
    id: 'achievements',
    stems: ['logro', 'achiev', 'orgull', 'proud', 'exito', 'accomplish'],
    phrases: ['mejor resultado', 'best result', 'lo que mas te enorgullece', 'most proud'],
    answer: {
      es: 'Algunos hitos de su carrera:<br><br>• Pasar de <b>instructor junior</b> (2019) a <b>Frontend Lead</b> de 7 proyectos para Mutua Madrileña, y de ahí a <b>Software Analyst</b> en Capitole<br>• <b>Liderar la arquitectura y las migraciones</b> de esos proyectos manteniéndolos estables en producción<br>• Crear y publicar herramientas propias como <b>ctxflow</b>, <b>ever-cli</b> o <b>ngx-ever-components</b>',
      en: 'Some milestones in his career:<br><br>• Going from <b>junior instructor</b> (2019) to <b>Frontend Lead</b> of 7 projects for Mutua Madrileña, and then <b>Software Analyst</b> at Capitole<br>• <b>Leading the architecture and migrations</b> of those projects while keeping them stable in production<br>• Building and publishing his own tools such as <b>ctxflow</b>, <b>ever-cli</b> or <b>ngx-ever-components</b>',
    },
  },
  {
    id: 'goals',
    stems: ['futuro', 'future', 'objetivo', 'goal', 'aspir', 'proxim~0.6', 'crecer', 'grow'],
    phrases: ['donde te ves', 'where do you see yourself', 'cinco anos', 'five years', 'tus planes', 'your plans'],
    answer: lang => (lang === 'es'
      ? `Su evolución reciente, de Frontend Lead a Software Analyst, combina la profundidad técnica con el análisis y el diseño de soluciones, siempre apoyándose en la IA con criterio. Sus objetivos concretos prefiere hablarlos en persona. ${contactLine(lang)}`
      : `His recent path, from Frontend Lead to Software Analyst, combines technical depth with analysis and solution design, always using AI with judgement. He prefers to discuss his specific goals in person. ${contactLine(lang)}`),
  },
  {
    id: 'values',
    stems: ['cultura', 'culture', 'valores', 'values', 'filosof', 'philosoph', 'etica', 'ethic'],
    phrases: ['principios de trabajo', 'work principles', 'que valoras', 'what do you value'],
    answer: {
      es: 'Por lo que refleja su CV y su trabajo: <b>calidad</b> (principios SOLID, testing y CI/CD como parte normal del trabajo), <b>estabilidad</b> de lo que está en producción, <b>aprendizaje constante</b> y una IA usada <b>con criterio y revisión propia</b>, nunca a ciegas.',
      en: 'From what his CV and work show: <b>quality</b> (SOLID principles, testing and CI/CD as a normal part of the job), <b>stability</b> of what runs in production, <b>constant learning</b> and AI used <b>with judgement and his own review</b>, never blindly.',
    },
  },
  {
    id: 'strengths',
    phrases: ['por que deberia contratarte', 'por que contratarte', 'why should i hire', 'why hire', 'por que tu', 'why you', 'que te hace unico', 'what makes you unique', 'que te diferencia', 'what sets you apart', 'por que destacas', 'stand out', 'standout', 'puntos fuertes', 'punto fuerte', 'key strengths', 'tus fortalezas', 'your strengths', 'que aportas', 'what do you bring', 'valor anadido'],
    stems: ['fortalez', 'strength', 'destaca', 'diferenc', 'unico', 'unique', 'contrat~0.6', 'hire~0.6'],
    answer: {
      es: 'Lo que reúne su perfil:<br><br>• <b>Liderazgo técnico real</b>: Frontend Lead con 7 proyectos a cargo, arquitectura y migraciones en un cliente como Mutua Madrileña<br>• <b>Visión de negocio</b>: ahora como Software Analyst traduce requisitos en especificaciones claras<br>• <b>Amplitud</b>: Angular a fondo, React, móvil híbrido, Node.js y testing<br>• <b>IA aplicada con criterio</b> y herramientas propias para agentes (ctxflow, FramePrompt)<br>• <b>Iniciativa</b>: unos 50 proyectos propios desde 2016',
      en: 'What his profile brings together:<br><br>• <b>Real technical leadership</b>: Frontend Lead in charge of 7 projects, architecture and migrations for a client like Mutua Madrileña<br>• <b>Business view</b>: now, as a Software Analyst, he turns requirements into clear specs<br>• <b>Breadth</b>: deep Angular, React, hybrid mobile, Node.js and testing<br>• <b>AI applied with judgement</b>, plus his own tools for agents (ctxflow, FramePrompt)<br>• <b>Initiative</b>: around 50 personal projects since 2016',
    },
  },
  {
    id: 'weakness',
    stems: ['debilidad', 'weakness', 'defecto', 'flaw'],
    phrases: ['areas de mejora', 'area de mejora', 'what would you improve', 'que mejorarias'],
    answer: lang => (lang === 'es'
      ? `Es una pregunta que prefiere responder él mismo en una entrevista, con ejemplos concretos. ${contactLine(lang)}`
      : `That is one he prefers to answer himself in an interview, with concrete examples. ${contactLine(lang)}`),
  },
  {
    id: 'passion',
    stems: ['pasion', 'passion', 'motiva', 'motivat', 'apasion', 'inspir', 'disfruta', 'enjoy'],
    phrases: ['que te gusta', 'what do you like', 'te encanta', 'you love'],
    answer: {
      es: 'Según su CV, le apasiona <b>enfrentar nuevos desafíos y resolver problemas de forma creativa</b>, y se adapta rápido a nuevas tecnologías. Se nota en sus proyectos: construye las herramientas que le faltan, como ctxflow, FramePrompt o EverVim.',
      en: 'According to his CV, he is passionate about <b>taking on new challenges and solving problems creatively</b>, and he adapts quickly to new technologies. It shows in his projects: he builds the tools he is missing, like ctxflow, FramePrompt or EverVim.',
    },
  },
  {
    id: 'hobbies',
    stems: ['hobby', 'hobbies', 'aficion', 'pasatiempo'],
    phrases: ['tiempo libre', 'free time', 'fuera del trabajo', 'outside work', 'spare time'],
    answer: {
      es: 'Buena parte de su tiempo libre la dedica a <b>estudiar y crear proyectos propios</b> para mantenerse al día; de ahí salen herramientas como EverVim (su IDE en Neovim), ctxflow o Lift Builder, su app de entrenamiento de fuerza.',
      en: 'A good part of his free time goes into <b>studying and building his own projects</b> to stay up to date; that is where tools like EverVim (his Neovim IDE), ctxflow or Lift Builder, his strength-training app, come from.',
    },
  },
  {
    id: 'soft-skills',
    stems: ['comunicac', 'communicat', 'colabor', 'interpersonal', 'soft', 'blandas', 'teamwork'],
    phrases: ['trabajo en equipo', 'soft skills', 'habilidades blandas'],
    answer: {
      es: 'Su perfil combina lo técnico con la comunicación: fue <b>instructor</b> en Genius Plus, como Frontend Lead <b>instruía a su equipo</b>, y hoy como Software Analyst hace de puente entre negocio y desarrollo. Trabaja en equipos <b>SCRUM</b> desde 2019.',
      en: 'His profile pairs technical depth with communication: he was an <b>instructor</b> at Genius Plus, as Frontend Lead he <b>coached his team</b>, and today as a Software Analyst he bridges business and development. He has worked in <b>SCRUM</b> teams since 2019.',
    },
  },
  {
    id: 'this-site',
    phrases: ['esta web', 'esta pagina', 'este portfolio', 'este sitio', 'this site', 'this website', 'this page', 'this portfolio', 'como hiciste esto', 'hiciste esta web', 'how did you build this', 'how was this built'],
    answer: {
      es: 'Este portfolio está hecho por él en <b>Angular</b> con componentes standalone, animaciones con <b>GSAP</b> y scroll suave, tests unitarios y e2e, y desplegado en <b>Vercel</b>. Este chat responde a partir de su CV y de los datos de sus proyectos.',
      en: 'He built this portfolio in <b>Angular</b> with standalone components, <b>GSAP</b> animations and smooth scrolling, unit and e2e tests, deployed on <b>Vercel</b>. This chat answers from his CV and his project data.',
    },
  },
  {
    id: 'personal',
    stems: ['edad', 'age', 'cumplean', 'birthday', 'casado', 'married', 'hijos', 'children', 'religion', 'politic'],
    phrases: ['cuantos anos tienes', 'how old', 'vida personal', 'personal life'],
    answer: {
      es: 'Aquí me centro en su perfil profesional, así que prefiero dejar fuera los datos personales. Si quieres, te cuento su experiencia, su stack o sus proyectos.',
      en: 'I focus on his professional profile here, so I\'d rather leave personal details out. I can tell you about his experience, stack or projects.',
    },
  },
  {
    id: 'about',
    phrases: ['quien es everit', 'who is everit', 'sobre ti', 'about you', 'about him', 'presentate', 'introduce yourself', 'hablame de ti', 'tell me about yourself', 'cuentame sobre ti', 'tu perfil', 'your profile', 'resumen'],
    stems: ['presenta', 'introduc'],
    answer: lang => (lang === 'es'
      ? `Everit es <b>Frontend Engineer</b> con más de <b>${proYears()} años</b> de experiencia en aplicaciones web y móviles híbridas, especializado en <b>Angular, RxJs, NgRx y TypeScript</b>, con React e Ionic también en su stack.<br><br>Fue <b>Frontend Lead</b> en Profile Software Services para Mutua Madrileña (7 proyectos, arquitectura y migraciones) y hoy es <b>Software Analyst en Capitole</b>, en Madrid. Usa la IA a diario con criterio y crea sus propias herramientas para trabajar con agentes.`
      : `Everit is a <b>Frontend Engineer</b> with over <b>${proYears()} years</b> of experience in web and hybrid mobile apps, specialised in <b>Angular, RxJs, NgRx and TypeScript</b>, with React and Ionic in his stack too.<br><br>He was <b>Frontend Lead</b> at Profile Software Services for Mutua Madrileña (7 projects, architecture and migrations) and is now a <b>Software Analyst at Capitole</b> in Madrid. He uses AI daily with judgement and builds his own tools for working with agents.`),
  },
  {
    id: 'stack',
    stems: ['tecnolog', 'technolog', 'stack', 'herramient~0.6', 'tools~0.6', 'lenguaj', 'framework'],
    phrases: ['que sabes hacer', 'que dominas', 'what do you master', 'tech stack'],
    answer: {
      es: 'Su stack principal:<br><br>• <b>Frontend</b>: Angular (su especialidad), RxJs, NgRx, TypeScript, React, Web Components / Stencil.js, HTML/CSS/SCSS<br>• <b>Móvil</b>: Ionic, Capacitor, Cordova, Android, iOS/Swift<br>• <b>Backend</b>: Node.js, Express, MySQL, Keycloak<br>• <b>Testing</b>: Jasmine/Karma, Jest, Cypress<br>• <b>Herramientas</b>: Git, Jenkins (CI/CD), Jira/Confluence, Docker<br>• <b>IA</b>: Claude Code, Cursor, ChatGPT, Gemini, agentes y MCP',
      en: 'His main stack:<br><br>• <b>Frontend</b>: Angular (his speciality), RxJs, NgRx, TypeScript, React, Web Components / Stencil.js, HTML/CSS/SCSS<br>• <b>Mobile</b>: Ionic, Capacitor, Cordova, Android, iOS/Swift<br>• <b>Backend</b>: Node.js, Express, MySQL, Keycloak<br>• <b>Testing</b>: Jasmine/Karma, Jest, Cypress<br>• <b>Tooling</b>: Git, Jenkins (CI/CD), Jira/Confluence, Docker<br>• <b>AI</b>: Claude Code, Cursor, ChatGPT, Gemini, agents and MCP',
    },
  },
  {
    id: 'projects',
    stems: ['proyect~0.6', 'project~0.6', 'portfolio~0.6', 'portafolio~0.6', 'apps~0.5', 'aplicaciones~0.5'],
    phrases: ['proyecto favorito', 'favorite project', 'favourite project', 'que has creado', 'what have you built', 'que has construido', 'que has desarrollado', 'tu portfolio', 'your portfolio', 'tus proyectos', 'your projects'],
    answer: lang => (lang === 'es'
      ? `En este portfolio hay <b>${PROJECT_COUNT} proyectos</b>. Algunos destacados:<br><br>• <b>FramePrompt</b> — editor visual que exporta interfaces como prompt para agentes de IA<br>• <b>ctxflow</b> — CLI que genera el contexto de proyecto para Claude Code, Cursor, Copilot…<br>• <b>Angular Initializr</b> — genera proyectos Angular v14–v21 listos para producción<br>• <b>Lift Builder</b> — app móvil de entrenamiento de fuerza, offline-first<br>• <b>Jira Claude Coworker</b> — convierte tickets de Jira en prompts estructurados<br><br>Pregúntame por cualquiera y te lo explico.`
      : `This portfolio has <b>${PROJECT_COUNT} projects</b>. Some highlights:<br><br>• <b>FramePrompt</b> — visual editor that exports interfaces as prompts for AI agents<br>• <b>ctxflow</b> — CLI that generates project context for Claude Code, Cursor, Copilot…<br>• <b>Angular Initializr</b> — generates production-ready Angular v14–v21 projects<br>• <b>Lift Builder</b> — offline-first strength-training mobile app<br>• <b>Jira Claude Coworker</b> — turns Jira tickets into structured prompts<br><br>Ask me about any of them.`),
  },
];

const SOCIAL = {
  greeting: {
    es: 'Hola. Soy la <b>IA de Everit</b>. Puedo contarte su rol actual, su etapa como Frontend Lead, su stack o cualquiera de sus proyectos. ¿Por dónde empezamos?',
    en: 'Hi. I\'m <b>Everit\'s AI</b>. I can tell you about his current role, his time as Frontend Lead, his stack or any of his projects. Where shall we start?',
  },
  thanks: {
    es: 'Un placer. Si quieres hablar directamente con Everit, escríbele a <b>everitjhon@gmail.com</b> o por LinkedIn.',
    en: 'My pleasure. If you\'d like to talk to Everit directly, write to <b>everitjhon@gmail.com</b> or on LinkedIn.',
  },
  bye: {
    es: 'Gracias por pasarte. Si te encaja su perfil, Everit estará encantado de hablar contigo: <b>everitjhon@gmail.com</b>.',
    en: 'Thanks for stopping by. If his profile is a fit, Everit will be happy to talk: <b>everitjhon@gmail.com</b>.',
  },
};

export const DEFLECTION: Text = {
  es: 'Eso no forma parte de su CV ni de su portfolio, así que prefiero no suponer. Puedo contarte su rol actual en <b>Capitole</b>, su etapa de <b>Frontend Lead</b> para Mutua Madrileña, su stack o cualquiera de sus proyectos.',
  en: 'That isn\'t part of his CV or portfolio, so I\'d rather not guess. I can tell you about his current role at <b>Capitole</b>, his time as <b>Frontend Lead</b> for Mutua Madrileña, his stack or any of his projects.',
};

/* ------------------------------------------------------------------ */
/* Matching                                                            */
/* ------------------------------------------------------------------ */

const STOPWORDS = new Set(
  ('a al algo algun alguna alguno and are as at be been but by can como con conoces could cual cuales de del did do does dominas el ella ellos en es esa ese eso esta estas este esto for from fue ha haber habla hablame has hay he hecho hice his how i if in is it la las le les lo los manejas me mi mis mucha mucho muy my no nos o of on or para pero por puedes que se sabes ser si sobre su sus te tell the tienes tiene to tu tus u un una uno usado usas use used uses using utilizas was we what when where which who why with y ya you your cuentame dime conocer saber know about usaste trabajado trabajas trabaja trabajaste work worked working have had')
    .split(' ')
);

function tokens(q: string): string[] {
  return q.split(' ').filter(t => t && !STOPWORDS.has(t));
}

function parseStem(raw: string): { stem: string; weight: number; exact: boolean } {
  const [s, w] = raw.split('~');
  const exact = s.endsWith('$');
  return { stem: norm(exact ? s.slice(0, -1) : s), weight: w ? Number(w) : 1, exact };
}

export function scoreIntent(intent: Intent, q: string, toks: string[]): number {
  let score = 0;
  const padded = ` ${q} `;
  for (const p of intent.phrases ?? []) {
    if (padded.includes(` ${norm(p)} `)) score += 3;
  }
  for (const raw of intent.stems ?? []) {
    const { stem, weight, exact } = parseStem(raw);
    if (!stem) continue;
    const hit = stem.includes(' ')
      ? padded.includes(` ${stem} `)
      : stem.length < 4 || exact
        ? toks.includes(stem)
        : toks.some(t => t.startsWith(stem));
    if (hit) score += weight;
  }
  return score;
}

export function matchIntent(input: string): { intent: Intent; score: number } | null {
  const q = norm(input);
  const toks = tokens(q);
  let best: { intent: Intent; score: number } | null = null;
  for (const intent of INTENTS) {
    const score = scoreIntent(intent, q, toks);
    if (score > 0 && (!best || score > best.score)) best = { intent, score };
  }
  return best && best.score >= 0.6 ? best : null;
}

function render(answer: Answer, lang: Lang): string {
  return typeof answer === 'function' ? answer(lang) : answer[lang];
}

export interface EngineState {
  lastHit: Hit | null;
}

/** One answer for one question. `state` carries the last named entity for "tell me more". */
export function respond(input: string, lang: Lang, state: EngineState): string {
  let rest = norm(input);

  // greetings in front of a real question are dropped ("hola, ¿qué IA usas?")
  const social = /^(buenos dias|buenas tardes|buenas noches|buen dia|good morning|good afternoon|good evening|que tal|como estas|hola|hello|hi|hey|buenas|saludos)\b[\s,]*/;
  let greeted = false;
  while (social.test(rest)) {
    greeted = true;
    rest = rest.replace(social, '').trim();
  }
  if (!rest || (greeted && tokens(rest).length === 0)) return SOCIAL.greeting[lang];

  if (/^(gracias|muchas gracias|thanks|thank you|thx|genial|perfecto|great|perfect|vale|ok|okay|entendido|got it|excelente|excellent|interesante|interesting)\b/.test(rest) && tokens(rest).length <= 3) {
    return SOCIAL.thanks[lang];
  }
  if (/^(adios|chao|bye|goodbye|hasta luego|hasta pronto|nos vemos|see you)\b/.test(rest)) return SOCIAL.bye[lang];

  const followUp = /^(y|and|tambien|mas|sigue|continua|continue|elabora|profundiza|detalle|detalles|more|amplia|desarrolla|cuentame mas|tell me more|y eso|eso)\b/.test(rest);
  const match = matchIntent(rest);

  // a project or company named explicitly wins: its own description is the best answer
  const entity = answerEntity(rest, lang);
  if (entity && (!match || match.score < 3)) {
    state.lastHit = entity.hit;
    return entity.html;
  }

  const missing = notInStack(rest, lang);
  if (missing && (!match || match.score < 3)) {
    state.lastHit = null;
    return missing;
  }

  if (followUp && state.lastHit && (!match || match.score < 3)) {
    const more = deepen(state.lastHit, lang);
    if (more) return more;
  }

  if (match) {
    state.lastHit = null;
    return render(match.intent.answer, lang);
  }

  const tech = answerTech(rest, lang);
  if (tech) {
    state.lastHit = tech.hit;
    return tech.html;
  }

  return DEFLECTION[lang];
}

/** Every technology name in the portfolio, so tests can prove each one gets a real answer. */
export const STACK_NAMES: string[] = (technologies as { tech: string }[]).map(t => t.tech);
