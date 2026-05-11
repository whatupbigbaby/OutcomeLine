export type ExecutiveReviewSurface = 'timeline' | 'dashboard' | 'benefits' | 'initiatives';

export type ExecutiveReviewPresetId =
  | 'quarterly-operating-review'
  | 'manufacturing-readiness-review'
  | 'material-constraint-review'
  | 'aog-product-support-review'
  | 'evidence-gap-review';

export type ExecutiveReviewPreset = {
  id: ExecutiveReviewPresetId;
  label: string;
  description: string;
  queryParams: Record<string, string>;
};

type PresetDefinition = {
  id: ExecutiveReviewPresetId;
  label: string;
  description: string;
  queryParamsBySurface: Record<ExecutiveReviewSurface, Record<string, string>>;
};

const PRESET_DEFINITIONS: PresetDefinition[] = [
  {
    id: 'quarterly-operating-review',
    label: 'Quarterly Operating Review',
    description: 'Near-term value, sponsor attention, and ready-to-brief stories for the operating review.',
    queryParamsBySurface: {
      timeline: {
        preset: 'value_focus',
        view: 'quarter',
        zoomLevel: 'quarter',
        recentWindowDays: '120',
        upcomingWindowDays: '120',
      },
      dashboard: {
        preset: 'value_focus',
        view: 'quarter',
        confidence: 'medium',
        recentWindowDays: '120',
        upcomingWindowDays: '120',
      },
      benefits: {},
      initiatives: {
        timing: 'current',
        dueThisQuarter: '1',
        sort: 'attentionPriority',
      },
    },
  },
  {
    id: 'manufacturing-readiness-review',
    label: 'Manufacturing Readiness Review',
    description: 'Build, release, and engineering-readiness value stories that need leadership visibility.',
    queryParamsBySurface: {
      timeline: {
        preset: 'value_focus',
        view: 'year',
        impactScore: '5',
        confidence: 'medium',
      },
      dashboard: {
        preset: 'value_focus',
        view: 'year',
        impactScore: '5',
        confidence: 'medium',
      },
      benefits: {
        search: 'manufacturing readiness engineering release build',
      },
      initiatives: {
        domain: 'engineeringRelease',
        engineeringReadiness: '1',
        sort: 'readinessPriority',
      },
    },
  },
  {
    id: 'material-constraint-review',
    label: 'Material Constraint Review',
    description: 'Supplier, shortage, kit-readiness, and inventory-exposure value stories for constraint review.',
    queryParamsBySurface: {
      timeline: {
        preset: 'upcoming',
        view: 'year',
        impactScore: '5',
        confidence: 'medium',
      },
      dashboard: {
        preset: 'upcoming',
        view: 'year',
        impactScore: '5',
        confidence: 'medium',
      },
      benefits: {
        search: 'material supplier shortage inventory spares',
      },
      initiatives: {
        domain: 'materialReadiness',
        materialReadiness: '1',
        sort: 'attentionPriority',
      },
    },
  },
  {
    id: 'aog-product-support-review',
    label: 'AOG / Product Support Review',
    description: 'Service, MRO, field-support, and return-to-service value stories for urgent recovery review.',
    queryParamsBySurface: {
      timeline: {
        preset: 'value_focus',
        view: 'year',
        impactScore: '5',
        confidence: 'medium',
      },
      dashboard: {
        preset: 'value_focus',
        view: 'year',
        impactScore: '5',
        confidence: 'medium',
      },
      benefits: {
        search: 'AOG service MRO field support return to service',
      },
      initiatives: {
        domain: 'serviceReadiness',
        sort: 'attentionPriority',
      },
    },
  },
  {
    id: 'evidence-gap-review',
    label: 'Evidence Gap Review',
    description: 'Stories that should stay Upcoming or Missing value link until proof is attached.',
    queryParamsBySurface: {
      timeline: {
        preset: 'value_focus',
        view: 'year',
        confidence: 'low',
      },
      dashboard: {
        preset: 'value_focus',
        view: 'year',
        confidence: 'low',
      },
      benefits: {
        search: 'needs evidence validation forecast',
      },
      initiatives: {
        readiness: 'needsEvidence',
        evidenceNeeded: '1',
        sort: 'readinessPriority',
      },
    },
  },
];

export function executiveReviewPresetsFor(surface: ExecutiveReviewSurface): ExecutiveReviewPreset[] {
  return PRESET_DEFINITIONS.map((preset) => ({
    id: preset.id,
    label: preset.label,
    description: preset.description,
    queryParams: withPresetId(preset.id, preset.queryParamsBySurface[surface]),
  }));
}

export function executiveReviewPresetFor(
  surface: ExecutiveReviewSurface,
  id: string | null | undefined,
): ExecutiveReviewPreset | undefined {
  return executiveReviewPresetsFor(surface).find((preset) => preset.id === id);
}

export function executiveReviewSurfaceForUrl(url: string): ExecutiveReviewSurface | null {
  const path = url.split('?')[0]?.split('#')[0] ?? url;
  if (path === '/timeline') return 'timeline';
  if (path === '/dashboard' || path === '/dashboard/executive' || path === '/executive-scorecard') {
    return 'dashboard';
  }
  if (path === '/benefits') return 'benefits';
  if (path === '/initiatives') return 'initiatives';
  return null;
}

export function targetPathForExecutiveReviewSurface(surface: ExecutiveReviewSurface) {
  return {
    timeline: '/timeline',
    dashboard: '/dashboard',
    benefits: '/benefits',
    initiatives: '/initiatives',
  }[surface];
}

function withPresetId(id: ExecutiveReviewPresetId, queryParams: Record<string, string>) {
  return {
    executiveReview: id,
    ...queryParams,
  };
}
