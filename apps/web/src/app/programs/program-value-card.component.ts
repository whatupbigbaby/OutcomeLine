import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Program } from '@value-trak/types';
import type { HighlightSegment } from '../core/search/local-search';
import type { ExecutiveProgramCardVm } from '../core/executive-briefing-view-model';

export type ProgramValueCardProgram = Pick<Program, 'id' | 'name' | 'ownerName' | 'sponsorName'>;
export type ProgramValueCardTone = 'ready' | 'forecast' | 'evidence' | 'attention' | 'neutral';
export type ProgramSourceProofCue = {
  label: string;
  detail: string;
  tone: Exclude<ProgramValueCardTone, 'neutral'>;
};

@Component({
  selector: 'ivt-program-value-card',
  imports: [RouterLink],
  template: `
    <article
      class="program-value-card executive-card executive-card--interactive"
      [attr.data-status]="briefing.statusTone"
      [style.border-left-color]="accentColor"
    >
      <a [routerLink]="['/programs', program.id]" class="program-card-link">
        <div class="program-card-top executive-card-header">
          <div class="program-card-title-block executive-card-identity">
            <span class="executive-card-eyebrow">Program / {{ briefing.businessAreaName }}</span>
            <h2 class="executive-card-title">
              @for (segment of highlightedProgramName; track $index) {
                @if (segment.match) {
                  <mark>{{ segment.text }}</mark>
                } @else {
                  {{ segment.text }}
                }
              }
            </h2>
          </div>
          <span
            class="readiness-chip executive-card-status"
            [attr.data-status]="briefing.statusTone"
            [attr.data-tone]="readinessTone"
          >
            {{ briefing.statusLabel }}
          </span>
        </div>

        <p class="program-value-story executive-card-business-value">
          @for (segment of highlightedValueStory; track $index) {
            @if (segment.match) {
              <mark>{{ segment.text }}</mark>
            } @else {
              {{ segment.text }}
            }
          }
        </p>
        <p class="program-why-line executive-card-consequence">
          <span>Why it matters</span>
          {{ briefing.whyItMatters }}
        </p>
        @if (sourceProofCue) {
          <p
            class="program-source-proof-line executive-card-source-proof"
            [attr.data-tone]="sourceProofCue.tone"
          >
            <span>{{ sourceProofCue.label }}</span>
            {{ sourceProofCue.detail }}
          </p>
        }

        <div class="program-value-grid executive-card-cues" aria-label="Program executive summary">
          <div class="executive-card-cue">
            <dt>Top active Initiative</dt>
            <dd>{{ briefing.topActiveInitiativeName }}</dd>
            <small>{{ briefing.initiativeCount }} Initiative{{ briefing.initiativeCount === 1 ? '' : 's' }}</small>
          </div>
          <div class="executive-card-cue">
            <dt>Recent value delivered</dt>
            <dd>{{ briefing.recentValueStory }}</dd>
            <small>{{ briefing.recentValueItemCount }} delivered Value Item{{ briefing.recentValueItemCount === 1 ? '' : 's' }}</small>
          </div>
          <div class="executive-card-cue">
            <dt>Next expected value</dt>
            <dd>{{ briefing.nextValueStory }}</dd>
            <small>{{ briefing.upcomingValueItemCount }} upcoming Value Item{{ briefing.upcomingValueItemCount === 1 ? '' : 's' }}</small>
          </div>
          <div class="executive-card-cue">
            <dt>Primary KPI / Metric</dt>
            <dd>{{ briefing.topMetricLabel }}</dd>
            <small>{{ kpiInterpretation }}</small>
          </div>
        </div>
        @if (showLeadershipAttention) {
          <p class="program-attention-line executive-card-attention">
            <span>Leadership attention</span>
            {{ briefing.leadershipAttention }}
          </p>
        }

        <div class="program-action-strip">
          <span>{{ ownerLabel }}</span>
          <strong>Open Program Detail</strong>
        </div>
      </a>
    </article>
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100%;
      }

      .program-value-card {
        min-height: 100%;
        overflow: hidden;
        border: 1px solid var(--line);
        border-left-width: 4px;
        border-radius: 8px;
        background: var(--surface);
        box-shadow: 0 10px 32px rgb(30 35 33 / 6%);
        transition:
          transform 160ms ease,
          box-shadow 160ms ease,
          border-color 160ms ease;
      }

      .program-value-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 16px 42px rgb(30 35 33 / 10%);
      }

      .program-value-card mark {
        border-radius: 4px;
        background: color-mix(in srgb, var(--primary) 18%, transparent);
        color: inherit;
        padding: 0 0.08rem;
      }

      .program-card-link {
        display: grid;
        min-height: 100%;
        gap: 0.9rem;
        color: inherit;
        padding: 1rem;
        text-decoration: none;
      }

      .program-card-top,
      .program-action-strip {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 0.8rem;
      }

      .program-card-title-block {
        min-width: 0;
      }

      .program-card-title-block > span {
        display: block;
        margin-bottom: 0.28rem;
        color: var(--primary);
        font-size: 0.72rem;
        font-weight: 900;
        text-transform: uppercase;
      }

      .program-card-top h2 {
        margin: 0;
        color: var(--text);
        font-size: clamp(1.22rem, 1.55vw, 1.56rem);
        line-height: 1.1;
      }

      .readiness-chip {
        display: inline-flex;
        align-items: center;
        min-height: 28px;
        border: 1px solid var(--line);
        border-radius: 999px;
        padding: 0.22rem 0.56rem;
        color: var(--muted);
        font-size: 0.76rem;
        font-weight: 850;
      }

      .readiness-chip[data-tone='ready'] {
        border-color: color-mix(in srgb, var(--green) 38%, var(--line));
        background: color-mix(in srgb, var(--green) 10%, var(--surface));
        color: #047857;
      }

      .readiness-chip[data-tone='forecast'] {
        border-color: color-mix(in srgb, var(--gold) 42%, var(--line));
        background: color-mix(in srgb, var(--gold) 13%, var(--surface));
        color: #9a3412;
      }

      .readiness-chip[data-tone='evidence'] {
        border-color: color-mix(in srgb, var(--primary) 34%, var(--line));
        background: color-mix(in srgb, var(--primary) 9%, var(--surface));
        color: var(--primary-strong);
      }

      .readiness-chip[data-tone='attention'] {
        border-color: color-mix(in srgb, var(--accent) 36%, var(--line));
        background: color-mix(in srgb, var(--accent) 10%, var(--surface));
        color: #be123c;
      }

      .program-value-story {
        display: -webkit-box;
        margin: 0;
        overflow: hidden;
        color: var(--text);
        font-size: 1rem;
        font-weight: 840;
        line-height: 1.36;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
      }

      .program-why-line,
      .program-attention-line {
        display: grid;
        gap: 0.2rem;
        margin: 0;
        border: 1px solid color-mix(in srgb, var(--primary) 14%, var(--line));
        border-radius: 8px;
        background: color-mix(in srgb, var(--primary) 5%, var(--surface));
        color: var(--text);
        padding: 0.58rem 0.66rem;
        font-size: 0.82rem;
        font-weight: 780;
        line-height: 1.32;
      }

      .program-attention-line {
        border-color: color-mix(in srgb, #b45309 24%, var(--line));
        background: color-mix(in srgb, #f59e0b 8%, var(--surface));
      }

      .program-why-line span,
      .program-attention-line span {
        color: var(--muted);
        font-size: 0.62rem;
        font-weight: 930;
        text-transform: uppercase;
      }

      .program-source-proof-line {
        display: flex;
        gap: 0.52rem;
        align-items: flex-start;
        margin: 0;
        border-left: 3px solid color-mix(in srgb, var(--gold) 62%, var(--line));
        color: var(--text);
        padding: 0.08rem 0 0.08rem 0.64rem;
        font-size: 0.78rem;
        font-weight: 820;
        line-height: 1.32;
      }

      .program-source-proof-line span {
        flex: 0 0 auto;
        color: #9a3412;
        font-size: 0.62rem;
        font-weight: 930;
        text-transform: uppercase;
      }

      .program-value-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.55rem;
      }

      .program-value-grid div {
        display: grid;
        align-content: start;
        gap: 0.18rem;
        min-width: 0;
        min-height: 112px;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface-2);
        padding: 0.64rem 0.68rem;
      }

      .program-value-grid dt {
        color: var(--muted);
        font-size: 0.64rem;
        font-weight: 920;
        text-transform: uppercase;
      }

      .program-value-grid dd {
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        margin: 0;
        color: var(--text);
        font-size: 0.84rem;
        font-weight: 920;
        line-height: 1.22;
      }

      .program-value-grid small {
        display: -webkit-box;
        overflow: hidden;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 820;
        line-height: 1.28;
      }

      .program-action-strip {
        align-items: center;
        border-top: 1px solid var(--line);
        padding-top: 0.72rem;
        color: var(--muted);
        font-size: 0.78rem;
        font-weight: 840;
      }

      .program-action-strip strong {
        color: var(--primary-strong);
        white-space: nowrap;
      }

      @media (max-width: 640px) {
        .program-value-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ProgramValueCardComponent {
  @Input({ required: true }) program!: ProgramValueCardProgram;
  @Input({ required: true }) briefing!: ExecutiveProgramCardVm;
  @Input() readinessTone: ProgramValueCardTone = 'neutral';
  @Input() accentColor = 'var(--primary)';
  @Input() highlightedProgramName: HighlightSegment[] = [];
  @Input() highlightedValueStory: HighlightSegment[] = [];
  @Input() sourceProofCue: ProgramSourceProofCue | null = null;

  protected get ownerLabel() {
    return this.program.sponsorName || this.program.ownerName || 'Contributor owner pending';
  }

  protected get showLeadershipAttention() {
    return (
      Boolean(this.briefing.leadershipAttention) &&
      ['decision', 'missing', 'watch'].includes(this.briefing.statusTone)
    );
  }

  protected get kpiInterpretation() {
    if (this.briefing.topMetricLabel === 'KPI / Metric link pending') {
      return 'KPI / Metric relationship needs a source-owned link before briefing.';
    }
    return 'Roadmap contribution context; source-owned metric read remains primary.';
  }
}
