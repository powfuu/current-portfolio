export type TechCategory =
  | 'frontend'
  | 'mobile'
  | 'backend'
  | 'testing'
  | 'tooling'
  | 'ai'
  | 'practices';

export interface Technologies {
  tech: string;
  src: string;
  id: number;
  category: TechCategory;
  /** Single-colour logo drawn in black: inverted on the dark theme so it stays visible. */
  mono?: boolean;
}
