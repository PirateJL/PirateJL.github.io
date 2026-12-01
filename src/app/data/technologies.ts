/**
 * Every technology the site names, with its official page.
 * Project stacks (data/projects.ts) and skill tiers (data/career.ts) can only use these names,
 * so a typo fails type checking. The tag sphere shows all of them.
 * List languages, frameworks, libraries, databases and practices only: no IDEs and no file formats.
 */
export const technologies = {
  PHP: 'https://www.php.net',
  TypeScript: 'https://www.typescriptlang.org',
  JavaScript: 'https://en.wikipedia.org/wiki/JavaScript',
  Angular: 'https://angular.dev',
  'Angular Material': 'https://material.angular.dev',
  'React Native': 'https://reactnative.dev',
  'Node.js': 'https://nodejs.org',
  HTML: 'https://en.wikipedia.org/wiki/HTML',
  CSS: 'https://en.wikipedia.org/wiki/CSS',
  Bootstrap: 'https://getbootstrap.com',
  'Material Design': 'https://m3.material.io',
  'Font Awesome': 'https://fontawesome.com',
  jQuery: 'https://jquery.com',
  'jQuery Typeahead': 'https://github.com/running-coder/jquery-typeahead',
  TinyMCE: 'https://www.tiny.cloud',
  // PHP libraries and tools for documents, search and logs.
  FPDF: 'https://www.fpdf.org',
  FPDI: 'https://www.setasign.com/products/fpdi/',
  PDFB: 'https://chir.ag/projects/pdfb/',
  pdftotext: 'https://poppler.freedesktop.org',
  TinyButStrong: 'https://www.tinybutstrong.com',
  Monolog: 'https://github.com/Seldaek/monolog',
  Typesense: 'https://typesense.org',
  'Zend Search Lucene': 'https://github.com/zendframework/ZendSearch',
  PostgreSQL: 'https://www.postgresql.org',
  MySQL: 'https://www.mysql.com',
  REST: 'https://en.wikipedia.org/wiki/REST',
  Python: 'https://www.python.org',
  Java: 'https://en.wikipedia.org/wiki/Java_(programming_language)',
  Kotlin: 'https://kotlinlang.org',
  Swift: 'https://www.swift.org',
  'C#': 'https://en.wikipedia.org/wiki/C_Sharp_(programming_language)',
  Docker: 'https://www.docker.com',
  Git: 'https://git-scm.com',
  Ionic: 'https://ionicframework.com/',
  'three.js': 'https://threejs.org',
} as const satisfies Record<string, string>;

export type Technology = keyof typeof technologies;

/**
 * Third-party services a project connects to, with their official page.
 * They are vendors, not technologies: project pages list them, but the tag sphere does not.
 */
export const services = {
  Docaposte: 'https://www.docaposte.com/',
  Yousign: 'https://yousign.com/',
} as const satisfies Record<string, string>;

export type Service = keyof typeof services;
