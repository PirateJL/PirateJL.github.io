import manifest from './image-manifest.json';

/** One entry of the manifest written by scripts/optimize-images.mjs. URLs are relative to <base href>. */
export interface RasterImage {
  base: string;
  width: number;
  height: number;
  widths: number[];
  full: string;
  /** JPEG for social previews (og:image). */
  share: string;
}

export interface SvgImage {
  svg: string;
  width: number;
  height: number;
}

export type ImageEntry = RasterImage | SvgImage;

const entries = manifest as Record<string, ImageEntry>;

export function imageEntry(key: string): ImageEntry {
  const entry = entries[key];
  if (!entry) {
    throw new Error(`Unknown image "${key}". Add it to images/projects/ and run "npm run images".`);
  }
  return entry;
}

export function isSvg(entry: ImageEntry): entry is SvgImage {
  return 'svg' in entry;
}
