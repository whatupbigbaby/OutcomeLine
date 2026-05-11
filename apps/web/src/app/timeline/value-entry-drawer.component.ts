import {
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ValueTrakApi } from '../core/api.service';
import { NeedleMoverGaugeComponent } from '../shared/components/needle-mover-gauge/needle-mover-gauge.component';
import { ReadinessExplanationComponent } from '../shared/components/ui/readiness-explanation.component';
import { explainReadiness } from '../core/readiness-explanation';
import type {
  AttributionStrength,
  BeneficiaryType,
  ConfidenceLevel,
  ContributionType,
  EvidenceSignal,
  EvidenceType,
  Initiative,
  Kpi,
  ReviewCadence,
  UnitOfMeasure,
  QuantificationType,
  ValueItemContributionClaim,
  ValueCategory,
  ValueSubType,
  ValueSuggestion,
  ValueTemplate,
  BenefitRealizationStatus,
  OutcomeContributionSuggestionInput,
  IncrementalValueItem,
  Program,
} from '@value-trak/types';
import {
  attributionStrengthLabel,
  BUSINESS_OUTCOME_METRICS,
  businessCapabilityLabel,
  contributionClaimReviewBadges,
  contributionReviewBadgeLabel,
  contributionTypeLabel,
  createContributionClaimDraft,
  EVIDENCE_SOURCE_SYSTEMS,
  evidenceTypeLabel,
  formatEvidenceSignalDisplay,
  getReviewState,
  LEADING_OPERATIONAL_INDICATORS,
  leadingIndicatorById,
  legacyImpactToNeedleMoverScore,
  outcomeMetricById,
  orderedEvidenceSignals,
  recommendedNextAction,
  realizationStatusLabel,
  reviseContributionClaim,
  reviewCadenceLabel,
  reviewStateLabel,
  roundNeedleMoverScore,
  suggestOutcomeContributionFromValueItem,
  unitLabel,
} from '@value-trak/types';
import {
  LOCAL_SEARCH_DEBOUNCE_MS,
  highlightSearchSegments,
  normalizeSearchText,
  rankSearchDocuments,
  type HighlightSegment,
  type LocalSearchDocument,
} from '../core/search/local-search';
import {
  buildValueEntryDraftQualitySignals,
  buildOutcomeContributionSuggestionInput,
  buildValueEntryCaptureViewModel,
  buildValueEntryDrawerLookups,
  buildValueEntrySaveFeedback,
  buildValueEntrySuggestionRequest,
  createBlankValueEntryDraft,
  resolveValueEntryDrawerMode,
  type ValueEntryDraft,
  type ValueEntrySaveFeedback,
  valueEntryDraftFromValueItem,
} from './value-entry-drawer-view-model';

const EVIDENCE_SOURCE_SYSTEM_SET = new Set<string>(EVIDENCE_SOURCE_SYSTEMS);
type EvidenceSourceSystemHint = {
  sourceSystem: NonNullable<EvidenceSignal['sourceSystem']>;
  sourceLabel: string;
  evidenceType?: EvidenceType;
  reason: string;
};
type ValueEntryStatus = 'upcoming' | 'recent' | 'ready' | 'needs-validation';

const EVIDENCE_SOURCE_HINT_RULES: Array<{
  sourceSystem: NonNullable<EvidenceSignal['sourceSystem']>;
  sourceLabel: string;
  evidenceType: EvidenceType;
  reason: string;
  pattern: RegExp;
}> = [
  {
    sourceSystem: 'Finance Validation',
    sourceLabel: 'Finance validation review',
    evidenceType: 'realization_review',
    reason:
      'Use when Finance can validate actual release or savings; otherwise keep the value as Forecast.',
    pattern:
      /\b(finance review|finance validation|finance reviewed|validated by finance|finance-reviewed|forecast savings|forecasted savings|projected savings|estimated savings|capital release|working capital release|working capital|carrying cost|cost avoidance)\b/,
  },
  {
    sourceSystem: 'AOG Support Desk',
    sourceLabel: 'AOG support desk review',
    evidenceType: 'measured',
    reason: 'Useful for AOG, field service, urgent support, and return-to-service proof.',
    pattern:
      /\b(aog|grounded|return to service|return-to-service|field service|mro|service response|repair|product support)\b/,
  },
  {
    sourceSystem: 'Machine Telemetry',
    sourceLabel: 'Machine telemetry extract',
    evidenceType: 'measured',
    reason: 'Useful for OEE, downtime, asset health, and predictive maintenance proof.',
    pattern: /\b(oee|machine|asset|telemetry|downtime|predictive|mtbf|mttr|unplanned)\b/,
  },
  {
    sourceSystem: 'CMMS',
    sourceLabel: 'CMMS work order review',
    evidenceType: 'measured',
    reason: 'Useful for maintenance work orders, turnaround, and equipment readiness proof.',
    pattern: /\b(cmms|maintenance|work order|work-order|turnaround|equipment readiness)\b/,
  },
  {
    sourceSystem: 'MRB System',
    sourceLabel: 'MRB disposition review',
    evidenceType: 'measured',
    reason: 'Useful for MRB aging, disposition, nonconformance, and quality blocker proof.',
    pattern: /\b(mrb|material review board|disposition|nonconformance|non-conformance)\b/,
  },
  {
    sourceSystem: 'QMS',
    sourceLabel: 'QMS quality review',
    evidenceType: 'measured',
    reason: 'Useful for inspection, FPY, rework, scrap, and quality closure proof.',
    pattern: /\b(qms|quality|inspection|fpy|first pass|first-pass|rework|scrap)\b/,
  },
  {
    sourceSystem: 'PLM',
    sourceLabel: 'PLM release review',
    evidenceType: 'control_signal',
    reason:
      'Useful for engineering release, BFE, configuration, routing, and digital-thread proof.',
    pattern:
      /\b(plm|engineering|bfe|configuration|routing|work instruction|digital thread|change release)\b/,
  },
  {
    sourceSystem: 'Supplier Portal',
    sourceLabel: 'Supplier portal commitment review',
    evidenceType: 'directional_signal',
    reason: 'Useful for supplier commitments, ASN quality, vendor delays, and constraint proof.',
    pattern: /\b(supplier|vendor|asn|commitment|past due|past-due|constraint)\b/,
  },
  {
    sourceSystem: 'ERP',
    sourceLabel: 'ERP material planning review',
    evidenceType: 'measured',
    reason:
      'Useful for shortages, inventory, working capital, procurement, and material readiness proof.',
    pattern:
      /\b(erp|shortage|inventory|working capital|material|mrp|po|procurement|spares|parts)\b/,
  },
  {
    sourceSystem: 'MES',
    sourceLabel: 'MES production review',
    evidenceType: 'measured',
    reason: 'Useful for production completion, cycle time, WIP, line, schedule, and release proof.',
    pattern:
      /\b(mes|production|completion|cycle|throughput|wip|schedule|line|cell|closeout|release)\b/,
  },
];

@Component({
  selector: 'ivt-value-entry-drawer',
  imports: [FormsModule, NeedleMoverGaugeComponent, ReadinessExplanationComponent],
  template: `
    <aside class="drawer-backdrop" (click)="handleBackdropClick()"></aside>
    <section
      class="value-drawer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="value-entry-drawer-title"
      aria-describedby="value-entry-drawer-description"
      tabindex="-1"
      (keydown.escape)="closed.emit()"
    >
      <header class="drawer-header">
        <div class="drawer-title-block">
          <p class="eyebrow">
            {{ isEditing() ? 'Edit Incremental Value Item' : 'Fast value capture' }}
          </p>
          <h2 id="value-entry-drawer-title">
            {{ isEditing() ? 'Update Incremental Value Item' : 'Capture Incremental Value Item' }}
          </h2>
          <p class="drawer-helper-copy" id="value-entry-drawer-description">
            Create a concise Value Item: what business value changed, where it showed up, when it
            lands, and which KPI / Metric it influences.
          </p>
          @if (contextHelperText) {
            <p class="drawer-context-detail">{{ contextHelperText }}</p>
          }
          @if (contextLabel || currentProgramName() || currentInitiativeName()) {
            <nav class="drawer-breadcrumb" aria-label="Capture context">
              @if (contextLabel) {
                <span>{{ contextLabel }}</span>
              }
              @if (currentProgramName()) {
                <span>{{ currentProgramName() }}</span>
              }
              @if (currentInitiativeName()) {
                <span>{{ currentInitiativeName() }}</span>
              }
            </nav>
          }
        </div>
        <button
          type="button"
          class="icon-button"
          (click)="closed.emit()"
          [disabled]="saveClosePending()"
          aria-label="Close Value Item drawer"
        >
          Close
        </button>
      </header>

      <form class="drawer-form" (ngSubmit)="save()">
        <section class="capture-context-card" aria-label="Current Value Item context">
          <div class="capture-context-copy">
            <span>Current capture context</span>
            <strong>{{ captureContextHeadline() }}</strong>
            <p>{{ captureContextDetail() }}</p>
          </div>
          <div class="capture-context-items">
            <span>
              <small>Program</small>
              <strong>{{ currentProgramName() || 'Choose Program' }}</strong>
            </span>
            <span>
              <small>Initiative</small>
              <strong>{{ currentInitiativeName() || 'Choose Initiative' }}</strong>
            </span>
            <span>
              <small>Date</small>
              <strong>{{ model.startDate || 'Choose date' }}</strong>
            </span>
            @if (captureContextSourceHint(); as sourceHint) {
              <span [title]="sourceHint.sourceLabel">
                <small>Proof source</small>
                <strong>{{ sourceHintDisplayLabel(sourceHint) }}</strong>
              </span>
            }
          </div>
        </section>

        <section
          class="capture-section primary-capture-section"
          aria-labelledby="value-headline-section"
        >
          <div class="capture-section-heading">
            <span>Value Item title</span>
            <h3 id="value-headline-section">What value should leaders remember?</h3>
            <p>
              Use a short, business-facing title. This becomes the Value Item leaders scan first.
            </p>
          </div>

          <label class="priority-field">
            <span class="label-row">Value Item title <strong>Required</strong></span>
            <input
              name="title"
              [(ngModel)]="model.title"
              placeholder="Supplier shortage risk before line impact"
            />
            @if (errors().title) {
              <small class="field-error">{{ errors().title }}</small>
            }
          </label>

          <details class="advanced-capture-disclosure assist-disclosure">
            <summary>
              <span>Need help wording this?</span>
              <strong>Optional</strong>
            </summary>
            <label class="priority-field compact-assist-input">
              Rough contributor text
              <textarea
                name="technicalInput"
                [(ngModel)]="model.technicalInputSummary"
                rows="2"
                placeholder="Implemented supplier feed dashboard for planners to track late parts and shortages"
              ></textarea>
              <small class="field-hint"
                >Paste technical or project wording here. Suggestions can draft business consequence
                language, KPI / Metric, and category when useful.</small
              >
            </label>
            <section
              class="capture-assist-card assisted-authoring-panel"
              aria-labelledby="assisted-authoring-title"
            >
              <div class="capture-assist-copy">
                <span>Optional assisted authoring</span>
                <h3 id="assisted-authoring-title">Translate rough work into business value</h3>
                <p>
                  Generate concise editable language grounded in the selected program, initiative,
                  and value taxonomy. Suggestions stay editable drafts; nothing changes until you
                  apply a specific field.
                </p>
              </div>

              <div class="assist-context-strip">
                <span>{{ currentProgramName() || 'Program context pending' }}</span>
                <span>{{ currentInitiativeName() || 'Choose initiative context' }}</span>
                @if (categoryName(model.valueCategoryId) !== 'Value category') {
                  <span>{{ categoryName(model.valueCategoryId) }}</span>
                }
                @if (subtypeName(model.valueSubTypeId) !== 'Value subtype') {
                  <span>{{ subtypeName(model.valueSubTypeId) }}</span>
                }
              </div>

              <div class="authoring-action-row">
                <button
                  type="button"
                  class="secondary-action"
                  (click)="generateSuggestions()"
                  [disabled]="suggesting()"
                >
                  {{ suggesting() ? 'Finding value wording' : 'Generate suggestions' }}
                </button>
                <span>Uses the rough text above. Apply only the parts that help.</span>
              </div>

              @if (suggestionNotice()) {
                <p class="suggestion-notice">{{ suggestionNotice() }}</p>
              }

              @if (suggestions().length) {
                <div class="suggestion-stack assisted-suggestion-stack">
                  <p class="field-label">Editable draft business-value language</p>
                  @for (suggestion of suggestions().slice(0, 1); track suggestion.rank) {
                    <article
                      class="suggestion-card"
                      [class.high-confidence]="suggestion.confidence === 'high'"
                    >
                      <div class="suggestion-meta">
                        <span class="suggestion-rank">Best suggestion</span>
                        <span class="confidence-tag" [class.high]="suggestion.confidence === 'high'"
                          >{{ suggestion.confidence }} confidence</span
                        >
                      </div>
                      <div class="suggestion-output-grid">
                        <div class="suggestion-output-row">
                          <span>Suggested title</span>
                          <strong>{{ suggestion.suggestedTitle }}</strong>
                          <button
                            type="button"
                            class="link-action"
                            (click)="applySuggestionTitle(suggestion)"
                          >
                            Apply title
                          </button>
                        </div>
                        <div class="suggestion-output-row">
                          <span>Suggested business consequence</span>
                          <p>{{ suggestion.suggestedOutcomeStatement }}</p>
                          <button
                            type="button"
                            class="link-action"
                            (click)="applySuggestionOutcome(suggestion)"
                          >
                            Apply outcome
                          </button>
                        </div>
                        <div class="suggestion-output-row">
                          <span>Suggested category / subtype</span>
                          <strong>{{ suggestionCategorySummary(suggestion) }}</strong>
                          <button
                            type="button"
                            class="link-action"
                            (click)="applySuggestionCategory(suggestion)"
                          >
                            Apply category / subtype
                          </button>
                        </div>
                        <div class="suggestion-output-row">
                          <span>Suggested measure tags</span>
                          <strong>{{ suggestedKpiNames(suggestion) }}</strong>
                          <button
                            type="button"
                            class="link-action"
                            (click)="applySuggestionKpis(suggestion)"
                          >
                            Apply tags
                          </button>
                        </div>
                      </div>
                      <div class="suggestion-explanation">
                        <small>{{ suggestion.explanation }}</small>
                      </div>
                      <div class="suggestion-action-row">
                        <button
                          type="button"
                          class="primary-action"
                          (click)="applySuggestion(suggestion)"
                        >
                          Apply all
                        </button>
                      </div>
                    </article>
                  }
                </div>
              }
            </section>
          </details>
        </section>

        <section
          class="capture-section primary-capture-section business-value-section"
          aria-labelledby="business-outcome-section"
        >
          <div class="capture-section-heading">
            <span>Business value statement</span>
            <h3 id="business-outcome-section">
              What incremental value was delivered or is coming?
            </h3>
            <p>
              Say who benefits and what improved. Keep this operational, specific, and
              attribution-safe.
            </p>
          </div>

          <label class="priority-field">
            <span class="label-row">Business value statement <strong>Required</strong></span>
            <textarea
              name="outcomeStatement"
              [(ngModel)]="model.outcomeStatement"
              rows="5"
              placeholder="Supply teams can see high-risk shortages earlier, reducing reactive coordination before production start."
            ></textarea>
            @if (errors().outcomeStatement) {
              <small class="field-error">{{ errors().outcomeStatement }}</small>
            }
          </label>

          @if (prefillNotice()) {
            <div class="editable-prefill-note">
              <strong>Editable pattern draft</strong>
              <p>{{ prefillNotice() }}</p>
            </div>
          }
        </section>

        <section class="capture-section" aria-labelledby="where-belongs-section">
          <div class="capture-section-heading">
            <span>Where this belongs</span>
            <h3 id="where-belongs-section">Program / Initiative</h3>
            <p>Attach the proof point to the roadmap workstream where this value showed up.</p>
          </div>

          <div class="context-summary-grid">
            <label class="required-context-field">
              <span class="label-row">Program <strong>Required</strong></span>
              <select
                name="programId"
                [ngModel]="selectedProgramId()"
                (ngModelChange)="setProgramSelection($event)"
              >
                <option value="">Choose Program</option>
                @for (program of programs; track program.id) {
                  <option [value]="program.id">{{ program.name }}</option>
                }
              </select>
              @if (currentProgramObjective()) {
                <small class="field-hint">{{ currentProgramObjective() }}</small>
              } @else {
                <small class="field-hint"
                  >Prefills from Program or Timeline context when available.</small
                >
              }
            </label>

            <label class="required-context-field">
              <span class="label-row">Initiative <strong>Required</strong></span>
              <select
                name="initiativeId"
                [ngModel]="model.initiativeId"
                (ngModelChange)="setInitiativeSelection($event)"
              >
                @if (requireExplicitInitiativeSelectionSignal()) {
                  <option value="">Choose initiative before saving</option>
                }
                @for (initiative of initiativesForSelectedProgram(); track initiative.id) {
                  <option [value]="initiative.id">
                    {{ initiative.shortTitle || initiative.title }}
                  </option>
                }
              </select>
              @if (errors().initiativeId) {
                <small class="field-error">{{ errors().initiativeId }}</small>
              } @else {
                <small class="field-hint"
                  >This is where the Value Item attaches to the roadmap.</small
                >
              }
            </label>
          </div>
        </section>

        <section class="capture-section" aria-labelledby="timing-realization-section">
          <div class="capture-section-heading">
            <span>Date and status</span>
            <h3 id="timing-realization-section">When does the value show up?</h3>
            <p>Mark whether this is expected value or a recent gain that needs proof.</p>
          </div>

          <div class="form-grid">
            <label>
              <span class="label-row">Date achieved or expected <strong>Required</strong></span>
              <input name="startDate" type="date" [(ngModel)]="model.startDate" />
              @if (errors().startDate) {
                <small class="field-error">{{ errors().startDate }}</small>
              }
            </label>

            <label>
              Recent or Upcoming / status
              <select
                name="captureStatus"
                [ngModel]="captureStatus()"
                (ngModelChange)="setCaptureStatus($event)"
              >
                <option value="upcoming">Upcoming / expected</option>
                <option value="recent">Delivered / observed signal</option>
                <option value="ready">Delivered with proof</option>
                <option value="needs-validation">Watch</option>
              </select>
            </label>
          </div>

          <div class="drawer-inline-note">
            <span>Current posture</span>
            <strong>{{ realizationPostureLabel() }}</strong>
            <p>{{ realizationPostureHelper() }}</p>
          </div>

          <details class="advanced-capture-disclosure">
            <summary>
              <span>Date range and validation details</span>
              <strong>Optional</strong>
            </summary>
            <div class="form-grid metadata-grid compact-metadata-grid">
              <label>
                Timing mode
                <select
                  name="timingMode"
                  [ngModel]="model.isPointInTime ? 'point' : 'span'"
                  (ngModelChange)="setTimingMode($event)"
                >
                  <option value="point">Point-in-time Value Item</option>
                  <option value="span">Value spans a date range</option>
                </select>
              </label>

              @if (!model.isPointInTime) {
                <label>
                  End date
                  <input name="endDate" type="date" [(ngModel)]="model.endDate" />
                  @if (errors().endDate) {
                    <small class="field-error">{{ errors().endDate }}</small>
                  }
                </label>
              }
            </div>
            <div class="form-grid metadata-grid compact-metadata-grid">
              <label>
                Proof support
                <select name="quantificationType" [(ngModel)]="model.quantificationType">
                  @for (type of quantificationTypeOptions; track type) {
                    <option [value]="type">{{ quantificationTypeLabel(type) }}</option>
                  }
                </select>
              </label>

              <label>
                Confidence
                <select name="confidenceLevel" [(ngModel)]="model.confidenceLevel">
                  @for (level of confidenceOptions; track level) {
                    <option [value]="level">{{ confidenceLabel(level) }}</option>
                  }
                </select>
              </label>

              <label>
                Beneficiary
                <select name="beneficiaryType" [(ngModel)]="model.beneficiaryType">
                  @for (beneficiary of beneficiaryOptions; track beneficiary) {
                    <option [value]="beneficiary">{{ beneficiaryLabel(beneficiary) }}</option>
                  }
                </select>
              </label>
            </div>
          </details>
        </section>

        <section class="capture-section" aria-labelledby="metric-score-section">
          <div class="capture-section-heading">
            <span>KPI / Metric and score</span>
            <h3 id="metric-score-section">Which metric is influenced?</h3>
            <p>Add the operating measure leaders should connect to this Value Item.</p>
          </div>

          <div class="form-grid metric-score-grid">
            <label>
              KPI / Metric impacted
              <select name="kpiId" [(ngModel)]="selectedKpi" (change)="addKpi()">
                <option value="">Add KPI / Metric when known</option>
                @for (kpi of kpis; track kpi.id) {
                  <option [value]="kpi.id">{{ kpi.kpiName }}</option>
                }
              </select>
              <small class="field-hint"
                >Helpful for briefing; save can continue while the source-owned measure is
                clarified.</small
              >
            </label>

            <label class="compact-score-field">
              Value score (optional)
              <input
                name="valueScore"
                type="number"
                min="0"
                max="10"
                step="0.1"
                [ngModel]="model.impactScore"
                (ngModelChange)="setNeedleMoverScore($event)"
                placeholder="5.0"
              />
              @if (errors().impactScore) {
                <small class="field-error">{{ errors().impactScore }}</small>
              }
            </label>
          </div>

          <div class="chip-row primary-metric-chip-row">
            @for (kpiId of model.kpiIds; track kpiId) {
              <button type="button" class="tag-chip" (click)="removeKpi(kpiId)">
                {{ kpiName(kpiId) }} x
              </button>
            } @empty {
              <span class="field-hint"
                >No KPI / Metric selected yet. Briefing Readiness will flag this as a Missing
                value link before executive review.</span
              >
            }
          </div>

          <label class="secondary-notes-field">
            <span class="notes-label-row">
              <span>Notes</span>
              <small>Optional contributor context</small>
            </span>
            <textarea
              name="notes"
              [(ngModel)]="model.notes"
              rows="1"
              placeholder="Add source, owner, or follow-up context only if it helps."
            ></textarea>
          </label>

          <details class="advanced-capture-disclosure">
            <summary>
              <span>Taxonomy and reusable language</span>
              <strong>Advanced</strong>
            </summary>

            <div class="form-grid">
              <label>
                Value category
                <select
                  name="valueCategoryId"
                  [(ngModel)]="model.valueCategoryId"
                  (change)="syncTemplateAfterCategoryChange()"
                >
                  @for (category of categories; track category.id) {
                    <option [value]="category.id">{{ category.categoryName }}</option>
                  }
                </select>
                @if (errors().valueCategoryId) {
                  <small class="field-error">{{ errors().valueCategoryId }}</small>
                }
              </label>

              <label>
                Subtype
                <select name="valueSubTypeId" [(ngModel)]="model.valueSubTypeId">
                  <option value="">Choose after starting language</option>
                  @for (subType of filteredSubTypes(); track subType.id) {
                    <option [value]="subType.id">{{ subType.subtypeName }}</option>
                  }
                </select>
              </label>
            </div>

            <div class="form-grid template-picker-grid">
              <label>
                Reusable value language
                <input
                  name="templateSearch"
                  type="search"
                  autocomplete="off"
                  [ngModel]="templateSearchInput"
                  (ngModelChange)="setTemplateSearch($event)"
                  (focus)="openTemplateResults()"
                  (keydown)="onTemplateSearchKeydown($event)"
                  placeholder="Search AOG, WIP, supplier, closeout"
                  [attr.aria-expanded]="templateResultsOpen()"
                  [attr.aria-activedescendant]="activeTemplateDescendantId()"
                />
              </label>

              <div class="selected-template-card">
                <span class="field-label">Starting language</span>
                @if (selectedTemplate(); as template) {
                  <strong>{{ templateTitle(template) }}</strong>
                  <p>{{ template.defaultOutcomeStatement }}</p>
                  <span class="template-suggestion-meta selected-template-proof-cues">
                    @if (templatePrimaryKpiCue(template); as kpiCue) {
                      <i>KPI / Metric: {{ kpiCue }}</i>
                    }
                    @if (templateSourceHint(template); as hint) {
                      <i>Proof source hint: {{ sourceHintDisplayLabel(hint) }}</i>
                    }
                  </span>
                } @else {
                  <strong>Choose reusable value language</strong>
                  <p>
                    {{
                      filteredTemplates().length
                        ? filteredTemplates().length + ' ranked suggestions'
                        : 'Search by outcome, operating area, or source system such as ERP, MES, PLM, MRB, AOG, or Machine Telemetry'
                    }}
                  </p>
                }
              </div>
            </div>

            @if (templateResultsOpen()) {
              <section
                class="template-suggestion-list"
                role="listbox"
                aria-label="Reusable value language results"
              >
                @for (template of visibleTemplateResults(); track template.id; let index = $index) {
                  <button
                    type="button"
                    class="template-suggestion-option"
                    role="option"
                    [id]="templateResultId(index)"
                    [class.active]="activeTemplateIndex() === index"
                    (mouseenter)="activeTemplateIndex.set(index)"
                    (click)="selectTemplate(template)"
                  >
                    <span class="template-suggestion-main">
                      <strong>
                        @for (
                          segment of highlightTemplateText(templateTitle(template));
                          track $index
                        ) {
                          @if (segment.match) {
                            <mark>{{ segment.text }}</mark>
                          } @else {
                            {{ segment.text }}
                          }
                        }
                      </strong>
                      <small>
                        @for (
                          segment of highlightTemplateText(template.defaultOutcomeStatement);
                          track $index
                        ) {
                          @if (segment.match) {
                            <mark>{{ segment.text }}</mark>
                          } @else {
                            {{ segment.text }}
                          }
                        }
                      </small>
                    </span>
                    <span class="template-suggestion-meta">
                      <i>{{ categoryName(template.valueCategoryId) }}</i>
                      <i>{{ subtypeName(template.valueSubTypeId) }}</i>
                      @if (templateSourceHint(template); as hint) {
                        <i>{{ hint.sourceSystem }}</i>
                      }
                      <i>{{ templateEvidencePosture(template) }}</i>
                      <i>{{ templateMappingCue(template) }}</i>
                      @for (chip of templateKpiChips(template); track chip) {
                        <i>{{ chip }}</i>
                      }
                    </span>
                  </button>
                } @empty {
                  <div class="template-suggestion-empty">
                    <strong>No reusable value language matches yet</strong>
                    <p>
                      Try an outcome, source system, or operating area such as AOG, WIP, shortage,
                      MRB, readiness, ERP, MES, PLM, Supplier Portal, AOG Support Desk, or Machine
                      Telemetry.
                    </p>
                  </div>
                }
              </section>
            }

            <section class="needle-score-section">
              <div class="score-section-copy">
                <span class="field-label">Value score helper</span>
                <p>
                  Optional comparison aid. Evidence and source context determine how briefable the
                  Value Item is.
                </p>
              </div>
              <ivt-needle-mover-gauge
                [value]="model.impactScore"
                (valueChange)="setNeedleMoverScore($event)"
                [interactive]="true"
                [showTicks]="true"
                [showLabels]="true"
                [error]="errors().impactScore || ''"
              ></ivt-needle-mover-gauge>
            </section>
          </details>
        </section>

        <details class="advanced-capture-disclosure evidence-readiness-disclosure">
          <summary>
            <span>Evidence, source, and governance details</span>
            <strong>Advanced</strong>
          </summary>
          <section
            class="capture-section evidence-readiness-section"
            aria-labelledby="evidence-readiness-section"
          >
            <div class="capture-section-heading">
              <span>Proof and briefing readiness</span>
              <h3 id="evidence-readiness-section">What source proof supports this?</h3>
              <p>
                Capture proof, source, validation, and value-link details when this Value Item is
                ready for governance or a leadership review.
              </p>
            </div>

            @if (evidenceSourceHint(); as hint) {
              <div class="evidence-hint-card">
                <div>
                  <span class="field-label">Proof hint</span>
                  <p>
                    Likely source: <strong>{{ sourceHintDisplayLabel(hint) }}</strong>
                    <small>{{ hint.reason }}</small>
                  </p>
                </div>
                <button type="button" class="secondary-action" (click)="applyEvidenceHint(hint)">
                  Use hint
                </button>
              </div>
            }

            <label>
              Proof / readiness prompt
              <textarea
                name="evidenceSummary"
                [(ngModel)]="model.evidenceSummary"
                rows="2"
                placeholder="Pilot feedback, readiness review, metric signal, or source to attach later"
              ></textarea>
            </label>
            <ivt-readiness-explanation
              [explanation]="drawerReadinessExplanation()"
            ></ivt-readiness-explanation>

            <details class="advanced-capture-disclosure">
              <summary>
                <span>Value-story link, source proof detail, and notes</span>
                <strong>Advanced</strong>
              </summary>

              <section class="mapping-suggestion-panel" aria-label="Suggested Value Story Link">
                <div class="outcome-workflow-header">
                  <div>
                    <span class="field-label">{{ currentMappingLabel() }}</span>
                    <p>
                      OutcomeLine can suggest a conservative outcome link for this proof point. Accept
                      it, adjust it, or save without it.
                    </p>
                    @if (mappingPanelMode() === 'accepted') {
                      <p class="mapping-applied-note">
                        Value-story link accepted. It will save with this proof point.
                      </p>
                    }
                    @if (mappingPanelMode() === 'skipped') {
                      <p class="mapping-skipped-note">
                        Value-story link skipped. You can still save this proof point and revisit
                        the link during a future value-link review.
                      </p>
                    }
                  </div>
                  <span
                    class="confidence-tag"
                    [class.high]="mappingConfidence() === 'High'"
                    [class.low]="mappingConfidence() === 'Low'"
                  >
                    {{ mappingConfidence() }} confidence
                  </span>
                </div>

                @if (mappingPanelMode() === 'skipped') {
                  <div class="mapping-empty-state">
                    <strong>Outcome link can wait</strong>
                    <p>
                      Save can continue without an outcome link. Add the link later during
                      value-link review when the supported outcome and proof source are clearer.
                    </p>
                  </div>
                } @else if (mappingPanelMode() === 'editing') {
                  <div class="mapping-edit-grid">
                    <label>
                      Supported business outcome
                      <select
                        name="suggestedOutcomeMetricId"
                        [(ngModel)]="claimDraft.outcomeMetricId"
                        (change)="syncClaimText()"
                      >
                        @for (outcome of suggestedOutcomes(); track outcome.id) {
                          <option [value]="outcome.id">{{ outcome.name }}</option>
                        }
                      </select>
                    </label>
                    <label>
                      Operating signal
                      <select
                        name="suggestedLeadingIndicatorId"
                        [ngModel]="claimDraft.leadingIndicatorIds[0] || ''"
                        (ngModelChange)="setPrimaryLeadingIndicator($event)"
                      >
                        @for (indicator of suggestedIndicators(); track indicator.id) {
                          <option [value]="indicator.id">{{ indicator.name }}</option>
                        }
                      </select>
                    </label>
                    <label>
                      How it contributes
                      <select
                        name="suggestedContributionType"
                        [(ngModel)]="claimDraft.contributionType"
                        (change)="syncClaimText()"
                      >
                        @for (type of contributionTypeOptions; track type) {
                          <option [value]="type">{{ contributionTypeLabel(type) }}</option>
                        }
                      </select>
                    </label>
                    <label>
                      Claim strength
                      <select
                        name="suggestedAttributionStrength"
                        [(ngModel)]="claimDraft.attributionStrength"
                        (change)="syncClaimText()"
                      >
                        @for (strength of attributionStrengthOptions; track strength) {
                          <option [value]="strength">
                            {{ attributionStrengthLabel(strength) }}
                          </option>
                        }
                      </select>
                    </label>
                    <label>
                      Evidence type
                      <select name="suggestedEvidenceType" [(ngModel)]="evidenceDraft.evidenceType">
                        @for (type of suggestedEvidenceTypes(); track type) {
                          <option [value]="type">{{ evidenceTypeLabel(type) }}</option>
                        }
                      </select>
                    </label>
                    <label>
                      Source system
                      <select name="suggestedSourceSystem" [(ngModel)]="evidenceDraft.sourceSystem">
                        @for (source of suggestedSourceSystems(); track source) {
                          <option [value]="source">{{ source }}</option>
                        }
                      </select>
                    </label>
                    <label>
                      Review cadence
                      <select name="suggestedReviewCadence" [(ngModel)]="claimDraft.reviewCadence">
                        @for (cadence of reviewCadenceOptions; track cadence) {
                          <option [value]="cadence">{{ reviewCadenceLabel(cadence) }}</option>
                        }
                      </select>
                    </label>
                    <label class="mapping-wide-field">
                      Leadership interpretation
                      <textarea
                        name="suggestedLeadershipInterpretation"
                        [(ngModel)]="claimDraft.leadershipInterpretation"
                        rows="2"
                      ></textarea>
                    </label>
                    <div class="linked-outcome-actions mapping-wide-field">
                      <button type="button" class="secondary-action" (click)="skipOutcomeMapping()">
                        Skip for Now
                      </button>
                      <button
                        type="button"
                        class="primary-action"
                        (click)="saveEditedSuggestedMapping()"
                      >
                        Save Link
                      </button>
                    </div>
                  </div>
                } @else {
                  <div
                    class="mapping-recommendation-card"
                    [class.low-confidence]="mappingConfidence() === 'Low'"
                  >
                    @if (mappingConfidence() === 'Low') {
                      <span class="review-recommended">Review recommended</span>
                    }
                    <div class="mapping-preview-grid">
                      <div>
                        <span>Business Outcome</span>
                        <strong>{{
                          suggestedOutcomes()[0]?.name || 'No strong suggestion yet'
                        }}</strong>
                      </div>
                      <div>
                        <span>Operating Signal</span>
                        <strong>{{
                          suggestedIndicators()[0]?.name || 'Add clearer value language'
                        }}</strong>
                      </div>
                      <div>
                        <span>How It Contributes</span>
                        <strong>{{
                          contributionTypeLabel(contributionSuggestion().defaultContributionType)
                        }}</strong>
                      </div>
                      <div>
                        <span>Claim Strength</span>
                        <strong>{{
                          attributionStrengthLabel(
                            contributionSuggestion().defaultAttributionStrength
                          )
                        }}</strong>
                      </div>
                      <div>
                        <span>Evidence Expectation</span>
                        <strong>{{ contributionSuggestion().suggestedEvidenceExpectation }}</strong>
                      </div>
                      <div>
                        <span>Review Cadence</span>
                        <strong>{{
                          reviewCadenceLabel(contributionSuggestion().suggestedReviewCadence)
                        }}</strong>
                      </div>
                    </div>
                    <div class="mapping-story-copy">
                      <span>Leadership Interpretation</span>
                      <p>{{ contributionSuggestion().suggestedLeadershipInterpretation }}</p>
                    </div>
                    <div class="mapping-story-copy">
                      <span>Why this was suggested</span>
                      @for (reason of contributionSuggestion().whySuggested; track reason) {
                        <p>{{ reason }}</p>
                      }
                    </div>
                    <div class="chip-row">
                      @for (type of suggestedEvidenceTypes().slice(0, 4); track type) {
                        <span class="metadata-chip">{{ evidenceTypeLabel(type) }}</span>
                      }
                      @for (source of suggestedSourceSystems().slice(0, 4); track source) {
                        <span class="metadata-chip">{{ source }}</span>
                      }
                    </div>
                    <div class="linked-outcome-actions">
                      <button type="button" class="secondary-action" (click)="skipOutcomeMapping()">
                        Skip for Now
                      </button>
                      <button
                        type="button"
                        class="secondary-action"
                        (click)="editSuggestedMapping()"
                      >
                        Edit Link
                      </button>
                      <button
                        type="button"
                        class="primary-action"
                        (click)="acceptSuggestedMapping()"
                      >
                        Accept Link
                      </button>
                    </div>
                  </div>
                }
              </section>

              <section class="outcome-workflow">
                <div class="outcome-workflow-header">
                  <div>
                    <span class="field-label">Value Story Link</span>
                    <p>
                      Explain which operational outcome this proof point supports and what evidence
                      makes it credible.
                    </p>
                  </div>
                  <button type="button" class="secondary-action" (click)="toggleOutcomeWorkflow()">
                    {{ linkOutcomeOpen() ? 'Hide value link' : 'Link business outcome' }}
                  </button>
                </div>

                @if (model.contributionClaims.length || mappingApplied()) {
                  <div class="linked-outcome-actions" aria-label="Linked outcome actions">
                    <button
                      type="button"
                      class="secondary-action"
                      (click)="openOutcomeWorkflowFor('evidence')"
                    >
                      Add Evidence
                    </button>
                    <button
                      type="button"
                      class="secondary-action"
                      (click)="openOutcomeWorkflowFor('review')"
                    >
                      Record Review
                    </button>
                    <button
                      type="button"
                      class="secondary-action"
                      (click)="openOutcomeWorkflowFor('revision')"
                    >
                      Revise Claim
                    </button>
                    <button
                      type="button"
                      class="secondary-action"
                      (click)="openOutcomeWorkflowFor('link')"
                    >
                      Link Another Outcome
                    </button>
                  </div>
                  <div class="contribution-chip-list">
                    @for (claim of model.contributionClaims; track claim.id) {
                      <span class="metadata-chip">
                        Influences {{ outcomeName(claim.outcomeMetricId) }} /
                        {{ attributionStrengthLabel(claim.attributionStrength) }}
                      </span>
                      <span class="metadata-chip">{{
                        realizationStatusLabel(claim.realizationStatus)
                      }}</span>
                      <span class="metadata-chip">{{ reviewStateForClaim(claim) }}</span>
                      @for (badge of reviewBadges(claim); track badge) {
                        <span class="metadata-chip review">{{
                          contributionReviewBadgeLabel(badge)
                        }}</span>
                      }
                      <span class="metadata-chip review">{{ nextActionForClaim(claim) }}</span>
                    }
                  </div>
                  <div class="evidence-timeline">
                    @for (claim of model.contributionClaims; track claim.id) {
                      <div class="evidence-timeline-claim">
                        <strong>{{ outcomeName(claim.outcomeMetricId) }}</strong>
                        <small>{{ latestReviewNote(claim) }}</small>
                        @for (signal of evidenceTimeline(claim); track signal.id) {
                          <span>
                            <b>{{ evidenceTypeLabel(signal.evidenceType) }}</b>
                            {{ evidenceDisplay(signal).primary }}
                            <small
                              >{{ signal.sourceLabel || 'Value realization review' }} /
                              {{ signal.timeWindow || 'review cycle' }}</small
                            >
                          </span>
                        }
                      </div>
                    }
                  </div>
                }

                @if (linkOutcomeOpen()) {
                  <div class="outcome-panel">
                    <div class="workflow-step">
                      <span>Step 1</span>
                      <p class="recommendation-note">{{ recommendationReason() }}</p>
                      <label>
                        Supported business outcome
                        <select
                          name="outcomeMetricId"
                          [(ngModel)]="claimDraft.outcomeMetricId"
                          (change)="syncClaimText()"
                        >
                          @for (outcome of suggestedOutcomes(); track outcome.id) {
                            <option [value]="outcome.id">
                              {{ outcome.name }} -
                              {{ businessCapabilityLabel(outcome.businessCapability) }}
                            </option>
                          }
                        </select>
                      </label>
                    </div>

                    <div class="workflow-step">
                      <span>Step 2</span>
                      <p class="field-label">Operating signals</p>
                      <p class="recommendation-note">
                        Pick the signals that would make this value story easier to review.
                      </p>
                      <div class="indicator-picker">
                        @for (indicator of suggestedIndicators(); track indicator.id) {
                          <label>
                            <input
                              type="checkbox"
                              [checked]="claimDraft.leadingIndicatorIds.includes(indicator.id)"
                              (change)="toggleLeadingIndicator(indicator.id)"
                            />
                            <strong>{{ indicator.name }}</strong>
                            <small>{{ unitLabel(indicator.unitOfMeasure) }}</small>
                          </label>
                        }
                      </div>
                    </div>

                    <div class="form-grid">
                      <label>
                        How it contributes
                        <select
                          name="contributionType"
                          [(ngModel)]="claimDraft.contributionType"
                          (change)="syncClaimText()"
                        >
                          @for (type of contributionTypeOptions; track type) {
                            <option [value]="type">{{ contributionTypeLabel(type) }}</option>
                          }
                        </select>
                      </label>
                      <label>
                        Claim strength
                        <select
                          name="attributionStrength"
                          [(ngModel)]="claimDraft.attributionStrength"
                          (change)="syncClaimText()"
                        >
                          @for (strength of attributionStrengthOptions; track strength) {
                            <option [value]="strength">
                              {{ attributionStrengthLabel(strength) }}
                            </option>
                          }
                        </select>
                      </label>
                    </div>

                    <div class="form-grid">
                      <label>
                        Realization state
                        <select name="realizationStatus" [(ngModel)]="claimDraft.realizationStatus">
                          @for (status of realizationStatusOptions; track status) {
                            <option [value]="status">{{ realizationStatusLabel(status) }}</option>
                          }
                        </select>
                      </label>
                      <label>
                        Claim confidence
                        <select name="claimConfidence" [(ngModel)]="claimDraft.confidence">
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </label>
                    </div>

                    <div class="form-grid">
                      <label>
                        Review Cadence
                        <select name="reviewCadence" [(ngModel)]="claimDraft.reviewCadence">
                          @for (cadence of reviewCadenceOptions; track cadence) {
                            <option [value]="cadence">{{ reviewCadenceLabel(cadence) }}</option>
                          }
                        </select>
                      </label>
                      <label>
                        Next Review Date
                        <input
                          type="date"
                          name="nextReviewDate"
                          [(ngModel)]="claimDraft.nextReviewDate"
                        />
                      </label>
                    </div>

                    <label>
                      Value story summary
                      <textarea
                        name="claimSummary"
                        [(ngModel)]="claimDraft.claimSummary"
                        rows="2"
                      ></textarea>
                    </label>
                    <label>
                      Expected value path
                      <textarea
                        name="valueHypothesis"
                        [(ngModel)]="claimDraft.valueHypothesis"
                        rows="2"
                      ></textarea>
                    </label>
                    <label>
                      Leadership Interpretation
                      <textarea
                        name="leadershipInterpretation"
                        [(ngModel)]="claimDraft.leadershipInterpretation"
                        rows="2"
                      ></textarea>
                    </label>

                    <div class="evidence-capture">
                      <div class="outcome-workflow-header">
                        <div>
                          <span class="field-label">Evidence detail</span>
                          <p>
                            Measured, estimated, qualitative, observed, risk, control, adoption, or
                            review evidence.
                          </p>
                        </div>
                        <button
                          type="button"
                          class="secondary-action"
                          (click)="addEvidenceSignal()"
                        >
                          Add Evidence Detail
                        </button>
                      </div>
                      <div class="form-grid">
                        <label>
                          Evidence Type
                          <select name="evidenceType" [(ngModel)]="evidenceDraft.evidenceType">
                            @for (type of suggestedEvidenceTypes(); track type) {
                              <option [value]="type">{{ evidenceTypeLabel(type) }}</option>
                            }
                          </select>
                        </label>
                        <label>
                          Related Indicator
                          <select
                            name="relatedLeadingIndicatorId"
                            [(ngModel)]="evidenceDraft.relatedLeadingIndicatorId"
                          >
                            @for (indicator of selectedIndicators(); track indicator.id) {
                              <option [value]="indicator.id">{{ indicator.name }}</option>
                            }
                          </select>
                        </label>
                      </div>
                      <label>
                        Evidence name
                        <input name="signalName" [(ngModel)]="evidenceDraft.signalName" />
                      </label>
                      <label>
                        {{
                          evidenceDraft.evidenceType === 'qualitative_proof'
                            ? 'Proof statement'
                            : 'What changed?'
                        }}
                        <textarea
                          name="signalSummary"
                          [(ngModel)]="evidenceDraft.signalSummary"
                          rows="2"
                        ></textarea>
                      </label>
                      @if (evidenceDraft.evidenceType !== 'qualitative_proof') {
                        <div class="form-grid">
                          <label>
                            Unit
                            <select name="evidenceUnit" [(ngModel)]="evidenceDraft.unitOfMeasure">
                              @for (unit of suggestedUnitOptions(); track unit) {
                                <option [value]="unit">{{ unitLabel(unit) }}</option>
                              }
                            </select>
                          </label>
                          <label>
                            Display Value
                            <input
                              name="displayValue"
                              [(ngModel)]="evidenceDraft.displayValue"
                              placeholder="9.6 days avg blocked"
                            />
                          </label>
                        </div>
                        <div class="form-grid">
                          <label>
                            Display Delta
                            <input
                              name="displayDelta"
                              [(ngModel)]="evidenceDraft.displayDelta"
                              placeholder="Down from 14.2 days"
                            />
                          </label>
                          <label>
                            Source
                            <input
                              name="sourceLabel"
                              [(ngModel)]="evidenceDraft.sourceLabel"
                              placeholder="MES work-release extract"
                            />
                          </label>
                        </div>
                      }
                      <div class="form-grid">
                        <label>
                          Source proof confidence
                          <select name="evidenceConfidence" [(ngModel)]="evidenceDraft.confidence">
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </select>
                        </label>
                        <label>
                          Source proof strength
                          <select
                            name="evidenceStrength"
                            [(ngModel)]="evidenceDraft.evidenceStrength"
                          >
                            <option value="weak">Weak</option>
                            <option value="moderate">Moderate</option>
                            <option value="strong">Strong</option>
                          </select>
                        </label>
                      </div>
                      @if (claimEvidenceSignals().length) {
                        <div class="evidence-ledger-list">
                          @for (signal of claimEvidenceSignals(); track signal.id) {
                            <span
                              >{{ evidenceDisplay(signal).primary }}
                              <small>{{ evidenceDisplay(signal).secondary }}</small></span
                            >
                          }
                        </div>
                      }
                    </div>

                    <div class="claim-actions">
                      <button
                        type="button"
                        class="secondary-action"
                        (click)="linkOutcomeOpen.set(false)"
                      >
                        Add outcome link later
                      </button>
                      <button
                        type="button"
                        class="secondary-action"
                        (click)="reviseCurrentClaim('forecasted')"
                      >
                        Mark forecasted
                      </button>
                      <button
                        type="button"
                        class="secondary-action"
                        (click)="reviseCurrentClaim('partially_realized')"
                      >
                        Mark partially realized
                      </button>
                      <button
                        type="button"
                        class="secondary-action"
                        (click)="reviseCurrentClaim('validated')"
                      >
                        Mark validated
                      </button>
                      <button
                        type="button"
                        class="secondary-action"
                        (click)="reviseCurrentClaim('at_risk')"
                      >
                        Mark at risk
                      </button>
                      <button
                        type="button"
                        class="secondary-action"
                        (click)="reviseCurrentClaim('not_realized')"
                      >
                        Mark not realized
                      </button>
                      <button
                        type="button"
                        class="primary-action"
                        (click)="saveContributionClaim()"
                      >
                        Save Value Story Link
                      </button>
                    </div>
                  </div>
                }
              </section>
            </details>
          </section>
        </details>

        <details class="advanced-capture-disclosure quality-disclosure">
          <summary>
            <span>Value story check</span>
            <strong>{{ draftQualityHeadline() }}</strong>
          </summary>
          <section class="capture-quality-panel" aria-label="Value story quality signals">
            <div class="quality-panel-heading">
              <span>Value story check</span>
              <strong>{{ draftQualityHeadline() }}</strong>
              <p>{{ draftQualityHelper() }}</p>
            </div>
            <div class="quality-signal-list">
              @for (signal of draftQualitySignals(); track signal.id) {
                <article [attr.data-tone]="signal.tone">
                  <span>{{ signal.label }}</span>
                  <p>{{ signal.detail }}</p>
                </article>
              }
            </div>
          </section>
        </details>

        @if (saveError()) {
          <p class="field-error">{{ saveError() }}</p>
        }
        @if (saveFeedback(); as feedback) {
          <section
            class="save-feedback-panel"
            [attr.data-tone]="feedback.tone"
            aria-live="polite"
            aria-label="Incremental Value Item save confirmation"
          >
            <div>
              <span>{{
                feedback.action === 'created' ? 'Created proof point' : 'Updated proof point'
              }}</span>
              <strong>{{ feedback.title }}</strong>
              <p>Attached to {{ feedback.attachmentLabel }}.</p>
              @if (feedback.continuationDetail) {
                <p>
                  <strong>{{ feedback.continuationDetail }}</strong>
                </p>
              }
            </div>
            <div class="save-feedback-readiness">
              <span>{{ feedback.readinessLabel }}</span>
              <p>{{ feedback.readinessDetail }}</p>
            </div>
          </section>
        } @else if (saveSuccess()) {
          <p class="save-success" aria-live="polite">{{ saveSuccess() }}</p>
        }

        <footer>
          <button
            type="button"
            class="secondary-action"
            (click)="closed.emit()"
            [disabled]="saving() || saveClosePending()"
          >
            Cancel
          </button>
          @if (!isEditing()) {
            <button
              type="button"
              class="secondary-action"
              (click)="saveAndContinue()"
              [disabled]="saving() || saveClosePending()"
            >
              {{ saving() && saveMode() === 'continue' ? 'Saving' : 'Save and add another' }}
            </button>
          }
          <button type="submit" class="primary-action" [disabled]="saving() || saveClosePending()">
            {{
              saving() && saveMode() === 'close'
                ? 'Saving'
                : isEditing()
                  ? 'Save changes'
                  : 'Save proof point'
            }}
          </button>
        </footer>
      </form>
    </section>
  `,
  styles: [
    `
      .value-drawer {
        width: min(720px, 100vw);
        background: linear-gradient(
          180deg,
          color-mix(in srgb, var(--primary) 4%, var(--surface)) 0,
          var(--surface) 190px
        );
      }

      .drawer-header {
        align-items: flex-start;
        padding: 1.15rem 1.25rem 1rem;
      }

      .drawer-title-block {
        display: grid;
        gap: 0.45rem;
        min-width: 0;
      }

      .drawer-title-block .eyebrow {
        margin: 0;
      }

      .drawer-title-block h2 {
        font-size: 1.28rem;
        line-height: 1.12;
      }

      .drawer-helper-copy {
        max-width: 560px;
        margin: 0;
        color: var(--text-soft);
        font-size: 0.92rem;
        font-weight: 740;
        line-height: 1.42;
      }

      .drawer-breadcrumb {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.35rem;
      }

      .drawer-breadcrumb span {
        display: inline-flex;
        align-items: center;
        max-width: 220px;
        min-height: 26px;
        border: 1px solid color-mix(in srgb, var(--primary) 18%, var(--line));
        border-radius: 999px;
        background: color-mix(in srgb, var(--primary) 7%, var(--surface));
        color: var(--primary-strong);
        padding: 0.24rem 0.52rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 0.7rem;
        font-weight: 900;
      }

      .drawer-form {
        gap: 0.8rem;
        padding: 0.9rem 1rem 1rem;
      }

      .capture-context-card {
        display: grid;
        grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.35fr);
        gap: 0.72rem;
        align-items: stretch;
        border: 1px solid color-mix(in srgb, var(--primary) 22%, var(--line));
        border-radius: 8px;
        background: color-mix(in srgb, var(--primary) 6%, var(--surface));
        padding: 0.74rem;
      }

      .capture-context-copy {
        display: grid;
        align-content: center;
        gap: 0.22rem;
        min-width: 0;
      }

      .capture-context-copy span,
      .capture-context-items small {
        color: var(--primary-strong);
        font-size: 0.65rem;
        font-weight: 950;
        text-transform: uppercase;
      }

      .capture-context-copy strong,
      .capture-context-items strong {
        min-width: 0;
        color: var(--text);
        font-size: 0.88rem;
        line-height: 1.25;
      }

      .capture-context-copy p {
        margin: 0;
        color: var(--muted);
        font-size: 0.76rem;
        font-weight: 760;
        line-height: 1.35;
      }

      .capture-context-items {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 0.45rem;
      }

      .capture-context-items span {
        display: grid;
        align-content: center;
        gap: 0.16rem;
        min-width: 0;
        min-height: 62px;
        border: 1px solid color-mix(in srgb, var(--primary) 16%, var(--line));
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface) 88%, white);
        padding: 0.52rem 0.58rem;
      }

      .capture-context-items strong {
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .capture-section {
        display: grid;
        gap: 0.78rem;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface) 88%, var(--surface-2));
        padding: 0.9rem;
      }

      .primary-capture-section {
        border-color: color-mix(in srgb, var(--primary) 20%, var(--line));
        background: var(--surface);
      }

      .business-value-section {
        border-color: color-mix(in srgb, var(--primary) 34%, var(--line));
        box-shadow: 0 10px 24px color-mix(in srgb, var(--primary) 8%, transparent);
      }

      .business-value-section textarea {
        min-height: 132px;
        font-size: 1rem;
        line-height: 1.45;
      }

      .evidence-readiness-section {
        background: color-mix(in srgb, var(--primary) 4%, var(--surface));
      }

      .capture-section-heading {
        display: grid;
        gap: 0.2rem;
      }

      .capture-section-heading span,
      .capture-assist-copy span,
      .context-summary-card span,
      .realization-helper span {
        color: var(--primary-strong);
        font-size: 0.67rem;
        font-weight: 950;
        text-transform: uppercase;
      }

      .capture-section-heading h3 {
        margin: 0;
        color: var(--text);
        font-size: 1rem;
        line-height: 1.22;
      }

      .capture-section-heading p,
      .capture-assist-copy p,
      .context-summary-card p,
      .realization-helper p {
        margin: 0;
        color: var(--muted);
        font-size: 0.79rem;
        font-weight: 720;
        line-height: 1.4;
      }

      .priority-field input,
      .priority-field textarea {
        border-color: color-mix(in srgb, var(--primary) 18%, var(--line));
        background: color-mix(in srgb, var(--surface) 86%, white);
        font-size: 0.95rem;
      }

      .label-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.65rem;
      }

      .label-row strong {
        border: 1px solid color-mix(in srgb, var(--accent) 22%, var(--line));
        border-radius: 999px;
        color: var(--accent);
        padding: 0.15rem 0.42rem;
        font-size: 0.62rem;
        font-weight: 950;
        text-transform: uppercase;
      }

      .capture-assist-card {
        display: grid;
        gap: 0.62rem;
        border: 1px dashed color-mix(in srgb, var(--primary) 24%, var(--line));
        border-radius: 8px;
        background: color-mix(in srgb, var(--primary) 4%, var(--surface));
        padding: 0.72rem;
      }

      .compact-assist-input {
        margin-top: 0.62rem;
      }

      .editable-prefill-note {
        display: grid;
        gap: 0.22rem;
        border: 1px solid color-mix(in srgb, var(--primary) 18%, var(--line));
        border-radius: 8px;
        background: color-mix(in srgb, var(--primary) 5%, var(--surface));
        padding: 0.62rem 0.68rem;
      }

      .editable-prefill-note strong {
        color: var(--text);
        font-size: 0.78rem;
        font-weight: 940;
      }

      .editable-prefill-note p {
        margin: 0;
        color: var(--muted);
        font-size: 0.76rem;
        font-weight: 760;
        line-height: 1.42;
      }

      .capture-assist-copy {
        display: grid;
        gap: 0.18rem;
      }

      .capture-assist-copy h3 {
        margin: 0;
        color: var(--text);
        font-size: 0.98rem;
        line-height: 1.22;
      }

      .assist-context-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 0.32rem;
      }

      .assist-context-strip span {
        display: inline-flex;
        align-items: center;
        min-height: 24px;
        max-width: 100%;
        border: 1px solid color-mix(in srgb, var(--primary) 16%, var(--line));
        border-radius: 999px;
        background: color-mix(in srgb, var(--primary) 6%, var(--surface));
        color: var(--primary-strong);
        padding: 0.2rem 0.48rem;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 0.68rem;
        font-weight: 900;
      }

      .authoring-action-row,
      .suggestion-action-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.48rem;
      }

      .authoring-action-row span,
      .suggestion-notice {
        margin: 0;
        color: var(--muted);
        font-size: 0.76rem;
        font-weight: 820;
      }

      .suggestion-stack {
        display: grid;
        gap: 0.55rem;
      }

      .suggestion-card {
        display: grid;
        gap: 0.62rem;
        border: 1px solid color-mix(in srgb, var(--primary) 18%, var(--line));
        border-radius: 8px;
        background: var(--surface);
        padding: 0.68rem;
      }

      .suggestion-card.high-confidence {
        border-color: color-mix(in srgb, var(--green) 32%, var(--line));
        background: color-mix(in srgb, var(--green) 5%, var(--surface));
      }

      .suggestion-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.35rem;
      }

      .suggestion-rank,
      .confidence-tag {
        display: inline-flex;
        align-items: center;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--surface-2);
        color: var(--muted);
        padding: 0.18rem 0.42rem;
        font-size: 0.66rem;
        font-weight: 900;
        text-transform: uppercase;
      }

      .confidence-tag.high {
        border-color: color-mix(in srgb, var(--green) 30%, var(--line));
        color: var(--green);
      }

      .suggestion-output-grid {
        display: grid;
        gap: 0.42rem;
      }

      .suggestion-output-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 0.26rem 0.55rem;
        align-items: start;
        border: 1px solid color-mix(in srgb, var(--line) 82%, transparent);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface) 88%, var(--surface-2));
        padding: 0.52rem;
      }

      .suggestion-output-row span,
      .suggestion-output-row strong,
      .suggestion-output-row p {
        min-width: 0;
      }

      .suggestion-output-row span {
        grid-column: 1 / -1;
        color: var(--primary-strong);
        font-size: 0.66rem;
        font-weight: 950;
        text-transform: uppercase;
      }

      .suggestion-output-row strong,
      .suggestion-output-row p {
        margin: 0;
        color: var(--text);
        font-size: 0.82rem;
        line-height: 1.35;
      }

      .suggestion-output-row p {
        color: var(--text-soft);
        font-weight: 760;
      }

      .suggestion-output-row .link-action {
        align-self: center;
        white-space: nowrap;
      }

      .suggestion-explanation small {
        display: block;
        color: var(--muted);
        font-size: 0.76rem;
        font-weight: 760;
        line-height: 1.35;
      }

      .context-summary-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(220px, 1fr);
        gap: 0.75rem;
        align-items: stretch;
      }

      .required-context-field select {
        border-color: color-mix(in srgb, var(--primary) 18%, var(--line));
        background: color-mix(in srgb, var(--surface) 90%, white);
      }

      .metric-score-grid {
        grid-template-columns: minmax(0, 1fr) minmax(112px, 0.28fr);
        align-items: start;
      }

      .compact-score-field input {
        max-width: 128px;
      }

      .context-summary-card,
      .realization-helper {
        display: grid;
        align-content: center;
        gap: 0.26rem;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface-2);
        min-height: 68px;
        padding: 0.62rem 0.72rem;
      }

      .context-summary-card strong,
      .realization-helper strong {
        color: var(--text);
        font-size: 0.88rem;
        line-height: 1.25;
      }

      .compact-metadata-grid label {
        opacity: 0.92;
      }

      .evidence-readiness-section > label {
        color: var(--text-soft);
      }

      .needle-score-section {
        border: 1px solid var(--line);
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 64%, var(--surface));
        margin-inline: 0;
        padding: 0.75rem;
      }

      .drawer-context-detail {
        max-width: 560px;
        margin: 0;
        color: var(--muted);
        font-size: 0.86rem;
        line-height: 1.45;
      }

      .value-drawer .chip-row {
        flex-wrap: wrap;
        gap: 0.42rem;
      }

      .primary-metric-chip-row .field-hint {
        display: inline-flex;
        align-items: center;
        min-height: 28px;
      }

      .secondary-notes-field {
        border-top: 1px solid color-mix(in srgb, var(--line) 84%, transparent);
        padding-top: 0.58rem;
      }

      .notes-label-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
      }

      .notes-label-row small {
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 820;
      }

      .secondary-notes-field textarea {
        min-height: 42px;
        color: var(--text-soft);
        font-size: 0.84rem;
      }

      .drawer-context-copy {
        margin: 0.2rem 0 0;
        color: var(--muted);
        font-size: 0.82rem;
        font-weight: 780;
      }

      .field-error {
        color: var(--accent);
        font-weight: 850;
        line-height: 1.35;
      }

      .field-hint {
        color: var(--muted);
        font-size: 0.74rem;
        font-weight: 760;
        line-height: 1.35;
      }

      .advanced-capture-disclosure {
        display: grid;
        gap: 0.62rem;
        border: 1px solid color-mix(in srgb, var(--primary) 14%, var(--line));
        border-radius: 8px;
        background: color-mix(in srgb, var(--surface-2) 58%, var(--surface));
        padding: 0.12rem;
      }

      .advanced-capture-disclosure[open] {
        padding: 0.12rem 0.12rem 0.68rem;
      }

      .advanced-capture-disclosure summary {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.7rem;
        min-height: 42px;
        border-radius: 7px;
        padding: 0.5rem 0.62rem;
        cursor: pointer;
        list-style: none;
      }

      .advanced-capture-disclosure summary::-webkit-details-marker {
        display: none;
      }

      .advanced-capture-disclosure summary::before {
        content: '+';
        display: inline-grid;
        place-items: center;
        width: 18px;
        height: 18px;
        border: 1px solid color-mix(in srgb, var(--primary) 24%, var(--line));
        border-radius: 50%;
        color: var(--primary-strong);
        font-size: 0.86rem;
        font-weight: 950;
        line-height: 1;
      }

      .advanced-capture-disclosure[open] summary::before {
        content: '-';
      }

      .advanced-capture-disclosure summary span {
        flex: 1;
        min-width: 0;
        color: var(--text);
        font-size: 0.82rem;
        font-weight: 900;
      }

      .advanced-capture-disclosure summary strong {
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--surface);
        color: var(--muted);
        padding: 0.16rem 0.42rem;
        font-size: 0.62rem;
        font-weight: 950;
        text-transform: uppercase;
        white-space: nowrap;
      }

      .advanced-capture-disclosure > :not(summary) {
        margin-inline: 0.56rem;
      }

      .advanced-capture-disclosure > label,
      .advanced-capture-disclosure > .form-grid,
      .advanced-capture-disclosure > .chip-row,
      .advanced-capture-disclosure > .capture-section,
      .advanced-capture-disclosure > .needle-score-section,
      .advanced-capture-disclosure > .template-suggestion-list,
      .advanced-capture-disclosure > .mapping-suggestion-panel,
      .advanced-capture-disclosure > .outcome-workflow {
        margin-top: 0.62rem;
      }

      .evidence-readiness-disclosure {
        border-style: dashed;
      }

      .assist-disclosure .capture-assist-card,
      .quality-disclosure .capture-quality-panel {
        margin-top: 0.5rem;
      }

      .drawer-inline-note {
        display: grid;
        gap: 0.24rem;
        align-content: center;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface-2);
        padding: 0.62rem 0.72rem;
        min-height: 62px;
      }

      .drawer-inline-note span {
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 900;
        text-transform: uppercase;
      }

      .drawer-inline-note strong {
        font-size: 0.88rem;
      }

      .metadata-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .selected-template-card,
      .template-suggestion-list,
      .template-suggestion-option,
      .template-suggestion-empty {
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface);
      }

      .selected-template-card {
        display: grid;
        gap: 0.18rem;
        min-height: 62px;
        padding: 0.58rem 0.7rem;
      }

      .selected-template-card strong,
      .selected-template-card p {
        margin: 0;
      }

      .selected-template-card p {
        display: -webkit-box;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow: hidden;
        color: var(--muted);
        font-size: 0.78rem;
        font-weight: 750;
        line-height: 1.35;
      }

      .evidence-hint-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        border: 1px solid color-mix(in srgb, var(--primary) 20%, var(--line));
        border-radius: 8px;
        background: color-mix(in srgb, var(--primary) 6%, var(--surface));
        padding: 0.58rem 0.7rem;
      }

      .evidence-hint-card p {
        margin: 0.12rem 0 0;
        color: var(--muted);
        font-size: 0.78rem;
        font-weight: 760;
        line-height: 1.35;
      }

      .evidence-hint-card strong {
        color: var(--text);
      }

      .evidence-hint-card small {
        display: block;
        margin-top: 0.16rem;
        color: var(--muted);
        font-weight: 720;
      }

      .capture-quality-panel,
      .save-feedback-panel {
        display: grid;
        gap: 0.62rem;
        border: 1px solid color-mix(in srgb, var(--primary) 18%, var(--line));
        border-radius: 8px;
        background: color-mix(in srgb, var(--primary) 4%, var(--surface));
        padding: 0.7rem;
      }

      .quality-panel-heading {
        display: grid;
        gap: 0.18rem;
      }

      .quality-panel-heading span,
      .save-feedback-panel span {
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 950;
        text-transform: uppercase;
      }

      .quality-panel-heading strong,
      .save-feedback-panel strong {
        color: var(--text);
        font-size: 0.92rem;
        line-height: 1.26;
      }

      .quality-panel-heading p,
      .save-feedback-panel p {
        margin: 0;
        color: var(--muted);
        font-size: 0.78rem;
        font-weight: 760;
        line-height: 1.38;
      }

      .quality-signal-list {
        display: grid;
        gap: 0.42rem;
      }

      .quality-signal-list article {
        display: grid;
        gap: 0.16rem;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface);
        padding: 0.52rem 0.6rem;
      }

      .quality-signal-list article[data-tone='good'],
      .save-feedback-panel[data-tone='good'] {
        border-color: color-mix(in srgb, var(--green) 34%, var(--line));
      }

      .quality-signal-list article[data-tone='attention'],
      .save-feedback-panel[data-tone='attention'] {
        border-color: color-mix(in srgb, var(--accent) 34%, var(--line));
        background: color-mix(in srgb, var(--accent) 4%, var(--surface));
      }

      .quality-signal-list article[data-tone='upcoming'],
      .save-feedback-panel[data-tone='upcoming'] {
        border-color: color-mix(in srgb, var(--primary) 32%, var(--line));
      }

      .quality-signal-list span {
        color: var(--text);
        font-size: 0.78rem;
        font-weight: 900;
      }

      .quality-signal-list p {
        margin: 0;
        color: var(--muted);
        font-size: 0.76rem;
        font-weight: 760;
        line-height: 1.35;
      }

      .save-feedback-panel {
        grid-template-columns: minmax(0, 1fr) minmax(180px, 0.78fr);
        align-items: start;
      }

      .save-feedback-readiness {
        display: grid;
        gap: 0.18rem;
        border-left: 1px solid color-mix(in srgb, var(--primary) 22%, var(--line));
        padding-left: 0.65rem;
      }

      .save-success {
        margin: 0;
        border: 1px solid color-mix(in srgb, var(--green) 34%, var(--line));
        border-radius: 8px;
        background: color-mix(in srgb, var(--green) 8%, var(--surface));
        color: var(--green);
        padding: 0.52rem 0.65rem;
        font-size: 0.82rem;
        font-weight: 900;
      }

      .template-suggestion-list {
        display: grid;
        gap: 0.38rem;
        padding: 0.42rem;
      }

      .template-suggestion-option {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(130px, auto);
        gap: 0.55rem;
        width: 100%;
        padding: 0.56rem 0.62rem;
        text-align: left;
        cursor: pointer;
        transition:
          border-color 140ms ease,
          background 140ms ease;
      }

      .template-suggestion-option.active,
      .template-suggestion-option:hover {
        border-color: color-mix(in srgb, var(--primary) 38%, var(--line));
        background: color-mix(in srgb, var(--primary) 7%, var(--surface));
      }

      .template-suggestion-main {
        display: grid;
        gap: 0.16rem;
        min-width: 0;
      }

      .template-suggestion-main strong,
      .template-suggestion-main small {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .template-suggestion-main small {
        color: var(--muted);
        font-size: 0.76rem;
        font-weight: 760;
      }

      .template-suggestion-meta {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 0.28rem;
      }

      .template-suggestion-meta i {
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--surface-2);
        color: var(--muted);
        padding: 0.18rem 0.42rem;
        font-size: 0.66rem;
        font-style: normal;
        font-weight: 880;
      }

      .template-suggestion-option mark {
        border-radius: 4px;
        background: color-mix(in srgb, var(--gold) 28%, transparent);
        color: inherit;
        padding: 0 2px;
      }

      .template-suggestion-empty {
        display: grid;
        gap: 0.24rem;
        padding: 0.68rem;
      }

      .template-suggestion-empty strong,
      .template-suggestion-empty p {
        margin: 0;
      }

      .template-suggestion-empty p {
        color: var(--muted);
        font-size: 0.78rem;
        font-weight: 760;
        line-height: 1.4;
      }

      .outcome-workflow,
      .outcome-panel,
      .mapping-suggestion-panel {
        display: grid;
        gap: 0.75rem;
        border: 1px solid var(--line);
        border-radius: 12px;
        background: color-mix(in srgb, var(--surface-2) 72%, white);
        padding: 0.85rem;
      }

      .mapping-suggestion-panel {
        background: color-mix(in srgb, var(--primary) 7%, var(--surface));
      }

      .outcome-workflow-header,
      .linked-outcome-actions,
      .claim-actions {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 0.7rem;
        flex-wrap: wrap;
      }

      .linked-outcome-actions {
        justify-content: flex-start;
        gap: 0.45rem;
      }

      .linked-outcome-actions .secondary-action {
        min-height: 30px;
        padding: 0.35rem 0.55rem;
        font-size: 0.72rem;
      }

      .outcome-workflow p {
        margin: 0.15rem 0 0;
        color: var(--muted);
        font-size: 0.82rem;
      }

      .mapping-suggestion-panel p {
        margin: 0.15rem 0 0;
        color: var(--muted);
        font-size: 0.82rem;
        font-weight: 760;
      }

      .mapping-applied-note {
        color: var(--green) !important;
        font-weight: 900 !important;
      }

      .mapping-skipped-note {
        color: var(--muted) !important;
        font-weight: 850 !important;
      }

      .mapping-recommendation-card,
      .mapping-empty-state {
        display: grid;
        gap: 0.65rem;
        border: 1px solid color-mix(in srgb, var(--primary) 20%, var(--line));
        border-radius: 12px;
        background: var(--surface);
        padding: 0.75rem;
      }

      .mapping-recommendation-card.low-confidence {
        border-color: color-mix(in srgb, var(--accent) 28%, var(--line));
        background: color-mix(in srgb, var(--accent) 5%, var(--surface));
      }

      .review-recommended {
        width: max-content;
        border-radius: 999px;
        background: color-mix(in srgb, var(--accent) 10%, var(--surface));
        color: var(--accent);
        padding: 0.24rem 0.5rem;
        font-size: 0.68rem;
        font-weight: 900;
        text-transform: uppercase;
      }

      .confidence-tag.low {
        border-color: color-mix(in srgb, var(--accent) 24%, var(--line));
        color: var(--accent);
      }

      .mapping-story-copy {
        display: grid;
        gap: 0.25rem;
      }

      .mapping-story-copy span {
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 900;
        text-transform: uppercase;
      }

      .mapping-story-copy p,
      .mapping-empty-state p {
        margin: 0;
      }

      .mapping-edit-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.65rem;
      }

      .mapping-wide-field {
        grid-column: 1 / -1;
      }

      .mapping-preview-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 0.55rem;
      }

      .mapping-preview-grid > div {
        display: grid;
        gap: 0.45rem;
        border: 1px solid var(--line);
        border-radius: 10px;
        background: var(--surface);
        padding: 0.65rem;
      }

      .mapping-preview-grid > div > span {
        color: var(--muted);
        font-size: 0.68rem;
        font-weight: 900;
        text-transform: uppercase;
      }

      .mapping-preview-grid strong {
        font-size: 0.82rem;
        line-height: 1.25;
      }

      @media (max-width: 760px) {
        .value-drawer {
          width: 100vw;
        }

        .drawer-header {
          padding: 0.9rem;
        }

        .drawer-form {
          padding: 0.75rem;
        }

        .capture-context-card,
        .context-summary-grid,
        .capture-context-items,
        .metric-score-grid,
        .mapping-preview-grid,
        .mapping-edit-grid,
        .save-feedback-panel,
        .metadata-grid {
          grid-template-columns: 1fr;
        }

        .compact-score-field input {
          max-width: none;
        }

        .template-suggestion-option {
          grid-template-columns: 1fr;
        }

        .template-suggestion-meta {
          justify-content: flex-start;
        }

        .evidence-hint-card {
          align-items: flex-start;
          flex-direction: column;
        }

        .save-feedback-readiness {
          border-left: 0;
          border-top: 1px solid color-mix(in srgb, var(--primary) 22%, var(--line));
          padding-top: 0.55rem;
          padding-left: 0;
        }
      }

      .workflow-step {
        display: grid;
        gap: 0.45rem;
      }

      .workflow-step > span {
        color: var(--muted);
        font-size: 0.72rem;
        font-weight: 900;
        text-transform: uppercase;
      }

      .recommendation-note {
        margin: 0;
        color: var(--muted);
        font-size: 0.78rem;
        font-weight: 760;
      }

      .indicator-picker,
      .contribution-chip-list,
      .evidence-ledger-list {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
      }

      .indicator-picker label {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        width: auto;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--surface);
        padding: 0.42rem 0.62rem;
      }

      .indicator-picker small,
      .evidence-ledger-list small {
        color: var(--muted);
        font-weight: 800;
      }

      .metadata-chip.review {
        border-color: color-mix(in srgb, var(--accent) 32%, var(--line));
        color: var(--accent);
      }

      .evidence-capture {
        display: grid;
        gap: 0.6rem;
        border-top: 1px solid var(--line);
        padding-top: 0.75rem;
      }

      .evidence-ledger-list span {
        border: 1px solid var(--line);
        border-radius: 10px;
        background: var(--surface);
        padding: 0.48rem 0.62rem;
        font-weight: 850;
      }

      .evidence-timeline {
        display: grid;
        gap: 0.6rem;
      }

      .evidence-timeline-claim {
        display: grid;
        gap: 0.45rem;
        border: 1px solid color-mix(in srgb, var(--primary) 18%, var(--line));
        border-radius: 10px;
        background: var(--surface);
        padding: 0.65rem;
      }

      .evidence-timeline-claim strong,
      .evidence-timeline-claim small {
        margin: 0;
      }

      .evidence-timeline-claim small {
        color: var(--muted);
        font-size: 0.76rem;
        font-weight: 760;
      }

      .evidence-timeline-claim span {
        display: grid;
        gap: 0.15rem;
        border-left: 2px solid var(--primary);
        padding-left: 0.55rem;
        font-size: 0.82rem;
        font-weight: 820;
      }

      .evidence-timeline-claim b {
        color: var(--muted);
        font-size: 0.68rem;
        text-transform: uppercase;
      }
    `,
  ],
})
export class ValueEntryDrawerComponent implements OnDestroy {
  private readonly api = inject(ValueTrakApi);

  private programOptions: Program[] = [];
  private initiativeOptions: Initiative[] = [];
  private categoryOptions: ValueCategory[] = [];
  private subTypeOptions: ValueSubType[] = [];
  private templateOptions: ValueTemplate[] = [];
  private kpiOptions: Kpi[] = [];
  private readonly programOptionsSignal = signal<Program[]>([]);
  private readonly initiativeOptionsSignal = signal<Initiative[]>([]);
  private readonly categoryOptionsSignal = signal<ValueCategory[]>([]);
  private readonly subTypeOptionsSignal = signal<ValueSubType[]>([]);
  private readonly templateOptionsSignal = signal<ValueTemplate[]>([]);
  private readonly kpiOptionsSignal = signal<Kpi[]>([]);
  private readonly selectedValueItemSignal = signal<IncrementalValueItem | null>(null);
  private readonly selectedInitiativeIdSignal = signal<string | null>(null);
  private readonly selectedDateSignal = signal<string | null>(null);
  private readonly sourceTemplateIdSignal = signal('');
  private readonly manualProgramIdSignal = signal('');
  protected readonly requireExplicitInitiativeSelectionSignal = signal(false);
  private readonly contextLabelSignal = signal('');
  private readonly contextHelperTextSignal = signal('');
  private lastAppliedSourceTemplateId = '';
  private templateSearchTimer: ReturnType<typeof setTimeout> | null = null;
  private saveSuccessTimer: ReturnType<typeof setTimeout> | null = null;
  private saveCloseTimer: ReturnType<typeof setTimeout> | null = null;

  @Input() set programs(value: Program[]) {
    this.programOptions = value ?? [];
    this.programOptionsSignal.set(this.programOptions);
  }
  get programs() {
    return this.programOptions;
  }

  @Input({ required: true }) set initiatives(value: Initiative[]) {
    this.initiativeOptions = value ?? [];
    this.initiativeOptionsSignal.set(this.initiativeOptions);
    if (
      !this.requireExplicitInitiativeSelectionSignal() &&
      !this.model.initiativeId &&
      this.initiativeOptions[0]
    ) {
      this.model.initiativeId = this.initiativeOptions[0].id;
    }
  }
  get initiatives() {
    return this.initiativeOptions;
  }

  @Input({ required: true }) set categories(value: ValueCategory[]) {
    this.categoryOptions = value ?? [];
    this.categoryOptionsSignal.set(this.categoryOptions);
    if (!this.model.valueCategoryId && this.categoryOptions[0]) {
      this.model.valueCategoryId = this.categoryOptions[0].id;
    }
  }
  get categories() {
    return this.categoryOptions;
  }
  @Input({ required: true }) set subTypes(value: ValueSubType[]) {
    this.subTypeOptions = value ?? [];
    this.subTypeOptionsSignal.set(this.subTypeOptions);
  }
  get subTypes() {
    return this.subTypeOptions;
  }
  @Input({ required: true }) set templates(value: ValueTemplate[]) {
    this.templateOptions = value ?? [];
    this.templateOptionsSignal.set(this.templateOptions);
    this.clampActiveTemplateIndex();
    this.applySourceTemplatePrefill();
  }
  get templates() {
    return this.templateOptions;
  }
  @Input({ required: true }) set kpis(value: Kpi[]) {
    this.kpiOptions = value ?? [];
    this.kpiOptionsSignal.set(this.kpiOptions);
    this.applySourceTemplatePrefill();
  }
  get kpis() {
    return this.kpiOptions;
  }
  @Input() set contextLabel(value: string) {
    this.contextLabelSignal.set(value ?? '');
  }
  get contextLabel() {
    return this.contextLabelSignal();
  }
  @Input() set contextHelperText(value: string | null | undefined) {
    this.contextHelperTextSignal.set(value ?? '');
  }
  get contextHelperText() {
    return this.contextHelperTextSignal();
  }
  @Input() outcomeContext: Partial<OutcomeContributionSuggestionInput> = {};
  @Input() set sourceTemplateId(value: string | null | undefined) {
    this.sourceTemplateIdSignal.set(value ?? '');
    this.applySourceTemplatePrefill();
  }
  @Input() set requireExplicitInitiativeSelection(value: boolean | string | null | undefined) {
    const required = value === '' || value === true || value === 'true';
    this.requireExplicitInitiativeSelectionSignal.set(required);
    if (required && !this.selectedInitiativeIdSignal() && !this.selectedValueItemSignal()?.id) {
      this.model.initiativeId = '';
    }
  }
  @Input() set valueItem(value: IncrementalValueItem | null | undefined) {
    this.selectedValueItemSignal.set(value ?? null);
    if (!value) {
      return;
    }
    this.loadValueItem(value);
  }
  @Input() set selectedInitiativeId(value: string | null) {
    this.selectedInitiativeIdSignal.set(value);
    if (value && !this.selectedValueItemSignal()?.id) {
      this.model.initiativeId = value;
      this.manualProgramIdSignal.set(
        this.valueEntryLookups().initiativeById.get(value)?.programId ?? '',
      );
    }
  }
  @Input() set selectedDate(value: string | null) {
    this.selectedDateSignal.set(value);
    if (value && !this.selectedValueItemSignal()?.id) {
      this.model.startDate = value;
    }
  }

  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<ValueEntrySaveFeedback>();
  @Output() savedAndContinue = new EventEmitter<ValueEntrySaveFeedback>();

  ngOnDestroy() {
    if (this.templateSearchTimer) {
      clearTimeout(this.templateSearchTimer);
    }
    if (this.saveSuccessTimer) {
      clearTimeout(this.saveSuccessTimer);
    }
    if (this.saveCloseTimer) {
      clearTimeout(this.saveCloseTimer);
    }
  }

  protected readonly suggesting = signal(false);
  protected readonly saving = signal(false);
  protected readonly suggestions = signal<ValueSuggestion[]>([]);
  protected readonly suggestionNotice = signal('');
  protected readonly linkOutcomeOpen = signal(false);
  protected readonly mappingApplied = signal(false);
  protected readonly mappingPanelMode = signal<'suggested' | 'accepted' | 'editing' | 'skipped'>(
    'suggested',
  );
  protected readonly saveError = signal('');
  protected readonly saveSuccess = signal('');
  protected readonly saveFeedback = signal<ValueEntrySaveFeedback | null>(null);
  protected readonly saveMode = signal<'close' | 'continue' | null>(null);
  protected readonly saveClosePending = signal(false);
  protected readonly errors = signal<{
    initiativeId?: string;
    startDate?: string;
    endDate?: string;
    title?: string;
    outcomeStatement?: string;
    valueCategoryId?: string;
    impactScore?: string;
  }>({});

  protected captureContextHeadline() {
    const source = this.contextLabel.trim();
    if (source) {
      return `Opened from ${source}`;
    }
    if (this.isEditing()) {
      return 'Editing an existing Value Item';
    }
    return 'Program and Initiative are carried forward when available.';
  }

  protected captureContextDetail() {
    if (this.contextLabel.trim()) {
      return 'Save keeps this Program > Initiative > Value Item path intact; add the source-owned KPI / Metric now or resolve it in Briefing Readiness.';
    }
    if (this.isEditing()) {
      return 'Save keeps the same proof-point placement unless you change it.';
    }
    return 'Confirm the placement once, then focus on the business value statement.';
  }

  protected captureContextSourceHint() {
    if (this.evidenceDraft.sourceSystem) {
      const sourceSystem = this.evidenceDraft
        .sourceSystem as NonNullable<EvidenceSignal['sourceSystem']>;
      return {
        sourceSystem,
        sourceLabel: this.evidenceDraft.sourceLabel || this.defaultEvidenceSourceLabel(sourceSystem),
        evidenceType: this.evidenceDraft.evidenceType,
        reason: this.defaultEvidenceSourceReason(sourceSystem),
      };
    }

    const hasSourceContext = Boolean(
      this.model.sourceTemplateId ||
        this.model.title.trim() ||
        this.model.outcomeStatement.trim() ||
        this.model.technicalInputSummary.trim() ||
        this.model.evidenceSummary.trim(),
    );
    if (!hasSourceContext) {
      return null;
    }

    const selectedTemplate = this.selectedTemplate();
    return (
      this.evidenceSourceHint() ??
      (selectedTemplate ? this.templateSourceHint(selectedTemplate) : null)
    );
  }

  protected readonly valueEntryLookups = computed(() =>
    buildValueEntryDrawerLookups({
      programs: this.programOptionsSignal(),
      initiatives: this.initiativeOptionsSignal(),
      categories: this.categoryOptionsSignal(),
      subTypes: this.subTypeOptionsSignal(),
      templates: this.templateOptionsSignal(),
      kpis: this.kpiOptionsSignal(),
    }),
  );
  protected readonly drawerMode = computed(() =>
    resolveValueEntryDrawerMode({
      valueItem: this.selectedValueItemSignal(),
      selectedInitiativeId: this.selectedInitiativeIdSignal(),
      selectedDate: this.selectedDateSignal(),
      contextLabel: this.contextLabelSignal(),
    }),
  );
  protected selectedKpi = '';
  protected readonly templateSearchQuery = signal('');
  protected readonly templateResultsOpen = signal(false);
  protected readonly activeTemplateIndex = signal(0);
  protected readonly prefillNotice = signal('');
  protected templateSearchInput = '';
  protected readonly contributionTypeOptions: ContributionType[] = [
    'direct',
    'contributing',
    'enabling',
    'risk_reduction',
    'cost_avoidance',
    'cycle_time_reduction',
    'throughput_improvement',
    'quality_improvement',
    'visibility_improvement',
    'control_improvement',
    'working_capital_release',
    'adoption_enablement',
  ];
  protected readonly attributionStrengthOptions: AttributionStrength[] = [
    'direct',
    'contributing',
    'enabling',
    'risk_reduction',
    'correlated_signal',
    'unknown',
  ];
  protected readonly realizationStatusOptions: BenefitRealizationStatus[] = [
    'hypothesized',
    'planned',
    'forecasted',
    'in_progress',
    'partially_realized',
    'realized',
    'validated',
    'revised',
    'not_realized',
    'at_risk',
  ];
  protected readonly evidenceTypeOptions: EvidenceType[] = [
    'measured',
    'estimated',
    'qualitative_proof',
    'directional_signal',
    'observed_outcome_signal',
    'adoption_signal',
    'control_signal',
    'risk_signal',
    'realization_review',
  ];
  protected readonly reviewCadenceOptions: ReviewCadence[] = [
    'weekly',
    'monthly',
    'quarterly',
    'program_gate',
    'ad_hoc',
  ];
  protected readonly quantificationTypeOptions: QuantificationType[] = [
    'qualitative',
    'directional',
    'estimated_numeric',
    'measured_numeric',
  ];
  protected readonly confidenceOptions: ConfidenceLevel[] = ['low', 'medium', 'high'];
  protected readonly beneficiaryOptions: BeneficiaryType[] = [
    'internal_operations',
    'manufacturing',
    'supply_chain',
    'field_service',
    'customer_support',
    'customer_operator',
    'enterprise_leadership',
  ];
  protected readonly unitOptions: UnitOfMeasure[] = [
    'percent',
    'count',
    'count_per_week',
    'days',
    'hours',
    'median_hours',
    'cycle_time_days',
    'dollars_released',
    'dollars_avoided',
    'downtime_minutes',
    'aging_days',
    'mrb_value',
    'bfe_value',
    'oee_percent',
    'qualitative_proof',
  ];
  protected claimDraft = this.defaultClaimDraft();
  protected evidenceDraft = this.defaultEvidenceDraft();
  protected filteredSubTypes() {
    return this.subTypes.filter(
      (subType) => subType.valueCategoryId === this.model.valueCategoryId,
    );
  }
  protected filteredTemplates() {
    const query = this.templateSearchQuery().trim();
    const scoped = this.templates.filter(
      (template) =>
        !this.model.valueCategoryId || template.valueCategoryId === this.model.valueCategoryId,
    );

    if (!query) {
      return scoped.slice(0, 80);
    }

    return rankSearchDocuments(query, scoped, (template) => this.templateSearchDocument(template))
      .map((result) => result.item)
      .slice(0, 80);
  }

  protected visibleTemplateResults() {
    return this.filteredTemplates().slice(0, 7);
  }

  protected selectedTemplate() {
    return this.captureViewModel().selectedTemplate;
  }

  protected drawerReadinessExplanation() {
    const hasEvidence =
      Boolean(this.model.evidenceSummary?.trim()) ||
      Boolean(this.evidenceDraft.signalSummary?.trim()) ||
      Boolean(this.evidenceDraft.displayValue?.trim()) ||
      Boolean(this.evidenceDraft.sourceLabel?.trim()) ||
      Boolean(this.evidenceDraft.sourceSystem?.trim());
    const isForecast = ['hypothesized', 'planned', 'forecasted', 'in_progress'].includes(
      this.claimDraft.realizationStatus,
    );
    const isAtRisk = this.claimDraft.realizationStatus === 'at_risk';
    const hasWeakEvidence =
      this.evidenceDraft.evidenceStrength === 'weak' || this.evidenceDraft.confidence === 'low';
    const state = isAtRisk
      ? 'at_risk'
      : !hasEvidence
        ? 'needs_evidence'
        : hasWeakEvidence
          ? 'needs_validation'
          : isForecast
            ? 'forecast'
            : ['realized', 'validated', 'partially_realized'].includes(
                  this.claimDraft.realizationStatus,
                )
              ? 'ready'
              : 'needs_validation';
    return explainReadiness({
      state,
      hasEvidence,
      hasWeakEvidence,
      isForecast,
      isAtRisk,
      nextAction: isAtRisk
        ? 'Resolve blocker'
        : !hasEvidence
          ? 'Attach evidence'
          : isForecast
            ? 'Review forecast'
            : 'Confirm readiness',
    });
  }

  protected templateTitle(template: ValueTemplate) {
    return (
      template.displayTitle || template.shortTitle || template.defaultTitle || template.templateName
    );
  }

  protected categoryName(categoryId: string | undefined) {
    return (
      this.valueEntryLookups().categoryById.get(categoryId ?? '')?.categoryName ?? 'Value category'
    );
  }

  protected subtypeName(subTypeId: string | undefined) {
    return (
      this.valueEntryLookups().subTypeById.get(subTypeId ?? '')?.subtypeName ?? 'Value subtype'
    );
  }

  protected templateKpiChips(template: ValueTemplate) {
    return [
      ...(template.kpiTags ?? []),
      ...(template.suggestedKpis ?? []).map((kpi) => kpi.label),
      ...(template.suggestedKpiKeywords ?? []),
    ].slice(0, 2);
  }

  protected templatePrimaryKpiCue(template: ValueTemplate) {
    const mappedKpiId = this.kpiIdsForTemplate(template)[0];
    const mappedKpiName = mappedKpiId
      ? this.valueEntryLookups().kpiById.get(mappedKpiId)?.kpiName
      : '';
    return (
      mappedKpiName ||
      template.suggestedKpis?.map((kpi) => kpi.label).find(Boolean) ||
      template.kpiTags?.find(Boolean) ||
      template.suggestedKpiKeywords?.find(Boolean) ||
      ''
    );
  }

  protected templateSourceHint(template: ValueTemplate) {
    const mapping = this.templateContributionSuggestion(template);
    return this.sourceHintForContext(
      this.templateSourceContext(template),
      mapping.suggestedSourceSystems,
      mapping.suggestedEvidenceTypes,
    );
  }

  protected templateEvidencePosture(template: ValueTemplate) {
    const mapping = this.templateContributionSuggestion(template);
    const suggested = mapping.suggestedEvidenceTypes[0];
    return template.evidenceType ?? (suggested ? evidenceTypeLabel(suggested) : 'Evidence cue');
  }

  protected templateMappingCue(template: ValueTemplate) {
    const confidence = this.templateContributionSuggestion(template).suggestedConfidence;
    if (confidence === 'High') {
      return 'Strong value-link fit';
    }
    if (confidence === 'Low') {
      return 'Review value link';
    }
    return 'Suggested value link';
  }

  protected evidenceSourceHint() {
    const suggestion = this.contributionSuggestion();
    const viewModel = this.captureViewModel();
    return this.sourceHintForContext(
      [
        this.model.title,
        this.model.outcomeStatement,
        this.model.technicalInputSummary,
        viewModel.category?.categoryName,
        viewModel.subType?.subtypeName,
        viewModel.selectedTemplate?.templateName,
        viewModel.selectedTemplate?.defaultOutcomeStatement,
        ...viewModel.kpiValueTags.map((kpi) => kpi.kpiName),
      ],
      suggestion.suggestedSourceSystems,
      suggestion.suggestedEvidenceTypes,
    );
  }

  protected applyEvidenceHint(hint: EvidenceSourceSystemHint) {
    this.evidenceDraft.sourceSystem = hint.sourceSystem;
    this.evidenceDraft.sourceLabel = hint.sourceLabel;
    this.evidenceDraft.evidenceType = hint.evidenceType ?? this.evidenceDraft.evidenceType;
  }

  protected highlightTemplateText(value: string): HighlightSegment[] {
    return highlightSearchSegments(value, this.templateSearchQuery());
  }

  protected activeTemplateDescendantId() {
    return this.templateResultsOpen() && this.visibleTemplateResults()[this.activeTemplateIndex()]
      ? this.templateResultId(this.activeTemplateIndex())
      : null;
  }

  protected templateResultId(index: number) {
    return `template-search-result-${index}`;
  }

  protected setTemplateSearch(value: string) {
    this.templateSearchInput = value;
    this.templateResultsOpen.set(true);
    this.activeTemplateIndex.set(0);
    if (this.templateSearchTimer) {
      clearTimeout(this.templateSearchTimer);
    }
    this.templateSearchTimer = setTimeout(() => {
      this.templateSearchQuery.set(value);
      this.clampActiveTemplateIndex();
    }, LOCAL_SEARCH_DEBOUNCE_MS);
  }

  protected openTemplateResults() {
    this.templateResultsOpen.set(true);
    this.clampActiveTemplateIndex();
  }

  protected onTemplateSearchKeydown(event: KeyboardEvent) {
    const inputValue = event.target instanceof HTMLInputElement ? event.target.value : null;
    if (inputValue !== null) {
      this.templateSearchInput = inputValue;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.flushTemplateSearch();
      this.templateResultsOpen.set(true);
      const count = this.visibleTemplateResults().length;
      this.activeTemplateIndex.set(count ? Math.min(count - 1, this.activeTemplateIndex() + 1) : 0);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.flushTemplateSearch();
      this.templateResultsOpen.set(true);
      this.activeTemplateIndex.set(Math.max(0, this.activeTemplateIndex() - 1));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      this.flushTemplateSearch();
      const template = this.visibleTemplateResults()[this.activeTemplateIndex()];
      if (template) {
        this.selectTemplate(template);
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (this.templateResultsOpen()) {
        this.templateResultsOpen.set(false);
      } else {
        this.templateSearchInput = '';
        this.templateSearchQuery.set('');
      }
    }
  }

  protected selectTemplate(template: ValueTemplate) {
    this.model.sourceTemplateId = template.id;
    this.templateSearchInput = this.templateTitle(template);
    this.templateSearchQuery.set(this.templateSearchInput);
    this.templateResultsOpen.set(false);
    this.activeTemplateIndex.set(0);
    this.applyTemplateFrom(template);
  }

  private flushTemplateSearch() {
    if (this.templateSearchTimer) {
      clearTimeout(this.templateSearchTimer);
      this.templateSearchTimer = null;
    }
    this.templateSearchQuery.set(this.templateSearchInput);
    this.clampActiveTemplateIndex();
  }

  private clampActiveTemplateIndex() {
    const max = Math.max(0, this.visibleTemplateResults().length - 1);
    this.activeTemplateIndex.set(Math.min(this.activeTemplateIndex(), max));
  }

  private templateSearchDocument(template: ValueTemplate): LocalSearchDocument {
    const mapping = this.templateContributionSuggestion(template);
    return {
      title: this.templateTitle(template),
      fields: [
        { role: 'metadata', value: template.templateName },
        { role: 'metadata', value: template.shortLabel },
        { role: 'metadata', value: template.shortTitle },
        { role: 'metadata', value: template.displayTitle },
        { role: 'metadata', value: this.categoryName(template.valueCategoryId) },
        { role: 'metadata', value: this.subtypeName(template.valueSubTypeId) },
        { role: 'metadata', value: template.functionalScope },
        { role: 'metadata', value: template.industryScope },
        { role: 'metadata', value: template.kpiTags?.join(' ') },
        { role: 'metadata', value: template.suggestedKpiKeywords?.join(' ') },
        {
          role: 'metadata',
          value: template.suggestedKpis
            ?.map((kpi) => `${kpi.label} ${kpi.description ?? ''}`)
            .join(' '),
        },
        {
          role: 'metadata',
          value: mapping.likelyBusinessOutcomeMetrics.map((outcome) => outcome.name).join(' '),
        },
        {
          role: 'metadata',
          value: mapping.likelyLeadingIndicators.map((indicator) => indicator.name).join(' '),
        },
        { role: 'metadata', value: mapping.suggestedEvidenceTypes.join(' ') },
        { role: 'metadata', value: mapping.suggestedSourceSystems.join(' ') },
        { role: 'metadata', value: this.templateSourceSystemSearchText(template) },
        { role: 'metadata', value: this.templateManufacturingDomainText(template) },
        { role: 'body', value: template.defaultOutcomeStatement },
        { role: 'body', value: template.defaultDescription },
        { role: 'body', value: mapping.suggestedLeadershipInterpretation },
        { role: 'body', value: mapping.suggestedClaimSummary },
      ],
    };
  }

  private templateContributionSuggestion(template: ValueTemplate) {
    return suggestOutcomeContributionFromValueItem({
      title: this.templateTitle(template),
      outcomeStatement: template.defaultOutcomeStatement,
      technicalInputSummary: template.defaultDescription,
      valueCategoryName: this.categoryName(template.valueCategoryId),
      valueSubTypeName: this.subtypeName(template.valueSubTypeId),
      templateName: template.templateName,
      kpiNames: [
        ...(template.suggestedKpis ?? []).map((kpi) => kpi.label),
        ...(template.suggestedKpiKeywords ?? []),
      ],
    });
  }

  private templateSourceContext(template: ValueTemplate) {
    return [
      template.templateName,
      template.shortLabel,
      template.defaultTitle,
      template.shortTitle,
      template.displayTitle,
      template.defaultOutcomeStatement,
      template.defaultDescription,
      template.functionalScope,
      template.industryScope,
      this.categoryName(template.valueCategoryId),
      this.subtypeName(template.valueSubTypeId),
      ...(template.kpiTags ?? []),
      ...(template.suggestedKpiKeywords ?? []),
      ...(template.suggestedKpis ?? []).flatMap((kpi) => [kpi.label, kpi.description]),
    ];
  }

  private sourceHintForContext(
    context: Array<string | undefined>,
    suggestedSourceSystems: readonly string[] = [],
    suggestedEvidenceTypes: readonly EvidenceType[] = [],
  ): EvidenceSourceSystemHint | null {
    const contextText = normalizeSearchText(context);
    const suggestedSource = suggestedSourceSystems
      .map((source) => this.toPreferredEvidenceSourceSystem(source, contextText))
      .find((source): source is NonNullable<EvidenceSignal['sourceSystem']> => Boolean(source));
    const rule = EVIDENCE_SOURCE_HINT_RULES.find((candidate) =>
      candidate.pattern.test(contextText),
    );
    const sourceSystem = rule?.sourceSystem ?? suggestedSource;

    if (!sourceSystem) {
      return null;
    }

    return {
      sourceSystem,
      sourceLabel:
        rule && rule.sourceSystem === sourceSystem
          ? rule.sourceLabel
          : this.defaultEvidenceSourceLabel(sourceSystem),
      evidenceType:
        rule && rule.sourceSystem === sourceSystem
          ? rule.evidenceType
          : (suggestedEvidenceTypes[0] ?? rule?.evidenceType),
      reason:
        rule && rule.sourceSystem === sourceSystem
          ? rule.reason
          : this.defaultEvidenceSourceReason(sourceSystem),
    };
  }

  protected sourceHintDisplayLabel(hint: EvidenceSourceSystemHint) {
    if (
      hint.sourceSystem === 'Machine Telemetry' ||
      hint.sourceSystem === 'CMMS' ||
      hint.sourceSystem === 'Maintenance Work Order System'
    ) {
      return 'Machine Telemetry / CMMS / Maintenance Work Order';
    }
    return hint.sourceSystem;
  }

  private toPreferredEvidenceSourceSystem(source?: string, contextText = '') {
    if (!source) {
      return '';
    }
    const normalized = normalizeSearchText(source);
    if (normalized === 'iot platform') {
      return 'Machine Telemetry' as NonNullable<EvidenceSignal['sourceSystem']>;
    }
    if (normalized === 'mro' || normalized === 'crm') {
      return 'AOG Support Desk' as NonNullable<EvidenceSignal['sourceSystem']>;
    }
    if (normalized === 'finance') {
      return 'Finance Validation' as NonNullable<EvidenceSignal['sourceSystem']>;
    }
    if (normalized === 'mrb') {
      return 'MRB System' as NonNullable<EvidenceSignal['sourceSystem']>;
    }
    if (normalized === 'bi dashboard') {
      return (
        EVIDENCE_SOURCE_HINT_RULES.find((candidate) => candidate.pattern.test(contextText))
          ?.sourceSystem ?? 'Manual Review'
      );
    }
    const exact = this.toEvidenceSourceSystem(source);
    if (exact) {
      return exact;
    }
    const known = EVIDENCE_SOURCE_SYSTEMS.find(
      (candidate) => normalizeSearchText(candidate) === normalized,
    );
    return known ? (known as NonNullable<EvidenceSignal['sourceSystem']>) : '';
  }

  private defaultEvidenceSourceLabel(sourceSystem: NonNullable<EvidenceSignal['sourceSystem']>) {
    return `${sourceSystem} review`;
  }

  private defaultEvidenceSourceReason(sourceSystem: NonNullable<EvidenceSignal['sourceSystem']>) {
    if (sourceSystem === 'Manual Review') {
      return 'Use when the proof is a review note, qualitative observation, or leadership-ready caveat.';
    }
    return `Optional source cue for ${sourceSystem} evidence; adjust it if another system is the better proof source.`;
  }

  private templateSourceSystemSearchText(template: ValueTemplate) {
    const text = normalizeSearchText([
      template.templateName,
      template.shortLabel,
      template.defaultTitle,
      template.defaultOutcomeStatement,
      template.defaultDescription,
      template.functionalScope,
      template.industryScope,
      ...(template.kpiTags ?? []),
      ...(template.suggestedKpiKeywords ?? []),
      ...(template.suggestedKpis ?? []).flatMap((kpi) => [kpi.label, kpi.description]),
    ]);
    const sources: string[] = [];
    if (/material|supplier|shortage|inventory|po|asn/.test(text)) {
      sources.push(
        'ERP MRP procurement Supplier Portal supplier commitment supplier commitments purchase order PO confirmation Past-Due PO Lines ASN Accuracy supplier slip shortage review inventory Inventory/Spares System',
      );
    }
    if (/mrb|bfe/.test(text)) {
      sources.push(
        'MRB System BFE material review board buyer furnished equipment quality disposition working capital PLM',
      );
    }
    if (/production|completion|wip|line|schedule|mes|closeout|release/.test(text)) {
      sources.push(
        'MES operations work release production control completion dashboard Quality Inspection',
      );
    }
    if (/quality|inspection|fpy|mrb|nonconformance|rework|scrap/.test(text)) {
      sources.push('QMS MRB System Quality Inspection nonconformance review first pass yield FPY');
    }
    if (/aog|mro|service|field|customer|repair/.test(text)) {
      sources.push('AOG Support Desk MRO field service product support AOG response');
    }
    if (/engineering|plm|routing|work instruction|digital thread|change/.test(text)) {
      sources.push('PLM MES engineering change digital thread routing work instruction');
    }
    if (/machine|asset|tool|oee|downtime|maintenance|iot/.test(text)) {
      sources.push('Machine Telemetry CMMS Maintenance Work Order System OEE downtime');
    }
    return sources.join(' ');
  }

  private templateManufacturingDomainText(template: ValueTemplate) {
    const baseText = [
      template.industryScope,
      template.functionalScope,
      this.categoryName(template.valueCategoryId),
      this.subtypeName(template.valueSubTypeId),
    ].join(' ');
    return [baseText, this.contextualManufacturingSearchText(baseText)].join(' ');
  }

  private contextualManufacturingSearchText(value: string) {
    const text = normalizeSearchText(value);
    const aliases: string[] = [];
    if (/\b(material|supplier|shortage|inventory|procurement|asn)\b/.test(text)) {
      aliases.push(
        'manufacturing material readiness supply chain ERP MRP procurement Supplier Portal supplier commitment purchase order PO confirmation Past-Due PO Lines ASN Accuracy supplier slip shortage review Inventory/Spares System',
      );
    }
    if (/\b(mrb|bfe)\b/.test(text)) {
      aliases.push(
        'MRB System BFE material review board buyer furnished equipment quality disposition working capital PLM',
      );
    }
    if (/\b(final assembly|assembly|aircraft delivery|delivery)\b/.test(text)) {
      aliases.push('manufacturing final assembly line aircraft delivery release readiness');
    }
    if (/\b(production|completion|wip|line|schedule|closeout|release)\b/.test(text)) {
      aliases.push(
        'MES operations work release production control completion dashboard Quality Inspection',
      );
    }
    if (/\b(quality|inspection|fpy|nonconformance|rework|scrap)\b/.test(text)) {
      aliases.push('QMS MRB System Quality Inspection nonconformance first pass yield FPY');
    }
    if (/\b(aog|mro|service|field|customer|repair)\b/.test(text)) {
      aliases.push('AOG Support Desk MRO field service product support AOG response');
    }
    if (/\b(machine|asset|tool|oee|downtime|maintenance|iot)\b/.test(text)) {
      aliases.push('Machine Telemetry CMMS Maintenance Work Order System OEE downtime');
    }
    return aliases.join(' ');
  }
  protected model = createBlankValueEntryDraft();

  private captureViewModel() {
    return buildValueEntryCaptureViewModel(this.model, this.valueEntryLookups(), this.drawerMode());
  }

  protected draftQualitySignals() {
    return buildValueEntryDraftQualitySignals(this.model, this.captureViewModel());
  }

  protected draftQualityHeadline() {
    const signals = this.draftQualitySignals();
    if (signals.every((signal) => signal.tone === 'good')) {
      return 'Strong enough to save';
    }
    if (signals.some((signal) => signal.tone === 'attention')) {
      return 'A few fields will strengthen the story';
    }
    return 'Good draft, add measure context when available';
  }

  protected draftQualityHelper() {
    if (this.draftQualitySignals().some((signal) => signal.tone === 'attention')) {
      return 'These are guidance checks. Save is blocked only by the required fields already marked above.';
    }
    return 'Use these checks to decide whether the proof point is ready for the next business review.';
  }

  protected selectedProgramId() {
    const selectedInitiative = this.valueEntryLookups().initiativeById.get(this.model.initiativeId);
    return selectedInitiative?.programId ?? this.manualProgramIdSignal();
  }

  protected initiativesForSelectedProgram() {
    const programId = this.selectedProgramId();
    return programId
      ? this.initiatives.filter((initiative) => initiative.programId === programId)
      : this.initiatives;
  }

  protected setProgramSelection(programId: string) {
    this.manualProgramIdSignal.set(programId);
    const currentInitiative = this.valueEntryLookups().initiativeById.get(this.model.initiativeId);
    if (!programId) {
      if (!this.requireExplicitInitiativeSelectionSignal() && !this.model.initiativeId) {
        this.model.initiativeId = this.initiatives[0]?.id ?? '';
      }
      return;
    }
    if (currentInitiative?.programId === programId) {
      return;
    }
    const firstInitiative = this.initiatives.find(
      (initiative) => initiative.programId === programId,
    );
    this.model.initiativeId =
      this.requireExplicitInitiativeSelectionSignal() && !this.selectedInitiativeIdSignal()
        ? ''
        : (firstInitiative?.id ?? '');
  }

  protected setInitiativeSelection(initiativeId: string) {
    this.model.initiativeId = initiativeId;
    const initiative = this.valueEntryLookups().initiativeById.get(initiativeId);
    if (initiative) {
      this.manualProgramIdSignal.set(initiative.programId);
    }
  }

  protected captureStatus(): ValueEntryStatus {
    if (this.captureViewModel().forecastActualValidation.hasFinanceValidationEvidence) {
      return 'ready';
    }
    if (
      this.model.quantificationType === 'measured_numeric' &&
      this.model.confidenceLevel === 'high'
    ) {
      return 'ready';
    }
    if (this.model.quantificationType === 'measured_numeric') {
      return 'recent';
    }
    if (this.model.quantificationType === 'estimated_numeric') {
      return 'upcoming';
    }
    if (this.model.quantificationType === 'directional') {
      return 'needs-validation';
    }
    return 'upcoming';
  }

  protected setCaptureStatus(status: ValueEntryStatus | string) {
    if (status === 'ready') {
      this.model.quantificationType = 'measured_numeric';
      this.model.confidenceLevel = 'high';
      return;
    }
    if (status === 'recent') {
      this.model.quantificationType = 'measured_numeric';
      this.model.confidenceLevel = 'medium';
      return;
    }
    if (status === 'needs-validation') {
      this.model.quantificationType = 'directional';
      this.model.confidenceLevel = 'low';
      return;
    }
    this.model.quantificationType = 'estimated_numeric';
    this.model.confidenceLevel = 'medium';
  }

  protected currentProgramName() {
    return (
      this.outcomeContext.programName ??
      this.captureViewModel().selectedProgram?.name ??
      this.valueEntryLookups().programById.get(this.manualProgramIdSignal())?.name ??
      ''
    );
  }

  protected currentProgramObjective() {
    return (
      this.outcomeContext.programObjective ??
      this.captureViewModel().selectedProgram?.objective ??
      this.valueEntryLookups().programById.get(this.manualProgramIdSignal())?.objective ??
      ''
    );
  }

  protected currentInitiativeName() {
    return (
      this.outcomeContext.initiativeTitle ??
      this.captureViewModel().selectedInitiative?.shortTitle ??
      this.captureViewModel().selectedInitiative?.title ??
      ''
    );
  }

  protected realizationPostureLabel() {
    const viewModel = this.captureViewModel();
    if (viewModel.forecastActualValidation.hasFinanceValidationEvidence) {
      return 'Finance validation present';
    }
    if (viewModel.forecastActualValidation.hasActualEvidence) {
      return 'Observed proof emerging';
    }
    if (
      viewModel.evidenceReadiness.evidenceSignalCount > 0 ||
      viewModel.evidenceReadiness.hasEvidenceSummary
    ) {
      return 'Evidence captured';
    }
    if (this.model.quantificationType === 'measured_numeric') {
      return 'Recent / proof needed';
    }
    if (this.model.quantificationType === 'directional') {
      return 'Watch';
    }
    if (viewModel.forecastActualValidation.hasForecastPosture) {
      return 'Upcoming / needs proof';
    }
    return 'Qualitative value story';
  }

  protected realizationPostureHelper() {
    const viewModel = this.captureViewModel();
    if (viewModel.forecastActualValidation.hasFinanceValidationEvidence) {
      return 'Use only when Finance Validation evidence is explicitly attached.';
    }
    if (viewModel.forecastActualValidation.hasActualEvidence) {
      return 'Good candidate for review once source, date, and owner are clear.';
    }
    if (
      viewModel.evidenceReadiness.evidenceSignalCount > 0 ||
      viewModel.evidenceReadiness.hasEvidenceSummary
    ) {
      return 'Evidence exists; confirm strength before briefing as achieved value.';
    }
    if (this.model.quantificationType === 'measured_numeric') {
      return 'Recent value needs a source, review note, or proof record before it is briefed as achieved proof.';
    }
    if (this.model.quantificationType === 'directional') {
      return 'Keep this as needing validation until the operating signal and evidence source are clearer.';
    }
    if (viewModel.forecastActualValidation.hasForecastPosture) {
      return 'Save as expected value until an observed or reviewed proof source exists.';
    }
    return 'Qualitative proof is valid when the source and caveat are clear.';
  }

  private loadValueItem(value: IncrementalValueItem) {
    this.model = valueEntryDraftFromValueItem(value);
    this.manualProgramIdSignal.set(
      this.valueEntryLookups().initiativeById.get(value.initiativeId)?.programId ?? '',
    );
    const template = this.selectedTemplate();
    this.templateSearchInput = template
      ? this.templateTitle(template)
      : (value.sourceTemplateTitle ?? '');
    this.templateSearchQuery.set('');
    this.templateResultsOpen.set(false);
    const firstClaim = this.model.contributionClaims[0];
    this.saveError.set('');
    this.errors.set({});
    if (firstClaim) {
      this.claimDraft = {
        outcomeMetricId: firstClaim.outcomeMetricId,
        leadingIndicatorIds: firstClaim.leadingIndicatorIds ?? [],
        contributionType: firstClaim.contributionType,
        attributionStrength: firstClaim.attributionStrength,
        realizationStatus: firstClaim.realizationStatus,
        confidence: firstClaim.confidence,
        claimSummary: firstClaim.claimSummary,
        valueHypothesis: firstClaim.valueHypothesis,
        leadershipInterpretation: firstClaim.leadershipInterpretation,
        reviewCadence: firstClaim.reviewCadence ?? 'monthly',
        nextReviewDate: firstClaim.nextReviewDate ?? '2026-06-01',
        reviewOwner: firstClaim.reviewOwner ?? '',
        reviewNotes: firstClaim.reviewNotes ?? '',
      };
      this.evidenceSignals.set(firstClaim.evidenceSignals ?? []);
      this.mappingApplied.set(true);
      this.mappingPanelMode.set('accepted');
    } else {
      this.evidenceSignals.set([]);
      this.mappingApplied.set(false);
      this.mappingPanelMode.set('suggested');
    }
  }

  generateSuggestions() {
    if (!this.model.technicalInputSummary.trim()) {
      this.suggestionNotice.set(
        'Add rough contributor text first, then generate optional business-value suggestions.',
      );
      return;
    }
    this.suggestionNotice.set('');
    this.suggesting.set(true);
    this.api
      .suggestions(
        buildValueEntrySuggestionRequest(this.model, this.captureViewModel(), this.outcomeContext),
      )
      .subscribe({
        next: (suggestions) => {
          this.suggestions.set(suggestions);
          this.suggestionNotice.set(
            suggestions.length
              ? 'Review these business-consequence drafts. Nothing is overwritten until you apply a field.'
              : 'No strong suggestion matched this text yet. Try adding the operating area, user group, or evidence source.',
          );
          this.suggesting.set(false);
        },
        error: () => {
          this.suggestionNotice.set(
            'Suggestions are unavailable right now. You can still save the proof point manually.',
          );
          this.suggesting.set(false);
        },
      });
  }

  applySuggestionTitle(suggestion: ValueSuggestion) {
    this.model.title = suggestion.suggestedTitle;
    this.applyContributionSuggestion();
  }

  applySuggestionOutcome(suggestion: ValueSuggestion) {
    this.model.outcomeStatement = suggestion.suggestedOutcomeStatement;
    this.applyContributionSuggestion();
  }

  applySuggestionCategory(suggestion: ValueSuggestion) {
    this.model.valueCategoryId = suggestion.suggestedValueCategory.id;
    this.model.valueSubTypeId = suggestion.suggestedValueSubType?.id ?? '';
    this.syncTemplateAfterCategoryChange();
    this.applyContributionSuggestion();
  }

  applySuggestionKpis(suggestion: ValueSuggestion) {
    const suggestedIds = suggestion.suggestedKPIs.map((kpi) => kpi.id);
    this.model.kpiIds = [...new Set([...this.model.kpiIds, ...suggestedIds])];
    this.applyContributionSuggestion();
  }

  applySuggestion(suggestion: ValueSuggestion) {
    this.applySuggestionTitle(suggestion);
    this.applySuggestionOutcome(suggestion);
    this.applySuggestionCategory(suggestion);
    this.model.impactScore = legacyImpactToNeedleMoverScore(suggestion.suggestedImpactHint);
    this.model.quantificationType = suggestion.suggestedQuantificationType;
    this.applySuggestionKpis(suggestion);
    this.applyContributionSuggestion();
  }

  suggestionCategorySummary(suggestion: ValueSuggestion) {
    const subtype = suggestion.suggestedValueSubType?.subtypeName;
    return subtype
      ? `${suggestion.suggestedValueCategory.categoryName} / ${subtype}`
      : suggestion.suggestedValueCategory.categoryName;
  }

  suggestedKpiNames(suggestion: ValueSuggestion) {
    const names = suggestion.suggestedKPIs.map((kpi) => kpi.kpiName);
    return names.length ? names.join(', ') : 'No measure tags suggested';
  }

  setNeedleMoverScore(value: number | string) {
    const parsed = typeof value === 'number' ? value : Number(value);
    this.model.impactScore = Number.isFinite(parsed) ? roundNeedleMoverScore(parsed) : 5;
  }

  setTimingMode(mode: 'point' | 'span' | string) {
    this.model.isPointInTime = mode !== 'span';
    if (this.model.isPointInTime) {
      this.model.endDate = null;
      return;
    }
    if (!this.model.endDate) {
      this.model.endDate = this.model.startDate;
    }
  }

  applyTemplate() {
    const template = this.valueEntryLookups().templateById.get(this.model.sourceTemplateId);
    if (!template) {
      return;
    }
    this.applyTemplateFrom(template);
  }

  private applyTemplateFrom(template: ValueTemplate) {
    this.model.sourceTemplateId = template.id;
    this.model.title = template.defaultTitle || this.templateTitle(template);
    this.model.outcomeStatement = template.defaultOutcomeStatement;
    this.model.valueCategoryId = template.valueCategoryId;
    this.model.valueSubTypeId = template.valueSubTypeId;
    this.model.quantificationType = template.defaultQuantificationType;
    this.model.beneficiaryType = template.defaultBeneficiaryType;
    this.model.impactScore = template.defaultNeedleMoverScore ?? this.model.impactScore;
    this.model.kpiIds = [...new Set([...this.model.kpiIds, ...this.kpiIdsForTemplate(template)])];
    this.prefillNotice.set(
      'This pattern filled the headline, outcome statement, value type, and measure tags as a starting point. Edit anything before saving.',
    );
    this.applyContributionSuggestion();
    const hint = this.evidenceSourceHint();
    if (hint) {
      this.applyEvidenceHint(hint);
    }
  }

  private applySourceTemplatePrefill() {
    const templateId = this.sourceTemplateIdSignal();
    if (!templateId) {
      this.lastAppliedSourceTemplateId = '';
      this.prefillNotice.set('');
      return;
    }
    if (this.selectedValueItemSignal()?.id || this.lastAppliedSourceTemplateId === templateId) {
      return;
    }
    const template = this.valueEntryLookups().templateById.get(templateId);
    if (!template) {
      return;
    }
    this.templateSearchInput = this.templateTitle(template);
    this.templateSearchQuery.set('');
    this.templateResultsOpen.set(false);
    this.activeTemplateIndex.set(0);
    this.applyTemplateFrom(template);
    this.mappingPanelMode.set('suggested');
    this.lastAppliedSourceTemplateId = templateId;
  }

  private kpiIdsForTemplate(template: ValueTemplate) {
    const explicit = (template.suggestedKpis ?? [])
      .map((suggested) => suggested.id)
      .filter(Boolean) as string[];
    if (explicit.length) {
      return explicit;
    }
    const keywordText = normalizeSearchText([
      ...(template.kpiTags ?? []),
      ...(template.suggestedKpiKeywords ?? []),
      ...(template.suggestedKpis ?? []).flatMap((kpi) => [kpi.label, kpi.description]),
    ]);
    if (!keywordText) {
      return [];
    }
    return this.kpis
      .filter((kpi) =>
        normalizeSearchText(kpi.kpiName)
          .split(' ')
          .some((word) => word.length > 3 && keywordText.includes(word)),
      )
      .slice(0, 3)
      .map((kpi) => kpi.id);
  }

  syncTemplateAfterCategoryChange() {
    if (
      this.model.sourceTemplateId &&
      !this.filteredTemplates().some((template) => template.id === this.model.sourceTemplateId)
    ) {
      this.model.sourceTemplateId = '';
    }
    if (
      this.model.valueSubTypeId &&
      !this.filteredSubTypes().some((subType) => subType.id === this.model.valueSubTypeId)
    ) {
      this.model.valueSubTypeId = '';
    }
    this.clampActiveTemplateIndex();
  }

  addKpi() {
    if (this.selectedKpi && !this.model.kpiIds.includes(this.selectedKpi)) {
      this.model.kpiIds = [...this.model.kpiIds, this.selectedKpi];
    }
    this.selectedKpi = '';
  }

  removeKpi(kpiId: string) {
    this.model.kpiIds = this.model.kpiIds.filter((id) => id !== kpiId);
  }

  kpiName(kpiId: string) {
    return this.valueEntryLookups().kpiById.get(kpiId)?.kpiName ?? kpiId;
  }

  toggleOutcomeWorkflow() {
    this.linkOutcomeOpen.update((open) => !open);
    if (this.linkOutcomeOpen()) {
      this.applyContributionSuggestion();
    }
  }

  currentMappingLabel() {
    if (this.model.contributionClaims.length && this.mappingPanelMode() === 'accepted') {
      return 'Current Value Story Link';
    }
    return 'Suggested Value Story Link';
  }

  mappingConfidence() {
    return this.contributionSuggestion().suggestedConfidence;
  }

  suggestedSourceSystems() {
    const sources = this.contributionSuggestion().suggestedSourceSystems;
    return sources.length ? sources : ['Manual Review'];
  }

  setPrimaryLeadingIndicator(indicatorId: string) {
    this.claimDraft.leadingIndicatorIds = indicatorId ? [indicatorId] : [];
    this.evidenceDraft.relatedLeadingIndicatorId = indicatorId;
    this.syncClaimText();
  }

  acceptSuggestedMapping() {
    this.applySuggestedMapping();
    this.mappingPanelMode.set('accepted');
  }

  editSuggestedMapping() {
    this.applyContributionSuggestion();
    this.mappingPanelMode.set('editing');
    this.linkOutcomeOpen.set(false);
  }

  skipOutcomeMapping() {
    if (!this.model.id) {
      this.model.contributionClaims = [];
      this.mappingApplied.set(false);
    }
    this.mappingPanelMode.set('skipped');
    this.linkOutcomeOpen.set(false);
  }

  saveEditedSuggestedMapping() {
    this.saveContributionClaim();
    this.mappingPanelMode.set('accepted');
    this.linkOutcomeOpen.set(false);
  }

  applySuggestedMapping() {
    try {
      this.applyContributionSuggestion();
      this.saveContributionClaim();
    } catch {
      const fallbackClaim = createContributionClaimDraft({
        valueItemId: undefined,
        initiativeId: this.model.initiativeId,
        outcomeMetricId: this.claimDraft.outcomeMetricId || BUSINESS_OUTCOME_METRICS[0].id,
        leadingIndicatorIds: this.claimDraft.leadingIndicatorIds ?? [],
        contributionType: this.claimDraft.contributionType || 'contributing',
        attributionStrength: this.claimDraft.attributionStrength || 'contributing',
        realizationStatus: this.claimDraft.realizationStatus,
        confidence: this.claimDraft.confidence,
        claimSummary: this.claimDraft.claimSummary,
        valueHypothesis: this.claimDraft.valueHypothesis,
        leadershipInterpretation: this.claimDraft.leadershipInterpretation,
        reviewCadence: this.claimDraft.reviewCadence,
        nextReviewDate: this.claimDraft.nextReviewDate,
      });
      this.model.contributionClaims = [...this.model.contributionClaims, fallbackClaim];
      this.mappingApplied.set(true);
    }
    this.linkOutcomeOpen.set(false);
    this.mappingPanelMode.set('accepted');
  }

  openOutcomeWorkflowFor(action: 'evidence' | 'review' | 'revision' | 'link') {
    this.linkOutcomeOpen.set(true);
    const existing = this.model.contributionClaims[0];
    if (existing && action !== 'link') {
      this.claimDraft.outcomeMetricId = existing.outcomeMetricId;
      this.claimDraft.leadingIndicatorIds = existing.leadingIndicatorIds ?? [];
      this.claimDraft.contributionType = existing.contributionType;
      this.claimDraft.attributionStrength = existing.attributionStrength;
      this.claimDraft.realizationStatus = existing.realizationStatus;
      this.claimDraft.confidence = existing.confidence;
      this.claimDraft.claimSummary = existing.claimSummary;
      this.claimDraft.valueHypothesis = existing.valueHypothesis;
      this.claimDraft.leadershipInterpretation = existing.leadershipInterpretation;
      this.claimDraft.reviewCadence = existing.reviewCadence ?? this.claimDraft.reviewCadence;
      this.claimDraft.nextReviewDate = existing.nextReviewDate ?? this.claimDraft.nextReviewDate;
      this.evidenceSignals.set(existing.evidenceSignals ?? []);
    }
    if (action === 'review') {
      this.evidenceDraft = {
        ...this.defaultEvidenceDraft(),
        evidenceType: 'realization_review',
        signalName: 'Realization review finding',
        signalSummary: existing?.reviewNotes ?? '',
      };
    }
    if (action === 'evidence') {
      this.evidenceDraft = {
        ...this.defaultEvidenceDraft(),
        relatedLeadingIndicatorId: this.claimDraft.leadingIndicatorIds[0] ?? '',
      };
    }
    if (action === 'revision') {
      this.claimDraft.realizationStatus = existing?.realizationStatus ?? 'revised';
    }
    if (action === 'link') {
      this.applyContributionSuggestion();
    }
  }

  suggestedOutcomes() {
    const suggestion = this.contributionSuggestion();
    return suggestion.likelyBusinessOutcomeMetrics.length
      ? suggestion.likelyBusinessOutcomeMetrics
      : [...BUSINESS_OUTCOME_METRICS];
  }

  suggestedIndicators() {
    const suggestion = this.contributionSuggestion();
    return suggestion.likelyLeadingIndicators.length
      ? suggestion.likelyLeadingIndicators
      : LEADING_OPERATIONAL_INDICATORS.filter((indicator) =>
          indicator.relatedOutcomeMetricIds.includes(this.claimDraft.outcomeMetricId),
        ).slice(0, 8);
  }

  selectedIndicators() {
    return this.claimDraft.leadingIndicatorIds
      .map((id) => leadingIndicatorById(id))
      .filter((indicator): indicator is NonNullable<ReturnType<typeof leadingIndicatorById>> =>
        Boolean(indicator),
      );
  }

  suggestedEvidenceTypes() {
    const suggested = this.contributionSuggestion().suggestedEvidenceTypes;
    return [...new Set([...suggested, ...this.evidenceTypeOptions])];
  }

  suggestedUnitOptions() {
    const suggested = this.contributionSuggestion().suggestedUnits;
    return [...new Set([...suggested, ...this.unitOptions])];
  }

  recommendationReason() {
    const viewModel = this.captureViewModel();
    const subType = viewModel.subType;
    const template = viewModel.selectedTemplate;
    if (template) {
      return `Recommended because this proof point uses the ${template.shortLabel || template.templateName} template.`;
    }
    if (subType) {
      return `Recommended because this proof point is mapped to ${subType.subtypeName}.`;
    }
    return 'Recommended from the selected initiative, category, title, and measure tags.';
  }

  toggleLeadingIndicator(indicatorId: string) {
    this.claimDraft.leadingIndicatorIds = this.claimDraft.leadingIndicatorIds.includes(indicatorId)
      ? this.claimDraft.leadingIndicatorIds.filter((id) => id !== indicatorId)
      : [...this.claimDraft.leadingIndicatorIds, indicatorId];
    this.syncClaimText();
    if (!this.evidenceDraft.relatedLeadingIndicatorId) {
      this.evidenceDraft.relatedLeadingIndicatorId = this.claimDraft.leadingIndicatorIds[0] ?? '';
    }
  }

  saveContributionClaim() {
    const claim = createContributionClaimDraft({
      valueItemId: undefined,
      initiativeId: this.model.initiativeId,
      outcomeMetricId: this.claimDraft.outcomeMetricId,
      leadingIndicatorIds: this.claimDraft.leadingIndicatorIds,
      contributionType: this.claimDraft.contributionType,
      attributionStrength: this.claimDraft.attributionStrength,
      realizationStatus: this.claimDraft.realizationStatus,
      confidence: this.claimDraft.confidence,
      claimSummary: this.claimDraft.claimSummary,
      valueHypothesis: this.claimDraft.valueHypothesis,
      leadershipInterpretation: this.claimDraft.leadershipInterpretation,
      reviewCadence: this.claimDraft.reviewCadence,
      nextReviewDate: this.claimDraft.nextReviewDate,
      reviewOwner: this.claimDraft.reviewOwner,
      reviewNotes: this.claimDraft.reviewNotes,
      evidenceSignalIds: this.claimEvidenceSignals().map((signal) => signal.id),
    });
    const existingIndex = this.model.contributionClaims.findIndex(
      (candidate) =>
        candidate.id === claim.id || candidate.outcomeMetricId === claim.outcomeMetricId,
    );
    const nextClaim = {
      ...claim,
      evidenceSignals: this.claimEvidenceSignals(),
      revisionHistory: this.model.contributionClaims[existingIndex]?.revisionHistory ?? [],
    };
    this.model.contributionClaims =
      existingIndex >= 0
        ? this.model.contributionClaims.map((candidate, index) =>
            index === existingIndex ? nextClaim : candidate,
          )
        : [...this.model.contributionClaims, nextClaim];
    this.mappingApplied.set(true);
  }

  addEvidenceSignal() {
    const signal: EvidenceSignal = {
      id: `evidence-${Date.now()}`,
      evidenceType: this.evidenceDraft.evidenceType,
      signalName:
        this.evidenceDraft.signalName || this.selectedIndicators()[0]?.name || 'Proof signal',
      signalSummary:
        this.evidenceDraft.signalSummary ||
        this.evidenceDraft.displayValue ||
        'Evidence captured for realization review.',
      relatedOutcomeMetricId: this.claimDraft.outcomeMetricId,
      relatedLeadingIndicatorId:
        this.evidenceDraft.relatedLeadingIndicatorId || this.claimDraft.leadingIndicatorIds[0],
      unitOfMeasure:
        this.evidenceDraft.evidenceType === 'qualitative_proof'
          ? 'qualitative_proof'
          : this.evidenceDraft.unitOfMeasure,
      displayValue:
        this.evidenceDraft.evidenceType === 'qualitative_proof'
          ? this.evidenceDraft.signalSummary
          : this.evidenceDraft.displayValue,
      displayDelta: this.evidenceDraft.displayDelta,
      sourceLabel: this.evidenceDraft.sourceLabel || this.evidenceDraft.sourceSystem,
      sourceSystem: this.evidenceDraft.sourceSystem || undefined,
      confidence: this.evidenceDraft.confidence,
      evidenceStrength: this.evidenceDraft.evidenceStrength,
      timeWindow: new Date().toISOString(),
    };
    this.evidenceSignals.set([...this.evidenceSignals(), signal]);
    this.evidenceDraft = this.defaultEvidenceDraft();
  }

  reviseCurrentClaim(realizationStatus: BenefitRealizationStatus) {
    const existing = this.model.contributionClaims.find(
      (claim) => claim.outcomeMetricId === this.claimDraft.outcomeMetricId,
    );
    if (!existing) {
      this.claimDraft.realizationStatus = realizationStatus;
      return;
    }
    const revised = reviseContributionClaim(existing, {
      realizationStatus,
      revisionSummary: `Status changed to ${realizationStatusLabel(realizationStatus)} during value capture.`,
    });
    this.model.contributionClaims = this.model.contributionClaims.map((claim) =>
      claim.id === existing.id ? revised : claim,
    );
    this.claimDraft.realizationStatus = realizationStatus;
  }

  claimEvidenceSignals() {
    return this.evidenceSignals();
  }

  evidenceDisplay(signal: EvidenceSignal) {
    return formatEvidenceSignalDisplay(signal);
  }

  outcomeName(outcomeMetricId: string) {
    return outcomeMetricById(outcomeMetricId)?.name ?? outcomeMetricId;
  }

  reviewBadges(claim: ValueItemContributionClaim) {
    return contributionClaimReviewBadges(claim);
  }

  evidenceTimeline(claim: ValueItemContributionClaim) {
    return orderedEvidenceSignals(claim.evidenceSignals ?? []);
  }

  latestReviewNote(claim: ValueItemContributionClaim) {
    const history = claim.revisionHistory ?? [];
    return (
      claim.reviewNotes ||
      history[history.length - 1]?.revisionSummary ||
      'No realization review note recorded yet.'
    );
  }

  nextActionForClaim(claim: ValueItemContributionClaim) {
    return recommendedNextAction(claim);
  }

  isEditing() {
    return Boolean(this.model.id);
  }

  quantificationTypeLabel(type: QuantificationType) {
    return {
      qualitative: 'Qualitative',
      directional: 'Directional',
      estimated_numeric: 'Estimated numeric',
      measured_numeric: 'Measured numeric',
    }[type];
  }

  confidenceLabel(level: ConfidenceLevel) {
    return {
      low: 'Low',
      medium: 'Medium',
      high: 'High',
    }[level];
  }

  beneficiaryLabel(beneficiary: BeneficiaryType) {
    return beneficiary
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  reviewStateForClaim(claim: ValueItemContributionClaim) {
    return reviewStateLabel(getReviewState(claim));
  }

  protected readonly evidenceSignals = signal<EvidenceSignal[]>([]);

  protected readonly businessCapabilityLabel = businessCapabilityLabel;
  protected readonly contributionTypeLabel = contributionTypeLabel;
  protected readonly attributionStrengthLabel = attributionStrengthLabel;
  protected readonly realizationStatusLabel = realizationStatusLabel;
  protected readonly evidenceTypeLabel = evidenceTypeLabel;
  protected readonly contributionReviewBadgeLabel = contributionReviewBadgeLabel;
  protected readonly reviewCadenceLabel = reviewCadenceLabel;
  protected readonly unitLabel = unitLabel;

  protected contributionSuggestion() {
    return suggestOutcomeContributionFromValueItem(
      buildOutcomeContributionSuggestionInput(
        this.model,
        this.captureViewModel(),
        this.outcomeContext,
      ),
    );
  }

  private applyContributionSuggestion() {
    const suggestion = this.contributionSuggestion();
    const primaryOutcome = suggestion.likelyBusinessOutcomeMetrics[0];
    this.claimDraft.outcomeMetricId = primaryOutcome?.id ?? this.claimDraft.outcomeMetricId;
    this.claimDraft.leadingIndicatorIds = suggestion.likelyLeadingIndicators
      .slice(0, 3)
      .map((indicator) => indicator.id);
    this.claimDraft.contributionType = suggestion.defaultContributionType;
    this.claimDraft.attributionStrength = suggestion.defaultAttributionStrength;
    this.claimDraft.claimSummary = suggestion.suggestedClaimSummary;
    this.claimDraft.valueHypothesis = suggestion.suggestedValueHypothesis;
    this.claimDraft.leadershipInterpretation = suggestion.suggestedLeadershipInterpretation;
    this.claimDraft.reviewCadence = suggestion.suggestedReviewCadence;
    this.syncClaimText();
    this.evidenceDraft.relatedLeadingIndicatorId = this.claimDraft.leadingIndicatorIds[0] ?? '';
    this.evidenceDraft.evidenceType =
      suggestion.suggestedEvidenceTypes[0] ?? this.evidenceDraft.evidenceType;
    this.evidenceDraft.unitOfMeasure =
      suggestion.suggestedUnits[0] ?? this.evidenceDraft.unitOfMeasure;
    this.evidenceDraft.sourceSystem =
      this.toPreferredEvidenceSourceSystem(
        suggestion.suggestedSourceSystems[0],
        normalizeSearchText([
          this.model.title,
          this.model.outcomeStatement,
          this.model.technicalInputSummary,
          this.selectedTemplate()?.templateName,
        ]),
      ) || this.evidenceDraft.sourceSystem;
  }

  protected syncClaimText() {
    const outcome = outcomeMetricById(this.claimDraft.outcomeMetricId);
    const indicators = this.claimDraft.leadingIndicatorIds
      .map((id) => leadingIndicatorById(id)?.name)
      .filter(Boolean)
      .join(', ');
    this.claimDraft.claimSummary = `${this.model.title || 'This proof point'} is expected to ${contributionTypeLabel(this.claimDraft.contributionType).toLowerCase()} ${outcome?.name ?? 'the selected operational outcome'} by improving ${indicators || 'the selected leading indicators'}.`;
    if (!this.claimDraft.valueHypothesis) {
      this.claimDraft.valueHypothesis = `Improving ${indicators || 'the selected leading indicators'} should support ${outcome?.name ?? 'the linked outcome'} over the review horizon.`;
    }
    if (!this.claimDraft.leadershipInterpretation) {
      this.claimDraft.leadershipInterpretation = `Interpret this as ${attributionStrengthLabel(this.claimDraft.attributionStrength).toLowerCase()} evidence, not sole-source proof of external outcome movement.`;
    }
  }

  private defaultClaimDraft() {
    return {
      outcomeMetricId: BUSINESS_OUTCOME_METRICS[0].id,
      leadingIndicatorIds: [] as string[],
      contributionType: 'contributing' as ContributionType,
      attributionStrength: 'contributing' as AttributionStrength,
      realizationStatus: 'hypothesized' as BenefitRealizationStatus,
      confidence: 'medium' as ConfidenceLevel,
      claimSummary: '',
      valueHypothesis: '',
      leadershipInterpretation: '',
      reviewCadence: 'monthly' as ReviewCadence,
      nextReviewDate: '2026-06-01',
      reviewOwner: '',
      reviewNotes: '',
    };
  }

  private defaultEvidenceDraft() {
    return {
      evidenceType: 'measured' as EvidenceType,
      signalName: '',
      signalSummary: '',
      relatedLeadingIndicatorId: '',
      unitOfMeasure: 'percent' as UnitOfMeasure,
      displayValue: '',
      displayDelta: '',
      sourceLabel: '',
      sourceSystem: '' as EvidenceSignal['sourceSystem'] | '',
      confidence: 'medium' as ConfidenceLevel,
      evidenceStrength: 'moderate' as EvidenceSignal['evidenceStrength'],
    };
  }

  private toEvidenceSourceSystem(source?: string) {
    return source && EVIDENCE_SOURCE_SYSTEM_SET.has(source)
      ? (source as NonNullable<EvidenceSignal['sourceSystem']>)
      : '';
  }

  save() {
    this.submitValueItem('close');
  }

  protected handleBackdropClick() {
    if (!this.saveClosePending()) {
      this.closed.emit();
    }
  }

  protected saveAndContinue() {
    this.submitValueItem(this.isEditing() ? 'close' : 'continue');
  }

  private submitValueItem(mode: 'close' | 'continue') {
    if (this.saveClosePending()) {
      return;
    }
    const errors: {
      initiativeId?: string;
      startDate?: string;
      endDate?: string;
      title?: string;
      outcomeStatement?: string;
      valueCategoryId?: string;
      impactScore?: string;
    } = {};
    if (!this.model.initiativeId) {
      errors.initiativeId = 'Choose where this value showed up.';
    } else if (!this.valueEntryLookups().initiativeById.has(this.model.initiativeId)) {
      errors.initiativeId = 'Choose a current initiative for this proof point.';
    }
    if (!this.model.startDate) {
      errors.startDate = 'Choose when this value shows up.';
    }
    if (!this.model.isPointInTime && !this.model.endDate) {
      errors.endDate = 'Add an end date when value spans a range.';
    }
    if (
      !this.model.isPointInTime &&
      this.model.startDate &&
      this.model.endDate &&
      this.model.endDate < this.model.startDate
    ) {
      errors.endDate = 'End date must be on or after the value start date.';
    }
    if (!this.model.title.trim()) {
      errors.title = 'Add a short headline for the business value that changed.';
    }
    if (!this.model.outcomeStatement.trim()) {
      errors.outcomeStatement = 'Describe who benefits and what improved.';
    }
    if (!this.model.valueCategoryId) {
      errors.valueCategoryId = 'Choose the value type leaders should use to scan this proof point.';
    }
    const impactScore = roundNeedleMoverScore(this.model.impactScore);
    if (!Number.isFinite(impactScore) || impactScore < 0 || impactScore > 10) {
      errors.impactScore = 'Impact Index must be between 0.0 and 10.0.';
    }
    this.errors.set(errors);
    this.saveError.set('');
    this.saveSuccess.set('');
    this.saveFeedback.set(null);
    this.clearSaveCloseTimer();
    if (Object.keys(errors).length) {
      return;
    }
    this.saving.set(true);
    this.saveMode.set(mode);
    const wasEditing = Boolean(this.model.id);
    const feedbackDraft = this.cloneDraftForFeedback();
    const payload = {
      initiativeId: this.model.initiativeId,
      sourceTemplateId: this.model.sourceTemplateId || undefined,
      valueCategoryId: this.model.valueCategoryId,
      valueSubTypeId: this.model.valueSubTypeId || undefined,
      title: this.model.title,
      outcomeStatement: this.model.outcomeStatement,
      technicalInputSummary: this.model.technicalInputSummary,
      impactScore,
      quantificationType: this.model.quantificationType,
      confidenceLevel: this.model.confidenceLevel,
      beneficiaryType: this.model.beneficiaryType,
      startDate: this.model.startDate,
      endDate: this.model.isPointInTime ? null : this.model.endDate,
      isPointInTime: this.model.isPointInTime,
      evidenceSummary: this.model.evidenceSummary,
      notes: this.model.notes,
      kpiIds: this.model.kpiIds,
      contributionClaims: this.model.contributionClaims,
    };
    const request = this.model.id
      ? this.api.updateValueItem(this.model.id, payload)
      : this.api.createValueItem(payload);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.saveMode.set(null);
        const feedback = this.buildSaveFeedback(wasEditing ? 'updated' : 'created', feedbackDraft);
        if (mode === 'continue' && !wasEditing) {
          this.savedAndContinue.emit(feedback);
          this.prepareNextValueItem(feedback);
          return;
        }
        this.showSaveFeedback(feedback);
        this.saveClosePending.set(true);
        this.saveCloseTimer = setTimeout(() => {
          this.saveClosePending.set(false);
          this.saveCloseTimer = null;
          this.saved.emit(feedback);
        }, 1200);
      },
      error: () => {
        this.saving.set(false);
        this.saveMode.set(null);
        this.saveFeedback.set(null);
        this.saveError.set('The proof point could not be saved. Review the fields and try again.');
      },
    });
  }

  private prepareNextValueItem(feedback: ValueEntrySaveFeedback) {
    const selectedTemplate = this.selectedTemplate();
    const continuationSourceHint = this.nextCaptureSourceHint(selectedTemplate);
    const continuationDetail = this.nextCaptureContextDetail(
      selectedTemplate,
      continuationSourceHint,
    );
    const preserved = {
      initiativeId: this.model.initiativeId,
      sourceTemplateId: this.model.sourceTemplateId,
      valueCategoryId: this.model.valueCategoryId,
      valueSubTypeId: this.model.valueSubTypeId,
      impactScore: this.model.impactScore,
      quantificationType: this.model.quantificationType,
      confidenceLevel: this.model.confidenceLevel,
      beneficiaryType: this.model.beneficiaryType,
      startDate: this.model.startDate,
      endDate: this.model.endDate,
      isPointInTime: this.model.isPointInTime,
      kpiIds: [...this.model.kpiIds],
    };
    this.model = {
      ...this.model,
      ...preserved,
      id: '',
      title: '',
      outcomeStatement: '',
      technicalInputSummary: '',
      evidenceSummary: '',
      notes: '',
      contributionClaims: [],
    };
    this.selectedKpi = '';
    this.suggestions.set([]);
    this.suggestionNotice.set('');
    this.errors.set({});
    this.saveError.set('');
    this.linkOutcomeOpen.set(false);
    this.mappingApplied.set(false);
    this.mappingPanelMode.set('suggested');
    this.evidenceSignals.set([]);
    this.claimDraft = this.defaultClaimDraft();
    this.evidenceDraft = this.defaultEvidenceDraft();
    if (this.model.valueCategoryId || this.model.sourceTemplateId) {
      this.applyContributionSuggestion();
    }
    const hint = continuationSourceHint ?? this.evidenceSourceHint();
    if (hint) {
      this.applyEvidenceHint(hint);
    }
    this.templateSearchInput = selectedTemplate ? this.templateTitle(selectedTemplate) : '';
    this.templateSearchQuery.set('');
    this.templateResultsOpen.set(false);
    this.activeTemplateIndex.set(0);
    this.showSaveFeedback({
      ...feedback,
      continuationDetail,
      summary: `${feedback.summary} ${continuationDetail}`,
    });
  }

  private nextCaptureContextDetail(
    selectedTemplate: ValueTemplate | null,
    sourceHint: EvidenceSourceSystemHint | null,
  ) {
    const patternOrCategory = selectedTemplate
      ? this.templateTitle(selectedTemplate)
      : this.model.valueCategoryId
        ? this.categoryName(this.model.valueCategoryId)
        : '';
    const primaryMetricId = this.model.kpiIds[0] ?? '';
    const parts = [
      this.currentInitiativeName() || this.currentProgramName(),
      this.formatCaptureDate(this.model.startDate),
      patternOrCategory,
      primaryMetricId ? this.kpiName(primaryMetricId) : '',
    ].filter(Boolean);
    const retainedContext = parts.length
      ? `Ready for another proof point. Next draft keeps ${this.joinContextParts(parts)} context.`
      : 'Ready for another proof point.';
    const sourceProofDetail = sourceHint
      ? ` Source proof hint: ${this.sourceHintDisplayLabel(sourceHint)}.`
      : '';
    const skippedMetricDetail = this.model.kpiIds.length
      ? ''
      : ' KPI / Metric can be added later; Briefing Readiness will flag the missing value link before executive review.';
    return `${retainedContext}${sourceProofDetail}${skippedMetricDetail}`;
  }

  private nextCaptureSourceHint(selectedTemplate: ValueTemplate | null) {
    return (
      this.evidenceSourceHint() ??
      (selectedTemplate ? this.templateSourceHint(selectedTemplate) : null)
    );
  }

  private joinContextParts(parts: string[]) {
    if (parts.length <= 1) {
      return parts[0] ?? '';
    }
    if (parts.length === 2) {
      return `${parts[0]} and ${parts[1]}`;
    }
    return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
  }

  private formatCaptureDate(date: string) {
    if (!date) {
      return '';
    }
    const parsed = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) {
      return date;
    }
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(parsed);
  }

  private cloneDraftForFeedback(): ValueEntryDraft {
    return {
      ...this.model,
      kpiIds: [...this.model.kpiIds],
      contributionClaims: this.model.contributionClaims.map((claim) => ({
        ...claim,
        leadingIndicatorIds: [...(claim.leadingIndicatorIds ?? [])],
        evidenceSignalIds: [...(claim.evidenceSignalIds ?? [])],
        evidenceSignals: (claim.evidenceSignals ?? []).map((signal) => ({ ...signal })),
      })),
    };
  }

  private buildSaveFeedback(
    action: ValueEntrySaveFeedback['action'],
    draft: ValueEntryDraft = this.cloneDraftForFeedback(),
  ) {
    return buildValueEntrySaveFeedback({
      action,
      draft,
      viewModel: buildValueEntryCaptureViewModel(
        draft,
        this.valueEntryLookups(),
        this.drawerMode(),
      ),
    });
  }

  private showSaveFeedback(feedback: ValueEntrySaveFeedback) {
    if (this.saveSuccessTimer) {
      clearTimeout(this.saveSuccessTimer);
    }
    this.saveFeedback.set(feedback);
    this.saveSuccess.set(feedback.summary);
    this.saveSuccessTimer = setTimeout(() => {
      this.saveSuccess.set('');
      this.saveFeedback.set(null);
      this.saveSuccessTimer = null;
    }, 7000);
  }

  private clearSaveCloseTimer() {
    if (this.saveCloseTimer) {
      clearTimeout(this.saveCloseTimer);
      this.saveCloseTimer = null;
    }
    this.saveClosePending.set(false);
  }
}
