import { InjectionToken } from '@angular/core';
import { environment } from '../../environments/environment';

export const DEFAULT_API_BASE_URL = 'http://localhost:3000/api/v1';

export interface ValueTrakRuntimeConfig {
  apiBaseUrl?: string | null;
}

declare global {
  interface Window {
    __VALUE_TRAK_CONFIG__?: ValueTrakRuntimeConfig;
  }
}

export function normalizeApiBaseUrl(apiBaseUrl: string): string {
  const normalized = apiBaseUrl.trim().replace(/\/+$/, '');
  return normalized || DEFAULT_API_BASE_URL;
}

export function resolveApiBaseUrl(config: {
  runtimeApiBaseUrl?: string | null;
  environmentApiBaseUrl?: string | null;
} = {}): string {
  const configuredUrl = [
    config.runtimeApiBaseUrl,
    config.environmentApiBaseUrl ?? environment.apiBaseUrl,
    DEFAULT_API_BASE_URL,
  ].find((candidate): candidate is string => Boolean(candidate?.trim()));

  return normalizeApiBaseUrl(configuredUrl ?? DEFAULT_API_BASE_URL);
}

function runtimeApiBaseUrl(): string | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }

  return window.__VALUE_TRAK_CONFIG__?.apiBaseUrl ?? undefined;
}

export const VALUE_TRAK_API_BASE_URL = new InjectionToken<string>('OutcomeLine API base URL', {
  providedIn: 'root',
  factory: () =>
    resolveApiBaseUrl({
      runtimeApiBaseUrl: runtimeApiBaseUrl(),
    }),
});
