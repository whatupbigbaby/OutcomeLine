import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import type {
  BusinessArea,
  IncrementalValueItem,
  Initiative,
  Kpi,
  Program,
} from '@value-trak/types';
import { ValueTrakApi } from '../core/api.service';
import { briefingEmptyState, briefingEmptyStateDescription } from '../core/briefing-empty-states';
import {
  buildKpiContributionRows,
  type KpiContributionPath,
  type KpiContributionRow,
  type KpiValueTiming,
} from './kpi-contribution-mapping';

type TimingFilter = 'all' | KpiValueTiming;

@Component({
  selector: 'ivt-kpi-contribution-map',
  imports: [FormsModule, RouterLink],
  templateUrl: './kpi-contribution-map.component.html',
  styleUrl: './kpi-contribution-map.component.css',
})
export class KpiContributionMapComponent {
  private readonly api = inject(ValueTrakApi);
  protected readonly briefingEmptyState = briefingEmptyState;
  protected readonly briefingEmptyStateDescription = briefingEmptyStateDescription;

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly kpis = signal<Kpi[]>([]);
  protected readonly programs = signal<Program[]>([]);
  protected readonly initiatives = signal<Initiative[]>([]);
  protected readonly valueItems = signal<IncrementalValueItem[]>([]);
  protected readonly businessAreas = signal<BusinessArea[]>([]);
  protected readonly selectedFamily = signal('all');
  protected readonly selectedTiming = signal<TimingFilter>('all');

  protected readonly rows = computed(() =>
    buildKpiContributionRows({
      kpis: this.kpis(),
      programs: this.programs(),
      initiatives: this.initiatives(),
      valueItems: this.valueItems(),
      businessAreas: this.businessAreas(),
    }),
  );

  protected readonly families = computed(() =>
    [
      ...new Set(
        this.rows()
          .filter((row) => row.valueItems.length)
          .map((row) => row.family),
      ),
    ].sort((a, b) => a.localeCompare(b)),
  );

  protected readonly filteredRows = computed(() =>
    this.rows().filter(
      (row) => row.valueItems.length && this.matchesFamily(row) && this.matchesTiming(row),
    ),
  );
  protected readonly unlinkedRows = computed(() =>
    this.rows()
      .filter((row) => !row.valueItems.length)
      .sort((a, b) => a.kpi.kpiName.localeCompare(b.kpi.kpiName)),
  );

  protected readonly summary = computed(() => {
    const rows = this.rows();
    const mapped = rows.filter((row) => row.valueItems.length);
    const programIds = new Set(mapped.flatMap((row) => row.programs.map((program) => program.id)));
    return {
      mappedKpis: mapped.length,
      linkedPrograms: programIds.size,
      recentValueItems: mapped.reduce((total, row) => total + row.recentValueItems.length, 0),
      upcomingValueItems: mapped.reduce((total, row) => total + row.upcomingValueItems.length, 0),
      hiddenKpis: rows.length - mapped.length,
    };
  });

  constructor() {
    this.load();
  }

  protected load() {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      kpis: this.api.kpis(),
      businessAreas: this.api.businessAreas(),
      programs: this.api.programs(),
      initiatives: this.api.initiatives(),
      valueItems: this.api.valueItems(),
    }).subscribe({
      next: ({ kpis, businessAreas, programs, initiatives, valueItems }) => {
        this.kpis.set(kpis);
        this.businessAreas.set(businessAreas);
        this.programs.set(programs);
        this.initiatives.set(initiatives);
        this.valueItems.set(valueItems);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('KPI contribution mapping is unavailable right now.');
        this.loading.set(false);
      },
    });
  }

  protected clearFilters() {
    this.selectedFamily.set('all');
    this.selectedTiming.set('all');
  }

  protected updateFamily(value: string) {
    this.selectedFamily.set(value || 'all');
  }

  protected updateTiming(value: string) {
    this.selectedTiming.set((value || 'all') as TimingFilter);
  }

  protected supportSummary(row: KpiContributionRow) {
    if (!row.valueItems.length) {
      return briefingEmptyState('kpiMetricNoRoadmapValue').title;
    }
    return [
      row.mix.validated && `${row.mix.validated} validated / ready`,
      row.mix.forecast && `${row.mix.forecast} forecast`,
      row.mix.needsEvidence && `${row.mix.needsEvidence} missing value link`,
    ]
      .filter(Boolean)
      .join(' / ');
  }

  protected sourceSystemCaveat(row: KpiContributionRow) {
    const sourceLabel = row.sourceSystemLabels.length
      ? `Source context: ${row.sourceSystemLabels.join(', ')}.`
      : 'Source context pending.';
    return `${sourceLabel} KPI / Metric remains source-owned; OutcomeLine maps roadmap value association only. No baseline, current value, target, ROI, or direct causation is claimed here.`;
  }

  protected trendInterpretation(row: KpiContributionRow) {
    if (row.recentValueItems.length && row.upcomingValueItems.length) {
      return 'Delivered Value Items show recent roadmap support, while upcoming Value Items remain forecast influence until source-owned movement is observed.';
    }
    if (row.recentValueItems.length) {
      return 'Recent Value Items are associated with this operational signal; use the source-system caveat when briefing movement.';
    }
    if (row.upcomingValueItems.length) {
      return 'Upcoming Value Items indicate expected influence only; do not present this as confirmed KPI movement.';
    }
    return briefingEmptyStateDescription('kpiMetricNoRoadmapValue');
  }

  protected valuePathContext(path: {
    programName?: string;
    initiativeName?: string;
    sourceSystemLabels?: string[];
  }) {
    const hierarchy = `${path.programName ?? 'Program link pending'} / ${path.initiativeName ?? 'Initiative link pending'}`;
    const source = path.sourceSystemLabels?.length
      ? `Source: ${path.sourceSystemLabels.slice(0, 2).join(', ')}`
      : 'Source context pending';
    return `${hierarchy}. ${source}.`;
  }

  protected hasMissingValueLinks(row: KpiContributionRow) {
    return row.mix.needsEvidence > 0;
  }

  protected missingValueLinkHandoff(row: KpiContributionRow) {
    if (!row.mix.needsEvidence) {
      return 'No missing value links are visible for this KPI / Metric card.';
    }
    const count = row.mix.needsEvidence;
    return `${count} Value Item${count === 1 ? '' : 's'} need source support before this KPI / Metric story is brief-ready.`;
  }

  protected unlinkedBriefingNeed(row: KpiContributionRow) {
    return `${row.kpi.kpiName}: ${briefingEmptyStateDescription('kpiMetricNoRoadmapValue')}`;
  }

  protected metricStatusLabel(row: KpiContributionRow) {
    if (row.recentValueItems.length && row.upcomingValueItems.length) return 'On track';
    if (row.upcomingValueItems.length) return 'Upcoming';
    if (row.recentValueItems.length) return 'Delivered';
    return 'Watch';
  }

  protected metricStatusTone(row: KpiContributionRow) {
    if (row.recentValueItems.length && row.upcomingValueItems.length) return 'on-track';
    if (row.upcomingValueItems.length) return 'upcoming';
    if (row.recentValueItems.length) return 'delivered';
    return 'watch';
  }

  protected timelineQuery(path: {
    programId?: string;
    initiativeId?: string;
    valueItemId: string;
  }) {
    return {
      preset: 'value_focus',
      programIds: path.programId,
      initiativeIds: path.initiativeId,
      valueItemIds: path.valueItemId,
      focusSource: 'kpi-mapping',
    };
  }

  protected summaryBriefingReadinessQuery() {
    return {
      governanceSource: 'kpi-mapping',
    };
  }

  protected briefingReadinessQuery(row: KpiContributionRow) {
    return stripKpiDrillbackQuery({
      governanceSource: 'kpi-mapping',
      kpiId: row.kpi.id,
      programIds: row.programs.map((program) => program.id).join(','),
      initiativeIds: row.initiatives.map((initiative) => initiative.id).join(','),
      valueItemIds: row.valueItems.map((item) => item.valueItemId).join(','),
    });
  }

  protected programContextQuery(row: KpiContributionRow, programId: string) {
    return stripKpiDrillbackQuery({
      programIds: programId,
      initiativeIds: row.initiatives.map((initiative) => initiative.id).join(','),
      valueItemIds: row.valueItems
        .filter((item) => item.programId === programId)
        .map((item) => item.valueItemId)
        .join(','),
      focusSource: 'kpi-mapping',
    });
  }

  protected initiativeContextQuery(row: KpiContributionRow, initiativeId: string) {
    return stripKpiDrillbackQuery({
      programIds: row.programs.map((program) => program.id).join(','),
      initiativeId,
      initiativeIds: initiativeId,
      valueItemIds: row.valueItems
        .filter((item) => item.initiativeId === initiativeId)
        .map((item) => item.valueItemId)
        .join(','),
      focusSource: 'kpi-mapping',
    });
  }

  protected pathProgramQuery(path: KpiContributionPath) {
    return stripKpiDrillbackQuery({
      programIds: path.programId,
      initiativeIds: path.initiativeId,
      valueItemIds: path.valueItemId,
      focusSource: 'kpi-mapping',
    });
  }

  protected pathInitiativeQuery(path: KpiContributionPath) {
    return stripKpiDrillbackQuery({
      programIds: path.programId,
      initiativeId: path.initiativeId,
      initiativeIds: path.initiativeId,
      valueItemIds: path.valueItemId,
      focusSource: 'kpi-mapping',
    });
  }

  private matchesFamily(row: KpiContributionRow) {
    const family = this.selectedFamily();
    return family === 'all' || row.family === family;
  }

  private matchesTiming(row: KpiContributionRow) {
    const timing = this.selectedTiming();
    if (timing === 'all') return true;
    return row.valueItems.some((item) => item.timing === timing);
  }
}

function stripKpiDrillbackQuery(
  query: Record<string, string | undefined>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(query).filter(([, value]) => Boolean(value)),
  ) as Record<string, string>;
}
