import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, type ParamMap, Router, RouterLink } from '@angular/router';
import { ValueTrakApi } from '../core/api.service';
import { copyShareableUrl } from '../core/meeting-actions';
import {
  highlightSearchSegments,
  normalizeSearchText,
  rankSearchDocuments,
  type HighlightSegment,
  type LocalSearchDocument,
} from '../core/search/local-search';
import type {
  BenefitTrendPoint,
  BenefitTrendMeasureRollup,
  BenefitTrendPortfolioRollup,
  BenefitTrendReadiness,
  BenefitTrendRollupBreakdown,
  BenefitTrendSeries,
  BenefitTrendSummary,
} from '@value-trak/types';

type TrendFilter =
  | 'all'
  | 'watch'
  | 'ready_to_brief'
  | 'validating'
  | 'behind_forecast'
  | 'forecast_only'
  | 'evidence_needed';

type TrendProgramGroup = {
  programId: string;
  programName: string;
  series: BenefitTrendSeries[];
};

type TrendSort =
  | 'highest_variance'
  | 'ready_to_brief'
  | 'evidence_gaps'
  | 'actual_improvement'
  | 'program_order';

type TrendViewMode = 'program' | 'attention';

type ProgramRollupCard = {
  label: string;
  value: number;
  tone: 'good' | 'watch' | 'neutral';
};

type TrendRange = {
  min: number;
  max: number;
};

@Component({
  selector: 'ivt-benefit-trends',
  imports: [CommonModule, RouterLink],
  templateUrl: './benefit-trends.component.html',
  styleUrls: ['./benefit-trends.component.css', './benefit-trends-association.component.css'],
})
export class BenefitTrendsComponent {
  private readonly api = inject(ValueTrakApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly summary = signal<BenefitTrendSummary | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly activeFilter = signal<TrendFilter>('all');
  protected readonly searchTerm = signal('');
  protected readonly activeSort = signal<TrendSort>('program_order');
  protected readonly viewMode = signal<TrendViewMode>('program');
  protected readonly copyNotice = signal<string | null>(null);
  protected readonly presentationMode = signal(this.route.snapshot.data['presentation'] === true);
  protected readonly captureMode = signal(this.route.snapshot.data['capture'] === true);
  protected readonly cleanMode = computed(() => this.presentationMode() || this.captureMode());
  protected readonly searchedSeries = computed(() => {
    const model = this.summary();
    if (!model) return [];
    const query = this.searchTerm().trim();
    if (!query) return model.series;
    return rankSearchDocuments(query, model.series, (series) =>
      this.trendSearchDocument(series),
    ).map((result) => result.item);
  });
  protected readonly visibleSeries = computed(() => {
    return this.sortSeries(
      this.searchedSeries().filter((series) => this.matchesFilter(series, this.activeFilter())),
    );
  });
  protected readonly attentionSeries = computed(() => {
    return this.sortSeries(this.visibleSeries().filter((series) => this.isAttentionTrend(series)));
  });
  protected readonly commandSeries = computed(() =>
    this.viewMode() === 'attention' ? this.attentionSeries() : this.visibleSeries(),
  );
  protected readonly visibleRollup = computed(() => this.buildLocalRollup(this.commandSeries()));
  protected readonly attentionRollup = computed(() =>
    this.buildLocalRollup(this.attentionSeries()),
  );
  protected readonly hasActiveControls = computed(
    () =>
      this.activeFilter() !== 'all' ||
      this.searchTerm().trim().length > 0 ||
      this.activeSort() !== 'program_order' ||
      this.viewMode() !== 'program',
  );
  protected readonly resultScopeLabel = computed(() => {
    const count = this.commandSeries().length;
    const noun = count === 1 ? 'metric movement' : 'metric movements';
    if (this.viewMode() === 'attention') return `${count} ${noun} needing leadership attention`;
    if (this.activeFilter() !== 'all' || this.searchTerm().trim()) {
      return `${count} ${noun} in the selected view`;
    }
    return `${count} ${noun} tied to roadmap value items`;
  });
  protected readonly programGroups = computed<TrendProgramGroup[]>(() => {
    const groups = new Map<string, TrendProgramGroup>();
    for (const series of this.visibleSeries()) {
      const current = groups.get(series.programId) ?? {
        programId: series.programId,
        programName: series.programName,
        series: [] as BenefitTrendSeries[],
      };
      current.series.push(series);
      groups.set(series.programId, current);
    }
    return [...groups.values()]
      .map((group) => ({ ...group, series: this.sortSeries(group.series) }))
      .sort((a, b) => this.compareGroups(a, b));
  });

  constructor() {
    this.applyQueryState(this.route.snapshot.queryParamMap);
    this.load();
  }

  protected load() {
    this.loading.set(true);
    this.error.set(null);
    this.api.benefitTrends().subscribe({
      next: (summary) => {
        this.summary.set(summary);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Metric trend data is unavailable right now.');
        this.loading.set(false);
      },
    });
  }

  protected printCurrentView() {
    window.print();
  }

  protected copyCurrentLink() {
    copyShareableUrl(this.currentTrendPath(), {}).then(() => {
      this.copyNotice.set('Metric Trends link copied');
      setTimeout(() => this.copyNotice.set(null), 2200);
    });
  }

  protected commandCards() {
    const rollup = this.visibleRollup();
    const recentValueItems = this.actualPointValueItemCount(this.commandSeries());
    const upcomingValueItems = this.forecastPointValueItemCount(this.commandSeries());
    const attentionPrograms = this.attentionProgramCount(this.commandSeries());
    return [
      {
        label: 'KPI / Metrics improving',
        value: rollup.benefitsImproving,
        caption: 'Actual / observed paths are moving in the intended direction.',
        support: this.resultScopeLabel(),
        tone: 'good',
      },
      {
        label: 'Recent Value Items',
        value: recentValueItems,
        caption: 'Delivered value items linked to actual / observed movement.',
        support: recentValueItems ? 'Recent movement has value-item support' : 'No recent value movement in view',
        tone: 'good',
      },
      {
        label: 'Upcoming Value Items',
        value: upcomingValueItems,
        caption: 'Forecast value items expected to influence outcomes next.',
        support: upcomingValueItems ? 'Forecast remains labeled clearly' : 'No upcoming value items in view',
        tone: upcomingValueItems ? 'neutral' : 'good',
      },
      {
        label: 'Programs needing attention',
        value: attentionPrograms,
        caption: 'Programs with watch, forecast-only, or missing-link trends.',
        support: attentionPrograms ? 'Review before the next briefing' : 'No attention program in this view',
        tone: attentionPrograms ? 'watch' : 'good',
      },
    ];
  }

  protected filterChips() {
    const series = this.searchedSeries();
    return [
      { id: 'all' as const, label: 'All', count: series.length },
      {
        id: 'ready_to_brief' as const,
        label: 'Delivered',
        count: this.countFilter(series, 'ready_to_brief'),
      },
      {
        id: 'watch' as const,
        label: 'Watch',
        count: this.countFilter(series, 'watch'),
      },
      {
        id: 'forecast_only' as const,
        label: 'Upcoming',
        count: this.countFilter(series, 'forecast_only'),
      },
      {
        id: 'evidence_needed' as const,
        label: 'Missing value link',
        count: this.countFilter(series, 'evidence_needed'),
      },
    ];
  }

  protected setFilter(filter: TrendFilter) {
    this.activeFilter.set(filter);
    this.syncWorkingQueryState();
  }

  protected sortOptions(): Array<{ id: TrendSort; label: string }> {
    return [
      { id: 'highest_variance', label: 'Largest forecast gap' },
      { id: 'ready_to_brief', label: 'Delivered first' },
      { id: 'evidence_gaps', label: 'Needs attention first' },
      { id: 'actual_improvement', label: 'Strongest movement' },
      { id: 'program_order', label: 'Program order' },
    ];
  }

  protected viewOptions(): Array<{ id: TrendViewMode; label: string }> {
    return [
      { id: 'program', label: 'Program view' },
      { id: 'attention', label: 'Attention view' },
    ];
  }

  protected setSearchTerm(event: Event) {
    const input = event.target as HTMLInputElement | null;
    this.searchTerm.set(input?.value ?? '');
    this.syncWorkingQueryState();
  }

  protected clearSearch() {
    this.searchTerm.set('');
    this.syncWorkingQueryState();
  }

  protected setSortFromEvent(event: Event) {
    const select = event.target as HTMLSelectElement | null;
    const value = select?.value;
    if (this.isTrendSort(value)) {
      this.activeSort.set(value);
      this.syncWorkingQueryState();
    }
  }

  protected setViewMode(mode: TrendViewMode) {
    this.viewMode.set(mode);
    this.syncWorkingQueryState();
  }

  protected resetControls() {
    this.activeFilter.set('all');
    this.searchTerm.set('');
    this.activeSort.set('program_order');
    this.viewMode.set('program');
    this.syncWorkingQueryState();
  }

  protected attentionSummaryCards() {
    const rollup = this.attentionRollup();
    return [
      {
        label: 'Needs leadership read',
        value: rollup.totalSeries,
        tone: rollup.totalSeries ? 'watch' : 'good',
      },
      {
        label: 'Watch',
        value: rollup.behindForecast,
        tone: rollup.behindForecast ? 'watch' : 'good',
      },
      {
        label: 'Upcoming only',
        value: rollup.forecastOnlyCount,
        tone: rollup.forecastOnlyCount ? 'watch' : 'good',
      },
      {
        label: 'Missing value link',
        value: rollup.evidenceGaps,
        tone: rollup.evidenceGaps ? 'watch' : 'good',
      },
    ];
  }

  protected categoryCoverageCards() {
    return (this.visibleRollup().categoryBreakdown ?? []).slice(0, 4);
  }

  protected measureCoverageCards() {
    return (this.visibleRollup().measureRollups ?? []).slice(0, 4);
  }

  protected coverageMarkerLabel(item: BenefitTrendRollupBreakdown | BenefitTrendMeasureRollup) {
    const actual =
      item.actualPointCount === 1 ? '1 actual marker' : `${item.actualPointCount} actual markers`;
    const forecast =
      item.forecastPointCount === 1
        ? '1 forecast marker'
        : `${item.forecastPointCount} forecast markers`;
    return `${actual} / ${forecast}`;
  }

  protected coverageReadinessLabel(item: BenefitTrendRollupBreakdown | BenefitTrendMeasureRollup) {
    if (item.readyToBriefCount) {
      return `${item.readyToBriefCount} delivered`;
    }
    if (item.behindForecast) {
      return `${item.behindForecast} watch`;
    }
    if (item.evidenceGaps) {
      return `${item.evidenceGaps} missing value link`;
    }
    return `${item.totalSeries} tracked`;
  }

  protected attentionReason(series: BenefitTrendSeries) {
    if (series.readiness === 'behind_forecast') {
      return 'Outcome movement is visible, but it trails the forecast path and needs a recovery story.';
    }
    if (series.readiness === 'forecast_only' || series.evidencePosture === 'forecast_only') {
      if (this.isServiceReadinessTrend(series)) {
        return 'Keep the AOG / service-readiness story as upcoming value until AOG Support Desk or return-to-service source proof is available.';
      }
      if (this.isMaterialReadinessTrend(series)) {
        return 'Keep the supplier / material-readiness story as upcoming value until Supplier Portal, ERP, or inventory proof confirms the movement.';
      }
      if (this.isMachineReadinessTrend(series)) {
        return 'Keep the factory machine-readiness story as upcoming value until Machine Telemetry, CMMS, or maintenance work-order proof confirms the movement.';
      }
      return 'Keep this as upcoming value until actual / observed movement is available.';
    }
    return 'Confirm the value link before leaders use this metric in a briefing.';
  }

  protected emptyStateTitle() {
    if (this.viewMode() === 'attention') {
      return 'No metric movement needs executive attention in this view';
    }
    if (this.searchTerm().trim()) return 'No metric movement stories match this search';
    if (this.activeFilter() !== 'all') {
      return `No ${this.filterLabel(this.activeFilter()).toLowerCase()} metric movement stories match this view`;
    }
    return 'No metric movement stories are ready to trend yet';
  }

  protected emptyStateCopy() {
    if (this.searchTerm().trim()) {
      return 'Try a KPI / Metric name, Program, Initiative, Value Item, forecast / actual phrase, or source proof such as ERP, MES, PLM, Supplier Portal, MRB System, AOG Support Desk, or Finance Validation.';
    }
    if (this.viewMode() === 'attention') {
      return 'Below-forecast, upcoming-only, and missing-link metric stories will appear here when they need review.';
    }
    if (this.activeFilter() !== 'all') {
      return 'Choose another status or clear the view to continue the review.';
    }
    return 'Metric movement appears after Value Items have forecast or actual / observed paths.';
  }

  protected highlightTrendText(value: unknown): HighlightSegment[] {
    return highlightSearchSegments(value, this.searchTerm());
  }

  protected filterLabel(filter: TrendFilter) {
    const labels: Record<TrendFilter, string> = {
      all: 'All',
      watch: 'Watch',
      ready_to_brief: 'Delivered',
      validating: 'Watch',
      behind_forecast: 'Watch',
      forecast_only: 'Upcoming',
      evidence_needed: 'Missing value link',
    };
    return labels[filter];
  }

  protected groupRollup(group: TrendProgramGroup): ProgramRollupCard[] {
    const actualsValidated = group.series.filter(
      (series) => series.evidencePosture === 'validated_actuals',
    ).length;
    const behindForecast = group.series.filter(
      (series) => series.readiness === 'behind_forecast',
    ).length;
    const evidenceGaps = group.series.filter((series) =>
      ['evidence_gap', 'forecast_only'].includes(series.evidencePosture),
    ).length;
    return [
      { label: 'KPI / Metrics', value: group.series.length, tone: 'neutral' },
      {
        label: 'Recent items',
        value: actualsValidated,
        tone: actualsValidated ? 'good' : 'neutral',
      },
      {
        label: 'Watch',
        value: behindForecast,
        tone: behindForecast ? 'watch' : 'good',
      },
      {
        label: 'Missing links',
        value: evidenceGaps,
        tone: evidenceGaps ? 'watch' : 'good',
      },
    ];
  }

  protected programStory(group: TrendProgramGroup) {
    const rollup = this.groupRollup(group);
    const actuals = rollup.find((item) => item.label === 'Recent items')?.value ?? 0;
    const behind = rollup.find((item) => item.label === 'Watch')?.value ?? 0;
    const gaps = rollup.find((item) => item.label === 'Missing links')?.value ?? 0;
    const metricNames = group.series
      .slice(0, 2)
      .map((series) => series.metricLabel)
      .join(' and ');
    if (behind > 0) {
      const actualText =
        actuals === 1
          ? '1 actual / observed path is visible'
          : `${actuals} actual / observed paths are visible`;
      const behindText =
        behind === 1
          ? '1 KPI / Metric trails forecast'
          : `${behind} KPI / Metrics trail forecast`;
      return `${actualText}, but ${behindText}. Review ${metricNames} before the next briefing.`;
    }
    if (gaps > 0) {
      return `${group.programName} has upcoming movement that still needs clearer value support. Keep ${metricNames} labeled Forecast until actual / observed movement is available.`;
    }
    return `${group.programName} shows value movement across ${metricNames}. Value Item markers identify which roadmap increments are associated with the outcome signal.`;
  }

  protected forecastPath(series: BenefitTrendSeries) {
    return this.linePath(series, (point) => point.forecastValue);
  }

  protected actualPath(series: BenefitTrendSeries) {
    return this.linePath(series, (point) => point.actualValue);
  }

  protected businessAreaLabel(series: BenefitTrendSeries) {
    return series.valueCategoryNames?.[0] ?? 'Business area pending';
  }

  protected kpiMetricLabel(series: BenefitTrendSeries) {
    return series.kpiNames?.[0] ? `${series.kpiNames[0]} / ${series.metricLabel}` : series.metricLabel;
  }

  protected executiveStatusLabel(series: BenefitTrendSeries) {
    if (series.readiness === 'ready_to_brief') return 'Delivered';
    if (series.readiness === 'behind_forecast') return 'Watch';
    if (series.readiness === 'forecast_only') return 'Upcoming';
    if (series.readiness === 'evidence_needed') return 'Missing value link';
    return 'On track';
  }

  protected executiveStatusClass(series: BenefitTrendSeries) {
    return {
      delivered: series.readiness === 'ready_to_brief',
      watch: series.readiness === 'behind_forecast' || series.readiness === 'validating',
      upcoming: series.readiness === 'forecast_only',
      missing: series.readiness === 'evidence_needed',
    };
  }

  protected movementSummary(series: BenefitTrendSeries) {
    const forecastValue = this.formatValue(series.forecastFinalValue, series.unitOfMeasure);
    if (series.actualFinalValue === undefined) {
      return `Forecast path: ${forecastValue}; actual / observed pending`;
    }
    return `Actual / observed path: ${this.formatValue(series.actualFinalValue, series.unitOfMeasure)}; forecast reference ${forecastValue}`;
  }

  protected recentValuePoints(series: BenefitTrendSeries) {
    return series.points.filter((point) => point.actualValue !== undefined);
  }

  protected upcomingValuePoints(series: BenefitTrendSeries) {
    return series.points.filter((point) => point.actualValue === undefined);
  }

  protected valuePointStateLabel(point: BenefitTrendPoint) {
    if (point.actualValue === undefined) return 'Upcoming';
    if (point.readiness === 'behind_forecast') return 'Watch';
    return 'Delivered';
  }

  protected valuePointValueLabel(point: BenefitTrendPoint) {
    return point.actualLabel ?? point.forecastLabel ?? 'Value pending';
  }

  protected initiativeContextLabel(series: BenefitTrendSeries) {
    const names = this.seriesInitiativeNames(series);
    if (names.length === 1) return `Initiative: ${names[0]}`;
    if (names.length > 1) {
      const visibleNames = names.slice(0, 2).join(', ');
      const remaining = names.length - 2;
      return remaining > 0
        ? `Initiatives: ${visibleNames} + ${remaining} more`
        : `Initiatives: ${visibleNames}`;
    }
    const count = series.initiativeIds.length;
    if (count > 0) return `${count} linked initiative${count === 1 ? '' : 's'}`;
    return 'Initiative link pending';
  }

  protected sourceCaveat(series: BenefitTrendSeries) {
    const source = this.evidenceSourceChips(series)[0];
    const sourceLabel = source ? ` from ${source}` : '';
    return `Source-owned operational metric${sourceLabel}; roadmap value is associated, not claimed as direct causation.`;
  }

  protected actualMarkerSummary(series: BenefitTrendSeries) {
    const count = this.recentValuePoints(series).length;
    return count === 1 ? '1 actual / observed marker' : `${count} actual / observed markers`;
  }

  protected forecastMarkerSummary(series: BenefitTrendSeries) {
    const count = this.upcomingValuePoints(series).length;
    return count === 1 ? '1 forecast marker' : `${count} forecast markers`;
  }

  protected pointAssociationLabel(series: BenefitTrendSeries, point: BenefitTrendPoint) {
    const matchedProof = (series.operatingReview?.supportingProofPoints ?? []).find(
      (proofPoint) =>
        point.valueItemIds.includes(proofPoint.valueItemId) ||
        point.initiativeIds.includes(proofPoint.initiativeId),
    );
    const initiativeName = matchedProof?.initiativeName ?? this.seriesInitiativeNames(series)[0];
    if (initiativeName) return `${series.programName} / ${initiativeName}`;
    const count = point.initiativeIds.length || series.initiativeIds.length;
    const initiativeCue =
      count > 0 ? `${count} linked initiative${count === 1 ? '' : 's'}` : 'initiative link pending';
    return `${series.programName} / ${initiativeCue}`;
  }

  protected pointCaveatLabel(point: BenefitTrendPoint) {
    return point.actualValue === undefined
      ? 'Forecast influence, not confirmed causation'
      : 'Roadmap value associated with this signal';
  }

  protected pointPathLabel(point: BenefitTrendPoint) {
    return point.actualValue === undefined
      ? 'Forecast association'
      : 'Actual / observed association';
  }

  protected valuePointSummary(series: BenefitTrendSeries) {
    const recent = this.recentValuePoints(series).length;
    const upcoming = this.upcomingValuePoints(series).length;
    if (recent && upcoming) return `${recent} recent / ${upcoming} upcoming`;
    if (recent) return `${recent} recent Value Item${recent === 1 ? '' : 's'}`;
    return `${upcoming} upcoming Value Item${upcoming === 1 ? '' : 's'}`;
  }

  protected seriesInitiativeQuery(series: BenefitTrendSeries) {
    return {
      programIds: series.programId,
      initiativeIds: series.initiativeIds.join(','),
      valueItemIds: series.valueItemIds.join(','),
      preset: 'value_focus',
      focusSource: 'metric-trends',
    };
  }

  protected hasActualLine(series: BenefitTrendSeries) {
    return series.points.some((point) => point.actualValue !== undefined);
  }

  protected markerLeft(series: BenefitTrendSeries, index: number) {
    return (this.svgX(series, index) / 640) * 100;
  }

  protected markerTop(series: BenefitTrendSeries, point: BenefitTrendPoint) {
    return (this.svgY(series, point.actualValue ?? point.forecastValue) / 210) * 100;
  }

  protected forecastLineLabelX(series: BenefitTrendSeries) {
    return Math.min(this.svgX(series, Math.max(series.points.length - 1, 0)) + 8, 520);
  }

  protected forecastLineLabelY(series: BenefitTrendSeries) {
    const point = series.points[series.points.length - 1];
    return this.clampSvgLabelY(
      this.svgY(series, point?.forecastValue ?? series.forecastFinalValue) - 10,
    );
  }

  protected actualLineLabelX(series: BenefitTrendSeries) {
    const actual = this.lastActualPoint(series);
    return actual ? Math.min(this.svgX(series, actual.index) + 8, 520) : 430;
  }

  protected actualLineLabelY(series: BenefitTrendSeries) {
    const actual = this.lastActualPoint(series);
    if (!actual) return 142;
    const forecastY = this.forecastLineLabelY(series);
    const actualY = this.svgY(series, actual.point.actualValue ?? actual.point.forecastValue) + 18;
    return this.clampSvgLabelY(Math.abs(actualY - forecastY) < 18 ? actualY + 18 : actualY);
  }

  protected formatValue(value: number | undefined, unitOfMeasure: string) {
    if (value === undefined) return 'Pending';
    const rounded = Math.round(value * 10) / 10;
    if (unitOfMeasure === 'percent' || unitOfMeasure === 'availability_percent') {
      return `${rounded}%`;
    }
    if (unitOfMeasure === 'percentage_point_change') return `${rounded} pts`;
    if (unitOfMeasure.includes('hours') || unitOfMeasure === 'median_hours')
      return `${rounded} hrs`;
    if (unitOfMeasure.includes('days') || unitOfMeasure === 'median_days') return `${rounded} days`;
    if (unitOfMeasure === 'downtime_minutes' || unitOfMeasure === 'minutes')
      return `${rounded} min`;
    return `${rounded}`;
  }

  protected unitLabel(series: BenefitTrendSeries) {
    if (series.unitOfMeasure === 'percent') return '%';
    if (series.unitOfMeasure === 'downtime_minutes') return 'minutes';
    return series.unitOfMeasure.replaceAll('_', ' ');
  }

  protected readinessLabel(readiness: BenefitTrendReadiness) {
    const labels: Record<BenefitTrendReadiness, string> = {
      ready_to_brief: 'Delivered',
      validating: 'Watch',
      behind_forecast: 'Watch',
      forecast_only: 'Upcoming',
      evidence_needed: 'Missing value link',
    };
    return labels[readiness];
  }

  protected evidenceLabel(series: BenefitTrendSeries) {
    const labels: Record<BenefitTrendSeries['evidencePosture'], string> = {
      validated_actuals: 'Actual/Observed value',
      measured_actuals: 'Measured Actual/Observed value',
      evidence_emerging: 'Observed value, still validating',
      forecast_only: 'Upcoming value only',
      evidence_gap: 'Missing value link',
    };
    return labels[series.evidencePosture];
  }

  protected trustLabel(series: BenefitTrendSeries) {
    const label = series.trustLabel ?? this.readinessLabel(series.readiness);
    if (label === 'Validating') return 'Watch';
    if (label === 'Ready to brief') return 'Delivered';
    if (label === 'Forecast only') return 'Upcoming';
    if (label === 'Evidence needed') return 'Missing value link';
    if (label === 'Behind forecast') return 'Watch';
    return label;
  }

  protected trustBadgeClass(series: BenefitTrendSeries) {
    const label = this.trustLabel(series);
    return {
      ready: label === 'Delivered',
      validating: label === 'Watch',
      forecast: label === 'Upcoming',
      needed: label === 'Missing value link',
      behind: label === 'Watch',
    };
  }

  protected trustReason(series: BenefitTrendSeries) {
    return this.supportCopy(series.trustReasons?.[0] ?? this.evidenceNarrative(series));
  }

  protected evidenceSourceChips(series: BenefitTrendSeries) {
    const sources = series.evidenceSummary?.sourceSystems?.length
      ? series.evidenceSummary.sourceSystems
      : series.points.flatMap((point) => point.evidenceSourceLabels ?? []);
    return [...new Set(sources.filter((source): source is string => Boolean(source)))].slice(0, 4);
  }

  protected lastEvidenceLabel(series: BenefitTrendSeries) {
    const date = series.evidenceSummary?.lastEvidenceDate;
    return date ? `Last source proof: ${date}` : 'Last source proof pending';
  }

  protected currentMovementReadout(series: BenefitTrendSeries) {
    return series.operatingReview?.currentMovement ?? this.benefitMovement(series);
  }

  protected forecastActualPosture(series: BenefitTrendSeries) {
    return series.operatingReview?.forecastActualPosture ?? this.trendNarrative(series);
  }

  protected varianceExplanation(series: BenefitTrendSeries) {
    return this.supportCopy(
      series.operatingReview?.varianceExplanation ??
        series.evidenceSummary?.missingEvidenceReason ??
        this.trendInterpretation(series),
    );
  }

  protected decisionImplication(series: BenefitTrendSeries) {
    if (series.operatingReview?.decisionImplication)
      return series.operatingReview.decisionImplication;
    if (series.readiness === 'ready_to_brief') {
      return 'Delivered value is supported for the brief, with attribution caveats visible.';
    }
    if (series.readiness === 'behind_forecast') {
      return 'Needs decision on the recovery story before briefing.';
    }
    if (series.readiness === 'forecast_only')
      return 'Use as forecast contribution, not delivered proof.';
    if (series.readiness === 'evidence_needed') {
      return 'Hold out of claimed Actual/Observed value until source-backed evidence is available.';
    }
    return 'Continue validating the actual line before making it the leadership readout.';
  }

  protected nextProofStep(series: BenefitTrendSeries) {
    if (series.operatingReview?.nextProofStep)
      return this.supportCopy(series.operatingReview.nextProofStep);
    if (series.evidenceSummary?.missingEvidenceReason) {
      return 'Attach measured or review-backed source proof before showing an actual benefit line.';
    }
    if (series.readiness === 'forecast_only') {
      return 'Attach achieved proof-point source proof before moving this trend into Actual/Observed value.';
    }
    return 'Keep the source refresh cadence visible in the next operating review.';
  }

  private supportCopy(text: string) {
    return text
      .replace(/\bEvidence gap\b/gi, 'Source proof gap')
      .replace(/\bevidence needed\b/gi, 'source proof needed')
      .replace(/\bevidence\b/gi, 'source proof');
  }

  protected varianceStateLabel(series: BenefitTrendSeries) {
    if (series.readiness === 'behind_forecast') return 'Watch';
    if (series.readiness === 'forecast_only') return 'Upcoming';
    if (series.readiness === 'evidence_needed') return 'Missing value link';
    if (series.varianceLabel.includes('better')) return 'Ahead of forecast';
    return 'On track';
  }

  protected benefitMovement(series: BenefitTrendSeries) {
    const finalValue = series.actualFinalValue ?? series.forecastFinalValue;
    const label = series.actualFinalValue === undefined ? 'Forecast path' : 'Actual path';
    return `${label}: ${this.formatValue(series.baselineValue, series.unitOfMeasure)} baseline to ${this.formatValue(finalValue, series.unitOfMeasure)}`;
  }

  protected trendNarrative(series: BenefitTrendSeries) {
    if (series.actualFinalValue === undefined) {
      return 'Forecast remains separate until measured or review-backed actual evidence is added.';
    }
    return `Actual final value is ${this.formatValue(series.actualFinalValue, series.unitOfMeasure)} against a ${this.formatValue(series.forecastFinalValue, series.unitOfMeasure)} forecast.`;
  }

  protected trendInterpretation(series: BenefitTrendSeries) {
    if (series.readiness === 'forecast_only') {
      return `${series.metricLabel} has upcoming roadmap value associated with the Forecast path. Forecast influence, not confirmed causation.`;
    }
    if (series.readiness === 'behind_forecast') {
      return `${series.metricLabel} has actual / observed movement but trails the Forecast path; leaders may need the Value Item recovery story.`;
    }
    if (series.readiness === 'ready_to_brief') {
      return `${series.metricLabel} has actual / observed movement associated with recent Value Items; the source system owns the operational metric.`;
    }
    if (series.readiness === 'evidence_needed') {
      return `${series.metricLabel} needs clearer roadmap value association before it headlines an executive brief.`;
    }
    return `${series.metricLabel} has emerging movement associated with recent Value Items and should stay on watch until confirmed.`;
  }

  protected evidenceNarrative(series: BenefitTrendSeries) {
    const labels: Record<BenefitTrendSeries['evidencePosture'], string> = {
      validated_actuals:
        'Actual points are backed by validated or realized proof points with source-labeled proof.',
      measured_actuals:
        'Measured Actual/Observed values are present; keep attribution caveats visible when briefing.',
      evidence_emerging:
        'Actual source proof is emerging, but the proof package still needs review strength.',
      forecast_only:
        'No actual line is shown because usable measured or review-backed source proof is not present yet.',
      evidence_gap:
        'The proof trail is incomplete; keep the movement out of claimed Actual/Observed value.',
    };
    return labels[series.evidencePosture];
  }

  protected proofMarkerSummary(series: BenefitTrendSeries) {
    const actualCount = series.points.filter((point) => point.actualValue !== undefined).length;
    const forecastCount = series.points.length - actualCount;
    if (!actualCount) {
      return `${forecastCount} forecast marker${forecastCount === 1 ? '' : 's'}`;
    }
    if (!forecastCount) {
      return `${actualCount} proof marker${actualCount === 1 ? '' : 's'}`;
    }
    return `${actualCount} proof / ${forecastCount} forecast`;
  }

  protected pointStateLabel(point: BenefitTrendPoint) {
    if (point.actualValue === undefined) return 'Upcoming';
    if (point.readiness === 'behind_forecast') return 'Watch';
    if (point.readiness === 'ready_to_brief') return 'Delivered';
    return 'Delivered';
  }

  protected pointQuery(point: BenefitTrendPoint) {
    return {
      valueItemIds: point.valueItemIds.join(','),
      initiativeIds: point.initiativeIds.join(','),
      evidenceSignalIds: point.evidenceSignalIds.join(','),
      focusSource: 'metric-trends',
    };
  }

  protected seriesTimelineQuery(series: BenefitTrendSeries) {
    return {
      preset: 'value_focus',
      programIds: series.programId,
      initiativeIds: series.initiativeIds.join(','),
      valueItemIds: series.valueItemIds.join(','),
      focusSource: 'metric-trends',
    };
  }

  protected seriesValueItemsQuery(series: BenefitTrendSeries) {
    return {
      programIds: series.programId,
      initiativeIds: series.initiativeIds.join(','),
      valueItemIds: series.valueItemIds.join(','),
      focusSource: 'metric-trends',
    };
  }

  protected seriesProofTrailQuery(series: BenefitTrendSeries) {
    const evidenceSignalIds = [
      ...new Set(series.points.flatMap((point) => point.evidenceSignalIds)),
    ].join(',');
    return {
      valueItemIds: series.valueItemIds.join(','),
      initiativeIds: series.initiativeIds.join(','),
      evidenceSignalIds,
      focusSource: 'metric-trends',
    };
  }

  protected seriesBriefingReadinessQuery(series: BenefitTrendSeries) {
    return {
      programIds: series.programId,
      initiativeIds: series.initiativeIds.join(','),
      valueItemIds: series.valueItemIds.join(','),
      kpiId: series.kpiId,
      focusSource: 'metric-trends',
    };
  }

  protected trendChartTitleId(series: BenefitTrendSeries) {
    return `trend-chart-title-${this.slugLabel(`${series.programId}-${series.metricLabel}`)}`;
  }

  protected trendChartDescriptionId(series: BenefitTrendSeries) {
    return `trend-chart-desc-${this.slugLabel(`${series.programId}-${series.metricLabel}`)}`;
  }

  protected trendChartAccessibleTitle(series: BenefitTrendSeries) {
    return `Metric trend chart for ${series.metricLabel}`;
  }

  protected trendChartAccessibleDescription(series: BenefitTrendSeries) {
    return [
      this.sourceCaveat(series),
      this.actualMarkerSummary(series),
      this.forecastMarkerSummary(series),
      this.valuePointSummary(series),
      'Forecast influence, not confirmed causation.',
    ]
      .filter(Boolean)
      .join(' ');
  }

  protected markerLabel(point: BenefitTrendPoint) {
    const posture = point.actualValue === undefined ? point.forecastLabel : point.actualLabel;
    return `${point.period}: ${point.label}. ${posture ?? 'Forecast point'}. ${this.pointCaveatLabel(point)}`;
  }

  protected currentTrendPath() {
    if (this.presentationMode()) return '/presentation/benefits/trends';
    if (this.captureMode()) return '/capture/benefits/trends';
    return '/benefits/trends';
  }

  private applyQueryState(params: ParamMap) {
    if (this.cleanMode()) return;
    const filter = params.get('filter');
    const sort = params.get('sort');
    const view = params.get('view');
    const search = params.get('q')?.trim() ?? '';

    if (this.isTrendFilter(filter)) this.activeFilter.set(filter);
    if (this.isTrendSort(sort)) this.activeSort.set(sort);
    if (this.isTrendViewMode(view)) this.viewMode.set(view);
    if (search) this.searchTerm.set(search);
  }

  private syncWorkingQueryState() {
    if (this.cleanMode()) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        filter: this.activeFilter() === 'all' ? null : this.activeFilter(),
        q: this.searchTerm().trim() || null,
        sort: this.activeSort() === 'program_order' ? null : this.activeSort(),
        view: this.viewMode() === 'program' ? null : this.viewMode(),
      },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  private isTrendFilter(value: string | null | undefined): value is TrendFilter {
    return (
      value === 'all' ||
      value === 'watch' ||
      value === 'ready_to_brief' ||
      value === 'validating' ||
      value === 'behind_forecast' ||
      value === 'forecast_only' ||
      value === 'evidence_needed'
    );
  }

  private isTrendSort(value: string | null | undefined): value is TrendSort {
    return (
      value === 'highest_variance' ||
      value === 'ready_to_brief' ||
      value === 'evidence_gaps' ||
      value === 'actual_improvement' ||
      value === 'program_order'
    );
  }

  private isTrendViewMode(value: string | null | undefined): value is TrendViewMode {
    return value === 'program' || value === 'attention';
  }

  private matchesFilter(series: BenefitTrendSeries, filter: TrendFilter) {
    if (filter === 'all') return true;
    if (filter === 'watch') {
      return series.readiness === 'validating' || series.readiness === 'behind_forecast';
    }
    if (filter === 'evidence_needed') {
      return series.readiness === 'evidence_needed' || series.evidencePosture === 'evidence_gap';
    }
    return series.readiness === filter;
  }

  private countFilter(series: BenefitTrendSeries[], filter: TrendFilter) {
    return series.filter((item) => this.matchesFilter(item, filter)).length;
  }

  private actualPointValueItemCount(series: BenefitTrendSeries[]) {
    return this.unique(
      series.flatMap((item) =>
        item.points
          .filter((point) => point.actualValue !== undefined)
          .flatMap((point) => point.valueItemIds),
      ),
    ).length;
  }

  private forecastPointValueItemCount(series: BenefitTrendSeries[]) {
    return this.unique(
      series.flatMap((item) =>
        item.points
          .filter((point) => point.actualValue === undefined)
          .flatMap((point) => point.valueItemIds),
      ),
    ).length;
  }

  private attentionProgramCount(series: BenefitTrendSeries[]) {
    return this.unique(
      series.filter((item) => this.isAttentionTrend(item)).map((item) => item.programId),
    ).length;
  }

  private isAttentionTrend(series: BenefitTrendSeries) {
    return (
      series.readiness === 'behind_forecast' ||
      series.readiness === 'forecast_only' ||
      series.readiness === 'evidence_needed' ||
      series.evidencePosture === 'forecast_only' ||
      series.evidencePosture === 'evidence_gap'
    );
  }

  private trendSearchDocument(series: BenefitTrendSeries): LocalSearchDocument {
    return {
      title: series.metricLabel,
      fields: [
        { role: 'metadata', value: series.programName },
        { role: 'metadata', value: series.varianceLabel },
        { role: 'metadata', value: this.varianceStateLabel(series) },
        { role: 'metadata', value: this.benefitMovement(series) },
        { role: 'metadata', value: this.trustLabel(series) },
        { role: 'metadata', value: this.evidenceLabel(series) },
        { role: 'metadata', value: this.readinessLabel(series.readiness) },
        { role: 'metadata', value: series.evidencePosture },
        { role: 'metadata', value: series.trustReasons },
        { role: 'metadata', value: series.evidenceSummary?.sourceSystems },
        { role: 'metadata', value: series.evidenceSummary?.missingEvidenceReason },
        { role: 'metadata', value: series.evidenceSummary?.lastEvidenceDate },
        { role: 'metadata', value: series.valueCategoryNames },
        { role: 'metadata', value: series.valueSubTypeNames },
        { role: 'metadata', value: series.kpiNames },
        { role: 'metadata', value: series.initiativeIds },
        { role: 'metadata', value: series.valueItemIds },
        { role: 'metadata', value: series.operatingReview?.varianceReason },
        { role: 'metadata', value: series.operatingReview?.currentMovement },
        { role: 'metadata', value: series.operatingReview?.forecastActualPosture },
        { role: 'metadata', value: series.operatingReview?.varianceExplanation },
        { role: 'metadata', value: series.operatingReview?.decisionImplication },
        { role: 'metadata', value: series.operatingReview?.nextProofStep },
        {
          role: 'metadata',
          value: series.operatingReview?.supportingProofPoints.flatMap((point) => [
            point.valueItemTitle,
            point.initiativeName,
            point.evidenceSourceLabels,
            point.readiness,
          ]),
        },
        { role: 'metadata', value: this.trendSourceSystemAliases(series) },
        { role: 'metadata', value: this.trendManufacturingDomainText(series) },
        { role: 'body', value: this.varianceExplanation(series) },
        { role: 'body', value: this.decisionImplication(series) },
        { role: 'body', value: this.nextProofStep(series) },
        { role: 'body', value: this.trendInterpretation(series) },
        { role: 'body', value: this.evidenceNarrative(series) },
        { role: 'body', value: this.initiativeContextLabel(series) },
        { role: 'body', value: this.sourceCaveat(series) },
        {
          role: 'body',
          value: series.points.flatMap((point) => [
            point.period,
            point.label,
            point.forecastLabel,
            point.actualLabel,
            this.pointAssociationLabel(series, point),
            this.pointCaveatLabel(point),
            this.pointPathLabel(point),
            this.pointStateLabel(point),
            point.valueItemIds,
            point.valueItemTitles,
            point.initiativeIds,
            point.evidenceSignalIds,
            point.evidenceSourceLabels,
          ]),
        },
      ],
    };
  }

  private trendSourceSystemAliases(series: BenefitTrendSeries) {
    return (series.evidenceSummary?.sourceSystems ?? [])
      .flatMap((source) => [source, this.sourceSystemAlias(source)])
      .join(' ');
  }

  private trendManufacturingDomainText(series: BenefitTrendSeries) {
    const baseText = [
      series.metricLabel,
      series.programName,
      series.points.map((point) => point.label).join(' '),
    ].join(' ');
    return [baseText, this.contextualManufacturingSearchText(baseText)].join(' ');
  }

  private seriesInitiativeNames(series: BenefitTrendSeries) {
    return this.unique(
      (series.operatingReview?.supportingProofPoints ?? [])
        .map((point) => point.initiativeName)
        .filter((name): name is string => Boolean(name?.trim())),
    );
  }

  private sourceSystemAlias(sourceSystem: string) {
    const text = normalizeSearchText(sourceSystem);
    if (/\b(erp|mrp|procurement|supplier|inventory|spares)\b/.test(text)) {
      return 'ERP MRP Supplier Portal Inventory/Spares System procurement inventory spares material readiness source proof';
    }
    if (/\b(finance|financial)\b/.test(text)) {
      return 'Finance Validation finance financial planning forecast actual source proof';
    }
    if (/\b(mes|operations|completion|wip|production)\b/.test(text)) {
      return 'MES work release production control completion WIP source proof';
    }
    if (/\b(qms|quality|mrb|inspection)\b/.test(text)) {
      return 'QMS MRB System Quality Inspection MRB quality nonconformance source proof';
    }
    if (/\b(mro|crm|service|field|aog|support desk)\b/.test(text)) {
      return 'AOG Support Desk MRO field service product support return-to-service response source proof';
    }
    if (/\b(plm|engineering|digital thread)\b/.test(text)) {
      return 'PLM MES engineering change digital thread source proof';
    }
    if (/\b(iot|cmms|maintenance|machine|telemetry|oee)\b/.test(text)) {
      return 'Machine Telemetry Maintenance Work Order System CMMS OEE downtime source proof';
    }
    return 'source proof evidence validation';
  }

  private contextualManufacturingSearchText(value: string) {
    const text = normalizeSearchText(value);
    const aliases: string[] = [];
    if (/\b(material|supplier|shortage|inventory|procurement|asn)\b/.test(text)) {
      aliases.push(
        'manufacturing material readiness supply chain ERP MRP procurement supplier portal shortage review',
      );
    }
    if (/\b(mrb|bfe)\b/.test(text)) {
      aliases.push(
        'MRB BFE material review board buyer furnished equipment quality disposition working capital',
      );
    }
    if (/\b(final assembly|assembly|aircraft delivery|delivery)\b/.test(text)) {
      aliases.push('manufacturing final assembly line aircraft delivery release readiness');
    }
    if (/\b(production|completion|wip|line|schedule|closeout|release)\b/.test(text)) {
      aliases.push('MES work release production control completion source proof');
    }
    if (/\b(quality|inspection|fpy|nonconformance|rework|scrap)\b/.test(text)) {
      aliases.push('QMS MRB quality inspection nonconformance first pass yield FPY');
    }
    if (/\b(aog|mro|service|field|customer|repair)\b/.test(text)) {
      aliases.push('AOG Support Desk MRO field service product support return-to-service response');
    }
    if (/\b(machine|asset|tool|oee|downtime|maintenance|iot)\b/.test(text)) {
      aliases.push('Machine Telemetry Maintenance Work Order System CMMS OEE downtime');
    }
    return aliases.join(' ');
  }

  private isServiceReadinessTrend(series: BenefitTrendSeries) {
    const text = normalizeSearchText(
      [
        series.metricLabel,
        series.programName,
        series.valueCategoryNames,
        series.valueSubTypeNames,
        series.kpiNames,
        series.evidenceSummary?.sourceSystems,
        series.points.flatMap((point) => [
          point.label,
          point.valueItemTitles,
          point.evidenceSourceLabels,
        ]),
        series.operatingReview?.supportingProofPoints.flatMap((point) => [
          point.valueItemTitle,
          point.initiativeName,
          point.evidenceSourceLabels,
        ]),
      ]
        .flat(3)
        .filter(Boolean)
        .join(' '),
    );
    return /\b(aog|aircraft on ground|mro|return to service|return-to-service|field service|field response|product support|customer support|support desk|fleet readiness|service readiness|spares recovery)\b/.test(
      text,
    );
  }

  private isMaterialReadinessTrend(series: BenefitTrendSeries) {
    const text = normalizeSearchText(
      [
        series.metricLabel,
        series.programName,
        series.valueCategoryNames,
        series.valueSubTypeNames,
        series.kpiNames,
        series.evidenceSummary?.sourceSystems,
        series.points.flatMap((point) => [
          point.label,
          point.valueItemTitles,
          point.evidenceSourceLabels,
        ]),
        series.operatingReview?.supportingProofPoints.flatMap((point) => [
          point.valueItemTitle,
          point.initiativeName,
          point.evidenceSourceLabels,
        ]),
      ]
        .flat(3)
        .filter(Boolean)
        .join(' '),
    );
    return /\b(material readiness|material|supplier|shortage|inventory|spare parts|spares|kit readiness|kitting|asn|purchase order|part availability|parts availability|stockout|dock to stock|dock-to-stock|supplier commitment|supplier slip|buyer recovery|expedite|expediting|replenishment)\b/.test(
      text,
    );
  }

  private isMachineReadinessTrend(series: BenefitTrendSeries) {
    const text = normalizeSearchText(
      [
        series.metricLabel,
        series.programName,
        series.valueCategoryNames,
        series.valueSubTypeNames,
        series.kpiNames,
        series.evidenceSummary?.sourceSystems,
        series.points.flatMap((point) => [
          point.label,
          point.valueItemTitles,
          point.evidenceSourceLabels,
        ]),
        series.operatingReview?.supportingProofPoints.flatMap((point) => [
          point.valueItemTitle,
          point.initiativeName,
          point.evidenceSourceLabels,
        ]),
      ]
        .flat(3)
        .filter(Boolean)
        .join(' '),
    );
    return /\b(factory machine|machine readiness|machine|equipment|critical asset|critical assets|oee|downtime|cmms|machine telemetry|maintenance work order|predictive maintenance|mtbf|mttr|capacity constraint|capacity constraints|asset health)\b/.test(
      text,
    );
  }

  private sortSeries(series: BenefitTrendSeries[]) {
    return [...series].sort((a, b) => this.compareSeries(a, b));
  }

  private compareGroups(a: TrendProgramGroup, b: TrendProgramGroup) {
    if (this.activeSort() === 'program_order') {
      return a.programName.localeCompare(b.programName);
    }
    const aScore = Math.max(...a.series.map((series) => this.sortScore(series)), 0);
    const bScore = Math.max(...b.series.map((series) => this.sortScore(series)), 0);
    return bScore - aScore || a.programName.localeCompare(b.programName);
  }

  private compareSeries(a: BenefitTrendSeries, b: BenefitTrendSeries) {
    if (this.activeSort() === 'program_order') {
      return this.seriesOrderKey(a).localeCompare(this.seriesOrderKey(b));
    }
    const scoreDelta = this.sortScore(b) - this.sortScore(a);
    return scoreDelta || this.seriesOrderKey(a).localeCompare(this.seriesOrderKey(b));
  }

  private sortScore(series: BenefitTrendSeries) {
    const readinessRank: Record<BenefitTrendReadiness, number> = {
      ready_to_brief: 5,
      validating: 3,
      behind_forecast: 2,
      forecast_only: 1,
      evidence_needed: 0,
    };
    switch (this.activeSort()) {
      case 'highest_variance':
        return this.varianceDistance(series);
      case 'ready_to_brief':
        return (
          readinessRank[series.readiness] +
          (series.evidencePosture === 'validated_actuals' ? 0.5 : 0)
        );
      case 'evidence_gaps':
        return series.evidencePosture === 'evidence_gap' || series.readiness === 'evidence_needed'
          ? 3
          : series.evidencePosture === 'forecast_only' || series.readiness === 'forecast_only'
            ? 2
            : series.evidencePosture === 'evidence_emerging'
              ? 1
              : 0;
      case 'actual_improvement':
        return this.improvementScore(series);
      case 'program_order':
        return 0;
    }
  }

  private seriesOrderKey(series: BenefitTrendSeries) {
    return `${series.programName} ${series.metricLabel} ${series.id}`;
  }

  private buildLocalRollup(series: BenefitTrendSeries[]): BenefitTrendPortfolioRollup {
    const improvements = series
      .map((item) => ({ series: item, score: this.improvementScore(item) }))
      .filter((item) => item.score > 0);
    const programScores = new Map<string, { programName: string; score: number; count: number }>();
    for (const row of improvements) {
      const current = programScores.get(row.series.programId) ?? {
        programName: row.series.programName,
        score: 0,
        count: 0,
      };
      current.score += row.score;
      current.count += 1;
      programScores.set(row.series.programId, current);
    }
    const strongest = [...programScores.entries()]
      .map(([programId, row]) => ({
        programId,
        programName: row.programName,
        score: row.score / Math.max(row.count, 1),
      }))
      .sort((a, b) => b.score - a.score || a.programName.localeCompare(b.programName))[0];
    const largestVariance = series
      .filter((item) => item.actualFinalValue !== undefined)
      .map((item) => ({ series: item, score: this.varianceDistance(item) }))
      .sort(
        (a, b) =>
          b.score - a.score ||
          this.seriesOrderKey(a.series).localeCompare(this.seriesOrderKey(b.series)),
      )[0]?.series;

    return {
      totalSeries: series.length,
      benefitsImproving: improvements.length,
      behindForecast: series.filter((item) => item.readiness === 'behind_forecast').length,
      actualsValidated: series.filter((item) => item.evidencePosture === 'validated_actuals')
        .length,
      evidenceGaps: series.filter((item) =>
        ['evidence_gap', 'forecast_only'].includes(item.evidencePosture),
      ).length,
      forecastOnlyCount: series.filter((item) => item.readiness === 'forecast_only').length,
      readyToBriefCount: series.filter((item) => item.readiness === 'ready_to_brief').length,
      validatingCount: series.filter((item) => item.readiness === 'validating').length,
      programBreakdown: this.rollupBreakdown(series, (item) => [
        { id: item.programId, label: item.programName },
      ]),
      categoryBreakdown: this.rollupBreakdown(series, (item) =>
        this.rollupKeys(
          item.valueCategoryIds?.length ? item.valueCategoryIds : ['uncategorized'],
          item.valueCategoryNames?.length ? item.valueCategoryNames : ['Uncategorized'],
        ),
      ),
      measureRollups: this.measureRollups(series),
      strongestImprovingProgram: strongest
        ? {
            programId: strongest.programId,
            programName: strongest.programName,
            improvementLabel: `${Math.round(strongest.score * 1000) / 10}% improvement from baseline`,
          }
        : undefined,
      largestVariance: largestVariance
        ? {
            seriesId: largestVariance.id,
            metricLabel: largestVariance.metricLabel,
            programName: largestVariance.programName,
            varianceLabel: largestVariance.varianceLabel,
          }
        : undefined,
    };
  }

  private rollupBreakdown(
    series: BenefitTrendSeries[],
    keysFor: (series: BenefitTrendSeries) => Array<{ id: string; label: string }>,
  ): BenefitTrendRollupBreakdown[] {
    const groups = new Map<string, { id: string; label: string; series: BenefitTrendSeries[] }>();
    for (const item of series) {
      const seenForSeries = new Set<string>();
      for (const key of keysFor(item)) {
        if (!key.id || seenForSeries.has(key.id)) continue;
        seenForSeries.add(key.id);
        const current = groups.get(key.id) ?? { id: key.id, label: key.label, series: [] };
        current.series.push(item);
        groups.set(key.id, current);
      }
    }
    return [...groups.values()]
      .map((group) => this.rollupBreakdownFor(group.id, group.label, group.series))
      .sort(
        (a, b) =>
          b.actualPointCount - a.actualPointCount ||
          b.sourceValueItemCount - a.sourceValueItemCount ||
          a.label.localeCompare(b.label),
      );
  }

  private measureRollups(series: BenefitTrendSeries[]): BenefitTrendMeasureRollup[] {
    const groups = new Map<
      string,
      {
        id: string;
        label: string;
        measureId?: string;
        kpiId?: string;
        unitOfMeasure?: BenefitTrendSeries['unitOfMeasure'];
        series: BenefitTrendSeries[];
      }
    >();
    for (const item of series) {
      const id = item.measureId ?? item.kpiId ?? this.slugLabel(item.metricLabel);
      const label = item.kpiNames?.[0]
        ? `${item.metricLabel} (${item.kpiNames[0]})`
        : item.metricLabel;
      const current = groups.get(id) ?? {
        id,
        label,
        measureId: item.measureId,
        kpiId: item.kpiId,
        unitOfMeasure: item.unitOfMeasure,
        series: [],
      };
      current.series.push(item);
      groups.set(id, current);
    }
    return [...groups.values()]
      .map((group) => ({
        ...this.rollupBreakdownFor(group.id, group.label, group.series),
        measureId: group.measureId,
        kpiId: group.kpiId,
        unitOfMeasure: group.unitOfMeasure,
      }))
      .sort(
        (a, b) =>
          b.actualPointCount - a.actualPointCount ||
          b.sourceValueItemCount - a.sourceValueItemCount ||
          a.label.localeCompare(b.label),
      );
  }

  private rollupBreakdownFor(
    id: string,
    label: string,
    series: BenefitTrendSeries[],
  ): BenefitTrendRollupBreakdown {
    return {
      id,
      label,
      totalSeries: series.length,
      sourceValueItemCount: this.unique(series.flatMap((item) => item.valueItemIds)).length,
      actualPointCount: series.reduce(
        (total, item) =>
          total + item.points.filter((point) => point.actualValue !== undefined).length,
        0,
      ),
      forecastPointCount: series.reduce(
        (total, item) =>
          total + item.points.filter((point) => point.actualValue === undefined).length,
        0,
      ),
      readyToBriefCount: series.filter((item) => item.readiness === 'ready_to_brief').length,
      behindForecast: series.filter((item) => item.readiness === 'behind_forecast').length,
      evidenceGaps: series.filter((item) =>
        ['evidence_gap', 'forecast_only'].includes(item.evidencePosture),
      ).length,
      benefitsImproving: series.filter((item) => this.improvementScore(item) > 0).length,
    };
  }

  private rollupKeys(ids: string[], labels: string[]) {
    return ids.map((id, index) => ({
      id,
      label: labels[index] ?? this.humanizeId(id),
    }));
  }

  private varianceDistance(series: BenefitTrendSeries) {
    if (series.actualFinalValue === undefined) return -1;
    return Math.abs(series.actualFinalValue - series.forecastFinalValue);
  }

  private improvementScore(series: BenefitTrendSeries) {
    if (series.actualFinalValue === undefined || series.baselineValue === 0) return 0;
    const delta =
      series.valueDirection === 'decrease'
        ? series.baselineValue - series.actualFinalValue
        : series.actualFinalValue - series.baselineValue;
    return delta / Math.abs(series.baselineValue);
  }

  private unique(values: string[]) {
    return [...new Set(values.filter(Boolean))];
  }

  private slugLabel(value: string) {
    return value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  private humanizeId(value: string) {
    return value
      .replace(/^(cat|sub|kpi|indicator|outcome)-/, '')
      .split('-')
      .filter(Boolean)
      .map((word) => `${word[0]?.toUpperCase() ?? ''}${word.slice(1)}`)
      .join(' ');
  }

  private linePath(
    series: BenefitTrendSeries,
    valueFor: (point: BenefitTrendPoint) => number | undefined,
  ) {
    const points = series.points
      .map((point, index) => {
        const value = valueFor(point);
        return value === undefined
          ? undefined
          : { x: this.svgX(series, index), y: this.svgY(series, value) };
      })
      .filter((point): point is { x: number; y: number } => Boolean(point));
    return points
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
      .join(' ');
  }

  private svgX(series: BenefitTrendSeries, index: number) {
    if (series.points.length <= 1) return 320;
    return 50 + (index / (series.points.length - 1)) * 540;
  }

  private svgY(series: BenefitTrendSeries, value: number) {
    const range = this.chartRange(series);
    const span = range.max - range.min || 1;
    return 172 - ((value - range.min) / span) * 132;
  }

  private chartRange(series: BenefitTrendSeries): TrendRange {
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

  private lastActualPoint(series: BenefitTrendSeries) {
    for (let index = series.points.length - 1; index >= 0; index -= 1) {
      const point = series.points[index];
      if (point.actualValue !== undefined) {
        return { index, point };
      }
    }
    return undefined;
  }

  private clampSvgLabelY(value: number) {
    return Math.max(24, Math.min(188, value));
  }
}
