export interface ExperienceLink {
  label: string;
  url: string;
  iconUrl?: string;
}

export interface Experience {
  id?: number;
  title: string;
  /** Company display name (used as logo alt text). */
  company: string;
  /** Path under assets/ to the company logo, when available. */
  logo?: string;
  /** Logo is a full-bleed square image: fill the tile instead of padding it. */
  logoCover?: boolean;
  /** ng-icon name shown when there is no logo (e.g. freelance work). */
  icon?: string;
  /** Fallback initials shown when there is neither logo nor icon. */
  monogram?: string;
  /** Brand accent color for the logo tile glow. */
  brand?: string;
  description: string;
  skills: string[];
  date: string;
  links?: ExperienceLink[];
}
