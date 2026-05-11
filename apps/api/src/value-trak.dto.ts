import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { EVIDENCE_SOURCE_SYSTEMS } from '@value-trak/types';
import type {
  BeneficiaryType,
  ConfidenceLevel,
  CreateInitiativeRequest,
  CreateProgramRequest,
  CreateRepairActionRequest,
  CreateSavedViewRequest,
  CreateValueItemFromTemplateRequest,
  CreateValueItemRequest,
  CreateValueTemplateCategoryRequest,
  CreateValueTemplateRequest,
  CreateValueTemplateSubtypeRequest,
  AddEvidenceSignalRequest,
  GenerateValueSuggestionsRequest,
  InitiativeStatus,
  InitiativeType,
  OutcomeContributionSuggestionInput,
  PatchContributionClaimReviewRequest,
  PatchEvidenceSignalRequest,
  ProgramStatus,
  QuantificationType,
  RecordRepairActionReviewRequest,
  RepairActionIssueType,
  RepairActionPriority,
  RepairActionScopeType,
  RepairActionStatus,
  SavedViewSurfaceType,
  UpdateInitiativeRequest,
  UpdateProgramRequest,
  UpdateRepairActionRequest,
  UpdateSavedViewRequest,
  UpdateValueItemRequest,
  UpdateValueTemplateCategoryRequest,
  UpdateValueTemplateRequest,
  UpdateValueTemplateSubtypeRequest,
  ValueStoryFilters,
} from '@value-trak/types';

const repairActionScopeTypes: RepairActionScopeType[] = [
  'value_item',
  'contribution_claim',
  'evidence_signal',
  'initiative',
  'program',
];

const repairActionIssueTypes: RepairActionIssueType[] = [
  'missing_evidence',
  'weak_evidence',
  'attribution_unclear',
  'forecast_needs_validation',
  'stale_review',
  'value_statement_unclear',
  'kpi_mapping_gap',
  'realization_status_unclear',
];

const repairActionStatuses: RepairActionStatus[] = [
  'open',
  'assigned',
  'in_review',
  'resolved',
  'reopened',
];

const repairActionPriorities: RepairActionPriority[] = [
  'low',
  'medium',
  'high',
  'executive_attention',
];

const contributionStatuses = [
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

const attributionStrengths = [
  'direct',
  'contributing',
  'enabling',
  'risk_reduction',
  'correlated_signal',
  'unknown',
];

const reviewCadences = [
  'weekly',
  'monthly',
  'quarterly',
  'program_gate',
  'ad_hoc',
];

const evidenceTypes = [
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

const sourceSystems = [...EVIDENCE_SOURCE_SYSTEMS];
const evidenceFreshness = ['current', 'stale', 'unknown'];

export class LoginDto {
  @ApiProperty({ example: 'jane.value@company.com' })
  @IsString()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ example: 'demo-password' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class CreateProgramDto implements CreateProgramRequest {
  @ApiProperty({ example: 'MRO and AOG Service Readiness' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({
    example:
      'Protect service readiness by making material, engineering, and support blockers visible earlier.',
  })
  @IsOptional()
  @IsString()
  objective?: string;

  @ApiPropertyOptional({
    example:
      'Coordinate service readiness, parts visibility, and urgent support improvements.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'ba-mro' })
  @IsString()
  @IsNotEmpty()
  businessAreaId!: string;

  @ApiPropertyOptional({ example: 'Dana Program' })
  @IsOptional()
  @IsString()
  ownerName?: string;

  @ApiPropertyOptional({ example: 'VP Service Operations' })
  @IsOptional()
  @IsString()
  sponsorName?: string;

  @ApiPropertyOptional({
    enum: ['planned', 'active', 'at_risk', 'completed', 'on_hold'],
    example: 'active',
  })
  @IsOptional()
  @IsIn(['planned', 'active', 'at_risk', 'completed', 'on_hold'])
  status?: ProgramStatus;

  @ApiPropertyOptional({ example: 'Service readiness' })
  @IsOptional()
  @IsString()
  strategicTheme?: string;

  @ApiProperty({ example: '2026-01-01' })
  @IsString()
  @IsNotEmpty()
  startDate!: string;

  @ApiProperty({ example: '2026-12-31' })
  @IsString()
  @IsNotEmpty()
  endDate!: string;
}

export class UpdateProgramDto implements UpdateProgramRequest {
  @ApiPropertyOptional({ example: 'MRO and AOG Service Readiness' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({
    example:
      'Protect service readiness by making material, engineering, and support blockers visible earlier.',
  })
  @IsOptional()
  @IsString()
  objective?: string;

  @ApiPropertyOptional({
    example:
      'Coordinate service readiness, parts visibility, and urgent support improvements.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'ba-mro' })
  @IsOptional()
  @IsString()
  businessAreaId?: string;

  @ApiPropertyOptional({ example: 'Dana Program' })
  @IsOptional()
  @IsString()
  ownerName?: string;

  @ApiPropertyOptional({ example: 'VP Service Operations' })
  @IsOptional()
  @IsString()
  sponsorName?: string;

  @ApiPropertyOptional({
    enum: ['planned', 'active', 'at_risk', 'completed', 'on_hold'],
  })
  @IsOptional()
  @IsIn(['planned', 'active', 'at_risk', 'completed', 'on_hold'])
  status?: ProgramStatus;

  @ApiPropertyOptional({ example: 'Service readiness' })
  @IsOptional()
  @IsString()
  strategicTheme?: string;

  @ApiPropertyOptional({ example: '2026-01-01' })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsString()
  endDate?: string;
}

export class CreateInitiativeDto implements CreateInitiativeRequest {
  @ApiProperty({ example: 'program-mro-readiness' })
  @IsString()
  @IsNotEmpty()
  programId!: string;

  @ApiPropertyOptional({ example: 'initiative-parts-visibility' })
  @IsOptional()
  @IsString()
  parentInitiativeId?: string | null;

  @ApiProperty({ example: 'Supplier and Parts Readiness' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiPropertyOptional({ example: 'Parts Visibility' })
  @IsOptional()
  @IsString()
  shortTitle?: string;

  @ApiPropertyOptional({
    example:
      'Unify shortage, supplier, and inventory signals for service planners.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    enum: ['project', 'enhancement', 'run_business', 'transformation', 'pilot'],
  })
  @IsIn(['project', 'enhancement', 'run_business', 'transformation', 'pilot'])
  initiativeType!: InitiativeType;

  @ApiProperty({
    enum: ['planned', 'in_progress', 'completed', 'on_hold', 'cancelled'],
  })
  @IsIn(['planned', 'in_progress', 'completed', 'on_hold', 'cancelled'])
  status!: InitiativeStatus;

  @ApiProperty({ example: 'ba-supply' })
  @IsString()
  @IsNotEmpty()
  businessAreaId!: string;

  @ApiPropertyOptional({ example: 'VP Supply Chain' })
  @IsOptional()
  @IsString()
  sponsorName?: string;

  @ApiPropertyOptional({ example: 'MRO planners and field support teams' })
  @IsOptional()
  @IsString()
  beneficiarySummary?: string;

  @ApiProperty({ example: '2026-02-01' })
  @IsString()
  @IsNotEmpty()
  startDate!: string;

  @ApiProperty({ example: '2026-10-31' })
  @IsString()
  @IsNotEmpty()
  endDate!: string;
}

export class UpdateInitiativeDto implements UpdateInitiativeRequest {
  @ApiPropertyOptional({ example: 'program-mro-readiness' })
  @IsOptional()
  @IsString()
  programId?: string;

  @ApiPropertyOptional({ example: 'initiative-parts-visibility' })
  @IsOptional()
  @IsString()
  parentInitiativeId?: string | null;

  @ApiPropertyOptional({ example: 'Supplier and Parts Readiness' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ example: 'Parts Visibility' })
  @IsOptional()
  @IsString()
  shortTitle?: string;

  @ApiPropertyOptional({
    example:
      'Unify shortage, supplier, and inventory signals for service planners.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    enum: ['project', 'enhancement', 'run_business', 'transformation', 'pilot'],
  })
  @IsOptional()
  @IsIn(['project', 'enhancement', 'run_business', 'transformation', 'pilot'])
  initiativeType?: InitiativeType;

  @ApiPropertyOptional({
    enum: ['planned', 'in_progress', 'completed', 'on_hold', 'cancelled'],
  })
  @IsOptional()
  @IsIn(['planned', 'in_progress', 'completed', 'on_hold', 'cancelled'])
  status?: InitiativeStatus;

  @ApiPropertyOptional({ example: 'ba-supply' })
  @IsOptional()
  @IsString()
  businessAreaId?: string;

  @ApiPropertyOptional({ example: 'VP Supply Chain' })
  @IsOptional()
  @IsString()
  sponsorName?: string;

  @ApiPropertyOptional({ example: 'MRO planners and field support teams' })
  @IsOptional()
  @IsString()
  beneficiarySummary?: string;

  @ApiPropertyOptional({ example: '2026-02-01' })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-10-31' })
  @IsOptional()
  @IsString()
  endDate?: string;
}

export class CreateValueItemDto implements CreateValueItemRequest {
  @ApiProperty({ example: 'initiative-parts-visibility' })
  @IsString()
  @IsNotEmpty()
  initiativeId!: string;

  @ApiPropertyOptional({ example: 'template-spare-availability' })
  @IsOptional()
  @IsString()
  sourceTemplateId?: string;

  @ApiProperty({ example: 'cat-inventory' })
  @IsString()
  @IsNotEmpty()
  valueCategoryId!: string;

  @ApiPropertyOptional({ example: 'sub-spare-parts-availability' })
  @IsOptional()
  @IsString()
  valueSubTypeId?: string;

  @ApiProperty({ example: 'Supplier shortage risk surfaced before line impact' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({
    example:
      'MRO planners can identify parts constraints earlier, reducing reactive coordination and helping prevent service delays.',
  })
  @IsString()
  @IsNotEmpty()
  outcomeStatement!: string;

  @ApiPropertyOptional({
    example: 'Implemented parts status dashboard and supplier feed integration',
  })
  @IsOptional()
  @IsString()
  technicalInputSummary?: string;

  @ApiProperty({
    example: 7.5,
    minimum: 0,
    maximum: 10,
    description:
      'Needle Mover Score on a 0.0-10.0 scale, stored at one decimal place.',
  })
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(10)
  impactScore!: number;

  @ApiProperty({
    enum: [
      'qualitative',
      'directional',
      'estimated_numeric',
      'measured_numeric',
    ],
  })
  @IsIn(['qualitative', 'directional', 'estimated_numeric', 'measured_numeric'])
  quantificationType!: QuantificationType;

  @ApiPropertyOptional({ enum: ['low', 'medium', 'high'] })
  @IsOptional()
  @IsIn(['low', 'medium', 'high'])
  confidenceLevel?: ConfidenceLevel;

  @ApiPropertyOptional({
    enum: [
      'internal_operations',
      'manufacturing',
      'supply_chain',
      'field_service',
      'customer_support',
      'customer_operator',
      'enterprise_leadership',
    ],
  })
  @IsOptional()
  @IsIn([
    'internal_operations',
    'manufacturing',
    'supply_chain',
    'field_service',
    'customer_support',
    'customer_operator',
    'enterprise_leadership',
  ])
  beneficiaryType?: BeneficiaryType;

  @ApiProperty({ example: '2026-06-15' })
  @IsString()
  @IsNotEmpty()
  startDate!: string;

  @ApiPropertyOptional({ example: null })
  @IsOptional()
  @IsString()
  endDate?: string | null;

  @ApiProperty({ example: true })
  @IsBoolean()
  isPointInTime!: boolean;

  @ApiPropertyOptional({
    example: 'Pilot teams reported earlier shortage identification.',
  })
  @IsOptional()
  @IsString()
  evidenceSummary?: string;

  @ApiPropertyOptional({
    example: 'Initial rollout to two MRO planning groups.',
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    example: ['kpi-stockout-rate', 'kpi-spare-parts-availability'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  kpiIds?: string[];

  @ApiPropertyOptional({
    description: 'Contribution claims and evidence signals linked to this value item.',
    type: Array,
  })
  @IsOptional()
  @IsArray()
  contributionClaims?: CreateValueItemRequest['contributionClaims'];
}

export class UpdateValueItemDto implements UpdateValueItemRequest {
  @ApiPropertyOptional({ example: 'initiative-parts-visibility' })
  @IsOptional()
  @IsString()
  initiativeId?: string;

  @ApiPropertyOptional({ example: 'template-spare-availability' })
  @IsOptional()
  @IsString()
  sourceTemplateId?: string | null;

  @ApiPropertyOptional({ example: 'cat-inventory' })
  @IsOptional()
  @IsString()
  valueCategoryId?: string;

  @ApiPropertyOptional({ example: 'sub-spare-parts-availability' })
  @IsOptional()
  @IsString()
  valueSubTypeId?: string | null;

  @ApiPropertyOptional({
    example: 'Supplier shortage risk surfaced before line impact',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    example: 'MRO planners can identify parts constraints earlier.',
  })
  @IsOptional()
  @IsString()
  outcomeStatement?: string;

  @ApiPropertyOptional({
    example: 'Implemented parts status dashboard and supplier feed integration',
  })
  @IsOptional()
  @IsString()
  technicalInputSummary?: string;

  @ApiPropertyOptional({ example: 7.5, minimum: 0, maximum: 10 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(10)
  impactScore?: number;

  @ApiPropertyOptional({
    enum: [
      'qualitative',
      'directional',
      'estimated_numeric',
      'measured_numeric',
    ],
  })
  @IsOptional()
  @IsIn(['qualitative', 'directional', 'estimated_numeric', 'measured_numeric'])
  quantificationType?: QuantificationType;

  @ApiPropertyOptional({ enum: ['low', 'medium', 'high'] })
  @IsOptional()
  @IsIn(['low', 'medium', 'high'])
  confidenceLevel?: ConfidenceLevel;

  @ApiPropertyOptional({
    enum: [
      'internal_operations',
      'manufacturing',
      'supply_chain',
      'field_service',
      'customer_support',
      'customer_operator',
      'enterprise_leadership',
    ],
  })
  @IsOptional()
  @IsIn([
    'internal_operations',
    'manufacturing',
    'supply_chain',
    'field_service',
    'customer_support',
    'customer_operator',
    'enterprise_leadership',
  ])
  beneficiaryType?: BeneficiaryType;

  @ApiPropertyOptional({ example: '2026-06-15' })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({ example: null })
  @IsOptional()
  @IsString()
  endDate?: string | null;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isPointInTime?: boolean;

  @ApiPropertyOptional({
    example: 'Pilot teams reported earlier shortage identification.',
  })
  @IsOptional()
  @IsString()
  evidenceSummary?: string;

  @ApiPropertyOptional({ example: 'Leadership review note.' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: ['kpi-inventory-turns'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  kpiIds?: string[];

  @ApiPropertyOptional({
    description: 'Contribution claims and evidence signals linked to this value item.',
    type: Array,
  })
  @IsOptional()
  @IsArray()
  contributionClaims?: UpdateValueItemRequest['contributionClaims'];
}

export class CreateRepairActionDto implements CreateRepairActionRequest {
  @ApiProperty({ enum: repairActionScopeTypes })
  @IsIn(repairActionScopeTypes)
  scopeType!: RepairActionScopeType;

  @ApiProperty({ example: 'claim-value-material-readiness-schedule' })
  @IsString()
  @IsNotEmpty()
  scopeId!: string;

  @ApiProperty({ enum: repairActionIssueTypes })
  @IsIn(repairActionIssueTypes)
  issueType!: RepairActionIssueType;

  @ApiProperty({ example: 'Evidence needed for material readiness story' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({
    example:
      'The schedule-adherence benefit story needs source-backed material availability proof before leadership review.',
  })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({
    example:
      'Attach measured material availability evidence from the work-release readiness review.',
  })
  @IsString()
  @IsNotEmpty()
  recommendedNextStep!: string;

  @ApiPropertyOptional({ enum: repairActionPriorities })
  @IsOptional()
  @IsIn(repairActionPriorities)
  priority?: RepairActionPriority;

  @ApiPropertyOptional({ example: 'Supply readiness lead' })
  @IsOptional()
  @IsString()
  ownerName?: string;

  @ApiPropertyOptional({ example: '2026-05-15' })
  @IsOptional()
  @IsString()
  dueDate?: string;

  @ApiPropertyOptional({ example: 'Jane Value' })
  @IsOptional()
  @IsString()
  actorName?: string;

  @ApiPropertyOptional({ example: 'program-material-readiness' })
  @IsOptional()
  @IsString()
  programId?: string;

  @ApiPropertyOptional({ example: 'initiative-material-constraints' })
  @IsOptional()
  @IsString()
  initiativeId?: string;

  @ApiPropertyOptional({ example: 'value-material-warning-days' })
  @IsOptional()
  @IsString()
  valueItemId?: string;

  @ApiPropertyOptional({ example: 'claim-material-readiness-schedule' })
  @IsOptional()
  @IsString()
  contributionClaimId?: string;

  @ApiPropertyOptional({ example: 'evidence-material-readiness-review' })
  @IsOptional()
  @IsString()
  evidenceSignalId?: string;

  @ApiPropertyOptional({ example: 'outcome-schedule-adherence' })
  @IsOptional()
  @IsString()
  outcomeMetricId?: string;

  @ApiPropertyOptional({ example: 'Material readiness / Schedule Adherence' })
  @IsOptional()
  @IsString()
  businessContext?: string;
}

export class UpdateRepairActionDto implements UpdateRepairActionRequest {
  @ApiPropertyOptional({ example: 'Evidence needed for material readiness story' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    example:
      'The benefit story needs source-backed material availability proof before leadership review.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: 'Attach measured material availability evidence from ERP.',
  })
  @IsOptional()
  @IsString()
  recommendedNextStep?: string;

  @ApiPropertyOptional({ enum: repairActionStatuses })
  @IsOptional()
  @IsIn(repairActionStatuses)
  status?: RepairActionStatus;

  @ApiPropertyOptional({ enum: repairActionPriorities })
  @IsOptional()
  @IsIn(repairActionPriorities)
  priority?: RepairActionPriority;

  @ApiPropertyOptional({ example: 'Supply readiness lead' })
  @IsOptional()
  @IsString()
  ownerName?: string;

  @ApiPropertyOptional({ example: '2026-05-15' })
  @IsOptional()
  @IsString()
  dueDate?: string;

  @ApiPropertyOptional({ example: 'Owner assigned for the weekly review.' })
  @IsOptional()
  @IsString()
  note?: string;

  @ApiPropertyOptional({ example: 'Jane Value' })
  @IsOptional()
  @IsString()
  actorName?: string;

  @ApiPropertyOptional({ example: 'Material readiness / Schedule Adherence' })
  @IsOptional()
  @IsString()
  businessContext?: string;
}

export class RecordRepairActionReviewDto implements RecordRepairActionReviewRequest {
  @ApiProperty({ example: 'Review recorded; source evidence is ready for validation.' })
  @IsString()
  @IsNotEmpty()
  note!: string;

  @ApiPropertyOptional({ example: 'Jane Value' })
  @IsOptional()
  @IsString()
  actorName?: string;

  @ApiPropertyOptional({ enum: ['assigned', 'in_review', 'resolved'] })
  @IsOptional()
  @IsIn(['assigned', 'in_review', 'resolved'])
  status?: RecordRepairActionReviewRequest['status'];
}

export class PatchContributionClaimReviewDto implements PatchContributionClaimReviewRequest {
  @ApiPropertyOptional({ enum: contributionStatuses })
  @IsOptional()
  @IsIn(contributionStatuses)
  status?: PatchContributionClaimReviewRequest['status'];

  @ApiPropertyOptional({ enum: contributionStatuses })
  @IsOptional()
  @IsIn(contributionStatuses)
  realizationStatus?: PatchContributionClaimReviewRequest['realizationStatus'];

  @ApiPropertyOptional({ enum: attributionStrengths })
  @IsOptional()
  @IsIn(attributionStrengths)
  attribution?: PatchContributionClaimReviewRequest['attribution'];

  @ApiPropertyOptional({ enum: attributionStrengths })
  @IsOptional()
  @IsIn(attributionStrengths)
  attributionStrength?: PatchContributionClaimReviewRequest['attributionStrength'];

  @ApiPropertyOptional({ enum: ['low', 'medium', 'high'] })
  @IsOptional()
  @IsIn(['low', 'medium', 'high'])
  confidence?: ConfidenceLevel;

  @ApiPropertyOptional({ enum: reviewCadences })
  @IsOptional()
  @IsIn(reviewCadences)
  reviewCadence?: PatchContributionClaimReviewRequest['reviewCadence'];

  @ApiPropertyOptional({ example: '2026-05-03' })
  @IsOptional()
  @IsString()
  lastReviewedAt?: string;

  @ApiPropertyOptional({ example: '2026-05-03' })
  @IsOptional()
  @IsString()
  lastReviewedDate?: string;

  @ApiPropertyOptional({ example: '2026-06-03' })
  @IsOptional()
  @IsString()
  nextReviewAt?: string;

  @ApiPropertyOptional({ example: '2026-06-03' })
  @IsOptional()
  @IsString()
  nextReviewDate?: string;

  @ApiPropertyOptional({ example: 'Supply readiness lead' })
  @IsOptional()
  @IsString()
  reviewOwner?: string;

  @ApiPropertyOptional({ example: 'Reviewed with operations; attribution remains contributing.' })
  @IsOptional()
  @IsString()
  reviewNotes?: string;

  @ApiPropertyOptional({ example: 'Jane Value' })
  @IsOptional()
  @IsString()
  actorName?: string;

  @ApiPropertyOptional({ example: 'repair-action-material-evidence' })
  @IsOptional()
  @IsString()
  repairActionId?: string;

  @ApiPropertyOptional({ example: 'Claim review updated from the governance action.' })
  @IsOptional()
  @IsString()
  auditNote?: string;
}

export class AddEvidenceSignalDto implements AddEvidenceSignalRequest {
  @ApiPropertyOptional({ enum: evidenceTypes })
  @IsOptional()
  @IsIn(evidenceTypes)
  evidenceType?: AddEvidenceSignalRequest['evidenceType'];

  @ApiProperty({ example: 'Material readiness review evidence' })
  @IsString()
  @IsNotEmpty()
  signalName!: string;

  @ApiProperty({
    example:
      'Work-release review shows material availability before release is now being checked for the pilot line.',
  })
  @IsString()
  @IsNotEmpty()
  signalSummary!: string;

  @ApiPropertyOptional({ example: 'Work-release readiness review' })
  @IsOptional()
  @IsString()
  sourceLabel?: string;

  @ApiPropertyOptional({ enum: sourceSystems })
  @IsOptional()
  @IsIn(sourceSystems)
  sourceSystem?: AddEvidenceSignalRequest['sourceSystem'];

  @ApiPropertyOptional({ enum: evidenceFreshness })
  @IsOptional()
  @IsIn(evidenceFreshness)
  freshness?: AddEvidenceSignalRequest['freshness'];

  @ApiPropertyOptional({ example: 'Material readiness control' })
  @IsOptional()
  @IsString()
  operationalUnit?: string;

  @ApiPropertyOptional({ example: 'Everett final assembly' })
  @IsOptional()
  @IsString()
  site?: string;

  @ApiPropertyOptional({ example: 'Final Assembly Plant' })
  @IsOptional()
  @IsString()
  plant?: string;

  @ApiPropertyOptional({ example: 'Final Assembly Line 2' })
  @IsOptional()
  @IsString()
  productionLine?: string;

  @ApiPropertyOptional({ example: 'Critical machining cell' })
  @IsOptional()
  @IsString()
  manufacturingCell?: string;

  @ApiPropertyOptional({ example: 'Constrained tier-one supplier set' })
  @IsOptional()
  @IsString()
  supplierName?: string;

  @ApiPropertyOptional({ example: 'Commercial aircraft final assembly' })
  @IsOptional()
  @IsString()
  productFamily?: string;

  @ApiPropertyOptional({ example: 'Operators with urgent service events' })
  @IsOptional()
  @IsString()
  customerSegment?: string;

  @ApiPropertyOptional({ example: 'Supply readiness lead' })
  @IsOptional()
  @IsString()
  reviewOwner?: string;

  @ApiPropertyOptional({ example: 'Refresh source evidence before the next executive value review.' })
  @IsOptional()
  @IsString()
  nextProofStep?: string;

  @ApiPropertyOptional({ enum: ['weak', 'moderate', 'strong'] })
  @IsOptional()
  @IsIn(['weak', 'moderate', 'strong'])
  evidenceStrength?: AddEvidenceSignalRequest['evidenceStrength'];

  @ApiPropertyOptional({ enum: ['low', 'medium', 'high'] })
  @IsOptional()
  @IsIn(['low', 'medium', 'high'])
  confidence?: AddEvidenceSignalRequest['confidence'];

  @ApiPropertyOptional({ example: 'Attach measured availability after two cycles.' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: 'Review check active before release' })
  @IsOptional()
  @IsString()
  displayValue?: string;

  @ApiPropertyOptional({ example: '2026-05-03' })
  @IsOptional()
  @IsString()
  timeWindow?: string;

  @ApiPropertyOptional({ example: 'percent' })
  @IsOptional()
  @IsString()
  unitOfMeasure?: AddEvidenceSignalRequest['unitOfMeasure'];

  @ApiPropertyOptional({ example: 'Jane Value' })
  @IsOptional()
  @IsString()
  actorName?: string;

  @ApiPropertyOptional({ example: 'repair-action-material-evidence' })
  @IsOptional()
  @IsString()
  repairActionId?: string;

  @ApiPropertyOptional({ example: 'Evidence added from the governance action.' })
  @IsOptional()
  @IsString()
  auditNote?: string;
}

export class PatchEvidenceSignalDto implements PatchEvidenceSignalRequest {
  @ApiPropertyOptional({ example: 'Work-release readiness review' })
  @IsOptional()
  @IsString()
  sourceLabel?: string;

  @ApiPropertyOptional({ enum: sourceSystems })
  @IsOptional()
  @IsIn(sourceSystems)
  sourceSystem?: PatchEvidenceSignalRequest['sourceSystem'];

  @ApiPropertyOptional({ enum: evidenceFreshness })
  @IsOptional()
  @IsIn(evidenceFreshness)
  freshness?: PatchEvidenceSignalRequest['freshness'];

  @ApiPropertyOptional({ example: 'Material readiness control' })
  @IsOptional()
  @IsString()
  operationalUnit?: string;

  @ApiPropertyOptional({ example: 'Everett final assembly' })
  @IsOptional()
  @IsString()
  site?: string;

  @ApiPropertyOptional({ example: 'Final Assembly Plant' })
  @IsOptional()
  @IsString()
  plant?: string;

  @ApiPropertyOptional({ example: 'Final Assembly Line 2' })
  @IsOptional()
  @IsString()
  productionLine?: string;

  @ApiPropertyOptional({ example: 'Critical machining cell' })
  @IsOptional()
  @IsString()
  manufacturingCell?: string;

  @ApiPropertyOptional({ example: 'Constrained tier-one supplier set' })
  @IsOptional()
  @IsString()
  supplierName?: string;

  @ApiPropertyOptional({ example: 'Commercial aircraft final assembly' })
  @IsOptional()
  @IsString()
  productFamily?: string;

  @ApiPropertyOptional({ example: 'Operators with urgent service events' })
  @IsOptional()
  @IsString()
  customerSegment?: string;

  @ApiPropertyOptional({ example: 'Supply readiness lead' })
  @IsOptional()
  @IsString()
  reviewOwner?: string;

  @ApiPropertyOptional({ example: 'Refresh source evidence before the next executive value review.' })
  @IsOptional()
  @IsString()
  nextProofStep?: string;

  @ApiPropertyOptional({ enum: ['weak', 'moderate', 'strong'] })
  @IsOptional()
  @IsIn(['weak', 'moderate', 'strong'])
  evidenceStrength?: PatchEvidenceSignalRequest['evidenceStrength'];

  @ApiPropertyOptional({ enum: ['low', 'medium', 'high'] })
  @IsOptional()
  @IsIn(['low', 'medium', 'high'])
  confidence?: PatchEvidenceSignalRequest['confidence'];

  @ApiPropertyOptional({ example: 'Refreshed source metadata.' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: 'Material readiness source evidence' })
  @IsOptional()
  @IsString()
  signalName?: string;

  @ApiPropertyOptional({ example: 'Source metadata refreshed for leadership review.' })
  @IsOptional()
  @IsString()
  signalSummary?: string;

  @ApiPropertyOptional({ example: 'Review check active before release' })
  @IsOptional()
  @IsString()
  displayValue?: string;

  @ApiPropertyOptional({ example: '2026-05-03' })
  @IsOptional()
  @IsString()
  timeWindow?: string;

  @ApiPropertyOptional({ example: 'Jane Value' })
  @IsOptional()
  @IsString()
  actorName?: string;

  @ApiPropertyOptional({ example: 'repair-action-material-evidence' })
  @IsOptional()
  @IsString()
  repairActionId?: string;

  @ApiPropertyOptional({ example: 'Evidence source updated from the governance action.' })
  @IsOptional()
  @IsString()
  auditNote?: string;
}

export class CreateValueTemplateCategoryDto
  implements CreateValueTemplateCategoryRequest
{
  @ApiProperty({ example: 'Manufacturing Engineering Effectiveness' })
  @IsString()
  @IsNotEmpty()
  categoryName!: string;

  @ApiPropertyOptional({ example: 'Mfg. Engineering' })
  @IsOptional()
  @IsString()
  shortName?: string;

  @ApiPropertyOptional({ example: 'Business value from clearer methods and shop-floor support.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: '#7d6fb2' })
  @IsOptional()
  @IsString()
  colorToken?: string;

  @ApiPropertyOptional({ example: 'wrench' })
  @IsOptional()
  @IsString()
  iconKey?: string;
}

export class UpdateValueTemplateCategoryDto
  implements UpdateValueTemplateCategoryRequest
{
  @ApiPropertyOptional({ example: 'Manufacturing Engineering Effectiveness' })
  @IsOptional()
  @IsString()
  categoryName?: string;

  @ApiPropertyOptional({ example: 'Mfg. Engineering' })
  @IsOptional()
  @IsString()
  shortName?: string;

  @ApiPropertyOptional({ example: 'Business value from clearer methods and shop-floor support.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: '#7d6fb2' })
  @IsOptional()
  @IsString()
  colorToken?: string;

  @ApiPropertyOptional({ example: 'wrench' })
  @IsOptional()
  @IsString()
  iconKey?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateValueTemplateSubtypeDto
  implements CreateValueTemplateSubtypeRequest
{
  @ApiProperty({ example: 'cat-manufacturing-engineering' })
  @IsString()
  @IsNotEmpty()
  valueCategoryId!: string;

  @ApiProperty({ example: 'Engineering Response to Production Issues' })
  @IsString()
  @IsNotEmpty()
  subtypeName!: string;

  @ApiPropertyOptional({ example: 'Engineering Response' })
  @IsOptional()
  @IsString()
  shortName?: string;

  @ApiPropertyOptional({ example: 'Templates for faster engineering support to production blockers.' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class UpdateValueTemplateSubtypeDto
  implements UpdateValueTemplateSubtypeRequest
{
  @ApiPropertyOptional({ example: 'cat-manufacturing-engineering' })
  @IsOptional()
  @IsString()
  valueCategoryId?: string;

  @ApiPropertyOptional({ example: 'Engineering Response to Production Issues' })
  @IsOptional()
  @IsString()
  subtypeName?: string;

  @ApiPropertyOptional({ example: 'Engineering Response' })
  @IsOptional()
  @IsString()
  shortName?: string;

  @ApiPropertyOptional({ example: 'Templates for faster engineering support to production blockers.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateValueTemplateDto implements CreateValueTemplateRequest {
  @ApiProperty({ example: 'cat-manufacturing-engineering' })
  @IsString()
  @IsNotEmpty()
  valueCategoryId!: string;

  @ApiProperty({ example: 'sub-engineering-response' })
  @IsString()
  @IsNotEmpty()
  valueSubTypeId!: string;

  @ApiPropertyOptional({ example: 'Faster manufacturing engineering response to shop-floor issues' })
  @IsOptional()
  @IsString()
  templateName?: string;

  @ApiProperty({ example: 'Faster production blocker resolution' })
  @IsString()
  @IsNotEmpty()
  defaultTitle!: string;

  @ApiPropertyOptional({ example: 'Production blocker resolution' })
  @IsOptional()
  @IsString()
  shortTitle?: string;

  @ApiProperty({ example: 'Production teams get engineering support sooner, reducing delay while blockers are still recoverable.' })
  @IsString()
  @IsNotEmpty()
  defaultOutcomeStatement!: string;

  @ApiPropertyOptional({ example: 'Custom template for shop-floor engineering response.' })
  @IsOptional()
  @IsString()
  defaultDescription?: string;

  @ApiPropertyOptional({ enum: ['qualitative', 'directional', 'estimated_numeric', 'measured_numeric'] })
  @IsOptional()
  @IsIn(['qualitative', 'directional', 'estimated_numeric', 'measured_numeric'])
  defaultQuantificationType?: QuantificationType;

  @ApiPropertyOptional({ enum: ['internal_operations', 'manufacturing', 'supply_chain', 'field_service', 'customer_support', 'customer_operator', 'enterprise_leadership'] })
  @IsOptional()
  @IsIn([
    'internal_operations',
    'manufacturing',
    'supply_chain',
    'field_service',
    'customer_support',
    'customer_operator',
    'enterprise_leadership',
  ])
  defaultBeneficiaryType?: BeneficiaryType;

  @ApiPropertyOptional({ example: ['Time', 'Throughput'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  impactTypes?: any[];

  @ApiPropertyOptional({ example: 'Estimated' })
  @IsOptional()
  @IsString()
  evidenceType?: any;

  @ApiPropertyOptional({ example: 'Partially Quantified' })
  @IsOptional()
  @IsString()
  measureStyle?: any;

  @ApiPropertyOptional({ example: ['Cycle Time', 'Backlog'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  kpiTags?: string[];

  @ApiPropertyOptional({ example: [{ key: 'cycle_time', label: 'Cycle time reduction', unitOfMeasure: 'days', direction: 'decrease' }] })
  @IsOptional()
  @IsArray()
  suggestedKpis?: any[];

  @ApiPropertyOptional({ example: 7.5 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(10)
  defaultNeedleMoverScore?: number;

  @ApiPropertyOptional({ example: ['engineering', 'response', 'blocker'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  suggestedKpiKeywords?: string[];

  @ApiPropertyOptional({ example: 'aerospace_manufacturing' })
  @IsOptional()
  @IsString()
  industryScope?: string;

  @ApiPropertyOptional({ example: 'engineering' })
  @IsOptional()
  @IsString()
  functionalScope?: string;
}

export class UpdateValueTemplateDto
  extends CreateValueTemplateDto
  implements UpdateValueTemplateRequest
{
  @IsOptional()
  declare valueCategoryId: string;

  @IsOptional()
  declare valueSubTypeId: string;

  @IsOptional()
  declare defaultTitle: string;

  @IsOptional()
  declare defaultOutcomeStatement: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateValueItemFromTemplateDto
  implements CreateValueItemFromTemplateRequest
{
  @ApiProperty({ example: 'initiative-parts-visibility' })
  @IsString()
  @IsNotEmpty()
  initiativeId!: string;

  @ApiProperty({ example: '2026-06-15' })
  @IsString()
  @IsNotEmpty()
  startDate!: string;

  @ApiPropertyOptional({ example: 7.5 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(10)
  impactScore?: number;

  @ApiPropertyOptional({ enum: ['low', 'medium', 'high'] })
  @IsOptional()
  @IsIn(['low', 'medium', 'high'])
  confidenceLevel?: ConfidenceLevel;

  @ApiPropertyOptional({ example: 'Readiness review signal.' })
  @IsOptional()
  @IsString()
  evidenceSummary?: string;

  @ApiPropertyOptional({ example: 'Created from library.' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: ['kpi-cycle-time'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  kpiIds?: string[];

  @ApiPropertyOptional({
    description: 'Contribution claims and evidence signals linked to this value item.',
    type: Array,
  })
  @IsOptional()
  @IsArray()
  contributionClaims?: CreateValueItemFromTemplateRequest['contributionClaims'];

  @ApiPropertyOptional({ example: 'Faster production blocker resolution' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ example: 'Production teams get engineering support sooner.' })
  @IsOptional()
  @IsString()
  outcomeStatement?: string;
}

export class GenerateValueSuggestionsDto implements GenerateValueSuggestionsRequest {
  @ApiPropertyOptional({ example: 'Supplier Feed Integration' })
  @IsOptional()
  @IsString()
  initiativeTitle?: string;

  @ApiPropertyOptional({
    example: 'Integrate supplier shipment and shortage feeds for planners.',
  })
  @IsOptional()
  @IsString()
  initiativeDescription?: string;

  @ApiPropertyOptional({ example: 'ba-supply' })
  @IsOptional()
  @IsString()
  businessAreaId?: string;

  @ApiPropertyOptional({ example: 'Earlier identification of critical part shortages' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    example: 'Expose shortage risk before work starts so production control can resolve constraints earlier.',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'Earlier identification of critical part shortages' })
  @IsOptional()
  @IsString()
  valueItemTitle?: string;

  @ApiPropertyOptional({ example: 'Expose shortage risk before work starts.' })
  @IsOptional()
  @IsString()
  valueItemDescription?: string;

  @ApiPropertyOptional({ example: 'Supply Chain Performance' })
  @IsOptional()
  @IsString()
  valueCategoryName?: string;

  @ApiPropertyOptional({ example: 'Material Readiness' })
  @IsOptional()
  @IsString()
  valueSubTypeName?: string;

  @ApiPropertyOptional({ example: 'Material Readiness' })
  @IsOptional()
  @IsString()
  templateName?: string;

  @ApiPropertyOptional({ example: 'Supply Chain / Material Readiness' })
  @IsOptional()
  @IsString()
  operatingDomain?: string;

  @ApiPropertyOptional({ example: 'Material Readiness and Supply Constraints' })
  @IsOptional()
  @IsString()
  programName?: string;

  @ApiPropertyOptional({
    example:
      'Reduce production disruption by identifying material constraints earlier.',
  })
  @IsOptional()
  @IsString()
  programObjective?: string;

  @ApiPropertyOptional({ example: 'Supply Chain' })
  @IsOptional()
  @IsString()
  programBusinessAreaName?: string;

  @ApiPropertyOptional({
    example: ['Schedule Adherence', 'Aircraft Delivery Performance'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  parentOutcomeNames?: string[];

  @ApiPropertyOptional({ example: ['MRO planners', 'field support'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  targetUsers?: string[];

  @ApiProperty({
    example:
      'Built a dashboard and data integration layer for supplier shortage visibility.',
  })
  @IsString()
  @IsNotEmpty()
  technicalInputSummary!: string;
}

export class SuggestValueItemOutcomeMappingDto
  implements OutcomeContributionSuggestionInput
{
  @ApiPropertyOptional({ example: 'program-material-readiness' })
  @IsOptional()
  @IsString()
  programId?: string;

  @ApiPropertyOptional({ example: 'initiative-material-constraints' })
  @IsOptional()
  @IsString()
  initiativeId?: string;

  @ApiPropertyOptional({ example: 'Earlier identification of critical part shortages' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ example: 'Expose shortage risk before work starts.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 'Expose shortage risk before work starts.' })
  @IsOptional()
  @IsString()
  outcomeStatement?: string;

  @ApiPropertyOptional({ example: 'Supplier shortage visibility before production start.' })
  @IsOptional()
  @IsString()
  technicalInputSummary?: string;

  @ApiPropertyOptional({ example: 'Supply Chain Performance' })
  @IsOptional()
  @IsString()
  valueCategoryName?: string;

  @ApiPropertyOptional({ example: 'Material Readiness' })
  @IsOptional()
  @IsString()
  valueSubTypeName?: string;

  @ApiPropertyOptional({ example: 'Material Readiness' })
  @IsOptional()
  @IsString()
  templateName?: string;

  @ApiPropertyOptional({ example: 'Supply Chain / Material Readiness' })
  @IsOptional()
  @IsString()
  operatingDomain?: string;

  @ApiPropertyOptional({ example: 'Material Readiness and Supply Constraints' })
  @IsOptional()
  @IsString()
  programName?: string;

  @ApiPropertyOptional({ example: 'Reduce production disruption by identifying material constraints earlier.' })
  @IsOptional()
  @IsString()
  programObjective?: string;

  @ApiPropertyOptional({ example: 'Supply Chain' })
  @IsOptional()
  @IsString()
  programBusinessAreaName?: string;

  @ApiPropertyOptional({ example: 'Aircraft-Level Material Constraint Visibility' })
  @IsOptional()
  @IsString()
  initiativeTitle?: string;

  @ApiPropertyOptional({ example: 'Expose shortage risk before work release.' })
  @IsOptional()
  @IsString()
  initiativeDescription?: string;

  @ApiPropertyOptional({ example: ['Schedule Adherence'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  parentOutcomeNames?: string[];
}

const savedViewSurfaces: SavedViewSurfaceType[] = [
  'timeline',
  'dashboard',
  'presentation-timeline',
  'presentation-dashboard',
  'capture-timeline',
  'capture-dashboard',
];

export class CreateSavedViewDto implements CreateSavedViewRequest {
  @ApiProperty({ example: 'Monthly Supply Chain LT review' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ enum: savedViewSurfaces, example: 'presentation-timeline' })
  @IsIn(savedViewSurfaces)
  surfaceType!: SavedViewSurfaceType;

  @ApiProperty({
    example: {
      preset: 'presentation',
      programIds:
        '6a1e9e62-8bc8-40d7-9775-b8b5b4e4b801,3eb3a476-d1b7-495c-bc55-2f6ee51b1b10',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    },
  })
  @IsObject()
  state!: ValueStoryFilters;
}

export class UpdateSavedViewDto implements UpdateSavedViewRequest {
  @ApiPropertyOptional({ example: 'Quarterly Machine Visibility review' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @ApiPropertyOptional({ enum: savedViewSurfaces })
  @IsOptional()
  @IsIn(savedViewSurfaces)
  surfaceType?: SavedViewSurfaceType;

  @ApiPropertyOptional({
    example: {
      preset: 'value_focus',
      startDate: '2026-04-01',
      endDate: '2026-09-30',
    },
  })
  @IsOptional()
  @IsObject()
  state?: ValueStoryFilters;
}
