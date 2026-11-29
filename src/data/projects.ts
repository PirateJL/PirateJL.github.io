import type { ImageMetadata } from 'astro';
import type { TranslationKey } from '../i18n';

const images = import.meta.glob<ImageMetadata>('/src/assets/projects/**/*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  import: 'default',
});

/** Resolves `src/assets/projects/<slug>/<file>` at build time. A wrong file name fails the build. */
function img(slug: string, file: string): ImageMetadata {
  const path = `/src/assets/projects/${slug}/${file}`;
  const image = images[path];
  if (!image) {
    throw new Error(`Missing project image: ${path}`);
  }
  return image;
}

export type ProjectKind = 'web' | 'mobile' | 'package';

export interface Project {
  slug: string;
  title: string;
  label: TranslationKey;
  tags: TranslationKey[];
  kind: ProjectKind;
  /** External link (site, store page, package). Empty when the project is not public yet. */
  link?: string;
  description: TranslationKey;
  thumbnail: ImageMetadata;
  gallery: ImageMetadata[];
}

function gallery(slug: string, files: string[]): ImageMetadata[] {
  return files.map((file) => img(slug, file));
}

function numbered(prefix: string, count: number, ext: string): string[] {
  return Array.from({ length: count }, (_, i) => `${i + 1}-${prefix}.${ext}`);
}

export const projects: Project[] = [
  {
    slug: 'maarch-courrier',
    title: 'Maarch Courrier',
    label: 'tag.webApplication',
    tags: ['tag.companyProject', 'tag.openSource'],
    kind: 'web',
    link: 'https://preview.maarchcourrier.com',
    description: 'project.desc.maarchCourrier',
    thumbnail: img('maarch-courrier', 'logo_only.svg'),
    gallery: gallery('maarch-courrier', [
      'maarch-courrier-admin.png',
      'maarch-courrier-loging.png',
      'maarch-courrier-admin2.png',
    ]),
  },
  {
    slug: 'maarch-parapheur',
    title: 'Maarch Parapheur',
    label: 'tag.webApplication',
    tags: ['tag.companyProject', 'tag.openSource'],
    kind: 'web',
    link: 'https://preview.maarchparapheur.com',
    description: 'project.desc.maarchParapheur',
    thumbnail: img('maarch-parapheur', 'favicon.png'),
    gallery: gallery('maarch-parapheur', [
      'maarchparapheur-admin.png',
      'maarchparapheur-doc-circuit.png',
      'maarchparapheur-loging.png',
    ]),
  },
  {
    slug: 'isales-pro',
    title: 'iSales Pro',
    label: 'tag.professionalMobileApp',
    tags: ['tag.companyProject'],
    kind: 'mobile',
    link: 'https://play.google.com/store/apps/details?id=com.iSales_Pro___',
    description: 'project.desc.iSalesPro',
    thumbnail: img('isales-pro', 'isalespro-presentation-store.png'),
    gallery: gallery('isales-pro', [
      'isalespro-presentation-store.png',
      ...numbered('isalespro-presentation-store', 8, 'webp'),
    ]),
  },
  {
    slug: 'istock',
    title: 'iStock',
    label: 'tag.professionalMobileApp',
    tags: ['tag.companyProject'],
    kind: 'mobile',
    link: 'https://play.google.com/store/apps/details?id=com.iStock',
    description: 'project.desc.iStock',
    thumbnail: img('istock', 'istock-presentation-store.png'),
    gallery: gallery('istock', [
      'istock-presentation-store.png',
      ...numbered('istock-presentation-store', 5, 'jpg'),
      'istock-scaled-design-wireframe.png',
      'using-istock.png',
    ]),
  },
  {
    slug: 'iinventaire',
    title: 'iInventaire',
    label: 'tag.professionalMobileApp',
    tags: ['tag.companyProject'],
    kind: 'mobile',
    link: 'https://play.google.com/store/apps/details?id=com.iinventaire',
    description: 'project.desc.iInventaire',
    thumbnail: img('iinventaire', 'iinventaire-presentation-store.png'),
    gallery: gallery('iinventaire', [
      'iinventaire-presentation-store.png',
      ...numbered('iinventaire-presentation-store', 8, 'png'),
      'iinventaire-scaled-design-wireframe.png',
    ]),
  },
  {
    slug: 'inetty-mobile',
    title: 'iNetty Mobile',
    label: 'tag.professionalMobileApp',
    tags: ['tag.companyProject'],
    kind: 'mobile',
    link: 'https://play.google.com/store/apps/details?id=com.anexys.inetty',
    description: 'project.desc.iNettyMobile',
    thumbnail: img('inetty-mobile', 'inetty-presentation-store.png'),
    gallery: gallery('inetty-mobile', [
      'inetty-presentation-store.png',
      ...numbered('inetty-presentation-store', 8, 'jpg'),
    ]),
  },
  {
    slug: 'pacman',
    title: 'Pacman',
    label: 'tag.webGaming',
    tags: ['tag.personalProject'],
    kind: 'web',
    link: 'https://piratejl.github.io/Pacman-Web-Game',
    description: 'project.desc.pacman',
    thumbnail: img('pacman', 'game-intro.png'),
    gallery: gallery('pacman', ['carousel-1.png', 'carousel-2.png', 'carousel-3.png', 'carousel-4.png']),
  },
  {
    slug: 'archetype-ecs-lib',
    title: 'Archetype ECS Lib',
    label: 'tag.npmPackage',
    tags: ['tag.personalProject', 'tag.webGaming'],
    kind: 'package',
    link: 'https://www.npmjs.com/package/archetype-ecs-lib',
    description: 'project.desc.archetypeEcsLib',
    thumbnail: img('archetype-ecs-lib', 'favicon.png'),
    gallery: gallery('archetype-ecs-lib', ['favicon.png', 'image.png']),
  },
  {
    slug: 'project-ta',
    title: 'Project T.A.',
    label: 'tag.personalMobileApp',
    tags: ['tag.personalProject', 'tag.inDevelopment'],
    kind: 'mobile',
    description: 'project.desc.projectTA',
    thumbnail: img('project-ta', 'classified-stamp.png'),
    gallery: gallery('project-ta', ['classified-stamp.png']),
  },
];

export const linkLabel: Record<ProjectKind, TranslationKey> = {
  web: 'project.viewSite',
  mobile: 'project.viewApp',
  package: 'project.viewPackage',
};

/** Old `showcase-project.html#<title>` links are redirected with this map. */
export const slugByTitle: Record<string, string> = Object.fromEntries(projects.map((p) => [p.title, p.slug]));
