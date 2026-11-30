/** Technologies shown in the tag sphere. `weight` (0–100) sets the tag size. */
export const technologies: { name: string; weight: number; url: string }[] = [
  { name: 'C#', weight: 78, url: 'https://en.wikipedia.org/wiki/C_Sharp_(programming_language)' },
  { name: 'Visual Studio', weight: 85, url: 'https://visualstudio.microsoft.com' },
  { name: 'Android Studio', weight: 85, url: 'https://developer.android.com/studio' },
  { name: 'Java', weight: 78, url: 'https://en.wikipedia.org/wiki/Java_(programming_language)' },
  { name: 'Kotlin', weight: 73, url: 'https://kotlinlang.org' },
  { name: 'React Native', weight: 90, url: 'https://reactnative.dev' },
  { name: 'Xcode', weight: 70, url: 'https://developer.apple.com/xcode' },
  { name: 'Swift', weight: 70, url: 'https://www.swift.org' },
  { name: 'HTML', weight: 80, url: 'https://en.wikipedia.org/wiki/HTML' },
  { name: 'CSS', weight: 80, url: 'https://en.wikipedia.org/wiki/CSS' },
  { name: 'JavaScript', weight: 80, url: 'https://en.wikipedia.org/wiki/JavaScript' },
  { name: 'TypeScript', weight: 85, url: 'https://www.typescriptlang.org' },
  { name: 'Angular', weight: 83, url: 'https://angular.dev' },
  { name: 'Bootstrap', weight: 70, url: 'https://getbootstrap.com' },
  { name: 'Material Design', weight: 70, url: 'https://m3.material.io' },
  { name: 'npm', weight: 70, url: 'https://www.npmjs.com' },
  { name: 'Node.js', weight: 85, url: 'https://nodejs.org' },
  { name: 'PHP', weight: 80, url: 'https://www.php.net' },
  { name: 'MySQL', weight: 90, url: 'https://www.mysql.com' },
  { name: 'PostgreSQL', weight: 90, url: 'https://www.postgresql.org' },
  { name: 'REST', weight: 90, url: 'https://en.wikipedia.org/wiki/REST' },
  { name: 'JSON', weight: 100, url: 'https://www.json.org' },
  { name: 'Git', weight: 78, url: 'https://git-scm.com' },
];

/**
 * Skill tiers on the Skills page, grouped by how the skill is used, not by a self-rated score.
 * `title` and `meaning` are translation keys. `projects` lists project slugs (data/projects.ts) as evidence.
 */
export interface SkillTier {
  title: string;
  meaning: string;
  skills: { name: string; projects?: string[] }[];
}

const maarch = ['maarch-courrier', 'maarch-parapheur'];
const mobileApps = ['isales-pro', 'istock', 'iinventaire', 'inetty-mobile']

export const skillTiers: SkillTier[] = [
  {
    title: 'skills.tiers.daily.title',
    meaning: 'skills.tiers.daily.meaning',
    skills: [
      { name: 'PHP', projects: maarch },
      { name: 'TypeScript', projects: ['archetype-ecs-lib'] },
      { name: 'PostgreSQL' },
      { name: 'Git' },
      { name: 'Docker' },
    ],
  },
  {
    title: 'skills.tiers.comfortable.title',
    meaning: 'skills.tiers.comfortable.meaning',
    skills: [
      { name: 'Angular', projects: maarch },
      { name: 'JavaScript', projects: ['pacman'] },
      { name: 'Node.js' },
      { name: 'Python' },
    ],
  },
  {
    title: 'skills.tiers.familiar.title',
    meaning: 'skills.tiers.familiar.meaning',
    skills: [
      { name: 'React Native', projects: mobileApps}, 
      { name: 'Kotlin' }, 
      { name: 'Swift' }, 
      { name: 'Java' }, 
    ],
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
