import { toPng } from 'html-to-image';
import type { PresentationTimelineMode } from '../core/value-story-view-state';
import type { ExecutiveTimelineBriefingViewModel } from './executive-timeline-briefing-view-model';

export const PRESENTATION_TIMELINE_EXPORT_WIDTH = 1920;
export const PRESENTATION_TIMELINE_EXPORT_HEIGHT = 1080;

type PresentationTimelineImageExportModel = {
  selectedDateHorizon: PresentationTimelineMode;
  filterState: Pick<
    ExecutiveTimelineBriefingViewModel['filterState'],
    'selectedPortfolioPresetLabel'
  >;
  exportMetadata: Pick<
    ExecutiveTimelineBriefingViewModel['exportMetadata'],
    'generatedAt' | 'timeWindow'
  >;
};

export type PresentationTimelineImageExportResult = {
  fileName: string;
  dataUrl: string;
  width: number;
  height: number;
};

export async function exportPresentationTimelineImage(
  slideElement: HTMLElement,
  viewModel: PresentationTimelineImageExportModel,
): Promise<PresentationTimelineImageExportResult> {
  await waitForExportFrame(slideElement);

  const sourceSize = slideSourceSize(slideElement);
  const dataUrl = await toPng(slideElement, {
    width: sourceSize.width,
    height: sourceSize.height,
    canvasWidth: PRESENTATION_TIMELINE_EXPORT_WIDTH,
    canvasHeight: PRESENTATION_TIMELINE_EXPORT_HEIGHT,
    pixelRatio: 1,
    backgroundColor: '#ffffff',
    cacheBust: true,
    includeQueryParams: true,
    skipAutoScale: true,
    style: {
      backgroundColor: '#ffffff',
      border: '0',
      borderRadius: '0',
      boxShadow: 'none',
      color: '#17211e',
      margin: '0',
      maxHeight: 'none',
      maxWidth: 'none',
      transform: 'none',
    },
  });
  const fileName = createPresentationTimelineImageFilename(viewModel);
  downloadDataUrl(dataUrl, fileName, slideElement.ownerDocument);

  return {
    fileName,
    dataUrl,
    width: PRESENTATION_TIMELINE_EXPORT_WIDTH,
    height: PRESENTATION_TIMELINE_EXPORT_HEIGHT,
  };
}

export function createPresentationTimelineImageFilename(
  viewModel: PresentationTimelineImageExportModel,
) {
  const preset = safeFilePart(viewModel.filterState.selectedPortfolioPresetLabel);
  const horizon = safeFilePart(
    `${viewModel.selectedDateHorizon}-${yearRangeLabel(viewModel.exportMetadata.timeWindow)}`,
  );
  const generated = generatedDatePart(viewModel.exportMetadata.generatedAt);
  return `OutcomeLine-${preset}-${horizon}-generated-${generated}.png`;
}

function slideSourceSize(slideElement: HTMLElement) {
  const rect = slideElement.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width || slideElement.offsetWidth));
  const height = Math.max(1, Math.round(rect.height || slideElement.offsetHeight));
  return { width, height };
}

async function waitForExportFrame(slideElement: HTMLElement) {
  const ownerDocument = slideElement.ownerDocument;
  const activeElement = ownerDocument.activeElement as HTMLElement | null;
  activeElement?.blur?.();

  const fonts = ownerDocument.fonts as FontFaceSet | undefined;
  await fonts?.ready?.catch(() => undefined);

  const view = ownerDocument.defaultView;
  await nextAnimationFrame(view);
  await nextAnimationFrame(view);
}

function nextAnimationFrame(view: Window | null) {
  return new Promise<void>((resolve) => {
    if (view?.requestAnimationFrame) {
      view.requestAnimationFrame(() => resolve());
      return;
    }
    setTimeout(resolve, 0);
  });
}

function downloadDataUrl(dataUrl: string, fileName: string, ownerDocument: Document) {
  const link = ownerDocument.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  link.rel = 'noopener';
  link.style.display = 'none';
  ownerDocument.body.appendChild(link);
  link.click();
  link.remove();
}

function yearRangeLabel(timeWindow: { startDate: string; endDate: string }) {
  const startYear = timeWindow.startDate.slice(0, 4);
  const endYear = timeWindow.endDate.slice(0, 4);
  return startYear === endYear ? startYear : `${startYear}-${endYear}`;
}

function generatedDatePart(value: string) {
  const isoDate = /^\d{4}-\d{2}-\d{2}/.exec(value)?.[0];
  if (isoDate) {
    return isoDate;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 10);
  }
  return date.toISOString().slice(0, 10);
}

function safeFilePart(value: string | PresentationTimelineMode) {
  const safe = String(value)
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return safe || 'Portfolio';
}
