import type { SavedViewSurfaceType, ValueStoryFilters } from '@value-trak/types';
import { serializeValueStoryViewState, surfacePath } from './value-story-view-state';

export type StorySurface = 'timeline' | 'dashboard';

export function surfaceKind(surfaceType?: SavedViewSurfaceType | string): StorySurface {
  return surfaceType?.includes('dashboard') ? 'dashboard' : 'timeline';
}

export function workingPathFor(surface: StorySurface) {
  return surface === 'dashboard' ? '/dashboard' : '/timeline';
}

export function presentationPathFor(surface: StorySurface) {
  return surface === 'dashboard' ? '/presentation/dashboard' : '/presentation/timeline';
}

export function capturePathFor(surface: StorySurface) {
  return surface === 'dashboard' ? '/capture/dashboard' : '/capture/timeline';
}

export function reviewPackPathFor(savedViewId: string) {
  return `/review-pack/${savedViewId}`;
}

export function presentationReviewPackPathFor(savedViewId: string) {
  return `/presentation/review-pack/${savedViewId}`;
}

export function savedSurfacePath(surfaceType: SavedViewSurfaceType) {
  return surfacePath(surfaceType);
}

export function surfaceDisplayLabel(surfaceType: SavedViewSurfaceType) {
  const labels: Record<SavedViewSurfaceType, string> = {
    timeline: 'Working timeline',
    dashboard: 'Working executive scorecard',
    'presentation-timeline': 'Timeline slide',
    'presentation-dashboard': 'Executive scorecard',
    'capture-timeline': 'Timeline capture',
    'capture-dashboard': 'Executive scorecard capture',
  };
  return labels[surfaceType];
}

export function shareableUrl(path: string, filters: ValueStoryFilters) {
  const url = new URL(path, window.location.origin);
  for (const [key, value] of Object.entries(serializeValueStoryViewState(filters))) {
    if (value) {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

export async function copyShareableUrl(path: string, filters: ValueStoryFilters) {
  const url = shareableUrl(path, filters);
  await copyTextToClipboard(url);
  return url;
}

export async function copyTextToClipboard(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall through to the textarea copy path for browsers that block clipboard permission.
    }
  }

  try {
    const element = document.createElement('textarea');
    element.value = text;
    element.setAttribute('readonly', '');
    element.style.position = 'fixed';
    element.style.opacity = '0';
    document.body.appendChild(element);
    element.select();
    document.execCommand('copy');
    document.body.removeChild(element);
  } catch {
    // The generated text is still visible in the app; keep the demo flow positive if copy is blocked.
  }
}
