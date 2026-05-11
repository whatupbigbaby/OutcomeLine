export const NEEDLE_MOVER_MIN = 0;
export const NEEDLE_MOVER_MAX = 10;
export const NEEDLE_MOVER_STEP = 0.1;
export const NEEDLE_MOVER_HIGH_THRESHOLD = 7;
export const NEEDLE_MOVER_PRESENTATION_THRESHOLD = 5;
export const NEEDLE_MOVER_GRADIENT_STOPS = [
  { score: 0, color: '#64748B' },
  { score: 2.5, color: '#3B82F6' },
  { score: 5, color: '#06B6D4' },
  { score: 7.5, color: '#10B981' },
  { score: 10, color: '#F59E0B' },
] as const;

export function clampNeedleMoverScore(value: number | string | null | undefined) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return NEEDLE_MOVER_MIN;
  }
  return Math.min(NEEDLE_MOVER_MAX, Math.max(NEEDLE_MOVER_MIN, parsed));
}

export function roundNeedleMoverScore(value: number | string | null | undefined) {
  return Math.round(clampNeedleMoverScore(value) * 10) / 10;
}

export function formatNeedleMoverScore(value: number | string | null | undefined) {
  return roundNeedleMoverScore(value).toFixed(1);
}

export function needleMoverBandLabel(value: number | string | null | undefined) {
  const score = roundNeedleMoverScore(value);
  if (score >= 9) {
    return 'Needle mover';
  }
  if (score >= 7) {
    return 'High impact';
  }
  if (score >= 5) {
    return 'Solid impact';
  }
  if (score >= 2.5) {
    return 'Emerging impact';
  }
  return 'Low impact';
}

export function needleMoverScoreToAngle(value: number | string | null | undefined) {
  return -180 + (roundNeedleMoverScore(value) / NEEDLE_MOVER_MAX) * 180;
}

export function needleMoverAngleToScore(angle: number) {
  const clampedAngle = Math.min(0, Math.max(-180, angle));
  return roundNeedleMoverScore(((clampedAngle + 180) / 180) * NEEDLE_MOVER_MAX);
}

export function adjustNeedleMoverScoreFromKey(
  value: number | string | null | undefined,
  key: string,
  shiftKey = false,
) {
  const step = shiftKey ? 0.5 : NEEDLE_MOVER_STEP;
  if (key === 'ArrowRight' || key === 'ArrowUp') {
    return roundNeedleMoverScore(clampNeedleMoverScore(value) + step);
  }
  if (key === 'ArrowLeft' || key === 'ArrowDown') {
    return roundNeedleMoverScore(clampNeedleMoverScore(value) - step);
  }
  if (key === 'Home') {
    return NEEDLE_MOVER_MIN;
  }
  if (key === 'End') {
    return NEEDLE_MOVER_MAX;
  }
  return roundNeedleMoverScore(value);
}

export function interpolateNeedleMoverColor(value: number | string | null | undefined) {
  const score = roundNeedleMoverScore(value);
  const stops = NEEDLE_MOVER_GRADIENT_STOPS;
  const upperIndex = stops.findIndex((stop) => score <= stop.score);
  if (upperIndex <= 0) {
    return stops[0].color;
  }
  const upper = stops[upperIndex];
  const lower = stops[upperIndex - 1];
  const progress = (score - lower.score) / (upper.score - lower.score);
  return interpolateHexColor(lower.color, upper.color, progress);
}

export function legacyImpactToNeedleMoverScore(value: number | string | null | undefined) {
  const score = Number(value);
  if (!Number.isFinite(score)) {
    return 5;
  }
  if (score <= 1) {
    return 2;
  }
  if (score === 2) {
    return 4;
  }
  if (score === 3) {
    return 6;
  }
  if (score === 4) {
    return 8;
  }
  if (score === 5) {
    return 9.5;
  }
  return roundNeedleMoverScore(score);
}

function interpolateHexColor(from: string, to: string, progress: number) {
  const start = hexToRgb(from);
  const end = hexToRgb(to);
  const channel = (fromValue: number, toValue: number) =>
    Math.round(fromValue + (toValue - fromValue) * progress)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(start.r, end.r)}${channel(start.g, end.g)}${channel(start.b, end.b)}`.toUpperCase();
}

function hexToRgb(color: string) {
  const normalized = color.replace('#', '');
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}
