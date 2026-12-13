import { Experience } from './experience.model';

/** The latest position, presented in the loader and under the sidebar headline. */
export interface CurrentRole {
  label: string;
  role: string;
  at: string;
  company: string;
  logo?: string;
  cover?: boolean;
  brand?: string;
}

/** "Software Analyst ― Capitole Consulting, Madrid" → role "Software Analyst". */
export function toCurrentRole(exp: Experience, lang: 'es' | 'en'): CurrentRole {
  return {
    label: lang === 'es' ? 'Actualmente' : 'Currently',
    role: exp.title.split(/\s*[―—-]\s+/)[0].trim(),
    at: lang === 'es' ? 'en' : 'at',
    company: exp.company,
    logo: exp.logo,
    cover: exp.logoCover,
    brand: exp.brand,
  };
}
