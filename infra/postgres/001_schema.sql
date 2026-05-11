CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_identity_id text,
  email text UNIQUE NOT NULL,
  first_name text NOT NULL,
  last_name text NOT NULL,
  display_name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  auth_provider text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz
);

CREATE TABLE IF NOT EXISTS roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_key text UNIQUE NOT NULL,
  role_name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  role_id uuid NOT NULL REFERENCES roles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS business_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  code text,
  description text,
  industry_context text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  objective text,
  description text,
  business_area_id uuid NOT NULL REFERENCES business_areas(id),
  owner_name text,
  sponsor_name text,
  status text NOT NULL DEFAULT 'planned',
  strategic_theme text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  is_archived boolean NOT NULL DEFAULT false
);

ALTER TABLE programs
  ADD COLUMN IF NOT EXISTS objective text,
  ADD COLUMN IF NOT EXISTS owner_name text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'planned',
  ADD COLUMN IF NOT EXISTS strategic_theme text;

CREATE TABLE IF NOT EXISTS initiatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES programs(id),
  parent_initiative_id uuid REFERENCES initiatives(id),
  title text NOT NULL,
  short_title text,
  description text,
  initiative_type text NOT NULL,
  status text NOT NULL,
  business_area_id uuid NOT NULL REFERENCES business_areas(id),
  owner_user_id uuid REFERENCES users(id),
  sponsor_name text,
  beneficiary_summary text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  created_by_user_id uuid REFERENCES users(id),
  updated_by_user_id uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  is_archived boolean NOT NULL DEFAULT false,
  CONSTRAINT initiative_date_order CHECK (end_date >= start_date)
);

ALTER TABLE initiatives
  ADD COLUMN IF NOT EXISTS parent_initiative_id uuid REFERENCES initiatives(id);

CREATE TABLE IF NOT EXISTS value_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_key text UNIQUE NOT NULL,
  category_name text NOT NULL,
  short_name text,
  description text,
  sort_order integer,
  is_active boolean NOT NULL DEFAULT true,
  icon_name text,
  color_token text,
  is_seeded boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS value_subtypes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  value_category_id uuid NOT NULL REFERENCES value_categories(id),
  subtype_key text NOT NULL,
  subtype_name text NOT NULL,
  short_name text,
  description text,
  sort_order integer,
  is_active boolean NOT NULL DEFAULT true,
  is_seeded boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (value_category_id, subtype_key)
);

CREATE TABLE IF NOT EXISTS value_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  value_category_id uuid NOT NULL REFERENCES value_categories(id),
  value_subtype_id uuid REFERENCES value_subtypes(id),
  template_name text NOT NULL,
  short_label text,
  default_title text,
  short_title text,
  default_outcome_statement text NOT NULL,
  default_description text,
  default_quantification_type text,
  default_beneficiary_type text,
  impact_types jsonb NOT NULL DEFAULT '[]',
  evidence_type text NOT NULL DEFAULT 'Qualitative Proof',
  measure_style text NOT NULL DEFAULT 'Narrative',
  kpi_tags jsonb NOT NULL DEFAULT '[]',
  suggested_kpis jsonb NOT NULL DEFAULT '[]',
  default_needle_mover_score numeric(3,1),
  suggested_kpi_keywords jsonb NOT NULL DEFAULT '[]',
  industry_scope text,
  functional_scope text,
  is_active boolean NOT NULL DEFAULT true,
  is_system_template boolean NOT NULL DEFAULT true,
  version integer NOT NULL DEFAULT 1,
  created_by_user_id uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS kpis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kpi_key text UNIQUE NOT NULL,
  kpi_name text NOT NULL,
  description text,
  business_area_id uuid REFERENCES business_areas(id),
  unit_of_measure text,
  owner_name text,
  target_value text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS incremental_value_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  initiative_id uuid NOT NULL REFERENCES initiatives(id),
  source_template_id uuid REFERENCES value_templates(id),
  source_template_version integer,
  source_template_title text,
  created_from_template_at timestamptz,
  value_category_id uuid NOT NULL REFERENCES value_categories(id),
  value_subtype_id uuid REFERENCES value_subtypes(id),
  title text NOT NULL,
  outcome_statement text NOT NULL,
  technical_input_summary text,
  impact_score numeric(3,1) NOT NULL CHECK (impact_score BETWEEN 0 AND 10),
  impact_label text,
  quantification_type text NOT NULL,
  confidence_level text,
  beneficiary_type text,
  start_date date NOT NULL,
  end_date date,
  is_point_in_time boolean NOT NULL DEFAULT true,
  evidence_summary text,
  notes text,
  contribution_claims jsonb NOT NULL DEFAULT '[]',
  created_by_user_id uuid REFERENCES users(id),
  updated_by_user_id uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  is_deleted boolean NOT NULL DEFAULT false,
  CONSTRAINT value_item_date_order CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS contribution_claims (
  id text PRIMARY KEY,
  value_item_id uuid NOT NULL REFERENCES incremental_value_items(id) ON DELETE CASCADE,
  program_id text,
  initiative_id text,
  outcome_metric_id text NOT NULL,
  contribution_type text NOT NULL,
  attribution_strength text NOT NULL,
  realization_status text NOT NULL,
  confidence text NOT NULL,
  review_cadence text,
  next_review_date date,
  last_reviewed_date date,
  review_owner text,
  additive_safe boolean NOT NULL DEFAULT false,
  additive_warning text,
  forecasted_impact jsonb,
  evidence_signal_ids jsonb NOT NULL DEFAULT '[]',
  claim_payload jsonb NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS evidence_signals (
  id text PRIMARY KEY,
  contribution_claim_id text NOT NULL REFERENCES contribution_claims(id) ON DELETE CASCADE,
  value_item_id uuid NOT NULL REFERENCES incremental_value_items(id) ON DELETE CASCADE,
  program_id text,
  initiative_id text,
  evidence_type text NOT NULL,
  signal_name text NOT NULL,
  source_label text,
  source_system text,
  time_window text,
  confidence text NOT NULL,
  evidence_strength text NOT NULL,
  evidence_payload jsonb NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS incremental_value_item_kpis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incremental_value_item_id uuid NOT NULL REFERENCES incremental_value_items(id),
  kpi_id uuid NOT NULL REFERENCES kpis(id),
  contribution_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (incremental_value_item_id, kpi_id)
);

CREATE TABLE IF NOT EXISTS saved_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id),
  name text NOT NULL,
  surface_type text NOT NULL,
  state_json jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS repair_actions (
  id text PRIMARY KEY DEFAULT ('repair-action-' || gen_random_uuid()::text),
  scope_type text NOT NULL,
  scope_id text NOT NULL,
  issue_type text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  recommended_next_step text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  priority text NOT NULL DEFAULT 'medium',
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
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS repair_action_audit_events (
  id text PRIMARY KEY DEFAULT ('repair-audit-' || gen_random_uuid()::text),
  action_id text NOT NULL REFERENCES repair_actions(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  note text,
  actor_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_programs_business_area ON programs(business_area_id);
CREATE INDEX IF NOT EXISTS idx_programs_dates ON programs(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_programs_active ON programs(is_archived);
CREATE INDEX IF NOT EXISTS idx_initiatives_program ON initiatives(program_id);
CREATE INDEX IF NOT EXISTS idx_initiatives_parent ON initiatives(parent_initiative_id);
CREATE INDEX IF NOT EXISTS idx_initiatives_business_area ON initiatives(business_area_id);
CREATE INDEX IF NOT EXISTS idx_initiatives_dates ON initiatives(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_value_items_initiative ON incremental_value_items(initiative_id);
CREATE INDEX IF NOT EXISTS idx_value_items_category ON incremental_value_items(value_category_id);
CREATE INDEX IF NOT EXISTS idx_value_items_dates ON incremental_value_items(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_value_items_impact ON incremental_value_items(impact_score);
CREATE INDEX IF NOT EXISTS idx_contribution_claims_value_item ON contribution_claims(value_item_id);
CREATE INDEX IF NOT EXISTS idx_contribution_claims_outcome ON contribution_claims(outcome_metric_id);
CREATE INDEX IF NOT EXISTS idx_evidence_signals_claim ON evidence_signals(contribution_claim_id);
CREATE INDEX IF NOT EXISTS idx_evidence_signals_value_item ON evidence_signals(value_item_id);
CREATE INDEX IF NOT EXISTS idx_saved_views_user ON saved_views(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_views_surface ON saved_views(surface_type);
CREATE INDEX IF NOT EXISTS idx_repair_actions_scope ON repair_actions(scope_type, scope_id);
CREATE INDEX IF NOT EXISTS idx_repair_actions_status ON repair_actions(status);
CREATE INDEX IF NOT EXISTS idx_repair_action_audit_action ON repair_action_audit_events(action_id);
