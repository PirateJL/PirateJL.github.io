// Converts the project images in images/projects/<slug>/ into responsive AVIF + WebP files in
// public/img/projects/<slug>/ and writes src/app/data/image-manifest.json for the components.
// It also writes one JPEG per image for social previews (og:image): not every network reads WebP.
// Incremental: an image is processed again only when its source is newer than its outputs.
import { copyFile, mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { basename, extname, join, relative } from 'node:path';
import sharp from 'sharp';

const SOURCE_DIR = 'images/projects';
const OUTPUT_DIR = 'public/img/projects';
const MANIFEST = 'src/app/data/image-manifest.json';

/** Widths for <picture> (AVIF + WebP). */
const WIDTHS = [400, 800, 1200];
/** Width of the WebP opened by "full size" links. */
const FULL_WIDTH = 1920;
/** Width of the JPEG used as the share image (og:image). */
const SHARE_WIDTH = 1200;

async function listImages(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return listImages(path);
      return /\.(png|jpe?g|webp|svg)$/i.test(entry.name) ? [path] : [];
    }),
  );
  return files.flat().sort();
}

async function isFresh(source, outputs) {
  const sourceTime = (await stat(source)).mtimeMs;
  for (const output of outputs) {
    try {
      if ((await stat(output)).mtimeMs < sourceTime) return false;
    } catch {
      return false;
    }
  }
  return true;
}

const manifest = {};
let processed = 0;

for (const source of await listImages(SOURCE_DIR)) {
  const key = relative(SOURCE_DIR, source).split('\\').join('/'); // e.g. "pacman/game-intro.png"
  const slug = key.split('/')[0];
  const name = basename(source, extname(source));
  const outDir = join(OUTPUT_DIR, slug);
  const urlBase = `img/projects/${slug}/${name}`;
  await mkdir(outDir, { recursive: true });

  if (extname(source).toLowerCase() === '.svg') {
    const target = join(outDir, basename(source));
    if (!(await isFresh(source, [target]))) {
      await copyFile(source, target);
      processed++;
    }
    const { width = 0, height = 0 } = await sharp(source).metadata();
    manifest[key] = { svg: `${urlBase}.svg`, width, height };
    continue;
  }

  const image = sharp(source);
  const { width = 0, height = 0 } = await image.metadata();
  const widths = WIDTHS.filter((w) => w < width);
  widths.push(Math.min(width, WIDTHS.at(-1)));
  const uniqueWidths = [...new Set(widths)];
  const fullWidth = Math.min(width, FULL_WIDTH);

  const jobs = [
    ...uniqueWidths.flatMap((w) => [
      { path: join(outDir, `${name}-${w}.avif`), width: w, format: 'avif' },
      { path: join(outDir, `${name}-${w}.webp`), width: w, format: 'webp' },
    ]),
    { path: join(outDir, `${name}-full.webp`), width: fullWidth, format: 'webp' },
    { path: join(outDir, `${name}-share.jpg`), width: Math.min(width, SHARE_WIDTH), format: 'jpeg' },
  ];

  if (
    !(await isFresh(
      source,
      jobs.map((job) => job.path),
    ))
  ) {
    await Promise.all(
      jobs.map((job) => {
        const pipeline = sharp(source).resize({ width: job.width, withoutEnlargement: true });
        if (job.format === 'avif') return pipeline.avif({ quality: 55, effort: 3 }).toFile(job.path);
        if (job.format === 'jpeg') {
          // JPEG has no transparency: put transparent areas on white.
          return pipeline
            .flatten({ background: '#ffffff' })
            .jpeg({ quality: 80, mozjpeg: true })
            .toFile(job.path);
        }
        return pipeline.webp({ quality: 78 }).toFile(job.path);
      }),
    );
    processed++;
  }

  manifest[key] = {
    base: urlBase,
    width,
    height,
    widths: uniqueWidths,
    full: `${urlBase}-full.webp`,
    share: `${urlBase}-share.jpg`,
  };
}

await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Images: ${Object.keys(manifest).length} in manifest, ${processed} (re)generated.`);
