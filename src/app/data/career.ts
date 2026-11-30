import type { Technology } from './technologies';

/**
 * Skill tiers on the Skills page: how well I know a skill, grouped by how I use it, with no score.
 * `title` and `meaning` are translation keys. The evidence links come from the project stacks.
 * Keep 3 to 5 skills per tier.
 */
export interface SkillTier {
  title: string;
  meaning: string;
  skills: Technology[];
}

export const skillTiers: SkillTier[] = [
  {
    title: 'skills.tiers.daily.title',
    meaning: 'skills.tiers.daily.meaning',
    skills: ['PHP', 'TypeScript', 'PostgreSQL', 'Git', 'Docker'],
  },
  {
    title: 'skills.tiers.comfortable.title',
    meaning: 'skills.tiers.comfortable.meaning',
    skills: ['Angular', 'JavaScript', 'Node.js', 'Python'],
  },
  {
    title: 'skills.tiers.familiar.title',
    meaning: 'skills.tiers.familiar.meaning',
    skills: ['React Native', 'Kotlin', 'Swift', 'Java'],
  },
];

export interface Job {
  /** Translation keys (public/i18n/*.json). */
  title: string;
  company: string;
  /** A literal period such as `2020–2021`, or a translation key. */
  period: string | { key: string };
  /** Still ongoing: the period ends with the translated "today". */
  current?: boolean;
  /** One mission per line. */
  missions: string;
}

/** Most recent first. */
export const jobs: Job[] = [
  {
    title: 'work.maarch2024.title',
    company: 'Maarch',
    period: '2024',
    current: true,
    missions: 'work.maarch2024.missions',
  },
  {
    title: 'work.maarch2022.title',
    company: 'Maarch',
    period: '2022–2024',
    missions: 'work.maarch2022.missions',
  },
  { title: 'work.atos.title', company: 'Atos', period: '2020–2021', missions: 'work.atos.missions' },
  {
    title: 'work.bdcFullStack.title',
    company: 'Big Data Consulting',
    period: '2019–2021',
    missions: 'work.bdcFullStack.missions',
  },
  {
    title: 'work.bdcIntern.title',
    company: 'Big Data Consulting',
    period: { key: 'work.bdcIntern.date' },
    missions: 'work.bdcIntern.missions',
  },
];
