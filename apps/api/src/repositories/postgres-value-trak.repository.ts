import { NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Pool, type PoolClient } from 'pg';
import {
  classifyValueTiming,
  normalizeTimelinePreset,
  resolveStoryWindow,
  type StoryWindowDefinition,
  type AddEvidenceSignalRequest,
  type BusinessArea,
  type CreateInitiativeRequest,
  type CreateProgramRequest,
  type CreateRepairActionRequest,
  type CreateValueItemFromTemplateRequest,
  type CreateValueItemRequest,
  type CreateValueTemplateCategoryRequest,
  type CreateValueTemplateRequest,
  type CreateValueTemplateSubtypeRequest,
  type DashboardSummary,
  type IncrementalValueItem,
  type Initiative,
  type Kpi,
  type PatchContributionClaimReviewRequest,
  type PatchEvidenceSignalRequest,
  type Program,
  type RecordRepairActionReviewRequest,
  type RepairAction,
  type RepairActionAuditEvent,
  type RepairActionAuditEventType,
  type RepairActionFilters,
  type SavedCadenceView,
  type SavedViewSurfaceType,
  type TimelineMarker,
  type TimelineResponse,
  type TimelinePreset,
  type UpdateInitiativeRequest,
  type UpdateProgramRequest,
  type UpdateRepairActionRequest,
  type UpdateSavedViewRequest,
  type UpdateValueItemRequest,
  type UpdateValueTemplateCategoryRequest,
  type UpdateValueTemplateRequest,
  type UpdateValueTemplateSubtypeRequest,
  type UserSummary,
  type ValueCategory,
  type ValueItemContributionClaim,
  type ValueSubType,
  type ValueTemplate,
  type EvidenceSignal,
} from '@value-trak/types';
import { impactLabel } from '../common/envelope';
import {
  NEEDLE_MOVER_HIGH_THRESHOLD,
  NEEDLE_MOVER_MIN,
  NEEDLE_MOVER_PRESENTATION_THRESHOLD,
  roundNeedleMoverScore,
} from '../common/needle-mover-score';
import type {
  DashboardFilters,
  EnrichedValueItem,
  InitiativeFilters,
  ProgramWithRollup,
  TemplateFilters,
  TimelineFilters,
  ValueItemFilters,
  ValueTrakRepository,
} from './value-trak.repository';
import {
  valueCategories,
  valueSubTypes,
  valueTemplates,
} from '../data/taxonomy-pack';
import {
  assembleContributionClaimsForValueItem,
  normalizeContributionClaimsForValueItem,
  type NormalizedContributionClaimRecord,
  type NormalizedEvidenceSignalRecord,
} from './claim-evidence-normalization';

export class PostgresValueTrakRepository implements ValueTrakRepository {
  readonly mode = 'postgres' as const;
  private readonly pool: Pool;
  private readonly repairActions: RepairAction[] = [];

  constructor(connectionString: string) {
    this.pool = new Pool({ connectionString });
  }

  async verifyConnection() {
    await this.pool.query('select 1');
    await this.ensureNeedleMoverScoreColumn();
    await this.ensureValueLibraryColumns();
    await this.syncValueLibraryMetadata();
    await this.ensureProgramWorkspaceColumns();
    await this.ensureRepairActionTables();
    await this.ensureContributionEvidenceTables();
    await this.pool.query(
      'alter table initiatives add column if not exists parent_initiative_id uuid references initiatives(id)',
    );
    await this.pool.query(
      'create index if not exists idx_initiatives_parent on initiatives(parent_initiative_id)',
    );
  }

  private async ensureContributionEvidenceTables() {
    await this.pool.query(`
      create table if not exists contribution_claims (
        id text primary key,
        value_item_id uuid not null references incremental_value_items(id) on delete cascade,
        program_id text,
        initiative_id text,
        outcome_metric_id text not null,
        contribution_type text not null,
        attribution_strength text not null,
        realization_status text not null,
        confidence text not null,
        review_cadence text,
        next_review_date date,
        last_reviewed_date date,
        review_owner text,
        additive_safe boolean not null default false,
        additive_warning text,
        forecasted_impact jsonb,
        evidence_signal_ids jsonb not null default '[]',
        claim_payload jsonb not null default '{}',
        sort_order integer not null default 0,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    `);
    await this.pool.query(`
      create table if not exists evidence_signals (
        id text primary key,
        contribution_claim_id text not null references contribution_claims(id) on delete cascade,
        value_item_id uuid not null references incremental_value_items(id) on delete cascade,
        program_id text,
        initiative_id text,
        evidence_type text not null,
        signal_name text not null,
        source_label text,
        source_system text,
        time_window text,
        confidence text not null,
        evidence_strength text not null,
        evidence_payload jsonb not null default '{}',
        sort_order integer not null default 0,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    `);
    await this.pool.query(
      'create index if not exists idx_contribution_claims_value_item on contribution_claims(value_item_id)',
    );
    await this.pool.query(
      'create index if not exists idx_contribution_claims_outcome on contribution_claims(outcome_metric_id)',
    );
    await this.pool.query(
      'create index if not exists idx_evidence_signals_claim on evidence_signals(contribution_claim_id)',
    );
    await this.pool.query(
      'create index if not exists idx_evidence_signals_value_item on evidence_signals(value_item_id)',
    );
    await this.backfillNormalizedContributionEvidence();
  }

  private async ensureRepairActionTables() {
    await this.pool.query(`
      create table if not exists repair_actions (
        id text primary key default ('repair-action-' || gen_random_uuid()::text),
        scope_type text not null,
        scope_id text not null,
        issue_type text not null,
        title text not null,
        description text not null,
        recommended_next_step text not null,
        status text not null default 'open',
        priority text not null default 'medium',
        owner_name text,
        due_date date,
        resolved_at timestamptz,
        reopened_at timestamptz,
        program_id text,
        initiative_id text,
        value_item_id text,
        contribution_claim_id text,
        evidence_signal_id text,
        outcome_metric_id text,
        business_context text,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )
    `);
    await this.pool.query(`
      create table if not exists repair_action_audit_events (
        id text primary key default ('repair-audit-' || gen_random_uuid()::text),
        action_id text not null references repair_actions(id) on delete cascade,
        event_type text not null,
        note text,
        actor_name text,
        created_at timestamptz not null default now()
      )
    `);
    await this.pool.query(
      'create index if not exists idx_repair_actions_scope on repair_actions(scope_type, scope_id)',
    );
    await this.pool.query(
      'create index if not exists idx_repair_actions_status on repair_actions(status)',
    );
    await this.pool.query(
      'create index if not exists idx_repair_action_audit_action on repair_action_audit_events(action_id)',
    );
  }

  private async ensureValueLibraryColumns() {
    await this.pool.query(
      'alter table value_categories add column if not exists short_name text',
    );
    await this.pool.query(
      'alter table value_categories add column if not exists is_seeded boolean not null default true',
    );
    await this.pool.query(
      'alter table value_subtypes add column if not exists short_name text',
    );
    await this.pool.query(
      'alter table value_subtypes add column if not exists is_seeded boolean not null default true',
    );
    await this.pool.query(
      'alter table value_templates add column if not exists short_title text',
    );
    await this.pool.query(
      'alter table value_templates add column if not exists default_description text',
    );
    await this.pool.query(
      "alter table value_templates add column if not exists impact_types jsonb not null default '[]'",
    );
    await this.pool.query(
      "alter table value_templates add column if not exists evidence_type text not null default 'Qualitative Proof'",
    );
    await this.pool.query(
      "alter table value_templates add column if not exists measure_style text not null default 'Narrative'",
    );
    await this.pool.query(
      "alter table value_templates add column if not exists kpi_tags jsonb not null default '[]'",
    );
    await this.pool.query(
      "alter table value_templates add column if not exists suggested_kpis jsonb not null default '[]'",
    );
    await this.pool.query(
      'alter table value_templates add column if not exists default_needle_mover_score numeric(3,1)',
    );
    await this.pool.query(
      'alter table value_templates add column if not exists version integer not null default 1',
    );
    await this.pool.query(
      'alter table incremental_value_items add column if not exists source_template_version integer',
    );
    await this.pool.query(
      'alter table incremental_value_items add column if not exists source_template_title text',
    );
    await this.pool.query(
      'alter table incremental_value_items add column if not exists created_from_template_at timestamptz',
    );
    await this.pool.query(
      "alter table incremental_value_items add column if not exists contribution_claims jsonb not null default '[]'",
    );
  }

  private async syncValueLibraryMetadata() {
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      for (const category of valueCategories) {
        await client.query(
          `update value_categories
           set short_name = coalesce(short_name, $2),
               icon_name = coalesce(icon_name, $3),
               sort_order = coalesce(sort_order, $4),
               is_seeded = coalesce(is_seeded, true)
           where id = $1`,
          [
            category.id,
            category.shortName ?? category.categoryName,
            category.iconKey ?? null,
            category.sortOrder ?? null,
          ],
        );
      }
      for (const subType of valueSubTypes) {
        await client.query(
          `update value_subtypes
           set short_name = coalesce(short_name, $2),
               sort_order = coalesce(sort_order, $3),
               is_seeded = coalesce(is_seeded, true)
           where id = $1`,
          [
            subType.id,
            subType.shortName ?? subType.subtypeName,
            subType.sortOrder ?? null,
          ],
        );
      }
      for (const template of valueTemplates) {
        await client.query(
          `update value_templates
           set short_title = coalesce(short_title, $2),
               default_description = coalesce(default_description, $3),
               impact_types = case when impact_types = '[]'::jsonb then $4::jsonb else impact_types end,
               evidence_type = case when evidence_type is null or evidence_type = 'Qualitative Proof' then $5 else evidence_type end,
               measure_style = case when measure_style is null or measure_style = 'Narrative' then $6 else measure_style end,
               kpi_tags = case when kpi_tags = '[]'::jsonb then $7::jsonb else kpi_tags end,
               suggested_kpis = case when suggested_kpis = '[]'::jsonb then $8::jsonb else suggested_kpis end,
               default_needle_mover_score = coalesce(default_needle_mover_score, $9),
               version = greatest(version, 1)
           where id = $1`,
          [
            template.id,
            template.shortTitle ?? template.defaultTitle,
            template.defaultDescription ?? template.defaultOutcomeStatement,
            JSON.stringify(template.impactTypes ?? []),
            template.evidenceType ?? 'Qualitative Proof',
            template.measureStyle ?? 'Narrative',
            JSON.stringify(template.kpiTags ?? []),
            JSON.stringify(template.suggestedKpis ?? []),
            template.defaultNeedleMoverScore ?? null,
          ],
        );
      }
      await client.query('commit');
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
  }

  private async ensureProgramWorkspaceColumns() {
    await this.pool.query(
      'alter table programs add column if not exists objective text',
    );
    await this.pool.query(
      'alter table programs add column if not exists owner_name text',
    );
    await this.pool.query(
      "alter table programs add column if not exists status text not null default 'planned'",
    );
    await this.pool.query(
      'alter table programs add column if not exists strategic_theme text',
    );
  }

  private async ensureNeedleMoverScoreColumn() {
    const result = await this.pool.query(
      `select data_type
       from information_schema.columns
       where table_name = 'incremental_value_items' and column_name = 'impact_score'
       limit 1`,
    );
    const dataType = result.rows[0]?.data_type;
    await this.pool.query(
      'alter table incremental_value_items drop constraint if exists incremental_value_items_impact_score_check',
    );
    if (dataType && dataType !== 'numeric') {
      await this.pool.query(
        `alter table incremental_value_items
         alter column impact_score type numeric(3,1)
         using case
          when impact_score <= 1 then 2.0
          when impact_score = 2 then 4.0
          when impact_score = 3 then 6.0
          when impact_score = 4 then 8.0
          when impact_score = 5 then 9.5
          else round(impact_score::numeric, 1)
         end`,
      );
    } else {
      await this.pool.query(
        `alter table incremental_value_items
         alter column impact_score type numeric(3,1)
         using round(impact_score::numeric, 1)`,
      );
    }
    await this.pool.query(
      `alter table incremental_value_items
       add constraint incremental_value_items_impact_score_check
       check (impact_score between 0 and 10)`,
    );
    await this.pool.query(
      `update incremental_value_items
       set impact_label = case
        when impact_score >= 9 then 'Needle mover'
        when impact_score >= 7 then 'High impact'
        when impact_score >= 5 then 'Solid impact'
        when impact_score >= 2.5 then 'Emerging impact'
        else 'Low impact'
       end`,
    );
  }

  async login(email: string) {
    const user =
      (await this.findUserByEmail(email)) ?? (await this.currentUser());
    return { user, token: 'demo-local-token' };
  }

  async currentUser() {
    const result = await this.pool.query(
      `select u.*, array_remove(array_agg(r.role_key order by r.role_key), null) as roles
       from users u
       left join user_roles ur on ur.user_id = u.id
       left join roles r on r.id = ur.role_id
       where u.is_active = true
       group by u.id
       order by u.created_at
       limit 1`,
    );
    if (!result.rows[0]) {
      throw new NotFoundException(
        'No active user exists in the database seed.',
      );
    }
    return this.mapUser(result.rows[0]);
  }

  async listBusinessAreas(): Promise<BusinessArea[]> {
    const result = await this.pool.query(
      'select * from business_areas where is_active = true order by name',
    );
    return result.rows.map((row) => this.mapBusinessArea(row));
  }

  async listPrograms(): Promise<ProgramWithRollup[]> {
    const result = await this.pool.query(
      `select p.*,
        count(vi.id)::int as value_item_count,
        coalesce(round(avg(vi.impact_score)::numeric, 1), 0)::float as average_impact_score
       from programs p
       left join initiatives i on i.program_id = p.id and i.is_archived = false
       left join incremental_value_items vi on vi.initiative_id = i.id and vi.is_deleted = false
       where p.is_archived = false
       group by p.id
       order by p.start_date, p.name`,
    );
    return result.rows.map((row) => ({
      ...this.mapProgram(row),
      valueItemCount: Number(row.value_item_count ?? 0),
      averageImpactScore: Number(row.average_impact_score ?? 0),
    }));
  }

  async createProgram(input: CreateProgramRequest): Promise<ProgramWithRollup> {
    const result = await this.pool.query(
      `insert into programs (
        name, objective, description, business_area_id, owner_name, sponsor_name,
        status, strategic_theme, start_date, end_date
      )
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       returning *`,
      [
        input.name,
        input.objective ?? '',
        input.description ?? '',
        input.businessAreaId,
        input.ownerName ?? '',
        input.sponsorName ?? '',
        input.status ?? 'planned',
        input.strategicTheme ?? '',
        input.startDate,
        input.endDate,
      ],
    );
    return {
      ...this.mapProgram(result.rows[0]),
      valueItemCount: 0,
      averageImpactScore: 0,
    };
  }

  async updateProgram(
    id: string,
    input: UpdateProgramRequest,
  ): Promise<ProgramWithRollup> {
    const current = (await this.listPrograms()).find(
      (candidate) => candidate.id === id,
    );
    if (!current) {
      throw new NotFoundException(`Program ${id} was not found.`);
    }
    const next = {
      name: input.name ?? current.name,
      objective: input.objective ?? current.objective ?? '',
      description: input.description ?? current.description,
      businessAreaId: input.businessAreaId ?? current.businessAreaId,
      ownerName: input.ownerName ?? current.ownerName ?? '',
      sponsorName: input.sponsorName ?? current.sponsorName,
      status: input.status ?? current.status ?? 'planned',
      strategicTheme: input.strategicTheme ?? current.strategicTheme ?? '',
      startDate: input.startDate ?? current.startDate,
      endDate: input.endDate ?? current.endDate,
    };
    await this.pool.query(
      `update programs
       set name = $1,
           objective = $2,
           description = $3,
           business_area_id = $4,
           owner_name = $5,
           sponsor_name = $6,
           status = $7,
           strategic_theme = $8,
           start_date = $9,
           end_date = $10,
           updated_at = now()
       where id = $11 and is_archived = false`,
      [
        next.name,
        next.objective,
        next.description,
        next.businessAreaId,
        next.ownerName,
        next.sponsorName,
        next.status,
        next.strategicTheme,
        next.startDate,
        next.endDate,
        id,
      ],
    );
    const updated = (await this.listPrograms()).find(
      (candidate) => candidate.id === id,
    );
    if (!updated) {
      throw new NotFoundException(`Program ${id} was not found after update.`);
    }
    return updated;
  }

  async listInitiatives(
    filters: InitiativeFilters = {},
  ): Promise<Initiative[]> {
    const conditions = ['i.is_archived = false'];
    const values: unknown[] = [];
    const programIds = this.programIdArray(filters);
    if (programIds.length) {
      values.push(programIds);
      conditions.push(`i.program_id = any($${values.length}::uuid[])`);
    }
    if (filters.businessAreaId) {
      values.push(filters.businessAreaId);
      conditions.push(`i.business_area_id = $${values.length}`);
    }
    if (filters.search) {
      values.push(`%${filters.search.toLowerCase()}%`);
      conditions.push(
        `(lower(i.title) like $${values.length} or lower(coalesce(i.description, '')) like $${values.length})`,
      );
    }
    const result = await this.pool.query(
      `select i.*,
        coalesce(count(vi.id), 0)::int as value_item_count,
        coalesce(round(avg(vi.impact_score)::numeric, 1), 0)::float as average_impact_score,
        u.id as owner_id,
        u.email as owner_email,
        u.display_name as owner_display_name,
        u.is_active as owner_is_active
       from initiatives i
       left join users u on u.id = i.owner_user_id
       left join incremental_value_items vi on vi.initiative_id = i.id and vi.is_deleted = false
       where ${conditions.join(' and ')}
       group by i.id, u.id
       order by i.start_date, i.title`,
      values,
    );
    return result.rows.map((row) => this.mapInitiative(row));
  }

  async getInitiative(id: string): Promise<Initiative> {
    const initiative = (await this.listInitiatives()).find(
      (candidate) => candidate.id === id,
    );
    if (!initiative) {
      throw new NotFoundException(`Initiative ${id} was not found.`);
    }
    return initiative;
  }

  async createInitiative(input: CreateInitiativeRequest): Promise<Initiative> {
    const actor = await this.currentUser();
    const result = await this.pool.query(
      `insert into initiatives (
        program_id, parent_initiative_id, title, short_title, description, initiative_type, status, business_area_id,
        owner_user_id, sponsor_name, beneficiary_summary, start_date, end_date,
        created_by_user_id, updated_by_user_id
      )
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $9, $9)
       returning id`,
      [
        input.programId,
        input.parentInitiativeId || null,
        input.title,
        input.shortTitle ?? input.title,
        input.description ?? '',
        input.initiativeType,
        input.status,
        input.businessAreaId,
        actor.id,
        input.sponsorName ?? '',
        input.beneficiarySummary ?? '',
        input.startDate,
        input.endDate,
      ],
    );
    return this.getInitiative(result.rows[0].id);
  }

  async updateInitiative(
    id: string,
    input: UpdateInitiativeRequest,
  ): Promise<Initiative> {
    const current = await this.getInitiative(id);
    const actor = await this.currentUser();
    const next = {
      programId: input.programId ?? current.programId,
      parentInitiativeId:
        input.parentInitiativeId === undefined
          ? (current.parentInitiativeId ?? null)
          : input.parentInitiativeId || null,
      title: input.title ?? current.title,
      shortTitle: input.shortTitle ?? current.shortTitle,
      description: input.description ?? current.description,
      initiativeType: input.initiativeType ?? current.initiativeType,
      status: input.status ?? current.status,
      businessAreaId: input.businessAreaId ?? current.businessAreaId,
      sponsorName: input.sponsorName ?? current.sponsorName,
      beneficiarySummary:
        input.beneficiarySummary ?? current.beneficiarySummary,
      startDate: input.startDate ?? current.startDate,
      endDate: input.endDate ?? current.endDate,
    };
    await this.pool.query(
      `update initiatives
       set program_id = $1,
           parent_initiative_id = $2,
           title = $3,
           short_title = $4,
           description = $5,
           initiative_type = $6,
           status = $7,
           business_area_id = $8,
           sponsor_name = $9,
           beneficiary_summary = $10,
           start_date = $11,
           end_date = $12,
           updated_by_user_id = $13,
           updated_at = now()
       where id = $14`,
      [
        next.programId,
        next.parentInitiativeId,
        next.title,
        next.shortTitle,
        next.description,
        next.initiativeType,
        next.status,
        next.businessAreaId,
        next.sponsorName,
        next.beneficiarySummary,
        next.startDate,
        next.endDate,
        actor.id,
        id,
      ],
    );
    return this.getInitiative(id);
  }

  async listValueItems(
    filters: ValueItemFilters = {},
  ): Promise<EnrichedValueItem[]> {
    const conditions = ['vi.is_deleted = false'];
    const values: unknown[] = [];
    const programIds = this.programIdArray(filters);
    if (filters.initiativeId) {
      values.push(filters.initiativeId);
      conditions.push(`vi.initiative_id = $${values.length}`);
    }
    if (filters.valueCategoryId) {
      values.push(filters.valueCategoryId);
      conditions.push(`vi.value_category_id = $${values.length}`);
    }
    if (filters.businessAreaId) {
      values.push(filters.businessAreaId);
      conditions.push(`i.business_area_id = $${values.length}`);
    }
    if (programIds.length) {
      values.push(programIds);
      conditions.push(`i.program_id = any($${values.length}::uuid[])`);
    }
    if (filters.impactScore) {
      values.push(Number(filters.impactScore));
      conditions.push(`vi.impact_score >= $${values.length}`);
    }
    if (filters.confidence) {
      values.push(filters.confidence);
      conditions.push(`vi.confidence_level = $${values.length}`);
    }
    if (filters.startDate) {
      values.push(filters.startDate);
      conditions.push(`vi.start_date >= $${values.length}`);
    }
    if (filters.endDate) {
      values.push(filters.endDate);
      conditions.push(`vi.start_date <= $${values.length}`);
    }

    const result = await this.pool.query(
      `select vi.*,
        c.id as category_id, c.category_key, c.category_name, c.description as category_description, c.color_token,
        st.id as subtype_id, st.subtype_key, st.subtype_name, st.description as subtype_description,
        i.id as initiative_id_for_join, i.program_id, i.parent_initiative_id, i.title as initiative_title, i.short_title, i.description as initiative_description,
        i.initiative_type, i.status, i.business_area_id, i.sponsor_name, i.beneficiary_summary, i.start_date as initiative_start_date, i.end_date as initiative_end_date,
        u.id as created_by_id, u.email as created_by_email, u.display_name as created_by_display_name, u.is_active as created_by_is_active,
        owner.id as owner_id, owner.email as owner_email, owner.display_name as owner_display_name, owner.is_active as owner_is_active
       from incremental_value_items vi
       join initiatives i on i.id = vi.initiative_id
       join value_categories c on c.id = vi.value_category_id
       left join value_subtypes st on st.id = vi.value_subtype_id
       left join users u on u.id = vi.created_by_user_id
       left join users owner on owner.id = i.owner_user_id
       where ${conditions.join(' and ')}
       order by vi.start_date, vi.title`,
      values,
    );
    const valueItemIds = result.rows.map((row) => String(row.id));
    const kpiMap = await this.kpisByValueItem(valueItemIds);
    const contributionClaimMap =
      await this.contributionClaimsByValueItem(valueItemIds);
    return result.rows.map((row) =>
      this.mapValueItem(
        row,
        kpiMap.get(String(row.id)) ?? [],
        contributionClaimMap.get(String(row.id)),
      ),
    );
  }

  async createValueItem(
    input: CreateValueItemRequest,
  ): Promise<EnrichedValueItem> {
    const actor = await this.currentUser();
    const sourceTemplate = input.sourceTemplateId
      ? await this.getTemplate(input.sourceTemplateId)
      : undefined;
    const client = await this.pool.connect();
    const needleMoverScore = roundNeedleMoverScore(input.impactScore);
    try {
      await client.query('begin');
      const result = await client.query(
        `insert into incremental_value_items (
          initiative_id, source_template_id, source_template_version, source_template_title,
          created_from_template_at, value_category_id, value_subtype_id,
          title, outcome_statement, technical_input_summary, impact_score, impact_label,
          quantification_type, confidence_level, beneficiary_type, start_date, end_date,
          is_point_in_time, evidence_summary, notes, contribution_claims, created_by_user_id, updated_by_user_id
        )
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21::jsonb, $22, $22)
         returning id`,
        [
          input.initiativeId,
          input.sourceTemplateId ?? null,
          input.sourceTemplateVersion ?? sourceTemplate?.version ?? null,
          input.sourceTemplateTitle ??
            sourceTemplate?.displayTitle ??
            sourceTemplate?.defaultTitle ??
            null,
          input.createdFromTemplateAt ??
            (sourceTemplate ? new Date().toISOString() : null),
          input.valueCategoryId,
          input.valueSubTypeId ?? null,
          input.title,
          input.outcomeStatement,
          input.technicalInputSummary ?? null,
          needleMoverScore,
          impactLabel(needleMoverScore),
          input.quantificationType,
          input.confidenceLevel ?? 'medium',
          input.beneficiaryType ?? null,
          input.startDate,
          input.endDate ?? null,
          input.isPointInTime,
          input.evidenceSummary ?? null,
          input.notes ?? null,
          JSON.stringify(input.contributionClaims ?? []),
          actor.id,
        ],
      );
      const valueItemId = String(result.rows[0].id);
      await this.replaceValueItemKpis(client, valueItemId, input.kpiIds ?? []);
      await this.replaceNormalizedContributionClaims(
        client,
        valueItemId,
        input.contributionClaims ?? [],
      );
      await client.query('commit');
      const created = (await this.listValueItems()).find(
        (item) => item.id === valueItemId,
      );
      if (!created) {
        throw new NotFoundException(
          `Value item ${valueItemId} was not found after create.`,
        );
      }
      return created;
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
  }

  async createValueItemFromTemplate(
    templateId: string,
    input: CreateValueItemFromTemplateRequest,
  ): Promise<EnrichedValueItem> {
    const template = await this.getTemplate(templateId);
    return this.createValueItem({
      initiativeId: input.initiativeId,
      sourceTemplateId: template.id,
      sourceTemplateVersion: template.version ?? 1,
      sourceTemplateTitle: template.displayTitle ?? template.defaultTitle,
      createdFromTemplateAt: new Date().toISOString(),
      valueCategoryId: template.valueCategoryId,
      valueSubTypeId: template.valueSubTypeId || undefined,
      title: input.title ?? template.displayTitle ?? template.defaultTitle,
      outcomeStatement:
        input.outcomeStatement ?? template.defaultOutcomeStatement,
      impactScore: input.impactScore ?? template.defaultNeedleMoverScore ?? 6,
      quantificationType: template.defaultQuantificationType,
      confidenceLevel: input.confidenceLevel ?? 'medium',
      beneficiaryType: template.defaultBeneficiaryType,
      startDate: input.startDate,
      endDate: null,
      isPointInTime: true,
      evidenceSummary: input.evidenceSummary,
      notes: input.notes,
      kpiIds: input.kpiIds ?? this.kpiIdsForTemplate(template),
      contributionClaims: input.contributionClaims ?? [],
    });
  }

  async updateValueItem(
    id: string,
    input: UpdateValueItemRequest,
  ): Promise<EnrichedValueItem> {
    const current = (await this.listValueItems()).find(
      (item) => item.id === id,
    );
    if (!current) {
      throw new NotFoundException(`Value item ${id} was not found.`);
    }
    const actor = await this.currentUser();
    const impactScore = roundNeedleMoverScore(
      input.impactScore ?? current.impactScore,
    );
    const sourceTemplate =
      input.sourceTemplateId === undefined || input.sourceTemplateId === null
        ? undefined
        : await this.getTemplate(input.sourceTemplateId);
    const templateAssignedAt =
      sourceTemplate && sourceTemplate.id !== current.sourceTemplateId
        ? new Date().toISOString()
        : (current.createdFromTemplateAt ?? null);
    const next = {
      initiativeId: input.initiativeId ?? current.initiativeId,
      sourceTemplateId:
        input.sourceTemplateId === undefined
          ? (current.sourceTemplateId ?? null)
          : (input.sourceTemplateId ?? null),
      sourceTemplateVersion:
        input.sourceTemplateId === undefined
          ? (current.sourceTemplateVersion ?? null)
          : (sourceTemplate?.version ?? null),
      sourceTemplateTitle:
        input.sourceTemplateId === undefined
          ? (current.sourceTemplateTitle ?? null)
          : (sourceTemplate?.displayTitle ??
            sourceTemplate?.defaultTitle ??
            null),
      createdFromTemplateAt:
        input.sourceTemplateId === undefined
          ? (current.createdFromTemplateAt ?? null)
          : input.sourceTemplateId === null
            ? null
            : templateAssignedAt,
      valueCategoryId: input.valueCategoryId ?? current.valueCategoryId,
      valueSubTypeId:
        input.valueSubTypeId === undefined
          ? (current.valueSubTypeId ?? null)
          : (input.valueSubTypeId ?? null),
      title: input.title ?? current.title,
      outcomeStatement: input.outcomeStatement ?? current.outcomeStatement,
      technicalInputSummary:
        input.technicalInputSummary ?? current.technicalInputSummary ?? null,
      impactScore,
      quantificationType:
        input.quantificationType ?? current.quantificationType,
      confidenceLevel:
        input.confidenceLevel ?? current.confidenceLevel ?? 'medium',
      beneficiaryType: input.beneficiaryType ?? current.beneficiaryType ?? null,
      startDate: input.startDate ?? current.startDate,
      endDate:
        input.endDate === undefined
          ? (current.endDate ?? null)
          : (input.endDate ?? null),
      isPointInTime: input.isPointInTime ?? current.isPointInTime,
      evidenceSummary: input.evidenceSummary ?? current.evidenceSummary ?? null,
      notes: input.notes ?? current.notes ?? null,
      kpiIds: input.kpiIds ?? current.kpiIds,
      contributionClaims:
        input.contributionClaims ?? current.contributionClaims ?? [],
    };
    const client = await this.pool.connect();
    try {
      await client.query('begin');
      await client.query(
        `update incremental_value_items
         set initiative_id = $1,
             source_template_id = $2,
             source_template_version = $3,
             source_template_title = $4,
             created_from_template_at = $5,
             value_category_id = $6,
             value_subtype_id = $7,
             title = $8,
             outcome_statement = $9,
             technical_input_summary = $10,
             impact_score = $11,
             impact_label = $12,
             quantification_type = $13,
             confidence_level = $14,
             beneficiary_type = $15,
             start_date = $16,
             end_date = $17,
             is_point_in_time = $18,
             evidence_summary = $19,
             notes = $20,
             contribution_claims = $21::jsonb,
             updated_by_user_id = $22,
             updated_at = now()
         where id = $23`,
        [
          next.initiativeId,
          next.sourceTemplateId,
          next.sourceTemplateVersion,
          next.sourceTemplateTitle,
          next.createdFromTemplateAt,
          next.valueCategoryId,
          next.valueSubTypeId,
          next.title,
          next.outcomeStatement,
          next.technicalInputSummary,
          next.impactScore,
          impactLabel(next.impactScore),
          next.quantificationType,
          next.confidenceLevel,
          next.beneficiaryType,
          next.startDate,
          next.endDate,
          next.isPointInTime,
          next.evidenceSummary,
          next.notes,
          JSON.stringify(next.contributionClaims),
          actor.id,
          id,
        ],
      );
      await this.replaceValueItemKpis(client, id, next.kpiIds);
      await this.replaceNormalizedContributionClaims(
        client,
        id,
        next.contributionClaims,
      );
      await client.query('commit');
      const updated = (await this.listValueItems()).find(
        (item) => item.id === id,
      );
      if (!updated) {
        throw new NotFoundException(
          `Value item ${id} was not found after update.`,
        );
      }
      return updated;
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
  }

  async patchContributionClaimReview(
    valueItemId: string,
    claimId: string,
    input: PatchContributionClaimReviewRequest,
  ): Promise<EnrichedValueItem> {
    const item = await this.requireValueItem(valueItemId);
    const claims = this.updateContributionClaim(item, claimId, (claim) => {
      const reviewedAt =
        input.lastReviewedAt ??
        input.lastReviewedDate ??
        new Date().toISOString().slice(0, 10);
      return {
        ...claim,
        realizationStatus:
          input.realizationStatus ?? input.status ?? claim.realizationStatus,
        attributionStrength:
          input.attributionStrength ??
          input.attribution ??
          claim.attributionStrength,
        confidence: input.confidence ?? claim.confidence,
        reviewCadence: input.reviewCadence ?? claim.reviewCadence,
        lastReviewedDate:
          input.lastReviewedAt || input.lastReviewedDate || input.reviewNotes
            ? reviewedAt
            : claim.lastReviewedDate,
        nextReviewDate:
          input.nextReviewAt ?? input.nextReviewDate ?? claim.nextReviewDate,
        reviewOwner: input.reviewOwner ?? claim.reviewOwner,
        reviewNotes: input.reviewNotes ?? claim.reviewNotes,
        revisionHistory:
          input.realizationStatus ||
          input.status ||
          input.confidence ||
          input.attribution ||
          input.attributionStrength
            ? [
                ...(claim.revisionHistory ?? []),
                {
                  id: `revision-${randomUUID()}`,
                  revisedAt: new Date().toISOString(),
                  previousRealizationStatus: claim.realizationStatus,
                  revisedRealizationStatus:
                    input.realizationStatus ??
                    input.status ??
                    claim.realizationStatus,
                  previousForecastedImpact: claim.forecastedImpact,
                  revisedForecastedImpact: claim.forecastedImpact,
                  revisionSummary:
                    input.auditNote ??
                    input.reviewNotes ??
                    'Claim review updated from Roadmap Value Governance.',
                  revisedBy: input.actorName,
                },
              ]
            : claim.revisionHistory,
      };
    });
    return this.updateValueItem(valueItemId, { contributionClaims: claims });
  }

  async addEvidenceSignal(
    valueItemId: string,
    claimId: string,
    input: AddEvidenceSignalRequest,
  ): Promise<EnrichedValueItem> {
    const item = await this.requireValueItem(valueItemId);
    const claims = this.updateContributionClaim(item, claimId, (claim) => {
      const signal: EvidenceSignal = {
        id: `evidence-${randomUUID()}`,
        contributionClaimId: claim.id,
        programId: claim.programId,
        initiativeId: claim.initiativeId ?? item.initiativeId,
        valueItemId,
        evidenceType: input.evidenceType ?? 'realization_review',
        signalName: input.signalName,
        signalSummary: input.signalSummary,
        relatedOutcomeMetricId: claim.outcomeMetricId,
        relatedLeadingIndicatorId: claim.leadingIndicatorIds?.[0],
        unitOfMeasure: input.unitOfMeasure,
        displayValue: input.displayValue,
        timeWindow: input.timeWindow ?? new Date().toISOString().slice(0, 10),
        sourceLabel: input.sourceLabel,
        sourceSystem: input.sourceSystem,
        freshness: input.freshness,
        operationalUnit: input.operationalUnit,
        site: input.site,
        plant: input.plant,
        productionLine: input.productionLine,
        manufacturingCell: input.manufacturingCell,
        supplierName: input.supplierName,
        productFamily: input.productFamily,
        customerSegment: input.customerSegment,
        reviewOwner: input.reviewOwner,
        nextProofStep: input.nextProofStep,
        confidence: input.confidence ?? 'medium',
        evidenceStrength: input.evidenceStrength ?? 'moderate',
        notes: input.notes,
      };
      return {
        ...claim,
        evidenceSignalIds: [
          ...new Set([...(claim.evidenceSignalIds ?? []), signal.id]),
        ],
        evidenceSignals: [...(claim.evidenceSignals ?? []), signal],
      };
    });
    return this.updateValueItem(valueItemId, { contributionClaims: claims });
  }

  async patchEvidenceSignal(
    valueItemId: string,
    claimId: string,
    evidenceSignalId: string,
    input: PatchEvidenceSignalRequest,
  ): Promise<EnrichedValueItem> {
    const item = await this.requireValueItem(valueItemId);
    const claims = this.updateContributionClaim(item, claimId, (claim) => {
      const signals = claim.evidenceSignals ?? [];
      if (!signals.some((signal) => signal.id === evidenceSignalId)) {
        throw new NotFoundException(
          `Evidence signal ${evidenceSignalId} was not found.`,
        );
      }
      return {
        ...claim,
        evidenceSignals: signals.map((signal) =>
          signal.id === evidenceSignalId
            ? {
                ...signal,
                sourceLabel: input.sourceLabel ?? signal.sourceLabel,
                sourceSystem: input.sourceSystem ?? signal.sourceSystem,
                freshness: input.freshness ?? signal.freshness,
                operationalUnit:
                  input.operationalUnit ?? signal.operationalUnit,
                site: input.site ?? signal.site,
                plant: input.plant ?? signal.plant,
                productionLine: input.productionLine ?? signal.productionLine,
                manufacturingCell:
                  input.manufacturingCell ?? signal.manufacturingCell,
                supplierName: input.supplierName ?? signal.supplierName,
                productFamily: input.productFamily ?? signal.productFamily,
                customerSegment:
                  input.customerSegment ?? signal.customerSegment,
                reviewOwner: input.reviewOwner ?? signal.reviewOwner,
                nextProofStep: input.nextProofStep ?? signal.nextProofStep,
                evidenceStrength:
                  input.evidenceStrength ?? signal.evidenceStrength,
                confidence: input.confidence ?? signal.confidence,
                notes: input.notes ?? signal.notes,
                signalName: input.signalName ?? signal.signalName,
                signalSummary: input.signalSummary ?? signal.signalSummary,
                displayValue: input.displayValue ?? signal.displayValue,
                timeWindow: input.timeWindow ?? signal.timeWindow,
              }
            : signal,
        ),
      };
    });
    return this.updateValueItem(valueItemId, { contributionClaims: claims });
  }

  async listRepairActions(
    filters: RepairActionFilters = {},
  ): Promise<RepairAction[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    if (filters.scopeType) {
      values.push(filters.scopeType);
      conditions.push(`scope_type = $${values.length}`);
    }
    if (filters.scopeId) {
      values.push(filters.scopeId);
      conditions.push(`scope_id = $${values.length}`);
    }
    if (filters.status) {
      values.push(filters.status);
      conditions.push(`status = $${values.length}`);
    }
    if (!filters.includeResolved) {
      conditions.push(`status <> 'resolved'`);
    }
    const result = await this.pool.query(
      `select *
       from repair_actions
       ${conditions.length ? `where ${conditions.join(' and ')}` : ''}
       order by
         case priority
           when 'executive_attention' then 0
           when 'high' then 1
           when 'medium' then 2
           else 3
         end,
         updated_at desc`,
      values,
    );
    const auditMap = await this.repairAuditEventsByAction(
      result.rows.map((row) => String(row.id)),
    );
    return result.rows.map((row) =>
      this.mapRepairAction(row, auditMap.get(String(row.id)) ?? []),
    );
  }

  async createRepairAction(
    input: CreateRepairActionRequest,
  ): Promise<RepairAction> {
    const actor = input.actorName ?? (await this.currentUser()).displayName;
    const result = await this.pool.query(
      `insert into repair_actions (
        scope_type, scope_id, issue_type, title, description,
        recommended_next_step, status, priority, owner_name, due_date,
        program_id, initiative_id, value_item_id, contribution_claim_id,
        evidence_signal_id, outcome_metric_id, business_context
      )
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       returning id`,
      [
        input.scopeType,
        input.scopeId,
        input.issueType,
        input.title,
        input.description,
        input.recommendedNextStep,
        input.ownerName ? 'assigned' : 'open',
        input.priority ?? 'medium',
        input.ownerName ?? null,
        input.dueDate ?? null,
        input.programId ?? null,
        input.initiativeId ?? null,
        input.valueItemId ?? null,
        input.contributionClaimId ?? null,
        input.evidenceSignalId ?? null,
        input.outcomeMetricId ?? null,
        input.businessContext ?? null,
      ],
    );
    const id = String(result.rows[0].id);
    await this.insertRepairAuditEvent(
      id,
      'created',
      'Governance repair action created.',
      actor,
    );
    if (input.ownerName) {
      await this.insertRepairAuditEvent(
        id,
        'assigned',
        `Assigned owner: ${input.ownerName}.`,
        actor,
      );
    }
    return this.requireRepairAction(id);
  }

  async updateRepairAction(
    id: string,
    input: UpdateRepairActionRequest,
  ): Promise<RepairAction> {
    const current = await this.requireRepairAction(id);
    const actor = input.actorName ?? (await this.currentUser()).displayName;
    const ownerChanged =
      input.ownerName !== undefined && input.ownerName !== current.ownerName;
    const nextStatus =
      input.status ??
      (ownerChanged && current.status === 'open' ? 'assigned' : current.status);
    await this.pool.query(
      `update repair_actions
       set title = $1,
           description = $2,
           recommended_next_step = $3,
           status = $4,
           priority = $5,
           owner_name = $6,
           due_date = $7,
           business_context = $8,
           resolved_at = case when $4 = 'resolved' and status <> 'resolved' then now() when $4 = 'reopened' then null else resolved_at end,
           reopened_at = case when $4 = 'reopened' and status <> 'reopened' then now() else reopened_at end,
           updated_at = now()
       where id = $9`,
      [
        input.title ?? current.title,
        input.description ?? current.description,
        input.recommendedNextStep ?? current.recommendedNextStep,
        nextStatus,
        input.priority ?? current.priority,
        input.ownerName ?? current.ownerName ?? null,
        input.dueDate ?? current.dueDate ?? null,
        input.businessContext ?? current.businessContext ?? null,
        id,
      ],
    );
    if (ownerChanged) {
      await this.insertRepairAuditEvent(
        id,
        'assigned',
        input.note ?? `Assigned owner: ${input.ownerName ?? 'Unassigned'}.`,
        actor,
      );
    }
    if (nextStatus !== current.status) {
      await this.insertRepairAuditEvent(
        id,
        this.eventForStatus(nextStatus),
        input.note ?? `Status changed from ${current.status} to ${nextStatus}.`,
        actor,
      );
    }
    if (!ownerChanged && nextStatus === current.status && input.note) {
      await this.insertRepairAuditEvent(
        id,
        'review_recorded',
        input.note,
        actor,
      );
    }
    return this.requireRepairAction(id);
  }

  async recordRepairActionReview(
    id: string,
    input: RecordRepairActionReviewRequest,
  ): Promise<RepairAction> {
    const current = await this.requireRepairAction(id);
    const actor = input.actorName ?? (await this.currentUser()).displayName;
    const nextStatus =
      input.status ??
      (current.status === 'resolved' ? current.status : 'in_review');
    await this.pool.query(
      `update repair_actions
       set status = $1,
           resolved_at = case when $1 = 'resolved' and status <> 'resolved' then now() else resolved_at end,
           updated_at = now()
       where id = $2`,
      [nextStatus, id],
    );
    await this.insertRepairAuditEvent(id, 'review_recorded', input.note, actor);
    if (nextStatus !== current.status) {
      await this.insertRepairAuditEvent(
        id,
        this.eventForStatus(nextStatus),
        `Status changed from ${current.status} to ${nextStatus} after review.`,
        actor,
      );
    }
    return this.requireRepairAction(id);
  }

  async appendRepairActionAuditEvent(
    actionId: string,
    event: Omit<RepairActionAuditEvent, 'id' | 'actionId' | 'createdAt'>,
  ): Promise<RepairAction> {
    await this.requireRepairAction(actionId);
    await this.insertRepairAuditEvent(
      actionId,
      event.eventType,
      event.note,
      event.actorName ?? (await this.currentUser()).displayName,
    );
    await this.pool.query(
      'update repair_actions set updated_at = now() where id = $1',
      [actionId],
    );
    return this.requireRepairAction(actionId);
  }

  async listCategories(): Promise<ValueCategory[]> {
    const result = await this.pool.query(
      'select * from value_categories where is_active = true order by sort_order nulls last, category_name',
    );
    return result.rows.map((row) => this.mapCategory(row));
  }

  async createCategory(
    input: CreateValueTemplateCategoryRequest,
  ): Promise<ValueCategory> {
    const result = await this.pool.query(
      `insert into value_categories (category_key, category_name, short_name, description, color_token, icon_name, is_seeded)
       values ($1, $2, $3, $4, $5, $6, false)
       returning *`,
      [
        slug(input.categoryName),
        input.categoryName,
        input.shortName ?? input.categoryName,
        input.description ?? '',
        input.colorToken ?? '#0f8f84',
        input.iconKey ?? 'target',
      ],
    );
    return this.mapCategory(result.rows[0]);
  }

  async updateCategory(
    id: string,
    input: UpdateValueTemplateCategoryRequest,
  ): Promise<ValueCategory> {
    const current = (await this.listCategories()).find(
      (candidate) => candidate.id === id,
    );
    if (!current) {
      throw new NotFoundException(`Category ${id} was not found.`);
    }
    const result = await this.pool.query(
      `update value_categories
       set category_key = $1,
           category_name = $2,
           short_name = $3,
           description = $4,
           color_token = $5,
           icon_name = $6,
           is_active = $7,
           updated_at = now()
       where id = $8
       returning *`,
      [
        input.categoryName ? slug(input.categoryName) : current.categoryKey,
        input.categoryName ?? current.categoryName,
        input.shortName ?? current.shortName ?? current.categoryName,
        input.description ?? current.description,
        input.colorToken ?? current.colorToken,
        input.iconKey ?? current.iconKey ?? 'target',
        input.isActive ?? true,
        id,
      ],
    );
    return this.mapCategory(result.rows[0]);
  }

  async listSubTypes(categoryId?: string): Promise<ValueSubType[]> {
    const result = await this.pool.query(
      `select * from value_subtypes where is_active = true and ($1::uuid is null or value_category_id = $1::uuid) order by sort_order nulls last, subtype_name`,
      [categoryId ?? null],
    );
    return result.rows.map((row) => this.mapSubType(row));
  }

  async createSubType(
    input: CreateValueTemplateSubtypeRequest,
  ): Promise<ValueSubType> {
    const result = await this.pool.query(
      `insert into value_subtypes (value_category_id, subtype_key, subtype_name, short_name, description, is_seeded)
       values ($1, $2, $3, $4, $5, false)
       returning *`,
      [
        input.valueCategoryId,
        slug(input.subtypeName),
        input.subtypeName,
        input.shortName ?? input.subtypeName,
        input.description ?? '',
      ],
    );
    return this.mapSubType(result.rows[0]);
  }

  async updateSubType(
    id: string,
    input: UpdateValueTemplateSubtypeRequest,
  ): Promise<ValueSubType> {
    const current = (await this.listSubTypes()).find(
      (candidate) => candidate.id === id,
    );
    if (!current) {
      throw new NotFoundException(`Subtype ${id} was not found.`);
    }
    const result = await this.pool.query(
      `update value_subtypes
       set value_category_id = $1,
           subtype_key = $2,
           subtype_name = $3,
           short_name = $4,
           description = $5,
           is_active = $6,
           updated_at = now()
       where id = $7
       returning *`,
      [
        input.valueCategoryId ?? current.valueCategoryId,
        input.subtypeName ? slug(input.subtypeName) : current.subtypeKey,
        input.subtypeName ?? current.subtypeName,
        input.shortName ?? current.shortName ?? current.subtypeName,
        input.description ?? current.description,
        input.isActive ?? true,
        id,
      ],
    );
    return this.mapSubType(result.rows[0]);
  }

  async listTemplates(filters: TemplateFilters = {}): Promise<ValueTemplate[]> {
    const conditions = ['vt.is_active = true'];
    const values: unknown[] = [];
    if (filters.valueCategoryId) {
      values.push(filters.valueCategoryId);
      conditions.push(`vt.value_category_id = $${values.length}`);
    }
    if (filters.valueSubTypeId) {
      values.push(filters.valueSubTypeId);
      conditions.push(`vt.value_subtype_id = $${values.length}`);
    }
    if (filters.search) {
      values.push(`%${filters.search.toLowerCase()}%`);
      conditions.push(
        `(lower(vt.template_name) like $${values.length}
          or lower(coalesce(vt.short_label, '')) like $${values.length}
          or lower(coalesce(vt.default_title, '')) like $${values.length}
          or lower(coalesce(vt.short_title, '')) like $${values.length}
          or lower(vt.default_outcome_statement) like $${values.length}
          or lower(c.category_name) like $${values.length}
          or lower(st.subtype_name) like $${values.length}
          or lower(coalesce(vt.functional_scope, '')) like $${values.length}
          or lower(coalesce(vt.industry_scope, '')) like $${values.length}
          or lower(vt.suggested_kpi_keywords::text) like $${values.length}
          or lower(vt.kpi_tags::text) like $${values.length}
          or lower(vt.suggested_kpis::text) like $${values.length})`,
      );
    }
    if (filters.kpiTag) {
      values.push(JSON.stringify(filters.kpiTag));
      conditions.push(
        `vt.kpi_tags @> ('[' || $${values.length}::text || ']')::jsonb`,
      );
    }
    if (filters.measureStyle) {
      values.push(filters.measureStyle);
      conditions.push(`vt.measure_style = $${values.length}`);
    }
    if (filters.evidenceType) {
      values.push(filters.evidenceType);
      conditions.push(`vt.evidence_type = $${values.length}`);
    }
    if (filters.source === 'seeded' || filters.onlySeeded) {
      conditions.push('vt.is_system_template = true');
    }
    if (filters.source === 'custom' || filters.onlyCustom) {
      conditions.push('vt.is_system_template = false');
    }
    if (filters.hasSuggestedKpis) {
      conditions.push('jsonb_array_length(vt.suggested_kpis) > 0');
    }
    const result = await this.pool.query(
      `select vt.*
       from value_templates vt
       join value_categories c on c.id = vt.value_category_id
       left join value_subtypes st on st.id = vt.value_subtype_id
       where ${conditions.join(' and ')}
       order by c.sort_order nulls last, st.sort_order nulls last, vt.template_name`,
      values,
    );
    return result.rows.map((row) => this.mapTemplate(row));
  }

  async createTemplate(
    input: CreateValueTemplateRequest,
  ): Promise<ValueTemplate> {
    const result = await this.pool.query(
      `insert into value_templates (
        value_category_id, value_subtype_id, template_name, short_label,
        default_title, short_title, default_outcome_statement, default_description,
        default_quantification_type, default_beneficiary_type, impact_types,
        evidence_type, measure_style, kpi_tags, suggested_kpis, default_needle_mover_score,
        suggested_kpi_keywords, industry_scope, functional_scope, is_system_template, version
      )
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, $14::jsonb, $15::jsonb, $16, $17::jsonb, $18, $19, false, 1)
       returning *`,
      [
        input.valueCategoryId,
        input.valueSubTypeId || null,
        input.templateName ?? input.defaultTitle,
        input.shortLabel ?? input.shortTitle ?? input.defaultTitle,
        input.defaultTitle,
        input.shortTitle ?? input.defaultTitle,
        input.defaultOutcomeStatement,
        input.defaultDescription ?? '',
        input.defaultQuantificationType ?? 'qualitative',
        input.defaultBeneficiaryType ?? 'internal_operations',
        JSON.stringify(input.impactTypes ?? ['Visibility']),
        input.evidenceType ?? 'Estimated',
        input.measureStyle ?? 'Partially Quantified',
        JSON.stringify(input.kpiTags ?? []),
        JSON.stringify(input.suggestedKpis ?? []),
        input.defaultNeedleMoverScore ?? 6,
        JSON.stringify(input.suggestedKpiKeywords ?? input.kpiTags ?? []),
        input.industryScope ?? 'custom',
        input.functionalScope ?? 'custom',
      ],
    );
    return this.mapTemplate(result.rows[0]);
  }

  async updateTemplate(
    id: string,
    input: UpdateValueTemplateRequest,
  ): Promise<ValueTemplate> {
    const current = await this.getTemplate(id);
    const result = await this.pool.query(
      `update value_templates
       set value_category_id = $1,
           value_subtype_id = $2,
           template_name = $3,
           short_label = $4,
           default_title = $5,
           short_title = $6,
           default_outcome_statement = $7,
           default_description = $8,
           default_quantification_type = $9,
           default_beneficiary_type = $10,
           impact_types = $11::jsonb,
           evidence_type = $12,
           measure_style = $13,
           kpi_tags = $14::jsonb,
           suggested_kpis = $15::jsonb,
           default_needle_mover_score = $16,
           suggested_kpi_keywords = $17::jsonb,
           industry_scope = $18,
           functional_scope = $19,
           is_active = $20,
           version = version + 1,
           updated_at = now()
       where id = $21
       returning *`,
      [
        input.valueCategoryId ?? current.valueCategoryId,
        (input.valueSubTypeId ?? current.valueSubTypeId) || null,
        input.templateName ?? current.templateName,
        input.shortLabel ?? input.shortTitle ?? current.shortLabel,
        input.defaultTitle ?? current.defaultTitle,
        input.shortTitle ??
          current.shortTitle ??
          current.displayTitle ??
          current.defaultTitle,
        input.defaultOutcomeStatement ?? current.defaultOutcomeStatement,
        input.defaultDescription ?? current.defaultDescription ?? '',
        input.defaultQuantificationType ?? current.defaultQuantificationType,
        input.defaultBeneficiaryType ?? current.defaultBeneficiaryType,
        JSON.stringify(input.impactTypes ?? current.impactTypes ?? []),
        input.evidenceType ?? current.evidenceType ?? 'Estimated',
        input.measureStyle ?? current.measureStyle ?? 'Partially Quantified',
        JSON.stringify(input.kpiTags ?? current.kpiTags ?? []),
        JSON.stringify(input.suggestedKpis ?? current.suggestedKpis ?? []),
        input.defaultNeedleMoverScore ?? current.defaultNeedleMoverScore ?? 6,
        JSON.stringify(
          input.suggestedKpiKeywords ?? current.suggestedKpiKeywords,
        ),
        input.industryScope ?? current.industryScope,
        input.functionalScope ?? current.functionalScope,
        input.isActive ?? current.isActive ?? true,
        id,
      ],
    );
    return this.mapTemplate(result.rows[0]);
  }

  async duplicateTemplate(id: string): Promise<ValueTemplate> {
    const template = await this.getTemplate(id);
    return this.createTemplate({
      valueCategoryId: template.valueCategoryId,
      valueSubTypeId: template.valueSubTypeId,
      templateName: `${template.templateName} copy`,
      shortLabel: template.shortLabel,
      defaultTitle: template.defaultTitle,
      shortTitle: template.shortTitle ?? template.displayTitle,
      defaultOutcomeStatement: template.defaultOutcomeStatement,
      defaultDescription: template.defaultDescription,
      defaultQuantificationType: template.defaultQuantificationType,
      defaultBeneficiaryType: template.defaultBeneficiaryType,
      impactTypes: template.impactTypes,
      evidenceType: template.evidenceType,
      measureStyle: template.measureStyle,
      kpiTags: template.kpiTags,
      suggestedKpis: template.suggestedKpis,
      defaultNeedleMoverScore: template.defaultNeedleMoverScore,
      suggestedKpiKeywords: template.suggestedKpiKeywords,
      industryScope: template.industryScope,
      functionalScope: template.functionalScope,
    });
  }

  async listKpis(search?: string): Promise<Kpi[]> {
    const result = await this.pool.query(
      `select * from kpis
       where is_active = true and ($1::text is null or lower(kpi_name || ' ' || coalesce(description, '')) like $1)
       order by kpi_name`,
      [search ? `%${search.toLowerCase()}%` : null],
    );
    return result.rows.map((row) => this.mapKpi(row));
  }

  async listSavedViews(): Promise<SavedCadenceView[]> {
    const actor = await this.currentUser();
    const result = await this.pool.query(
      `select * from saved_views
       where user_id is null or user_id = $1
       order by updated_at desc, name`,
      [actor.id],
    );
    return result.rows.map((row) => this.mapSavedView(row));
  }

  async createSavedView(input: {
    name: string;
    surfaceType: SavedViewSurfaceType;
    state: SavedCadenceView['state'];
  }): Promise<SavedCadenceView> {
    const actor = await this.currentUser();
    const result = await this.pool.query(
      `insert into saved_views (user_id, name, surface_type, state_json)
       values ($1, $2, $3, $4::jsonb)
       returning *`,
      [actor.id, input.name, input.surfaceType, JSON.stringify(input.state)],
    );
    return this.mapSavedView(result.rows[0]);
  }

  async updateSavedView(
    id: string,
    input: UpdateSavedViewRequest,
  ): Promise<SavedCadenceView> {
    const actor = await this.currentUser();
    const result = await this.pool.query(
      `update saved_views
       set
        name = coalesce($3, name),
        surface_type = coalesce($4, surface_type),
        state_json = coalesce($5::jsonb, state_json),
        updated_at = now()
       where id = $1 and (user_id is null or user_id = $2)
       returning *`,
      [
        id,
        actor.id,
        input.name ?? null,
        input.surfaceType ?? null,
        input.state ? JSON.stringify(input.state) : null,
      ],
    );
    if (!result.rows[0]) {
      throw new NotFoundException(`Saved view ${id} was not found.`);
    }
    return this.mapSavedView(result.rows[0]);
  }

  async deleteSavedView(id: string): Promise<{ success: true }> {
    const actor = await this.currentUser();
    const result = await this.pool.query(
      'delete from saved_views where id = $1 and (user_id is null or user_id = $2)',
      [id, actor.id],
    );
    if (!result.rowCount) {
      throw new NotFoundException(`Saved view ${id} was not found.`);
    }
    return { success: true };
  }

  async timeline(filters: TimelineFilters): Promise<TimelineResponse> {
    const preset = normalizeTimelinePreset(filters);
    const storyWindow = resolveStoryWindow(filters);
    const fallbackWindow = this.defaultTimelineRange(preset, storyWindow);
    const startDate = filters.startDate ?? fallbackWindow.startDate;
    const endDate = filters.endDate ?? fallbackWindow.endDate;
    const minImpact = this.minimumImpact(filters.impactScore, preset);
    const programIds = this.programIdArray(filters);
    const [programs, initiatives, valueItems] = await Promise.all([
      this.listPrograms(),
      this.listInitiatives({
        businessAreaId: filters.businessAreaId,
        programIds,
      }),
      this.listValueItems({
        valueCategoryId: filters.valueCategoryId,
        businessAreaId: filters.businessAreaId,
        programIds,
        impactScore: String(minImpact),
        confidence: filters.confidence,
        startDate,
        endDate,
      }),
    ]);
    const programRows = programs
      .filter(
        (program) => !programIds.length || programIds.includes(program.id),
      )
      .filter(
        (program) =>
          !filters.businessAreaId ||
          program.businessAreaId === filters.businessAreaId ||
          initiatives.some(
            (initiative) =>
              initiative.programId === program.id &&
              initiative.businessAreaId === filters.businessAreaId,
          ),
      )
      .map((program) => {
        const rows = initiatives
          .filter((initiative) => initiative.programId === program.id)
          .map((initiative) => ({
            ...initiative,
            valueMarkers: valueItems
              .filter((item) => item.initiativeId === initiative.id)
              .filter((item) => this.matchesPreset(item, preset, storyWindow))
              .map((item) => this.toTimelineMarker(item, storyWindow)),
          }))
          .filter(
            (initiative) =>
              initiative.valueMarkers.length > 0 ||
              (!filters.valueCategoryId && preset === 'full'),
          );
        const impacts = rows.flatMap((initiative) =>
          initiative.valueMarkers.map((marker) => marker.impactScore),
        );
        return {
          ...program,
          initiatives: rows,
          valueItemCount: impacts.length,
          averageImpactScore: this.average(impacts),
        };
      })
      .filter((program) => program.initiatives.length > 0);
    return {
      timeWindow: { startDate, endDate, view: filters.view ?? 'year' },
      preset,
      storyWindow,
      programs: programRows,
    };
  }

  async dashboard(filters: DashboardFilters = {}): Promise<DashboardSummary> {
    const preset = normalizeTimelinePreset(filters);
    const storyWindow = resolveStoryWindow(filters);
    const minImpact = this.minimumImpact(filters.impactScore, preset);
    const programIds = this.programIdArray(filters);
    const [programs, initiatives, valueItems, categories, kpis, businessAreas] =
      await Promise.all([
        this.listPrograms(),
        this.listInitiatives({
          businessAreaId: filters.businessAreaId,
          programIds,
        }),
        this.listValueItems({
          businessAreaId: filters.businessAreaId,
          programIds,
          valueCategoryId: filters.valueCategoryId,
          impactScore: String(minImpact),
          confidence: filters.confidence,
          startDate: filters.startDate,
          endDate: filters.endDate,
        }),
        this.listCategories(),
        this.listKpis(),
        this.listBusinessAreas(),
      ]);
    const scopedValueItems = valueItems.filter((item) =>
      this.matchesPreset(item, preset, storyWindow),
    );
    const markers = scopedValueItems.map((item) =>
      this.toTimelineMarker(item, storyWindow),
    );
    const visibleInitiativeIds = new Set(
      scopedValueItems.map((item) => item.initiativeId),
    );
    const visibleProgramIds = new Set(
      initiatives
        .filter((initiative) => visibleInitiativeIds.has(initiative.id))
        .map((initiative) => initiative.programId),
    );
    const scopedPrograms = programs
      .filter(
        (program) => !programIds.length || programIds.includes(program.id),
      )
      .filter(
        (program) =>
          !filters.businessAreaId ||
          program.businessAreaId === filters.businessAreaId ||
          initiatives.some(
            (initiative) =>
              initiative.programId === program.id &&
              initiative.businessAreaId === filters.businessAreaId,
          ),
      )
      .filter(
        (program) =>
          visibleProgramIds.has(program.id) ||
          (preset === 'full' && !filters.valueCategoryId),
      );
    const scopedInitiatives = initiatives.filter(
      (initiative) =>
        visibleInitiativeIds.has(initiative.id) ||
        (preset === 'full' && !filters.valueCategoryId),
    );
    return {
      totals: {
        programCount: scopedPrograms.length,
        initiativeCount: scopedInitiatives.length,
        valueItemCount: scopedValueItems.length,
        averageImpactScore: this.average(
          scopedValueItems.map((item) => item.impactScore),
        ),
        highImpactCount: scopedValueItems.filter(
          (item) => item.impactScore >= NEEDLE_MOVER_HIGH_THRESHOLD,
        ).length,
      },
      storyWindow,
      recentValueItems: markers
        .filter((item) => item.timing === 'recent')
        .sort((a, b) => b.startDate.localeCompare(a.startDate))
        .slice(0, 5),
      upcomingValueItems: markers
        .filter((item) => item.timing === 'upcoming')
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
        .slice(0, 5),
      categoryDistribution: categories
        .map((category) => {
          const items = scopedValueItems.filter(
            (item) => item.valueCategoryId === category.id,
          );
          return {
            categoryId: category.id,
            categoryName: category.categoryName,
            count: items.length,
            impactTotal: items.reduce(
              (total, item) => total + item.impactScore,
              0,
            ),
          };
        })
        .filter((row) => row.count > 0)
        .sort((a, b) => b.impactTotal - a.impactTotal),
      impactDistribution: scoreDistribution(
        scopedValueItems.map((item) => item.impactScore),
      ),
      topInitiatives: scopedInitiatives
        .map((initiative) => ({
          id: initiative.id,
          title: initiative.title,
          valueItemCount: scopedValueItems.filter(
            (item) => item.initiativeId === initiative.id,
          ).length,
          averageImpactScore: this.average(
            scopedValueItems
              .filter((item) => item.initiativeId === initiative.id)
              .map((item) => item.impactScore),
          ),
          businessAreaName:
            businessAreas.find((area) => area.id === initiative.businessAreaId)
              ?.name ?? 'Unassigned',
        }))
        .sort((a, b) => b.averageImpactScore - a.averageImpactScore)
        .slice(0, 5),
      kpiAlignment: kpis
        .map((kpi) => ({
          kpiId: kpi.id,
          kpiName: kpi.kpiName,
          unitOfMeasure: kpi.unitOfMeasure,
          linkedValueItemCount: scopedValueItems.filter((item) =>
            item.kpiIds.includes(kpi.id),
          ).length,
          impactTotal: scopedValueItems
            .filter((item) => item.kpiIds.includes(kpi.id))
            .reduce((total, item) => total + item.impactScore, 0),
        }))
        .filter((row) => row.linkedValueItemCount > 0)
        .sort((a, b) => b.linkedValueItemCount - a.linkedValueItemCount),
    };
  }

  private async findUserByEmail(email: string): Promise<UserSummary | null> {
    const result = await this.pool.query(
      `select u.*, array_remove(array_agg(r.role_key order by r.role_key), null) as roles
       from users u
       left join user_roles ur on ur.user_id = u.id
       left join roles r on r.id = ur.role_id
       where lower(u.email) = lower($1) and u.is_active = true
       group by u.id
       limit 1`,
      [email],
    );
    return result.rows[0] ? this.mapUser(result.rows[0]) : null;
  }

  private async kpisByValueItem(valueItemIds: string[]) {
    const map = new Map<string, Kpi[]>();
    if (!valueItemIds.length) {
      return map;
    }
    const result = await this.pool.query(
      `select vik.incremental_value_item_id, k.*
       from incremental_value_item_kpis vik
       join kpis k on k.id = vik.kpi_id
       where vik.incremental_value_item_id = any($1::uuid[])`,
      [valueItemIds],
    );
    for (const row of result.rows) {
      const valueItemId = String(row.incremental_value_item_id);
      const existing = map.get(valueItemId) ?? [];
      existing.push(this.mapKpi(row));
      map.set(valueItemId, existing);
    }
    return map;
  }

  private async replaceValueItemKpis(
    client: PoolClient,
    valueItemId: string,
    kpiIds: string[],
  ) {
    await client.query(
      'delete from incremental_value_item_kpis where incremental_value_item_id = $1',
      [valueItemId],
    );
    for (const kpiId of kpiIds) {
      await client.query(
        'insert into incremental_value_item_kpis (incremental_value_item_id, kpi_id) values ($1, $2) on conflict do nothing',
        [valueItemId, kpiId],
      );
    }
  }

  private async backfillNormalizedContributionEvidence() {
    const result = await this.pool.query(
      `select vi.id, vi.contribution_claims
       from incremental_value_items vi
       where vi.is_deleted = false
         and jsonb_array_length(vi.contribution_claims) > 0
         and not exists (
           select 1
           from contribution_claims cc
           where cc.value_item_id = vi.id
         )`,
    );
    if (!result.rows.length) {
      return;
    }

    const client = await this.pool.connect();
    try {
      await client.query('begin');
      for (const row of result.rows) {
        await this.replaceNormalizedContributionClaims(
          client,
          String(row.id),
          this.valueItemContributionClaims(row.contribution_claims),
        );
      }
      await client.query('commit');
    } catch (error) {
      await client.query('rollback');
      throw error;
    } finally {
      client.release();
    }
  }

  private async replaceNormalizedContributionClaims(
    client: PoolClient,
    valueItemId: string,
    claims: ValueItemContributionClaim[],
  ) {
    await client.query(
      'delete from contribution_claims where value_item_id = $1',
      [valueItemId],
    );
    const normalized = normalizeContributionClaimsForValueItem(
      valueItemId,
      claims,
    );

    for (const record of normalized.contributionClaims) {
      const claim = record.claim;
      await client.query(
        `insert into contribution_claims (
          id, value_item_id, program_id, initiative_id, outcome_metric_id,
          contribution_type, attribution_strength, realization_status, confidence,
          review_cadence, next_review_date, last_reviewed_date, review_owner,
          additive_safe, additive_warning, forecasted_impact, evidence_signal_ids,
          claim_payload, sort_order
        )
         values (
          $1, $2, $3, $4, $5, $6, $7, $8, $9,
          $10, $11, $12, $13, $14, $15, $16::jsonb, $17::jsonb, $18::jsonb, $19
        )`,
        [
          claim.id,
          valueItemId,
          claim.programId ?? null,
          claim.initiativeId ?? null,
          claim.outcomeMetricId,
          claim.contributionType,
          claim.attributionStrength,
          claim.realizationStatus,
          claim.confidence,
          claim.reviewCadence ?? null,
          claim.nextReviewDate ?? null,
          claim.lastReviewedDate ?? null,
          claim.reviewOwner ?? null,
          claim.additiveSafe,
          claim.additiveWarning ?? null,
          claim.forecastedImpact
            ? JSON.stringify(claim.forecastedImpact)
            : null,
          JSON.stringify(claim.evidenceSignalIds ?? []),
          JSON.stringify(claim),
          record.sortOrder,
        ],
      );
    }

    for (const record of normalized.evidenceSignals) {
      const signal = record.signal;
      await client.query(
        `insert into evidence_signals (
          id, contribution_claim_id, value_item_id, program_id, initiative_id,
          evidence_type, signal_name, source_label, source_system, time_window,
          confidence, evidence_strength, evidence_payload, sort_order
        )
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, $14)`,
        [
          signal.id,
          record.contributionClaimId,
          valueItemId,
          signal.programId ?? null,
          signal.initiativeId ?? null,
          signal.evidenceType,
          signal.signalName,
          signal.sourceLabel ?? null,
          signal.sourceSystem ?? null,
          signal.timeWindow ?? null,
          signal.confidence,
          signal.evidenceStrength,
          JSON.stringify(signal),
          record.sortOrder,
        ],
      );
    }
  }

  private async contributionClaimsByValueItem(valueItemIds: string[]) {
    const map = new Map<string, ValueItemContributionClaim[]>();
    if (!valueItemIds.length) {
      return map;
    }
    const claimResult = await this.pool.query(
      `select *
       from contribution_claims
       where value_item_id = any($1::uuid[])
       order by value_item_id, sort_order, id`,
      [valueItemIds],
    );
    if (!claimResult.rows.length) {
      return map;
    }
    const evidenceResult = await this.pool.query(
      `select *
       from evidence_signals
       where value_item_id = any($1::uuid[])
       order by value_item_id, contribution_claim_id, sort_order, id`,
      [valueItemIds],
    );
    const claimRecords = claimResult.rows.map((row) =>
      this.mapContributionClaimRecord(row),
    );
    const evidenceRecords = evidenceResult.rows.map((row) =>
      this.mapEvidenceSignalRecord(row),
    );
    for (const valueItemId of valueItemIds) {
      const claims = claimRecords.filter(
        (record) => record.valueItemId === valueItemId,
      );
      if (!claims.length) {
        continue;
      }
      map.set(
        valueItemId,
        assembleContributionClaimsForValueItem(
          claims,
          evidenceRecords.filter(
            (record) => record.valueItemId === valueItemId,
          ),
        ),
      );
    }
    return map;
  }

  private mapUser(row: any): UserSummary {
    return {
      id: String(row.id),
      email: row.email,
      displayName: row.display_name,
      roles: row.roles?.length ? row.roles : ['contributor'],
      isActive: Boolean(row.is_active),
    };
  }

  private mapBusinessArea(row: any): BusinessArea {
    return {
      id: String(row.id),
      name: row.name,
      code: row.code ?? '',
      description: row.description ?? '',
    };
  }

  private mapProgram(row: any): Program {
    return {
      id: String(row.id),
      name: row.name,
      objective: row.objective ?? '',
      description: row.description ?? '',
      businessAreaId: String(row.business_area_id),
      ownerName: row.owner_name ?? '',
      sponsorName: row.sponsor_name ?? '',
      status: row.status ?? 'planned',
      strategicTheme: row.strategic_theme ?? '',
      startDate: this.dateString(row.start_date),
      endDate: this.dateString(row.end_date),
    };
  }

  private mapInitiative(row: any): Initiative {
    return {
      id: String(row.id),
      programId: String(row.program_id),
      parentInitiativeId: row.parent_initiative_id
        ? String(row.parent_initiative_id)
        : null,
      title: row.title,
      shortTitle: row.short_title ?? row.title,
      description: row.description ?? '',
      initiativeType: row.initiative_type,
      status: row.status,
      businessAreaId: String(row.business_area_id),
      owner: {
        id: String(row.owner_id ?? ''),
        email: row.owner_email ?? '',
        displayName: row.owner_display_name ?? 'Unassigned',
        roles: ['contributor'],
        isActive: Boolean(row.owner_is_active ?? true),
      },
      sponsorName: row.sponsor_name ?? '',
      beneficiarySummary: row.beneficiary_summary ?? '',
      startDate: this.dateString(row.start_date),
      endDate: this.dateString(row.end_date),
      valueItemCount: Number(row.value_item_count ?? 0),
      averageImpactScore: Number(row.average_impact_score ?? 0),
    };
  }

  private mapValueItem(
    row: any,
    linkedKPIs: Kpi[],
    normalizedContributionClaims?: ValueItemContributionClaim[],
  ): EnrichedValueItem {
    const initiative = this.mapInitiative({
      id: row.initiative_id_for_join,
      program_id: row.program_id,
      parent_initiative_id: row.parent_initiative_id,
      title: row.initiative_title,
      short_title: row.short_title,
      description: row.initiative_description,
      initiative_type: row.initiative_type,
      status: row.status,
      business_area_id: row.business_area_id,
      sponsor_name: row.sponsor_name,
      beneficiary_summary: row.beneficiary_summary,
      start_date: row.initiative_start_date,
      end_date: row.initiative_end_date,
      owner_id: row.owner_id,
      owner_email: row.owner_email,
      owner_display_name: row.owner_display_name,
      owner_is_active: row.owner_is_active,
      value_item_count: 0,
      average_impact_score: 0,
    });
    const item: IncrementalValueItem = {
      id: String(row.id),
      initiativeId: String(row.initiative_id),
      sourceTemplateId: row.source_template_id
        ? String(row.source_template_id)
        : undefined,
      sourceTemplateVersion: row.source_template_version
        ? Number(row.source_template_version)
        : undefined,
      sourceTemplateTitle: row.source_template_title ?? undefined,
      createdFromTemplateAt: row.created_from_template_at
        ? this.dateTimeString(row.created_from_template_at)
        : undefined,
      valueCategoryId: String(row.value_category_id),
      valueSubTypeId: row.value_subtype_id
        ? String(row.value_subtype_id)
        : undefined,
      title: row.title,
      outcomeStatement: row.outcome_statement,
      technicalInputSummary: row.technical_input_summary ?? undefined,
      impactScore: Number(row.impact_score),
      impactLabel: row.impact_label ?? impactLabel(Number(row.impact_score)),
      quantificationType: row.quantification_type,
      confidenceLevel: row.confidence_level ?? undefined,
      beneficiaryType: row.beneficiary_type ?? undefined,
      startDate: this.dateString(row.start_date),
      endDate: row.end_date ? this.dateString(row.end_date) : null,
      isPointInTime: Boolean(row.is_point_in_time),
      evidenceSummary: row.evidence_summary ?? undefined,
      notes: row.notes ?? undefined,
      kpiIds: linkedKPIs.map((kpi) => kpi.id),
      contributionClaims:
        normalizedContributionClaims ??
        this.valueItemContributionClaims(row.contribution_claims),
      createdBy: {
        id: String(row.created_by_id ?? ''),
        email: row.created_by_email ?? '',
        displayName: row.created_by_display_name ?? 'Unknown',
        roles: ['contributor'],
        isActive: Boolean(row.created_by_is_active ?? true),
      },
      updatedAt: this.dateTimeString(row.updated_at),
    };
    return {
      ...item,
      linkedKPIs,
      valueCategory: this.mapCategory({
        id: row.category_id,
        category_key: row.category_key,
        category_name: row.category_name,
        description: row.category_description,
        color_token: row.color_token,
      }),
      valueSubType: row.subtype_id
        ? this.mapSubType({
            id: row.subtype_id,
            value_category_id: row.value_category_id,
            subtype_key: row.subtype_key,
            subtype_name: row.subtype_name,
            description: row.subtype_description,
          })
        : undefined,
      initiative,
    };
  }

  private mapContributionClaimRecord(
    row: any,
  ): NormalizedContributionClaimRecord {
    const payload =
      this.jsonObject<ValueItemContributionClaim>(row.claim_payload) ??
      ({} as ValueItemContributionClaim);
    const evidenceSignalIds = this.jsonArray<string>(row.evidence_signal_ids);
    return {
      valueItemId: String(row.value_item_id),
      sortOrder: Number(row.sort_order ?? 0),
      claim: {
        ...payload,
        id: String(row.id),
        valueItemId: String(row.value_item_id),
        programId: row.program_id ?? payload.programId,
        initiativeId: row.initiative_id ?? payload.initiativeId,
        outcomeMetricId: row.outcome_metric_id ?? payload.outcomeMetricId,
        contributionType: row.contribution_type ?? payload.contributionType,
        attributionStrength:
          row.attribution_strength ?? payload.attributionStrength,
        realizationStatus: row.realization_status ?? payload.realizationStatus,
        confidence: row.confidence ?? payload.confidence,
        reviewCadence: row.review_cadence ?? payload.reviewCadence,
        nextReviewDate: row.next_review_date
          ? this.dateString(row.next_review_date)
          : payload.nextReviewDate,
        lastReviewedDate: row.last_reviewed_date
          ? this.dateString(row.last_reviewed_date)
          : payload.lastReviewedDate,
        reviewOwner: row.review_owner ?? payload.reviewOwner,
        additiveSafe: Boolean(row.additive_safe ?? payload.additiveSafe),
        additiveWarning: row.additive_warning ?? payload.additiveWarning,
        forecastedImpact:
          (this.jsonObject(
            row.forecasted_impact,
          ) as ValueItemContributionClaim['forecastedImpact']) ??
          payload.forecastedImpact,
        evidenceSignalIds,
      },
    };
  }

  private mapEvidenceSignalRecord(row: any): NormalizedEvidenceSignalRecord {
    const payload =
      this.jsonObject<EvidenceSignal>(row.evidence_payload) ??
      ({} as EvidenceSignal);
    return {
      valueItemId: String(row.value_item_id),
      contributionClaimId: String(row.contribution_claim_id),
      sortOrder: Number(row.sort_order ?? 0),
      signal: {
        ...payload,
        id: String(row.id),
        contributionClaimId: String(row.contribution_claim_id),
        valueItemId: String(row.value_item_id),
        programId: row.program_id ?? payload.programId,
        initiativeId: row.initiative_id ?? payload.initiativeId,
        evidenceType: row.evidence_type ?? payload.evidenceType,
        signalName: row.signal_name ?? payload.signalName,
        sourceLabel: row.source_label ?? payload.sourceLabel,
        sourceSystem: row.source_system ?? payload.sourceSystem,
        timeWindow: row.time_window ?? payload.timeWindow,
        confidence: row.confidence ?? payload.confidence,
        evidenceStrength: row.evidence_strength ?? payload.evidenceStrength,
      },
    };
  }

  private async requireValueItem(id: string): Promise<EnrichedValueItem> {
    const item = (await this.listValueItems()).find(
      (candidate) => candidate.id === id,
    );
    if (!item) {
      throw new NotFoundException(`Value item ${id} was not found.`);
    }
    return item;
  }

  private updateContributionClaim(
    item: IncrementalValueItem,
    claimId: string,
    update: (claim: ValueItemContributionClaim) => ValueItemContributionClaim,
  ) {
    const claims = item.contributionClaims ?? [];
    if (!claims.some((claim) => claim.id === claimId)) {
      throw new NotFoundException(
        `Contribution claim ${claimId} was not found.`,
      );
    }
    return claims.map((claim) =>
      claim.id === claimId ? update(claim) : claim,
    );
  }

  private async requireRepairAction(id: string): Promise<RepairAction> {
    const result = await this.pool.query(
      'select * from repair_actions where id = $1',
      [id],
    );
    if (!result.rows.length) {
      throw new NotFoundException(`Repair action ${id} was not found.`);
    }
    const auditMap = await this.repairAuditEventsByAction([id]);
    return this.mapRepairAction(result.rows[0], auditMap.get(id) ?? []);
  }

  private async repairAuditEventsByAction(actionIds: string[]) {
    const map = new Map<string, RepairActionAuditEvent[]>();
    if (!actionIds.length) {
      return map;
    }
    const result = await this.pool.query(
      `select *
       from repair_action_audit_events
       where action_id = any($1::text[])
       order by created_at asc`,
      [actionIds],
    );
    for (const row of result.rows) {
      const actionId = String(row.action_id);
      const event: RepairActionAuditEvent = {
        id: String(row.id),
        actionId,
        eventType: row.event_type,
        note: row.note ?? undefined,
        actorName: row.actor_name ?? undefined,
        createdAt: this.dateTimeString(row.created_at),
      };
      map.set(actionId, [...(map.get(actionId) ?? []), event]);
    }
    return map;
  }

  private async insertRepairAuditEvent(
    actionId: string,
    eventType: RepairActionAuditEventType,
    note?: string,
    actorName?: string,
  ) {
    await this.pool.query(
      `insert into repair_action_audit_events (action_id, event_type, note, actor_name)
       values ($1, $2, $3, $4)`,
      [actionId, eventType, note ?? null, actorName ?? null],
    );
  }

  private mapRepairAction(
    row: any,
    auditEvents: RepairActionAuditEvent[] = [],
  ): RepairAction {
    return {
      id: String(row.id),
      scopeType: row.scope_type,
      scopeId: row.scope_id,
      issueType: row.issue_type,
      title: row.title,
      description: row.description,
      recommendedNextStep: row.recommended_next_step,
      status: row.status,
      priority: row.priority,
      ownerName: row.owner_name ?? undefined,
      dueDate: row.due_date ? this.dateString(row.due_date) : undefined,
      resolvedAt: row.resolved_at
        ? this.dateTimeString(row.resolved_at)
        : undefined,
      reopenedAt: row.reopened_at
        ? this.dateTimeString(row.reopened_at)
        : undefined,
      createdAt: this.dateTimeString(row.created_at),
      updatedAt: this.dateTimeString(row.updated_at),
      auditEvents,
      programId: row.program_id ?? undefined,
      initiativeId: row.initiative_id ?? undefined,
      valueItemId: row.value_item_id ?? undefined,
      contributionClaimId: row.contribution_claim_id ?? undefined,
      evidenceSignalId: row.evidence_signal_id ?? undefined,
      outcomeMetricId: row.outcome_metric_id ?? undefined,
      businessContext: row.business_context ?? undefined,
    };
  }

  private eventForStatus(
    status: RepairAction['status'],
  ): RepairActionAuditEventType {
    if (status === 'resolved') return 'resolved';
    if (status === 'reopened') return 'reopened';
    return 'status_changed';
  }

  private mapCategory(row: any): ValueCategory {
    return {
      id: String(row.id),
      categoryKey: row.category_key,
      categoryName: row.category_name,
      shortName: row.short_name ?? row.category_name,
      displayName: row.short_name ?? row.category_name,
      description: row.description ?? '',
      colorToken: row.color_token ?? '#0f8f84',
      iconKey: row.icon_name ?? undefined,
      sortOrder: row.sort_order ? Number(row.sort_order) : undefined,
      isSeeded: row.is_seeded ?? true,
      createdAt: row.created_at
        ? this.dateTimeString(row.created_at)
        : undefined,
      updatedAt: row.updated_at
        ? this.dateTimeString(row.updated_at)
        : undefined,
    };
  }

  private mapSubType(row: any): ValueSubType {
    return {
      id: String(row.id),
      valueCategoryId: String(row.value_category_id),
      subtypeKey: row.subtype_key,
      subtypeName: row.subtype_name,
      shortName: row.short_name ?? row.subtype_name,
      displayName: row.short_name ?? row.subtype_name,
      description: row.description ?? '',
      sortOrder: row.sort_order ? Number(row.sort_order) : undefined,
      isSeeded: row.is_seeded ?? true,
      createdAt: row.created_at
        ? this.dateTimeString(row.created_at)
        : undefined,
      updatedAt: row.updated_at
        ? this.dateTimeString(row.updated_at)
        : undefined,
    };
  }

  private mapTemplate(row: any): ValueTemplate {
    return {
      id: String(row.id),
      valueCategoryId: String(row.value_category_id),
      valueSubTypeId: row.value_subtype_id ? String(row.value_subtype_id) : '',
      templateName: row.template_name,
      shortLabel: row.short_label ?? row.template_name,
      defaultTitle: row.default_title ?? row.template_name,
      shortTitle: row.short_title ?? row.default_title ?? row.template_name,
      displayTitle: row.short_title ?? row.default_title ?? row.template_name,
      defaultOutcomeStatement: row.default_outcome_statement,
      defaultDescription: row.default_description ?? undefined,
      defaultQuantificationType:
        row.default_quantification_type ?? 'qualitative',
      defaultBeneficiaryType:
        row.default_beneficiary_type ?? 'internal_operations',
      impactTypes: Array.isArray(row.impact_types) ? row.impact_types : [],
      evidenceType: row.evidence_type ?? 'Qualitative Proof',
      measureStyle: row.measure_style ?? 'Narrative',
      kpiTags: Array.isArray(row.kpi_tags) ? row.kpi_tags : [],
      suggestedKpis: Array.isArray(row.suggested_kpis)
        ? row.suggested_kpis
        : [],
      defaultNeedleMoverScore: row.default_needle_mover_score
        ? Number(row.default_needle_mover_score)
        : undefined,
      suggestedKpiKeywords: Array.isArray(row.suggested_kpi_keywords)
        ? row.suggested_kpi_keywords
        : [],
      industryScope: row.industry_scope ?? '',
      functionalScope: row.functional_scope ?? '',
      isSeeded: row.is_system_template ?? true,
      isActive: row.is_active ?? true,
      version: Number(row.version ?? 1),
      createdAt: row.created_at
        ? this.dateTimeString(row.created_at)
        : undefined,
      updatedAt: row.updated_at
        ? this.dateTimeString(row.updated_at)
        : undefined,
    };
  }

  private mapKpi(row: any): Kpi {
    return {
      id: String(row.id),
      kpiKey: row.kpi_key,
      kpiName: row.kpi_name,
      description: row.description ?? '',
      businessAreaId: row.business_area_id
        ? String(row.business_area_id)
        : undefined,
      unitOfMeasure: row.unit_of_measure ?? undefined,
    };
  }

  private mapSavedView(row: any): SavedCadenceView {
    return {
      id: String(row.id),
      name: row.name,
      surfaceType: row.surface_type,
      state: row.state_json ?? {},
      createdAt: this.dateTimeString(row.created_at),
      updatedAt: this.dateTimeString(row.updated_at),
    };
  }

  private toTimelineMarker(
    item: EnrichedValueItem,
    storyWindow = resolveStoryWindow(),
  ): TimelineMarker {
    return {
      id: item.id,
      title: item.title,
      outcomeStatement: item.outcomeStatement,
      technicalInputSummary: item.technicalInputSummary,
      startDate: item.startDate,
      endDate: item.endDate,
      impactScore: item.impactScore,
      impactLabel: item.impactLabel,
      valueCategoryId: item.valueCategoryId,
      valueCategoryName: item.valueCategory?.categoryName ?? 'Unassigned',
      quantificationType: item.quantificationType,
      confidenceLevel: item.confidenceLevel,
      beneficiaryType: item.beneficiaryType,
      evidenceSummary: item.evidenceSummary,
      notes: item.notes,
      updatedAt: item.updatedAt,
      sourceTemplateTitle: item.sourceTemplateTitle,
      kpis: item.linkedKPIs,
      contributionClaims: item.contributionClaims,
      timing: classifyValueTiming(item.startDate, storyWindow),
    };
  }

  private matchesPreset(
    item: IncrementalValueItem,
    preset: TimelinePreset,
    storyWindow: StoryWindowDefinition,
  ) {
    const timing = classifyValueTiming(item.startDate, storyWindow);
    if (preset === 'recent_wins') {
      return timing === 'recent';
    }
    if (preset === 'upcoming') {
      return timing === 'upcoming';
    }
    return true;
  }

  private defaultTimelineRange(
    preset: TimelinePreset,
    storyWindow: StoryWindowDefinition,
  ) {
    if (preset === 'recent_wins') {
      return {
        startDate: storyWindow.recentStartDate,
        endDate: storyWindow.recentEndDate,
      };
    }
    if (preset === 'upcoming') {
      return {
        startDate: storyWindow.upcomingStartDate,
        endDate: storyWindow.upcomingEndDate,
      };
    }
    return {
      startDate: this.addYears(storyWindow.today, -1),
      endDate: this.addYears(storyWindow.today, 3),
    };
  }

  private minimumImpact(
    impactScore: string | undefined,
    preset: TimelinePreset,
  ) {
    return Math.max(
      Number(impactScore ?? NEEDLE_MOVER_MIN),
      preset === 'presentation' || preset === 'value_focus'
        ? NEEDLE_MOVER_PRESENTATION_THRESHOLD
        : NEEDLE_MOVER_MIN,
    );
  }

  private average(values: number[]) {
    return values.length
      ? Math.round(
          (values.reduce((total, value) => total + value, 0) / values.length) *
            10,
        ) / 10
      : 0;
  }

  private programIdArray(filters: {
    programId?: string;
    programIds?: string | string[];
  }) {
    return Array.from(
      new Set(
        [
          ...(Array.isArray(filters.programIds)
            ? filters.programIds
            : (filters.programIds?.split(',') ?? [])),
          filters.programId,
        ]
          .map((value) => value?.trim())
          .filter(Boolean) as string[],
      ),
    );
  }

  private dateString(value: Date | string) {
    return value instanceof Date
      ? value.toISOString().slice(0, 10)
      : String(value);
  }

  private dateTimeString(value: Date | string) {
    return value instanceof Date ? value.toISOString() : String(value);
  }

  private valueItemContributionClaims(
    value: unknown,
  ): ValueItemContributionClaim[] {
    return this.jsonArray<ValueItemContributionClaim>(value);
  }

  private jsonArray<T>(value: unknown): T[] {
    if (Array.isArray(value)) {
      return value as T[];
    }
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  private jsonObject<T>(value: unknown): T | undefined {
    if (!value) {
      return undefined;
    }
    if (typeof value === 'object') {
      return value as T;
    }
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        return parsed && typeof parsed === 'object' ? (parsed as T) : undefined;
      } catch {
        return undefined;
      }
    }
    return undefined;
  }

  private addYears(date: string, years: number) {
    const value = new Date(`${date}T00:00:00Z`);
    value.setUTCFullYear(value.getUTCFullYear() + years);
    return value.toISOString().slice(0, 10);
  }

  private async getTemplate(id: string) {
    const result = await this.pool.query(
      'select * from value_templates where id = $1 and is_active = true',
      [id],
    );
    if (!result.rows[0]) {
      throw new NotFoundException(`Template ${id} was not found.`);
    }
    return this.mapTemplate(result.rows[0]);
  }

  private kpiIdsForTemplate(template: ValueTemplate) {
    const explicit = (template.suggestedKpis ?? [])
      .map((suggested) => suggested.id)
      .filter(Boolean) as string[];
    return explicit;
  }
}

function slug(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\//g, ' ')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function scoreDistribution(scores: number[]) {
  const bands = [
    { impactScore: 0, min: 0, max: 2.5 },
    { impactScore: 2.5, min: 2.5, max: 5 },
    { impactScore: 5, min: 5, max: 7 },
    { impactScore: 7, min: 7, max: 9 },
    { impactScore: 9, min: 9, max: 10.1 },
  ];
  return bands.map((band) => ({
    impactScore: band.impactScore,
    count: scores.filter((score) => score >= band.min && score < band.max)
      .length,
  }));
}
