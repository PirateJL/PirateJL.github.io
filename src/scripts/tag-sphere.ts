interface TagCanvasApi {
  /** Returns nothing; throws when the canvas cannot be used. */
  Start(canvasId: string, listId: string, options: Record<string, unknown>): void;
  Pause(canvasId: string): void;
  Resume(canvasId: string): void;
}

declare global {
  interface Window {
    TagCanvas?: TagCanvasApi;
  }
}

const CANVAS_ID = 'tag-sphere-canvas';
const LIST_ID = 'tag-sphere-list';

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Cannot load ${src}`));
    document.head.append(script);
  });
}

/** Starts the sphere and keeps it in sync with the global animation switch. */
export async function initTagSphere(): Promise<void> {
  const figure = document.querySelector<HTMLElement>('[data-tag-sphere]');
  if (!figure) return;

  try {
    await loadScript('/vendor/tagcanvas.js');
  } catch {
    return; // The list stays visible as chips.
  }

  const tagCanvas = window.TagCanvas;
  if (!tagCanvas) return;

  // Tags are drawn on the canvas: wait for Alegreya so they do not use the fallback font.
  await document.fonts.ready;

  // The canvas must be visible before TagCanvas measures it.
  figure.dataset.ready = 'true';
  try {
    tagCanvas.Start(CANVAS_ID, LIST_ID, {
      textColour: '#e8b84a',
      textFont: "'Alegreya Variable', Georgia, serif",
      outlineColour: '#6fdccf',
      outlineMethod: 'colour',
      reverse: true,
      depth: 0.8,
      maxSpeed: 0.05,
      weight: true,
      weightFrom: 'data-weight',
      weightSizeMin: 14,
      weightSizeMax: 30,
      wheelZoom: false,
    });
  } catch {
    figure.dataset.ready = 'false';
    return;
  }

  const sync = () => {
    if (document.documentElement.dataset.motion === 'paused') {
      tagCanvas.Pause(CANVAS_ID);
    } else {
      tagCanvas.Resume(CANVAS_ID);
    }
  };
  // Pausing before the first frame leaves the canvas blank: let it draw once first.
  window.setTimeout(sync, 300);
  document.addEventListener('motionchange', sync);
}
