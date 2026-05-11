import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  attributionStrengthLabel,
  businessOutcomeMetricForKpi,
  businessCapabilityLabel,
  contributionClaimForKpi,
  contributionTypeLabel,
  evidenceSignalsForClaim,
  evidenceTypeLabel,
  formatNeedleMoverScore,
  leadingIndicatorById,
  leadingOperationalIndicatorForKpi,
  outcomeMetricById,
  realizationStatusLabel,
  contributionClaimReviewBadges,
  contributionReviewBadgeLabel,
  getBriefingReadiness,
  reviewStateLabel,
  suggestOutcomeContributionFromValueItem,
  type BusinessArea,
  type CreateInitiativeRequest,
  type CreateProgramRequest,
  type EvidenceSignal,
  type IncrementalValueItem,
  type Initiative,
  type InitiativeStatus,
  type InitiativeType,
  type Kpi,
  type ProgramDetailResponse,
  type ProgramStatus,
  type TimelineInitiative,
  type TimelineMarker,
  type ValueItemContributionClaim,
  type ValueCategory,
  type ValueSubType,
  type ValueTemplate,
} from '@value-trak/types';
import { ValueTrakApi } from '../core/api.service';
import { briefingEmptyState, briefingEmptyStateDescription } from '../core/briefing-empty-states';
import { copyTextToClipboard } from '../core/meeting-actions';
import {
  financeConfidenceForValueItem,
  type FinanceConfidenceState,
  type FinanceConfidenceSummary,
} from '../core/finance-confidence';
import { LOCAL_SEARCH_DEBOUNCE_MS, scoreSearchDocument } from '../core/search/local-search';
import {
  buildLeadershipDecisionLedger,
  timelineMarkerToDecisionSource,
} from '../core/leadership-decision-ledger';
import {
  buildExecutiveAttentionQueue,
  timelineMarkerToAttentionSource,
  type ExecutiveAttentionQueueSource,
} from '../core/executive-attention-queue';
import { classifyProgramHealth, type ProgramHealth } from '../core/program-health';
import {
  deriveManufacturingEngineeringReadiness,
  type ManufacturingEngineeringReadinessRollup,
} from '../core/manufacturing-engineering-readiness';
import { ExecutiveBriefComponent } from '../shared/components/ui/executive-brief.component';
import { ExecutiveAttentionQueueComponent } from '../shared/components/ui/executive-attention-queue.component';
import { LeadershipDecisionLedgerComponent } from '../shared/components/ui/leadership-decision-ledger.component';
import { ManufacturingValueChainSummaryComponent } from '../shared/components/ui/manufacturing-value-chain-summary.component';
import { ValueTimingStoryComponent } from '../shared/components/ui/value-timing-story.component';
import { ValueEntryDrawerComponent } from '../timeline/value-entry-drawer.component';
import { buildValueTimingStory } from '../core/value-timing-story';
import { buildRoadmapNarrativeBrief } from '../core/roadmap-narrative-brief';
import {
  ProgramProofPointRowComponent,
  type ProgramProofPointRow,
  type ProgramProofPointTiming,
} from './program-proof-point-row.component';
import {
  buildProgramDetailInitiativeSearchDocument,
  buildProgramDetailMarkerSearchDocument,
  type ProgramDetailSearchLabels,
} from './program-detail-search-model';
import {
  buildProgramReviewMetrics,
  collectProgramContributionClaims,
  deriveMarkerNeedsAttention,
  deriveProgramReviewCue,
  deriveProgramReviewDecision,
  deriveProofPackageReadinessLine,
  deriveProofPackageStatus,
  deriveProofPackageTone,
  flattenProgramTimelineInitiatives,
  programClaimNeedsAttention,
  type ProgramReviewTone,
} from './program-detail-review-model';
import {
  buildTrendFocusContext,
  deriveTrendFocusEvidenceLabel,
  deriveTrendFocusEvidencePostureLabel,
  deriveTrendFocusEvidenceSummary,
  deriveTrendFocusReadinessLabel,
  isProgramTrendFocusedMarker,
  parseProgramDetailIdSet,
  type ProgramTrendFocusIds,
  type TrendFocusContext,
  type TrendFocusProofRow,
} from './program-detail-trend-focus';

type ProgramForm = CreateProgramRequest;
type InitiativeForm = CreateInitiativeRequest;
type ProgramFormErrors = {
  name?: string;
  objective?: string;
  dateRange?: string;
  status?: string;
};
type InitiativeFormErrors = {
  title?: string;
  dateRange?: string;
};
type ProofTimingFilter = 'all' | 'recent' | 'upcoming' | 'at_risk';
type ActiveFilterChip = {
  label: string;
  value: string;
};
type InitiativeProofMetric = {
  label: string;
  value: string | number;
  accent?: boolean;
};
type ProgramMiniRoadmapRow = {
  id: string;
  proofId?: string;
  title: string;
  startPercent: number;
  widthPercent: number;
  proofPercent: number;
  proofLabel: string;
  tone: ProgramReviewTone;
};
type ProgramReviewClaimCue = {
  title: string;
  context: string;
  cue: string;
  tone?: ProgramReviewTone;
};
type ProgramDetailKpiRollup = ProgramDetailResponse['kpiRollups'][number];
type ExecutiveDecisionHeader = {
  evidencePackageStatus: string;
  evidenceDetail: string;
  evidenceTone?: ProgramReviewTone;
  realizationPosture: string;
  realizationDetail: string;
  realizationTone?: ProgramReviewTone;
  recommendation: string;
  nextProofTitle: string;
  nextProofQuestion: string;
};
type EvidenceMaturitySignal = {
  label: string;
  value: string | number;
  tone?: ProgramReviewTone;
};
type ExecutiveScanCard = {
  label: string;
  value: string | number;
  detail: string;
  tone?: ProgramReviewTone;
};
type ExecutiveOutcomeFocus = {
  name: string;
  detail: string;
  readinessLabel: string;
  tone?: ProgramReviewTone;
};
type ExecutiveAttentionItem = {
  title: string;
  context: string;
  cue: string;
  tone?: ProgramReviewTone;
};
type ProgramValueCaptureMetric = {
  label: string;
  value: string | number;
  detail: string;
  tone?: ProgramReviewTone;
};
type ProgramBriefValueItem = {
  id: string;
  initiativeId?: string;
  title: string;
  dateLabel: string;
  timingStatusLabel: string;
  initiativeName: string;
  businessValue: string;
  metricLabel: string;
  metricCueLabel: string;
  valueScoreLabel: string;
  statusLabel: string;
  attention?: string;
  tone?: ProgramReviewTone;
};
type ProgramValueJourneyPhase = 'recent' | 'nearTerm' | 'upcoming';
type ProgramValueJourneyItem = ProgramBriefValueItem & {
  cueLabel: 'KPI / Metric' | 'Value score';
  cueValue: string;
};
type ProgramValueJourneyColumn = {
  key: ProgramValueJourneyPhase;
  eyebrow: string;
  title: string;
  summary: string;
  emptyCopy: string;
  items: ProgramValueJourneyItem[];
};
type ProgramValueJourneyCandidate = {
  marker: TimelineMarker;
  initiative?: TimelineInitiative;
};
type ProgramLeadershipFocusKind =
  | 'decision'
  | 'watch'
  | 'sourceProof'
  | 'missingLink'
  | 'upcoming';
type ProgramLeadershipFocusItem = {
  id: string;
  kind: ProgramLeadershipFocusKind;
  label: string;
  title: string;
  detail: string;
  context: string;
  action?: {
    label: string;
    routerLink: string;
    queryParams: Record<string, string>;
  };
  tone?: ProgramReviewTone;
};
type ProgramEngineeringReadinessCue = {
  headline: string;
  detail: string;
  initiativeCount: number;
  proofPointCount: number;
  metricGapCount: number;
  evidenceGapCount: number;
  topicLabel: string;
  metricGapSummary: string;
  evidenceGapSummary: string;
  nextProofStep: string;
  tone?: ProgramReviewTone;
};
type ProgramBriefInitiative = {
  id: string;
  title: string;
  valueStory: string;
  recentCount: number;
  upcomingCount: number;
  metricLabel: string;
  statusLabel: string;
  tone?: ProgramReviewTone;
};
type ProgramBriefMetric = {
  id: string;
  label: string;
  linkedValueItems: number;
  recentCount: number;
  upcomingCount: number;
  summary: string;
  tone?: ProgramReviewTone;
};
type InitiativeValueCaptureStatus = {
  label: string;
  detail: string;
  tone?: ProgramReviewTone;
};
type WorkstreamComparison = {
  proofStatement: string;
  statusLabel: string;
  statusTone?: ProgramReviewTone;
  evidenceLabel: string;
  evidenceTone?: ProgramReviewTone;
  nextProofTitle: string;
  nextProofQuestion: string;
  outcomesLabel: string;
  outcomesDetail: string;
  quietMetrics: InitiativeProofMetric[];
};
type InitiativeHierarchyRow = {
  initiative: TimelineInitiative;
  depth: number;
  childCount: number;
  directParentId: string | null;
};
type BlockedChildCandidate = {
  initiative: TimelineInitiative;
  parent?: TimelineInitiative;
};
type HierarchyConfirmationState = {
  title: string;
  message: string;
  confirmLabel: string;
};
const FORECAST_REALIZATION_STATUSES = new Set([
  'hypothesized',
  'planned',
  'forecasted',
  'in_progress',
]);
const ACTUAL_REALIZATION_STATUSES = new Set(['partially_realized', 'realized', 'validated']);
const PROGRAM_BRIEF_FINANCE_PRIORITY: Record<FinanceConfidenceState, number> = {
  needsEvidence: 0,
  needsValidation: 1,
  forecastHypothesis: 2,
  operationallyEvidenced: 3,
  financeReviewedForecast: 4,
  financiallyValidated: 5,
  doNotClaimYet: 6,
  notFinancialOperationalOnly: 7,
};

@Component({
  selector: 'ivt-program-detail',
  imports: [
    FormsModule,
    RouterLink,
    ValueEntryDrawerComponent,
    ProgramProofPointRowComponent,
    ExecutiveBriefComponent,
    ExecutiveAttentionQueueComponent,
    LeadershipDecisionLedgerComponent,
    ManufacturingValueChainSummaryComponent,
    ValueTimingStoryComponent,
  ],
  template: `
    <main
      class="program-detail-workspace"
      [class.program-brief-capture-mode]="programBriefCaptureMode()"
    >
      @if (detail(); as data) {
        @if (programBriefCaptureMode()) {
          <section class="program-brief-capture" aria-label="Program brief capture artifact">
            <header class="program-brief-header">
              <div>
                <p class="eyebrow">Program brief</p>
                <h1>{{ data.program.name }}</h1>
                <p class="program-brief-scope">
                  {{ areaName(data.program.businessAreaId) }}
                  <span>/</span>
                  {{ dateRange(data.program.startDate, data.program.endDate) }}
                  <span>/</span>
                  Owner {{ data.program.ownerName || 'Owner needed' }}
                  <span>/</span>
                  Sponsor {{ data.program.sponsorName || 'Sponsor needed' }}
                </p>
              </div>
              <span class="status-badge" [attr.data-status]="data.program.status ?? 'planned'">
                {{ statusLabel(data.program.status) }}
              </span>
            </header>

            <section class="program-brief-thesis">
              <p class="eyebrow">Value thesis</p>
              <h2>{{ data.program.objective || data.program.description }}</h2>
              <p>{{ primaryProgramValueStatement(data) }}</p>
            </section>

            @if (executiveDecisionHeader(data); as decision) {
              <section class="program-brief-posture" aria-label="Proof and decision posture">
                <article [attr.data-tone]="decision.evidenceTone ?? 'neutral'">
                  <span>Proof / readiness posture</span>
                  <strong>{{ decision.evidencePackageStatus }}</strong>
                  <p>{{ decision.evidenceDetail }}</p>
                </article>
                <article [attr.data-tone]="decision.realizationTone ?? 'neutral'">
                  <span>Realization posture</span>
                  <strong>{{ decision.realizationPosture }}</strong>
                  <p>{{ decision.realizationDetail }}</p>
                </article>
                <article class="program-brief-wide">
                  <span>Leadership recommendation</span>
                  <strong>{{ decision.recommendation }}</strong>
                </article>
                <article
                  class="program-brief-wide"
                  [attr.data-tone]="decision.evidenceTone ?? 'neutral'"
                >
                  <span>Next proof question</span>
                  <strong>{{ decision.nextProofTitle }}</strong>
                  <p>{{ decision.nextProofQuestion }}</p>
                </article>
              </section>
            }

            <section class="program-brief-section" aria-label="Strongest supported outcomes">
              <div class="program-brief-section-header">
                <p class="eyebrow">Strongest supported outcomes</p>
                <h2>What this program can credibly brief</h2>
                <p>{{ executiveScanNarrative(data) }}</p>
              </div>
              <div class="program-brief-outcome-grid">
                @for (outcome of executiveOutcomeFocus(data); track outcome.name) {
                  <article [attr.data-tone]="outcome.tone ?? 'neutral'">
                    <span>{{ outcome.readinessLabel }}</span>
                    <strong>{{ outcome.name }}</strong>
                    <p>{{ outcome.detail }}</p>
                  </article>
                }
                @if (!executiveOutcomeFocus(data).length) {
                  <article data-tone="attention">
                    <span>Missing value link</span>
                    <strong>Supported outcomes not linked yet</strong>
                    <p>
                      Add supported outcome links before this program is used in an executive brief.
                    </p>
                  </article>
                }
              </div>
            </section>

            <section class="program-brief-section" aria-label="Proof and forecast caveats">
              <div class="program-brief-section-header">
                <p class="eyebrow">Proof, forecast, and review caveats</p>
                <h2>Briefing guardrails</h2>
              </div>
              <div class="program-brief-status-grid">
                @for (card of executiveScanCards(data); track card.label) {
                  <article [attr.data-tone]="card.tone ?? 'neutral'">
                    <span>{{ card.label }}</span>
                    <strong>{{ card.value }}</strong>
                    <p>{{ card.detail }}</p>
                  </article>
                }
              </div>
              <ul class="program-brief-caveats">
                @for (caveat of programBriefCaveats(data); track caveat) {
                  <li>{{ caveat }}</li>
                }
              </ul>
            </section>
          </section>
        } @else {
          <section class="program-value-brief" aria-label="Program Value Brief">
            <header class="program-value-brief-header">
              <div class="program-value-brief-title">
                <a routerLink="/programs" class="program-back-link">Programs</a>
                <p class="eyebrow">Program Value Brief</p>
                <h1>{{ data.program.name }}</h1>
                <p class="program-brief-story">{{ programExecutiveValueStory(data) }}</p>
                <div class="program-brief-meta" aria-label="Program briefing context">
                  <span>
                    Business area
                    <strong>{{ areaName(data.program.businessAreaId) }}</strong>
                  </span>
                  <span>
                    Executive status
                    <strong>{{ programExecutiveStatus(data) }}</strong>
                  </span>
                  <span>
                    Portfolio hierarchy
                    <strong>Program > Initiative > Value Item > KPI / Metric</strong>
                  </span>
                </div>
                @if (programHealth(data); as health) {
                  <p
                    class="program-brief-status-note"
                    [attr.data-tone]="programExecutiveStatusTone(data)"
                  >
                    {{ health.explanation }}
                  </p>
                }
              </div>
              <div class="program-brief-secondary-actions" aria-label="Contributor actions">
                <button type="button" class="secondary-action subtle" (click)="openEditor()">
                  Edit Program
                </button>
                <button
                  type="button"
                  class="secondary-action subtle"
                  (click)="openCreateInitiative()"
                >
                  Add Initiative
                </button>
                <button type="button" class="secondary-action" (click)="openValueDrawer()">
                  Add Value Item
                </button>
              </div>
            </header>

            <section class="program-value-journey" aria-label="Program Value Journey">
              <header class="program-value-journey-header">
                <div>
                  <p class="eyebrow">Program Value Journey</p>
                  <h2>Recent, near-term, and upcoming value progression</h2>
                </div>
                <p>
                  Compact view of how this Program is turning Initiatives into Value Items tied to
                  KPI / Metric outcomes.
                </p>
              </header>
              <div class="program-value-journey-lanes">
                @for (lane of programValueJourney(data); track lane.key) {
                  <article class="program-value-journey-lane" [attr.data-phase]="lane.key">
                    <div class="program-value-journey-lane-header">
                      <span>{{ lane.eyebrow }}</span>
                      <strong>{{ lane.title }}</strong>
                      <small>{{ lane.summary }}</small>
                    </div>
                    <div class="program-value-journey-items">
                      @for (item of lane.items; track item.id) {
                        <button
                          type="button"
                          class="program-value-journey-card"
                          [attr.data-tone]="item.tone ?? 'neutral'"
                          (click)="openValueEditDrawer(item.id)"
                        >
                          <span class="program-value-journey-date">{{
                            item.timingStatusLabel
                          }}</span>
                          <strong>{{ item.title }}</strong>
                          <span class="program-value-journey-initiative">
                            {{ item.initiativeName }}
                          </span>
                          <small>{{ item.cueLabel }}: {{ item.cueValue }}</small>
                          <span class="program-value-journey-status">{{ item.statusLabel }}</span>
                        </button>
                      } @empty {
                        <p class="program-empty-copy">{{ lane.emptyCopy }}</p>
                      }
                    </div>
                  </article>
                }
              </div>
            </section>

            @if (programEngineeringReadinessCue(data); as engineeringCue) {
              <section
                class="program-engineering-proof-cue"
                aria-label="Manufacturing engineering proof check"
                [attr.data-tone]="engineeringCue.tone ?? 'attention'"
              >
                <header class="program-engineering-proof-cue-header">
                  <div>
                    <p class="eyebrow">Manufacturing engineering proof</p>
                    <h2>{{ engineeringCue.headline }}</h2>
                  </div>
                  <p>{{ engineeringCue.detail }}</p>
                </header>
                <div class="program-engineering-proof-cue-grid">
                  <article>
                    <span>Initiatives</span>
                    <strong>{{ engineeringCue.initiativeCount }}</strong>
                    <small>engineering-readiness workstreams</small>
                  </article>
                  <article>
                    <span>KPI / Metric gaps</span>
                    <strong>{{ engineeringCue.metricGapCount }}</strong>
                    <small>{{ engineeringCue.metricGapSummary }}</small>
                  </article>
                  <article>
                    <span>Proof to refresh</span>
                    <strong>{{ engineeringCue.evidenceGapCount }}</strong>
                    <small>{{ engineeringCue.evidenceGapSummary }}</small>
                  </article>
                  <article>
                    <span>Top topics</span>
                    <strong>{{ engineeringCue.topicLabel }}</strong>
                    <small>{{ engineeringCue.nextProofStep }}</small>
                  </article>
                </div>
              </section>
            }

            <section class="program-leadership-focus" aria-label="Leadership focus">
              <header class="program-leadership-focus-header">
                <div>
                  <p class="eyebrow">Leadership focus</p>
                  <h2>What leaders should do next</h2>
                </div>
                <p>
                  The few Program decisions, watch items, or value-link gaps that affect the next
                  executive briefing.
                </p>
              </header>
              <div class="program-leadership-focus-list">
                @for (item of programLeadershipFocusItems(data); track item.id) {
                  <article [attr.data-tone]="item.tone ?? 'neutral'" [attr.data-kind]="item.kind">
                    <span>{{ item.label }}</span>
                    <strong>{{ item.title }}</strong>
                    <p>{{ item.detail }}</p>
                    <small>{{ item.context }}</small>
                    @if (item.action; as action) {
                      <a
                        class="secondary-action compact-action"
                        [routerLink]="action.routerLink"
                        [queryParams]="action.queryParams"
                      >
                        {{ action.label }}
                      </a>
                    }
                  </article>
                } @empty {
                  <p class="program-leadership-focus-empty">
                    No leadership decision needed for this Program.
                  </p>
                }
              </div>
            </section>

            <div class="program-value-brief-grid">
              <section class="program-brief-panel" aria-label="Recent Value Items">
                <div class="program-brief-panel-header">
                  <p class="eyebrow">Recent Value Items</p>
                  <h2>What value landed recently</h2>
                  <a
                    class="secondary-action compact-action"
                    routerLink="/value-stories"
                    [queryParams]="programValueItemsQuery(data, 'recent')"
                  >
                    Open recent Value Items
                  </a>
                </div>
                <div class="program-brief-value-list">
                  @for (item of programBriefValueItems(data, 'recent'); track item.id) {
                    <button
                      type="button"
                      class="program-brief-value-card"
                      [attr.data-tone]="item.tone ?? 'neutral'"
                      (click)="openValueEditDrawer(item.id)"
                    >
                      <span class="program-brief-value-timing">{{ item.timingStatusLabel }}</span>
                      <strong>{{ item.title }}</strong>
                      <p>{{ item.businessValue }}</p>
                      <div class="program-brief-value-cues">
                        <small>Initiative: {{ item.initiativeName }}</small>
                        <small>KPI / Metric: {{ item.metricCueLabel }}</small>
                        <small class="program-brief-value-score">{{ item.valueScoreLabel }}</small>
                      </div>
                      @if (item.attention) {
                        <em>{{ item.attention }}</em>
                      }
                    </button>
                  } @empty {
                    <div class="program-empty-copy">
                      <strong>{{ briefingEmptyState('programNoRecentValue').title }}</strong>
                      <p>{{ briefingEmptyStateDescription('programNoRecentValue') }}</p>
                      <button type="button" class="link-action" (click)="openValueDrawer()">
                        Add Value Item
                      </button>
                    </div>
                  }
                </div>
              </section>

              <section class="program-brief-panel" aria-label="Upcoming Value Items">
                <div class="program-brief-panel-header">
                  <p class="eyebrow">Upcoming Value Items</p>
                  <h2>What value is coming next</h2>
                  <a
                    class="secondary-action compact-action"
                    routerLink="/value-stories"
                    [queryParams]="programValueItemsQuery(data, 'upcoming')"
                  >
                    Open upcoming Value Items
                  </a>
                </div>
                <div class="program-brief-value-list">
                  @for (item of programBriefValueItems(data, 'upcoming'); track item.id) {
                    <button
                      type="button"
                      class="program-brief-value-card"
                      [attr.data-tone]="item.tone ?? 'neutral'"
                      (click)="openValueEditDrawer(item.id)"
                    >
                      <span class="program-brief-value-timing">{{ item.timingStatusLabel }}</span>
                      <strong>{{ item.title }}</strong>
                      <p>{{ item.businessValue }}</p>
                      <div class="program-brief-value-cues">
                        <small>Initiative: {{ item.initiativeName }}</small>
                        <small>KPI / Metric: {{ item.metricCueLabel }}</small>
                        <small class="program-brief-value-score">{{ item.valueScoreLabel }}</small>
                      </div>
                      @if (item.attention) {
                        <em>{{ item.attention }}</em>
                      }
                    </button>
                  } @empty {
                    <div class="program-empty-copy">
                      <strong>{{ briefingEmptyState('programNoUpcomingValue').title }}</strong>
                      <p>{{ briefingEmptyStateDescription('programNoUpcomingValue') }}</p>
                      <button type="button" class="link-action" (click)="openValueDrawer()">
                        Add Value Item
                      </button>
                    </div>
                  }
                </div>
              </section>

              <section
                class="program-brief-panel program-brief-initiative-panel"
                aria-label="Initiatives driving program value"
              >
                <div class="program-brief-panel-header">
                  <p class="eyebrow">Initiatives</p>
                  <h2>Which workstreams are driving value</h2>
                </div>
                <div class="program-brief-initiative-list">
                  @for (initiative of programBriefInitiatives(data); track initiative.id) {
                    <article [attr.data-tone]="initiative.tone ?? 'neutral'">
                      <div>
                        <strong>{{ initiative.title }}</strong>
                        <p>{{ initiative.valueStory }}</p>
                      </div>
                      <dl>
                        <div>
                          <dt>Recent</dt>
                          <dd>{{ initiative.recentCount }}</dd>
                        </div>
                        <div>
                          <dt>Upcoming</dt>
                          <dd>{{ initiative.upcomingCount }}</dd>
                        </div>
                      </dl>
                      <small>KPI / Metric: {{ initiative.metricLabel }}</small>
                      <span>{{ initiative.statusLabel }}</span>
                    </article>
                  } @empty {
                    <div class="program-empty-copy">
                      <strong>No Initiatives mapped yet</strong>
                      <p>
                        This Program needs at least one Initiative before leaders can see how
                        roadmap work becomes Value Items and KPI / Metric movement. Next: Add an
                        Initiative.
                      </p>
                    </div>
                  }
                </div>
              </section>

              <section class="program-brief-panel" aria-label="KPI and Metric impact summary">
                <div class="program-brief-panel-header">
                  <p class="eyebrow">KPI / Metric Impact</p>
                  <h2>Which operational measures are influenced</h2>
                </div>
                <div class="program-brief-metric-list">
                  @for (metric of programBriefMetrics(data); track metric.id) {
                    <article [attr.data-tone]="metric.tone ?? 'neutral'">
                      <span>
                        {{ metric.linkedValueItems }} linked Value Item{{
                          metric.linkedValueItems === 1 ? '' : 's'
                        }}
                      </span>
                      <strong>{{ metric.label }}</strong>
                      <p>{{ metric.summary }}</p>
                      <small>
                        {{ metric.recentCount }} recent / {{ metric.upcomingCount }} upcoming
                      </small>
                    </article>
                  } @empty {
                    <p class="program-empty-copy">
                      Link Value Items to KPI / Metric signals before briefing metric impact.
                    </p>
                  }
                </div>
              </section>
            </div>
          </section>

          <details
            class="program-support-workbench program-progressive-disclosure"
            aria-label="Contributor workbench"
          >
            <summary>
              <span>Contributor workbench: source proof and value link support</span>
              <strong>Open validation support, contributor detail, and briefing readiness checks</strong>
              <small>
                Preserves source proof, value-link support, validation, and editing workflows away
                from the executive first read.
              </small>
            </summary>
            <div class="program-support-workbench-content">
              <section class="program-detail-hero executive-decision-hero">
                <div class="program-decision-intro">
                  <div class="program-title-row">
                    <a routerLink="/programs" class="program-back-link">Programs</a>
                    <span
                      class="status-badge"
                      [attr.data-status]="data.program.status ?? 'planned'"
                    >
                      {{ statusLabel(data.program.status) }}
                    </span>
                    @if (programHealth(data); as health) {
                      <span
                        class="program-health-badge"
                        [attr.data-health]="health.tone"
                        [title]="health.explanation"
                      >
                        {{ health.label }}
                      </span>
                    }
                  </div>
                  <p class="eyebrow">{{ areaName(data.program.businessAreaId) }}</p>
                  <h1>{{ data.program.name }}</h1>
                  <p class="program-objective">
                    {{ data.program.objective || data.program.description }}
                  </p>
                  <p class="program-value-statement">{{ primaryProgramValueStatement(data) }}</p>
                  <p class="executive-context-line">
                    Owner <strong>{{ data.program.ownerName || 'Assign owner' }}</strong>
                    <span>/</span>
                    Sponsor <strong>{{ data.program.sponsorName || 'Assign sponsor' }}</strong>
                    <span>/</span>
                    {{ dateRange(data.program.startDate, data.program.endDate) }}
                    <span>/</span>
                    {{ data.program.strategicTheme || 'Value story' }}
                  </p>
                  <div class="program-hero-quick-actions" aria-label="Program value actions">
                    <button
                      type="button"
                      class="secondary-action subtle"
                      (click)="copyProgramBrief(data)"
                    >
                      Copy brief
                    </button>
                    <button type="button" class="secondary-action" (click)="openValueDrawer()">
                      Add proof point
                    </button>
                    <button
                      type="button"
                      class="secondary-action subtle"
                      (click)="openCreateInitiative()"
                    >
                      Add workstream
                    </button>
                  </div>
                  @if (copyNotice()) {
                    <p class="program-copy-feedback">{{ copyNotice() }}</p>
                  }
                </div>

                @if (executiveDecisionHeader(data); as decision) {
                  <aside class="executive-decision-panel" aria-label="Executive decision header">
                    <div class="program-detail-actions executive-actions">
                      <details class="program-action-menu">
                        <summary>Manage</summary>
                        <div class="program-action-menu-panel">
                          <a
                            class="capture-brief-action"
                            [routerLink]="['/programs', data.program.id]"
                            [queryParams]="{ programBrief: 'capture' }"
                            queryParamsHandling="merge"
                            [preserveFragment]="true"
                          >
                            Capture program brief
                          </a>
                          <button type="button" (click)="openValueDrawer()">
                            Add proof point to program
                          </button>
                          <button type="button" (click)="openCreateInitiative()">
                            Add workstream
                          </button>
                          <a
                            routerLink="/timeline"
                            [queryParams]="programTimelineQuery(data)"
                          >
                            Open roadmap
                          </a>
                          <a
                            routerLink="/value-stories"
                            [queryParams]="programValueItemsQuery(data)"
                          >
                            Open Value Items
                          </a>
                          <a
                            routerLink="/presentation/timeline"
                            [queryParams]="programTimelineQuery(data)"
                          >
                            Briefing view
                          </a>
                          <button type="button" (click)="openEditor()">Edit program framing</button>
                        </div>
                      </details>
                    </div>
                    <div class="program-primary-metric-grid" aria-label="Primary program metrics">
                      @for (card of primaryProgramMetrics(data); track card.label) {
                        <article [attr.data-tone]="card.tone ?? 'neutral'">
                          <span>{{ card.label }}</span>
                          <strong>{{ card.value }}</strong>
                          <p>{{ card.detail }}</p>
                        </article>
                      }
                    </div>
                    <div class="leadership-recommendation">
                      <span>Leadership recommendation</span>
                      <strong>{{ decision.recommendation }}</strong>
                    </div>
                    @if (programHealth(data); as health) {
                      <div class="program-health-summary" [attr.data-health]="health.tone">
                        <span>Program health</span>
                        <strong>{{ health.label }}</strong>
                        <p>{{ health.reason }}</p>
                      </div>
                    }
                    <div class="next-proof-question">
                      <span>Next proof question</span>
                      <strong>{{ decision.nextProofTitle }}</strong>
                      <p>{{ decision.nextProofQuestion }}</p>
                    </div>
                  </aside>
                }
              </section>

              <ivt-executive-brief [brief]="programSoWhatBrief(data)"></ivt-executive-brief>
              <ivt-value-timing-story
                [story]="valueTimingStory()"
                title="Recent value delivered vs coming next"
                eyebrow="Program value path"
              ></ivt-value-timing-story>
              <ivt-manufacturing-value-chain-summary
                [markers]="programValueChainMarkers(data)"
                summary="Groups this program's proof points by manufacturing operating area while keeping the program, initiative, and value-item hierarchy intact."
              ></ivt-manufacturing-value-chain-summary>
              <ivt-leadership-decision-ledger
                [decisions]="programLeadershipDecisionLedger(data)"
                summary="Keeps the next program decisions tied to proof points, readiness posture, and the current review window."
              ></ivt-leadership-decision-ledger>
              <ivt-executive-attention-queue
                [items]="programExecutiveAttentionQueue(data)"
                eyebrow="Program attention"
                title="Value stories needing proof"
                summary="Shows only the top program value stories needing source proof, forecast confirmation, blocker resolution, or first Value Item capture before briefing."
              ></ivt-executive-attention-queue>

              <section class="program-executive-scan" aria-label="Executive value scan">
                <div class="executive-scan-story">
                  <p class="eyebrow">Executive scan</p>
                  <h2>Value thesis, proof posture, and next decision</h2>
                  <p>{{ executiveScanNarrative(data) }}</p>
                  @if (executiveOutcomeFocus(data); as outcomes) {
                    <div class="scan-outcome-list" aria-label="Strongest supported outcomes">
                      @for (outcome of outcomes; track outcome.name) {
                        <article [attr.data-tone]="outcome.tone ?? 'neutral'">
                          <span>{{ outcome.readinessLabel }}</span>
                          <strong>{{ outcome.name }}</strong>
                          <p>{{ outcome.detail }}</p>
                        </article>
                      }
                      @if (!outcomes.length) {
                        <article data-tone="attention">
                          <span>Missing value link</span>
                          <strong>Supported outcomes not linked yet</strong>
                          <p>
                            Add or accept supported outcome links before this program is used in an
                            executive brief.
                          </p>
                        </article>
                      }
                    </div>
                  }
                </div>

                <div class="program-first-read-panel" aria-label="Timeline and attention snapshot">
                  <div class="program-snapshot-panel">
                    <div>
                      <p class="eyebrow">Timeline / value snapshot</p>
                      <h2>Near-term proof path</h2>
                      <p>
                        The snapshot keeps the Program -> Initiative -> Incremental Value Item path
                        visible before detailed filters and ledgers.
                      </p>
                    </div>
                    @if (programMiniRoadmapRows(data).length) {
                      <div class="program-mini-roadmap compact" aria-label="Program mini roadmap">
                        <div class="mini-roadmap-months">
                          @for (month of programMiniRoadmapMonths(data); track month) {
                            <span>{{ month }}</span>
                          }
                        </div>
                        @for (row of programMiniRoadmapRows(data); track row.id) {
                          <button
                            type="button"
                            class="mini-roadmap-row"
                            [attr.data-tone]="row.tone"
                            [style.--bar-start]="row.startPercent + '%'"
                            [style.--bar-width]="row.widthPercent + '%'"
                            [style.--proof-left]="row.proofPercent + '%'"
                            (click)="
                              row.proofId
                                ? openValueEditDrawer(row.proofId)
                                : openValueDrawer(row.id)
                            "
                          >
                            <span>{{ row.title }}</span>
                            <i></i>
                            <strong>{{ row.proofLabel }}</strong>
                          </button>
                        }
                      </div>
                    } @else {
                      <p class="program-empty-copy">
                        Add initiatives and incremental value items to show how program value lands
                        over time.
                      </p>
                    }
                  </div>

                  <div class="executive-attention-panel" aria-label="Top sponsor attention item">
                    <span>Top attention item</span>
                    @if (topExecutiveAttentionItem(data); as item) {
                      <article [attr.data-tone]="item.tone ?? 'neutral'">
                        <strong>{{ item.title }}</strong>
                        <p>{{ item.context }}</p>
                        <small>{{ item.cue }}</small>
                      </article>
                    } @else {
                      <article>
                        <strong>No sponsor attention is blocking this value story</strong>
                        <p>
                          Current proof posture can move through the normal value review cadence.
                        </p>
                        <small>{{ programReviewCue(data).headline }}</small>
                      </article>
                    }
                  </div>
                </div>
              </section>

              <details
                class="program-value-capture-strip program-progressive-disclosure"
                aria-label="Program value capture status"
              >
                <summary>
                  <span>Contributor proof capture</span>
                  <strong>Open proof coverage, gaps, and add actions</strong>
                  <small
                    >Available for 10-minute drill-in without crowding the executive read.</small
                  >
                </summary>
                <div class="value-capture-strip-intro">
                  <div>
                    <p class="eyebrow">Contributor value capture</p>
                    <h2>Where the program value story is complete or still needs proof</h2>
                    <p>
                      Scan which workstreams have an Incremental Value Item attached, where the
                      story is still Forecast, and where a proof gap needs to close before briefing.
                    </p>
                  </div>
                  <div class="value-capture-actions" aria-label="Program value capture actions">
                    <button type="button" class="primary-action" (click)="openValueDrawer()">
                      Add proof point to program
                    </button>
                    @if (valueCaptureFocusInitiative(data); as focusInitiative) {
                      <button
                        type="button"
                        class="secondary-action"
                        (click)="openValueDrawer(focusInitiative.id)"
                      >
                        Add proof point to selected initiative
                      </button>
                    }
                    <button
                      type="button"
                      class="secondary-action"
                      (click)="reviewValueCaptureGaps()"
                    >
                      Review gaps
                    </button>
                  </div>
                </div>
                <div class="value-capture-metric-grid">
                  @for (metric of programValueCaptureMetrics(data); track metric.label) {
                    <article [attr.data-tone]="metric.tone ?? 'neutral'">
                      <span>{{ metric.label }}</span>
                      <strong>{{ metric.value }}</strong>
                      <p>{{ metric.detail }}</p>
                    </article>
                  }
                </div>
              </details>

              @if (trendFocusActive()) {
                <section
                  id="trend-source"
                  class="program-trend-source-panel"
                  [class.trend-source-unmatched]="!trendFocusContext().hasMatchedProof"
                  tabindex="-1"
                  aria-label="Metric trend source context"
                >
                  @if (trendFocusContext(); as context) {
                    <div class="trend-source-intro">
                      <p class="eyebrow">Metric trend source</p>
                      <h2>{{ context.heading }}</h2>
                      <p class="program-empty-copy">{{ context.narrative }}</p>
                      <p class="program-empty-copy">
                        Portfolio > Program > Initiative > Value Item > KPI / Metric
                      </p>
                    </div>
                    <div class="trend-source-snapshot" aria-label="Metric trend source summary">
                      <article>
                        <span>Linked proof points</span>
                        <strong>{{ context.valueItemCount }}</strong>
                        <small>{{ context.valueItemCue }}</small>
                      </article>
                      <article>
                        <span>Source proof links</span>
                        <strong>{{ context.evidenceCount }}</strong>
                        <small>{{ context.evidenceCue }}</small>
                      </article>
                      <article>
                        <span>Review posture</span>
                        <strong>{{ context.readinessLabel }}</strong>
                        <small>{{ context.evidencePostureLabel }}</small>
                      </article>
                    </div>
                  }
                  <div class="trend-source-list" aria-label="Proof points from the trend marker">
                    @for (row of trendFocusProofRows(); track row.valueItemId) {
                      <article>
                        <span>{{ row.dateLabel }} / {{ row.initiativeTitle }}</span>
                        <strong>{{ row.title }}</strong>
                        <p class="program-empty-copy">{{ row.evidenceSummary }}</p>
                        <small>{{ row.evidenceLabel }}</small>
                        <small>{{ row.readinessLabel }} / {{ row.evidencePostureLabel }}</small>
                        <button
                          type="button"
                          class="secondary-action"
                          (click)="openValueEditDrawer(row.valueItemId)"
                        >
                          Open proof point
                        </button>
                      </article>
                    } @empty {
                      <article data-tone="attention">
                        <span>Trend context</span>
                        <strong
                          >The trend source could not be matched to current proof records.</strong
                        >
                        <p class="program-empty-copy">
                          Review the source link or return to Metric Trends. This page will not show
                          proof rows unless they match the current program data.
                        </p>
                      </article>
                    }
                  </div>
                  @if (trendFocusContext(); as context) {
                    <div class="trend-source-actions" aria-label="Metric trend source next actions">
                      @if (context.hasMatchedProof) {
                        <a class="secondary-action" href="#program-value-proof">Review proof</a>
                      }
                      @if (context.primaryValueItemId; as primaryValueItemId) {
                        <button
                          type="button"
                          class="secondary-action"
                          (click)="openValueEditDrawer(primaryValueItemId)"
                        >
                          Open proof point
                        </button>
                      }
                      <a class="secondary-action" routerLink="/benefits/trends">
                        Back to Metric Trends
                      </a>
                      <button type="button" class="link-action" (click)="clearTrendFocus()">
                        Clear source context
                      </button>
                    </div>
                  }
                </section>
              }

              <details
                class="program-workbench-toolbar program-progressive-disclosure"
                aria-label="Program workspace controls"
              >
                <summary>
                  <span>Review controls</span>
                  <strong>
                    Showing {{ visibleProofPointCount() }} of {{ totalProofPointCount() }} value
                    proof points
                  </strong>
                  <small>Open search, timing, roadmap-state, and supported-outcome filters.</small>
                </summary>
                <div class="program-toolbar-row">
                  <div class="program-view-chips" aria-label="Quick program views">
                    <button
                      type="button"
                      [class.active]="timingFilter === 'all'"
                      (click)="setTimingFilter('all')"
                    >
                      All
                    </button>
                    <button
                      type="button"
                      [class.active]="timingFilter === 'recent'"
                      (click)="setTimingFilter('recent')"
                    >
                      Delivered
                    </button>
                    <button
                      type="button"
                      [class.active]="timingFilter === 'upcoming'"
                      (click)="setTimingFilter('upcoming')"
                    >
                      Upcoming
                    </button>
                    <button
                      type="button"
                      [class.active]="timingFilter === 'at_risk'"
                      (click)="setTimingFilter('at_risk')"
                    >
                      Needs review
                    </button>
                  </div>
                  <div class="program-filter-state">
                    <p>
                      Showing {{ visibleProofPointCount() }} of {{ totalProofPointCount() }} value
                      proof points across {{ filteredInitiativeCount() }} workstreams.
                    </p>
                    @if (activeFilterChips().length) {
                      <div class="program-active-filters" aria-label="Active filters">
                        @for (chip of activeFilterChips(); track chip.label) {
                          <span>{{ chip.label }}: {{ chip.value }}</span>
                        }
                        <button type="button" class="link-action" (click)="clearRoadmapFilters()">
                          Clear filters
                        </button>
                      </div>
                    } @else {
                      <span class="program-scope-note">Full program story scope</span>
                    }
                  </div>
                </div>
                <div class="program-filter-controls">
                  <label class="program-filter-wide">
                    Search this program
                    <input
                      name="programDetailSearch"
                      type="search"
                      placeholder="Search workstreams, proof points, outcomes"
                      [ngModel]="roadmapSearchInput"
                      (ngModelChange)="setRoadmapSearch($event)"
                    />
                    @if (roadmapSearch.trim() || roadmapSearchInput.trim()) {
                      <button
                        type="button"
                        class="inline-clear-action"
                        (click)="clearRoadmapSearch()"
                      >
                        Clear search
                      </button>
                    }
                  </label>
                  <label>
                    Proof timing
                    <select name="proofTimingFilter" [(ngModel)]="timingFilter">
                      <option value="all">All value proof</option>
                      <option value="recent">Delivered recently</option>
                      <option value="upcoming">Upcoming</option>
                      <option value="at_risk">Needs review</option>
                    </select>
                  </label>
                  <label>
                    Initiative state
                    <select name="initiativeStatusFilter" [(ngModel)]="initiativeStatusFilter">
                      <option value="">All roadmap states</option>
                      @for (status of initiativeStatusOptions; track status) {
                        <option [value]="status">{{ statusLabel(status) }}</option>
                      }
                    </select>
                  </label>
                  <label>
                    Outcome measure
                    <select name="kpiFilter" [(ngModel)]="kpiFilter">
                      <option value="">All supported outcomes</option>
                      @for (kpi of data.kpiRollups; track kpi.kpiId) {
                        <option [value]="kpi.kpiId">{{ kpi.kpiName }}</option>
                      }
                    </select>
                  </label>
                  <button type="button" class="secondary-action" (click)="clearRoadmapFilters()">
                    Clear all
                  </button>
                </div>
                @if (creationNotice()) {
                  <p class="program-toolbar-notice">{{ creationNotice() }}</p>
                }
              </details>

              <section class="program-detail-grid">
                <div class="program-main-column">
                  <section id="program-value-proof" class="program-section roadmap-hero-section">
                    <div class="program-section-header">
                      <div>
                        <p class="eyebrow">Program value roadmap</p>
                        <h2>Workstreams, proof, and supported outcomes</h2>
                        <p>
                          Track what value has landed, what proof is coming next, and where the
                          evidence story needs review.
                        </p>
                      </div>
                      <span>{{ visibleProofPointCount() }} visible value proof points</span>
                    </div>
                    <div class="program-roadmap">
                      @for (initiative of filteredTopLevelInitiatives(); track initiative.id) {
                        @if (workstreamComparison(initiative); as comparison) {
                          <article class="initiative-briefing-card">
                            <div class="workstream-comparison-header">
                              <div class="workstream-proof-story">
                                <span class="initiative-type">Workstream</span>
                                <h3>{{ initiative.title }}</h3>
                                <p>{{ comparison.proofStatement }}</p>
                              </div>
                              <div class="workstream-status-line">
                                <span [attr.data-tone]="comparison.statusTone ?? 'neutral'">{{
                                  comparison.statusLabel
                                }}</span>
                                <span [attr.data-tone]="comparison.evidenceTone ?? 'neutral'">{{
                                  comparison.evidenceLabel
                                }}</span>
                                @if (initiativeValueCaptureStatus(initiative); as captureStatus) {
                                  <span [attr.data-tone]="captureStatus.tone ?? 'neutral'">{{
                                    captureStatus.label
                                  }}</span>
                                }
                              </div>
                              <details class="initiative-action-menu">
                                <summary>More</summary>
                                <div class="initiative-action-menu-panel">
                                  <button type="button" (click)="openValueDrawer(initiative.id)">
                                    Add proof point to selected initiative
                                  </button>
                                  <button
                                    type="button"
                                    (click)="openCreateInitiative(initiative.id)"
                                  >
                                    Add child phase
                                  </button>
                                  <button
                                    type="button"
                                    (click)="toggleHierarchyManager(initiative.id)"
                                  >
                                    {{
                                      isHierarchyManagerOpen(initiative.id)
                                        ? 'Hide structure tools'
                                        : 'Manage structure'
                                    }}
                                  </button>
                                </div>
                              </details>
                            </div>
                            <div class="workstream-metric-row">
                              @for (item of comparison.quietMetrics; track item.label) {
                                <span>{{ item.value }} {{ item.label }}</span>
                              }
                              <span>{{ comparison.outcomesLabel }}</span>
                            </div>
                            <p class="workstream-so-what">
                              <strong>Why it matters:</strong>
                              {{ comparison.nextProofQuestion }}
                            </p>
                            @if (initiativeNeedsFirstValueItem(initiative)) {
                              <div class="first-value-item-nudge">
                                <p>
                                  Add the first value item to show what business value lands over
                                  time.
                                </p>
                                <button
                                  type="button"
                                  class="secondary-action"
                                  (click)="openValueDrawer(initiative.id)"
                                >
                                  Add first value item
                                </button>
                              </div>
                            }
                            <div class="initiative-meta-line quiet">
                              <span>{{ statusLabel(initiative.status) }}</span>
                              <span>{{ typeLabel(initiative.initiativeType) }}</span>
                              <span>{{ dateRange(initiative.startDate, initiative.endDate) }}</span>
                            </div>
                            @if (isHierarchyManagerOpen(initiative.id)) {
                              <section class="initiative-hierarchy-manager">
                                <div class="initiative-hierarchy-header">
                                  <div>
                                    <span class="initiative-type">Manage structure</span>
                                    <strong>Shape child initiatives</strong>
                                    <p>
                                      Link an existing initiative, create a new child phase, or
                                      cleanly remove outdated parent-child relationships.
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    class="secondary-action"
                                    (click)="openCreateInitiative(initiative.id)"
                                  >
                                    New child initiative
                                  </button>
                                </div>
                                <div class="initiative-link-row">
                                  <label>
                                    Link existing child
                                    <select
                                      name="hierarchyChildToAdd-{{ initiative.id }}"
                                      [(ngModel)]="hierarchyInitiativeToAdd"
                                    >
                                      <option value="">Choose initiative</option>
                                      @for (
                                        candidate of eligibleChildInitiatives(initiative);
                                        track candidate.id
                                      ) {
                                        <option [value]="candidate.id">
                                          {{ candidate.title }}
                                        </option>
                                      }
                                    </select>
                                  </label>
                                  <button
                                    type="button"
                                    class="secondary-action"
                                    [disabled]="hierarchyLinkSaving()"
                                    (click)="addExistingChild(initiative)"
                                  >
                                    Add child
                                  </button>
                                </div>
                                @if (hierarchyError()) {
                                  <p class="program-form-error">{{ hierarchyError() }}</p>
                                }
                                @if (blockedChildCandidates(initiative).length) {
                                  <div class="initiative-hierarchy-warning">
                                    <strong>Already attached elsewhere</strong>
                                    <p>
                                      These initiatives already belong to another parent and must be
                                      unlinked before they can be nested here.
                                    </p>
                                    <div class="program-chip-row hierarchy-chip-row">
                                      @for (
                                        candidate of blockedChildCandidates(initiative);
                                        track candidate.initiative.id
                                      ) {
                                        <button
                                          type="button"
                                          class="program-chip-action"
                                          (click)="toggleHierarchyManager(candidate.initiative.id)"
                                        >
                                          {{ candidate.initiative.title }} -
                                          {{ candidate.parent?.title ?? 'Linked elsewhere' }}
                                        </button>
                                      }
                                    </div>
                                  </div>
                                }
                              </section>
                            }
                            <div class="value-marker-list">
                              <p class="proof-points-label">Value proof</p>
                              @for (marker of filteredMarkers(initiative); track marker.id) {
                                <ivt-program-proof-point-row
                                  [row]="proofPointRow(marker, initiative)"
                                  [focused]="isTrendFocusedMarker(marker, initiative)"
                                  [searchQuery]="roadmapSearch"
                                  (edit)="openValueEditDrawer($event)"
                                ></ivt-program-proof-point-row>
                              }
                              @if (!filteredMarkers(initiative).length) {
                                <p class="program-empty-copy">
                                  {{ proofPointEmptyCopy(initiative) }}
                                </p>
                              }
                            </div>

                            @if (visibleChildHierarchyRows(initiative.id).length) {
                              <div class="child-initiative-stack">
                                @for (
                                  childRow of visibleChildHierarchyRows(initiative.id);
                                  track childRow.initiative.id
                                ) {
                                  @if (childRow.initiative; as child) {
                                    <div
                                      class="child-initiative-node"
                                      [style.--child-depth]="childRow.depth"
                                    >
                                      @if (workstreamComparison(child); as childComparison) {
                                        <article
                                          class="child-initiative-card"
                                          [class.has-children]="childRow.childCount > 0"
                                        >
                                          <div class="workstream-comparison-header compact">
                                            <div class="workstream-proof-story">
                                              <span class="initiative-type">{{
                                                childRow.depth === 1
                                                  ? 'Child initiative'
                                                  : 'Nested phase'
                                              }}</span>
                                              <h4>{{ child.title }}</h4>
                                              <p>{{ childComparison.proofStatement }}</p>
                                            </div>
                                            <div class="workstream-status-line compact">
                                              <span
                                                [attr.data-tone]="
                                                  childComparison.statusTone ?? 'neutral'
                                                "
                                                >{{ childComparison.statusLabel }}</span
                                              >
                                              <span
                                                [attr.data-tone]="
                                                  childComparison.evidenceTone ?? 'neutral'
                                                "
                                                >{{ childComparison.evidenceLabel }}</span
                                              >
                                              @if (
                                                initiativeValueCaptureStatus(child);
                                                as captureStatus
                                              ) {
                                                <span
                                                  [attr.data-tone]="captureStatus.tone ?? 'neutral'"
                                                  >{{ captureStatus.label }}</span
                                                >
                                              }
                                            </div>
                                            <details class="initiative-action-menu">
                                              <summary>More</summary>
                                              <div class="initiative-action-menu-panel">
                                                <button
                                                  type="button"
                                                  (click)="openValueDrawer(child.id)"
                                                >
                                                  Add proof point to selected initiative
                                                </button>
                                                <button
                                                  type="button"
                                                  (click)="openCreateInitiative(child.id)"
                                                >
                                                  Add child phase
                                                </button>
                                                <button
                                                  type="button"
                                                  (click)="toggleHierarchyManager(child.id)"
                                                >
                                                  {{
                                                    isHierarchyManagerOpen(child.id)
                                                      ? 'Hide structure tools'
                                                      : 'Manage structure'
                                                  }}
                                                </button>
                                                @if (parentForInitiative(child.id); as parent) {
                                                  <button
                                                    type="button"
                                                    class="danger"
                                                    (click)="
                                                      confirmRemoveChildRelation(parent, child)
                                                    "
                                                  >
                                                    Remove parent link
                                                  </button>
                                                }
                                              </div>
                                            </details>
                                          </div>
                                          <div class="workstream-metric-row compact">
                                            @for (
                                              item of childComparison.quietMetrics;
                                              track item.label
                                            ) {
                                              <span>{{ item.value }} {{ item.label }}</span>
                                            }
                                            <span>{{ childComparison.outcomesLabel }}</span>
                                          </div>
                                          <p class="workstream-so-what compact">
                                            <strong>Why it matters:</strong>
                                            {{ childComparison.nextProofQuestion }}
                                          </p>
                                          @if (initiativeNeedsFirstValueItem(child)) {
                                            <div class="first-value-item-nudge compact">
                                              <p>
                                                Add the first value item to show what business value
                                                lands over time.
                                              </p>
                                              <button
                                                type="button"
                                                class="secondary-action"
                                                (click)="openValueDrawer(child.id)"
                                              >
                                                Add first value item
                                              </button>
                                            </div>
                                          }
                                          <div class="initiative-meta-line quiet">
                                            <span>{{ statusLabel(child.status) }}</span>
                                            <span>{{ typeLabel(child.initiativeType) }}</span>
                                            <span>{{
                                              dateRange(child.startDate, child.endDate)
                                            }}</span>
                                            @if (childRow.childCount > 0) {
                                              <span
                                                >{{ childRow.childCount }} child phase{{
                                                  childRow.childCount === 1 ? '' : 's'
                                                }}</span
                                              >
                                            }
                                          </div>
                                          @if (isHierarchyManagerOpen(child.id)) {
                                            <section class="initiative-hierarchy-manager nested">
                                              <div class="initiative-hierarchy-header">
                                                <div>
                                                  <span class="initiative-type"
                                                    >Manage structure</span
                                                  >
                                                  <strong>Shape child initiatives</strong>
                                                  <p>
                                                    Use this nested phase as a parent, or unlink it
                                                    cleanly if the dependency no longer fits.
                                                  </p>
                                                </div>
                                                <button
                                                  type="button"
                                                  class="secondary-action"
                                                  (click)="openCreateInitiative(child.id)"
                                                >
                                                  New child initiative
                                                </button>
                                              </div>
                                              <div class="initiative-link-row">
                                                <label>
                                                  Link existing child
                                                  <select
                                                    name="hierarchyChildToAdd-{{ child.id }}"
                                                    [(ngModel)]="hierarchyInitiativeToAdd"
                                                  >
                                                    <option value="">Choose initiative</option>
                                                    @for (
                                                      candidate of eligibleChildInitiatives(child);
                                                      track candidate.id
                                                    ) {
                                                      <option [value]="candidate.id">
                                                        {{ candidate.title }}
                                                      </option>
                                                    }
                                                  </select>
                                                </label>
                                                <button
                                                  type="button"
                                                  class="secondary-action"
                                                  [disabled]="hierarchyLinkSaving()"
                                                  (click)="addExistingChild(child)"
                                                >
                                                  Add child
                                                </button>
                                              </div>
                                              @if (hierarchyError()) {
                                                <p class="program-form-error">
                                                  {{ hierarchyError() }}
                                                </p>
                                              }
                                              @if (blockedChildCandidates(child).length) {
                                                <div class="initiative-hierarchy-warning">
                                                  <strong>Already attached elsewhere</strong>
                                                  <p>
                                                    These initiatives already belong to another
                                                    parent and must be unlinked before they can be
                                                    nested here.
                                                  </p>
                                                  <div class="program-chip-row hierarchy-chip-row">
                                                    @for (
                                                      candidate of blockedChildCandidates(child);
                                                      track candidate.initiative.id
                                                    ) {
                                                      <button
                                                        type="button"
                                                        class="program-chip-action"
                                                        (click)="
                                                          toggleHierarchyManager(
                                                            candidate.initiative.id
                                                          )
                                                        "
                                                      >
                                                        {{ candidate.initiative.title }} -
                                                        {{
                                                          candidate.parent?.title ??
                                                            'Linked elsewhere'
                                                        }}
                                                      </button>
                                                    }
                                                  </div>
                                                </div>
                                              }
                                            </section>
                                          }
                                          <div class="value-marker-list compact">
                                            @for (
                                              marker of filteredMarkers(child);
                                              track marker.id
                                            ) {
                                              <ivt-program-proof-point-row
                                                [row]="proofPointRow(marker, child)"
                                                [focused]="isTrendFocusedMarker(marker, child)"
                                                [searchQuery]="roadmapSearch"
                                                (edit)="openValueEditDrawer($event)"
                                              ></ivt-program-proof-point-row>
                                            }
                                            @if (!filteredMarkers(child).length) {
                                              <p class="program-empty-copy">
                                                {{ proofPointEmptyCopy(child) }}
                                              </p>
                                            }
                                          </div>
                                        </article>
                                      }
                                    </div>
                                  }
                                }
                              </div>
                            }
                          </article>
                        }
                      }
                      @if (!filteredTopLevelInitiatives().length) {
                        <section class="program-empty-inline">
                          <h3>{{ filteredEmptyTitle() }}</h3>
                          <p>{{ filteredEmptyCopy() }}</p>
                          <button
                            type="button"
                            class="secondary-action"
                            (click)="clearRoadmapFilters()"
                          >
                            Clear filters
                          </button>
                        </section>
                      }
                    </div>
                  </section>

                  <details
                    class="program-section program-measures-section program-progressive-disclosure"
                  >
                    <summary>
                      <span>Briefing readiness drill-in</span>
                      <strong>{{ kpiScopeLabel(data) }}</strong>
                      <small
                        >Open validation support, source proof strength, and attribution
                        caveats.</small
                      >
                    </summary>
                    <div class="program-section-header">
                      <div>
                        <p class="eyebrow">Briefing readiness</p>
                        <h2>Validation Support Matrix</h2>
                        <p>
                          Scan benefit-story readiness, source proof strength, attribution caveat,
                          and the next step before this outcome is briefed.
                        </p>
                      </div>
                      <span>{{ kpiScopeLabel(data) }}</span>
                    </div>
                    @if (filteredKpiRollups(data).length) {
                      <div
                        class="outcome-evidence-matrix"
                        role="table"
                        aria-label="Outcome evidence matrix"
                      >
                        <div class="outcome-matrix-header" role="row">
                          <span role="columnheader">Supported outcome</span>
                          <span role="columnheader">Story readiness</span>
                          <span role="columnheader">Source proof strength</span>
                          <span role="columnheader">Attribution caveat</span>
                          <span role="columnheader">Next readiness step</span>
                          <span role="columnheader">Priority cue</span>
                        </div>
                        @for (kpi of filteredKpiRollups(data); track kpi.kpiId) {
                          <div class="outcome-matrix-row" role="row">
                            <div role="cell">
                              <strong>{{ operationalMetricValue(kpi) }}</strong>
                              <small>{{ operationalCapabilityLabel(kpi) }}</small>
                            </div>
                            <span role="cell">{{ operationalPrimaryKpiName(kpi) }}</span>
                            <span
                              role="cell"
                              class="matrix-status"
                              [attr.data-tone]="outcomeStoryReadinessTone(kpi)"
                            >
                              {{ outcomeStoryReadiness(kpi) }}
                            </span>
                            <span role="cell">{{ outcomeEvidenceStrength(kpi) }}</span>
                            <span role="cell">{{ outcomeAttributionCaveat(kpi) }}</span>
                            <span role="cell">{{ outcomeReadinessStep(kpi) }}</span>
                            <div role="cell">
                              <span
                                class="impact-pill"
                                [attr.data-tone]="impactTone(kpi.averageImpactScore)"
                              >
                                {{ prioritySignalLabel(kpi.averageImpactScore) }}
                              </span>
                            </div>
                          </div>
                        }
                      </div>
                    } @else {
                      <p class="program-empty-copy">
                        No supported business outcomes match this program-review lens.
                      </p>
                    }
                  </details>

                  <section class="program-section program-review-section">
                    @if (programValueReview(data); as review) {
                      <details class="program-review-disclosure">
                        <summary>
                          <span>Source proof and review support</span>
                          <strong>{{ review.summaryHeadline }}</strong>
                          <small>{{ review.summaryDetail }}</small>
                        </summary>
                        <div
                          class="program-value-review-strip"
                          aria-label="Source proof and review support detail"
                        >
                          <article
                            class="proof-maturity-card"
                            [attr.data-tone]="proofPackageTone(data) ?? 'neutral'"
                          >
                            <span>Briefing readiness</span>
                            <strong>{{ proofPackageStatus(data) }}</strong>
                            <p>{{ proofPackageReadinessLine(data) }}</p>
                          </article>
                          <div class="maturity-signal-grid">
                            @for (
                              signal of evidenceMaturitySignals(data, review);
                              track signal.label
                            ) {
                              <span [attr.data-tone]="signal.tone ?? 'neutral'">
                                <strong>{{ signal.value }}</strong>
                                {{ signal.label }}
                              </span>
                            }
                          </div>
                        </div>
                        @if (programOutcomeLedger(data); as ledger) {
                          @if (ledger.length) {
                            <div class="program-kpi-grid compact">
                              @for (row of ledger; track row.outcomeId) {
                                <article class="program-kpi-card outcome-ledger-card">
                                  <div class="program-kpi-card-header">
                                    <span>{{ row.systemOfRecord }}</span>
                                    <h3>{{ row.outcomeName }}</h3>
                                  </div>
                                  <p class="program-kpi-primary">{{ row.influencedByLabel }}</p>
                                  <div class="outcome-ledger-highlight">
                                    <span>
                                      <strong>{{ row.strongestEvidenceLabel }}</strong>
                                      strongest source proof
                                    </span>
                                    <span
                                      [attr.data-tone]="row.atRiskCount ? 'attention' : undefined"
                                    >
                                      <strong>{{ row.nextReviewLabel }}</strong>
                                      next review
                                    </span>
                                  </div>
                                  <p>
                                    {{ row.evidenceMix }} source proof /
                                    {{ row.attributionMix }} attribution /
                                    {{ row.realizationMix }} maturity
                                  </p>
                                  @if (row.attentionClaims.length) {
                                    <div class="outcome-attention-list">
                                      <span>Value links needing attention</span>
                                      @for (claim of row.attentionClaims; track claim) {
                                        <small>{{ claim }}</small>
                                      }
                                    </div>
                                  }
                                </article>
                              }
                            </div>
                          } @else {
                            <p class="program-empty-copy">
                              Link supported business outcomes from value proof to build the
                              source proof detail.
                            </p>
                          }
                        }
                      </details>
                    }
                  </section>
                </div>

                <aside class="program-sidebar">
                  <section class="program-section sidebar-briefing-panel">
                    <p class="eyebrow">Executive brief</p>
                    <strong>{{
                      data.program.objective || data.program.description || data.program.name
                    }}</strong>
                    <div class="owner-sponsor-list">
                      <span
                        >Owner <strong>{{ data.program.ownerName || 'Assign owner' }}</strong></span
                      >
                      <span
                        >Sponsor
                        <strong>{{ data.program.sponsorName || 'Assign sponsor' }}</strong></span
                      >
                      <span
                        >Theme
                        <strong>{{ data.program.strategicTheme || 'Value story' }}</strong></span
                      >
                    </div>
                  </section>
                  <section class="program-section">
                    <p class="eyebrow">Outcomes this program supports</p>
                    <div class="category-rollup-list">
                      @for (kpi of topKpiFocus(data); track kpi.kpiId) {
                        <div>
                          <span>{{ kpi.kpiName }}</span>
                          <strong>{{ kpi.relatedValueItemCount }}</strong>
                        </div>
                      }
                    </div>
                    @if (!topKpiFocus(data).length) {
                      <p class="program-empty-copy">
                        Add proof points to show which business outcomes this program supports.
                      </p>
                    }
                  </section>
                  <section class="program-section">
                    <p class="eyebrow">What changed</p>
                    @for (item of data.recentDeliveredValueItems.slice(0, 4); track item.id) {
                      <div class="proof-point">
                        <strong>{{ item.title }}</strong>
                        <span>{{ shortDate(item.startDate) }} | {{ item.valueCategoryName }}</span>
                      </div>
                    }
                    @if (!data.recentDeliveredValueItems.length) {
                      <p class="program-empty-copy">
                        No recent delivered value is visible in this story window.
                      </p>
                    }
                  </section>
                  <section class="program-section">
                    <p class="eyebrow">Coming next</p>
                    @for (item of data.upcomingValueItems.slice(0, 4); track item.id) {
                      <div class="proof-point">
                        <strong>{{ item.title }}</strong>
                        <span>{{ shortDate(item.startDate) }} | {{ item.valueCategoryName }}</span>
                      </div>
                    }
                    @if (!data.upcomingValueItems.length) {
                      <p class="program-empty-copy">
                        No upcoming proof points are visible in this story window.
                      </p>
                    }
                  </section>
                  <section class="program-section program-action-card compact-actions">
                    <details class="sidebar-action-disclosure">
                      <summary>Create / edit in this program</summary>
                      <div class="sidebar-shortcuts">
                        <button type="button" class="sidebar-shortcut" (click)="openValueDrawer()">
                          <strong>Add proof point</strong>
                          <span>Capture delivered or upcoming value</span>
                        </button>
                        <button
                          type="button"
                          class="sidebar-shortcut"
                          (click)="openCreateInitiative()"
                        >
                          <strong>Add workstream</strong>
                          <span>Create a scoped initiative</span>
                        </button>
                        <button type="button" class="sidebar-shortcut" (click)="openEditor()">
                          <strong>Edit framing</strong>
                          <span>Update objective, owner, dates</span>
                        </button>
                      </div>
                    </details>
                  </section>
                </aside>
              </section>
            </div>
          </details>
        }
      } @else if (loading()) {
        <section class="program-section">
          <p>Building the program value workbench...</p>
        </section>
      } @else {
        <section class="program-empty-state">
          <h1>This program value story is not available</h1>
          <p>Return to Programs to choose another roadmap value story or create a new one.</p>
          <a routerLink="/programs" class="primary-action">Back to Programs</a>
        </section>
      }
    </main>

    @if (editorOpen() && detail(); as data) {
      <div class="program-modal-backdrop" (click)="closeEditor()"></div>
      <aside class="program-editor-panel" aria-label="Edit program">
        <form (ngSubmit)="saveProgram()" novalidate>
          <header>
            <div>
              <p class="eyebrow">Edit Program</p>
              <h2>{{ data.program.name }}</h2>
            </div>
            <button type="button" class="icon-button" (click)="closeEditor()" aria-label="Close">
              x
            </button>
          </header>
          <label>
            Program name
            <input name="name" [(ngModel)]="programForm.name" />
            @if (formErrors().name) {
              <small>{{ formErrors().name }}</small>
            }
          </label>
          <label>
            Objective
            <textarea name="objective" rows="3" [(ngModel)]="programForm.objective"></textarea>
            @if (formErrors().objective) {
              <small>{{ formErrors().objective }}</small>
            }
          </label>
          <label>
            Description
            <textarea name="description" rows="3" [(ngModel)]="programForm.description"></textarea>
          </label>
          <div class="program-editor-grid">
            <label>
              Business area
              <select name="businessAreaId" [(ngModel)]="programForm.businessAreaId">
                @for (area of businessAreas(); track area.id) {
                  <option [value]="area.id">{{ area.name }}</option>
                }
              </select>
            </label>
            <label>
              Roadmap state
              <select name="status" [(ngModel)]="programForm.status">
                @for (status of statusOptions; track status) {
                  <option [value]="status">{{ statusLabel(status) }}</option>
                }
              </select>
            </label>
          </div>
          <div class="program-editor-grid">
            <label>
              Owner
              <input name="ownerName" [(ngModel)]="programForm.ownerName" />
            </label>
            <label>
              Sponsor
              <input name="sponsorName" [(ngModel)]="programForm.sponsorName" />
            </label>
          </div>
          <div class="program-editor-grid">
            <label>
              Start date
              <input type="date" name="startDate" [(ngModel)]="programForm.startDate" />
            </label>
            <label>
              Target end date
              <input type="date" name="endDate" [(ngModel)]="programForm.endDate" />
            </label>
          </div>
          <label>
            Strategic theme
            <input name="strategicTheme" [(ngModel)]="programForm.strategicTheme" />
          </label>
          @if (formErrors().dateRange) {
            <p class="program-form-error">{{ formErrors().dateRange }}</p>
          }
          @if (saveError()) {
            <p class="program-form-error">{{ saveError() }}</p>
          }
          <footer>
            <button type="button" class="secondary-action" (click)="closeEditor()">Cancel</button>
            <button type="submit" class="primary-action" [disabled]="saving()">
              {{ saving() ? 'Saving...' : 'Save changes' }}
            </button>
          </footer>
        </form>
      </aside>
    }

    @if (initiativeEditorOpen() && detail(); as data) {
      <div class="program-modal-backdrop" (click)="closeCreateInitiative()"></div>
      <aside class="program-editor-panel" aria-label="Create initiative">
        <form (ngSubmit)="saveInitiative()" novalidate>
          <header>
            <div>
              <p class="eyebrow">{{ initiativeDrawerEyebrow() }}</p>
              <h2>{{ initiativeDrawerTitle(data) }}</h2>
              <p class="drawer-context-copy">{{ initiativeDrawerContext(data) }}</p>
            </div>
            <button
              type="button"
              class="icon-button"
              (click)="closeCreateInitiative()"
              aria-label="Close"
            >
              x
            </button>
          </header>
          <section class="guided-initiative-flow">
            <div class="guided-initiative-intro">
              <span>Guided capture</span>
              <p>
                Program context is prefilled. Capture the business problem, expected outcome, and
                timing first; roadmap mechanics stay available below.
              </p>
            </div>
            <div class="guided-initiative-context">
              <span>Program</span>
              <strong>{{ data.program.name }}</strong>
              <p>{{ areaName(data.program.businessAreaId) }}</p>
            </div>
            <label>
              Initiative title
              <input
                name="initiativeTitle"
                [(ngModel)]="initiativeForm.title"
                placeholder="Material readiness recovery for final assembly"
              />
              @if (initiativeErrors().title) {
                <small>{{ initiativeErrors().title }}</small>
              }
            </label>
            <label>
              Business problem / opportunity
              <textarea
                name="initiativeDescription"
                rows="3"
                [(ngModel)]="initiativeForm.description"
                placeholder="What operating constraint, risk, or opportunity is this work addressing?"
              ></textarea>
            </label>
            <label>
              Expected outcome
              <input
                name="beneficiarySummary"
                [(ngModel)]="initiativeForm.beneficiarySummary"
                placeholder="Who benefits, and what changes for them?"
              />
            </label>
            <div class="program-editor-grid">
              <label>
                Time horizon start
                <input
                  type="date"
                  name="initiativeStartDate"
                  [(ngModel)]="initiativeForm.startDate"
                />
              </label>
              <label>
                Target outcome window
                <input type="date" name="initiativeEndDate" [(ngModel)]="initiativeForm.endDate" />
              </label>
            </div>
            @if (initiativeErrors().dateRange) {
              <p class="program-form-error">{{ initiativeErrors().dateRange }}</p>
            }
            <section class="suggested-outcome-panel">
              <div>
                <span class="field-label">Suggested value category / KPI tags</span>
                <p>{{ initiativeOutcomeSuggestionReason(data) }}</p>
              </div>
              <div class="program-chip-row">
                <span>Value area: {{ areaName(initiativeForm.businessAreaId) }}</span>
                @for (outcome of initiativeSuggestedOutcomes(data); track outcome.id) {
                  <span>Business Outcome: {{ outcome.name }}</span>
                }
                @for (indicator of initiativeSuggestedIndicators(data); track indicator.id) {
                  <span>KPI tag: {{ indicator.name }}</span>
                }
                <span>Add outcome link later</span>
              </div>
            </section>
          </section>
          <details class="initiative-advanced-fields">
            <summary>
              <span>Advanced details</span>
              <strong>Parent, roadmap state, business area, sponsor</strong>
            </summary>
            <label>
              Parent initiative
              <select name="parentInitiativeId" [(ngModel)]="initiativeForm.parentInitiativeId">
                <option [ngValue]="null">Top-level program initiative</option>
                @for (initiative of parentInitiativeChoices(); track initiative.id) {
                  <option [value]="initiative.id">{{ initiative.title }}</option>
                }
              </select>
            </label>
            <div class="program-editor-grid">
              <label>
                Type
                <select name="initiativeType" [(ngModel)]="initiativeForm.initiativeType">
                  @for (type of initiativeTypeOptions; track type) {
                    <option [value]="type">{{ typeLabel(type) }}</option>
                  }
                </select>
              </label>
              <label>
                Roadmap state
                <select name="initiativeStatus" [(ngModel)]="initiativeForm.status">
                  @for (status of initiativeStatusOptions; track status) {
                    <option [value]="status">{{ statusLabel(status) }}</option>
                  }
                </select>
              </label>
            </div>
            <div class="program-editor-grid">
              <label>
                Business area
                <select name="initiativeBusinessAreaId" [(ngModel)]="initiativeForm.businessAreaId">
                  @for (area of businessAreas(); track area.id) {
                    <option [value]="area.id">{{ area.name }}</option>
                  }
                </select>
              </label>
              <label>
                Sponsor
                <input name="initiativeSponsor" [(ngModel)]="initiativeForm.sponsorName" />
              </label>
            </div>
          </details>
          @if (initiativeSaveError()) {
            <p class="program-form-error">{{ initiativeSaveError() }}</p>
          }
          <footer>
            <button type="button" class="secondary-action" (click)="closeCreateInitiative()">
              Cancel
            </button>
            <button type="submit" class="primary-action" [disabled]="initiativeSaving()">
              {{ initiativeSaving() ? 'Saving...' : 'Save initiative' }}
            </button>
          </footer>
        </form>
      </aside>
    }

    @if (createdInitiativePrompt(); as createdInitiative) {
      <section class="creation-followup-toast" role="status" aria-live="polite">
        <div>
          <span>Initiative created</span>
          <strong>{{ createdInitiative.title }}</strong>
          <p>Add the first incremental value item to show what value lands over time.</p>
        </div>
        <button
          type="button"
          class="primary-action"
          (click)="addFirstValueItemForCreatedInitiative(createdInitiative.id)"
        >
          Add first proof point
        </button>
        <button type="button" class="secondary-action" (click)="dismissCreatedInitiativePrompt()">
          Later
        </button>
      </section>
    }

    @if (hierarchyConfirmation(); as confirmation) {
      <div class="program-modal-backdrop" (click)="closeHierarchyConfirmation()"></div>
      <aside class="program-editor-panel confirmation-panel" aria-label="Confirm hierarchy change">
        <div class="confirmation-layout">
          <header>
            <div>
              <p class="eyebrow">Confirm change</p>
              <h2>{{ confirmation.title }}</h2>
              <p class="drawer-context-copy">{{ confirmation.message }}</p>
            </div>
          </header>
          <footer>
            <button type="button" class="secondary-action" (click)="closeHierarchyConfirmation()">
              Cancel
            </button>
            <button
              type="button"
              class="primary-action danger-action"
              (click)="confirmHierarchyAction()"
            >
              {{ confirmation.confirmLabel }}
            </button>
          </footer>
        </div>
      </aside>
    }

    @if (valueDrawerOpen()) {
      <ivt-value-entry-drawer
        [programs]="valueDrawerPrograms()"
        [initiatives]="valueDrawerInitiatives()"
        [categories]="categories()"
        [subTypes]="subTypes()"
        [templates]="templates()"
        [kpis]="kpis()"
        [selectedInitiativeId]="selectedValueInitiativeId()"
        [selectedDate]="selectedValueDate()"
        [valueItem]="selectedValueItem()"
        [contextLabel]="valueDrawerContextLabel()"
        [contextHelperText]="valueDrawerContextHelperText()"
        [outcomeContext]="valueDrawerOutcomeContext()"
        (closed)="closeValueDrawer()"
        (saved)="handleValueSaved()"
        (savedAndContinue)="handleValueSavedAndContinue()"
      ></ivt-value-entry-drawer>
    }
  `,
  styleUrls: [
    './program-detail-workbench.css',
    './program-detail-brief.component.css',
    './program-detail.component.css',
    './program-detail-roadmap.component.css',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgramDetailComponent implements OnDestroy {
  private readonly api = inject(ValueTrakApi);
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  private roadmapSearchTimer: ReturnType<typeof setTimeout> | null = null;
  protected readonly briefingEmptyState = briefingEmptyState;
  protected readonly briefingEmptyStateDescription = briefingEmptyStateDescription;
  protected readonly statusOptions: ProgramStatus[] = [
    'planned',
    'active',
    'at_risk',
    'completed',
    'on_hold',
  ];
  protected readonly initiativeStatusOptions: InitiativeStatus[] = [
    'planned',
    'in_progress',
    'completed',
    'on_hold',
    'cancelled',
  ];
  protected readonly initiativeTypeOptions: InitiativeType[] = [
    'project',
    'enhancement',
    'run_business',
    'transformation',
    'pilot',
  ];
  protected readonly detail = signal<ProgramDetailResponse | null>(null);
  protected readonly businessAreas = signal<BusinessArea[]>([]);
  protected readonly categories = signal<ValueCategory[]>([]);
  protected readonly subTypes = signal<ValueSubType[]>([]);
  protected readonly templates = signal<ValueTemplate[]>([]);
  protected readonly kpis = signal<Kpi[]>([]);
  protected readonly valueItems = signal<IncrementalValueItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly editorOpen = signal(false);
  protected readonly initiativeEditorOpen = signal(false);
  protected readonly valueDrawerOpen = signal(false);
  protected readonly hierarchyManagerInitiativeId = signal<string | null>(null);
  protected readonly hierarchyLinkSaving = signal(false);
  protected readonly hierarchyError = signal('');
  protected readonly hierarchyConfirmation = signal<HierarchyConfirmationState | null>(null);
  protected readonly saving = signal(false);
  protected readonly initiativeSaving = signal(false);
  protected readonly formErrors = signal<ProgramFormErrors>({});
  protected readonly initiativeErrors = signal<InitiativeFormErrors>({});
  protected readonly saveError = signal('');
  protected readonly initiativeSaveError = signal('');
  protected readonly createdInitiativePrompt = signal<Initiative | null>(null);
  protected readonly creationNotice = signal('');
  protected readonly copyNotice = signal('');
  protected readonly selectedValueInitiativeId = signal<string | null>(null);
  protected readonly selectedValueItem = signal<IncrementalValueItem | null>(null);
  protected readonly selectedValueLaunchInitiativeId = signal<string | null>(null);
  protected readonly roadmapSearchSettling = signal(false);
  protected readonly valueCaptureGapsOnly = signal(false);
  protected readonly trendFocusValueItemIds = signal<ReadonlySet<string>>(new Set<string>());
  protected readonly trendFocusInitiativeIds = signal<ReadonlySet<string>>(new Set<string>());
  protected readonly trendFocusEvidenceSignalIds = signal<ReadonlySet<string>>(new Set<string>());
  protected readonly programBriefCaptureMode = signal(false);
  protected readonly flatInitiatives = computed(() => this.detail()?.program.initiatives ?? []);
  protected readonly initiativeById = computed(
    () => new Map(this.flatInitiatives().map((initiative) => [initiative.id, initiative])),
  );
  protected readonly valueItemById = computed(
    () => new Map(this.valueItems().map((item) => [item.id, item])),
  );
  protected readonly valueTimingStory = computed(() => {
    const detail = this.detail();
    return buildValueTimingStory(this.valueItems(), {
      programs: detail ? [detail.program] : [],
      initiatives: this.flatInitiatives(),
      itemLimit: 2,
    });
  });
  protected readonly areaById = computed(
    () => new Map(this.businessAreas().map((area) => [area.id, area])),
  );
  protected readonly childrenByParentId = computed(() => {
    const childrenByParent = new Map<string, TimelineInitiative[]>();
    for (const initiative of this.flatInitiatives()) {
      if (!initiative.parentInitiativeId) {
        continue;
      }
      const bucket = childrenByParent.get(initiative.parentInitiativeId) ?? [];
      bucket.push(initiative);
      childrenByParent.set(initiative.parentInitiativeId, bucket);
    }
    return childrenByParent;
  });
  protected readonly topLevelInitiatives = computed(() => {
    const initiatives = this.flatInitiatives();
    const initiativeIds = new Set(initiatives.map((initiative) => initiative.id));
    return initiatives.filter(
      (initiative) =>
        !initiative.parentInitiativeId || !initiativeIds.has(initiative.parentInitiativeId),
    );
  });
  protected readonly trendFocusActive = computed(
    () =>
      this.trendFocusValueItemIds().size > 0 ||
      this.trendFocusInitiativeIds().size > 0 ||
      this.trendFocusEvidenceSignalIds().size > 0,
  );
  protected readonly trendFocusProofRows = computed<TrendFocusProofRow[]>(() => {
    if (!this.detail() || !this.trendFocusActive()) {
      return [];
    }
    const rows: TrendFocusProofRow[] = [];
    const seen = new Set<string>();
    const focus = this.trendFocusIds();
    for (const initiative of this.flatInitiatives()) {
      for (const marker of initiative.valueMarkers) {
        if (
          !isProgramTrendFocusedMarker(
            marker,
            initiative,
            focus,
            this.markerEvidenceSignals(marker),
          ) ||
          seen.has(marker.id)
        ) {
          continue;
        }
        seen.add(marker.id);
        const matchingSignals = this.matchingTrendEvidenceSignals(marker);
        const markerSignals = this.markerEvidenceSignals(marker);
        const linkedSignals = matchingSignals.length ? matchingSignals : markerSignals;
        rows.push({
          valueItemId: marker.id,
          title: marker.title,
          initiativeTitle: initiative.shortTitle || initiative.title,
          dateLabel: this.shortDate(marker.startDate),
          evidenceLabel: this.trendFocusEvidenceLabel(marker),
          evidenceSummary: this.trendFocusEvidenceSummary(marker),
          evidenceSignalIds: [...new Set(linkedSignals.map((signal) => signal.id))],
          readinessLabel: this.trendFocusReadinessLabel(marker),
          evidencePostureLabel: this.trendFocusEvidencePostureLabel(marker),
        });
      }
    }
    return rows.sort(
      (a, b) => a.dateLabel.localeCompare(b.dateLabel) || a.title.localeCompare(b.title),
    );
  });
  protected readonly trendFocusContext = computed<TrendFocusContext>(() =>
    buildTrendFocusContext(this.trendFocusProofRows()),
  );
  protected hierarchyInitiativeToAdd = '';
  protected roadmapSearchInput = '';
  protected roadmapSearch = '';
  protected timingFilter: ProofTimingFilter = 'all';
  protected initiativeStatusFilter = '';
  protected kpiFilter = '';
  protected programForm: ProgramForm = this.blankProgramForm();
  protected initiativeForm: InitiativeForm = this.blankInitiativeForm();
  private hierarchyConfirmationAction: (() => void) | null = null;

  constructor() {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('programId');
      if (id) {
        this.load(id);
      }
    });
    this.route.queryParamMap.subscribe((params) => {
      this.trendFocusValueItemIds.set(parseProgramDetailIdSet(params.get('valueItemIds')));
      this.trendFocusInitiativeIds.set(parseProgramDetailIdSet(params.get('initiativeIds')));
      this.trendFocusEvidenceSignalIds.set(
        parseProgramDetailIdSet(params.get('evidenceSignalIds')),
      );
      this.programBriefCaptureMode.set(this.isProgramBriefCaptureMode(params.get('programBrief')));
      if (this.programBriefCaptureMode()) {
        this.closeWorkingPanelsForProgramBriefCapture();
      }
      this.scheduleTrendSourceScroll();
    });
  }

  ngOnDestroy() {
    if (this.roadmapSearchTimer) {
      clearTimeout(this.roadmapSearchTimer);
    }
  }

  protected load(id: string, options: { preserveCurrentState?: boolean } = {}) {
    const preserveCurrentState = Boolean(options.preserveCurrentState && this.detail());
    if (!preserveCurrentState) {
      this.loading.set(true);
      this.detail.set(null);
    }
    forkJoin({
      detail: this.api.programDetail(id),
      businessAreas: this.api.businessAreas(),
      categories: this.api.categories(),
      subTypes: this.api.subTypes(),
      templates: this.api.templates(),
      kpis: this.api.kpis(),
      valueItems: this.api.valueItems({ programId: id }),
    }).subscribe({
      next: (result) => {
        this.detail.set(result.detail);
        this.businessAreas.set(result.businessAreas);
        this.categories.set(result.categories);
        this.subTypes.set(result.subTypes);
        this.templates.set(result.templates);
        this.kpis.set(result.kpis);
        this.valueItems.set(result.valueItems);
        this.hierarchyError.set('');
        this.loading.set(false);
        this.scheduleTrendSourceScroll();
      },
      error: () => {
        console.debug('[OutcomeLine] Program detail lookup failed', {
          requestedProgramId: id,
        });
        if (!preserveCurrentState) {
          this.detail.set(null);
        }
        this.loading.set(false);
      },
    });
  }

  protected openEditor() {
    const program = this.detail()?.program;
    if (!program) {
      return;
    }
    this.programForm = {
      name: program.name,
      objective: program.objective ?? '',
      description: program.description,
      businessAreaId: program.businessAreaId,
      ownerName: program.ownerName ?? '',
      sponsorName: program.sponsorName,
      status: program.status ?? 'planned',
      strategicTheme: program.strategicTheme ?? '',
      startDate: program.startDate,
      endDate: program.endDate,
    };
    this.formErrors.set({});
    this.saveError.set('');
    this.editorOpen.set(true);
  }

  protected closeEditor() {
    this.editorOpen.set(false);
  }

  protected openCreateInitiative(parentInitiativeId: string | null = null) {
    const program = this.detail()?.program;
    if (!program) {
      return;
    }
    const parent = parentInitiativeId ? this.initiativeById().get(parentInitiativeId) : undefined;
    this.initiativeForm = {
      programId: program.id,
      parentInitiativeId,
      title: '',
      shortTitle: '',
      description: '',
      initiativeType: parentInitiativeId ? 'enhancement' : 'project',
      status: 'planned',
      businessAreaId: parent?.businessAreaId ?? program.businessAreaId,
      sponsorName: parent?.sponsorName ?? program.sponsorName,
      beneficiarySummary: parent?.beneficiarySummary ?? '',
      startDate: parent?.startDate ?? program.startDate,
      endDate: parent?.endDate ?? program.endDate,
    };
    this.creationNotice.set(
      parent
        ? `Creating a child initiative under "${parent.title}" in ${program.name}.`
        : `Creating a new workstream inside ${program.name}.`,
    );
    this.initiativeErrors.set({});
    this.initiativeSaveError.set('');
    this.createdInitiativePrompt.set(null);
    this.hierarchyError.set('');
    this.initiativeEditorOpen.set(true);
  }

  protected closeCreateInitiative() {
    this.initiativeEditorOpen.set(false);
    this.creationNotice.set('');
  }

  protected saveInitiative() {
    const program = this.detail()?.program;
    if (!program) {
      return;
    }
    const errors = this.validateInitiative(this.initiativeForm);
    this.initiativeErrors.set(errors);
    if (Object.keys(errors).length) {
      return;
    }
    this.initiativeSaving.set(true);
    this.initiativeSaveError.set('');
    this.api
      .createInitiative({
        ...this.initiativeForm,
        parentInitiativeId: this.initiativeForm.parentInitiativeId || null,
        shortTitle: this.initiativeForm.shortTitle || undefined,
        description: this.initiativeForm.description || undefined,
        sponsorName: this.initiativeForm.sponsorName || undefined,
        beneficiarySummary: this.initiativeForm.beneficiarySummary || undefined,
      })
      .subscribe({
        next: (initiative) => {
          this.initiativeSaving.set(false);
          this.initiativeEditorOpen.set(false);
          this.creationNotice.set('');
          this.createdInitiativePrompt.set(initiative);
          this.load(program.id);
        },
        error: (error) => {
          this.initiativeSaving.set(false);
          this.initiativeSaveError.set(
            this.errorMessage(
              error,
              'The initiative could not be saved. Please review the fields and try again.',
            ),
          );
        },
      });
  }

  protected toggleHierarchyManager(initiativeId: string) {
    if (this.hierarchyManagerInitiativeId() === initiativeId) {
      this.closeHierarchyManager();
      return;
    }
    this.hierarchyManagerInitiativeId.set(initiativeId);
    this.hierarchyInitiativeToAdd = '';
    this.hierarchyError.set('');
  }

  protected closeHierarchyManager() {
    this.hierarchyManagerInitiativeId.set(null);
    this.hierarchyInitiativeToAdd = '';
    this.hierarchyError.set('');
  }

  protected isHierarchyManagerOpen(initiativeId: string) {
    return this.hierarchyManagerInitiativeId() === initiativeId;
  }

  protected addExistingChild(parent: TimelineInitiative) {
    const program = this.detail()?.program;
    if (!program) {
      return;
    }
    if (!this.hierarchyInitiativeToAdd) {
      this.hierarchyError.set('Choose an initiative to link under this parent workstream.');
      return;
    }
    const child = this.initiativeById().get(this.hierarchyInitiativeToAdd);
    if (!child) {
      this.hierarchyError.set('That initiative could not be found.');
      return;
    }
    if (child.parentInitiativeId && child.parentInitiativeId !== parent.id) {
      const currentParent = this.parentForInitiative(child.id);
      this.hierarchyError.set(
        `${child.title} already belongs to ${currentParent?.title ?? 'another parent initiative'}. Remove that link first.`,
      );
      return;
    }
    if (child.parentInitiativeId === parent.id) {
      this.creationNotice.set(`${child.title} is already nested under "${parent.title}".`);
      this.hierarchyInitiativeToAdd = '';
      return;
    }
    if (this.wouldCreateInitiativeCycle(parent.id, child.id)) {
      this.hierarchyError.set('That parent-child link would create a hierarchy loop.');
      return;
    }

    this.hierarchyLinkSaving.set(true);
    this.hierarchyError.set('');
    this.api
      .updateInitiative(child.id, { programId: program.id, parentInitiativeId: parent.id })
      .subscribe({
        next: () => {
          this.hierarchyLinkSaving.set(false);
          this.hierarchyInitiativeToAdd = '';
          this.creationNotice.set(`${child.title} now nests under "${parent.title}".`);
          this.load(program.id);
        },
        error: (error) => {
          this.hierarchyLinkSaving.set(false);
          this.hierarchyError.set(
            this.errorMessage(error, 'The child initiative could not be linked.'),
          );
        },
      });
  }

  protected confirmRemoveChildRelation(parent: TimelineInitiative, child: TimelineInitiative) {
    this.hierarchyConfirmationAction = () => this.removeChildRelation(parent, child);
    this.hierarchyConfirmation.set({
      title: 'Remove child relationship?',
      message: `${child.title} will stop appearing under ${parent.title}. Its proof points and details will remain intact.`,
      confirmLabel: 'Remove link',
    });
  }

  protected closeHierarchyConfirmation() {
    this.hierarchyConfirmation.set(null);
    this.hierarchyConfirmationAction = null;
  }

  protected confirmHierarchyAction() {
    const action = this.hierarchyConfirmationAction;
    this.closeHierarchyConfirmation();
    action?.();
  }

  private removeChildRelation(parent: TimelineInitiative, child: TimelineInitiative) {
    const program = this.detail()?.program;
    if (!program) {
      return;
    }
    this.hierarchyLinkSaving.set(true);
    this.hierarchyError.set('');
    this.api.updateInitiative(child.id, { parentInitiativeId: null }).subscribe({
      next: () => {
        this.hierarchyLinkSaving.set(false);
        this.creationNotice.set(`${child.title} is no longer nested under "${parent.title}".`);
        this.load(program.id);
      },
      error: (error) => {
        this.hierarchyLinkSaving.set(false);
        this.hierarchyError.set(
          this.errorMessage(error, 'The child relationship could not be removed.'),
        );
      },
    });
  }

  protected openValueDrawer(initiativeId: string | null = null) {
    const fallbackInitiative =
      this.filteredTopLevelInitiatives()[0]?.id ??
      this.topLevelInitiatives()[0]?.id ??
      this.flatInitiatives()[0]?.id ??
      null;
    const selectedInitiativeId = initiativeId ?? fallbackInitiative;
    if (!selectedInitiativeId) {
      this.creationNotice.set(
        'Create an initiative in this program before adding a value proof point.',
      );
      return;
    }
    const selected = this.initiativeById().get(selectedInitiativeId);
    this.creationNotice.set(
      selected
        ? `Adding a value proof point to "${selected.title}".`
        : 'Adding a value proof point to this program.',
    );
    this.selectedValueItem.set(null);
    this.selectedValueLaunchInitiativeId.set(initiativeId);
    this.selectedValueInitiativeId.set(selectedInitiativeId);
    this.valueDrawerOpen.set(true);
  }

  protected addFirstValueItemForCreatedInitiative(initiativeId: string) {
    this.createdInitiativePrompt.set(null);
    this.openValueDrawer(initiativeId);
  }

  protected dismissCreatedInitiativePrompt() {
    this.createdInitiativePrompt.set(null);
  }

  protected openValueEditDrawer(valueItemId: string) {
    const item = this.valueItemById().get(valueItemId);
    if (!item) {
      this.creationNotice.set(
        'This proof point could not be loaded for editing. Refresh the program and try again.',
      );
      return;
    }
    this.selectedValueItem.set(item);
    this.selectedValueLaunchInitiativeId.set(null);
    this.selectedValueInitiativeId.set(item.initiativeId);
    this.creationNotice.set(`Editing value proof point "${item.title}".`);
    this.valueDrawerOpen.set(true);
  }

  protected closeValueDrawer() {
    this.valueDrawerOpen.set(false);
    this.selectedValueInitiativeId.set(null);
    this.selectedValueLaunchInitiativeId.set(null);
    this.selectedValueItem.set(null);
    this.creationNotice.set('');
  }

  protected handleValueSaved() {
    const id = this.detail()?.program.id;
    this.closeValueDrawer();
    if (id) {
      this.load(id, { preserveCurrentState: true });
    }
  }

  protected handleValueSavedAndContinue() {
    const id = this.detail()?.program.id;
    this.selectedValueItem.set(null);
    if (id) {
      this.load(id, { preserveCurrentState: true });
    }
  }

  protected clearRoadmapFilters() {
    if (this.roadmapSearchTimer) {
      clearTimeout(this.roadmapSearchTimer);
    }
    this.clearRoadmapSearch();
    this.valueCaptureGapsOnly.set(false);
    this.timingFilter = 'all';
    this.initiativeStatusFilter = '';
    this.kpiFilter = '';
  }

  protected clearRoadmapSearch() {
    if (this.roadmapSearchTimer) {
      clearTimeout(this.roadmapSearchTimer);
    }
    this.roadmapSearchInput = '';
    this.roadmapSearch = '';
    this.roadmapSearchSettling.set(false);
  }

  protected setRoadmapSearch(value: string) {
    this.roadmapSearchInput = value;
    if (this.roadmapSearchTimer) {
      clearTimeout(this.roadmapSearchTimer);
    }
    this.roadmapSearchSettling.set(Boolean(value.trim()));
    this.roadmapSearchTimer = setTimeout(() => {
      this.roadmapSearch = value;
      this.roadmapSearchSettling.set(false);
    }, LOCAL_SEARCH_DEBOUNCE_MS);
  }

  protected setTimingFilter(filter: ProofTimingFilter) {
    this.timingFilter = filter;
  }

  protected isTrendFocusedMarker(marker: TimelineMarker, initiative: TimelineInitiative) {
    return isProgramTrendFocusedMarker(
      marker,
      initiative,
      this.trendFocusIds(),
      this.markerEvidenceSignals(marker),
    );
  }

  protected trendFocusHeading() {
    return this.trendFocusContext().heading;
  }

  protected trendFocusNarrative() {
    return this.trendFocusContext().narrative;
  }

  protected clearTrendFocus() {
    this.trendFocusValueItemIds.set(new Set<string>());
    this.trendFocusInitiativeIds.set(new Set<string>());
    this.trendFocusEvidenceSignalIds.set(new Set<string>());
  }

  private isProgramBriefCaptureMode(value: string | null) {
    return value === 'capture' || value === 'true';
  }

  private closeWorkingPanelsForProgramBriefCapture() {
    this.editorOpen.set(false);
    this.initiativeEditorOpen.set(false);
    this.valueDrawerOpen.set(false);
    this.hierarchyManagerInitiativeId.set(null);
    this.hierarchyConfirmation.set(null);
    this.creationNotice.set('');
  }

  private trendFocusIds(): ProgramTrendFocusIds {
    return {
      valueItemIds: this.trendFocusValueItemIds(),
      initiativeIds: this.trendFocusInitiativeIds(),
      evidenceSignalIds: this.trendFocusEvidenceSignalIds(),
    };
  }

  protected saveProgram() {
    const program = this.detail()?.program;
    if (!program) {
      return;
    }
    const errors = this.validateProgram(this.programForm);
    this.formErrors.set(errors);
    if (Object.keys(errors).length) {
      return;
    }
    this.saving.set(true);
    this.saveError.set('');
    this.api.updateProgram(program.id, this.programForm).subscribe({
      next: () => {
        this.saving.set(false);
        this.editorOpen.set(false);
        this.load(program.id);
      },
      error: () => {
        this.saving.set(false);
        this.saveError.set(
          'The program could not be updated. Please review the fields and try again.',
        );
      },
    });
  }

  protected primaryProgramValueStatement(data: ProgramDetailResponse) {
    const outcomeRows = this.programOutcomeLedger(data);
    const supportedOutcomes = outcomeRows
      .slice(0, 2)
      .map((row) => row.outcomeName)
      .join(' / ');
    const proofMoment = data.recentDeliveredValueItems[0] ?? data.upcomingValueItems[0];
    if (supportedOutcomes && proofMoment) {
      return `${data.program.name} is supporting ${supportedOutcomes} with proof led by "${proofMoment.title}".`;
    }
    if (supportedOutcomes) {
      return `${data.program.name} is building an evidence-backed story around ${supportedOutcomes}.`;
    }
    if (proofMoment) {
      return `${data.program.name} has roadmap proof points in motion; link the proof package to supported business outcomes before executive readout.`;
    }
    return `${data.program.name} needs proof points and supported outcome links before leadership can rely on the value story.`;
  }

  protected programExecutiveValueStory(data: ProgramDetailResponse) {
    return this.truncateText(this.primaryProgramValueStatement(data), 190);
  }

  protected programExecutiveStatus(data: ProgramDetailResponse) {
    if (!data.rollup.incrementalValueItems) {
      return 'Missing value link';
    }
    const health = this.programHealth(data);
    if (health.tone === 'risk') {
      return 'Needs decision';
    }
    if (health.tone === 'validation' || health.tone === 'watch') {
      return 'Watch';
    }
    if (data.program.status === 'completed' || data.rollup.deliveredValueItems > 0) {
      return data.rollup.upcomingValueItems ? 'On track' : 'Delivered';
    }
    if (data.rollup.upcomingValueItems > 0) {
      return 'Upcoming';
    }
    return 'On track';
  }

  protected programExecutiveStatusTone(data: ProgramDetailResponse): ProgramReviewTone {
    const status = this.programExecutiveStatus(data);
    if (status === 'Delivered' || status === 'On track') {
      return 'good';
    }
    if (status === 'Upcoming') {
      return 'upcoming';
    }
    return 'attention';
  }

  protected programBriefValueItems(
    data: ProgramDetailResponse,
    timing: 'recent' | 'upcoming',
  ): ProgramBriefValueItem[] {
    const markers = timing === 'recent' ? data.recentDeliveredValueItems : data.upcomingValueItems;
    return markers.slice(0, 4).map((marker) => {
      const initiative = this.initiativeForMarker(data, marker.id);
      return {
        id: marker.id,
        initiativeId: initiative?.id,
        title: marker.title?.trim() || 'Value Item title needed',
        dateLabel: this.shortDate(marker.startDate),
        timingStatusLabel: this.briefTimingStatusLabel(marker),
        initiativeName: initiative?.shortTitle || initiative?.title || 'Initiative link needed',
        businessValue: this.briefBusinessValueForMarker(marker),
        metricLabel: this.briefMetricLabelForMarker(marker),
        metricCueLabel: this.briefMetricCueForMarker(marker),
        valueScoreLabel: `Value score ${formatNeedleMoverScore(marker.impactScore)}`,
        statusLabel: initiative
          ? this.proofTimingLabel(marker, initiative)
          : this.briefTimingLabel(marker),
        attention:
          initiative && this.markerNeedsAttention(marker, initiative)
            ? 'Leadership attention needed before this Value Item is used in review.'
            : this.briefMetricLabelForMarker(marker) === 'KPI / Metric link needed'
              ? 'Link a source-owned KPI / Metric before briefing.'
              : undefined,
        tone: this.briefToneForMarker(marker, initiative),
      };
    });
  }

  protected programTimelineQuery(
    data: ProgramDetailResponse,
    focus?: Pick<ProgramBriefValueItem, 'id' | 'initiativeId'> & {
      timing?: 'recent' | 'upcoming';
    },
  ) {
    return stripProgramDrillbackQuery({
      preset:
        focus?.timing === 'recent'
          ? 'recent_wins'
          : focus?.timing === 'upcoming'
            ? 'upcoming'
            : 'value_focus',
      programIds: data.program.id,
      initiativeIds: focus?.initiativeId,
      valueItemIds: focus?.id,
      focusSource: 'program-detail',
    });
  }

  protected programValueItemsQuery(
    data: ProgramDetailResponse,
    timing?: 'recent' | 'upcoming',
    focus?: Pick<ProgramBriefValueItem, 'id' | 'initiativeId'>,
  ) {
    return stripProgramDrillbackQuery({
      programIds: data.program.id,
      initiativeIds: focus?.initiativeId,
      valueItemIds: focus?.id,
      timing,
      focusSource: 'program-detail',
    });
  }

  protected programValueJourney(data: ProgramDetailResponse): ProgramValueJourneyColumn[] {
    const candidates = this.programValueJourneyCandidates(data);
    const recent = candidates
      .filter(({ marker }) => marker.timing === 'recent')
      .sort((a, b) => b.marker.startDate.localeCompare(a.marker.startDate))
      .slice(0, 2);
    const recentIds = new Set(recent.map(({ marker }) => marker.id));
    const upcoming = candidates
      .filter(({ marker }) => marker.timing === 'upcoming')
      .sort((a, b) => a.marker.startDate.localeCompare(b.marker.startDate));
    const attention = candidates
      .filter(
        ({ initiative, marker }) => initiative && this.markerNeedsAttention(marker, initiative),
      )
      .sort((a, b) => a.marker.startDate.localeCompare(b.marker.startDate));
    const nearTerm = this.uniqueJourneyCandidates([...attention, ...upcoming])
      .filter(({ marker }) => !recentIds.has(marker.id))
      .slice(0, 2);
    const nearTermIds = new Set(nearTerm.map(({ marker }) => marker.id));
    const laterUpcoming = upcoming.filter(({ marker }) => !nearTermIds.has(marker.id)).slice(0, 2);

    return [
      {
        key: 'recent',
        eyebrow: 'Past / recent',
        title: 'Value landed',
        summary: 'Delivered Value Items from this Program',
        emptyCopy: briefingEmptyStateDescription('programNoRecentValue'),
        items: recent.map((candidate) => this.programJourneyItem(candidate)),
      },
      {
        key: 'nearTerm',
        eyebrow: 'Current / near term',
        title: 'Now / next',
        summary: 'Closest value moments and attention items',
        emptyCopy: briefingEmptyStateDescription('programNoUpcomingValue'),
        items: nearTerm.map((candidate) => this.programJourneyItem(candidate)),
      },
      {
        key: 'upcoming',
        eyebrow: 'Upcoming',
        title: 'Coming later',
        summary: 'Future value after the next briefing moment',
        emptyCopy: briefingEmptyStateDescription('programNoUpcomingValue'),
        items: laterUpcoming.map((candidate) => this.programJourneyItem(candidate)),
      },
    ];
  }

  protected programLeadershipFocusItems(data: ProgramDetailResponse): ProgramLeadershipFocusItem[] {
    const candidates = this.programMarkerCandidates(data);
    const items = [
      this.leadershipDecisionFocusItem(data, candidates),
      this.leadershipWatchFocusItem(data),
      this.leadershipSupplierMaterialProofItem(data, candidates),
      this.leadershipMachineReadinessProofItem(data, candidates),
      this.leadershipMissingValueLinkItem(data, candidates),
      this.leadershipUpcomingValueMomentItem(candidates),
    ].filter((item): item is ProgramLeadershipFocusItem => Boolean(item));

    return items.slice(0, 4);
  }

  protected programEngineeringReadinessCue(
    data: ProgramDetailResponse,
  ): ProgramEngineeringReadinessCue | null {
    const rollups = this.programEngineeringReadinessRollups(data);
    if (!rollups.length) {
      return null;
    }

    const relatedItems = rollups.flatMap(({ rollup }) => rollup.relatedValueItems);
    const markerById = new Map(
      flattenProgramTimelineInitiatives(data.program.initiatives).flatMap((initiative) =>
        initiative.valueMarkers.map((marker) => [marker.id, marker] as const),
      ),
    );
    const relatedMarkerIds = new Set(relatedItems.map((item) => item.id));
    const relatedMarkers = Array.from(relatedMarkerIds)
      .map((id) => markerById.get(id))
      .filter((marker): marker is TimelineMarker => Boolean(marker));
    const metricGapCount = relatedMarkers.filter(
      (marker) => this.briefMetricLabelForMarker(marker) === 'KPI / Metric link needed',
    ).length;
    const initiativesWithoutProof = rollups.filter(
      ({ rollup }) => !rollup.relatedValueItems.length,
    ).length;
    const evidenceGapCount =
      relatedItems.filter((item) => item.evidenceState !== 'validated').length +
      initiativesWithoutProof;
    const issueCount = metricGapCount + evidenceGapCount;

    if (issueCount < 2) {
      return null;
    }

    const topics = this.topEngineeringTopicLabels(rollups);
    const topicLabel = topics.length ? topics.join(' / ') : 'Engineering readiness';
    const proofPointCount = relatedItems.length;
    const proofPointLabel = `${proofPointCount || 'No'} engineering proof ${
      proofPointCount === 1 ? 'point' : 'points'
    }`;
    const initiativeLabel = `${rollups.length} engineering-readiness ${
      rollups.length === 1 ? 'initiative' : 'initiatives'
    }`;
    const proofPointSentence = proofPointCount
      ? `${proofPointLabel} should be source-owned before the operating review.`
      : 'Define source-owned engineering proof points before the operating review.';

    return {
      headline: metricGapCount
        ? `${metricGapCount} engineering proof ${
            metricGapCount === 1 ? 'point needs' : 'points need'
          } KPI / Metric linkage`
        : `${evidenceGapCount} engineering proof ${
            evidenceGapCount === 1 ? 'thread needs' : 'threads need'
          } source validation`,
      detail: `${initiativeLabel} ${
        rollups.length === 1 ? 'is' : 'are'
      } shaping ${topicLabel.toLowerCase()}. ${proofPointSentence}`,
      initiativeCount: rollups.length,
      proofPointCount,
      metricGapCount,
      evidenceGapCount,
      topicLabel,
      metricGapSummary: metricGapCount
        ? 'Link source-owned measures before briefing.'
        : 'Engineering proof points carry metric cues.',
      evidenceGapSummary: evidenceGapCount
        ? 'Refresh PLM, MES, QMS, MRB, or production-support proof.'
        : 'Source proof is current enough for briefing.',
      nextProofStep: metricGapCount
        ? 'Link Engineering Response Cycle Time, Routing Accuracy, or Work Instruction Accuracy / Usability before briefing.'
        : this.nextEngineeringProofStep(rollups),
      tone: metricGapCount || evidenceGapCount ? 'attention' : 'good',
    };
  }

  protected programBriefInitiatives(data: ProgramDetailResponse): ProgramBriefInitiative[] {
    return flattenProgramTimelineInitiatives(data.program.initiatives)
      .sort(
        (a, b) =>
          b.valueMarkers.length - a.valueMarkers.length ||
          a.startDate.localeCompare(b.startDate) ||
          a.title.localeCompare(b.title),
      )
      .slice(0, 6)
      .map((initiative) => {
        const recentCount = initiative.valueMarkers.filter(
          (marker) => marker.timing === 'recent',
        ).length;
        const upcomingCount = initiative.valueMarkers.filter(
          (marker) => marker.timing === 'upcoming',
        ).length;
        const status = this.briefInitiativeStatus(initiative);
        return {
          id: initiative.id,
          title: initiative.shortTitle || initiative.title,
          valueStory: this.briefInitiativeValueStory(initiative),
          recentCount,
          upcomingCount,
          metricLabel: this.briefMetricLabelForInitiative(initiative),
          statusLabel: status.label,
          tone: status.tone,
        };
      });
  }

  protected programBriefMetrics(data: ProgramDetailResponse): ProgramBriefMetric[] {
    const allMarkers = flattenProgramTimelineInitiatives(data.program.initiatives).flatMap(
      (initiative) => initiative.valueMarkers,
    );
    return this.topKpiFocus(data)
      .slice(0, 3)
      .map((kpi) => {
        const linkedMarkers = allMarkers.filter((marker) =>
          marker.kpis.some((candidate) => candidate.id === kpi.kpiId),
        );
        const recentCount =
          linkedMarkers.filter((marker) => marker.timing === 'recent').length ||
          kpi.realizedValueItemCount;
        const upcomingCount =
          linkedMarkers.filter((marker) => marker.timing === 'upcoming').length ||
          kpi.forecastValueItemCount;
        return {
          id: kpi.kpiId,
          label: this.operationalMetricValue(kpi).replace(/^Influences /, ''),
          linkedValueItems: kpi.relatedValueItemCount,
          recentCount,
          upcomingCount,
          summary: this.briefMetricSummary(kpi),
          tone: this.outcomeEvidenceTone(kpi),
        };
      });
  }

  protected executiveDecisionHeader(data: ProgramDetailResponse): ExecutiveDecisionHeader {
    const decision = this.programReviewDecision(data);
    const proofMoment = this.nextProofMoment(data);
    const question = proofMoment
      ? this.proofQuestionForMarker(proofMoment.marker, proofMoment.initiative)
      : {
          title: 'Missing value link',
          question: 'What proof point will show this program is creating business value?',
        };
    return {
      evidencePackageStatus: this.proofPackageStatus(data),
      evidenceDetail: this.proofPackageReadinessLine(data),
      evidenceTone: this.proofPackageTone(data),
      realizationPosture: decision.realizationPosture,
      realizationDetail: decision.realizationDetail,
      realizationTone: decision.realizationTone,
      recommendation: decision.recommendation,
      nextProofTitle: question.title,
      nextProofQuestion: question.question,
    };
  }

  protected proofPackageStatus(data: ProgramDetailResponse) {
    return deriveProofPackageStatus(this.programReviewMetrics(data, true), data.rollup);
  }

  protected proofPackageTone(data: ProgramDetailResponse): ProgramReviewTone | undefined {
    return deriveProofPackageTone(this.proofPackageStatus(data));
  }

  protected proofPackageReadinessLine(data: ProgramDetailResponse) {
    const metrics = this.programReviewMetrics(data, true);
    const status = this.proofPackageStatus(data);
    return deriveProofPackageReadinessLine(status, metrics);
  }

  protected programHealth(data: ProgramDetailResponse): ProgramHealth {
    const metrics = this.programReviewMetrics(data, true);
    const upcomingHighImpactNotReady = flattenProgramTimelineInitiatives(data.program.initiatives)
      .flatMap((initiative) => initiative.valueMarkers)
      .filter(
        (marker) =>
          marker.timing === 'upcoming' &&
          marker.impactScore >= 7 &&
          !(marker.contributionClaims ?? []).some(
            (claim) => getBriefingReadiness(claim) === 'ready',
          ),
      ).length;
    return classifyProgramHealth({
      totalValueItems: data.rollup.incrementalValueItems,
      readyToBrief: metrics.ready,
      needsEvidence: metrics.needsEvidence,
      needsValidation: metrics.needsValidation + metrics.needsRevision,
      atRiskOrAttentionNeeded: metrics.atRisk + data.rollup.atRiskValueItems,
      upcomingHighImpactNotReady,
      staleEvidence: metrics.stale,
      valueItemsWithoutClaims: Math.max(0, data.rollup.incrementalValueItems - metrics.claims),
    });
  }

  protected evidenceMaturitySignals(
    data: ProgramDetailResponse,
    review: { nextReviewLabel: string },
  ): EvidenceMaturitySignal[] {
    const metrics = this.programReviewMetrics(data, true);
    const nextReview = review.nextReviewLabel.includes('Next review')
      ? review.nextReviewLabel.replace('Next review: ', '')
      : 'Set before LT readout';
    return [
      {
        label: 'claims with proof',
        value: metrics.claims ? `${metrics.claimsWithEvidence}/${metrics.claims}` : '0',
        tone: metrics.claimsWithEvidence ? 'good' : 'attention',
      },
      {
        label: 'ready for review',
        value: metrics.ready,
        tone: metrics.ready ? 'good' : undefined,
      },
      {
        label: 'needs validation',
        value: metrics.needsValidation + metrics.needsEvidence + metrics.stale,
        tone:
          metrics.needsValidation + metrics.needsEvidence + metrics.stale ? 'attention' : 'good',
      },
      {
        label: 'next value review',
        value: nextReview,
        tone: nextReview === 'Set before LT readout' ? 'attention' : 'upcoming',
      },
    ];
  }

  protected executiveScanNarrative(data: ProgramDetailResponse) {
    const outcomes = this.executiveOutcomeFocus(data)
      .slice(0, 2)
      .map((outcome) => outcome.name)
      .join(' / ');
    const decision = this.programReviewDecision(data);
    const proofMoment = this.nextProofMoment(data);
    const proofCue = proofMoment
      ? `"${proofMoment.marker.title}" is the next proof item to review.`
      : 'The next proof point still needs to be defined.';
    if (outcomes) {
      return `${data.program.name} is building its value thesis around ${outcomes}. ${proofCue} ${decision.recommendation}`;
    }
    return `${data.program.name} needs supported outcome links before the value thesis is ready for leadership. ${proofCue}`;
  }

  protected programSoWhatBrief(data: ProgramDetailResponse) {
    const outcomes = this.executiveOutcomeFocus(data)
      .slice(0, 2)
      .map((outcome) => outcome.name)
      .join(' / ');
    const metrics = this.programReviewMetrics(data, true);
    const attentionItem = this.topExecutiveAttentionItem(data);
    const landing = outcomes || this.primaryProgramValueStatement(data);
    const repairCount = metrics.needsEvidence + metrics.needsValidation + metrics.stale;
    const forecastCount = metrics.forecast + data.rollup.upcomingValueItems;
    if (attentionItem) {
      return `Value is landing through ${landing}. ${attentionItem.title} is the leadership attention item before this program story is briefed.`;
    }
    if (repairCount > 0) {
      return `Value is landing through ${landing}. ${repairCount} proof ${repairCount === 1 ? 'thread needs' : 'threads need'} evidence or validation before this program is ready to brief.`;
    }
    return `Value is landing through ${landing}. ${metrics.ready} ${metrics.ready === 1 ? 'story is' : 'stories are'} ready to brief while ${forecastCount} forecast ${forecastCount === 1 ? 'item remains' : 'items remain'} clearly labeled Forecast.`;
  }

  protected programValueChainMarkers(data: ProgramDetailResponse) {
    return flattenProgramTimelineInitiatives(data.program.initiatives).flatMap(
      (initiative) => initiative.valueMarkers,
    );
  }

  protected programLeadershipDecisionLedger(data: ProgramDetailResponse) {
    const sources = flattenProgramTimelineInitiatives(data.program.initiatives).flatMap(
      (initiative) =>
        initiative.valueMarkers.map((marker) =>
          timelineMarkerToDecisionSource(marker, {
            programName: data.program.name,
            initiativeName: initiative.shortTitle || initiative.title,
            ownerName: initiative.owner?.displayName || initiative.sponsorName,
          }),
        ),
    );
    return buildLeadershipDecisionLedger({ sources, limit: 4 });
  }

  protected programExecutiveAttentionQueue(data: ProgramDetailResponse) {
    const detailHref = `/programs/${data.program.id}`;
    const sources = flattenProgramTimelineInitiatives(data.program.initiatives).flatMap(
      (initiative): ExecutiveAttentionQueueSource[] => {
        const markers = this.markersForInitiativeTree(initiative, false);
        const markerSources = initiative.valueMarkers.map((marker) =>
          timelineMarkerToAttentionSource(marker, {
            programName: data.program.name,
            initiativeName: initiative.shortTitle || initiative.title,
            detailHref,
          }),
        );
        if (markers.length) {
          return markerSources;
        }
        return [
          {
            id: `initiative-${initiative.id}`,
            title: initiative.shortTitle || initiative.title,
            businessOutcome:
              initiative.beneficiarySummary ||
              initiative.description ||
              'Roadmap work needs an incremental value item before leadership can brief it.',
            programName: data.program.name,
            initiativeName: initiative.shortTitle || initiative.title,
            dueDate: initiative.endDate ?? initiative.startDate,
            impactScore: initiative.averageImpactScore,
            valueItemCount: 0,
            contributionClaims: [],
            detailHref,
          },
        ];
      },
    );
    return buildExecutiveAttentionQueue({ sources, limit: 5 });
  }

  protected executiveOutcomeFocus(data: ProgramDetailResponse): ExecutiveOutcomeFocus[] {
    const ledgerRows = this.programOutcomeLedger(data).slice(0, 3);
    if (ledgerRows.length) {
      return ledgerRows.map((row) => {
        const needsAttention = row.atRiskCount || row.needsReviewCount;
        const hasEvidence = row.strongestEvidenceLabel !== 'Missing value link';
        return {
          name: row.outcomeName,
          detail: `${row.influencedByLabel}; strongest source proof: ${row.strongestEvidenceLabel}.`,
          readinessLabel: needsAttention
            ? 'Needs decision'
            : hasEvidence
              ? 'On track'
              : 'Missing value link',
          tone: needsAttention ? 'attention' : hasEvidence ? 'good' : 'upcoming',
        };
      });
    }

    return this.topKpiFocus(data)
      .slice(0, 3)
      .map((kpi) => ({
        name: this.operationalMetricValue(kpi).replace(/^Influences /, ''),
        detail: `${kpi.relatedValueItemCount} linked proof point${kpi.relatedValueItemCount === 1 ? '' : 's'}; ${this.outcomeNextProof(kpi).toLowerCase()}.`,
        readinessLabel: this.outcomeStoryReadiness(kpi),
        tone: this.outcomeStoryReadinessTone(kpi),
      }));
  }

  protected executiveScanCards(data: ProgramDetailResponse): ExecutiveScanCard[] {
    const metrics = this.programReviewMetrics(data, true);
    const reviewCue = this.programReviewCue(data);
    const proofMoment = this.nextProofMoment(data);
    const proofQuestion = proofMoment
      ? this.proofQuestionForMarker(proofMoment.marker, proofMoment.initiative)
      : {
          title: 'Proof point needed',
          question: 'Define the next evidence-backed value proof before leadership readout.',
        };
    const evidenceNeeded =
      metrics.needsEvidence +
      metrics.needsValidation +
      metrics.stale +
      (!metrics.claims ? data.rollup.incrementalValueItems : 0);
    const forecastOrTracking = metrics.forecast || data.rollup.upcomingValueItems;
    const sponsorAttention = this.programAttentionCount(data);

    return [
      {
        label: 'Delivered',
        value: metrics.ready || '0',
        detail: metrics.ready
          ? 'Value links have source proof, attribution context, and briefing posture for leadership discussion.'
          : 'No claim is ready to brief without additional proof or validation.',
        tone: metrics.ready ? 'good' : undefined,
      },
      {
        label: 'Upcoming',
        value: forecastOrTracking || '0',
        detail: forecastOrTracking
          ? 'Upcoming or forecast value is visible, but it stays separate from realized proof.'
          : 'No forecast proof points are active in the current review lens.',
        tone: forecastOrTracking ? 'upcoming' : undefined,
      },
      {
        label: 'Missing value link',
        value: evidenceNeeded || 'Covered',
        detail: evidenceNeeded
          ? 'Value links or proof points need source proof, validation, review refresh, or supported outcome links.'
          : 'Current filtered value links have supporting proof records.',
        tone: evidenceNeeded ? 'attention' : 'good',
      },
      {
        label: 'Needs decision',
        value: sponsorAttention || 'None flagged',
        detail: reviewCue.detail,
        tone: sponsorAttention ? 'attention' : undefined,
      },
      {
        label: 'Next review / proof step',
        value: this.truncateText(proofQuestion.title, 42),
        detail: proofQuestion.question,
        tone: proofMoment
          ? this.markerNeedsAttention(proofMoment.marker, proofMoment.initiative)
            ? 'attention'
            : proofMoment.marker.timing === 'upcoming'
              ? 'upcoming'
              : 'good'
          : 'attention',
      },
    ];
  }

  protected primaryProgramMetrics(data: ProgramDetailResponse): ExecutiveScanCard[] {
    return this.executiveScanCards(data).slice(0, 4);
  }

  protected topExecutiveAttentionItem(data: ProgramDetailResponse): ExecutiveAttentionItem | null {
    return this.executiveAttentionItems(data)[0] ?? null;
  }

  protected programBriefCaveats(data: ProgramDetailResponse) {
    const metrics = this.programReviewMetrics(data, true);
    const caveats = [this.proofPackageReadinessLine(data)];
    if (metrics.forecast || data.rollup.upcomingValueItems) {
      caveats.push(
        'Forecast and upcoming value remain separate from realized proof until source proof is reviewed.',
      );
    }
    const financeCaveat = this.programBriefFinanceCaveat(data);
    if (financeCaveat) {
      caveats.push(financeCaveat);
    }
    if (metrics.needsEvidence + metrics.needsValidation + metrics.stale > 0) {
      caveats.push(
        'Proof, attribution, or review freshness gaps must be resolved before value is briefed as realized.',
      );
    }
    caveats.push(
      'OutcomeLine maps roadmap contribution evidence; external operating systems remain the source of record for KPI baselines.',
    );
    return [...new Set(caveats)];
  }

  private programBriefFinanceCaveat(data: ProgramDetailResponse) {
    const summaries = flattenProgramTimelineInitiatives(data.program.initiatives)
      .flatMap((initiative) =>
        initiative.valueMarkers.map((marker) =>
          financeConfidenceForValueItem(this.timelineMarkerAsValueItem(marker, initiative)),
        ),
      )
      .filter((summary) => summary.isFinanciallyRelevant);

    if (!summaries.length) {
      return null;
    }

    const selected = this.strongestProgramFinanceSummary(summaries);
    const proofPointCount = new Set(
      summaries.flatMap((summary) => summary.relatedValueItemIds),
    ).size;
    const financialClaimCount = summaries.reduce(
      (total, summary) => total + summary.financialClaimCount,
      0,
    );
    const displayProofPointCount = proofPointCount || summaries.length;
    const proofPointCopy = `${displayProofPointCount} financial proof ${
      displayProofPointCount === 1 ? 'point' : 'points'
    }`;
    const claimCopy = financialClaimCount
      ? ` across ${financialClaimCount} financial ${financialClaimCount === 1 ? 'claim' : 'claims'}`
      : '';

    if (selected.state === 'financiallyValidated') {
      return `Finance validation: ${proofPointCopy}${claimCopy} has Finance evidence attached; keep source proof current before briefing realized financial benefit.`;
    }
    if (selected.state === 'financeReviewedForecast') {
      return `Finance validation: ${proofPointCopy}${claimCopy} is still ${selected.label}; keep it labeled Forecast until actual release or savings are validated.`;
    }
    if (selected.state === 'operationallyEvidenced') {
      return `Finance validation: ${proofPointCopy}${claimCopy} has operational proof, but Finance validation is not attached; brief it as operational evidence, not realized financial benefit.`;
    }
    return `Finance validation: ${proofPointCopy}${claimCopy} needs Finance or source evidence before savings, cost avoidance, or capital-release language.`;
  }

  private strongestProgramFinanceSummary(
    summaries: FinanceConfidenceSummary[],
  ): FinanceConfidenceSummary {
    return [...summaries].sort(
      (a, b) =>
        PROGRAM_BRIEF_FINANCE_PRIORITY[a.state] - PROGRAM_BRIEF_FINANCE_PRIORITY[b.state],
    )[0]!;
  }

  private timelineMarkerAsValueItem(
    marker: TimelineMarker,
    initiative: TimelineInitiative,
  ): IncrementalValueItem {
    return {
      id: marker.id,
      initiativeId: initiative.id,
      sourceTemplateTitle: marker.sourceTemplateTitle,
      valueCategoryId: marker.valueCategoryId,
      title: marker.title,
      outcomeStatement: marker.outcomeStatement,
      technicalInputSummary: marker.technicalInputSummary,
      impactScore: marker.impactScore,
      impactLabel: marker.impactLabel,
      quantificationType: marker.quantificationType ?? 'directional',
      confidenceLevel: marker.confidenceLevel,
      beneficiaryType: marker.beneficiaryType,
      startDate: marker.startDate,
      endDate: marker.endDate ?? null,
      isPointInTime: !marker.endDate,
      evidenceSummary: marker.evidenceSummary,
      notes: marker.notes,
      kpiIds: marker.kpis.map((kpi) => kpi.id),
      linkedKPIs: marker.kpis,
      contributionClaims: marker.contributionClaims,
      valueCategory: {
        id: marker.valueCategoryId,
        categoryKey: marker.valueCategoryName.toLowerCase().replace(/\s+/g, '-'),
        categoryName: marker.valueCategoryName,
        description: marker.valueCategoryName,
        colorToken: 'slate',
      },
      initiative,
      createdBy: initiative.owner,
      updatedAt: marker.updatedAt ?? `${marker.startDate}T00:00:00.000Z`,
    };
  }

  private programEngineeringReadinessRollups(
    data: ProgramDetailResponse,
  ): Array<{ initiative: TimelineInitiative; rollup: ManufacturingEngineeringReadinessRollup }> {
    const areaById = this.areaById();
    const categoryById = new Map(this.categories().map((category) => [category.id, category]));
    const subTypeById = new Map(this.subTypes().map((subType) => [subType.id, subType]));
    const kpiById = new Map(this.kpis().map((kpi) => [kpi.id, kpi]));

    return flattenProgramTimelineInitiatives(data.program.initiatives)
      .map((initiative) => ({
        initiative,
        rollup: deriveManufacturingEngineeringReadiness({
          initiative,
          valueItems: initiative.valueMarkers.map((marker) =>
            this.timelineMarkerAsValueItem(marker, initiative),
          ),
          program: data.program,
          area: areaById.get(initiative.businessAreaId) ?? areaById.get(data.program.businessAreaId),
          categoryById,
          subTypeById,
          kpiById,
        }),
      }))
      .filter(({ rollup }) => rollup.isRelevant);
  }

  private topEngineeringTopicLabels(
    rollups: Array<{ initiative: TimelineInitiative; rollup: ManufacturingEngineeringReadinessRollup }>,
  ) {
    const counts = new Map<string, number>();
    for (const { rollup } of rollups) {
      for (const topic of rollup.topics) {
        counts.set(topic.label, (counts.get(topic.label) ?? 0) + Math.max(topic.count, 1));
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 3)
      .map(([label]) => label);
  }

  private nextEngineeringProofStep(
    rollups: Array<{ initiative: TimelineInitiative; rollup: ManufacturingEngineeringReadinessRollup }>,
  ) {
    return (
      rollups.find(({ rollup }) =>
        rollup.relatedValueItems.some((item) => item.evidenceState === 'evidenceNeeded'),
      )?.rollup.nextProofStep ??
      rollups.find(({ rollup }) =>
        rollup.relatedValueItems.some((item) => item.evidenceState === 'needsValidation'),
      )?.rollup.nextProofStep ??
      rollups.find(({ rollup }) =>
        rollup.relatedValueItems.some((item) => item.evidenceState === 'forecast'),
      )?.rollup.nextProofStep ??
      'Keep manufacturing engineering proof current for the next operating review.'
    );
  }

  protected executiveAttentionItems(data: ProgramDetailResponse): ExecutiveAttentionItem[] {
    const review = this.programValueReview(data);
    const reviewItems = [...review.atRiskClaims, ...review.claimsNeedingAttention]
      .slice(0, 3)
      .map((item) => ({
        title: item.title,
        context: item.context,
        cue: item.cue,
        tone: item.tone,
      }));
    if (reviewItems.length) {
      return reviewItems;
    }

    const cue = this.programReviewCue(data);
    if (
      cue.headline.startsWith('Next review') ||
      cue.headline === 'Evidence cadence not yet established'
    ) {
      return [];
    }
    return [
      {
        title: cue.headline,
        context: data.program.name,
        cue: cue.detail,
        tone: 'attention',
      },
    ];
  }

  protected programValueCaptureMetrics(data: ProgramDetailResponse): ProgramValueCaptureMetric[] {
    const initiatives = flattenProgramTimelineInitiatives(data.program.initiatives);
    const markers = initiatives.flatMap((initiative) => initiative.valueMarkers);
    const initiativesWithValue = initiatives.filter(
      (initiative) => initiative.valueMarkers.length,
    ).length;
    const initiativesMissingValue = Math.max(0, initiatives.length - initiativesWithValue);
    const forecastOnlyItems = markers.filter((marker) => this.markerIsForecastOnly(marker)).length;
    const actualOrValidatedItems = markers.filter((marker) =>
      this.markerHasActualValue(marker),
    ).length;
    const evidenceGaps = markers.filter((marker) => this.markerHasEvidenceGap(marker)).length;
    return [
      {
        label: 'Total initiatives',
        value: initiatives.length,
        detail: 'Program workstreams and child phases in the value story.',
      },
      {
        label: 'With Incremental Value Items',
        value: initiativesWithValue,
        detail: initiativesWithValue
          ? 'These initiatives already have at least one Incremental Value Item.'
          : 'Add incremental value items to show what business value lands over time.',
        tone: initiativesWithValue ? 'good' : 'attention',
      },
      {
        label: 'Missing Incremental Value Items',
        value: initiativesMissingValue,
        detail: initiativesMissingValue
          ? 'Add a proof point where workstreams have no business outcome attached.'
          : 'Every initiative has at least one Incremental Value Item.',
        tone: initiativesMissingValue ? 'attention' : 'good',
      },
      {
        label: 'Upcoming Value Items',
        value: forecastOnlyItems,
        detail: forecastOnlyItems
          ? 'Upcoming value is visible but should stay separate from actual proof.'
          : 'No forecast-only Incremental Value Items in this program story.',
        tone: forecastOnlyItems ? 'upcoming' : undefined,
      },
      {
        label: 'Delivered Value Items',
        value: actualOrValidatedItems,
        detail: actualOrValidatedItems
          ? 'Actual/Observed proof is available for briefing.'
          : 'Capture Actual/Observed proof when evidence supports briefing it.',
        tone: actualOrValidatedItems ? 'good' : undefined,
      },
      {
        label: 'Missing value link',
        value: evidenceGaps,
        detail: evidenceGaps
          ? 'Some value items need proof, validation, or readiness follow-up.'
          : 'Value items have usable evidence posture.',
        tone: evidenceGaps ? 'attention' : 'good',
      },
    ];
  }

  protected valueCaptureFocusInitiative(data: ProgramDetailResponse) {
    const initiatives = flattenProgramTimelineInitiatives(data.program.initiatives);
    return (
      initiatives.find((initiative) => this.initiativeNeedsValueCaptureReview(initiative)) ??
      initiatives[0]
    );
  }

  protected reviewValueCaptureGaps() {
    this.valueCaptureGapsOnly.set(true);
    this.timingFilter = 'all';
    this.kpiFilter = '';
    this.creationNotice.set(
      'Showing workstreams missing value items, still forecast-only, or needing evidence follow-up.',
    );
  }

  protected copyProgramBrief(data: ProgramDetailResponse) {
    const decision = this.executiveDecisionHeader(data);
    const text = buildRoadmapNarrativeBrief({
      name: data.program.name,
      businessOutcome: this.primaryProgramValueStatement(data),
      timing: this.valueTimingStory().headline,
      readiness: decision
        ? `${decision.evidencePackageStatus}; ${decision.realizationPosture}`
        : this.programReviewCue(data).headline,
      evidenceCaveat: decision?.evidenceTone === 'attention' ? decision.evidenceDetail : undefined,
      programName: data.program.name,
    });
    copyTextToClipboard(text)
      .then(() => this.showCopyNotice('Program brief copied'))
      .catch(() => this.showCopyNotice('Could not copy brief'));
  }

  private showCopyNotice(message: string) {
    this.copyNotice.set(message);
    setTimeout(() => {
      if (this.copyNotice() === message) {
        this.copyNotice.set('');
      }
    }, 2200);
  }

  protected initiativeValueCaptureStatus(
    initiative: TimelineInitiative,
  ): InitiativeValueCaptureStatus {
    const markers = this.markersForInitiativeTree(initiative, false);
    if (!markers.length) {
      return {
        label: 'Missing value link',
        detail: 'Add an incremental value item to show what value lands over time.',
        tone: 'attention',
      };
    }
    if (markers.some((marker) => this.markerHasEvidenceGap(marker))) {
      return {
        label: 'Missing value link',
        detail: 'Evidence, validation, or readiness needs follow-up.',
        tone: 'attention',
      };
    }
    if (markers.some((marker) => this.markerIsReadyToBrief(marker))) {
      return {
        label: 'Delivered',
        detail: 'At least one proof point has briefing-ready evidence.',
        tone: 'good',
      };
    }
    if (markers.some((marker) => this.markerHasActualValue(marker))) {
      return {
        label: 'Delivered',
        detail: 'Actual/Observed value has been captured.',
        tone: 'good',
      };
    }
    if (markers.every((marker) => this.markerIsForecastOnly(marker))) {
      return {
        label: 'Upcoming',
        detail: 'The value story is forecast-only until proof is reviewed.',
        tone: 'upcoming',
      };
    }
    return {
      label: 'On track',
      detail: 'Value items exist; keep evidence and review posture current.',
      tone: 'upcoming',
    };
  }

  protected initiativeNeedsFirstValueItem(initiative: TimelineInitiative) {
    return !this.markersForInitiativeTree(initiative, false).length;
  }

  protected workstreamComparison(initiative: TimelineInitiative): WorkstreamComparison {
    const markers = this.markersForInitiativeTree(initiative, true);
    const claims = markers.flatMap((marker) => marker.contributionClaims ?? []);
    const delivered = markers.filter((marker) => marker.timing === 'recent').length;
    const upcoming = markers.filter((marker) => marker.timing === 'upcoming').length;
    const attention = markers.filter((marker) =>
      this.markerNeedsAttention(marker, initiative),
    ).length;
    const outcomes = this.outcomesForMarkers(markers);
    const nextProof = this.nextProofMomentForInitiative(initiative);
    const proofQuestion = nextProof
      ? this.proofQuestionForMarker(nextProof, initiative)
      : {
          title: 'Proof point needed',
          question: 'What evidence will show this workstream is creating supported business value?',
        };
    const status = this.workstreamStatus(
      initiative,
      markers,
      claims,
      delivered,
      upcoming,
      attention,
      outcomes,
    );
    const evidence = this.workstreamEvidenceMaturity(claims, markers, attention);
    return {
      proofStatement: this.workstreamProofStatement(initiative, markers),
      statusLabel: status.label,
      statusTone: status.tone,
      evidenceLabel: evidence.label,
      evidenceTone: evidence.tone,
      nextProofTitle: proofQuestion.title,
      nextProofQuestion: proofQuestion.question,
      outcomesLabel: outcomes.length ? outcomes.slice(0, 2).join(' / ') : 'Outcome link needed',
      outcomesDetail: outcomes.length
        ? `${outcomes.length} supported business outcome${outcomes.length === 1 ? '' : 's'} connected to this workstream.`
        : 'Link proof points to supported business outcomes before leadership review.',
      quietMetrics: [
        { label: 'delivered', value: delivered },
        { label: 'upcoming', value: upcoming },
        { label: 'review cues', value: attention },
      ],
    };
  }

  private programReviewDecision(data: ProgramDetailResponse) {
    const metrics = this.programReviewMetrics(data, true);
    return deriveProgramReviewDecision(
      metrics,
      data.rollup,
      metrics.nextReviewDate ? this.shortDate(metrics.nextReviewDate) : '',
    );
  }

  private programReviewMetrics(data: ProgramDetailResponse, applyFilters = false) {
    return buildProgramReviewMetrics(this.programContributionClaims(data, applyFilters));
  }

  private nextProofMoment(data: ProgramDetailResponse) {
    const rows = flattenProgramTimelineInitiatives(data.program.initiatives);
    const candidates = rows.flatMap((initiative) =>
      initiative.valueMarkers.map((marker) => ({
        initiative,
        marker,
      })),
    );
    const attention = candidates
      .filter(({ marker, initiative }) => this.markerNeedsAttention(marker, initiative))
      .sort((a, b) => a.marker.startDate.localeCompare(b.marker.startDate))[0];
    const upcoming = candidates
      .filter(({ marker }) => marker.timing === 'upcoming')
      .sort((a, b) => a.marker.startDate.localeCompare(b.marker.startDate))[0];
    const recent = candidates
      .filter(({ marker }) => marker.timing === 'recent')
      .sort((a, b) => b.marker.startDate.localeCompare(a.marker.startDate))[0];
    return attention ?? upcoming ?? recent;
  }

  private nextProofMomentForInitiative(initiative: TimelineInitiative) {
    const markers = this.markersForInitiativeTree(initiative, true);
    return (
      markers
        .filter((marker) => this.markerNeedsAttention(marker, initiative))
        .sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ??
      markers
        .filter((marker) => marker.timing === 'upcoming')
        .sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ??
      markers
        .filter((marker) => marker.timing === 'recent')
        .sort((a, b) => b.startDate.localeCompare(a.startDate))[0]
    );
  }

  private proofQuestionForMarker(marker: TimelineMarker, initiative: TimelineInitiative) {
    const claim = marker.contributionClaims?.[0];
    const outcome = claim ? outcomeMetricById(claim.outcomeMetricId)?.name : undefined;
    if (claim && this.claimNeedsAttention(claim)) {
      return {
        title: marker.title,
        question: `Can ${initiative.shortTitle || initiative.title} validate ${outcome ?? 'the supported outcome'} before this is used as leadership proof?`,
      };
    }
    if (marker.timing === 'upcoming') {
      return {
        title: marker.title,
        question: `Will this proof point provide credible evidence for ${outcome ?? 'the claimed business outcome'}?`,
      };
    }
    if (marker.timing === 'recent') {
      return {
        title: marker.title,
        question: 'Is this delivered proof validated enough for executive readout?',
      };
    }
    return {
      title: marker.title,
      question: 'What review evidence makes this proof point credible for leadership?',
    };
  }

  private markersForInitiativeTree(initiative: TimelineInitiative, applyFilters = true) {
    return this.initiativeWithDescendants(initiative).flatMap((candidate) =>
      applyFilters ? this.filteredMarkers(candidate) : candidate.valueMarkers,
    );
  }

  private initiativeWithDescendants(initiative: TimelineInitiative) {
    return [initiative, ...this.childHierarchyRows(initiative.id).map((row) => row.initiative)];
  }

  private workstreamStatus(
    initiative: TimelineInitiative,
    markers: TimelineMarker[],
    claims: ValueItemContributionClaim[],
    delivered: number,
    upcoming: number,
    attention: number,
    outcomes: string[],
  ) {
    if (this.isInitiativeAtRisk(initiative) || attention) {
      return {
        label: 'Needs decision',
        detail: 'Review proof quality, blockers, or claim posture before leadership readout.',
        tone: 'attention' as ProgramReviewTone,
      };
    }
    if (!markers.length || !outcomes.length) {
      return {
        label: 'Missing value link',
        detail: 'Add proof points and supported business outcome links.',
        tone: 'attention' as ProgramReviewTone,
      };
    }
    if (delivered && !upcoming) {
      return {
        label: 'Delivered',
        detail: 'Delivered proof is available for this workstream.',
        tone: 'good' as ProgramReviewTone,
      };
    }
    if (
      claims.length &&
      claims.every((claim) =>
        ['hypothesized', 'planned', 'forecasted'].includes(claim.realizationStatus),
      )
    ) {
      return {
        label: 'Forecast',
        detail: 'The value story is still forecast until proof is reviewed.',
        tone: 'upcoming' as ProgramReviewTone,
      };
    }
    return {
      label: upcoming ? 'Upcoming' : 'Delivered',
      detail: upcoming ? 'Next proof moment is scheduled.' : 'Proof is available for review.',
      tone: upcoming ? ('upcoming' as ProgramReviewTone) : ('good' as ProgramReviewTone),
    };
  }

  private workstreamEvidenceMaturity(
    claims: ValueItemContributionClaim[],
    markers: TimelineMarker[],
    attention: number,
  ) {
    const evidenceCount = claims.reduce(
      (total, claim) => total + (claim.evidenceSignals?.length ?? 0),
      0,
    );
    const ready = claims.some((claim) => getBriefingReadiness(claim) === 'ready');
    if (attention) {
      return {
        label: 'Review required',
        detail: 'Evidence, validation, or attribution needs review.',
        tone: 'attention' as ProgramReviewTone,
      };
    }
    if (ready) {
      return {
        label: 'Evidence ready',
        detail: 'Proof package can support leadership discussion.',
        tone: 'good' as ProgramReviewTone,
      };
    }
    if (evidenceCount) {
      return {
        label: 'Evidence emerging',
        detail: `${evidenceCount} proof signal${evidenceCount === 1 ? '' : 's'} attached.`,
        tone: 'upcoming' as ProgramReviewTone,
      };
    }
    if (claims.length || markers.length) {
      return {
        label: 'Upcoming',
        detail: 'A value story exists, but validation evidence is still needed.',
        tone: 'upcoming' as ProgramReviewTone,
      };
    }
    return {
      label: 'Watch',
      detail: 'Attach evidence before using this value story in a brief.',
      tone: 'attention' as ProgramReviewTone,
    };
  }

  private workstreamProofStatement(initiative: TimelineInitiative, markers: TimelineMarker[]) {
    const proof =
      markers.find((marker) => marker.timing === 'recent') ??
      markers.find((marker) => marker.timing === 'upcoming');
    if (proof) {
      return this.truncateText(proof.outcomeStatement, 150);
    }
    return this.truncateText(
      initiative.description ||
        initiative.beneficiarySummary ||
        'Define the proof statement this workstream will support.',
      150,
    );
  }

  protected valueDrawerPrograms() {
    const program = this.detail()?.program;
    return program ? [program] : [];
  }

  protected valueDrawerInitiatives() {
    const programId = this.detail()?.program.id;
    const selectedValueItem = this.selectedValueItem();
    const initiatives = this.flatInitiatives();
    const scopedInitiatives = programId
      ? initiatives.filter((initiative) => initiative.programId === programId)
      : initiatives;
    if (!selectedValueItem) {
      return scopedInitiatives;
    }
    const selectedInitiative = this.initiativeById().get(selectedValueItem.initiativeId);
    if (
      selectedInitiative &&
      !scopedInitiatives.some((initiative) => initiative.id === selectedInitiative.id)
    ) {
      return [selectedInitiative, ...scopedInitiatives];
    }
    return scopedInitiatives;
  }

  protected filteredTopLevelInitiatives() {
    return this.topLevelInitiatives().filter((initiative) => this.initiativeVisible(initiative));
  }

  protected programMiniRoadmapRows(data: ProgramDetailResponse): ProgramMiniRoadmapRow[] {
    const bounds = this.programTimelineBounds(data);
    return this.filteredTopLevelInitiatives()
      .slice(0, 6)
      .map((initiative) => {
        const startPercent = this.timelinePercent(initiative.startDate, bounds.start, bounds.end);
        const rawEndPercent = this.timelinePercent(
          initiative.endDate ?? initiative.startDate,
          bounds.start,
          bounds.end,
        );
        const widthPercent = Math.max(8, rawEndPercent - startPercent);
        const proof = this.nextProofMomentForInitiative(initiative);
        const proofPercent = proof
          ? this.timelinePercent(proof.startDate, bounds.start, bounds.end)
          : Math.min(98, startPercent + widthPercent);
        const needsReview =
          this.isInitiativeAtRisk(initiative) ||
          this.markersForInitiativeTree(initiative, true).some((marker) =>
            this.markerNeedsAttention(marker, initiative),
          );

        return {
          id: initiative.id,
          proofId: proof?.id,
          title: this.truncateText(initiative.shortTitle || initiative.title, 56),
          startPercent,
          widthPercent: Math.min(100 - startPercent, widthPercent),
          proofPercent,
          proofLabel: proof
            ? proof.timing === 'recent'
              ? 'Delivered proof'
              : 'Next proof'
            : 'Missing value link',
          tone: needsReview ? 'attention' : proof?.timing === 'upcoming' ? 'upcoming' : 'good',
        };
      });
  }

  protected programMiniRoadmapMonths(data: ProgramDetailResponse) {
    const bounds = this.programTimelineBounds(data);
    const midpoint = new Date((bounds.start.getTime() + bounds.end.getTime()) / 2);
    return [bounds.start, midpoint, bounds.end]
      .map((date) => this.monthYearLabel(date))
      .filter((label, index, labels) => labels.indexOf(label) === index);
  }

  protected impactTone(score: number): ProgramReviewTone | undefined {
    if (!score) {
      return undefined;
    }
    if (score >= 7.5) {
      return 'good';
    }
    if (score >= 4.5) {
      return 'upcoming';
    }
    return 'attention';
  }

  protected prioritySignalLabel(score: number) {
    const band = this.impactBandLabel(score);
    if (band === 'Unscored') {
      return 'Priority cue unscored';
    }
    return `Priority cue ${band.toLowerCase()}`;
  }

  protected filteredChildrenOf(parentId: string): TimelineInitiative[] {
    return this.childrenOf(parentId).filter((initiative) => this.initiativeVisible(initiative));
  }

  protected visibleChildHierarchyRows(parentId: string) {
    return this.childHierarchyRows(parentId).filter((row) =>
      this.initiativeVisible(row.initiative),
    );
  }

  protected eligibleChildInitiatives(parent: TimelineInitiative) {
    const excludedIds = new Set([
      parent.id,
      ...this.childHierarchyRows(parent.id).map((row) => row.initiative.id),
    ]);
    return this.flatInitiatives()
      .filter((initiative) => !excludedIds.has(initiative.id) && !initiative.parentInitiativeId)
      .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title));
  }

  protected blockedChildCandidates(parent: TimelineInitiative): BlockedChildCandidate[] {
    const excludedIds = new Set([
      parent.id,
      ...this.childHierarchyRows(parent.id).map((row) => row.initiative.id),
    ]);
    return this.flatInitiatives()
      .filter(
        (initiative) =>
          !excludedIds.has(initiative.id) &&
          Boolean(initiative.parentInitiativeId) &&
          initiative.parentInitiativeId !== parent.id,
      )
      .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title))
      .map((initiative) => ({
        initiative,
        parent: this.parentForInitiative(initiative.id),
      }));
  }

  protected filteredMarkers(initiative: TimelineInitiative) {
    return initiative.valueMarkers.filter((marker) => this.markerVisible(marker, initiative));
  }

  protected proofPointRow(
    marker: TimelineMarker,
    initiative: TimelineInitiative,
  ): ProgramProofPointRow {
    return {
      id: marker.id,
      title: marker.title,
      outcomeStatement: marker.outcomeStatement,
      timing: this.markerTiming(marker, initiative),
      timingLabel: this.proofTimingLabel(marker, initiative),
      chips: [
        this.markerEvidenceLabel(marker),
        marker.valueCategoryName,
        ...marker.kpis.slice(0, 2).map((kpi) => this.compactOperationalKpiChip(kpi)),
        ...this.markerContributionChips(marker),
      ],
      dateLabel: this.shortDate(marker.startDate),
      needsReview: this.markerNeedsAttention(marker, initiative),
    };
  }

  protected filteredInitiativeCount() {
    return this.flatInitiativesWithFilters().length;
  }

  protected filteredKpiRollups(data: ProgramDetailResponse) {
    const query = this.roadmapSearch.trim();
    const rollups = this.kpiFilter
      ? data.kpiRollups.filter((kpi) => kpi.kpiId === this.kpiFilter)
      : [...data.kpiRollups].sort((a, b) => b.relatedValueItemCount - a.relatedValueItemCount);

    const searchFiltered = query
      ? rollups.filter(
          (kpi) =>
            scoreSearchDocument(query, {
              title: kpi.kpiName,
              fields: [
                { role: 'metadata', value: this.operationalCapabilityLabel(kpi) },
                { role: 'metadata', value: this.operationalPrimaryKpiName(kpi) },
                { role: 'metadata', value: this.operationalSupportingKpis(kpi).join(' ') },
                { role: 'body', value: this.operationalLeadershipInterpretation(kpi) },
                { role: 'body', value: kpi.mostRecentDeliveredValueItem?.title },
                { role: 'body', value: kpi.nextUpcomingValueItem?.title },
              ],
            }) > 0,
        )
      : rollups;

    return this.kpiFilter ? searchFiltered : searchFiltered.slice(0, 3);
  }

  protected outcomeStoryReadinessTone(kpi: ProgramDetailKpiRollup): ProgramReviewTone | undefined {
    const claim = this.claimForKpiLike(kpi);
    if (claim && this.claimNeedsAttention(claim)) {
      return 'attention';
    }
    return this.outcomeEvidenceTone(kpi);
  }

  protected outcomeStoryReadiness(kpi: ProgramDetailKpiRollup) {
    const claim = this.claimForKpiLike(kpi);
    if (claim) {
      return this.executiveReadinessLabelForClaim(claim);
    }
    if (kpi.realizedValueItemCount || kpi.mostRecentDeliveredValueItem) {
      return 'Delivered';
    }
    if (kpi.forecastValueItemCount || kpi.nextUpcomingValueItem) {
      return 'Upcoming';
    }
    if (kpi.relatedValueItemCount) {
      return 'Missing value link';
    }
    return 'Missing value link';
  }

  private executiveReadinessLabelForClaim(claim: ValueItemContributionClaim) {
    const readiness = getBriefingReadiness(claim);
    if (readiness === 'ready') return 'Delivered';
    if (readiness === 'needs_evidence') return 'Missing value link';
    if (
      readiness === 'at_risk' ||
      readiness === 'needs_revision' ||
      readiness === 'not_ready' ||
      claim.realizationStatus === 'at_risk'
    ) {
      return 'Needs decision';
    }
    return 'Watch';
  }

  protected outcomeEvidenceStrength(kpi: ProgramDetailKpiRollup) {
    const claim = this.claimForKpiLike(kpi);
    const evidence = evidenceSignalsForClaim(claim?.id);
    const evidenceCount = evidence.length;
    if (evidenceCount) {
      const strongest = evidence.find((signal) => signal.displayValue) ?? evidence[0];
      return `${evidenceCount} signal${evidenceCount === 1 ? '' : 's'}; ${strongest?.displayValue ?? strongest?.signalSummary ?? 'evidence attached'}`;
    }
    if (kpi.mostRecentDeliveredValueItem?.evidenceSummary) {
      return this.truncateText(kpi.mostRecentDeliveredValueItem.evidenceSummary, 72);
    }
    if (kpi.mostRecentDeliveredValueItem || kpi.realizedValueItemCount) {
      return this.outcomeRecentProof(kpi);
    }
    if (kpi.relatedValueItemCount) {
      return 'Roadmap value is linked; source proof is still needed.';
    }
    return 'No source proof attached.';
  }

  protected outcomeAttributionCaveat(kpi: ProgramDetailKpiRollup) {
    const claim = this.claimForKpiLike(kpi);
    if (claim) {
      return `${attributionStrengthLabel(claim.attributionStrength)} contribution; external systems remain source of record.`;
    }
    if (kpi.relatedValueItemCount) {
      return 'Link the proof point to a supported KPI / Metric before executive use.';
    }
    return 'No KPI / Metric value link established.';
  }

  protected outcomeReadinessStep(kpi: ProgramDetailKpiRollup) {
    const claim = this.claimForKpiLike(kpi);
    if (!kpi.relatedValueItemCount) {
      return 'Attach value proof to this outcome.';
    }
    if (!claim) {
      return 'Link proof points to a supported KPI / Metric.';
    }
    if (claim.realizationStatus === 'at_risk') {
      return 'Use sponsor review to unblock or reset the claim.';
    }
    if (contributionClaimReviewBadges(claim).includes('stale_evidence')) {
      return 'Refresh the evidence window before the next readout.';
    }
    if (getBriefingReadiness(claim) === 'needs_evidence') {
      return 'Add measured, observed, or qualitative proof.';
    }
    if (getBriefingReadiness(claim) === 'needs_validation') {
      return 'Validate attribution and realization with the outcome owner.';
    }
    if (kpi.nextUpcomingValueItem) {
      return `Review ${this.truncateText(kpi.nextUpcomingValueItem.title, 58)}.`;
    }
    return 'Set the next value review date.';
  }

  protected outcomeEvidenceTone(kpi: ProgramDetailKpiRollup): ProgramReviewTone | undefined {
    if (kpi.realizedValueItemCount || kpi.mostRecentDeliveredValueItem) {
      return 'good';
    }
    if (kpi.forecastValueItemCount || kpi.nextUpcomingValueItem) {
      return 'upcoming';
    }
    if (!kpi.relatedValueItemCount) {
      return 'attention';
    }
    return undefined;
  }

  protected outcomeEvidenceStatus(kpi: ProgramDetailKpiRollup) {
    if (kpi.realizedValueItemCount || kpi.mostRecentDeliveredValueItem) {
      return 'Delivered proof';
    }
    if (kpi.forecastValueItemCount || kpi.nextUpcomingValueItem) {
      return 'Upcoming';
    }
    if (kpi.relatedValueItemCount) {
      return 'Watch';
    }
    return 'Missing value link';
  }

  protected outcomeRecentProof(kpi: ProgramDetailKpiRollup) {
    const proof = kpi.mostRecentDeliveredValueItem;
    if (proof) {
      return `${this.shortDate(proof.startDate)} / ${this.truncateText(proof.title, 42)}`;
    }
    if (kpi.realizedValueItemCount) {
      return `${kpi.realizedValueItemCount} delivered proof point${kpi.realizedValueItemCount === 1 ? '' : 's'}`;
    }
    return 'No recent proof';
  }

  protected outcomeNextProof(kpi: ProgramDetailKpiRollup) {
    const proof = kpi.nextUpcomingValueItem;
    if (proof) {
      return `${this.shortDate(proof.startDate)} / ${this.truncateText(proof.title, 42)}`;
    }
    if (kpi.forecastValueItemCount) {
      return `${kpi.forecastValueItemCount} forecast proof point${kpi.forecastValueItemCount === 1 ? '' : 's'}`;
    }
    return 'Review cadence needed';
  }

  protected impactBandLabel(score: number) {
    if (score >= 7.5) {
      return 'High';
    }
    if (score >= 4.5) {
      return 'Moderate';
    }
    if (score > 0) {
      return 'Watch';
    }
    return 'Unscored';
  }

  protected activeFilterChips(): ActiveFilterChip[] {
    const chips: ActiveFilterChip[] = [];
    const query = this.roadmapSearch.trim();
    if (query) {
      chips.push({ label: 'Search', value: query });
    }
    if (this.timingFilter !== 'all') {
      chips.push({ label: 'Timing', value: this.timingFilterLabel(this.timingFilter) });
    }
    if (this.initiativeStatusFilter) {
      chips.push({ label: 'Roadmap state', value: this.statusLabel(this.initiativeStatusFilter) });
    }
    if (this.kpiFilter) {
      chips.push({ label: 'Outcome', value: this.kpiFilterLabel(this.kpiFilter) });
    }
    if (this.valueCaptureGapsOnly()) {
      chips.push({ label: 'Value capture', value: 'Gaps' });
    }
    return chips;
  }

  protected visibleProofPointCount() {
    return this.flatInitiatives().reduce(
      (total, initiative) => total + this.filteredMarkers(initiative).length,
      0,
    );
  }

  protected totalProofPointCount() {
    return this.flatInitiatives().reduce(
      (total, initiative) => total + initiative.valueMarkers.length,
      0,
    );
  }

  protected initiativeBriefingLine(initiative: TimelineInitiative) {
    const initiatives = [initiative, ...this.childrenOf(initiative.id)];
    const markers = initiatives.flatMap((candidate) => this.filteredMarkers(candidate));
    if (!markers.length) {
      return this.proofPointEmptyCopy(initiative);
    }
    const delivered = markers.filter((marker) => marker.timing === 'recent').length;
    const upcoming = markers.filter((marker) => marker.timing === 'upcoming').length;
    const attention = initiatives.reduce(
      (total, candidate) =>
        total +
        this.filteredMarkers(candidate).filter((marker) =>
          this.markerNeedsAttention(marker, candidate),
        ).length,
      0,
    );
    const outcomes = this.outcomesForMarkers(markers);
    const outcomeCopy = outcomes.length
      ? `supports ${outcomes.slice(0, 2).join(' / ')}`
      : 'needs outcome value links';
    const attentionCopy = attention
      ? `${attention} needs proof, validation, or leadership attention`
      : 'no review attention flagged';
    return `This workstream shows ${delivered} delivered and ${upcoming} upcoming proof points, ${outcomeCopy}, with ${attentionCopy}.`;
  }

  protected proofPointEmptyCopy(initiative: TimelineInitiative) {
    if (this.activeFilterChips().length) {
      return `No matching Value Items for "${initiative.shortTitle || initiative.title}" in this program-review lens.`;
    }
    return 'Add the first value item to show what business value lands over time.';
  }

  protected filteredEmptyTitle() {
    if (this.valueCaptureGapsOnly()) {
      return 'No value-capture gaps need attention in this lens.';
    }
    return this.activeFilterChips().length
      ? 'No matching Value Items in this review lens.'
      : 'Add program proof points to show value over time.';
  }

  protected filteredEmptyCopy() {
    if (this.valueCaptureGapsOnly()) {
      return 'Every visible workstream has a proof point with enough evidence or readiness posture for this program review lens.';
    }
    return this.activeFilterChips().length
      ? 'Search checks workstream names, child phases, value proof headlines, business outcomes, readiness language, evidence/source text, operating signals, and manufacturing context. Clear filters to return to the full program story.'
      : 'Add a scoped proof point to begin building the program value story.';
  }

  protected operationalCapabilityLabel(kpi: {
    kpiId: string;
    kpiName: string;
    unitOfMeasure?: string;
  }) {
    const outcome = this.outcomeForKpiLike(kpi);
    return businessCapabilityLabel(outcome?.businessCapability);
  }

  protected operationalMetricValue(kpi: {
    kpiId: string;
    kpiName: string;
    unitOfMeasure?: string;
  }) {
    const outcome = this.outcomeForKpiLike(kpi);
    return outcome ? `Influences ${outcome.name}` : `Influences ${kpi.kpiName}`;
  }

  protected operationalPrimaryKpiName(kpi: {
    kpiId: string;
    kpiName: string;
    unitOfMeasure?: string;
  }) {
    const claim = this.claimForKpiLike(kpi);
    return claim ? contributionTypeLabel(claim.contributionType) : 'Value link needs proof';
  }

  protected operationalDeltaLabel(kpi: { kpiId: string; kpiName: string; unitOfMeasure?: string }) {
    const claim = this.claimForKpiLike(kpi);
    if (!claim) {
      return 'Proof link needs validation';
    }
    return `${attributionStrengthLabel(claim.attributionStrength)} / ${realizationStatusLabel(claim.realizationStatus)}`;
  }

  protected operationalSupportingKpis(kpi: {
    kpiId: string;
    kpiName: string;
    unitOfMeasure?: string;
  }) {
    const claim = this.claimForKpiLike(kpi);
    const evidence = evidenceSignalsForClaim(claim?.id);
    if (evidence.length) {
      return evidence.slice(0, 4).map((signal) => {
        const indicator = leadingIndicatorById(signal.relatedLeadingIndicatorId);
        return `${indicator?.name ?? signal.signalName}: ${signal.displayValue ?? signal.signalSummary}`;
      });
    }
    const indicator = leadingOperationalIndicatorForKpi({
      id: kpi.kpiId,
      kpiName: kpi.kpiName,
      unitOfMeasure: kpi.unitOfMeasure,
    });
    return indicator ? [`${indicator.name}: leading indicator`] : ['Source proof pending'];
  }

  protected compactOperationalKpiChip(kpi: Kpi) {
    const claim = contributionClaimForKpi(kpi);
    const evidence = evidenceSignalsForClaim(claim?.id).find((signal) => signal.displayValue);
    if (evidence?.displayValue) {
      const indicator = leadingIndicatorById(evidence.relatedLeadingIndicatorId);
      return `${evidence.displayValue} ${indicator?.name ?? 'Signal'}`.slice(0, 42);
    }
    const outcome = this.outcomeForKpiLike({
      kpiId: kpi.id,
      kpiName: kpi.kpiName,
      unitOfMeasure: kpi.unitOfMeasure,
    });
    const attribution = claim ? attributionStrengthLabel(claim.attributionStrength) : 'Influences';
    return outcome
      ? `${attribution} ${outcome.name}`.slice(0, 42)
      : `Influences ${kpi.kpiName}`.slice(0, 42);
  }

  protected markerContributionChips(marker: TimelineMarker) {
    return (marker.contributionClaims ?? []).slice(0, 2).flatMap((claim) => {
      const outcome = outcomeMetricById(claim.outcomeMetricId);
      const signal = claim.evidenceSignals?.find((candidate) => candidate.displayValue);
      const chips = [
        `${attributionStrengthLabel(claim.attributionStrength)} ${outcome?.name ?? 'Outcome'}`,
      ];
      if (signal?.displayValue) {
        const indicator = leadingIndicatorById(signal.relatedLeadingIndicatorId);
        chips.push(`${signal.displayValue} ${indicator?.name ?? 'Signal'}`);
      }
      for (const badge of contributionClaimReviewBadges(claim).slice(0, 1)) {
        chips.push(contributionReviewBadgeLabel(badge));
      }
      return chips;
    });
  }

  protected operationalLeadershipInterpretation(kpi: {
    kpiId: string;
    kpiName: string;
    unitOfMeasure?: string;
  }) {
    return (
      this.claimForKpiLike(kpi)?.leadershipInterpretation ??
      'OutcomeLine tracks contribution evidence; external systems remain the source of record for operational performance.'
    );
  }

  protected markerEvidenceLabel(marker: TimelineMarker) {
    const claims = marker.contributionClaims ?? [];
    if (!claims.length) {
      return marker.timing === 'upcoming' ? 'Upcoming' : 'Missing value link';
    }
    if (claims.some((claim) => this.claimNeedsAttention(claim))) {
      return 'Watch';
    }
    if (claims.some((claim) => getBriefingReadiness(claim) === 'ready')) {
      return 'Delivered';
    }
    return 'On track';
  }

  private initiativeNeedsValueCaptureReview(initiative: TimelineInitiative) {
    const status = this.initiativeValueCaptureStatus(initiative).label;
    return ['Missing value link', 'Upcoming'].includes(status);
  }

  private markerIsReadyToBrief(marker: TimelineMarker) {
    return (marker.contributionClaims ?? []).some(
      (claim) => getBriefingReadiness(claim) === 'ready',
    );
  }

  private markerIsForecastOnly(marker: TimelineMarker) {
    const claims = marker.contributionClaims ?? [];
    if (!claims.length) {
      return marker.timing === 'upcoming';
    }
    return (
      claims.some((claim) => FORECAST_REALIZATION_STATUSES.has(claim.realizationStatus)) &&
      claims.every((claim) => !ACTUAL_REALIZATION_STATUSES.has(claim.realizationStatus))
    );
  }

  private markerHasActualValue(marker: TimelineMarker) {
    return (marker.contributionClaims ?? []).some((claim) =>
      ACTUAL_REALIZATION_STATUSES.has(claim.realizationStatus),
    );
  }

  private markerHasEvidenceGap(marker: TimelineMarker) {
    const claims = marker.contributionClaims ?? [];
    if (!claims.length || !this.markerEvidenceSignals(marker).length) {
      return true;
    }
    return claims.some((claim) =>
      ['needs_evidence', 'needs_validation', 'needs_revision', 'at_risk', 'not_ready'].includes(
        getBriefingReadiness(claim),
      ),
    );
  }

  private markerEvidenceSignals(marker: TimelineMarker): EvidenceSignal[] {
    return (marker.contributionClaims ?? []).flatMap((claim) =>
      claim.evidenceSignals?.length ? claim.evidenceSignals : evidenceSignalsForClaim(claim.id),
    );
  }

  private trendFocusEvidenceLabel(marker: TimelineMarker) {
    return deriveTrendFocusEvidenceLabel(
      this.matchingTrendEvidenceSignals(marker),
      this.markerEvidenceLabel(marker),
    );
  }

  private trendFocusEvidenceSummary(marker: TimelineMarker) {
    return deriveTrendFocusEvidenceSummary(
      marker,
      this.matchingTrendEvidenceSignals(marker),
      this.markerEvidenceSignals(marker),
    );
  }

  private trendFocusReadinessLabel(marker: TimelineMarker) {
    return deriveTrendFocusReadinessLabel(marker);
  }

  private trendFocusEvidencePostureLabel(marker: TimelineMarker) {
    const signals = this.matchingTrendEvidenceSignals(marker);
    const linkedSignals = signals.length ? signals : this.markerEvidenceSignals(marker);
    return deriveTrendFocusEvidencePostureLabel(marker, linkedSignals);
  }

  private matchingTrendEvidenceSignals(marker: TimelineMarker) {
    const evidenceIds = this.trendFocusEvidenceSignalIds();
    if (!evidenceIds.size) {
      return [];
    }
    return this.markerEvidenceSignals(marker).filter((signal) => evidenceIds.has(signal.id));
  }

  private scheduleTrendSourceScroll() {
    if (!this.trendFocusActive() || !this.isTrendSourceFragment()) {
      return;
    }
    const run = () => {
      const target = this.document.getElementById('trend-source');
      if (!target) {
        return;
      }
      target.scrollIntoView({ block: 'start', behavior: 'smooth' });
      if (target instanceof HTMLElement) {
        target.focus({ preventScroll: true });
      }
    };
    const view = this.document.defaultView;
    if (view?.requestAnimationFrame) {
      view.requestAnimationFrame(run);
      return;
    }
    queueMicrotask(run);
  }

  private isTrendSourceFragment() {
    return (
      this.route.snapshot?.fragment === 'trend-source' ||
      this.document.location?.hash === '#trend-source'
    );
  }

  private claimForKpiLike(kpi: { kpiId: string; kpiName: string; unitOfMeasure?: string }) {
    return contributionClaimForKpi({
      id: kpi.kpiId,
      kpiName: kpi.kpiName,
      unitOfMeasure: kpi.unitOfMeasure,
    });
  }

  private outcomeForKpiLike(kpi: { kpiId: string; kpiName: string; unitOfMeasure?: string }) {
    const claim = this.claimForKpiLike(kpi);
    return (
      (claim ? outcomeMetricById(claim.outcomeMetricId) : undefined) ??
      businessOutcomeMetricForKpi({
        id: kpi.kpiId,
        kpiName: kpi.kpiName,
        unitOfMeasure: kpi.unitOfMeasure,
      })
    );
  }

  protected programOutcomeLedger(data: ProgramDetailResponse) {
    const rows = new Map<
      string,
      {
        outcomeId: string;
        outcomeName: string;
        systemOfRecord: string;
        claimCount: number;
        initiativeIds: Set<string>;
        valueItemIds: Set<string>;
        attributionValues: string[];
        realizationValues: string[];
        evidenceTypes: string[];
        indicators: Set<string>;
        evidenceSignals: string[];
        reviewBadges: Set<string>;
        atRiskCount: number;
        attentionClaims: string[];
        atRiskClaims: string[];
        nextReviewDates: string[];
      }
    >();
    for (const initiative of flattenProgramTimelineInitiatives(data.program.initiatives)) {
      for (const marker of initiative.valueMarkers.filter((candidate) =>
        this.markerMatchesFilters(candidate, initiative),
      )) {
        for (const claim of marker.contributionClaims ?? []) {
          const outcome = outcomeMetricById(claim.outcomeMetricId);
          const row = rows.get(claim.outcomeMetricId) ?? {
            outcomeId: claim.outcomeMetricId,
            outcomeName: outcome?.name ?? claim.outcomeMetricId,
            systemOfRecord: outcome?.systemOfRecord ?? 'External system of record',
            claimCount: 0,
            initiativeIds: new Set<string>(),
            valueItemIds: new Set<string>(),
            attributionValues: [],
            realizationValues: [],
            evidenceTypes: [],
            indicators: new Set<string>(),
            evidenceSignals: [],
            reviewBadges: new Set<string>(),
            atRiskCount: 0,
            attentionClaims: [],
            atRiskClaims: [],
            nextReviewDates: [],
          };
          row.claimCount += 1;
          row.initiativeIds.add(initiative.id);
          row.valueItemIds.add(marker.id);
          row.attributionValues.push(attributionStrengthLabel(claim.attributionStrength));
          row.realizationValues.push(realizationStatusLabel(claim.realizationStatus));
          if (claim.nextReviewDate) {
            row.nextReviewDates.push(claim.nextReviewDate);
          }
          claim.leadingIndicatorIds?.forEach((id) => {
            const indicator = leadingIndicatorById(id);
            if (indicator) {
              row.indicators.add(indicator.name);
            }
          });
          for (const signal of claim.evidenceSignals ?? []) {
            const indicator = leadingIndicatorById(signal.relatedLeadingIndicatorId);
            row.evidenceTypes.push(evidenceTypeLabel(signal.evidenceType));
            row.evidenceSignals.push(
              `${signal.displayValue ?? signal.signalSummary}${indicator ? ` / ${indicator.name}` : ''}`,
            );
          }
          for (const badge of contributionClaimReviewBadges(claim)) {
            row.reviewBadges.add(contributionReviewBadgeLabel(badge));
          }
          const attentionCue = `${marker.title}: ${this.executiveReadinessLabelForClaim(claim)}`;
          if (this.claimNeedsAttention(claim)) {
            row.attentionClaims.push(attentionCue);
          }
          if (claim.realizationStatus === 'at_risk') {
            row.atRiskCount += 1;
            row.atRiskClaims.push(`${marker.title}: ${claim.claimSummary}`);
          }
          rows.set(claim.outcomeMetricId, row);
        }
      }
    }
    return Array.from(rows.values())
      .map((row) => {
        const nextReview = row.nextReviewDates.sort()[0];
        return {
          ...row,
          influencedByLabel: `${row.initiativeIds.size} workstreams / ${row.valueItemIds.size} proof points`,
          attributionMix: this.countMix(row.attributionValues),
          realizationMix: this.countMix(row.realizationValues),
          evidenceMix: row.evidenceTypes.length
            ? this.countMix(row.evidenceTypes)
            : 'Missing value link',
          leadingIndicators: [...row.indicators].slice(0, 4),
          latestEvidenceSignals: row.evidenceSignals.slice(0, 3),
          strongestEvidenceLabel: row.evidenceSignals[0] ?? 'Missing value link',
          reviewBadges: [...row.reviewBadges],
          needsReviewCount: row.attentionClaims.length,
          nextReviewLabel: nextReview ? this.shortDate(nextReview) : 'Review required',
          attentionClaims: row.attentionClaims.slice(0, 3),
          atRiskClaims: row.atRiskClaims.slice(0, 3),
        };
      })
      .sort(
        (a, b) =>
          b.atRiskCount - a.atRiskCount ||
          b.needsReviewCount - a.needsReviewCount ||
          b.claimCount - a.claimCount,
      );
  }

  protected programValueReview(data: ProgramDetailResponse) {
    const claims = this.programContributionClaims(data, true);
    const briefingReady = claims.filter(
      ({ claim }) => getBriefingReadiness(claim) === 'ready',
    ).length;
    const needsEvidence = claims.filter(
      ({ claim }) => getBriefingReadiness(claim) === 'needs_evidence',
    ).length;
    const needsValidation = claims.filter(
      ({ claim }) => getBriefingReadiness(claim) === 'needs_validation',
    ).length;
    const stale = claims.filter(({ claim }) =>
      contributionClaimReviewBadges(claim).includes('stale_evidence'),
    ).length;
    const atRisk = claims.filter(({ claim }) => claim.realizationStatus === 'at_risk').length;
    const partiallyRealized = claims.filter(
      ({ claim }) => claim.realizationStatus === 'partially_realized',
    ).length;
    const validated = claims.filter(({ claim }) => claim.realizationStatus === 'validated').length;
    const nextReview = claims
      .map(({ claim }) => claim.nextReviewDate)
      .filter((date): date is string => Boolean(date))
      .sort()[0];
    const attentionClaims = claims.filter(({ claim }) => this.claimNeedsAttention(claim));
    const outcomeRows = this.programOutcomeLedger(data);
    const strongestOutcomeLabel = outcomeRows.length
      ? outcomeRows
          .slice(0, 2)
          .map((row) => row.outcomeName)
          .join(' / ')
      : 'Missing value link';
    const claimCue = (claimRow: {
      initiative: TimelineInitiative;
      marker: TimelineMarker;
      claim: ValueItemContributionClaim;
    }): ProgramReviewClaimCue => {
      const outcome = outcomeMetricById(claimRow.claim.outcomeMetricId);
      const reviewLabel = claimRow.claim.nextReviewDate
        ? `Review ${this.shortDate(claimRow.claim.nextReviewDate)}`
        : 'Review date needed';
      return {
        title: claimRow.marker.title,
        context: `${outcome?.name ?? 'Business outcome'} / ${claimRow.initiative.shortTitle || claimRow.initiative.title}`,
        cue: `${this.executiveReadinessLabelForClaim(claimRow.claim)} / ${reviewLabel}`,
        tone: claimRow.claim.realizationStatus === 'at_risk' ? 'attention' : undefined,
      };
    };
    return {
      nextReviewLabel: nextReview
        ? `Next review: ${this.shortDate(nextReview)}`
        : 'Evidence cadence not established',
      summaryHeadline: outcomeRows.length
        ? `${strongestOutcomeLabel} have the strongest contribution story.`
        : this.activeFilterChips().length
          ? 'No supported outcome stories match this review lens.'
          : 'Supported outcome story needs proof links.',
      summaryDetail: !claims.length
        ? 'Add or accept supported outcome links from proof points before using this as executive evidence.'
        : attentionClaims.length
          ? `${attentionClaims.length} value claims need evidence, validation, or review before the program story is briefing-ready.`
          : 'Current value claims have enough evidence and attribution context for the next value review.',
      summaryItems: [
        {
          label: 'strongest outcomes',
          value: strongestOutcomeLabel,
        },
        {
          label: 'claims needing attention',
          value: attentionClaims.length,
          tone: attentionClaims.length ? 'attention' : 'good',
        },
        {
          label: 'at-risk claims',
          value: atRisk,
          tone: atRisk ? 'attention' : 'good',
        },
        {
          label: 'next review date',
          value: nextReview ? this.shortDate(nextReview) : 'Set before LT readout',
          tone: nextReview ? 'upcoming' : 'attention',
        },
      ],
      claimsNeedingAttention: attentionClaims.slice(0, 4).map(claimCue),
      atRiskClaims: claims
        .filter(({ claim }) => claim.realizationStatus === 'at_risk')
        .slice(0, 3)
        .map(claimCue),
      rollups: [
        {
          label: 'Delivered',
          count: briefingReady,
          helper: 'Delivered',
          cue: 'Evidence and attribution are credible enough for executive discussion.',
          tone: 'good',
        },
        {
          label: 'Missing value link',
          count: needsEvidence,
          helper: 'Proof package incomplete',
          cue: 'Add measured, observed, or qualitative proof before presenting as value realized.',
          tone: needsEvidence ? 'attention' : undefined,
        },
        {
          label: 'Watch',
          count: needsValidation,
          helper: 'Review maturity',
          cue: 'Evidence exists, but attribution or realization still needs review.',
          tone: needsValidation ? 'upcoming' : undefined,
        },
        {
          label: 'Watch',
          count: stale,
          helper: reviewStateLabel('overdue'),
          cue: 'Refresh the evidence window or update the leadership interpretation.',
          tone: stale ? 'attention' : undefined,
        },
        {
          label: 'Needs decision',
          count: atRisk,
          helper: 'Leadership attention',
          cue: 'Use the review to unblock, reframe, or reset the value story.',
          tone: atRisk ? 'attention' : undefined,
        },
        {
          label: 'Partially realized / validated',
          count: partiallyRealized + validated,
          helper: 'Evidence emerging',
          cue: `${partiallyRealized} partially realized and ${validated} validated value claims.`,
          tone: partiallyRealized + validated ? 'good' : undefined,
        },
      ],
    };
  }

  protected programReviewCue(data: ProgramDetailResponse) {
    const metrics = this.programReviewMetrics(data, true);
    const roadmapAttention = this.flatInitiatives().reduce(
      (total, initiative) =>
        total +
        this.filteredMarkers(initiative).filter((marker) =>
          this.markerNeedsAttention(marker, initiative),
        ).length,
      0,
    );
    return deriveProgramReviewCue(
      metrics,
      roadmapAttention,
      metrics.nextReviewDate ? this.shortDate(metrics.nextReviewDate) : '',
    );
  }

  protected programAttentionCount(data: ProgramDetailResponse) {
    const claims = this.programContributionClaims(data, true);
    const claimAttention = claims.filter(({ claim }) => this.claimNeedsAttention(claim)).length;
    const markerAttention = this.flatInitiatives().reduce(
      (total, initiative) =>
        total +
        this.filteredMarkers(initiative).filter((marker) =>
          this.markerNeedsAttention(marker, initiative),
        ).length,
      0,
    );
    return Math.max(claimAttention, markerAttention);
  }

  private programContributionClaims(data: ProgramDetailResponse, applyFilters = false) {
    return collectProgramContributionClaims(
      data.program.initiatives,
      (marker, initiative) => !applyFilters || this.markerMatchesFilters(marker, initiative),
    );
  }

  private countMix(values: string[]) {
    const counts = new Map<string, number>();
    for (const value of values) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([value, count]) => `${count} ${value.toLowerCase()}`)
      .join(' / ');
  }

  protected markerTiming(
    marker: TimelineMarker,
    initiative: TimelineInitiative,
  ): ProgramProofPointTiming {
    if (this.markerNeedsAttention(marker, initiative)) {
      return 'at_risk';
    }
    return marker.timing ?? 'outside';
  }

  protected markerNeedsAttention(marker: TimelineMarker, initiative: TimelineInitiative) {
    return deriveMarkerNeedsAttention(marker, this.isInitiativeAtRisk(initiative));
  }

  private claimNeedsAttention(claim: ValueItemContributionClaim) {
    return programClaimNeedsAttention(claim);
  }

  protected proofTimingLabel(marker: TimelineMarker, initiative: TimelineInitiative) {
    const timing = this.markerTiming(marker, initiative);
    if (timing === 'at_risk') {
      return 'Needs decision';
    }
    if (timing === 'recent') {
      return 'Delivered';
    }
    if (timing === 'upcoming') {
      return 'Upcoming';
    }
    return 'Proof point';
  }

  protected relatedInitiativeCount(kpiId: string) {
    return this.flatInitiatives().filter((initiative) =>
      initiative.valueMarkers.some((marker) => marker.kpis.some((kpi) => kpi.id === kpiId)),
    ).length;
  }

  protected kpiScopeLabel(data: ProgramDetailResponse) {
    const count = this.filteredKpiRollups(data).length;
    return this.kpiFilter
      ? `${count} filtered outcome focus`
      : `${count} of ${data.kpiRollups.length} top supported outcomes`;
  }

  protected topKpiFocus(data: ProgramDetailResponse) {
    return [...data.kpiRollups]
      .sort((a, b) => b.relatedValueItemCount - a.relatedValueItemCount)
      .slice(0, 4);
  }

  protected initiativeDrawerEyebrow() {
    return this.initiativeForm.parentInitiativeId
      ? 'New child initiative'
      : 'New program workstream';
  }

  protected initiativeDrawerTitle(data: ProgramDetailResponse) {
    const parent = this.selectedParentInitiative();
    return parent ? `Child of ${parent.title}` : data.program.name;
  }

  protected initiativeDrawerContext(data: ProgramDetailResponse) {
    const parent = this.selectedParentInitiative();
    if (parent) {
      return `Prefilled from ${parent.title}: program, business area, sponsor, and date range.`;
    }
    return `Prefilled for ${data.program.name}: program, business area, sponsor, and date range.`;
  }

  protected selectedParentInitiative() {
    const parentId = this.initiativeForm.parentInitiativeId;
    if (!parentId) {
      return undefined;
    }
    return this.initiativeById().get(parentId);
  }

  protected parentInitiativeChoices() {
    return [...this.flatInitiatives()].sort(
      (a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title),
    );
  }

  protected initiativeSuggestedOutcomes(data: ProgramDetailResponse) {
    return this.initiativeOutcomeSuggestion(data).likelyBusinessOutcomeMetrics.slice(0, 2);
  }

  protected initiativeSuggestedIndicators(data: ProgramDetailResponse) {
    return this.initiativeOutcomeSuggestion(data).likelyLeadingIndicators.slice(0, 3);
  }

  protected initiativeOutcomeSuggestionReason(data: ProgramDetailResponse) {
    const parent = this.selectedParentInitiative();
    if (parent) {
      return `Recommended from parent initiative "${parent.shortTitle || parent.title}" and this program's business capability. These links are optional.`;
    }
    return `Recommended from ${data.program.name}, business area, and initiative wording. These links are optional.`;
  }

  private initiativeOutcomeSuggestion(data: ProgramDetailResponse) {
    const parent = this.selectedParentInitiative();
    const parentOutcomeNames = parent
      ? parent.valueMarkers
          .flatMap((marker) => marker.contributionClaims ?? [])
          .map((claim) => outcomeMetricById(claim.outcomeMetricId)?.name)
          .filter((name): name is string => Boolean(name))
      : [];
    return suggestOutcomeContributionFromValueItem(
      {
        title: this.initiativeForm.title,
        outcomeStatement: this.initiativeForm.description,
        valueCategoryName: this.areaName(this.initiativeForm.businessAreaId),
        parentOutcomeNames,
      },
      {
        programName: data.program.name,
        programObjective: data.program.objective,
        programBusinessAreaName: this.areaName(data.program.businessAreaId),
      },
      {
        initiativeTitle: this.initiativeForm.title || parent?.title,
        initiativeDescription: this.initiativeForm.description || parent?.description,
        parentOutcomeNames,
      },
    );
  }

  protected selectedValueDate() {
    const selectedItem = this.selectedValueItem();
    if (selectedItem) {
      return selectedItem.startDate;
    }
    const selectedId = this.selectedValueInitiativeId();
    const initiative = selectedId ? this.initiativeById().get(selectedId) : undefined;
    return initiative?.startDate ?? this.detail()?.program.startDate ?? null;
  }

  protected valueDrawerContextLabel() {
    return 'Program Detail';
  }

  protected valueDrawerContextHelperText() {
    const program = this.detail()?.program;
    const selectedItem = this.selectedValueItem();
    if (selectedItem) {
      const itemInitiative = this.initiativeById().get(selectedItem.initiativeId);
      return `Editing an existing proof point in ${itemInitiative?.shortTitle || itemInitiative?.title || program?.name || 'this program'}; saved fields stay as-is unless you change them.`;
    }
    const selectedId = this.selectedValueInitiativeId();
    const initiative = selectedId ? this.initiativeById().get(selectedId) : undefined;
    if (initiative && this.selectedValueLaunchInitiativeId()) {
      return `Opened from ${initiative.title}; program and initiative are prefilled so you can capture the business change directly.`;
    }
    return `${program?.name ?? 'This program'} is already scoped. Initiative choices are limited to this program; choose where the value showed up.`;
  }

  protected valueDrawerOutcomeContext() {
    const program = this.detail()?.program;
    const selectedId = this.selectedValueInitiativeId();
    const initiative = selectedId ? this.initiativeById().get(selectedId) : undefined;
    const parentOutcomeNames = initiative
      ? initiative.valueMarkers
          .flatMap((marker) => marker.contributionClaims ?? [])
          .map((claim) => outcomeMetricById(claim.outcomeMetricId)?.name)
          .filter((name): name is string => Boolean(name))
      : [];
    const currentOutcomeNames = (this.selectedValueItem()?.contributionClaims ?? [])
      .map((claim) => outcomeMetricById(claim.outcomeMetricId)?.name)
      .filter((name): name is string => Boolean(name));
    return {
      programId: program?.id,
      initiativeId: initiative?.id,
      parentInitiativeId: initiative?.parentInitiativeId ?? undefined,
      programName: program?.name,
      programObjective: program?.objective,
      programBusinessAreaName: program ? this.areaName(program.businessAreaId) : undefined,
      initiativeTitle: initiative?.title,
      initiativeDescription: initiative?.description,
      parentOutcomeNames: currentOutcomeNames.length ? currentOutcomeNames : parentOutcomeNames,
    };
  }

  protected childrenOf(parentId: string): TimelineInitiative[] {
    return this.childrenByParentId().get(parentId) ?? [];
  }

  protected parentForInitiative(initiativeId: string) {
    const initiative = this.initiativeById().get(initiativeId);
    if (!initiative?.parentInitiativeId) {
      return undefined;
    }
    return this.initiativeById().get(initiative.parentInitiativeId);
  }

  private childHierarchyRows(parentId: string): InitiativeHierarchyRow[] {
    const childrenByParent = new Map<string, TimelineInitiative[]>();
    for (const [currentParentId, children] of this.childrenByParentId()) {
      childrenByParent.set(currentParentId, [...children]);
    }
    for (const bucket of childrenByParent.values()) {
      bucket.sort(
        (a, b) => a.startDate.localeCompare(b.startDate) || a.title.localeCompare(b.title),
      );
    }

    const rows: InitiativeHierarchyRow[] = [];
    const visited = new Set<string>();
    const walk = (currentParentId: string, depth: number) => {
      for (const initiative of childrenByParent.get(currentParentId) ?? []) {
        if (visited.has(initiative.id)) {
          continue;
        }
        visited.add(initiative.id);
        rows.push({
          initiative,
          depth,
          childCount: childrenByParent.get(initiative.id)?.length ?? 0,
          directParentId: initiative.parentInitiativeId ?? null,
        });
        walk(initiative.id, depth + 1);
      }
    };
    walk(parentId, 1);
    return rows;
  }

  private wouldCreateInitiativeCycle(parentId: string, childId: string) {
    return (
      parentId === childId ||
      this.childHierarchyRows(childId).some((row) => row.initiative.id === parentId)
    );
  }

  protected areaName(areaId: string) {
    return this.areaById().get(areaId)?.name ?? 'Unassigned';
  }

  protected dateRange(startDate: string, endDate: string) {
    return `${this.shortDate(startDate)} to ${this.shortDate(endDate)}`;
  }

  protected shortDate(value: string) {
    return new Intl.DateTimeFormat('en', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${value}T00:00:00Z`));
  }

  protected statusLabel(status?: ProgramStatus | string) {
    const labels: Record<string, string> = {
      planned: 'Planned',
      active: 'Active',
      at_risk: 'Needs decision',
      completed: 'Delivered',
      on_hold: 'Needs decision',
      in_progress: 'In flight',
      cancelled: 'Stopped',
    };
    return labels[status ?? 'planned'] ?? 'Planned';
  }

  protected typeLabel(type: InitiativeType) {
    const labels: Record<InitiativeType, string> = {
      project: 'Roadmap work',
      enhancement: 'Improvement',
      run_business: 'Operational run',
      transformation: 'Transformation',
      pilot: 'Pilot',
    };
    return labels[type];
  }

  private timingFilterLabel(filter: ProofTimingFilter) {
    const labels: Record<ProofTimingFilter, string> = {
      all: 'All value proof',
      recent: 'Delivered recently',
      upcoming: 'Upcoming',
      at_risk: 'Needs review',
    };
    return labels[filter];
  }

  private kpiFilterLabel(kpiId: string) {
    return this.detail()?.kpiRollups.find((kpi) => kpi.kpiId === kpiId)?.kpiName ?? kpiId;
  }

  private programTimelineBounds(data: ProgramDetailResponse) {
    const dateValues = [
      data.program.startDate,
      data.program.endDate,
      ...data.program.initiatives.flatMap((initiative) => [
        initiative.startDate,
        initiative.endDate ?? initiative.startDate,
        ...initiative.valueMarkers.map((marker) => marker.startDate),
      ]),
    ];
    const times = dateValues
      .map((value) => this.dateTime(value))
      .filter((time) => Number.isFinite(time));
    const min = Math.min(...times);
    const max = Math.max(...times);
    const start = new Date(min);
    const end = new Date(max > min ? max : min + 1000 * 60 * 60 * 24 * 30);
    return { start, end };
  }

  private timelinePercent(value: string, start: Date, end: Date) {
    const duration = Math.max(1, end.getTime() - start.getTime());
    const offset = this.dateTime(value) - start.getTime();
    return Math.max(0, Math.min(100, (offset / duration) * 100));
  }

  private dateTime(value: string) {
    return new Date(`${value}T00:00:00Z`).getTime();
  }

  private monthYearLabel(date: Date) {
    return new Intl.DateTimeFormat('en', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }

  private programMarkerCandidates(data: ProgramDetailResponse): ProgramValueJourneyCandidate[] {
    return flattenProgramTimelineInitiatives(data.program.initiatives).flatMap((initiative) =>
      initiative.valueMarkers.map((marker) => ({ marker, initiative })),
    );
  }

  private programValueJourneyCandidates(
    data: ProgramDetailResponse,
  ): ProgramValueJourneyCandidate[] {
    const markerCandidates = this.programMarkerCandidates(data);
    const initiativeByMarkerId = new Map(
      markerCandidates.map(({ marker, initiative }) => [marker.id, initiative]),
    );

    const candidates = new Map<string, ProgramValueJourneyCandidate>();
    const addMarker = (marker: TimelineMarker) => {
      if (marker.timing !== 'recent' && marker.timing !== 'upcoming') {
        return;
      }
      candidates.set(marker.id, {
        marker,
        initiative: initiativeByMarkerId.get(marker.id),
      });
    };

    for (const marker of data.recentDeliveredValueItems) {
      addMarker(marker);
    }
    for (const marker of data.upcomingValueItems) {
      addMarker(marker);
    }

    if (!candidates.size) {
      for (const { marker } of markerCandidates) {
        addMarker(marker);
      }
    }

    return Array.from(candidates.values());
  }

  private uniqueJourneyCandidates(
    candidates: ProgramValueJourneyCandidate[],
  ): ProgramValueJourneyCandidate[] {
    const seen = new Set<string>();
    return candidates.filter(({ marker }) => {
      if (seen.has(marker.id)) {
        return false;
      }
      seen.add(marker.id);
      return true;
    });
  }

  private programJourneyItem({
    marker,
    initiative,
  }: ProgramValueJourneyCandidate): ProgramValueJourneyItem {
    const metricLabel = this.briefMetricLabelForMarker(marker);
    const hasMetric = metricLabel !== 'KPI / Metric link needed';
    return {
      id: marker.id,
      initiativeId: initiative?.id,
      title: this.truncateText(marker.title?.trim() || 'Value Item title needed', 58),
      dateLabel: this.shortDate(marker.startDate),
      timingStatusLabel: this.briefTimingStatusLabel(marker),
      initiativeName: initiative?.shortTitle || initiative?.title || 'Initiative link needed',
      businessValue: this.briefBusinessValueForMarker(marker),
      metricLabel,
      metricCueLabel: this.briefMetricCueForMarker(marker),
      valueScoreLabel: `Value score ${formatNeedleMoverScore(marker.impactScore)}`,
      cueLabel: hasMetric ? 'KPI / Metric' : 'Value score',
      cueValue: hasMetric ? metricLabel : formatNeedleMoverScore(marker.impactScore),
      statusLabel: initiative
        ? this.proofTimingLabel(marker, initiative)
        : this.briefTimingLabel(marker),
      attention:
        initiative && this.markerNeedsAttention(marker, initiative)
          ? 'Leadership attention needed before this Value Item is used in review.'
          : !hasMetric
            ? 'Link a source-owned KPI / Metric before briefing.'
            : undefined,
      tone: this.briefToneForMarker(marker, initiative),
    };
  }

  private leadershipDecisionFocusItem(
    data: ProgramDetailResponse,
    candidates: ProgramValueJourneyCandidate[],
  ): ProgramLeadershipFocusItem | null {
    const attention = candidates
      .filter(
        ({ initiative, marker }) => initiative && this.markerNeedsAttention(marker, initiative),
      )
      .sort((a, b) => a.marker.startDate.localeCompare(b.marker.startDate))[0];
    if (attention?.initiative) {
      return {
        id: `decision-${attention.marker.id}`,
        kind: 'decision',
        label: 'Decision needed',
        title: this.leadershipDecisionTitle(attention.marker),
        detail: `Confirm the owner, timing, and escalation path for ${
          attention.initiative.shortTitle || attention.initiative.title
        } before the next operating review.`,
        context: `${this.shortDate(attention.marker.startDate)} / ${this.briefMetricLabelForMarker(
          attention.marker,
        )}`,
        tone: 'attention',
      };
    }

    const health = this.programHealth(data);
    if (health.tone !== 'risk') {
      return null;
    }
    return {
      id: `decision-program-${data.program.id}`,
      kind: 'decision',
      label: 'Decision needed',
      title: 'Confirm Program decision path before briefing',
      detail:
        'Leadership should confirm the next action owner before this Program is positioned in the review.',
      context: `Program status: ${health.label}`,
      tone: 'attention',
    };
  }

  private leadershipWatchFocusItem(data: ProgramDetailResponse): ProgramLeadershipFocusItem | null {
    const health = this.programHealth(data);
    if (health.tone === 'strong') {
      return null;
    }
    return {
      id: `watch-${data.program.id}`,
      kind: 'watch',
      label: 'Watch item',
      title:
        health.tone === 'risk'
          ? 'Keep Program value story on leadership watch'
          : 'Validate Program value story before operating review',
      detail:
        'Some value moments still need clearer timing, metric ownership, or business outcome framing before the briefing.',
      context: `Executive status: ${health.label}`,
      tone: health.tone === 'risk' ? 'attention' : 'upcoming',
    };
  }

  private leadershipSupplierMaterialProofItem(
    data: ProgramDetailResponse,
    candidates: ProgramValueJourneyCandidate[],
  ): ProgramLeadershipFocusItem | null {
    const supplierMaterialCandidates = candidates
      .filter(({ marker }) => this.isSupplierMaterialProofMarker(marker))
      .filter(({ marker }) => this.markerNeedsSupplierMaterialProof(marker))
      .sort(
        (a, b) =>
          this.supplierMaterialProofGapScore(b.marker) -
            this.supplierMaterialProofGapScore(a.marker) ||
          a.marker.startDate.localeCompare(b.marker.startDate),
      );

    if (!supplierMaterialCandidates.length) {
      return null;
    }

    const valueItemIds = supplierMaterialCandidates.map(({ marker }) => marker.id).join(',');
    const initiativeIds = Array.from(
      new Set(
        supplierMaterialCandidates
          .map(({ initiative }) => initiative?.id)
          .filter((id): id is string => Boolean(id)),
      ),
    ).join(',');
    const sourceCue = this.supplierMaterialProofSourceCue(
      supplierMaterialCandidates.map(({ marker }) => marker),
    );
    const first = supplierMaterialCandidates[0];
    const gapCount = supplierMaterialCandidates.length;
    const metricGapCount = supplierMaterialCandidates.filter(
      ({ marker }) => this.briefMetricLabelForMarker(marker) === 'KPI / Metric link needed',
    ).length;
    const sourceGapCount = supplierMaterialCandidates.filter(
      ({ marker }) => !this.markerHasSupplierMaterialSourceProof(marker),
    ).length;
    const title =
      gapCount > 1
        ? `${gapCount} supplier/material Value Items need source proof`
        : 'Confirm supplier/material source proof before briefing';
    const detail =
      gapCount > 1
        ? `${sourceGapCount || gapCount} need ${sourceCue} proof and ${metricGapCount} need source-owned KPI / Metric linkage before this Program is briefed as material-readiness value.`
        : `${first.marker.title} needs ${sourceCue} proof before leaders treat the shortage story as briefable.`;

    return {
      id:
        gapCount > 1
          ? `supplier-material-proof-${data.program.id}`
          : `supplier-material-proof-${first.marker.id}`,
      kind: 'sourceProof',
      label: 'Source proof gap',
      title,
      detail,
      context: `${sourceCue} / Program > Initiative > Value Item > KPI / Metric`,
      action: {
        label: 'Review source proof',
        routerLink: '/outcome-mapping',
        queryParams: stripProgramDrillbackQuery({
          programIds: data.program.id,
          initiativeIds,
          valueItemIds,
          focusSource: 'program-detail',
        }),
      },
      tone: 'attention',
    };
  }

  private leadershipMachineReadinessProofItem(
    data: ProgramDetailResponse,
    candidates: ProgramValueJourneyCandidate[],
  ): ProgramLeadershipFocusItem | null {
    const machineReadinessCandidates = candidates
      .filter(({ marker }) => this.isMachineReadinessProofMarker(marker))
      .filter(({ marker }) => this.markerNeedsMachineReadinessProof(marker))
      .sort(
        (a, b) =>
          this.machineReadinessProofGapScore(b.marker) -
            this.machineReadinessProofGapScore(a.marker) ||
          a.marker.startDate.localeCompare(b.marker.startDate),
      );

    if (!machineReadinessCandidates.length) {
      return null;
    }

    const valueItemIds = machineReadinessCandidates.map(({ marker }) => marker.id).join(',');
    const initiativeIds = Array.from(
      new Set(
        machineReadinessCandidates
          .map(({ initiative }) => initiative?.id)
          .filter((id): id is string => Boolean(id)),
      ),
    ).join(',');
    const sourceCue = this.machineReadinessProofSourceCue(
      machineReadinessCandidates.map(({ marker }) => marker),
    );
    const first = machineReadinessCandidates[0];
    const gapCount = machineReadinessCandidates.length;
    const metricGapCount = machineReadinessCandidates.filter(
      ({ marker }) => this.briefMetricLabelForMarker(marker) === 'KPI / Metric link needed',
    ).length;
    const sourceGapCount = machineReadinessCandidates.filter(
      ({ marker }) => !this.markerHasCurrentMachineReadinessSourceProof(marker),
    ).length;
    const hasSourceGaps = sourceGapCount > 0;
    const hasMetricGaps = metricGapCount > 0;
    const title =
      gapCount > 1
        ? hasSourceGaps
          ? `${gapCount} machine-readiness Value Items need source proof`
          : `${gapCount} machine-readiness Value Items need KPI / Metric links`
        : hasSourceGaps
          ? 'Confirm machine-readiness proof before briefing'
          : 'Confirm machine-readiness KPI / Metric link before briefing';
    const pluralSourceDetail = hasSourceGaps
      ? `${sourceGapCount} need ${sourceCue} proof`
      : `${gapCount} carry ${sourceCue} proof`;
    const pluralMetricDetail = hasMetricGaps
      ? ` and ${metricGapCount} need source-owned KPI / Metric linkage`
      : '';
    const detail =
      gapCount > 1
        ? `${pluralSourceDetail}${pluralMetricDetail} before this Program is briefed as machine-capacity value.`
        : hasSourceGaps
          ? `${first.marker.title} needs ${sourceCue} proof before leaders treat the downtime-risk story as briefable.`
          : `${first.marker.title} has machine source proof; link a source-owned KPI / Metric before leaders treat the downtime-risk story as briefable.`;

    return {
      id:
        gapCount > 1
          ? `machine-readiness-proof-${data.program.id}`
          : `machine-readiness-proof-${first.marker.id}`,
      kind: 'sourceProof',
      label: 'Machine proof gap',
      title,
      detail,
      context: `${sourceCue} / Program > Initiative > Value Item > KPI / Metric`,
      action: {
        label: 'Review machine proof',
        routerLink: '/outcome-mapping',
        queryParams: stripProgramDrillbackQuery({
          programIds: data.program.id,
          initiativeIds,
          valueItemIds,
          focusSource: 'program-detail',
        }),
      },
      tone: 'attention',
    };
  }

  private leadershipMissingValueLinkItem(
    data: ProgramDetailResponse,
    candidates: ProgramValueJourneyCandidate[],
  ): ProgramLeadershipFocusItem | null {
    const initiatives = flattenProgramTimelineInitiatives(data.program.initiatives);
    const initiativeWithoutValue = initiatives.find(
      (initiative) => !this.markersForInitiativeTree(initiative, false).length,
    );
    if (initiativeWithoutValue) {
      return {
        id: `missing-initiative-${initiativeWithoutValue.id}`,
        kind: 'missingLink',
        label: 'Missing value link',
        title: `Define business value for ${
          initiativeWithoutValue.shortTitle || initiativeWithoutValue.title
        }`,
        detail:
          'This Initiative needs a Value Item so leaders can see what changes for the business.',
        context: 'Program > Initiative > Value Item',
        tone: 'attention',
      };
    }

    const markersWithoutMetric = candidates.filter(
      ({ marker }) => this.briefMetricLabelForMarker(marker) === 'KPI / Metric link needed',
    );
    if (markersWithoutMetric.length) {
      const firstGap = markersWithoutMetric[0];
      const valueItemIds = markersWithoutMetric.map(({ marker }) => marker.id).join(',');
      const initiativeIds = Array.from(
        new Set(
          markersWithoutMetric
            .map(({ initiative }) => initiative?.id)
            .filter((id): id is string => Boolean(id)),
        ),
      ).join(',');
      const gapCount = markersWithoutMetric.length;
      return {
        id: gapCount > 1 ? `missing-metrics-${data.program.id}` : `missing-metric-${firstGap.marker.id}`,
        kind: 'missingLink',
        label: 'Missing value link',
        title:
          gapCount > 1
            ? `${gapCount} Value Items need KPI / Metric links`
            : 'Confirm KPI / Metric owner before next operating review',
        detail:
          gapCount > 1
            ? 'Multiple proof points need source-owned metric cues before this Program is ready for executive review.'
            : `${firstGap.marker.title} needs one metric cue so leadership can connect it to business value.`,
        context:
          gapCount > 1
            ? 'Program > Initiative > Value Item > KPI / Metric'
            : `${firstGap.initiative?.shortTitle || firstGap.initiative?.title || 'Initiative needed'} / ${this.shortDate(
                firstGap.marker.startDate,
              )}`,
        action: {
          label: 'Review in Briefing Readiness',
          routerLink: '/outcome-mapping',
          queryParams: stripProgramDrillbackQuery({
            programIds: data.program.id,
            initiativeIds,
            valueItemIds,
            focusSource: 'program-detail',
          }),
        },
        tone: 'attention',
      };
    }

    if (!data.rollup.incrementalValueItems) {
      return {
        id: `missing-value-item-${data.program.id}`,
        kind: 'missingLink',
        label: 'Missing value link',
        title: 'Define the first Value Item for this Program',
        detail:
          'Add the next business value moment before this Program is used in a leadership readout.',
        context: 'Program > Initiative > Value Item > KPI / Metric',
        tone: 'attention',
      };
    }

    return null;
  }

  private leadershipUpcomingValueMomentItem(
    candidates: ProgramValueJourneyCandidate[],
  ): ProgramLeadershipFocusItem | null {
    const upcoming = candidates
      .filter(({ marker }) => marker.timing === 'upcoming')
      .sort((a, b) => a.marker.startDate.localeCompare(b.marker.startDate))[0];
    if (!upcoming) {
      return null;
    }
    return {
      id: `upcoming-${upcoming.marker.id}`,
      kind: 'upcoming',
      label: 'Upcoming value moment',
      title: 'Validate upcoming value item timing before briefing',
      detail: `${upcoming.marker.title} is expected ${this.shortDate(
        upcoming.marker.startDate,
      )}; confirm the date and business consequence are still current.`,
      context: `${upcoming.initiative?.shortTitle || upcoming.initiative?.title || 'Initiative needed'} / ${this.briefMetricLabelForMarker(
        upcoming.marker,
      )}`,
      tone: 'upcoming',
    };
  }

  private leadershipDecisionTitle(marker: TimelineMarker) {
    const text = `${marker.title} ${marker.outcomeStatement ?? ''}`.toLowerCase();
    if (text.includes('supplier') || text.includes('shortage')) {
      return 'Approve escalation path for supplier shortage visibility';
    }
    if (text.includes('aog') || text.includes('spare')) {
      return 'Confirm AOG recovery decision owner';
    }
    if (text.includes('engineering')) {
      return 'Confirm engineering response decision owner';
    }
    if (text.includes('quality') || text.includes('mrb')) {
      return 'Confirm quality disposition decision path';
    }
    return `Approve next step for ${this.truncateText(marker.title, 48)}`;
  }

  private initiativeForMarker(data: ProgramDetailResponse, markerId: string) {
    return flattenProgramTimelineInitiatives(data.program.initiatives).find((initiative) =>
      initiative.valueMarkers.some((marker) => marker.id === markerId),
    );
  }

  private briefMetricLabelForMarker(marker: TimelineMarker) {
    const claimOutcome = (marker.contributionClaims ?? [])
      .map((claim) => outcomeMetricById(claim.outcomeMetricId)?.name)
      .find((name): name is string => Boolean(name));
    if (claimOutcome) {
      return claimOutcome;
    }
    const kpi = marker.kpis[0];
    if (!kpi) {
      return 'KPI / Metric link needed';
    }
    return businessOutcomeMetricForKpi(kpi)?.name ?? kpi.kpiName;
  }

  private briefMetricCueForMarker(marker: TimelineMarker) {
    const label = this.briefMetricLabelForMarker(marker);
    return label === 'KPI / Metric link needed'
      ? briefingEmptyState('valueItemNoKpiMetric').title
      : label;
  }

  private isMachineReadinessProofMarker(marker: TimelineMarker) {
    return /\b(machine|machining|oee|downtime|cmms|machine telemetry|asset health|critical machine|constrained equipment|constrained machine|predictive maintenance|maintenance work order|mtbf|mttr|equipment capacity|equipment readiness)\b/.test(
      this.machineReadinessProofText(marker),
    );
  }

  private markerNeedsMachineReadinessProof(marker: TimelineMarker) {
    return (
      this.briefMetricLabelForMarker(marker) === 'KPI / Metric link needed' ||
      !this.markerHasCurrentMachineReadinessSourceProof(marker)
    );
  }

  private machineReadinessProofGapScore(marker: TimelineMarker) {
    let score = 0;
    if (this.briefMetricLabelForMarker(marker) === 'KPI / Metric link needed') {
      score += 2;
    }
    if (!this.markerHasCurrentMachineReadinessSourceProof(marker)) {
      score += 2;
    }
    if (this.markerHasStaleMachineReadinessSourceProof(marker)) {
      score += 1;
    }
    if (marker.timing === 'upcoming') {
      score += 1;
    }
    return score;
  }

  private markerHasCurrentMachineReadinessSourceProof(marker: TimelineMarker) {
    return (marker.contributionClaims ?? []).some((claim) =>
      (claim.evidenceSignals ?? []).some((signal) => {
        const text = [
          signal.signalName,
          signal.signalSummary,
          signal.displayValue,
          signal.sourceLabel,
          signal.sourceSystem,
          signal.nextProofStep,
        ]
          .filter((value): value is string => Boolean(value))
          .join(' ')
          .toLowerCase();
        return this.machineReadinessSourceRegex().test(text) && signal.freshness !== 'stale';
      }),
    );
  }

  private markerHasStaleMachineReadinessSourceProof(marker: TimelineMarker) {
    return (marker.contributionClaims ?? []).some((claim) =>
      (claim.evidenceSignals ?? []).some((signal) => {
        const text = [
          signal.signalName,
          signal.signalSummary,
          signal.sourceLabel,
          signal.sourceSystem,
          signal.nextProofStep,
        ]
          .filter((value): value is string => Boolean(value))
          .join(' ')
          .toLowerCase();
        return this.machineReadinessSourceRegex().test(text) && signal.freshness === 'stale';
      }),
    );
  }

  private machineReadinessProofSourceCue(markers: TimelineMarker[]) {
    const text = markers.map((marker) => this.machineReadinessProofText(marker)).join(' ');
    const hasTelemetry = /\b(machine telemetry|oee|downtime|asset health|critical machine|mtbf|equipment capacity|equipment readiness)\b/.test(
      text,
    );
    const hasMaintenance = /\b(cmms|maintenance work order|predictive maintenance|mttr)\b/.test(
      text,
    );
    if (hasTelemetry && hasMaintenance) {
      return 'Machine Telemetry / CMMS / Maintenance Work Order';
    }
    if (hasMaintenance) {
      return 'CMMS / Maintenance Work Order System';
    }
    return 'Machine Telemetry / CMMS';
  }

  private machineReadinessSourceRegex() {
    return /\b(machine telemetry|cmms|maintenance work order|oee|downtime|asset health|critical machine|predictive maintenance|mtbf|mttr)\b/;
  }

  private machineReadinessProofText(marker: TimelineMarker) {
    const evidenceText = (marker.contributionClaims ?? [])
      .flatMap((claim) => claim.evidenceSignals ?? [])
      .flatMap((signal) => [
        signal.signalName,
        signal.signalSummary,
        signal.displayValue,
        signal.sourceLabel,
        signal.sourceSystem,
        signal.nextProofStep,
        signal.operationalUnit,
        signal.plant,
        signal.productionLine,
        signal.manufacturingCell,
      ]);
    return [
      marker.title,
      marker.outcomeStatement,
      marker.technicalInputSummary,
      marker.evidenceSummary,
      marker.notes,
      marker.sourceTemplateTitle,
      marker.valueCategoryName,
      ...marker.kpis.map((kpi) => kpi.kpiName),
      ...evidenceText,
    ]
      .filter((value): value is string => Boolean(value))
      .join(' ')
      .toLowerCase();
  }

  private isSupplierMaterialProofMarker(marker: TimelineMarker) {
    return /\b(supplier|shortage|material|materials|asn|purchase order|po confirmation|past-due po|past due po|supplier portal|supplier commitment|vendor|inventory|kit|kitting|part availability|parts availability|spares|stockout|dock-to-stock|receiving|procurement|buyer|expedite|lead time)\b/.test(
      this.supplierMaterialProofText(marker),
    );
  }

  private markerNeedsSupplierMaterialProof(marker: TimelineMarker) {
    return (
      this.briefMetricLabelForMarker(marker) === 'KPI / Metric link needed' ||
      !this.markerHasSupplierMaterialSourceProof(marker)
    );
  }

  private supplierMaterialProofGapScore(marker: TimelineMarker) {
    let score = 0;
    if (this.briefMetricLabelForMarker(marker) === 'KPI / Metric link needed') {
      score += 2;
    }
    if (!this.markerHasSupplierMaterialSourceProof(marker)) {
      score += 2;
    }
    if (marker.timing === 'upcoming') {
      score += 1;
    }
    return score;
  }

  private markerHasSupplierMaterialSourceProof(marker: TimelineMarker) {
    return /\b(supplier portal|erp|asn|inventory\/spares system|inventory system|finance validation|purchase order|po confirmation|past-due po|past due po|source proof)\b/.test(
      this.supplierMaterialProofText(marker),
    );
  }

  private supplierMaterialProofSourceCue(markers: TimelineMarker[]) {
    const text = markers.map((marker) => this.supplierMaterialProofText(marker)).join(' ');
    if (/\b(finance|working capital|capital release|carrying cost|cost avoidance)\b/.test(text)) {
      return 'ERP / Finance Validation';
    }
    if (/\b(spares|stockout|service parts|part availability|parts availability|inventory)\b/.test(text)) {
      return 'Inventory/Spares System / ERP';
    }
    if (/\b(supplier|vendor|asn|purchase order|po confirmation|past-due po|past due po|commitment)\b/.test(text)) {
      return 'Supplier Portal / ASN / ERP';
    }
    return 'ERP / Supplier Portal';
  }

  private supplierMaterialProofText(marker: TimelineMarker) {
    const evidenceText = (marker.contributionClaims ?? [])
      .flatMap((claim) => claim.evidenceSignals ?? [])
      .flatMap((signal) => [
        signal.signalName,
        signal.signalSummary,
        signal.displayValue,
        signal.sourceLabel,
        signal.sourceSystem,
        signal.nextProofStep,
        signal.supplierName,
      ]);
    return [
      marker.title,
      marker.outcomeStatement,
      marker.technicalInputSummary,
      marker.evidenceSummary,
      marker.notes,
      marker.sourceTemplateTitle,
      marker.valueCategoryName,
      ...marker.kpis.map((kpi) => kpi.kpiName),
      ...evidenceText,
    ]
      .filter((value): value is string => Boolean(value))
      .join(' ')
      .toLowerCase();
  }

  private briefBusinessValueForMarker(marker: TimelineMarker) {
    return this.truncateText(
      marker.outcomeStatement?.trim() ||
        'Business value statement needed before this Value Item is briefed.',
      150,
    );
  }

  private briefTimingStatusLabel(marker: TimelineMarker) {
    const dateLabel = this.shortDate(marker.startDate);
    if (!marker.startDate) {
      return 'Upcoming date unclear';
    }
    if (marker.timing === 'recent') {
      return `Delivered ${dateLabel}`;
    }
    if (marker.timing === 'upcoming') {
      return `Upcoming ${dateLabel}`;
    }
    return `Timing ${dateLabel}`;
  }

  private briefMetricLabelForInitiative(initiative: TimelineInitiative) {
    const marker = initiative.valueMarkers.find((candidate) => candidate.kpis.length);
    return marker ? this.briefMetricLabelForMarker(marker) : 'KPI / Metric link needed';
  }

  private briefMetricSummary(kpi: ProgramDetailKpiRollup) {
    const recent = kpi.mostRecentDeliveredValueItem
      ? `Recent Value Item: ${this.truncateText(kpi.mostRecentDeliveredValueItem.title, 54)}.`
      : '';
    const upcoming = kpi.nextUpcomingValueItem
      ? `Upcoming Value Item: ${this.truncateText(kpi.nextUpcomingValueItem.title, 54)}.`
      : '';
    const proof = [recent, upcoming].filter(Boolean).join(' ');
    if (proof) {
      return `${proof} External operating systems remain the source of record.`;
    }
    if (kpi.relatedValueItemCount) {
      return `${kpi.relatedValueItemCount} linked Value Item${kpi.relatedValueItemCount === 1 ? '' : 's'} support this metric; evidence still needs executive-safe context.`;
    }
    return 'Link Value Items before this metric appears in an executive brief.';
  }

  private briefTimingLabel(marker: TimelineMarker) {
    if (marker.timing === 'recent') {
      return 'Delivered';
    }
    if (marker.timing === 'upcoming') {
      return 'Upcoming';
    }
    return 'Value Item';
  }

  private briefToneForMarker(
    marker: TimelineMarker,
    initiative?: TimelineInitiative,
  ): ProgramReviewTone | undefined {
    if (initiative && this.markerNeedsAttention(marker, initiative)) {
      return 'attention';
    }
    if (marker.timing === 'recent') {
      return 'good';
    }
    if (marker.timing === 'upcoming') {
      return 'upcoming';
    }
    return undefined;
  }

  private briefInitiativeStatus(initiative: TimelineInitiative): {
    label: string;
    tone?: ProgramReviewTone;
  } {
    const status = this.initiativeValueCaptureStatus(initiative);
    if (status.label === 'Missing value link') {
      return { label: 'Missing value link', tone: 'attention' };
    }
    if (status.tone === 'attention') {
      return { label: 'Needs decision', tone: 'attention' };
    }
    if (status.label === 'Upcoming') {
      return { label: 'Upcoming', tone: 'upcoming' };
    }
    if (status.tone === 'good') {
      return { label: 'On track', tone: 'good' };
    }
    return { label: 'Watch', tone: 'upcoming' };
  }

  private briefInitiativeValueStory(initiative: TimelineInitiative) {
    const markers = initiative.valueMarkers;
    if (!markers.length) {
      return this.truncateText(
        initiative.description ||
          initiative.beneficiarySummary ||
          'Add a Value Item to show the business value this Initiative will deliver.',
        150,
      );
    }
    const outcomes = this.outcomesForMarkers(markers);
    const delivered = markers.filter((marker) => marker.timing === 'recent').length;
    const upcoming = markers.filter((marker) => marker.timing === 'upcoming').length;
    const outcomeCopy = outcomes.length
      ? `influencing ${outcomes.slice(0, 2).join(' / ')}`
      : 'with KPI / Metric linkage still forming';
    return `${delivered} recent and ${upcoming} upcoming Value Item${markers.length === 1 ? '' : 's'} ${outcomeCopy}.`;
  }

  private outcomesForMarkers(markers: TimelineMarker[]) {
    const outcomes = new Set<string>();
    for (const marker of markers) {
      for (const claim of marker.contributionClaims ?? []) {
        const outcome = outcomeMetricById(claim.outcomeMetricId);
        if (outcome) {
          outcomes.add(outcome.name);
        }
      }
      for (const kpi of marker.kpis) {
        const outcome = businessOutcomeMetricForKpi(kpi);
        if (outcome) {
          outcomes.add(outcome.name);
        }
      }
    }
    return [...outcomes];
  }

  private truncateText(value: string, maxLength: number) {
    if (value.length <= maxLength) {
      return value;
    }
    return `${value.slice(0, maxLength - 1).trim()}...`;
  }

  private isInitiativeAtRisk(initiative: TimelineInitiative) {
    return initiative.status === 'on_hold' || initiative.status === 'cancelled';
  }

  private blankProgramForm(): ProgramForm {
    return {
      name: '',
      objective: '',
      description: '',
      businessAreaId: '',
      ownerName: '',
      sponsorName: '',
      status: 'planned',
      strategicTheme: '',
      startDate: '',
      endDate: '',
    };
  }

  private blankInitiativeForm(): InitiativeForm {
    return {
      programId: '',
      parentInitiativeId: null,
      title: '',
      shortTitle: '',
      description: '',
      initiativeType: 'project',
      status: 'planned',
      businessAreaId: '',
      sponsorName: '',
      beneficiarySummary: '',
      startDate: '',
      endDate: '',
    };
  }

  private flatInitiativesWithFilters() {
    return (this.detail()?.program.initiatives ?? []).filter((initiative) =>
      this.initiativeVisible(initiative),
    );
  }

  private initiativeVisible(initiative: TimelineInitiative) {
    const childMatches = this.childrenOf(initiative.id).some((child) =>
      this.initiativeVisible(child),
    );
    return this.initiativeVisibleSelf(initiative) || childMatches;
  }

  private initiativeVisibleSelf(initiative: TimelineInitiative) {
    if (this.initiativeStatusFilter && initiative.status !== this.initiativeStatusFilter) {
      return false;
    }
    if (this.valueCaptureGapsOnly() && !this.initiativeNeedsValueCaptureReview(initiative)) {
      return false;
    }
    const markers = this.filteredMarkersForInitiativeOnly(initiative);
    const query = this.roadmapSearch.trim().toLowerCase();
    if (!query) {
      return markers.length > 0 || this.timingFilter === 'all';
    }
    return this.initiativeSearchScore(initiative, query) > 0 || markers.length > 0;
  }

  private markerVisible(marker: TimelineMarker, initiative: TimelineInitiative) {
    return this.markerMatchesFilters(marker, initiative);
  }

  private filteredMarkersForInitiativeOnly(initiative: TimelineInitiative) {
    return initiative.valueMarkers.filter((marker) =>
      this.markerMatchesFilters(marker, initiative),
    );
  }

  private markerMatchesFilters(marker: TimelineMarker, initiative: TimelineInitiative) {
    if (
      this.valueCaptureGapsOnly() &&
      !this.markerHasEvidenceGap(marker) &&
      !this.markerIsForecastOnly(marker)
    ) {
      return false;
    }
    if (this.timingFilter === 'recent' && marker.timing !== 'recent') {
      return false;
    }
    if (this.timingFilter === 'upcoming' && marker.timing !== 'upcoming') {
      return false;
    }
    if (this.timingFilter === 'at_risk' && this.markerTiming(marker, initiative) !== 'at_risk') {
      return false;
    }
    if (this.kpiFilter && !marker.kpis.some((kpi) => kpi.id === this.kpiFilter)) {
      return false;
    }
    const query = this.roadmapSearch.trim().toLowerCase();
    if (!query) {
      return true;
    }
    return scoreSearchDocument(query, this.markerSearchDocument(marker, initiative)) > 0;
  }

  private initiativeSearchScore(initiative: TimelineInitiative, query: string) {
    return scoreSearchDocument(query, this.initiativeSearchDocument(initiative));
  }

  private initiativeSearchDocument(initiative: TimelineInitiative) {
    return buildProgramDetailInitiativeSearchDocument(
      initiative,
      this.detail(),
      this.programDetailSearchLabels(),
    );
  }

  private markerSearchDocument(marker: TimelineMarker, initiative: TimelineInitiative) {
    return buildProgramDetailMarkerSearchDocument(
      marker,
      initiative,
      this.programDetailSearchLabels(),
    );
  }

  private programDetailSearchLabels(): ProgramDetailSearchLabels {
    return {
      areaName: (areaId) => this.areaName(areaId),
      statusLabel: (status) => this.statusLabel(status),
      typeLabel: (type) => this.typeLabel(type),
      proofTimingLabel: (marker, initiative) => this.proofTimingLabel(marker, initiative),
      markerTiming: (marker, initiative) => this.markerTiming(marker, initiative),
      markerEvidenceLabel: (marker) => this.markerEvidenceLabel(marker),
      parentForInitiative: (initiativeId) => this.parentForInitiative(initiativeId),
      childrenOf: (initiativeId) => this.childrenOf(initiativeId),
      markersForInitiativeTree: (initiative, applyFilters) =>
        this.markersForInitiativeTree(initiative, applyFilters),
      markerNeedsAttention: (marker, initiative) => this.markerNeedsAttention(marker, initiative),
    };
  }

  private validateProgram(form: ProgramForm) {
    const errors: ProgramFormErrors = {};
    if (!form.name.trim()) {
      errors.name = 'Program name is required.';
    }
    if (!form.objective?.trim()) {
      errors.objective = 'Objective is required.';
    }
    if (form.startDate && form.endDate && form.startDate > form.endDate) {
      errors.dateRange = 'Start date cannot be after target end date.';
    }
    if (form.status && !this.statusOptions.includes(form.status)) {
      errors.status = 'Choose a valid program state.';
    }
    return errors;
  }

  private validateInitiative(form: InitiativeForm) {
    const errors: InitiativeFormErrors = {};
    if (!form.title.trim()) {
      errors.title = 'Initiative title is required.';
    }
    if (form.startDate && form.endDate && form.startDate > form.endDate) {
      errors.dateRange = 'Start date cannot be after end date.';
    }
    return errors;
  }

  private errorMessage(error: unknown, fallback: string) {
    const payload = (
      error as { error?: { message?: string | string[]; errors?: Array<{ message?: string }> } }
    )?.error;
    if (Array.isArray(payload?.message) && payload.message.length) {
      return payload.message.join(' ');
    }
    if (typeof payload?.message === 'string' && payload.message.trim()) {
      return payload.message;
    }
    if (Array.isArray(payload?.errors) && payload.errors.length) {
      const message = payload.errors
        .map((item) => item.message)
        .filter((value): value is string => Boolean(value))
        .join(' ');
      if (message) {
        return message;
      }
    }
    const directMessage = (error as { message?: string })?.message;
    return typeof directMessage === 'string' && directMessage.trim() ? directMessage : fallback;
  }
}

function stripProgramDrillbackQuery(
  query: Record<string, string | undefined>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(query).filter(([, value]) => Boolean(value)),
  ) as Record<string, string>;
}
