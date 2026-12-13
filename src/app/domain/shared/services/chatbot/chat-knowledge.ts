import esJobs from '../../../../../assets/data/es/experience.json';
import enJobs from '../../../../../assets/data/en/experience.json';
import esProjects from '../../../../../assets/data/es/projects.json';
import enProjects from '../../../../../assets/data/en/projects.json';
import technologies from '../../../../../assets/data/technologies.json';

interface Job {
  title: string;
  company: string;
  date?: string;
  description: string;
  skills?: string[];
}

interface Project {
  title: string;
  description: string;
  stack?: string[];
  url?: string;
  githubUrl?: string;
}

interface Tech {
  tech: string;
  category: string;
}

export interface Hit {
  kind: 'project' | 'job' | 'tech';
  id: string;
}

const CAT: Record<string, { es: string; en: string }> = {
  frontend: { es: 'frontend', en: 'frontend' },
  ai: { es: 'IA', en: 'AI' },
  mobile: { es: 'móvil', en: 'mobile' },
  backend: { es: 'backend y datos', en: 'backend and data' },
  testing: { es: 'testing', en: 'testing' },
  tooling: { es: 'herramientas', en: 'tooling' },
  practices: { es: 'arquitectura y prácticas', en: 'architecture and practices' },
};

export function norm(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_/]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function shortName(title: string): string {
  return title.split(/\s+[―—–-]\s+/)[0].replace(/^@/, '').trim();
}

function paras(text: string): string[] {
  return text.split(/\n+/).map(p => p.trim()).filter(Boolean);
}

function hasAlias(q: string, alias: string): boolean {
  const a = norm(alias);
  if (a.length < 4 || !q.includes(a)) return false;
  if (a.includes(' ')) return true;
  return new RegExp(`\\b${a}\\b`).test(q);
}

function jobAnswer(job: Job, lang: 'es' | 'en', more: boolean): string {
  const role = shortName(job.title);
  const parts = paras(job.description);
  const body = more ? parts.slice(0, 2).join('<br><br>') : parts[0];
  const skills = (job.skills ?? []).slice(0, 8).join(', ');
  if (lang === 'es') {
    return `<b>${role}</b> en <b>${job.company}</b>${job.date ? ` (${job.date})` : ''}.<br><br>${body}<br><br><b>Tecnologías de ese rol:</b> ${skills}.`;
  }
  return `<b>${role}</b> at <b>${job.company}</b>${job.date ? ` (${job.date})` : ''}.<br><br>${body}<br><br><b>Technologies in that role:</b> ${skills}.`;
}

function projectAnswer(project: Project, others: string[], lang: 'es' | 'en', more: boolean): string {
  const name = shortName(project.title);
  const parts = paras(project.description);
  const body = more ? parts.slice(0, 2).join('<br><br>') : parts[0];
  const stack = (project.stack ?? []).slice(0, 8).join(', ');
  const link = project.url || project.githubUrl;
  const related = others.slice(0, 3).join(', ');
  if (lang === 'es') {
    return `<b>${name}</b> es un proyecto de Everit publicado en este portfolio.<br><br>${body}<br><br><b>Stack:</b> ${stack}.${link ? `<br><b>Enlace:</b> ${link}` : ''}<br><br>Otros proyectos del portfolio: ${related}.`;
  }
  return `<b>${name}</b> is one of Everit's projects on this portfolio.<br><br>${body}<br><br><b>Stack:</b> ${stack}.${link ? `<br><b>Link:</b> ${link}` : ''}<br><br>Other portfolio projects: ${related}.`;
}

function techAnswer(tech: Tech, jobs: Job[], lang: 'es' | 'en'): string {
  const cat = CAT[tech.category]?.[lang] ?? tech.category;
  const used = jobs.find(j => (j.skills ?? []).some(s => norm(s).includes(norm(tech.tech))));
  if (lang === 'es') {
    const where = used ? ` La usa en su etapa en <b>${used.company}</b> (${shortName(used.title)}).` : '';
    return `Sí. <b>${tech.tech}</b> forma parte del stack de Everit, en la categoría <b>${cat}</b> de este portfolio.${where} Puedo concretar en qué proyecto o empresa la ha aplicado.`;
  }
  const where = used ? ` He uses it in his time at <b>${used.company}</b> (${shortName(used.title)}).` : '';
  return `Yes. <b>${tech.tech}</b> is part of Everit's stack, under <b>${cat}</b> on this portfolio.${where} I can pin down the project or company where he applied it.`;
}

/** Named project, role or technology from the CV and the portfolio. */
export function answerEntity(query: string, lang: 'es' | 'en', more = false): { html: string; hit: Hit } | null {
  const q = norm(query);
  const jobs = (lang === 'es' ? esJobs : enJobs) as Job[];
  const projects = (lang === 'es' ? esProjects : enProjects) as Project[];
  const otherJobs = (lang === 'es' ? enJobs : esJobs) as Job[];

  const best: { len: number; html: string; hit: Hit }[] = [];
  const consider = (len: number, html: string, hit: Hit): void => {
    if (!best[0] || len > best[0].len) best[0] = { len, html, hit };
  };

  projects.forEach((project, i) => {
    const name = shortName(project.title);
    const enName = shortName((enProjects as Project[])[i]?.title ?? name);
    if (!hasAlias(q, name) && !hasAlias(q, enName)) return;
    const others = projects.map(p => shortName(p.title)).filter(n => norm(n) !== norm(name));
    consider(Math.max(norm(name).length, norm(enName).length), projectAnswer(project, others, lang, more), {
      kind: 'project',
      id: name,
    });
  });

  jobs.forEach((job, i) => {
    const aliases = [job.company, shortName(job.title), otherJobs[i]?.company].filter(Boolean) as string[];
    if (norm(job.company) === 'profile software services') aliases.push('mutua', 'mutua madrilena');
    const token = norm(job.company).split(' ')[0];
    if (token.length >= 4) aliases.push(token);
    const matched = aliases.filter(a => hasAlias(q, a));
    if (!matched.length) return;
    const len = Math.max(...matched.map(a => norm(a).length));
    consider(len, jobAnswer(job, lang, more), { kind: 'job', id: job.company });
  });

  return best[0] ? { html: best[0].html, hit: best[0].hit } : null;
}

/** Stack item from the technologies section, when no richer answer matched. */
export function answerTech(query: string, lang: 'es' | 'en'): { html: string; hit: Hit } | null {
  const q = norm(query);
  const jobs = (lang === 'es' ? esJobs : enJobs) as Job[];
  let best: { len: number; tech: Tech } | null = null;
  for (const tech of technologies as Tech[]) {
    const a = norm(tech.tech);
    if (a.length < 4 || !hasAlias(q, tech.tech)) continue;
    if (!best || a.length > best.len) best = { len: a.length, tech };
  }
  if (!best) return null;
  return { html: techAnswer(best.tech, jobs, lang), hit: { kind: 'tech', id: best.tech.tech } };
}

export function deepen(hit: Hit, lang: 'es' | 'en'): string | null {
  return answerEntity(hit.id, lang, true)?.html ?? null;
}
