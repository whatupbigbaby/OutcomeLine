import type { ApiEnvelope } from '@value-trak/types';
import { needleMoverBandLabel } from './needle-mover-score';

export function ok<T>(data: T, meta: Record<string, unknown> = {}): ApiEnvelope<T> {
  return {
    data,
    meta,
    errors: [],
  };
}

export function impactLabel(score: number) {
  return needleMoverBandLabel(score);
}
