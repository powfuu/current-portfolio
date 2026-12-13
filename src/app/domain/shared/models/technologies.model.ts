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
}
