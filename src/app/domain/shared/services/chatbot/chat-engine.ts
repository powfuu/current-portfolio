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
  const jobs = ((lang === 'es' ? esJobs : enJobs) as Job[]).filter(j => norm(j.company) !== 'freelance');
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
  es: 'En el trabajo el móvil es híbrido: <b>Ionic, Capacitor y Cordova</b> más <b>Android y Swift</b> en Profile/Mutua Madrileña y Capitole, e <b>Ionic y Cordova</b> en NORU.',
  en: 'At work his mobile stack is hybrid: <b>Ionic, Capacitor and Cordova</b> plus <b>Android and Swift</b> at Profile/Mutua Madrileña and Capitole, and <b>Ionic and Cordova</b> at NORU.',
};
const BACKEND_NOTE: Text = {
  es: 'En el trabajo el backend que figura es <b>Node.js y Express</b>, que enseñaba en Genius Plus, y <b>APIs REST</b> en todos sus puestos.',
  en: 'At work the backend on his CV is <b>Node.js and Express</b>, which he taught at Genius Plus, and <b>REST APIs</b> in every role.',
};
const JENKINS_NOTE: Text = {
  es: 'En el trabajo el CI/CD es <b>Jenkins</b>, en Profile/Mutua Madrileña y en Capitole.',
  en: 'At work his CI/CD is <b>Jenkins</b>, at Profile/Mutua Madrileña and Capitole.',
};
const STATE_NOTE: Text = {
  es: 'En el trabajo el estado es <b>NgRx (Redux)</b> y <b>RxJs</b>, en Capitole, Profile/Mutua Madrileña y NORU.',
  en: 'At work his state management is <b>NgRx (Redux)</b> and <b>RxJs</b>, at Capitole, Profile/Mutua Madrileña and NORU.',
};
const CSS_NOTE: Text = {
  es: 'En el trabajo maqueta con <b>HTML, CSS y SCSS</b>. En NORU usó <b>Angular Material, PrimeNG, Bootstrap</b> y <b>Styled Components</b>.',
  en: 'At work he builds UI with <b>HTML, CSS and SCSS</b>. At NORU he used <b>Angular Material, PrimeNG, Bootstrap</b> and <b>Styled Components</b>.',
};
const REACT_NOTE: Text = {
  es: 'React figura en el stack de Capitole y Profile, lo usó en NORU con Jest y Styled Components, y lo enseñó en Genius Plus. Angular sigue siendo su especialidad.',
  en: 'React is on the Capitole and Profile stacks, he used it at NORU with Jest and Styled Components, and he taught it at Genius Plus. Angular remains his speciality.',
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
  { names: ['aws', 'amazon web services', 'azure', 'gcp', 'google cloud'], label: 'Cloud (AWS, Azure, GCP)', note: JENKINS_NOTE },
  { names: ['kubernetes', 'k8s', 'terraform'], label: 'Kubernetes / Terraform', note: JENKINS_NOTE },
  { names: ['docker', 'vercel', 'nginx', 'netlify'], label: 'Docker / Vercel', note: JENKINS_NOTE },
  { names: ['java', 'spring', 'spring boot'], label: 'Java / Spring Boot', note: BACKEND_NOTE },
  { names: ['nextjs', 'next js'], label: 'Next.js', note: REACT_NOTE },
  { names: ['electron', 'tauri'], label: 'Electron / Tauri', note: { es: 'En <b>NORU</b> mantuvo aplicaciones de <b>escritorio</b> y móviles híbridas. Electron y Tauri no figuran en ese puesto.', en: 'At <b>NORU</b> he maintained <b>desktop</b> and hybrid mobile apps. Electron and Tauri are not listed on that role.' } },
  { names: ['webpack', 'vite', 'esbuild', 'rollup', 'turborepo'], label: 'Webpack / Vite', note: { es: 'En sus puestos con Angular el tooling que corresponde es <b>Angular CLI</b>.', en: 'On his Angular roles the tooling that applies is the <b>Angular CLI</b>.' } },
  { names: ['signals', 'signal'], label: 'Angular Signals', note: STATE_NOTE },
  { names: ['zustand', 'mobx', 'redux toolkit'], label: 'Zustand / MobX', note: STATE_NOTE },
  { names: ['kanban'], label: 'Kanban', note: { es: 'La metodología que recoge su CV es <b>SCRUM</b>, con Jira y Confluence, desde NORU y en Profile y Capitole.', en: 'The methodology on his CV is <b>SCRUM</b>, with Jira and Confluence, from NORU through Profile and Capitole.' } },
  { names: ['websocket', 'websockets', 'socket io', 'pwa', 'pwas'], label: 'WebSockets / PWA', note: MOBILE_NOTE },
  { names: ['tailwind', 'gsap', 'framer', 'figma'], label: 'Tailwind / GSAP / Figma', note: CSS_NOTE },
  { names: ['jwt', 'xss', 'csrf', 'owasp'], label: 'JWT / XSS / CSRF', note: { es: 'La seguridad que figura en sus puestos es <b>Keycloak</b>, en Profile/Mutua Madrileña y en Capitole.', en: 'The security tool on his roles is <b>Keycloak</b>, at Profile/Mutua Madrileña and Capitole.' } },
  { names: ['postgres', 'postgresql', 'sqlite', 'supabase', 'prisma', 'redis', 'mongodb', 'mongo'], label: 'PostgreSQL / SQLite / Redis', note: { es: 'En el trabajo la base de datos es <b>MySQL</b>, en Capitole, Profile/Mutua Madrileña y NORU.', en: 'At work his database is <b>MySQL</b>, at Capitole, Profile/Mutua Madrileña and NORU.' } },
  { names: ['vitest', 'playwright', 'testing library'], label: 'Vitest / Playwright', note: { es: 'Sus tests en el trabajo son <b>Jasmine/Karma</b> (Capitole, Profile y NORU), <b>Jest</b> y <b>Cypress</b> en NORU, y el CV recoge <b>TDD</b>.', en: 'His tests at work are <b>Jasmine/Karma</b> (Capitole, Profile and NORU), <b>Jest</b> and <b>Cypress</b> at NORU, and his CV lists <b>TDD</b>.' } },
  { names: ['module federation', 'nx', 'monorepo', 'monorepos'], label: 'Module Federation / Nx', note: { es: 'En el trabajo la modularización que figura es <b>Stencil.js</b> en Capitole y Profile/Mutua Madrileña, y <b>Web Components</b> también en NORU.', en: 'At work the modularisation on his CV is <b>Stencil.js</b> at Capitole and Profile/Mutua Madrileña, and <b>Web Components</b> at NORU too.' } },
  { names: ['swagger', 'openapi'], label: 'Swagger / OpenAPI', note: { es: 'Su trabajo con APIs ha sido con <b>REST</b>, en todos sus puestos. En Genius Plus las enseñaba con Node.js y Express.', en: 'His API work has been <b>REST</b>, in every role. At Genius Plus he taught it with Node.js and Express.' } },
  { names: ['wcag', 'aria'], label: 'WCAG / ARIA', note: CSS_NOTE },
  { names: ['design system', 'sistema de diseno'], label: 'Design system', note: { es: 'En el trabajo lo que figura es <b>Stencil.js</b> en Capitole y Profile/Mutua Madrileña, y <b>Web Components</b> también en NORU.', en: 'At work what his CV lists is <b>Stencil.js</b> at Capitole and Profile/Mutua Madrileña, and <b>Web Components</b> at NORU too.' } },
  { names: ['php', 'laravel', 'symfony'], label: 'PHP', note: BACKEND_NOTE },
  { names: ['python', 'django', 'flask', 'fastapi'], label: 'Python', note: BACKEND_NOTE },
  { names: ['c#', 'csharp', 'net', 'dotnet', 'asp net'], label: '.NET / C#', note: BACKEND_NOTE },
  { names: ['ruby', 'rails'], label: 'Ruby', note: BACKEND_NOTE },
  { names: ['golang'], label: 'Go', note: BACKEND_NOTE },
  { names: ['rust'], label: 'Rust' },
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
      ? `<b>${t.label}</b> no aparece en su CV, así que no te lo voy a presentar como experiencia. ${note} Su CV destaca además su <b>rápida adaptación a nuevas tecnologías</b>.`
      : `<b>${t.label}</b> is not in his CV, so I won't present it as experience. ${note} His CV also highlights how <b>quickly he adapts to new technologies</b>.`;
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
      es: 'Respondo sobre el perfil profesional de Everit a partir de su CV y su portfolio. Por ejemplo:<br><br>• Su <b>rol actual</b> en Capitole y su etapa de <b>Frontend Lead</b><br>• Su <b>stack</b>: Angular, React, móvil, backend, testing, IA…<br>• Su <b>experiencia</b> en Profile/Mutua Madrileña, NORU y Genius Plus<br>• <b>Contacto</b>, CV y modalidad de trabajo',
      en: 'I answer about Everit\'s professional profile from his CV and portfolio. For example:<br><br>• His <b>current role</b> at Capitole and his years as <b>Frontend Lead</b><br>• His <b>stack</b>: Angular, React, mobile, backend, testing, AI…<br>• His <b>experience</b> at Profile/Mutua Madrileña, NORU and Genius Plus<br>• <b>Contact</b>, CV and working arrangements',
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
    stems: ['disponib', 'availab', 'remot', 'presencial', 'onsite', 'hibrid', 'hybrid', 'reubic', 'relocat', 'incorpora', 'preaviso', 'notice', 'vacant', 'oferta', 'offer', 'interesa', 'interest', 'puesto~0.6', 'barcelona', 'valencia'],
    phrases: ['cuando puedes empezar', 'when can you start', 'could you start', 'buscando trabajo', 'looking for a job', 'open to work', 'abierto a ofertas', 'nuevas oportunidades', 'new opportunities', 'cambio de trabajo', 'on site'],
    answer: lang => (lang === 'es'
      ? `Everit vive y trabaja en <b>Madrid</b>. Disponibilidad, modalidad (remoto, híbrido o presencial) y plazos de incorporación los concreta directamente con él, según el puesto. ${contactLine(lang)}`
      : `Everit lives and works in <b>Madrid</b>. Availability, arrangement (remote, hybrid or on-site) and start dates are agreed directly with him, depending on the role. ${contactLine(lang)}`),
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
      ? `Más de <b>${proYears()} años</b> de experiencia profesional, desde febrero de 2019: instructor en Genius Plus, frontend en NORU, Frontend Lead en Profile Software Services (Mutua Madrileña) y Software Analyst en Capitole.`
      : `Over <b>${proYears()} years</b> of professional experience, since February 2019: instructor at Genius Plus, frontend at NORU, Frontend Lead at Profile Software Services (Mutua Madrileña) and Software Analyst at Capitole.`),
  },
  {
    id: 'projects-count',
    phrases: ['cuantos proyectos', 'how many projects', 'numero de proyectos', 'number of projects', 'proyectos a la vez', 'proyectos gestionas', 'proyectos gestionabas', 'projects do you manage', 'projects did you manage'],
    answer: lang => (lang === 'es'
      ? `En <b>Profile Software Services</b>, para Mutua Madrileña, tuvo a su cargo <b>7 proyectos</b> a la vez: mantenía y mejoraba su estabilidad, añadía funcionalidades y lideraba su arquitectura. Ese es el volumen que ha gestionado como Frontend Lead.`
      : `At <b>Profile Software Services</b>, for Mutua Madrileña, he was in charge of <b>7 projects</b> at once: keeping them stable, adding features and leading their architecture. That is the load he ran as Frontend Lead.`),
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
    stems: ['migra~3', 'upgrad~3', 'legacy', 'moderniz', 'actualiz', 'jquery', 'version~0.5'],
    phrases: ['actualizaciones de version', 'actualizar version', 'actualizar angular', 'version upgrade', 'subir de version', 'cambio de version'],
    answer: {
      es: "Sí. En <b>Profile Software Services</b>, para Mutua Madrileña, fue el responsable de las <b>migraciones y actualizaciones</b> de los proyectos a su cargo: <b>Angular, Ionic, Capacitor, Cordova y jQuery</b>.<br><br>Lo hizo manteniendo la estabilidad de <b>7 aplicaciones en producción</b> mientras seguían recibiendo nuevas funcionalidades, y como Frontend Lead decidía qué tecnologías adoptar en el día a día del equipo.",
      en: "Yes. At <b>Profile Software Services</b>, for Mutua Madrileña, he was responsible for the <b>migrations and upgrades</b> of the projects he owned: <b>Angular, Ionic, Capacitor, Cordova and jQuery</b>.<br><br>He did it while keeping <b>7 production apps</b> stable as they kept receiving new features, and as Frontend Lead he decided which technologies the team adopted day to day.",
    },
  },
  {
    id: 'leadership',
    stems: ['lider', 'lead', 'mentor', 'liderazg', 'leadership', 'manag~0.6', 'gestion~0.6', 'equipo~0.6', 'team~0.6', 'instru', 'profesor', 'teach', 'taught', 'impart', 'formador', 'ensen', 'clases'],
    phrases: ['frontend lead', 'tech lead', 'a cargo', 'tu cargo', 'su cargo', 'in charge', 'dado formacion', 'dar formacion', 'dado clases', 'delivered training', 'how many people', 'cuanta gente', 'team size', 'tamano del equipo'],
    answer: {
      es: 'Sí. Fue <b>Frontend Lead</b> en Profile Software Services para Mutua Madrileña: instruía a sus compañeros, analizaba qué tecnologías adoptar en el día a día del equipo, <b>lideró la arquitectura</b> de varios proyectos y tuvo <b>7 proyectos</b> a su cargo.<br><br>Antes, en NORU, tuvo un papel clave en la dirección de la arquitectura frontend, y en Genius Plus fue <b>instructor</b> de desarrollo web para perfiles junior.',
      en: 'Yes. He was <b>Frontend Lead</b> at Profile Software Services for Mutua Madrileña: he coached his teammates, evaluated which technologies the team should adopt, <b>led the architecture</b> of several projects and was in charge of <b>7 projects</b>.<br><br>Before that, at NORU, he played a key role in steering the frontend architecture, and at Genius Plus he was a web development <b>instructor</b> for junior profiles.',
    },
  },
  {
    id: 'analyst',
    stems: ['analist', 'analyst', 'requisit', 'requirement', 'especificac', 'specificat', 'funcional~0.6', 'validac', 'validat'],
    phrases: ['software analyst', 'analisis de requisitos', 'requirements analysis', 'viabilidad tecnica', 'technical feasibility', 'diseno de la solucion', 'solution design', 'disenas la solucion', 'design the solution'],
    answer: current,
  },
  {
    id: 'ai-apps',
    phrases: ['apps con ia', 'aplicaciones con ia', 'apps de ia', 'ai apps', 'ai applications', 'built with ai', 'construido con ia', 'construido apps', 'openai api', 'api de openai', 'integrar ia', 'integrate ai', 'proyectos de ia', 'ai projects', 'proyectos con ia'],
    stems: ['openai~0.6', 'dall', 'gpt~0.6'],
    answer: {
      es: "Sí. En su trayectoria como <b>Full Stack Developer freelance</b> ha integrado la <b>API de OpenAI</b> (modelos GPT y DALL·E) en aplicaciones web y móviles con Angular e Ionic.<br><br>En su día a día en <b>Capitole</b> trabaja además con asistentes de IA (Claude, Cursor, ChatGPT) para documentar, revisar código y agilizar tareas, siempre con revisión propia.",
      en: "Yes. In his work as a <b>freelance Full Stack Developer</b> he has integrated the <b>OpenAI API</b> (GPT and DALL·E models) into web and mobile apps built with Angular and Ionic.<br><br>In his day-to-day at <b>Capitole</b> he also works with AI assistants (Claude, Cursor, ChatGPT) to document, review code and speed up tasks, always reviewing the output himself.",
    },
  },
  {
    id: 'ai-tools',
    stems: ['ia', 'ai', 'claude', 'copilot', 'cursor', 'chatgpt', 'gemini', 'llm', 'agente', 'agent', 'mcp', 'prompt', 'inteligencia', 'artificial'],
    answer: {
      es: "En el trabajo usa la IA a diario como apoyo, siempre con criterio y revisión propia: <b>Claude Code</b>, <b>Cursor</b>, <b>ChatGPT</b>, <b>Gemini</b> y <b>GitHub Copilot</b>, además de <b>agentes y MCP</b>.<br><br>En <b>Capitole</b> la utiliza para documentar, revisar código y agilizar tareas repetitivas. La decisión final es suya.",
      en: "At work he uses AI every day as support, always with his own judgement and review: <b>Claude Code</b>, <b>Cursor</b>, <b>ChatGPT</b>, <b>Gemini</b> and <b>GitHub Copilot</b>, plus <b>agents and MCP</b>.<br><br>At <b>Capitole</b> he uses it to document, review code and speed up repetitive tasks. The final decision is his.",
    },
  },
  {
    id: 'micro-frontends',
    stems: ['microfrontend'],
    phrases: ['micro frontend', 'micro frontends'],
    answer: {
      es: "En el trabajo no figura Module Federation ni Nx. Lo que sí ha hecho es modularizar con <b>Web Components y Stencil.js</b> en Capitole y en Profile/Mutua Madrileña, y con <b>Web Components</b> en NORU, en la plataforma interna compartida entre aplicaciones.",
      en: "Module Federation and Nx are not on his employed CV. What he has done at work is modularise with <b>Web Components and Stencil.js</b> at Capitole and Profile/Mutua Madrileña, and with <b>Web Components</b> at NORU, on the internal platform shared across apps.",
    },
  },
  {
    id: 'web-components',
    stems: ['stencil', 'webcomponent'],
    phrases: ['web components', 'web component', 'libreria de componentes', 'component library'],
    answer: {
      es: "Sí. <b>Stencil.js y Web Components</b> están en Capitole y en Profile/Mutua Madrileña. En <b>NORU</b> participó en los web components de la plataforma interna, compartidos entre aplicaciones.",
      en: "Yes. <b>Stencil.js and Web Components</b> are on his Capitole and Profile/Mutua Madrileña stacks. At <b>NORU</b> he helped build the internal platform's web components, shared across apps.",
    },
  },
  {
    id: 'libraries',
    stems: ['npm', 'librer', 'library', 'libraries', 'paquet', 'package', 'opensource'],
    phrases: ['open source', 'codigo abierto', 'publicado en npm'],
    answer: {
      es: "En el trabajo ha desarrollado <b>componentes reutilizables con Web Components y Stencil.js</b> (Profile/Mutua Madrileña y NORU). Fuera de él ha publicado sus propias librerías y herramientas en npm, como <b>ngx-ever-components</b> (componentes de UI para Angular), <b>ever-cli</b> y <b>ctxflow</b>.",
      en: "At work he has built <b>reusable components with Web Components and Stencil.js</b> (Profile/Mutua Madrileña and NORU). Outside of it he has published his own libraries and tools on npm, such as <b>ngx-ever-components</b> (Angular UI components), <b>ever-cli</b> and <b>ctxflow</b>.",
    },
  },
  {
    id: 'modern-angular',
    stems: ['standalone'],
    phrases: ['angular 17', 'angular 18', 'angular 19', 'angular 20', 'angular 21', 'control flow', 'ultima version de angular', 'ultimas versiones de angular', 'latest angular', 'nuevas versiones de angular', 'angular moderno', 'modern angular', 'que version de angular', 'what angular version'],
    answer: {
      es: "El CV no fija un número de versión, así que no confirmo Angular 17, 18 o 21 como si estuviera escrito. Lo que sí figura es <b>Angular Standalone</b> en Capitole y en Profile, y que en Profile/Mutua Madrileña él hizo las <b>migraciones de versión</b> de Angular, Ionic, Capacitor y Cordova.",
      en: "His CV does not pin a version number, so I will not confirm Angular 17, 18 or 21 as if it were written down. What it does list is <b>Angular Standalone</b> at Capitole and Profile, and that at Profile/Mutua Madrileña he did the <b>version migrations</b> of Angular, Ionic, Capacitor and Cordova.",
    },
  },
  {
    id: 'state',
    stems: ['ngrx', 'redux'],
    phrases: ['ngrx store', 'gestion de estado', 'gestionas el estado', 'state management', 'manage state', 'estado global', 'global state'],
    answer: {
      es: "Profesionalmente trabaja con <b>NgRx (Redux)</b> y <b>RxJs</b> en Angular: en Capitole, en Profile/Mutua Madrileña y en NORU. En NORU también gestionó estado en <b>React</b>.",
      en: "Professionally he works with <b>NgRx (Redux)</b> and <b>RxJs</b> in Angular: at Capitole, at Profile/Mutua Madrileña and at NORU. At NORU he also managed state in <b>React</b>.",
    },
  },
  {
    id: 'rxjs',
    stems: ['rxjs', 'observable', 'reactiv~0.6'],
    answer: {
      es: '<b>RxJs</b> está en todos sus puestos con Angular (Capitole, Profile/Mutua Madrileña y NORU): flujos de datos, peticiones HTTP, estado con NgRx y lógica asíncrona.',
      en: '<b>RxJs</b> is part of every Angular role he has held (Capitole, Profile/Mutua Madrileña and NORU): data streams, HTTP calls, NgRx state and async logic.',
    },
  },
  {
    id: 'typescript',
    stems: ['typescript', 'tipad', 'javascript', 'ecmascript'],
    answer: {
      es: "<b>TypeScript</b> y <b>JavaScript</b> son su día a día: en todos sus puestos con Angular (Capitole, Profile/Mutua Madrileña, NORU) y con React en NORU. JavaScript también lo enseñó como instructor en Genius Plus.",
      en: "<b>TypeScript</b> and <b>JavaScript</b> are his everyday languages: in every Angular role (Capitole, Profile/Mutua Madrileña, NORU) and with React at NORU. He also taught JavaScript as an instructor at Genius Plus.",
    },
  },
  {
    id: 'angular-vs-react',
    phrases: ['angular vs react', 'react vs angular', 'angular o react', 'react o angular', 'angular or react', 'react or angular', 'angular y react', 'angular and react'],
    answer: {
      es: "Trabaja con los dos. <b>Angular</b> es su especialidad (Capitole, Profile/Mutua Madrileña, NORU) y <b>React</b> lo usó profesionalmente en NORU, junto a Jest y Styled Components, y lo enseñó en Genius Plus. Se mueve con soltura en ambos según lo que pida el equipo.",
      en: "He works with both. <b>Angular</b> is his speciality (Capitole, Profile/Mutua Madrileña, NORU) and he used <b>React</b> professionally at NORU, with Jest and Styled Components, and taught it at Genius Plus. He is comfortable in either, depending on what the team needs.",
    },
  },
  {
    id: 'spa',
    stems: ['spa', 'spas'],
    phrases: ['single page', 'aplicacion de una sola pagina', 'aplicaciones web', 'web apps', 'web applications'],
    answer: {
      es: "Sí, la mayor parte de su experiencia son <b>aplicaciones web SPA</b>: en Angular en Capitole, Profile/Mutua Madrileña y NORU, y en React en NORU, con enrutado, gestión de estado con NgRx y consumo de APIs REST.",
      en: "Yes, most of his experience is <b>single-page web apps</b>: in Angular at Capitole, Profile/Mutua Madrileña and NORU, and in React at NORU, with routing, NgRx state management and REST APIs.",
    },
  },
  {
    id: 'angular',
    stems: ['angular'],
    answer: {
      es: "<b>Angular</b> es su especialidad y la tecnología con la que más ha trabajado:<br><br>• <b>Capitole</b>: Angular Standalone, RxJs y NgRx<br>• <b>Profile / Mutua Madrileña</b>: Frontend Lead de 7 proyectos, arquitectura y migraciones de versión<br>• <b>NORU</b>: plataformas web y móviles con Angular Material y PrimeNG<br>• <b>Genius Plus</b>: lo enseñaba como instructor",
      en: "<b>Angular</b> is his speciality and the technology he has used the most:<br><br>• <b>Capitole</b>: Angular Standalone, RxJs and NgRx<br>• <b>Profile / Mutua Madrileña</b>: Frontend Lead of 7 projects, architecture and version migrations<br>• <b>NORU</b>: web and mobile platforms with Angular Material and PrimeNG<br>• <b>Genius Plus</b>: he taught it as an instructor",
    },
  },
  {
    id: 'react',
    stems: ['react', 'hooks', 'jsx'],
    answer: {
      es: "Sí. <b>React</b> figura en el stack de Capitole y de Profile. Lo usó en <b>NORU</b> con <b>Jest</b> y <b>Styled Components</b>, y lo enseñó, con React Hooks, como instructor en <b>Genius Plus</b>. Angular sigue siendo su especialidad.",
      en: "Yes. <b>React</b> is on the Capitole and Profile stacks. He used it at <b>NORU</b> with <b>Jest</b> and <b>Styled Components</b>, and taught it, with React Hooks, as an instructor at <b>Genius Plus</b>. Angular remains his speciality.",
    },
  },
  {
    id: 'app-stores',
    phrases: ['app store', 'play store', 'google play', 'publicado apps', 'publicar apps', 'published apps', 'publish apps', 'en las tiendas', 'in the stores'],
    answer: lang => (lang === 'es'
      ? `Ha desarrollado para <b>Android e iOS</b> en Profile/Mutua Madrileña y Capitole (Ionic, Capacitor, Cordova y Swift) y en NORU (Ionic y Cordova). El CV no lista publicaciones concretas en App Store o Play Store.`
      : `He has built for <b>Android and iOS</b> at Profile/Mutua Madrileña and Capitole (Ionic, Capacitor, Cordova and Swift) and at NORU (Ionic and Cordova). His CV does not list specific App Store or Play Store releases.`),
  },
  {
    id: 'mobile',
    stems: ['movil', 'mobile', 'ionic', 'capacitor', 'cordova', 'android', 'ios', 'swift', 'trapeze', 'hibrid', 'hybrid', 'nativ'],
    answer: {
      es: "Sí. Apps híbridas para Android e iOS:<br><br>• <b>Capitole y Profile / Mutua Madrileña</b>: Ionic, Capacitor, Cordova, Ionic Trapeze, Android y Swift. En Profile también migró esas versiones<br>• <b>NORU</b>: Ionic y Cordova, en apps de escritorio y móviles híbridas",
      en: "Yes. Hybrid Android and iOS apps:<br><br>• <b>Capitole and Profile / Mutua Madrileña</b>: Ionic, Capacitor, Cordova, Ionic Trapeze, Android and Swift. At Profile he also migrated those versions<br>• <b>NORU</b>: Ionic and Cordova, on desktop and hybrid mobile apps",
    },
  },
  {
    id: 'desktop',
    stems: ['escritorio', 'desktop'],
    answer: {
      es: 'En <b>NORU</b> desarrolló y mantuvo funcionalidades de aplicaciones de <b>escritorio</b> y móviles híbridas. El CV no nombra Electron ni Tauri en ese puesto.',
      en: 'At <b>NORU</b> he built and maintained features for <b>desktop</b> and hybrid mobile apps. His CV does not name Electron or Tauri on that role.',
    },
  },
  {
    id: 'databases',
    stems: ['mysql', 'sql', 'json'],
    phrases: ['base de datos', 'bases de datos', 'database', 'databases'],
    answer: {
      es: "En el trabajo la base de datos es <b>MySQL</b>, en Capitole, Profile/Mutua Madrileña y NORU. En todos sus puestos también ha movido datos en <b>JSON</b> con APIs REST.",
      en: "At work his database is <b>MySQL</b>, at Capitole, Profile/Mutua Madrileña and NORU. In every role he has also moved <b>JSON</b> data through REST APIs.",
    },
  },
  {
    id: 'backend',
    stems: ['backend', 'node', 'express', 'servidor', 'server', 'fullstack'],
    phrases: ['full stack', 'back end'],
    answer: {
      es: "Es un perfil frontend con backend acotado a lo que figura en sus puestos:<br><br>• <b>Node.js y Express</b>: los enseñaba como instructor en Genius Plus<br>• <b>MySQL</b> y <b>Keycloak</b> en Capitole y en Profile / Mutua Madrileña<br>• <b>APIs REST</b> en todos sus puestos<br><br>Java y Spring Boot no están en esos empleos.",
      en: "He is a frontend profile with the backend that his roles actually list:<br><br>• <b>Node.js and Express</b>: he taught them as an instructor at Genius Plus<br>• <b>MySQL</b> and <b>Keycloak</b> at Capitole and Profile / Mutua Madrileña<br>• <b>REST APIs</b> in every role<br><br>Java and Spring Boot are not on those jobs.",
    },
  },
  {
    id: 'api',
    stems: ['api', 'apis', 'rest', 'endpoint', 'http', 'interceptor'],
    answer: {
      es: "Ha consumido e integrado <b>APIs REST</b> en Capitole, Profile/Mutua Madrileña y NORU, y las enseñaba con <b>Node.js y Express</b> en Genius Plus. La autenticación que figura en Capitole y Profile es <b>Keycloak</b>.",
      en: "He has consumed and integrated <b>REST APIs</b> at Capitole, Profile/Mutua Madrileña and NORU, and taught how to build them with <b>Node.js and Express</b> at Genius Plus. The authentication listed at Capitole and Profile is <b>Keycloak</b>.",
    },
  },
  {
    id: 'security',
    stems: ['segurid', 'security', 'keycloak', 'oauth', 'autentic', 'authent', 'login', 'roles$'],
    phrases: ['roles y permisos', 'roles and permissions'],
    answer: {
      es: "<b>Keycloak</b> está en sus puestos de Capitole y de Profile/Mutua Madrileña, para la autenticación y autorización de las aplicaciones. Mutua es un cliente de seguros, así que esa pieza importa. El CV no detalla JWT, XSS ni CSRF como práctica aparte.",
      en: "<b>Keycloak</b> is on his Capitole and Profile/Mutua Madrileña roles, for authentication and authorisation. Mutua is an insurance client, so that piece matters. His CV does not list JWT, XSS or CSRF as a separate practice.",
    },
  },
  {
    id: 'testing',
    stems: ['testing', 'test', 'tests', 'tdd', 'jasmine', 'karma', 'cypress', 'jest', 'e2e', 'unitari', 'unit', 'prueba', 'calidad~0.6', 'quality~0.6'],
    answer: {
      es: "Sí:<br><br>• <b>Jasmine / Karma</b> en todos sus puestos con Angular (Capitole, Profile/Mutua Madrileña, NORU)<br>• <b>Jest</b> con React en NORU<br>• <b>Cypress</b> para pruebas e2e en NORU<br><br>Su CV recoge además experiencia con <b>TDD</b>.",
      en: "Yes:<br><br>• <b>Jasmine / Karma</b> in every Angular role (Capitole, Profile/Mutua Madrileña, NORU)<br>• <b>Jest</b> with React at NORU<br>• <b>Cypress</b> for e2e tests at NORU<br><br>His CV also lists <b>TDD</b> experience.",
    },
  },
  {
    id: 'cicd',
    stems: ['ci', 'cd', 'cicd', 'jenkins', 'pipeline', 'devops', 'desplieg', 'deploy', 'infraestructur', 'infrastructur'],
    phrases: ['integracion continua', 'continuous integration', 'continuous delivery', 'despliegue continuo', 'entrega continua'],
    answer: {
      es: "En el trabajo, su CI/CD es <b>Jenkins</b>: está en el stack de <b>Profile Software Services</b> (Mutua Madrileña) y de <b>Capitole</b>, junto a Git. Docker, Vercel y Kubernetes no figuran en esos puestos.",
      en: "At work, his CI/CD is <b>Jenkins</b>: it is on the <b>Profile Software Services</b> (Mutua Madrileña) and <b>Capitole</b> stacks, alongside Git. Docker, Vercel and Kubernetes are not on those roles.",
    },
  },
  {
    id: 'git',
    stems: ['git', 'github', 'gitlab', 'rama', 'branch', 'merge', 'rebase'],
    phrases: ['pull request', 'pull requests'],
    answer: {
      es: "<b>Git</b> está en todos sus puestos (Capitole, Profile/Mutua Madrileña, NORU): ramas, pull requests y revisiones de código en equipo. Como Frontend Lead revisaba y guiaba el trabajo de sus compañeros.",
      en: "<b>Git</b> is part of every role (Capitole, Profile/Mutua Madrileña, NORU): branches, pull requests and team code reviews. As Frontend Lead he reviewed and guided his teammates' work.",
    },
  },
  {
    id: 'previous',
    phrases: ['trabajo anterior', 'empleo anterior', 'empresa anterior', 'previous job', 'previous company', 'previous role', 'antes de capitole', 'before capitole'],
    stems: ['anterior', 'previous', 'pasad~0.6', 'antes~0.6'],
    answer: {
      es: 'Antes de Capitole:<br><br>• <b>Profile Software Services</b> (dic. 2022 – dic. 2026): Frontend Developer &amp; Frontend Lead para Mutua Madrileña, con 7 proyectos a cargo, arquitectura y migraciones<br>• <b>NORU</b>, Quito (2019 – 2022): Frontend Developer en aplicaciones de escritorio y móviles híbridas y en la plataforma educativa de la empresa<br>• <b>Genius Plus</b>, Quito (2019): instructor de desarrollo web para perfiles junior',
      en: 'Before Capitole:<br><br>• <b>Profile Software Services</b> (Dec 2022 – Dec 2026): Frontend Developer &amp; Frontend Lead for Mutua Madrileña, in charge of 7 projects, architecture and migrations<br>• <b>NORU</b>, Quito (2019 – 2022): Frontend Developer on desktop and hybrid mobile apps and the company\'s education platform<br>• <b>Genius Plus</b>, Quito (2019): web development instructor for junior profiles',
    },
  },
  {
    id: 'clean-code',
    phrases: ['clean code', 'codigo limpio', 'buenas practicas', 'best practices', 'calidad de codigo', 'code quality', 'deuda tecnica', 'tech debt'],
    stems: ['clean', 'limpio', 'mantenib', 'maintainab', 'deuda', 'debt', 'principios~0.6'],
    answer: {
      es: 'La calidad del código es parte central de su trabajo: aplica <b>principios SOLID</b> y <b>patrones de diseño</b>, testing con Jasmine/Karma y <b>TDD</b>, y CI/CD con Jenkins. Como Frontend Lead en Profile instruía a su equipo en buenas prácticas y controlaba la deuda técnica de 7 proyectos mientras los migraba a versiones más modernas.',
      en: 'Code quality is central to his work: he applies <b>SOLID principles</b> and <b>design patterns</b>, testing with Jasmine/Karma and <b>TDD</b>, and CI/CD with Jenkins. As Frontend Lead at Profile he coached his team on best practices and kept the tech debt of 7 projects under control while migrating them to newer versions.',
    },
  },
  {
    id: 'architecture',
    stems: ['arquitect', 'architect', 'solid', 'patron', 'pattern', 'escalab', 'scalab', 'estructur'],
    phrases: ['design patterns', 'patrones de diseno'],
    answer: {
      es: "La arquitectura es uno de sus puntos fuertes:<br><br>• En <b>Profile</b> lideró la arquitectura de varios proyectos de Mutua Madrileña y mantuvo estables 7 aplicaciones mientras se migraban y crecían<br>• En <b>NORU</b> tuvo un papel clave en la dirección de la arquitectura frontend, buscando robustez y escalabilidad<br>• En <b>Capitole</b> participa en el diseño de la solución y revisa su viabilidad técnica<br><br>Trabaja con <b>principios SOLID</b>, <b>patrones de diseño</b> y componentes reutilizables (Web Components).",
      en: "Architecture is one of his strengths:<br><br>• At <b>Profile</b> he led the architecture of several Mutua Madrileña projects and kept 7 apps stable while they were migrated and grew<br>• At <b>NORU</b> he played a key role in steering the frontend architecture, aiming for robustness and scalability<br>• At <b>Capitole</b> he takes part in solution design and reviews its technical feasibility<br><br>He works with <b>SOLID principles</b>, <b>design patterns</b> and reusable components (Web Components).",
    },
  },
  {
    id: 'agile',
    stems: ['scrum', 'agil', 'agile', 'jira', 'confluence', 'sprint', 'metodolog', 'methodolog'],
    answer: {
      es: "Trabaja con <b>SCRUM</b> desde NORU y también en Profile/Mutua Madrileña y Capitole. <b>Jira y Confluence</b> figuran en Profile y en Capitole.",
      en: "He has worked with <b>SCRUM</b> since NORU and also at Profile/Mutua Madrileña and Capitole. <b>Jira and Confluence</b> are listed at Profile and Capitole.",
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
    stems: ['rendimient', 'performance', 'optimiz', 'velocidad', 'vitals', 'lighthouse'],
    phrases: ['en produccion', 'in production'],
    answer: {
      es: "Como Frontend Lead en Profile se encargaba de <b>mantener y mejorar la estabilidad</b> de 7 aplicaciones en producción para Mutua Madrileña, y de mantenerlas al día con versiones más modernas de Angular, Ionic y Capacitor. El CV no detalla lazy loading ni análisis de bundle como práctica aparte.",
      en: "As Frontend Lead at Profile he was responsible for <b>keeping 7 production apps stable and improving them</b> for Mutua Madrileña, and for keeping them on newer Angular, Ionic and Capacitor versions. His CV does not list lazy loading or bundle analysis as a separate practice.",
    },
  },
  {
    id: 'build-tools',
    phrases: ['build tools', 'herramientas de build', 'angular cli'],
    answer: {
      es: "En sus puestos con Angular el tooling que corresponde es <b>Angular CLI</b>. Webpack, Vite y esbuild no figuran en el CV de esos empleos.",
      en: "On his Angular roles the tooling that applies is the <b>Angular CLI</b>. Webpack, Vite and esbuild are not on the CV for those jobs.",
    },
  },
  {
    id: 'design',
    stems: ['css', 'scss', 'sass', 'estilo', 'style', 'diseñ', 'disen', 'design', 'ui', 'ux', 'interfaz', 'interface', 'animac', 'animat', 'material', 'primeng', 'bootstrap', 'responsive', 'maquet'],
    answer: {
      es: "Domina <b>HTML, CSS y SCSS</b>. Profesionalmente ha trabajado con <b>Angular Material, PrimeNG y Bootstrap</b> en NORU y con <b>Styled Components</b> en React, también en NORU, y construye interfaces responsive.",
      en: "He is fluent in <b>HTML, CSS and SCSS</b>. Professionally he has worked with <b>Angular Material, PrimeNG and Bootstrap</b> at NORU and with <b>Styled Components</b> in React, also at NORU, and builds responsive interfaces.",
    },
  },
  {
    id: 'accessibility',
    stems: ['accesib', 'accessib', 'a11y'],
    answer: {
      es: "El CV no lista WCAG, ARIA ni una práctica de accesibilidad aparte. Lo que sí figura es maquetación con <b>HTML, CSS y SCSS</b> en sus puestos, y en NORU <b>Angular Material, PrimeNG y Bootstrap</b>.",
      en: "His CV does not list WCAG, ARIA or a separate accessibility practice. What it does list is UI work with <b>HTML, CSS and SCSS</b> on his roles, and <b>Angular Material, PrimeNG and Bootstrap</b> at NORU.",
    },
  },
  {
    id: 'realtime',
    phrases: ['tiempo real', 'real time'],
    answer: {
      es: "El CV no lista WebSockets ni PWAs. Su experiencia de producto en el dispositivo es la de las <b>apps híbridas</b>: Ionic, Capacitor y Cordova en Profile y Capitole, e Ionic y Cordova en NORU.",
      en: "His CV does not list WebSockets or PWAs. His on-device product experience is the <b>hybrid apps</b>: Ionic, Capacitor and Cordova at Profile and Capitole, and Ionic and Cordova at NORU.",
    },
  },
  {
    id: 'education',
    stems: ['estudi', 'study', 'studied', 'formacion', 'education', 'universidad', 'university', 'grado', 'degree', 'titul', 'certific', 'master$', 'masters$', 'autodidact', 'self taught'],
    phrases: ['como aprendiste', 'how did you learn', 'aprendiste a programar', 'learn to code', 'learned to code', 'carrera universitaria'],
    answer: {
      es: 'Tiene el <b>Grado en Ingeniería Informática</b>, además de <b>certificaciones de cursos y másteres</b>. Su CV también lo define como <b>completamente autodidacta</b>, y se mantiene al día con las tecnologías que usa en el trabajo.',
      en: 'He holds a <b>degree in Computer Engineering</b>, plus <b>course and master\'s certifications</b>. His CV also describes him as <b>fully self-taught</b>, and he keeps up to date with the technologies he uses at work.',
    },
  },
  {
    id: 'languages',
    stems: ['ingles', 'english', 'idioma', 'language', 'languages', 'espanol~0.5', 'spanish~0.5', 'bilingu'],
    phrases: ['trabajas en espanol', 'work in spanish', 'ingles b1', 'english b1', 'english level b1'],
    answer: {
      es: 'Trabaja en <b>español</b> y tiene un nivel de <b>inglés B1</b>, según su CV.',
      en: 'He works in <b>Spanish</b> and his <b>English level is B1</b>, according to his CV.',
    },
  },
  {
    id: 'location',
    stems: ['ubicac', 'location', 'ciudad', 'city', 'vives', 'live', 'pais', 'country', 'nacional', 'origen', 'origin'],
    phrases: ['de donde eres', 'where are you from', 'donde vives', 'where do you live'],
    answer: {
      es: 'Vive en <b>Madrid</b>.',
      en: 'He lives in <b>Madrid</b>.',
    },
  },
  {
    id: 'freelance',
    stems: ['freelanc~3', 'autonom', 'independient', 'independent', 'encargo'],
    phrases: ['por tu cuenta', 'on your own', 'proyectos personales', 'personal projects'],
    answer: lang => (lang === 'es'
      ? `Desde ${CODE_START} trabaja también como <b>Full Stack Developer freelance</b>: unos <b>50 proyectos</b> para clientes privados y propios, con un stack habitual de Angular, React e Ionic (Capacitor o Cordova), integrando también la API de OpenAI.`
      : `Since ${CODE_START} he has also worked as a <b>freelance Full Stack Developer</b>: around <b>50 projects</b> for private clients and himself, with a usual stack of Angular, React and Ionic (Capacitor or Cordova), also integrating the OpenAI API.`),
  },
  {
    id: 'sectors',
    stems: ['sector', 'industri', 'banca', 'banco', 'bank', 'seguro', 'aseguradora', 'insurance', 'fintech'],
    phrases: ['tipo de empresas', 'kind of companies', 'que clientes', 'which clients', 'trabajado en educacion', 'worked in education', 'sector educativo', 'consultoria tecnologica', 'tech consulting'],
    answer: {
      es: "Ha trabajado en varios sectores: <b>seguros</b> (Mutua Madrileña, a través de Profile Software Services), <b>educación</b> (en NORU, una plataforma para profesores y alumnos), <b>formación</b> (Genius Plus) y <b>consultoría tecnológica</b> (Capitole).",
      en: "He has worked across several sectors: <b>insurance</b> (Mutua Madrileña, through Profile Software Services), <b>education</b> (at NORU, a platform for teachers and students), <b>training</b> (Genius Plus) and <b>tech consulting</b> (Capitole).",
    },
  },
  {
    id: 'why-left',
    phrases: ['por que dejaste', 'por que te fuiste', 'por que cambiaste', 'por que saliste', 'por que pasaste', 'why did you leave', 'why did you change', 'why did you move', 'lead to analyst', 'reason for leaving', 'motivo de salida', 'por que quieres cambiar', 'why do you want to change'],
    answer: lang => (lang === 'es'
      ? `Su paso de Profile a Capitole fue una evolución de rol: de <b>Frontend Lead</b> a <b>Software Analyst</b>, con más peso en el análisis y el diseño de soluciones. Los motivos de cada cambio prefiere comentarlos en persona. ${contactLine(lang)}`
      : `His move from Profile to Capitole was a role evolution: from <b>Frontend Lead</b> to <b>Software Analyst</b>, with more weight on analysis and solution design. He prefers to discuss the reasons behind each move in person. ${contactLine(lang)}`),
  },
  {
    id: 'pressure',
    stems: ['presion', 'pressure', 'estres', 'stress', 'deadline', 'urgenc', 'prioriz', 'prioritiz', 'prioritis', 'multitask'],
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
      es: 'Su editor es <b>Neovim</b> (LSP y Mason, Telescope, Treesitter, LazyGit y Diffview), combinado con Claude Code o Cursor. VS Code no es el editor que presenta.',
      en: 'His editor is <b>Neovim</b> (LSP and Mason, Telescope, Treesitter, LazyGit and Diffview), combined with Claude Code or Cursor. VS Code is not the editor he presents.',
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
      es: "Algunos hitos de su carrera:<br><br>• Pasar de <b>instructor junior</b> en Genius Plus (2019) a <b>Frontend Lead</b> de 7 proyectos para Mutua Madrileña, y de ahí a <b>Software Analyst</b> en Capitole<br>• <b>Liderar la arquitectura y las migraciones</b> de esos proyectos manteniéndolos estables en producción<br>• Dirigir la arquitectura frontend de las plataformas de NORU, incluida su plataforma educativa",
      en: "Some milestones in his career:<br><br>• Going from <b>junior instructor</b> at Genius Plus (2019) to <b>Frontend Lead</b> of 7 projects for Mutua Madrileña, and then <b>Software Analyst</b> at Capitole<br>• <b>Leading the architecture and migrations</b> of those projects while keeping them stable in production<br>• Steering the frontend architecture of NORU's platforms, including its education platform",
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
      es: "Lo que reúne su perfil:<br><br>• <b>Liderazgo técnico real</b>: Frontend Lead con 7 proyectos a cargo, arquitectura y migraciones para Mutua Madrileña<br>• <b>Visión de negocio</b>: como Software Analyst en Capitole traduce requisitos en especificaciones claras<br>• <b>Amplitud</b>: Angular a fondo, React, móvil híbrido, Node.js y testing<br>• <b>IA aplicada con criterio</b> en su día a día<br>• <b>Iniciativa</b>: programando y aprendiendo por su cuenta desde 2016",
      en: "What his profile brings together:<br><br>• <b>Real technical leadership</b>: Frontend Lead in charge of 7 projects, architecture and migrations for Mutua Madrileña<br>• <b>Business view</b>: as a Software Analyst at Capitole he turns requirements into clear specs<br>• <b>Breadth</b>: deep Angular, React, hybrid mobile, Node.js and testing<br>• <b>AI applied with judgement</b> in his daily work<br>• <b>Initiative</b>: coding and learning on his own since 2016",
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
      es: "Según su CV, le apasiona <b>enfrentar nuevos desafíos y resolver problemas de forma creativa</b>, y se adapta rápido a nuevas tecnologías. Se nota en su trayectoria: de instructor a Frontend Lead y Software Analyst, y programando por su cuenta desde 2016.",
      en: "According to his CV, he is passionate about <b>taking on new challenges and solving problems creatively</b>, and he adapts quickly to new technologies. It shows in his career: from instructor to Frontend Lead and Software Analyst, and coding on his own since 2016.",
    },
  },
  {
    id: 'hobbies',
    stems: ['hobby', 'hobbies', 'aficion', 'pasatiempo'],
    phrases: ['tiempo libre', 'free time', 'fuera del trabajo', 'outside work', 'spare time'],
    answer: {
      es: "Buena parte de su tiempo libre la dedica a <b>estudiar y seguir programando</b> para mantenerse al día con las tecnologías modernas: lleva haciéndolo desde 2016.",
      en: "A good part of his free time goes into <b>studying and building</b> to keep up with modern technologies: he has been doing it since 2016.",
    },
  },
  {
    id: 'soft-skills',
    stems: ['comunicac', 'communicat', 'colabor', 'interpersonal', 'soft', 'blandas', 'teamwork'],
    phrases: ['trabajo en equipo', 'soft skills', 'habilidades blandas', 'negocio y desarrollo', 'business and development'],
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
      es: 'Aquí me centro en su perfil profesional, así que prefiero dejar fuera los datos personales. Si quieres, te cuento su experiencia, su rol en Capitole o su stack.',
      en: 'I focus on his professional profile here, so I\'d rather leave personal details out. I can tell you about his experience, his role at Capitole or his stack.',
    },
  },
  {
    id: 'about',
    phrases: ['quien es everit', 'who is everit', 'sobre ti', 'about you', 'about him', 'presentate', 'introduce yourself', 'hablame de ti', 'tell me about yourself', 'cuentame sobre ti', 'tu perfil', 'your profile', 'resumen'],
    stems: ['presenta', 'introduc'],
    answer: lang => (lang === 'es'
      ? `Everit es <b>Frontend Engineer</b> con más de <b>${proYears()} años</b> de experiencia en aplicaciones web y móviles híbridas, especializado en <b>Angular, RxJs, NgRx y TypeScript</b>, con React e Ionic también en su stack.<br><br>Fue <b>Frontend Lead</b> en Profile Software Services para Mutua Madrileña (7 proyectos, arquitectura y migraciones), antes trabajó en NORU y en Genius Plus, y hoy es <b>Software Analyst en Capitole</b>, en Madrid. Usa la IA a diario con criterio.`
      : `Everit is a <b>Frontend Engineer</b> with over <b>${proYears()} years</b> of experience in web and hybrid mobile apps, specialised in <b>Angular, RxJs, NgRx and TypeScript</b>, with React and Ionic in his stack too.<br><br>He was <b>Frontend Lead</b> at Profile Software Services for Mutua Madrileña (7 projects, architecture and migrations), worked at NORU and Genius Plus before that, and is now a <b>Software Analyst at Capitole</b> in Madrid. He uses AI daily with judgement.`),
  },
  {
    id: 'stack',
    stems: ['tecnolog', 'technolog', 'stack', 'herramient~0.6', 'tools~0.6', 'lenguaj', 'framework'],
    phrases: ['que sabes hacer', 'que dominas', 'what do you master', 'tech stack'],
    answer: {
      es: 'Stack de sus empleos, no del portfolio:<br><br>• <b>Frontend</b>: Angular (su especialidad), RxJs, NgRx, TypeScript, React, Web Components / Stencil.js, HTML/CSS/SCSS<br>• <b>Móvil</b>: Ionic, Capacitor, Cordova, Android, iOS/Swift<br>• <b>Datos</b>: APIs REST, MySQL, Keycloak, JSON. Node.js y Express los enseñó en Genius Plus<br>• <b>Testing</b>: Jasmine/Karma, Jest, Cypress, TDD<br>• <b>Entrega</b>: Git, Jenkins, Jira/Confluence, SCRUM<br>• <b>IA en el trabajo</b>: Claude Code, Cursor, ChatGPT, Gemini, Copilot, agentes y MCP',
      en: 'Stack from his jobs, not from the portfolio:<br><br>• <b>Frontend</b>: Angular (his speciality), RxJs, NgRx, TypeScript, React, Web Components / Stencil.js, HTML/CSS/SCSS<br>• <b>Mobile</b>: Ionic, Capacitor, Cordova, Android, iOS/Swift<br>• <b>Data</b>: REST APIs, MySQL, Keycloak, JSON. He taught Node.js and Express at Genius Plus<br>• <b>Testing</b>: Jasmine/Karma, Jest, Cypress, TDD<br>• <b>Delivery</b>: Git, Jenkins, Jira/Confluence, SCRUM<br>• <b>AI at work</b>: Claude Code, Cursor, ChatGPT, Gemini, Copilot, agents and MCP',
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


/**
 * Keywords of the original everit.ai patterns, kept so every question the first
 * version understood still reaches its topic. They weigh less than the curated
 * stems/phrases above. Words that misrouted questions ("hecho", "bien", "ok",
 * "plan", "next", "think"…) were left out on purpose.
 */
const LEGACY_KEYWORDS: Record<string, string[]> = {
  angular: ['framework'],
  spa: ['aplicacion web', 'web application'],
  react: [],
  stack: ['tech'],
  experience: ['experience', 'empleo', 'job', 'empresa', 'company', 'laboral', 'trayectoria profesional'],
  'ai-tools': ['inteligencia artificial', 'artificial intelligence', 'machine learning'],
  backend: ['full-stack'],
  agile: ['ágil'],
  hobbies: ['gusta', 'fuera del', 'outside'],
  education: ['aprender', 'learn', 'programar'],
  languages: ['speak', 'idiomas'],
  leadership: ['liderar', 'liderado', 'desempeñ'],
  design: ['ui/ux', 'estilos', 'styles'],
  about: ['eres', 'describe', 'presentat', 'introducción', 'introduction'],
  rxjs: ['reactive', 'stream'],
  state: ['state', 'estado', 'store'],
  performance: ['rápido', 'fast', 'speed'],
  salary: ['ganas', 'dinero', 'money', 'rate', 'precio', 'price', 'cost', 'coste'],
  years: ['carrera', 'recorrido'],
  personal: ['nacimiento', 'birth'],
  passion: ['impulsa', 'drive', 'love', 'encanta'],
  strengths: ['fuerte', 'strong', 'mejor en', 'best at', 'ventaja', 'advantage', 'talento', 'talent', 'diferente', 'different', 'especial', 'special', 'distingue', 'distinguish', 'stands out'],
  weakness: ['mejorar', 'improve', 'falta', 'lack', 'growth area'],
  cv: ['documento', 'document'],
  location: ['nationality', 'where from', 'spain', 'españa'],
  realtime: ['progressive', 'webapp', 'web app', 'installable', 'sse', 'event source', 'push'],
  achievements: ['success', 'mejor resultado', 'best result', 'accomplishment'],
  goals: ['meta', 'objective', 'vision', 'quiere ser', 'wants to be'],
  values: ['principle', 'cree', 'believ'],
  'this-site': ['sitio', 'site', 'hiciste esto', 'made this', 'construiste', 'built this'],
  'soft-skills': ['habilidad blanda', 'soft skill'],
  freelance: [],
  libraries: ['contribucion', 'contribution', 'ngx-ever'],
  previous: ['before', 'past'],
  references: ['referencia profesional'],
  security: ['autenticacion', 'authentication'],
  accessibility: ['screen reader', 'lector de pantalla', 'discapacidad', 'disability', 'inclusiv'],
  interview: ['selection'],
  'modern-angular': ['señal', 'nueva version', 'new version', 'moderno', 'modern', 'latest'],
  migrations: ['migracion', 'migration', 'update', 'antiguo', 'viejo', 'old'],
  api: ['rest api', 'api design', 'fetch', 'axios'],
  cicd: ['deployment', 'entorno', 'environment'],
  workflow: ['proceso', 'process', 'metodologia', 'enfoque', 'approach'],
  'clean-code': ['principios', 'mantenible', 'maintainable'],
  debugging: ['como resuelves', 'how do you solve', 'enfrentas', 'tackle', 'bloqueado', 'stuck'],
  'build-tools': ['build tool', 'compilacion', 'compilation', 'transpil', 'treeshaking', 'tree shaking'],
};

for (const intent of INTENTS) {
  for (const word of LEGACY_KEYWORDS[intent.id] ?? []) {
    const w = norm(word);
    if (w.includes(' ')) (intent.phrases ??= []).push(w);
    else (intent.stems ??= []).push(`${w}~0.6`);
  }
}

/**
 * The original contextual fallbacks: when nothing else matched, a question
 * shaped like "how…", "can he…" or "how many…" still gets a useful, true answer.
 */
const CONTEXTUAL_FALLBACKS: { triggers: string[]; answer: Text }[] = [
  {
    triggers: ['como', 'how', 'manera', 'way', 'forma', 'method', 'metodo', 'approach'],
    answer: {
      es: 'Su forma de trabajar es <b>pragmática y orientada a resultados</b>: requisitos claros, arquitectura pensada, tests y CI/CD, y la IA como apoyo con revisión propia. ¿Sobre qué quieres concretar? Por ejemplo: testing, arquitectura, liderazgo de equipo o migraciones.',
      en: 'His way of working is <b>pragmatic and results-oriented</b>: clear requirements, deliberate architecture, tests and CI/CD, and AI as support with his own review. What would you like to drill into? For example: testing, architecture, team leadership or migrations.',
    },
  },
  {
    triggers: ['puede', 'podria', 'can', 'could', 'capaz', 'able'],
    answer: {
      es: 'Everit tiene un perfil <b>muy versátil</b>: Angular a fondo, React, TypeScript, Node.js, móvil híbrido con Ionic, testing y CI/CD, con experiencia como Frontend Lead y como Software Analyst. ¿Sobre qué tecnología o responsabilidad quieres saber más?',
      en: 'Everit has a <b>very versatile</b> profile: deep Angular, React, TypeScript, Node.js, hybrid mobile with Ionic, testing and CI/CD, with experience as Frontend Lead and as Software Analyst. Which technology or responsibility would you like to know more about?',
    },
  },
  {
    triggers: ['cuanto', 'cuantos', 'cuantas', 'how much', 'how many', 'numero', 'number', 'cantidad', 'amount'],
    answer: {
      es: `Algunas cifras de su trayectoria:<br><br>• Más de <b>${proYears()} años</b> de experiencia profesional<br>• <b>7 proyectos</b> a su cargo como Frontend Lead para Mutua Madrileña<br>• <b>4 empresas</b>: Capitole, Profile Software Services, NORU y Genius Plus`,
      en: `Some numbers from his career:<br><br>• Over <b>${proYears()} years</b> of professional experience<br>• <b>7 projects</b> in his charge as Frontend Lead for Mutua Madrileña<br>• <b>4 companies</b>: Capitole, Profile Software Services, NORU and Genius Plus`,
    },
  },
];

function contextualFallback(q: string, lang: Lang): string | null {
  const padded = ` ${q} `;
  const hit = CONTEXTUAL_FALLBACKS.find(f => f.triggers.some(t => padded.includes(` ${norm(t)} `)));
  return hit ? hit.answer[lang] : null;
}

const SOCIAL = {
  greeting: {
    es: 'Hola. Soy la <b>IA de Everit</b>. Puedo contarte su rol en Capitole, su etapa como Frontend Lead en Mutua Madrileña, su stack o su trayectoria. ¿Por dónde empezamos?',
    en: 'Hi. I\'m <b>Everit\'s AI</b>. I can tell you about his role at Capitole, his time as Frontend Lead at Mutua Madrileña, his stack or his career. Where shall we start?',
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
  es: 'Eso no forma parte de su CV, así que prefiero no suponer. Puedo contarte su rol actual en <b>Capitole</b>, su etapa de <b>Frontend Lead</b> para Mutua Madrileña, su stack o su trayectoria.',
  en: 'That isn\'t part of his CV, so I\'d rather not guess. I can tell you about his current role at <b>Capitole</b>, his time as <b>Frontend Lead</b> for Mutua Madrileña, his stack or his career.',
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

  const contextual = contextualFallback(rest, lang);
  if (contextual) return contextual;

  return DEFLECTION[lang];
}

/** Every technology name in the portfolio, so tests can prove each one gets a real answer. */
export const STACK_NAMES: string[] = (technologies as { tech: string }[]).map(t => t.tech);
