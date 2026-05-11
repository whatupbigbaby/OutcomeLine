import { Component, computed, inject, signal } from '@angular/core';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ValueTrakApi } from '../core/api.service';
import { copyTextToClipboard } from '../core/meeting-actions';
import { buildRoadmapNarrativeBrief } from '../core/roadmap-narrative-brief';
import { ExecutiveBriefComponent } from '../shared/components/ui/executive-brief.component';
import { ExecutiveReviewPresetSelectorComponent } from '../shared/components/ui/executive-review-preset-selector.component';
import { ManufacturingValueChainSummaryComponent } from '../shared/components/ui/manufacturing-value-chain-summary.component';
import { ReadinessExplanationComponent } from '../shared/components/ui/readiness-explanation.component';
import { ValueTimingStoryComponent } from '../shared/components/ui/value-timing-story.component';
import { buildValueTimingStory } from '../core/value-timing-story';
import { explainReadiness } from '../core/readiness-explanation';
import {
  highlightSearchSegments,
  rankSearchDocuments,
  scoreSearchDocument,
  type HighlightSegment,
  type LocalSearchDocument,
} from '../core/search/local-search';
import type {
  BenefitAssurance,
  BenefitHeadlineImpact,
  BenefitStory,
  BenefitSummary,
  BenefitTrendSeries,
  BenefitTrendSummary,
  LeadershipDecisionRecommendation,
  IncrementalValueItem,
} from '@value-trak/types';

type BenefitTrendFilterLink = 'ready_to_brief' | 'behind_forecast' | 'evidence_needed';

type BenefitTrendSmallMultipleCard = {
  id: string;
  benefitName: string;
  readinessMix: string;
  linkedValueItemCount: number;
  directionalStory: string;
  trustLabel: string;
  tone: 'ready' | 'watch' | 'evidence' | 'neutral';
  forecastPath: string;
  actualPath: string;
};

const PRESENTATION_IMPACT_LIMIT = 4;
const PRESENTATION_STORY_LIMIT = 3;
const PRESENTATION_AREA_LIMIT = 4;
const PRESENTATION_ATTENTION_LIMIT = 3;
const PRESENTATION_EVIDENCE_LIMIT = 1;

@Component({
  selector: 'ivt-benefits',
  imports: [
    NgClass,
    NgTemplateOutlet,
    RouterLink,
    ExecutiveBriefComponent,
    ExecutiveReviewPresetSelectorComponent,
    ManufacturingValueChainSummaryComponent,
    ReadinessExplanationComponent,
    ValueTimingStoryComponent,
  ],
  template: `
    <main
      class="benefits-page"
      [class.presentation-benefits]="presentationMode()"
      [class.capture-benefits]="captureMode()"
    >
      @if (!presentationMode()) {
        <section class="benefits-header">
          <div>
            <p class="eyebrow">
              {{ cleanMode() ? 'Outcome movement brief' : 'Outcome movement' }}
            </p>
            <h1>Outcome movement tied to roadmap value</h1>
            <p class="subtitle">
              Operational benefit stories for aerospace manufacturing and service leaders,
              connecting Programs, Initiatives, and Value Items to source-owned KPI / Metric cues
              without treating forecast value as realized performance.
            </p>
            <div class="scope-context briefing-cues" aria-label="Benefit summary scope and date">
              <span>Generated {{ generatedAtLabel }}</span>
              <span>Portfolio scope: active operational outcome stories</span>
              <span>KPI / Metric labels remain source-owned</span>
            </div>
            @if (cleanMode()) {
              <div class="artifact-readiness-legend" aria-label="Benefit readiness legend">
                <span data-tone="ready">Delivered</span>
                <span data-tone="forecast">Upcoming</span>
                <span data-tone="validation">Watch</span>
                <span data-tone="evidence">Missing value link</span>
                <span data-tone="risk">Needs decision</span>
              </div>
            }
          </div>
          @if (!cleanMode()) {
            <div class="header-actions">
              <ivt-executive-review-preset-selector />
              <button type="button" routerLink="/presentation/benefits">Present</button>
              <button type="button" routerLink="/capture/benefits">Clean Capture</button>
              <button type="button" class="primary" (click)="openAttention()">
                Review Attention Items
              </button>
            </div>
          }
        </section>

        @if (!cleanMode()) {
          <nav class="benefit-story-nav" aria-label="Executive benefit story navigation">
            <a routerLink="/benefits" class="active" aria-current="page">Metrics Summary</a>
            <a routerLink="/benefits/trends">Metric Trends</a>
            <a routerLink="/outcome-mapping">Briefing Readiness</a>
          </nav>
        }
      }

      @if (loading()) {
        <section class="benefits-loading" aria-label="Loading Executive Benefit Summary">
          <div></div>
          <div></div>
          <div></div>
        </section>
      } @else if (error()) {
        <section class="benefits-empty">
          <h2>Benefit value stories are unavailable</h2>
          <p>{{ error() }}</p>
          @if (!cleanMode()) {
            <button type="button" (click)="load()">Refresh benefit summary</button>
          }
        </section>
      } @else if (summary(); as model) {
        @if (presentationMode()) {
          <section class="benefit-board-slide" aria-label="Executive benefits board">
            <header class="board-header">
              <div class="board-title-copy">
                <p class="eyebrow">Executive benefit board</p>
                <h1>Executive Benefit Summary</h1>
                <h2>{{ presentationBoardHeadline(model) }}</h2>
                <p class="board-subtitle">
                  Benefit realization and readiness across active roadmap value stories.
                </p>
                <p>{{ presentationBoardBrief(model) }}</p>
                <div class="board-artifact-meta" aria-label="Benefit artifact context">
                  <span>Generated {{ generatedAtLabel }}</span>
                  <span>Portfolio scope: active benefit stories</span>
                  <span>Source proof posture, not owned enterprise performance</span>
                </div>
                <div class="artifact-readiness-legend" aria-label="Benefit readiness legend">
                  <span data-tone="ready">Delivered</span>
                  <span data-tone="forecast">Upcoming</span>
                  <span data-tone="validation">Watch</span>
                  <span data-tone="evidence">Missing value link</span>
                  <span data-tone="risk">Needs decision</span>
                </div>
              </div>

              <div class="board-decision-grid" aria-label="Leadership decision snapshot">
                @for (item of decisionSnapshot(model); track item.label) {
                  <article>
                    <span>{{ item.label }}</span>
                    <strong>{{ item.value }}</strong>
                    <p>{{ item.caption }}</p>
                  </article>
                }
              </div>
            </header>

            <section class="board-impact-row" aria-label="Executive impact strip">
              @for (impact of presentationHeadlineImpacts(model); track impact.id) {
                <article class="board-impact-card">
                  <span>{{ impact.label }}</span>
                  <strong>{{ impact.displayValue }}</strong>
                  <p>{{ presentationImpactStoryTitle(impact) }}</p>
                  <small>
                    {{ impact.businessArea }}
                    @if (impact.sourceSystem) {
                      / {{ impact.sourceSystem }}
                    }
                    @if (impact.isForecast) {
                      <b>Forecast</b>
                    }
                    @if (impact.benefitAssurance === 'Stale / Needs Review') {
                      <b>Needs Review</b>
                    }
                    @if (!impact.isForecast && impact.benefitAssurance !== 'Stale / Needs Review') {
                      <b>{{ headlineImpactPosture(impact) }}</b>
                    }
                  </small>
                </article>
              }
            </section>

            <section class="board-body">
              <div class="board-story-panel" aria-label="Presentation benefit stories">
                <div class="board-section-title">
                  <p class="eyebrow">Benefit stories</p>
                  <h2>Benefit stories by readiness posture</h2>
                </div>
                @for (story of presentationStories(model); track story.id) {
                  <article class="board-story-card">
                    <header>
                      <div>
                        <p class="story-kicker">{{ story.investmentAreaName }}</p>
                        <h3>{{ presentationStoryTitle(story) }}</h3>
                        <span>{{ story.businessArea }}</span>
                      </div>
                      <div class="story-status-stack">
                        <span
                          class="decision-chip"
                          [ngClass]="decisionClass(story.decisionRecommendation)"
                        >
                          {{ story.decisionPosture || story.decisionRecommendation }}
                        </span>
                        <span
                          class="assurance-chip"
                          [ngClass]="assuranceClass(story.benefitAssurance)"
                        >
                          {{ story.benefitAssurance }}
                        </span>
                      </div>
                    </header>

                    <p class="benefit-statement">{{ presentationBenefitStatement(story) }}</p>
                    <p class="board-operating-change">{{ presentationOperatingChange(story) }}</p>

                    <div class="board-proof-grid">
                      <div>
                        <span>Operational benefit</span>
                        <strong>{{ primaryOperationalImpact(story) }}</strong>
                        <small>{{ primaryOperationalImpactLabel(story) }}</small>
                      </div>
                      @if (story.financialImpact) {
                        <div class="financial-proof">
                          <span>Financial benefit</span>
                          <strong>{{ story.financialImpact.displayValue }}</strong>
                          <small>{{ financeValidationLabel(story) }}</small>
                        </div>
                      }
                    </div>

                    <div class="board-evidence-list">
                      @for (evidence of presentationEvidenceHighlights(story); track evidence.id) {
                        <span>
                          <strong>{{ evidence.displayValue }}</strong>
                          {{ evidence.label }} / {{ evidence.sourceSystem }}
                          @if (evidence.isStale) {
                            / refresh needed
                          }
                        </span>
                      }
                      @if (presentationEvidenceOverflow(story); as evidenceOverflow) {
                        <span class="board-overflow-pill">{{ evidenceOverflow }}</span>
                      }
                    </div>

                    <footer>
                      <span
                        >Stage <strong>{{ story.realizationStage }}</strong></span
                      >
                      <span
                        >Finance
                        <strong>{{
                          story.financeValidationStatus || 'Not Financial'
                        }}</strong></span
                      >
                      <p>{{ presentationDecisionRationale(story) }}</p>
                    </footer>
                  </article>
                }
                @if (presentationStoryOverflowNote(model); as storyOverflowNote) {
                  <p class="board-overflow-note">{{ storyOverflowNote }}</p>
                }
              </div>

              <aside class="board-side-panel">
                <section aria-label="Presentation benefit areas">
                  <div class="board-section-title">
                    <p class="eyebrow">Benefit areas</p>
                    <h2>Portfolio coverage</h2>
                  </div>
                  <div class="board-area-list">
                    @for (
                      area of presentationAreas(model);
                      track area.businessArea || area.areaName
                    ) {
                      <article>
                        <span>{{ area.businessArea || area.areaName }}</span>
                        <strong>{{ area.strongestEvidenceValue || 'Missing value link' }}</strong>
                        <small>{{ area.assuranceSummary }} / {{ area.decisionSummary }}</small>
                      </article>
                    }
                  </div>
                  @if (presentationAreaOverflowNote(model); as areaOverflowNote) {
                    <p class="board-overflow-note">{{ areaOverflowNote }}</p>
                  }
                </section>

                <section aria-label="Presentation leadership attention">
                  <div class="board-section-title">
                    <p class="eyebrow">Needs decision</p>
                    <h2>Validate before briefing</h2>
                  </div>
                  <div class="board-attention-list">
                    @for (story of presentationAttentionItems(model); track story.id) {
                      <article>
                        <span
                          class="assurance-chip"
                          [ngClass]="assuranceClass(story.benefitAssurance)"
                        >
                          {{ story.benefitAssurance }}
                        </span>
                        <h3>{{ presentationStoryTitle(story) }}</h3>
                        <p>{{ presentationAttentionIssue(story) }}</p>
                        <strong>{{ story.decisionRecommendation }}</strong>
                        <small>{{ presentationAttentionAction(story) }}</small>
                      </article>
                    } @empty {
                      <article class="quiet-attention">
                        <h3>No benefit story needs sponsor attention right now</h3>
                        <p>
                          Current benefit stories have enough evidence for their stated assurance
                          level.
                        </p>
                      </article>
                    }
                  </div>
                  @if (presentationAttentionOverflowNote(model); as attentionOverflowNote) {
                    <p class="board-overflow-note">{{ attentionOverflowNote }}</p>
                  }
                </section>
              </aside>
            </section>
            @if (presentationOverflowNotes(model).length) {
              <section class="board-density-notes" aria-label="Presentation density summary">
                @for (note of presentationOverflowNotes(model); track note) {
                  <span>{{ note }}</span>
                }
              </section>
            }
          </section>
        } @else {
          <section
            class="benefit-movement-workbench"
            aria-label="Executive benefit movement summary"
          >
            <div class="movement-brief">
              <p class="eyebrow">Outcome movement</p>
              <h2>{{ executiveBriefingHeadline(model) }}</h2>
              <p>{{ benefitMovementSummary(model) }}</p>
              <div class="briefing-cues" aria-label="Briefing cues">
                @for (cue of executiveReadoutCues(model); track cue.label) {
                  <span>
                    <strong>{{ cue.value }}</strong>
                    {{ cue.label }}
                  </span>
                }
              </div>
            </div>

            <ivt-executive-brief
              class="benefit-so-what"
              [brief]="benefitsSoWhatBrief(model)"
            ></ivt-executive-brief>
            @if (!cleanMode()) {
              <div class="copy-brief-row">
                <button type="button" class="secondary-action" (click)="copyBenefitBrief(model)">
                  Copy brief
                </button>
                @if (copyNotice()) {
                  <span>{{ copyNotice() }}</span>
                }
              </div>
            }
            <ivt-value-timing-story
              [story]="valueTimingStory()"
              title="Recent value delivered vs coming next"
              eyebrow="Benefit value path"
            ></ivt-value-timing-story>
            <ivt-manufacturing-value-chain-summary
              [valueItems]="benefitValueChainItems(model)"
              summary="Groups the Value Items supporting these outcomes by manufacturing operating area while keeping recent and upcoming value distinct."
            ></ivt-manufacturing-value-chain-summary>

            <div class="benefit-primary-metrics" aria-label="Executive benefit primary metrics">
              @for (metric of primaryBenefitMetrics(model); track metric.label) {
                <article [ngClass]="metric.tone">
                  <span>{{ metric.label }}</span>
                  <strong>{{ metric.value }}</strong>
                  <p>{{ metric.caption }}</p>
                </article>
              }
            </div>

            <section class="outcome-story-section" aria-label="Outcome movement stories">
              <header>
                <div>
                  <p class="eyebrow">Operational benefit stories</p>
                  <h3>Outcome movement connected to roadmap value</h3>
                </div>
                <span>Portfolio > Program > Initiative > Value Item > KPI / Metric</span>
              </header>
              <div class="outcome-story-grid">
                @for (story of outcomeMovementStories(model); track story.id) {
                  <article class="outcome-story-card">
                    <header>
                      <div>
                        <p class="story-kicker">{{ story.businessArea }}</p>
                        <h4>{{ story.title }}</h4>
                      </div>
                      <span
                        class="assurance-chip"
                        [ngClass]="outcomeStoryStatusClass(story)"
                      >
                        {{ outcomeStoryStatusLabel(story) }}
                      </span>
                    </header>

                    <p class="benefit-statement">{{ story.benefitStatement }}</p>

                    <div class="outcome-story-context">
                      <div>
                        <span>Strongest Program driver</span>
                        <strong>{{ outcomeStoryProgramDriver(story) }}</strong>
                        <small>{{ outcomeStoryInitiativeCue(story) }}</small>
                      </div>
                      <div>
                        <span>KPI / Metric cue</span>
                        <strong>{{ outcomeStoryMetricCue(story) }}</strong>
                        <small>{{ outcomeStoryMetricSource(story) }}</small>
                      </div>
                    </div>

                    <div class="outcome-value-lanes">
                      <div>
                        <span>Value supporting this outcome</span>
                        <strong>{{ outcomeStoryRecentValue(story) }}</strong>
                      </div>
                      <div>
                        <span>Upcoming value expected to influence this outcome</span>
                        <strong>{{ outcomeStoryUpcomingValue(story) }}</strong>
                      </div>
                    </div>

                    @if (outcomeStoryAttention(story); as attention) {
                      <p class="outcome-attention">{{ attention }}</p>
                    }
                  </article>
                }
              </div>
            </section>

            <div class="movement-support-row">
              <article class="program-driver-card" aria-label="Program driving benefit movement">
                <p class="eyebrow">Program driving movement</p>
                <h3>{{ strongestImprovingProgramLabel() }}</h3>
                <p>{{ strongestImprovingProgramContext() }}</p>
                @if (!cleanMode() && strongestImprovingProgramId()) {
                  <a [routerLink]="['/programs', strongestImprovingProgramId()]"
                    >Open program workbench</a
                  >
                }
              </article>

              <article class="top-attention-card" aria-label="Top benefit attention item">
                <p class="eyebrow">Top attention item</p>
                <h3>{{ topAttentionTitle(model) }}</h3>
                <p>{{ topAttentionContext(model) }}</p>
                @if (!cleanMode() && model.attentionItems.length) {
                  <button type="button" (click)="openAttention()">Open attention detail</button>
                }
              </article>
            </div>
          </section>

          @if (!cleanMode()) {
            <section class="benefit-search-panel" aria-label="Search benefit stories">
              <label>
                <span>Search benefit stories</span>
                <input
                  type="search"
                  [value]="benefitSearch()"
                  (input)="setBenefitSearch($event)"
                  placeholder="Search KPI / Metric, Program, Initiative, or Value Item"
                />
              </label>
              <div class="benefit-search-summary" aria-live="polite">
                <strong>{{ benefitSearchResultCount(model) }}</strong>
                <span>
                  of {{ model.topBenefitStories.length }} benefit stories
                  @if (benefitSearch().trim()) {
                    matching "{{ benefitSearch().trim() }}"
                  } @else {
                    in the current summary
                  }
                </span>
                @if (benefitSearch().trim()) {
                  <button type="button" (click)="clearBenefitSearch()">Clear search</button>
                }
              </div>
            </section>

            @if (benefitSearch().trim() && benefitSearchResultCount(model) === 0) {
              <section class="benefit-search-empty">
                <h2>No benefit value stories match this search</h2>
                <p>
                  Search checks KPI / Metric names, Program and Initiative context, Value Item
                  titles, business value, and operating outcome language.
                </p>
                <button type="button" (click)="clearBenefitSearch()">Clear search</button>
              </section>
            }
          }

          @if (!cleanMode()) {
            <details class="benefit-support-disclosure" aria-label="Metric movement trend detail">
              <summary>Movement detail: forecast vs actual / observed</summary>
              <section class="benefit-trends-entry" aria-label="Metric Trends entry point">
                <div class="trend-entry-copy">
                  <p class="eyebrow">Metric movement detail</p>
                  <h2>Metric Trends</h2>
                  <p>
                    Compare forecast KPI / Metric movement against actual / observed value
                    delivered from achieved roadmap increments.
                  </p>
                  <small>{{ trendPreviewStatus() }}</small>
                  <div class="trend-entry-actions">
                    <a class="primary-link" routerLink="/benefits/trends">Open Metric Trends</a>
                    <a
                      routerLink="/benefits/trends"
                      [queryParams]="benefitTrendQuery('ready_to_brief')"
                    >
                      Delivered movement
                    </a>
                    <a
                      routerLink="/benefits/trends"
                      [queryParams]="benefitTrendQuery('behind_forecast')"
                    >
                      Watch review
                    </a>
                    <a
                      routerLink="/benefits/trends"
                      [queryParams]="benefitTrendQuery('evidence_needed')"
                    >
                      Missing value link
                    </a>
                  </div>
                </div>

                <div class="trend-entry-rollup" aria-label="Metric trend rollup">
                  @for (card of trendRollupCards(); track card.label) {
                    <article [ngClass]="card.tone">
                      <span>{{ card.label }}</span>
                      <strong>{{ card.value }}</strong>
                      <p>{{ card.caption }}</p>
                    </article>
                  }
                </div>

                <section
                  class="benefit-trend-small-multiples"
                  aria-label="Metric forecast and validated trend cards"
                >
                  <header>
                    <div>
                      <p class="eyebrow">Category trends</p>
                      <h3>Forecast vs validated movement by benefit area</h3>
                    </div>
                    <span>Directional readout only; source systems own official KPI actuals.</span>
                  </header>
                  <div class="benefit-trend-card-grid">
                    @for (card of benefitTrendSmallMultiples(); track card.id) {
                      <article class="benefit-trend-mini-card" [ngClass]="card.tone">
                        <div class="mini-card-title">
                          <span>{{ card.benefitName }}</span>
                          <strong>{{ card.readinessMix }}</strong>
                        </div>
                        <div
                          class="mini-trend-chart"
                          aria-label="{{ card.benefitName }} forecast versus validated movement"
                        >
                          <svg viewBox="0 0 220 82" preserveAspectRatio="none" role="img">
                            <path class="mini-grid-line" d="M 8 18 L 212 18"></path>
                            <path class="mini-grid-line" d="M 8 42 L 212 42"></path>
                            <path class="mini-grid-line" d="M 8 66 L 212 66"></path>
                            <path class="mini-forecast-line" [attr.d]="card.forecastPath"></path>
                            @if (card.actualPath) {
                              <path class="mini-actual-line" [attr.d]="card.actualPath"></path>
                            }
                          </svg>
                          @if (!card.actualPath) {
                            <span class="mini-actual-pending">Validated proof pending</span>
                          }
                        </div>
                        <div class="mini-trend-meta">
                          <span><i class="forecast-key"></i> Forecast</span>
                          <span><i class="actual-key"></i> Validated / observed</span>
                        </div>
                        <p>{{ card.directionalStory }}</p>
                        <footer>
                          <span>{{ card.linkedValueItemCount }} linked value items</span>
                          <span>{{ card.trustLabel }}</span>
                        </footer>
                      </article>
                    } @empty {
                      <article class="benefit-trend-empty">
                        <strong>Trend cards need more source-backed movement.</strong>
                        <p>
                          Add value items with forecast and validated evidence to show category
                          movement without overstating what OutcomeLine controls.
                        </p>
                      </article>
                    }
                  </div>
                </section>
              </section>
            </details>

            <details class="benefit-support-disclosure" aria-label="Benefit review detail">
              <summary>Review detail: takeaways, decision posture, and supporting metrics</summary>
              <section class="executive-takeaways" aria-label="Top executive benefit takeaways">
                @for (takeaway of executiveTakeaways(model); track takeaway.label) {
                  <article [class.attention-takeaway]="takeaway.kind === 'attention'">
                    <span>{{ takeaway.label }}</span>
                    <strong>{{ takeaway.sentence }}</strong>
                    <p>{{ takeaway.context }}</p>
                  </article>
                }
              </section>

              <section
                class="readiness-decision-snapshot"
                aria-label="Readiness and decision snapshot"
              >
                <div class="decision-snapshot" aria-label="Leadership decision snapshot">
                  <p class="eyebrow">Decision posture</p>
                  @for (item of decisionSnapshot(model); track item.label) {
                    <article>
                      <span>{{ item.label }}</span>
                      <strong>{{ item.value }}</strong>
                      <p>{{ item.caption }}</p>
                    </article>
                  }
                </div>
                <div class="portfolio-summary" aria-label="Benefit portfolio summary">
                  @for (card of portfolioCards(model); track $index) {
                    <article>
                      <span>{{ card.label }}</span>
                      <strong>{{ card.value }}</strong>
                      <p>{{ card.caption }}</p>
                    </article>
                  }
                </div>
              </section>
            </details>
          } @else {
            <section class="executive-takeaways" aria-label="Top executive benefit takeaways">
              @for (takeaway of executiveTakeaways(model); track takeaway.label) {
                <article [class.attention-takeaway]="takeaway.kind === 'attention'">
                  <span>{{ takeaway.label }}</span>
                  <strong>{{ takeaway.sentence }}</strong>
                  <p>{{ takeaway.context }}</p>
                </article>
              }
            </section>

            <section
              class="readiness-decision-snapshot"
              aria-label="Readiness and decision snapshot"
            >
              <div class="decision-snapshot" aria-label="Leadership decision snapshot">
                <p class="eyebrow">Decision posture</p>
                @for (item of decisionSnapshot(model); track item.label) {
                  <article>
                    <span>{{ item.label }}</span>
                    <strong>{{ item.value }}</strong>
                    <p>{{ item.caption }}</p>
                  </article>
                }
              </div>
              <div class="portfolio-summary" aria-label="Benefit portfolio summary">
                @for (card of portfolioCards(model); track $index) {
                  <article>
                    <span>{{ card.label }}</span>
                    <strong>{{ card.value }}</strong>
                    <p>{{ card.caption }}</p>
                  </article>
                }
              </div>
            </section>
          }

          <details
            class="benefit-support-disclosure benefit-detail-rollup"
            [open]="cleanMode()"
            aria-label="Supporting benefit detail"
          >
            <summary>
              Supporting benefit detail: impact groups, portfolio shape, readiness lanes, and
              decisions needed
            </summary>

            <section class="headline-impact-groups" aria-label="Executive impact strip">
              @for (group of headlineImpactGroups(model); track group.label) {
                <article
                  class="impact-group"
                  [class.validation-needed]="group.kind === 'validation'"
                >
                  <header>
                    <div>
                      <p class="eyebrow">{{ group.label }}</p>
                      <h2>{{ group.title }}</h2>
                    </div>
                    <span
                      >{{ group.impacts.length }}
                      {{ group.impacts.length === 1 ? 'impact' : 'impacts' }}</span
                    >
                  </header>
                  <div class="impact-strip">
                    @for (impact of group.impacts; track impact.id) {
                      @if (cleanMode()) {
                        <article class="impact-card static-card">
                          <span>
                            @for (segment of highlightBenefitText(impact.label); track $index) {
                              @if (segment.match) {
                                <mark>{{ segment.text }}</mark>
                              } @else {
                                {{ segment.text }}
                              }
                            }
                          </span>
                          <strong>{{ impact.displayValue }}</strong>
                          <p>
                            @for (
                              segment of highlightBenefitText(
                                impact.linkedBenefitStoryTitle || impact.supportingStoryTitle
                              );
                              track $index
                            ) {
                              @if (segment.match) {
                                <mark>{{ segment.text }}</mark>
                              } @else {
                                {{ segment.text }}
                              }
                            }
                          </p>
                          <small>
                            {{ impact.businessArea }} /
                            {{ impact.sourceSystem || 'Source pending' }}
                            <b>{{ headlineImpactPosture(impact) }}</b>
                          </small>
                        </article>
                      } @else {
                        <button
                          type="button"
                          class="impact-card"
                          (click)="openStoryFromImpact(impact)"
                        >
                          <span>
                            @for (segment of highlightBenefitText(impact.label); track $index) {
                              @if (segment.match) {
                                <mark>{{ segment.text }}</mark>
                              } @else {
                                {{ segment.text }}
                              }
                            }
                          </span>
                          <strong>{{ impact.displayValue }}</strong>
                          <p>
                            @for (
                              segment of highlightBenefitText(
                                impact.linkedBenefitStoryTitle || impact.supportingStoryTitle
                              );
                              track $index
                            ) {
                              @if (segment.match) {
                                <mark>{{ segment.text }}</mark>
                              } @else {
                                {{ segment.text }}
                              }
                            }
                          </p>
                          <small>
                            {{ impact.businessArea }} /
                            {{ impact.sourceSystem || 'Source pending' }}
                            <b>{{ headlineImpactPosture(impact) }}</b>
                          </small>
                        </button>
                      }
                    } @empty {
                      <p class="empty-proof">
                        This benefit grouping needs stronger proof before it can headline the brief.
                      </p>
                    }
                  </div>
                </article>
              }
            </section>

            <section class="benefit-section" aria-label="Benefit area breakdown">
              <div class="section-heading">
                <p class="eyebrow">Portfolio shape</p>
                <h2>Benefit Area Breakdown</h2>
                <p>
                  Where the strongest operational benefit stories are showing up across aerospace
                  work.
                </p>
              </div>
              <div class="area-grid">
                @for (
                  area of filteredBenefitAreaSummaries(model);
                  track area.businessArea || area.areaName
                ) {
                  <article class="area-card">
                    <div>
                      <h3>{{ area.businessArea || area.areaName }}</h3>
                      <p>{{ area.executiveMeaning }}</p>
                    </div>
                    <div class="area-proof">
                      <span>{{ area.storyCount }} stories</span>
                      @if (area.strongestEvidenceValue) {
                        <strong>{{ area.strongestEvidenceValue }}</strong>
                        <small>{{ area.strongestEvidenceLabel }}</small>
                      } @else {
                        <strong>Missing value link</strong>
                        <small>Strengthen proof before leadership review</small>
                      }
                    </div>
                    <footer>
                      <span>{{ area.assuranceSummary }}</span>
                      <span>{{ area.decisionSummary }}</span>
                    </footer>
                  </article>
                }
              </div>
            </section>

            <section class="benefit-section" aria-label="Benefit readiness lanes">
              <div class="section-heading">
                <p class="eyebrow">Benefit stories</p>
                <h2>Benefit readiness lanes</h2>
                <p>
                  Keep the default read on outcome, readiness, evidence status, next proof step, and
                  source context.
                </p>
              </div>
              <div class="claim-lanes">
                @for (lane of readinessLanes(model); track lane.label) {
                  <section class="claim-lane" [class.validation-lane]="lane.kind !== 'ready'">
                    <header>
                      <div>
                        <p class="eyebrow">{{ lane.label }}</p>
                        <h3>{{ lane.title }}</h3>
                        <p>{{ lane.caption }}</p>
                      </div>
                      <strong>{{ lane.stories.length }}</strong>
                    </header>
                    <div class="story-grid">
                      @for (story of lane.stories; track story.id) {
                        <article class="story-card">
                          <header>
                            <div>
                              <p class="story-kicker">
                                {{ story.primaryInvestmentName || story.investmentAreaName }}
                              </p>
                              <h3>
                                @for (segment of highlightBenefitText(story.title); track $index) {
                                  @if (segment.match) {
                                    <mark>{{ segment.text }}</mark>
                                  } @else {
                                    {{ segment.text }}
                                  }
                                }
                              </h3>
                              <p>{{ story.businessArea }}</p>
                            </div>
                            <div class="story-status-stack">
                              <span
                                class="decision-chip"
                                [ngClass]="decisionClass(story.decisionRecommendation)"
                              >
                                {{ story.decisionPosture || story.decisionRecommendation }}
                              </span>
                              <span
                                class="assurance-chip"
                                [ngClass]="assuranceClass(story.benefitAssurance)"
                              >
                                {{ story.benefitAssurance }}
                              </span>
                            </div>
                          </header>

                          <p class="benefit-statement">
                            @for (
                              segment of highlightBenefitText(story.benefitStatement);
                              track $index
                            ) {
                              @if (segment.match) {
                                <mark>{{ segment.text }}</mark>
                              } @else {
                                {{ segment.text }}
                              }
                            }
                          </p>

                          <div class="story-scan-grid">
                            <div>
                              <span>Readiness</span>
                              <strong>{{ storyLaneLabel(story) }}</strong>
                              <small>{{ readinessContext(story) }}</small>
                            </div>
                            <div>
                              <span>Proof support</span>
                              <strong>{{ evidenceStatus(story) }}</strong>
                              <small>{{ strongestEvidenceSource(story) }}</small>
                            </div>
                            <div>
                              <span>Next proof step</span>
                              <strong>{{ nextProofStep(story) }}</strong>
                              <small>{{ story.decisionRecommendation }}</small>
                            </div>
                            <div>
                              <span>Roadmap support</span>
                              <strong>{{ roadmapSupportLabel(story) }}</strong>
                              <small>{{
                                story.affectedOperatingArea || story.whereItShowedUp
                              }}</small>
                            </div>
                          </div>
                          <ivt-readiness-explanation
                            [explanation]="benefitReadinessExplanation(story)"
                          ></ivt-readiness-explanation>

                          @if (story.financialImpact) {
                            <div class="working-capital-proof">
                              <div>
                                <span>Operational control proof</span>
                                <strong>{{ operationalControlProof(story) }}</strong>
                                <small>{{ primaryOperationalImpactLabel(story) }}</small>
                              </div>
                              <div>
                                <span>Financial hypothesis</span>
                                <strong>{{ story.financialImpact.displayValue }}</strong>
                                <small>{{ financeValidationLabel(story) }}</small>
                              </div>
                            </div>
                          }

                          <ng-template #storyEvidenceDetail>
                            <div class="story-context">
                              <span>Operating change</span>
                              <strong>{{
                                story.operationalChange || story.executiveSummary
                              }}</strong>
                              <small>{{
                                story.affectedOperatingArea || story.whereItShowedUp
                              }}</small>
                            </div>

                            <div class="scope-grid">
                              <div>
                                <span>Primary investment</span>
                                <strong>{{
                                  story.primaryInvestmentName || story.investmentAreaName
                                }}</strong>
                              </div>
                              <div>
                                <span>Supporting contributors</span>
                                <strong>{{ supportingContributors(story) }}</strong>
                              </div>
                              <div>
                                <span>Affected operating area</span>
                                <strong>{{ story.businessArea }}</strong>
                              </div>
                            </div>

                            @if (story.neededBeforeClaim) {
                              <div class="proof-missing">
                                <small>Needed before brief</small>
                                <p>{{ briefingRequirement(story) }}</p>
                              </div>
                            }

                            <p class="story-subhead">Proof package</p>
                            <div class="evidence-list">
                              @for (
                                evidence of story.evidenceHighlights.slice(0, 4);
                                track evidence.id
                              ) {
                                <div>
                                  <strong>{{ evidence.displayValue }}</strong>
                                  <span>
                                    {{ evidence.label }} / {{ evidence.evidenceType }} /
                                    {{ evidence.sourceCredibility }}
                                    @if (evidence.evidenceUseLabel) {
                                      / {{ evidence.evidenceUseLabel }}
                                    } @else if (
                                      evidence.supportsClaimCount && evidence.supportsClaimCount > 1
                                    ) {
                                      / Used across {{ evidence.supportsClaimCount }} linked records
                                    }
                                    @if (evidence.concentrationRisk) {
                                      / concentration risk
                                    }
                                    @if (evidence.isStale) {
                                      / refresh needed
                                    }
                                  </span>
                                  @if (evidence.comparisonContext) {
                                    <small>{{ evidence.comparisonContext }}</small>
                                  }
                                </div>
                              }
                            </div>

                            <div class="story-meta">
                              <span
                                >Confidence <strong>{{ story.confidence }}</strong></span
                              >
                              <span
                                >Stage <strong>{{ story.realizationStage }}</strong></span
                              >
                              <span
                                >Owner <strong>{{ attentionOwner(story) }}</strong></span
                              >
                              @if (
                                story.financeValidationStatus &&
                                story.financeValidationStatus !== 'Not Financial'
                              ) {
                                <span class="forecast-chip">{{
                                  story.financeValidationStatus
                                }}</span>
                              }
                            </div>

                            <div class="decision-row">
                              <small>Leadership decision</small>
                              <p>{{ story.decisionRationale }}</p>
                            </div>
                          </ng-template>

                          @if (cleanMode()) {
                            <section
                              class="story-disclosure static-disclosure"
                              aria-label="Evidence and source detail"
                            >
                              <p class="story-subhead">Evidence and source detail</p>
                              <ng-container [ngTemplateOutlet]="storyEvidenceDetail"></ng-container>
                            </section>
                          } @else {
                            <details class="story-disclosure">
                              <summary>Evidence and source detail</summary>
                              <ng-container [ngTemplateOutlet]="storyEvidenceDetail"></ng-container>
                            </details>
                          }

                          <footer>
                            <small>{{ measurementContext(story) }}</small>
                            @if (!cleanMode()) {
                              <button type="button" (click)="selectStory(story.id)">Details</button>
                            }
                          </footer>
                        </article>
                      } @empty {
                        <article class="quiet-attention">
                          <h3>No value stories in this readiness lane</h3>
                          <p>No active benefit story currently matches this briefing posture.</p>
                        </article>
                      }
                    </div>
                  </section>
                }
              </div>
            </section>

            <section
              class="benefit-section attention-section"
              aria-label="Needs leadership attention"
            >
              <div class="section-heading">
                <p class="eyebrow">Needs decision</p>
                <h2>Needs decision</h2>
                <p>
                  Stories that need clearer value links, validation, finance review, or leadership action before
                  they are safe to brief as benefit proof.
                </p>
              </div>
              <div class="attention-list">
                @for (story of displayedAttentionItems(model); track story.id) {
                  <article>
                    <div>
                      <span
                        class="assurance-chip"
                        [ngClass]="assuranceClass(story.benefitAssurance)"
                      >
                        {{ story.benefitAssurance }}
                      </span>
                      <h3>{{ story.title }}</h3>
                      <p><strong>Issue:</strong> {{ attentionIssue(story) }}</p>
                      <p><strong>Why it matters:</strong> {{ attentionWhy(story) }}</p>
                    </div>
                    <div>
                      <strong>{{ story.decisionRecommendation }}</strong>
                      <span>{{ story.nextAction || story.decisionRationale }}</span>
                      @if (attentionOwner(story)) {
                        <small>{{ attentionOwner(story) }}</small>
                      }
                      @if (!cleanMode()) {
                        <button type="button" (click)="selectStory(story.id)">Open detail</button>
                      }
                    </div>
                  </article>
                } @empty {
                  <article class="quiet-attention">
                    <h3>No benefit story needs a leadership decision right now</h3>
                    <p>
                      Current benefit stories have enough evidence for their stated assurance level.
                    </p>
                  </article>
                }
              </div>
            </section>
          </details>
        }
      }

      @if (!cleanMode()) {
        @if (selectedStory(); as story) {
          <aside class="benefit-detail" aria-label="Benefit detail">
            <button type="button" class="close-detail" (click)="selectedStoryId.set(null)">
              Close
            </button>
            <p class="eyebrow">Benefit detail</p>
            <h2>{{ story.title }}</h2>
            <p class="detail-summary">{{ story.executiveSummary }}</p>
            <p class="detail-statement">{{ story.benefitStatement }}</p>

            <div class="detail-chips">
              <span [ngClass]="assuranceClass(story.benefitAssurance)">{{
                story.benefitAssurance
              }}</span>
              <span>{{ story.confidence }} confidence</span>
              <span>{{ story.realizationStage }}</span>
              @if (
                story.financeValidationStatus && story.financeValidationStatus !== 'Not Financial'
              ) {
                <span>{{ story.financeValidationStatus }}</span>
              }
            </div>

            <section>
              <h3>Investment and Operating Context</h3>
              <p>
                <strong>Primary investment:</strong>
                {{ story.primaryInvestmentName || story.investmentAreaName }}
              </p>
              <p><strong>Supporting contributors:</strong> {{ supportingContributors(story) }}</p>
              <p>
                <strong>Affected operating area:</strong>
                {{ story.affectedOperatingArea || story.whereItShowedUp }}
              </p>
              <p>
                <strong>Operating change:</strong>
                {{ story.operationalChange || story.executiveSummary }}
              </p>
              @if (story.impactedSiteOrLine) {
                <p>{{ story.impactedSiteOrLine }}</p>
              }
              @if (story.impactedFleetOrCustomerSegment) {
                <p>{{ story.impactedFleetOrCustomerSegment }}</p>
              }
            </section>

            <section>
              <h3>Evidence Package</h3>
              @for (evidence of story.evidenceHighlights; track evidence.id) {
                <div class="detail-evidence">
                  <strong>{{ evidence.displayValue }}</strong>
                  <span
                    >{{ evidence.label }} / {{ evidence.evidenceType }} /
                    {{ evidence.sourceCredibility }}</span
                  >
                  <small>
                    {{ evidence.sourceSystem }}
                    @if (evidence.timeWindow) {
                      / {{ evidence.timeWindow }}
                    }
                    @if (evidence.evidenceUseLabel) {
                      / {{ evidence.evidenceUseLabel }}
                    }
                    @if (evidence.concentrationRisk) {
                      / concentration risk
                    }
                    @if (evidence.isStale) {
                      / refresh needed
                    }
                  </small>
                  @if (evidence.comparisonContext) {
                    <small>{{ evidence.comparisonContext }}</small>
                  }
                </div>
              }
            </section>

            <section>
              <h3>Operational Impact</h3>
              @for (impact of story.operationalImpacts; track impact.label) {
                <div class="detail-list-row">
                  <strong>{{ impact.value || impact.displayValue }}</strong>
                  <span>{{ impact.label }}</span>
                  @if (impact.sourceSystem || impact.timeWindow) {
                    <small>{{ impact.sourceSystem }} {{ impact.timeWindow }}</small>
                  }
                </div>
              } @empty {
                <p>Operational proof is still being assembled for this benefit story.</p>
              }
            </section>

            @if (story.financialImpact) {
              <section class="financial-detail">
                <h3>Financial Hypothesis</h3>
                <strong>{{ story.financialImpact.displayValue }}</strong>
                <p>{{ story.financialImpact.caveat }}</p>
                <p>
                  <strong>Operational control proof:</strong> {{ operationalControlProof(story) }}
                </p>
              </section>
            }

            @if (story.neededBeforeClaim) {
              <section>
                <h3>Needed Before Brief</h3>
                <p>{{ briefingRequirement(story) }}</p>
              </section>
            }

            <section>
              <h3>Confidence and Assurance</h3>
              <p>{{ confidenceExplanation(story) }}</p>
              <p>{{ assuranceExplanation(story) }}</p>
            </section>

            <section>
              <h3>Leadership Decision</h3>
              <p>
                <strong>{{ story.decisionRecommendation }}</strong> - {{ story.decisionRationale }}
              </p>
              @if (story.nextAction) {
                <p>{{ story.nextAction }}</p>
              }
            </section>

            <section>
              <h3>Source Audit</h3>
              <p>
                Linked outcome and indicator details remain in Briefing Readiness backstage support so
                the executive view can stay benefit-first.
              </p>
              <div class="audit-links">
                <span>{{ story.linkedOutcomeIds.length }} linked outcomes</span>
                <span>{{ story.linkedLeadingIndicatorIds.length }} leading signals</span>
                <span>{{ story.linkedContributionClaimIds.length }} source records</span>
              </div>
              <button
                type="button"
                [routerLink]="['/outcome-mapping']"
                [queryParams]="governanceQuery(story)"
                fragment="benefit-story-audit"
              >
                Open scoped proof package
              </button>
            </section>
          </aside>
          <button
            type="button"
            class="detail-scrim"
            aria-label="Close benefit detail"
            (click)="selectedStoryId.set(null)"
          ></button>
        }
      }
    </main>
  `,
  styleUrls: [
    './benefits.component.css',
    './benefits-board.component.css',
    './benefits-workbench.component.css',
    './benefits-responsive.component.css',
  ],
})
export class BenefitsComponent {
  private readonly api = inject(ValueTrakApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly summary = signal<BenefitSummary | null>(null);
  protected readonly valueItems = signal<IncrementalValueItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly trendSummary = signal<BenefitTrendSummary | null>(null);
  protected readonly trendLoading = signal(false);
  protected readonly trendError = signal<string | null>(null);
  protected readonly selectedStoryId = signal<string | null>(null);
  protected readonly benefitSearch = signal('');
  protected readonly copyNotice = signal<string | null>(null);
  protected readonly presentationMode = signal(this.route.snapshot.data['presentation'] === true);
  protected readonly captureMode = signal(this.route.snapshot.data['capture'] === true);
  protected readonly cleanMode = computed(() => this.presentationMode() || this.captureMode());
  protected readonly valueTimingStory = computed(() =>
    buildValueTimingStory(
      this.summary() ? this.benefitValueChainItems(this.summary()!) : this.valueItems(),
      { itemLimit: this.cleanMode() ? 1 : 2 },
    ),
  );
  protected readonly generatedAtLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());
  protected readonly selectedStory = computed(() => {
    const id = this.selectedStoryId();
    return this.summary()?.topBenefitStories.find((story) => story.id === id) ?? null;
  });

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      if (this.cleanMode()) return;
      const querySearch = params.get('search')?.trim() ?? '';
      if (querySearch !== this.benefitSearch()) {
        this.benefitSearch.set(querySearch);
      }
    });
    this.load();
  }

  protected load() {
    this.loading.set(true);
    this.error.set(null);
    this.trendSummary.set(null);
    this.trendError.set(null);
    if (!this.cleanMode()) this.loadTrendPreview();
    this.api.valueItems().subscribe({
      next: (items) => this.valueItems.set(items),
      error: () => this.valueItems.set([]),
    });
    this.api.benefitSummary().subscribe({
      next: (summary) => {
        this.summary.set(summary);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('The executive benefit projection is unavailable right now.');
        this.loading.set(false);
      },
    });
  }

  private loadTrendPreview() {
    this.trendLoading.set(true);
    this.api.benefitTrends().subscribe({
      next: (summary) => {
        this.trendSummary.set(summary);
        this.trendLoading.set(false);
      },
      error: () => {
        this.trendError.set('Trend movement is unavailable; the summary remains source-backed.');
        this.trendLoading.set(false);
      },
    });
  }

  protected setBenefitSearch(event: Event) {
    const input = event.target as HTMLInputElement | null;
    const value = input?.value ?? '';
    this.benefitSearch.set(value);
    this.syncBenefitSearchUrl(value);
  }

  protected clearBenefitSearch() {
    this.benefitSearch.set('');
    this.syncBenefitSearchUrl('');
  }

  private syncBenefitSearchUrl(value: string) {
    if (this.cleanMode()) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { search: value.trim() || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected highlightBenefitText(value: unknown): HighlightSegment[] {
    return highlightSearchSegments(value, this.benefitSearch());
  }

  protected benefitSearchResultCount(model: BenefitSummary) {
    return this.filteredTopBenefitStories(model).length;
  }

  protected trendRollupCards() {
    const rollup = this.trendSummary()?.portfolioRollup;
    return [
      {
        label: 'Improving trends',
        value: rollup ? rollup.benefitsImproving : this.trendFallbackValue(),
        caption: 'Actual paths moving in the promised direction.',
        tone: 'ready',
      },
      {
        label: 'Watch',
        value: rollup ? rollup.behindForecast : this.trendFallbackValue(),
        caption: 'Movement that needs review before the next brief.',
        tone: rollup?.behindForecast ? 'watch' : 'neutral',
      },
      {
        label: 'Actual/Observed',
        value: rollup ? rollup.actualsValidated : this.trendFallbackValue(),
        caption: 'Achieved increments with source-backed proof.',
        tone: 'ready',
      },
      {
        label: 'Missing value link',
        value: rollup ? rollup.evidenceGaps : this.trendFallbackValue(),
        caption: 'Forecast or thin proof kept out of actual claims.',
        tone: rollup?.evidenceGaps ? 'evidence' : 'neutral',
      },
    ];
  }

  protected benefitTrendSmallMultiples(): BenefitTrendSmallMultipleCard[] {
    const summary = this.trendSummary();
    if (!summary?.series?.length) {
      return [];
    }
    const groups = new Map<string, BenefitTrendSeries[]>();
    for (const series of summary.series) {
      const label = series.valueCategoryNames?.[0] ?? series.metricLabel;
      groups.set(label, [...(groups.get(label) ?? []), series]);
    }
    return Array.from(groups.entries())
      .map(([benefitName, series]) => this.benefitTrendSmallMultiple(benefitName, series))
      .sort(
        (a, b) =>
          b.linkedValueItemCount - a.linkedValueItemCount ||
          toneRank(a.tone) - toneRank(b.tone) ||
          a.benefitName.localeCompare(b.benefitName),
      )
      .slice(0, 4);
  }

  private benefitTrendSmallMultiple(
    benefitName: string,
    series: BenefitTrendSeries[],
  ): BenefitTrendSmallMultipleCard {
    const linkedValueItemCount = uniqueValues(series.flatMap((item) => item.valueItemIds)).length;
    const ready = series.filter((item) => item.readiness === 'ready_to_brief').length;
    const evidence = series.filter((item) =>
      ['evidence_needed', 'forecast_only'].includes(item.readiness),
    ).length;
    const forecast = series.filter(
      (item) => item.forecastOnlyPointCount || item.readiness === 'forecast_only',
    ).length;
    const behind = series.filter((item) => item.readiness === 'behind_forecast').length;
    const validating = series.filter((item) => item.readiness === 'validating').length;
    const tone: BenefitTrendSmallMultipleCard['tone'] = behind
      ? 'watch'
      : evidence
        ? 'evidence'
        : ready
          ? 'ready'
          : 'neutral';
    const firstWithActual = series.find((item) => this.miniActualPath(item));
    const chartSeries = firstWithActual ?? series[0];
    return {
      id: benefitName,
      benefitName,
      readinessMix: `${ready} delivered / ${forecast} upcoming / ${evidence || validating} watch`,
      linkedValueItemCount,
      directionalStory: this.benefitTrendDirectionalStory(series),
      trustLabel: this.benefitTrendTrustLabel(series),
      tone,
      forecastPath: this.miniForecastPath(chartSeries),
      actualPath: this.miniActualPath(chartSeries),
    };
  }

  private benefitTrendDirectionalStory(series: BenefitTrendSeries[]) {
    const improving = series.filter((item) => this.benefitTrendImprovementScore(item) > 0).length;
    const behind = series.filter((item) => item.readiness === 'behind_forecast').length;
    const actual = series.filter((item) => item.actualFinalValue !== undefined).length;
    if (actual && improving) {
      return `${improving} trend ${improving === 1 ? 'shows' : 'show'} observed movement; keep forecast and actual proof visually separate.`;
    }
    if (behind) {
      return `${behind} trend ${behind === 1 ? 'is' : 'are'} on Watch and should be reviewed before briefing.`;
    }
    return 'Upcoming path is visible; delivered movement needs source-backed proof before leadership treats it as actual.';
  }

  private benefitTrendTrustLabel(series: BenefitTrendSeries[]) {
    const ready = series.filter((item) => item.readiness === 'ready_to_brief').length;
    const evidence = series.filter((item) =>
      ['evidence_gap', 'forecast_only'].includes(item.evidencePosture),
    ).length;
    if (ready) return `${ready} delivered`;
    if (evidence) return `${evidence} missing value link`;
    return 'Upcoming / watch';
  }

  private miniForecastPath(series: BenefitTrendSeries) {
    return this.miniLinePath(series, (point) => point.forecastValue);
  }

  private miniActualPath(series: BenefitTrendSeries) {
    return this.miniLinePath(series, (point) => point.actualValue);
  }

  private miniLinePath(
    series: BenefitTrendSeries,
    valueFor: (point: BenefitTrendSeries['points'][number]) => number | undefined,
  ) {
    const points = series.points
      .map((point, index) => {
        const value = valueFor(point);
        return value === undefined
          ? undefined
          : { x: this.miniSvgX(series, index), y: this.miniSvgY(series, value) };
      })
      .filter((point): point is { x: number; y: number } => Boolean(point));
    return points
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
      .join(' ');
  }

  private miniSvgX(series: BenefitTrendSeries, index: number) {
    if (series.points.length <= 1) return 110;
    return 12 + (index / (series.points.length - 1)) * 196;
  }

  private miniSvgY(series: BenefitTrendSeries, value: number) {
    const range = this.miniChartRange(series);
    const span = range.max - range.min || 1;
    return 68 - ((value - range.min) / span) * 54;
  }

  private miniChartRange(series: BenefitTrendSeries) {
    const values = [
      series.baselineValue,
      series.forecastFinalValue,
      series.actualFinalValue,
      ...series.points.flatMap((point) => [point.forecastValue, point.actualValue]),
    ].filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const padding = Math.max((max - min) * 0.14, 1);
    return { min: min - padding, max: max + padding };
  }

  private benefitTrendImprovementScore(series: BenefitTrendSeries) {
    if (series.actualFinalValue === undefined || series.baselineValue === 0) return 0;
    const delta =
      series.valueDirection === 'decrease'
        ? series.baselineValue - series.actualFinalValue
        : series.actualFinalValue - series.baselineValue;
    return delta / Math.abs(series.baselineValue);
  }

  protected trendPreviewStatus() {
    if (this.trendLoading()) {
      return 'Trend rollup is loading from achieved proof points and evidence.';
    }
    if (this.trendError()) return this.trendError();
    if (!this.trendSummary()) {
      return 'Open Metric Trends to inspect forecast versus actual movement.';
    }
    return 'Source-backed movement; forecast and actual stay separate.';
  }

  protected benefitMovementSummary(model: BenefitSummary) {
    const rollup = this.trendSummary()?.portfolioRollup;
    const counts = this.benefitReadinessCounts(model);
    const improvingClause = rollup
      ? `${rollup.benefitsImproving} operational ${rollup.benefitsImproving === 1 ? 'outcome is' : 'outcomes are'} improving`
      : `${counts.ready} outcome ${this.storyNoun(counts.ready)} ${counts.ready === 1 ? 'is' : 'are'} delivered for the brief`;
    const actualClause = rollup
      ? `${rollup.actualsValidated} source-owned ${rollup.actualsValidated === 1 ? 'signal is' : 'signals are'} observed`
      : `${counts.ready} ${counts.ready === 1 ? 'story has' : 'stories have'} source support`;
    const forecastClause = `${counts.forecast} upcoming ${this.storyNoun(counts.forecast)} stay labeled until validation catches up`;
    const evidenceClause = counts.needsEvidence
      ? `${counts.needsEvidence} need a clearer Value Item or KPI / Metric link before leadership uses them`
      : 'no missing value link is leading the current benefit readout';
    return `${improvingClause}; ${actualClause}; ${forecastClause}; ${evidenceClause}.`;
  }

  protected primaryBenefitMetrics(model: BenefitSummary) {
    const rollup = this.trendSummary()?.portfolioRollup;
    const counts = this.benefitReadinessCounts(model);
    return [
      {
        label: 'Outcomes improving',
        value: rollup ? rollup.benefitsImproving : counts.ready,
        caption: rollup
          ? 'Source-owned paths moving in the promised direction.'
          : 'Delivered stories connected to roadmap value.',
        tone: 'ready',
      },
      {
        label: 'Source-owned signals',
        value: rollup ? rollup.actualsValidated : counts.ready,
        caption: 'Observed operating movement stays with the system of record.',
        tone: 'ready',
      },
      {
        label: 'Upcoming value',
        value: rollup ? Math.max(rollup.forecastOnlyCount, counts.forecast) : counts.forecast,
        caption: 'Expected contribution kept separate from realized movement.',
        tone: 'forecast',
      },
      {
        label: 'Missing value link',
        value: rollup ? Math.max(rollup.evidenceGaps, counts.needsEvidence) : counts.needsEvidence,
        caption: 'Outcome stories that need a clearer Value Item or KPI / Metric link.',
        tone: counts.needsEvidence || rollup?.evidenceGaps ? 'evidence' : 'neutral',
      },
    ];
  }

  protected outcomeMovementStories(model: BenefitSummary) {
    const stories = this.filteredTopBenefitStories(model);
    if (this.cleanMode()) return stories.slice(0, 2);
    return stories.slice(0, 3);
  }

  protected outcomeStoryStatusLabel(story: BenefitStory) {
    if (this.storyLane(story) === 'Ready to brief') return 'Delivered';
    if (this.isForecastBenefitStory(story)) return 'Upcoming';
    if (this.storyLane(story) === 'Needs evidence') return 'Missing value link';
    if (
      story.decisionRecommendation === 'Validate' ||
      story.decisionRecommendation === 'Fix' ||
      story.decisionRecommendation === 'Reassess'
    ) {
      return 'Needs decision';
    }
    return 'Watch';
  }

  protected outcomeStoryStatusClass(story: BenefitStory) {
    const label = this.outcomeStoryStatusLabel(story);
    if (label === 'Delivered') return 'ready';
    if (label === 'Missing value link') return 'weak';
    if (label === 'Needs decision') return 'directional';
    return 'credible';
  }

  protected outcomeStoryProgramDriver(story: BenefitStory) {
    return (
      story.primaryInvestmentName ||
      story.primaryProgramNames[0] ||
      story.investmentAreaName ||
      'Program driver pending'
    );
  }

  protected outcomeStoryInitiativeCue(story: BenefitStory) {
    const linkedItems = this.linkedStoryValueItems(story);
    const initiativeNames = uniqueValues(
      linkedItems
        .map((item) => item.initiative?.title || item.initiative?.shortTitle || '')
        .filter(Boolean),
    );
    if (initiativeNames.length) {
      return `Initiative: ${this.compactText(initiativeNames[0], 86)}`;
    }
    if (story.linkedInitiativeIds.length) {
      return `${story.linkedInitiativeIds.length} linked ${story.linkedInitiativeIds.length === 1 ? 'Initiative' : 'Initiatives'}`;
    }
    return 'Initiative link needed before briefing';
  }

  protected outcomeStoryMetricCue(story: BenefitStory) {
    const label = this.primaryOperationalImpactLabel(story);
    const value = this.primaryOperationalImpact(story);
    if (value && label && value !== label) {
      return this.compactText(`${label}: ${value}`, 96);
    }
    return this.compactText(label || story.benefitCategory || 'KPI / Metric link needed', 96);
  }

  protected outcomeStoryMetricSource(story: BenefitStory) {
    const source = story.primarySourceOfTruth || story.sourceSystems[0];
    return source
      ? `${source} owns the official metric.`
      : 'Source owner needed before briefing.';
  }

  protected outcomeStoryRecentValue(story: BenefitStory) {
    const item = this.linkedStoryValueItems(story)
      .filter((candidate) => candidate.startDate <= this.todayIso())
      .sort(
        (a, b) =>
          b.startDate.localeCompare(a.startDate) ||
          (b.impactScore ?? 0) - (a.impactScore ?? 0),
      )[0];
    if (item) {
      return this.compactText(`${item.title} (${this.shortDateLabel(item.startDate)})`, 102);
    }
    if (this.storyLane(story) === 'Ready to brief' && story.linkedValueItemIds.length) {
      return `${story.linkedValueItemIds.length} linked ${story.linkedValueItemIds.length === 1 ? 'Value Item' : 'Value Items'} supporting the outcome.`;
    }
    return 'No recent Value Item is linked yet.';
  }

  protected outcomeStoryUpcomingValue(story: BenefitStory) {
    const item = this.linkedStoryValueItems(story)
      .filter((candidate) => candidate.startDate > this.todayIso())
      .sort(
        (a, b) =>
          a.startDate.localeCompare(b.startDate) ||
          (b.impactScore ?? 0) - (a.impactScore ?? 0),
      )[0];
    if (item) {
      return this.compactText(`${item.title} (${this.shortDateLabel(item.startDate)})`, 106);
    }
    if (this.isForecastBenefitStory(story)) {
      return this.compactText(
        story.nextAction || story.decisionRationale || 'Expected value needs date clarity.',
        106,
      );
    }
    return 'No upcoming Value Item is leading this outcome story.';
  }

  protected outcomeStoryAttention(story: BenefitStory) {
    if (this.storyLane(story) === 'Ready to brief' && !story.reviewWarnings?.length) return '';
    const action =
      story.nextAction ||
      story.neededBeforeClaim ||
      story.decisionRationale ||
      story.reviewWarnings?.[0] ||
      '';
    if (!action) return '';
    return `Leadership attention: ${this.compactText(action.replace(/^Needed before claim:\s*/i, ''), 132)}`;
  }

  private linkedStoryValueItems(story: BenefitStory) {
    const ids = new Set(story.linkedValueItemIds);
    if (!ids.size) return [];
    return this.valueItems().filter((item) => ids.has(item.id));
  }

  private todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  private shortDateLabel(value: string) {
    if (!value) return 'date needed';
    const parsed = new Date(`${value}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return value;
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(parsed);
  }

  protected strongestImprovingProgramId() {
    return this.trendSummary()?.portfolioRollup.strongestImprovingProgram?.programId ?? '';
  }

  protected strongestImprovingProgramLabel() {
    return (
      this.trendSummary()?.portfolioRollup.strongestImprovingProgram?.programName ||
      this.summary()?.topBenefitStories[0]?.primaryProgramNames[0] ||
      'Program driver pending'
    );
  }

  protected strongestImprovingProgramContext() {
    const driver = this.trendSummary()?.portfolioRollup.strongestImprovingProgram;
    if (driver) {
      return `${driver.improvementLabel}. OutcomeLine links roadmap value to this source-owned metric; official measure actuals remain with source systems.`;
    }
    return 'Open Metric Trends when movement rollup is available to connect metric movement back to programs, initiatives, and value items.';
  }

  protected topAttentionTitle(model: BenefitSummary) {
    return model.attentionItems[0]?.title || 'No leadership attention leading the readout';
  }

  protected topAttentionContext(model: BenefitSummary) {
    const story = model.attentionItems[0];
    if (!story)
      return 'Current outcome stories have enough Program, Value Item, and KPI / Metric support for the stated status.';
    return this.compactText(this.attentionIssue(story), 145);
  }

  protected benefitTrendQuery(filter: BenefitTrendFilterLink) {
    return { filter };
  }

  private trendFallbackValue() {
    return this.trendLoading() ? '...' : '--';
  }

  protected portfolioCards(model: BenefitSummary) {
    const counts = this.benefitReadinessCounts(model);
    return [
      {
        label: 'Delivered',
        value: counts.ready,
        caption: 'Outcome stories ready for leadership use',
      },
      {
        label: 'Upcoming',
        value: counts.forecast,
        caption: model.financeValidationNeededCount
          ? `${model.financeValidationNeededCount} needs Finance validation`
          : 'Expected contribution kept separate from observed movement',
      },
      {
        label: 'Watch',
        value: counts.needsValidation,
        caption: 'Useful operating stories with validation still open',
      },
      {
        label: 'Missing value link',
        value: counts.needsEvidence,
        caption: 'Stories needing a clearer Value Item or KPI / Metric link',
      },
      {
        label: 'Needs decision',
        value: counts.atRisk,
        caption: 'Stale or review-sensitive benefit stories',
      },
      {
        label: 'Needs decision',
        value: counts.sponsorAttention,
        caption: 'Benefits needing validate, fix, or reassess decisions',
      },
    ];
  }

  protected executiveTakeaways(model: BenefitSummary) {
    const readyStories = this.readyStories(model);
    const forecastStories = this.forecastStories(model);
    const validationStories = this.validationNeededStories(model);
    const attentionStories = model.attentionItems;
    return [
      {
        kind: 'ready',
        label: 'Delivered outcome stories',
        sentence: readyStories.length
          ? `${readyStories.length} benefit ${this.storyNoun(readyStories.length)} ${readyStories.length === 1 ? 'is' : 'are'} ready to brief with source-owned outcome support.`
          : 'No benefit story is ready to brief yet.',
        context: this.takeawayContext(
          readyStories,
          'Keep the executive readout limited to outcome stories tied to roadmap value.',
        ),
      },
      {
        kind: 'validation',
        label: 'Upcoming',
        sentence: forecastStories.length
          ? `${forecastStories.length} benefit ${this.storyNoun(forecastStories.length)} ${forecastStories.length === 1 ? 'is' : 'are'} tracking as forecast contribution, not delivered outcome movement.`
          : 'No forecast contribution is leading the current benefit readout.',
        context: this.takeawayContext(
          forecastStories,
          'Keep expected contribution labeled Forecast until validation catches up.',
        ),
      },
      {
        kind: 'validation',
        label: 'Watch',
        sentence: validationStories.length
          ? `${validationStories.length} benefit ${this.storyNoun(validationStories.length)} ${validationStories.length === 1 ? 'needs' : 'need'} stronger source support or validation before sponsor review.`
          : 'No source-support or validation gap is blocking the current benefit readout.',
        context: this.takeawayContext(
          validationStories,
          'No missing value link is leading the current benefit story.',
        ),
      },
      {
        kind: 'attention',
        label: 'Needs decision',
        sentence: attentionStories.length
          ? `${attentionStories.length} at-risk benefit ${this.storyNoun(attentionStories.length)} ${attentionStories.length === 1 ? 'needs' : 'need'} leadership attention this cycle.`
          : 'No sponsor-attention item is blocking the current benefit readout.',
        context: this.takeawayContext(
          attentionStories,
          'Keep monitoring review cadence and source freshness before the next briefing.',
        ),
      },
    ];
  }

  protected executiveBriefingHeadline(model: BenefitSummary) {
    const credibleStories = model.executiveReadyCount + model.operationallyCredibleCount;
    if (credibleStories > 0 && model.financeValidationNeededCount > 0) {
      return 'Use delivered outcome movement as the leadership readout, with upcoming contribution kept on watch.';
    }
    if (credibleStories > 0) {
      return 'Use delivered outcome movement as the leadership readout.';
    }
    if (model.attentionItems.length > 0) {
      return 'Resolve missing value links and leadership decisions before moving benefits into the executive readout.';
    }
    return 'Keep benefit stories current for the next leadership review.';
  }

  protected executiveBriefingText(model: BenefitSummary) {
    const readyTitles = this.readyStories(model)
      .slice(0, 2)
      .map((story) => story.title);
    const readyClause = readyTitles.length
      ? `${this.joinNames(readyTitles)} ${readyTitles.length === 1 ? 'is' : 'are'} the clearest delivered outcome story for the next readout.`
      : 'No benefit story is ready to scale yet.';
    const financeClause = model.financeValidationNeededCount
      ? `${model.financeValidationNeededCount} Upcoming ${this.storyNoun(model.financeValidationNeededCount)} should stay labeled Upcoming until Finance validates it.`
      : 'No Upcoming contribution is being presented as realized.';
    const attentionClause = model.attentionItems.length
      ? `${model.attentionItems.length} ${this.storyNoun(model.attentionItems.length)} need clearer value links, validation, or leadership action before executives act on them.`
      : 'No immediate missing value link is blocking the current executive readout.';
    return `${readyClause} ${financeClause} ${attentionClause}`;
  }

  protected benefitsSoWhatBrief(model: BenefitSummary) {
    const readyTitles = this.readyStories(model)
      .slice(0, 2)
      .map((story) => story.title);
    const landing = readyTitles.length
      ? this.joinNames(readyTitles)
      : this.strongestImprovingProgramLabel();
    const repairCount =
      model.needsEvidenceCount + model.financeValidationNeededCount + model.atRiskCount;
    if (model.attentionItems[0]) {
      return `Business value is landing through ${landing}. ${model.attentionItems[0].title} needs a clearer value link, validation, or leadership action before executives treat it as briefable.`;
    }
    if (repairCount > 0) {
      return `Business value is landing through ${landing}. ${repairCount} benefit ${this.storyNoun(repairCount)} stay in Upcoming, Watch, or Missing value link posture until the source-backed value link catches up.`;
    }
    return `Business value is landing through ${landing}. ${model.executiveReadyCount} benefit ${this.storyNoun(model.executiveReadyCount)} are delivered for the brief, with upcoming contribution kept separate from observed outcome movement.`;
  }

  protected copyBenefitBrief(model: BenefitSummary) {
    const counts = this.benefitReadinessCounts(model);
    const needsCaveat = counts.forecast + counts.needsEvidence + counts.needsValidation > 0;
    const text = buildRoadmapNarrativeBrief({
      name: 'Executive Benefit Summary',
      businessOutcome: this.benefitsSoWhatBrief(model),
      timing: this.valueTimingStory().headline,
      readiness: `${counts.ready} Delivered; ${counts.forecast} Upcoming; ${counts.needsEvidence + counts.needsValidation} Watch or Missing value link.`,
      evidenceCaveat: needsCaveat
        ? 'Keep upcoming, watch, and missing-value-link stories clearly labeled before briefing.'
        : undefined,
    });
    copyTextToClipboard(text)
      .then(() => this.showCopyNotice('Benefit brief copied'))
      .catch(() => this.showCopyNotice('Could not copy brief'));
  }

  private showCopyNotice(message: string) {
    this.copyNotice.set(message);
    setTimeout(() => {
      if (this.copyNotice() === message) {
        this.copyNotice.set(null);
      }
    }, 2200);
  }

  protected benefitValueChainItems(model: BenefitSummary) {
    const linkedValueItemIds = new Set(
      model.topBenefitStories.flatMap((story) => story.linkedValueItemIds),
    );
    return linkedValueItemIds.size
      ? this.valueItems().filter((item) => linkedValueItemIds.has(item.id))
      : this.valueItems();
  }

  protected executiveReadoutCues(model: BenefitSummary) {
    const counts = this.benefitReadinessCounts(model);
    return [
      {
        value: counts.ready,
        label: 'Delivered outcome stories',
      },
      {
        value: counts.forecast,
        label: 'Upcoming',
      },
      {
        value: counts.needsEvidence + counts.needsValidation,
        label: 'Watch',
      },
      {
        value: counts.sponsorAttention,
        label: 'Needs decision',
      },
    ];
  }

  protected decisionSnapshot(model: BenefitSummary) {
    return [
      {
        label: 'Scale / Continue',
        value: this.countByDecision(model, ['Scale', 'Continue']),
        caption: 'Evidence-backed benefits to expand or sustain',
      },
      {
        label: 'Validate',
        value: this.countByDecision(model, ['Validate']),
        caption: model.financeValidationNeededCount
          ? `${model.financeValidationNeededCount} needs Finance validation`
          : 'Confirm broader operating impact',
      },
      {
        label: 'Fix Proof',
        value: this.countByDecision(model, ['Fix']),
        caption: 'Refresh stale or weak proof before briefing',
      },
      {
        label: 'Watch / Reassess',
        value: this.countByDecision(model, ['Watch', 'Reassess', 'Stop']),
        caption: 'Keep out of scale decisions until proof improves',
      },
    ];
  }

  protected headlineImpactGroups(model: BenefitSummary) {
    const impacts = this.filteredHeadlineImpacts(model);
    const ready = impacts.filter((impact) => this.isReadyToBriefImpact(model, impact));
    const validation = impacts.filter((impact) => !this.isReadyToBriefImpact(model, impact));
    return [
      {
        label: 'Delivered outcome movement',
        title: 'Source-supported operational movement',
        kind: 'ready',
        impacts: ready,
      },
      {
        label: 'Needs source proof / validation',
        title: 'Forecast, stale, directional, or sponsor-dependent support',
        kind: 'validation',
        impacts: validation,
      },
    ];
  }

  protected headlineImpactPosture(impact: BenefitHeadlineImpact) {
    if (impact.isForecast) return 'Forecast';
    if (impact.benefitAssurance === 'Executive Ready') return 'Delivered';
    if (impact.benefitAssurance === 'Stale / Needs Review') return 'Watch';
    if (impact.benefitAssurance === 'Evidence Weak') return 'Missing value link';
    return 'Watch';
  }

  protected storyLaneLabel(story: BenefitStory) {
    const lane = this.storyLane(story);
    if (lane === 'Ready to brief') return 'Delivered';
    if (lane === 'Needs evidence') return 'Missing value link';
    return 'Watch';
  }

  protected evidenceStatus(story: BenefitStory) {
    if (!story.evidenceHighlights.length) return 'Missing value link';
    if (story.financeValidationStatus === 'Forecast') return 'Finance validation needed';
    if (story.evidenceHighlights.some((evidence) => evidence.isStale)) {
      return 'Evidence refresh needed';
    }
    if (story.benefitAssurance === 'Evidence Weak') return 'Needs stronger proof';
    return `${story.evidenceHighlights.length} proof ${story.evidenceHighlights.length === 1 ? 'highlight' : 'highlights'}`;
  }

  protected strongestEvidenceSource(story: BenefitStory) {
    const evidence = story.evidenceHighlights[0];
    if (evidence) {
      return `${evidence.label} / ${evidence.sourceSystem || story.primarySourceOfTruth || 'source pending'}`;
    }
    return this.sourceSystems(story);
  }

  protected nextProofStep(story: BenefitStory) {
    const step =
      story.neededBeforeClaim ||
      story.nextAction ||
      story.decisionRationale ||
      'Confirm evidence cadence for the next leadership review.';
    return this.compactText(step.replace(/^Needed before claim:\s*/i, ''), 150);
  }

  protected sourceContext(story: BenefitStory) {
    const primary =
      story.primaryInvestmentName || story.primaryProgramNames[0] || story.investmentAreaName;
    const contributors = (story.supportingContributorNames ?? []).filter(
      (name) => name !== primary,
    );
    if (!contributors.length) return primary;
    return this.compactText(`${primary} with ${contributors.slice(0, 2).join(' / ')}`, 120);
  }

  protected roadmapSupportLabel(story: BenefitStory) {
    const valueItemCount = story.linkedValueItemIds.length;
    if (valueItemCount) {
      return `${valueItemCount} roadmap value ${valueItemCount === 1 ? 'proof point' : 'proof points'}`;
    }
    const initiativeCount = story.linkedInitiativeIds.length;
    if (initiativeCount) {
      return `${initiativeCount} supporting ${initiativeCount === 1 ? 'initiative' : 'initiatives'}`;
    }
    return 'Roadmap support pending';
  }

  protected readinessContext(story: BenefitStory) {
    return this.compactText(
      (story.claimReadinessSummary || story.benefitAssurance)
        .replace(/claim-ready/gi, 'ready to brief')
        .replace(/\bclaim\b/gi, 'briefing'),
      140,
    );
  }

  protected benefitReadinessExplanation(story: BenefitStory) {
    return explainReadiness({
      state: this.storyLaneLabel(story),
      evidenceStatus: this.evidenceStatus(story),
      hasEvidence: story.evidenceHighlights.length > 0,
      hasStaleEvidence: story.benefitAssurance === 'Stale / Needs Review',
      hasWeakEvidence:
        this.isEvidenceNeededStory(story) || story.benefitAssurance === 'Evidence Weak',
      isForecast: this.isForecastBenefitStory(story),
      nextAction: this.nextProofStep(story),
    });
  }

  protected readinessLanes(model: BenefitSummary) {
    const stories = this.filteredTopBenefitStories(model);
    return [
      {
        label: 'Delivered',
        title: 'Delivered Value Proof',
        caption:
          'Current evidence, clear operating context, and no unresolved validation warnings.',
        kind: 'ready',
        stories: stories.filter((story) => this.storyLane(story) === 'Ready to brief'),
      },
      {
        label: 'Watch',
        title: 'Forecast / tracking benefit stories',
        caption:
          'Useful operating story with validation, attribution, finance, or source freshness still open.',
        kind: 'credible',
        stories: stories.filter((story) => this.storyLane(story) === 'Needs validation'),
      },
      {
        label: 'Missing value link',
        title: 'Hold until evidence is ready',
        caption: 'Thin, missing, ownerless, or proof-incomplete stories needing evidence first.',
        kind: 'not-ready',
        stories: stories.filter((story) => this.storyLane(story) === 'Needs evidence'),
      },
    ];
  }

  protected impactStoryId(impact: BenefitHeadlineImpact) {
    return impact.linkedBenefitStoryId || impact.supportingStoryId || '';
  }

  protected openStoryFromImpact(impact: BenefitHeadlineImpact) {
    if (this.cleanMode()) return;
    this.selectStory(this.impactStoryId(impact));
  }

  protected selectStory(storyId: string) {
    if (!storyId) return;
    this.selectedStoryId.set(storyId);
  }

  protected openAttention() {
    const firstAttention = this.summary()?.attentionItems[0];
    if (firstAttention) this.selectStory(firstAttention.id);
  }

  protected displayedTopBenefitStories(model: BenefitSummary) {
    return this.cleanMode() ? model.topBenefitStories.slice(0, 4) : model.topBenefitStories;
  }

  protected displayedAttentionItems(model: BenefitSummary) {
    const stories = this.cleanMode()
      ? model.attentionItems.slice(0, 3)
      : this.filteredAttentionItems(model);
    return stories;
  }

  protected filteredBenefitAreaSummaries(model: BenefitSummary) {
    const query = this.benefitSearch().trim();
    if (this.cleanMode() || !query) return model.benefitAreaSummaries;
    const matchingStoryIds = new Set(
      this.filteredTopBenefitStories(model).map((story) => story.id),
    );
    return model.benefitAreaSummaries.filter(
      (area) =>
        (area.storyIds ?? []).some((storyId) => matchingStoryIds.has(storyId)) ||
        scoreSearchDocument(query, this.benefitAreaSearchDocument(area)) > 0,
    );
  }

  private filteredTopBenefitStories(model: BenefitSummary) {
    const stories = this.displayedTopBenefitStories(model);
    const query = this.benefitSearch().trim();
    if (this.cleanMode() || !query) return stories;
    return rankSearchDocuments(query, stories, (story) =>
      this.benefitStorySearchDocument(story),
    ).map((result) => result.item);
  }

  private filteredAttentionItems(model: BenefitSummary) {
    const query = this.benefitSearch().trim();
    if (!query) return model.attentionItems;
    return rankSearchDocuments(query, model.attentionItems, (story) =>
      this.benefitStorySearchDocument(story),
    ).map((result) => result.item);
  }

  private filteredHeadlineImpacts(model: BenefitSummary) {
    const query = this.benefitSearch().trim();
    if (this.cleanMode() || !query) return model.headlineImpacts;
    return model.headlineImpacts.filter(
      (impact) => scoreSearchDocument(query, this.headlineImpactSearchDocument(impact)) > 0,
    );
  }

  private benefitStorySearchDocument(story: BenefitStory): LocalSearchDocument {
    return {
      title: story.title,
      fields: [
        { role: 'metadata', value: story.businessArea },
        { role: 'metadata', value: story.benefitCategory },
        { role: 'metadata', value: story.benefitType },
        { role: 'metadata', value: story.primaryInvestmentName || story.investmentAreaName },
        { role: 'metadata', value: story.primaryProgramNames },
        { role: 'metadata', value: story.supportingContributorNames },
        { role: 'metadata', value: story.affectedOperatingArea || story.whereItShowedUp },
        { role: 'metadata', value: story.benefitAssurance },
        { role: 'metadata', value: story.decisionRecommendation },
        { role: 'metadata', value: story.decisionPosture },
        { role: 'metadata', value: story.financeValidationStatus },
        { role: 'metadata', value: story.sourceSystems },
        { role: 'metadata', value: story.primarySourceOfTruth },
        {
          role: 'metadata',
          value: story.evidenceHighlights.map((evidence) => evidence.sourceSystem),
        },
        { role: 'metadata', value: story.evidenceHighlights.map((evidence) => evidence.label) },
        {
          role: 'metadata',
          value: story.evidenceHighlights.map((evidence) => evidence.displayValue),
        },
        { role: 'body', value: story.executiveSummary },
        { role: 'body', value: story.benefitStatement },
        { role: 'body', value: story.operationalChange },
        { role: 'body', value: story.claimReadinessSummary },
        { role: 'body', value: story.decisionRationale },
        { role: 'body', value: story.nextAction },
        {
          role: 'body',
          value: story.evidenceHighlights.map((evidence) =>
            [
              evidence.evidenceType,
              evidence.evidenceRole,
              evidence.sourceCredibility,
              evidence.evidenceUseLabel,
              evidence.comparisonContext,
              evidence.timeWindow,
            ].join(' '),
          ),
        },
      ],
    };
  }

  private headlineImpactSearchDocument(impact: BenefitHeadlineImpact): LocalSearchDocument {
    return {
      title: impact.label,
      fields: [
        { role: 'metadata', value: impact.displayValue },
        { role: 'metadata', value: impact.linkedBenefitStoryTitle || impact.supportingStoryTitle },
        { role: 'metadata', value: impact.businessArea },
        { role: 'metadata', value: impact.sourceSystem },
        { role: 'metadata', value: impact.timeWindow },
        { role: 'metadata', value: impact.benefitAssurance },
        { role: 'metadata', value: impact.confidence },
        {
          role: 'metadata',
          value: impact.isForecast ? 'forecast contribution' : 'actual observed proof',
        },
      ],
    };
  }

  private benefitAreaSearchDocument(
    area: BenefitSummary['benefitAreaSummaries'][number],
  ): LocalSearchDocument {
    return {
      title: area.businessArea || area.areaName,
      fields: [
        { role: 'metadata', value: area.executiveMeaning },
        { role: 'metadata', value: area.strongestEvidenceLabel },
        { role: 'metadata', value: area.strongestEvidenceValue },
        { role: 'metadata', value: area.assuranceSummary },
        { role: 'metadata', value: area.decisionSummary },
      ],
    };
  }

  protected presentationHeadlineImpacts(model: BenefitSummary) {
    return model.headlineImpacts.slice(0, PRESENTATION_IMPACT_LIMIT);
  }

  protected presentationStories(model: BenefitSummary) {
    const stories: BenefitStory[] = [];
    const addStory = (story?: BenefitStory) => {
      if (story && !stories.some((candidate) => candidate.id === story.id)) {
        stories.push(story);
      }
    };

    addStory(this.readyStories(model)[0]);
    addStory(this.forecastStories(model)[0]);
    addStory(this.validationNeededStories(model)[0]);
    addStory(model.attentionItems[0]);

    for (const story of model.topBenefitStories) {
      if (stories.length >= PRESENTATION_STORY_LIMIT) break;
      addStory(story);
    }

    return stories.slice(0, PRESENTATION_STORY_LIMIT);
  }

  protected presentationBoardHeadline(model: BenefitSummary) {
    return this.compactText(this.executiveBriefingHeadline(model), 118);
  }

  protected presentationBoardBrief(model: BenefitSummary) {
    return this.compactText(this.executiveBriefingText(model), 190);
  }

  protected presentationImpactStoryTitle(impact: BenefitHeadlineImpact) {
    return this.compactText(
      impact.linkedBenefitStoryTitle || impact.supportingStoryTitle || impact.label,
      76,
    );
  }

  protected presentationStoryTitle(story: BenefitStory) {
    return this.compactText(story.title, 74);
  }

  protected presentationBenefitStatement(story: BenefitStory) {
    return this.compactText(story.benefitStatement, 154);
  }

  protected presentationOperatingChange(story: BenefitStory) {
    return this.compactText(
      story.operationalChange || story.executiveSummary || story.benefitStatement,
      138,
    );
  }

  protected presentationDecisionRationale(story: BenefitStory) {
    return this.compactText(
      story.decisionRationale ||
        story.nextAction ||
        story.claimReadinessSummary ||
        'Confirm readiness before executive briefing.',
      112,
    );
  }

  protected presentationAttentionIssue(story: BenefitStory) {
    return this.compactText(this.attentionIssue(story), 112);
  }

  protected presentationAttentionAction(story: BenefitStory) {
    return this.compactText(
      story.nextAction ||
        story.decisionRationale ||
        story.claimReadinessSummary ||
        'Confirm readiness before executive briefing.',
      118,
    );
  }

  protected presentationEvidenceHighlights(story: BenefitStory) {
    return story.evidenceHighlights.slice(0, PRESENTATION_EVIDENCE_LIMIT);
  }

  protected presentationEvidenceOverflow(story: BenefitStory) {
    const hidden = Math.max(0, story.evidenceHighlights.length - PRESENTATION_EVIDENCE_LIMIT);
    return hidden
      ? `+${hidden} additional evidence ${hidden === 1 ? 'signal' : 'signals'} summarized in capture view.`
      : '';
  }

  protected presentationStoryOverflowNote(model: BenefitSummary) {
    const hidden = Math.max(
      0,
      model.topBenefitStories.length - this.presentationStories(model).length,
    );
    if (!hidden) return '';
    return `+${hidden} additional benefit ${this.storyNoun(hidden)} summarized for slide readability.`;
  }

  protected presentationAreaOverflowNote(model: BenefitSummary) {
    const hidden = Math.max(0, model.benefitAreaSummaries.length - PRESENTATION_AREA_LIMIT);
    if (!hidden) return '';
    return `+${hidden} additional benefit ${hidden === 1 ? 'area' : 'areas'} held for the fuller capture readout.`;
  }

  protected presentationAttentionOverflowNote(model: BenefitSummary) {
    const hidden = Math.max(0, model.attentionItems.length - PRESENTATION_ATTENTION_LIMIT);
    if (!hidden) return '';
    return `+${hidden} additional sponsor-attention ${hidden === 1 ? 'story' : 'stories'} summarized off-slide.`;
  }

  protected presentationOverflowNotes(model: BenefitSummary) {
    const selected = this.presentationStories(model);
    const selectedIds = new Set(selected.map((story) => story.id));
    const hiddenReady = this.readyStories(model).filter(
      (story) => !selectedIds.has(story.id),
    ).length;
    const hiddenForecast = this.forecastStories(model).filter(
      (story) => !selectedIds.has(story.id),
    ).length;
    const hiddenEvidenceOrValidation = this.validationNeededStories(model).filter(
      (story) => !selectedIds.has(story.id),
    ).length;
    const notes: string[] = [];
    if (model.headlineImpacts.length > PRESENTATION_IMPACT_LIMIT) {
      const hidden = model.headlineImpacts.length - PRESENTATION_IMPACT_LIMIT;
      notes.push(
        `+${hidden} additional benefit ${hidden === 1 ? 'signal' : 'signals'} summarized for slide readability.`,
      );
    }
    if (hiddenReady > 0) {
      notes.push(
        `+${hiddenReady} additional delivered ${this.storyNoun(hiddenReady)} summarized.`,
      );
    }
    if (hiddenForecast > 0) {
      notes.push(
        `+${hiddenForecast} additional upcoming ${this.storyNoun(hiddenForecast)} summarized.`,
      );
    }
    if (
      hiddenEvidenceOrValidation > 0 ||
      model.needsEvidenceCount > 0 ||
      model.financeValidationNeededCount > 0
    ) {
      const count = Math.max(
        hiddenEvidenceOrValidation,
        model.needsEvidenceCount + model.financeValidationNeededCount,
      );
      notes.push(
        `${count} Watch or Missing value link ${this.storyNoun(count)} require proof before executive briefing.`,
      );
    }
    return notes.slice(0, 3);
  }

  protected primaryOperationalImpact(story: BenefitStory) {
    const impact = story.operationalImpacts[0];
    const operationalEvidence = story.evidenceHighlights.find(
      (evidence) => evidence.evidenceRole !== 'Financial Signal',
    );
    return (
      impact?.displayValue ||
      impact?.value ||
      story.current?.displayValue ||
      operationalEvidence?.displayValue ||
      story.whereItShowedUp
    );
  }

  protected primaryOperationalImpactLabel(story: BenefitStory) {
    const impact = story.operationalImpacts[0];
    const operationalEvidence = story.evidenceHighlights.find(
      (evidence) => evidence.evidenceRole !== 'Financial Signal',
    );
    return (
      impact?.label ||
      story.current?.label ||
      (operationalEvidence
        ? `${operationalEvidence.label} / ${operationalEvidence.sourceSystem}`
        : 'Operating context; financial value remains separate')
    );
  }

  protected financeValidationLabel(story: BenefitStory) {
    const impact = story.financialImpact;
    if (!impact) return story.financeValidationStatus || 'Not Financial';
    const validation = impact.financeValidated ? 'Finance validated' : 'Finance validation needed';
    return `${impact.stage} / ${validation}`;
  }

  protected presentationAreas(model: BenefitSummary) {
    return model.benefitAreaSummaries.slice(0, PRESENTATION_AREA_LIMIT);
  }

  protected presentationAttentionItems(model: BenefitSummary) {
    return model.attentionItems.slice(0, PRESENTATION_ATTENTION_LIMIT);
  }

  protected assuranceClass(assurance: BenefitAssurance) {
    if (assurance === 'Executive Ready') return 'ready';
    if (assurance === 'Operationally Credible') return 'credible';
    if (assurance === 'Directional Only' || assurance === 'Forecast Only') return 'directional';
    return 'weak';
  }

  protected decisionClass(decision: LeadershipDecisionRecommendation) {
    return `decision-${decision.toLowerCase().replaceAll(' ', '-')}`;
  }

  protected sourceSystems(story: BenefitStory) {
    if (!story.sourceSystems.length) return 'Source systems pending';
    return story.sourceSystems.slice(0, 4).join(' / ');
  }

  protected supportingContributors(story: BenefitStory) {
    const contributors = story.supportingContributorNames?.length
      ? story.supportingContributorNames
      : story.primaryProgramNames.filter(
          (name) => name !== (story.primaryInvestmentName || story.investmentAreaName),
        );
    return contributors.length ? contributors.slice(0, 3).join(' / ') : 'No separate contributors';
  }

  protected operationalControlProof(story: BenefitStory) {
    const impacts = story.operationalImpacts
      .filter((impact) => impact.displayValue || impact.value)
      .slice(0, 2)
      .map((impact) => `${impact.displayValue || impact.value} ${impact.label}`);
    if (impacts.length) return impacts.join(' / ');
    const operationalEvidence = story.evidenceHighlights.find(
      (evidence) => evidence.evidenceRole !== 'Financial Signal',
    );
    return operationalEvidence
      ? `${operationalEvidence.displayValue} ${operationalEvidence.label}`
      : 'Operational proof package needed';
  }

  protected measurementContext(story: BenefitStory) {
    const context = story.evidenceHighlights.find(
      (evidence) => evidence.comparisonContext,
    )?.comparisonContext;
    if (context) return context;
    if (story.current?.displayValue) {
      return [
        story.baseline?.displayValue ? `Baseline ${story.baseline.displayValue}` : undefined,
        `Current ${story.current.displayValue}`,
        story.target?.displayValue ? `Target ${story.target.displayValue}` : undefined,
      ]
        .filter(Boolean)
        .join(' / ');
    }
    return story.neededBeforeClaim
      ? 'Baseline/current/target not yet established for briefing-ready use.'
      : 'Current evidence shown; target not established in OutcomeLine source data.';
  }

  protected briefingRequirement(story: BenefitStory) {
    return this.compactText(
      (story.neededBeforeClaim || 'Confirm the proof package before the next briefing.').replace(
        /^Needed before claim:\s*/i,
        '',
      ),
      180,
    );
  }

  protected governanceQuery(story: BenefitStory) {
    return {
      benefitStoryId: story.id,
      benefitArea: story.businessArea,
      programIds: story.primaryProgramIds.join(','),
      outcomeIds: story.linkedOutcomeIds.join(','),
      leadingIndicatorIds: story.linkedLeadingIndicatorIds.join(','),
      claimIds: story.linkedContributionClaimIds.join(','),
      valueItemIds: story.linkedValueItemIds.join(','),
    };
  }

  protected readyStories(model: BenefitSummary) {
    return model.topBenefitStories.filter((story) => this.storyLane(story) === 'Ready to brief');
  }

  protected forecastStories(model: BenefitSummary) {
    return model.topBenefitStories.filter((story) => this.isForecastBenefitStory(story));
  }

  protected validationNeededStories(model: BenefitSummary) {
    return model.topBenefitStories.filter(
      (story) =>
        this.storyLane(story) !== 'Ready to brief' ||
        story.financeValidationStatus === 'Forecast' ||
        Boolean(story.neededBeforeClaim) ||
        story.reviewWarnings.length > 0,
    );
  }

  protected benefitReadinessCounts(model: BenefitSummary) {
    const stories = model.topBenefitStories;
    const ready = this.readyStories(model).length || model.executiveReadyCount;
    const forecast = this.forecastStories(model).length || model.forecastCount;
    const needsEvidence =
      stories.filter((story) => this.isEvidenceNeededStory(story)).length ||
      model.needsEvidenceCount;
    const needsValidation =
      stories.filter((story) => this.storyLane(story) === 'Needs validation').length ||
      model.financeValidationNeededCount ||
      model.operationallyCredibleCount;
    const atRisk =
      stories.filter((story) => this.isAtRiskBenefitStory(story)).length || model.atRiskCount;
    const sponsorAttention = model.attentionItems.length || model.decisionsNeededCount;
    return {
      ready,
      forecast,
      needsValidation,
      needsEvidence,
      atRisk,
      sponsorAttention,
    };
  }

  protected isForecastBenefitStory(story: BenefitStory) {
    return (
      story.realizationStage === 'Forecast' ||
      story.financeValidationStatus === 'Forecast' ||
      story.benefitAssurance === 'Forecast Only' ||
      Boolean(story.financialImpact?.isForecast)
    );
  }

  protected isEvidenceNeededStory(story: BenefitStory) {
    const evidenceCount = story.evidenceHighlights?.length ?? 0;
    return story.benefitAssurance === 'Evidence Weak' || evidenceCount === 0;
  }

  protected isAtRiskBenefitStory(story: BenefitStory) {
    return (
      story.benefitAssurance === 'Stale / Needs Review' ||
      (story.reviewWarnings?.length ?? 0) > 0 ||
      ['Watch', 'Reassess', 'Stop'].includes(story.decisionRecommendation)
    );
  }

  protected storyLane(
    story: BenefitStory,
  ): 'Ready to brief' | 'Needs validation' | 'Needs evidence' {
    const lane = story.claimReadinessLane ?? '';
    if (lane === 'Ready to brief' || story.benefitAssurance === 'Executive Ready') {
      return 'Ready to brief';
    }
    if (this.isEvidenceNeededStory(story)) return 'Needs evidence';
    if (/needs proof|evidence/i.test(lane) && !this.isForecastBenefitStory(story)) {
      return 'Needs evidence';
    }
    return 'Needs validation';
  }

  private isReadyToBriefImpact(model: BenefitSummary, impact: BenefitHeadlineImpact) {
    const story = model.topBenefitStories.find(
      (candidate) => candidate.id === this.impactStoryId(impact),
    );
    return this.storyLane(story ?? ({} as BenefitStory)) === 'Ready to brief' && !impact.isForecast;
  }

  private countByDecision(model: BenefitSummary, decisions: LeadershipDecisionRecommendation[]) {
    return model.topBenefitStories.filter((story) =>
      decisions.includes(story.decisionRecommendation),
    ).length;
  }

  private storyNoun(count: number) {
    return count === 1 ? 'story' : 'stories';
  }

  private joinNames(names: string[]) {
    if (names.length <= 1) return names[0] ?? '';
    return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  }

  private takeawayContext(stories: BenefitStory[], fallback: string) {
    const titles = stories.slice(0, 2).map((story) => story.title);
    return titles.length ? `Includes ${this.joinNames(titles)}.` : fallback;
  }

  private compactText(value: string, maxLength: number) {
    const normalized = value.replace(/\s+/g, ' ').trim();
    if (normalized.length <= maxLength) return normalized;
    return `${normalized.slice(0, maxLength - 1).trim()}...`;
  }

  protected attentionIssue(story: BenefitStory) {
    if (story.financeValidationStatus === 'Forecast') {
      return 'Financial value is forecast and needs Finance validation before being treated as realized.';
    }
    if (story.benefitAssurance === 'Stale / Needs Review') {
      return 'Evidence is useful but stale enough to refresh before leadership review.';
    }
    if (story.benefitAssurance === 'Evidence Weak') {
      return 'The operating story needs stronger measured or observed proof.';
    }
    return story.decisionRationale;
  }

  protected attentionWhy(story: BenefitStory) {
    if (story.financeValidationStatus === 'Forecast') {
      return 'Leadership can use the operating evidence, but the dollar value should not be presented as realized until Finance validates it.';
    }
    if (story.benefitAssurance === 'Stale / Needs Review') {
      return 'Stale proof weakens confidence in the current operating story and should be refreshed before a briefing.';
    }
    if (story.benefitAssurance === 'Evidence Weak') {
      return 'The benefit may be plausible, but leadership needs measured, observed, or review-backed proof before acting on it.';
    }
    return story.decisionRationale;
  }

  protected attentionOwner(story: BenefitStory) {
    return story.decisionOwner || story.accountableOwner || 'Owner needed';
  }

  protected confidenceExplanation(story: BenefitStory) {
    if (story.confidence === 'High') {
      return 'Confidence is high because the story is tied to current measured or observed operating proof from credible source systems.';
    }
    if (story.confidence === 'Medium') {
      return 'Confidence is medium because the evidence is credible, but scale, freshness, or validation is still incomplete.';
    }
    if (story.confidence === 'Needs Validation') {
      return 'Confidence needs validation because the story depends on forecast value, stale evidence, or a pending review step.';
    }
    return 'Confidence is low because the current evidence package is too thin for a leadership-ready benefit briefing.';
  }

  protected assuranceExplanation(story: BenefitStory) {
    if (story.benefitAssurance === 'Executive Ready') {
      return 'Benefit assurance is executive ready: the proof package is clear enough for leadership review at the stated scope.';
    }
    if (story.benefitAssurance === 'Operationally Credible') {
      return 'Benefit assurance is operationally credible: operating proof supports the story, while broader validation may still be pending.';
    }
    if (story.benefitAssurance === 'Forecast Only') {
      return 'Benefit assurance is forecast only: use it as an expected benefit until observed or finance-reviewed proof is available.';
    }
    if (story.benefitAssurance === 'Stale / Needs Review') {
      return 'Benefit assurance needs review because the evidence time window or review cadence is out of date.';
    }
    if (story.benefitAssurance === 'Directional Only') {
      return 'Benefit assurance is directional: the signal is useful, but it should be presented carefully.';
    }
    return 'Benefit assurance is weak because stronger proof is needed before the story is safe for executive use.';
  }
}

function uniqueValues(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

function toneRank(tone: BenefitTrendSmallMultipleCard['tone']) {
  const rank: Record<BenefitTrendSmallMultipleCard['tone'], number> = {
    watch: 0,
    evidence: 1,
    ready: 2,
    neutral: 3,
  };
  return rank[tone];
}
