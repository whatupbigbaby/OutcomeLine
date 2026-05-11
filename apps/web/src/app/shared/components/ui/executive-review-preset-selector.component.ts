import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  executiveReviewPresetFor,
  executiveReviewPresetsFor,
  executiveReviewSurfaceForUrl,
  targetPathForExecutiveReviewSurface,
  type ExecutiveReviewSurface,
} from '../../../core/executive-review-presets';

@Component({
  selector: 'ivt-executive-review-preset-selector',
  template: `
    @if (surface(); as activeSurface) {
      <div class="executive-review-preset-selector">
        <label>
          <span>Review view</span>
          <select
            [value]="selectedPresetId()"
            (change)="applyPreset(activeSurface, $any($event.target).value)"
            aria-label="Executive review view"
          >
            <option value="">Default route view</option>
            @for (preset of presets(); track preset.id) {
              <option [value]="preset.id">{{ preset.label }}</option>
            }
          </select>
        </label>
        @if (selectedPreset(); as preset) {
          <p>{{ preset.description }}</p>
        }
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      .executive-review-preset-selector {
        display: grid;
        gap: 0.15rem;
        min-width: min(18rem, 28vw);
        max-width: 20rem;
      }

      label {
        display: grid;
        gap: 0.2rem;
        color: #64748b;
        font-size: 0.68rem;
        font-weight: 800;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }

      select {
        min-height: 2.35rem;
        border: 1px solid rgba(148, 163, 184, 0.45);
        border-radius: 0.7rem;
        background: rgba(255, 255, 255, 0.94);
        color: #0f172a;
        font: inherit;
        font-size: 0.78rem;
        font-weight: 800;
        letter-spacing: 0;
        padding: 0.45rem 2rem 0.45rem 0.7rem;
      }

      p {
        margin: 0;
        color: #64748b;
        font-size: 0.72rem;
        line-height: 1.25;
      }

      :host-context(body.dark-mode) select {
        border-color: rgba(148, 163, 184, 0.38);
        background: rgba(15, 23, 42, 0.92);
        color: #e5e7eb;
      }

      :host-context(body.dark-mode) label,
      :host-context(body.dark-mode) p {
        color: #94a3b8;
      }

      @media (max-width: 1120px) {
        .executive-review-preset-selector {
          min-width: 13.5rem;
        }

        p {
          display: none;
        }
      }

      @media (max-width: 860px) {
        .executive-review-preset-selector {
          display: none;
        }
      }
    `,
  ],
})
export class ExecutiveReviewPresetSelectorComponent {
  private readonly router = inject(Router);
  private readonly currentUrl = signal(this.router.url);

  protected readonly surface = computed(() => executiveReviewSurfaceForUrl(this.currentUrl()));
  protected readonly presets = computed(() => {
    const surface = this.surface();
    return surface ? executiveReviewPresetsFor(surface) : [];
  });
  protected readonly selectedPresetId = computed(() => {
    const surface = this.surface();
    const id = queryParamFromUrl(this.currentUrl(), 'executiveReview');
    return surface && executiveReviewPresetFor(surface, id) ? id ?? '' : '';
  });
  protected readonly selectedPreset = computed(() => {
    const surface = this.surface();
    return surface ? executiveReviewPresetFor(surface, this.selectedPresetId()) : undefined;
  });

  protected applyPreset(surface: ExecutiveReviewSurface, id: string) {
    const path = targetPathForExecutiveReviewSurface(surface);
    const preset = executiveReviewPresetFor(surface, id);
    const params = preset?.queryParams ?? {};
    this.currentUrl.set(`${path}${queryStringFor(params)}`);
    void this.router.navigate([path], {
      queryParams: params,
    });
  }
}

function queryParamFromUrl(url: string, name: string) {
  const query = url.split('?')[1]?.split('#')[0] ?? '';
  return new URLSearchParams(query).get(name);
}

function queryStringFor(params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  return query ? `?${query}` : '';
}
