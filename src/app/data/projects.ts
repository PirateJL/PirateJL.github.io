import { imageEntry, isSvg } from './images';
import type { Service, Technology } from './technologies';

export type ProjectKind = 'web' | 'mobile' | 'package';

export interface Project {
  slug: string;
  title: string;
  /** Translation keys (public/i18n/*.json). */
  label: string;
  tags: string[];
  /** What the project is built with. It feeds the tag sphere sizes and the skill tier evidence. */
  stack: Technology[];
  /** Third-party services the project connects to. They are not in the tag sphere. */
  integrations?: Service[];
  kind: ProjectKind;
  /** External link (site, store page, package). Absent when the project is not public yet. */
  link?: string;
  /** Public source code repository. */
  source?: string;
  /** Path of a playable demo on this site, without the language prefix (`sail/`). */
  demo?: string;
  /** Translation key of an HTML text, rendered with [innerHTML]. */
  description: string;
  /** Image keys: `<slug>/<file>` in images/projects/. */
  thumbnail: string;
  gallery: string[];
}

const label = {
  webApplication: 'tag.webApplication',
  webGaming: 'tag.webGaming',
  npmPackage: 'tag.npmPackage',
  professionalMobileApp: 'tag.professionalMobileApp',
  personalMobileApp: 'tag.personalMobileApp',
};

const tag = {
  companyProject: 'tag.companyProject',
  personalProject: 'tag.personalProject',
  openSource: 'tag.openSource',
  inDevelopment: 'tag.inDevelopment',
  webGaming: label.webGaming,
};

export const linkLabel: Record<ProjectKind, string> = {
  web: 'project.viewSite',
  mobile: 'project.viewApp',
  package: 'project.viewPackage',
};

const images = (slug: string, files: string[]) => files.map((file) => `${slug}/${file}`);
const numbered = (prefix: string, count: number, ext: string) =>
  Array.from({ length: count }, (_, i) => `${i + 1}-${prefix}.${ext}`);

export const projects: Project[] = [
  {
    slug: 'isales-pro',
    title: 'iSales Pro',
    label: label.professionalMobileApp,
    tags: [tag.companyProject],
    stack: ['React Native', 'JavaScript'],
    kind: 'mobile',
    link: 'https://play.google.com/store/apps/details?id=com.iSales_Pro___',
    description: 'project.desc.iSalesPro',
    thumbnail: 'isales-pro/isalespro-presentation-store.png',
    gallery: images('isales-pro', [
      'isalespro-presentation-store.png',
      ...numbered('isalespro-presentation-store', 8, 'webp'),
    ]),
  },
  {
    slug: 'istock',
    title: 'iStock',
    label: label.professionalMobileApp,
    tags: [tag.companyProject],
    stack: ['React Native', 'JavaScript'],
    kind: 'mobile',
    link: 'https://play.google.com/store/apps/details?id=com.iStock',
    description: 'project.desc.iStock',
    thumbnail: 'istock/istock-presentation-store.png',
    gallery: images('istock', [
      'istock-presentation-store.png',
      ...numbered('istock-presentation-store', 5, 'jpg'),
      'istock-scaled-design-wireframe.png',
      'using-istock.png',
    ]),
  },
  {
    slug: 'iinventaire',
    title: 'iInventaire',
    label: label.professionalMobileApp,
    tags: [tag.companyProject],
    stack: ['React Native', 'JavaScript'],
    kind: 'mobile',
    link: 'https://play.google.com/store/apps/details?id=com.iinventaire',
    description: 'project.desc.iInventaire',
    thumbnail: 'iinventaire/iinventaire-presentation-store.png',
    gallery: images('iinventaire', [
      'iinventaire-presentation-store.png',
      ...numbered('iinventaire-presentation-store', 8, 'png'),
      'iinventaire-scaled-design-wireframe.png',
    ]),
  },
  {
    slug: 'inetty-mobile',
    title: 'iNetty Mobile',
    label: label.professionalMobileApp,
    tags: [tag.companyProject],
    stack: ['React Native', 'JavaScript'],
    kind: 'mobile',
    link: 'https://play.google.com/store/apps/details?id=com.anexys.inetty',
    description: 'project.desc.iNettyMobile',
    thumbnail: 'inetty-mobile/inetty-presentation-store.png',
    gallery: images('inetty-mobile', [
      'inetty-presentation-store.png',
      ...numbered('inetty-presentation-store', 8, 'jpg'),
    ]),
  },
  {
    slug: 'maarch-courrier',
    title: 'Maarch Courrier',
    label: label.webApplication,
    tags: [tag.companyProject, tag.openSource],
    stack: [
      'PHP',
      'Angular',
      'TypeScript',
      'PostgreSQL',
      'Angular Material',
      'Bootstrap',
      'Font Awesome',
      'jQuery',
      'jQuery Typeahead',
      'TinyMCE',
      'FPDF',
      'FPDI',
      'PDFB',
      'pdftotext',
      'TinyButStrong',
      'Monolog',
      'Typesense',
      'Zend Search Lucene',
    ],
    kind: 'web',
    link: 'https://preview.maarchcourrier.com',
    source: 'https://labs.maarch.org/maarch/MaarchCourrier',
    description: 'project.desc.maarchCourrier',
    thumbnail: 'maarch-courrier/logo_only.svg',
    gallery: images('maarch-courrier', [
      'maarch-courrier-admin.png',
      'maarch-courrier-loging.png',
      'maarch-courrier-admin2.png',
    ]),
  },
  {
    slug: 'maarch-parapheur',
    title: 'Maarch Parapheur',
    label: label.webApplication,
    tags: [tag.companyProject, tag.openSource],
    stack: [
      'PHP',
      'Angular',
      'Angular Material',
      'TypeScript',
      'PostgreSQL',
      'Bootstrap',
      'Font Awesome',
      'Ionic',
      'jQuery',
    ],
    integrations: ['Docaposte', 'Yousign'],
    kind: 'web',
    link: 'https://preview.maarchparapheur.com',
    source: 'https://labs.maarch.org/maarch/MaarchParapheur',
    description: 'project.desc.maarchParapheur',
    thumbnail: 'maarch-parapheur/favicon.png',
    gallery: images('maarch-parapheur', [
      'maarchparapheur-admin.png',
      'maarchparapheur-doc-circuit.png',
      'maarchparapheur-loging.png',
    ]),
  },
  {
    slug: 'pacman',
    title: 'Pacman',
    label: label.webGaming,
    tags: [tag.personalProject],
    stack: ['JavaScript', 'HTML', 'CSS'],
    kind: 'web',
    link: 'https://piratejl.github.io/Pacman-Web-Game',
    source: 'https://github.com/PirateJL/Pacman-Web-Game',
    description: 'project.desc.pacman',
    thumbnail: 'pacman/game-intro.png',
    gallery: images('pacman', ['carousel-1.png', 'carousel-2.png', 'carousel-3.png', 'carousel-4.png']),
  },
  {
    slug: 'archetype-ecs-lib',
    title: 'Archetype ECS Lib',
    label: label.npmPackage,
    tags: [tag.personalProject, tag.webGaming],
    stack: ['TypeScript'],
    kind: 'package',
    link: 'https://www.npmjs.com/package/archetype-ecs-lib',
    source: 'https://github.com/PirateJL/archetype-ecs-lib',
    demo: 'sail/',
    description: 'project.desc.archetypeEcsLib',
    thumbnail: 'archetype-ecs-lib/favicon.png',
    gallery: images('archetype-ecs-lib', ['favicon.png', 'image.png']),
  },
  {
    slug: 'project-ta',
    title: 'Project T.A.',
    label: label.personalMobileApp,
    tags: [tag.personalProject, tag.inDevelopment],
    stack: ['Python'],
    kind: 'mobile',
    description: 'project.desc.projectTA',
    thumbnail: 'project-ta/classified-stamp.png',
    gallery: images('project-ta', ['classified-stamp.png']),
  },
];

/** Share image (og:image) of a project: the first raster image among its thumbnail and gallery. */
export function shareImage(project: Project): string | undefined {
  for (const key of [project.thumbnail, ...project.gallery]) {
    const entry = imageEntry(key);
    if (!isSvg(entry)) return entry.share;
  }
  return undefined;
}

// Fail at build time (pre-rendering) when an image key has no generated files.
for (const project of projects) {
  [project.thumbnail, ...project.gallery].forEach(imageEntry);
}
