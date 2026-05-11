-- Dense demo scenario for portfolio-load timeline validation.
-- This intentionally runs after the clean MVP seed so baseline demos remain available
-- while LT cadence and visual-regression checks can target denser program scopes.

INSERT INTO programs (
  id, name, objective, description, business_area_id, owner_name, sponsor_name,
  status, strategic_theme, start_date, end_date
) VALUES
  ('20000000-0000-4000-8000-000000000004', 'Material Readiness - Wing Line Constraint Cell', 'Stabilize delivery-critical material flow by surfacing supplier commitments, shortage risk, and escalation owners before line impact.', 'Focus supplier commitments, shortage recovery, and material escalation on constrained wing-line and service demand.', '10000000-0000-4000-8000-000000000002', 'Alex Portfolio', 'SVP Supply Chain', 'active', 'Material readiness', '2026-01-01', '2026-12-31'),
  ('20000000-0000-4000-8000-000000000005', 'Factory Machine Readiness - Critical Machining Cell', 'Protect constrained machining capacity by surfacing equipment health and maintenance response needs before downtime disrupts flow.', 'Prioritize critical equipment, downtime detection, and maintenance warning quality across constrained production assets.', '10000000-0000-4000-8000-000000000001', 'Jane Value', 'VP Manufacturing Systems', 'active', 'Machine readiness', '2026-01-01', '2026-12-31'),
  ('20000000-0000-4000-8000-000000000006', 'Production Completion Readiness - Final Assembly Line 2', 'Protect committed deliveries by accelerating final assembly, inspection, record closeout, and release readiness.', 'Accelerate final assembly, inspection, record closeout, and release readiness for committed deliveries.', '10000000-0000-4000-8000-000000000001', 'Casey Delivery', 'VP Delivery Operations', 'at_risk', 'Delivery readiness', '2026-01-15', '2026-12-31'),
  ('20000000-0000-4000-8000-000000000007', 'Manufacturing Engineering Response - Structures', 'Strengthen production support by reducing delay from aged engineering questions, routing gaps, and released-change readiness.', 'Strengthen routings, instructions, engineering response, and change readiness for production execution.', '10000000-0000-4000-8000-000000000004', 'Taylor Engineering', 'VP Manufacturing Engineering', 'active', 'Engineering effectiveness', '2026-01-01', '2026-12-15')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  objective = EXCLUDED.objective,
  description = EXCLUDED.description,
  business_area_id = EXCLUDED.business_area_id,
  owner_name = EXCLUDED.owner_name,
  sponsor_name = EXCLUDED.sponsor_name,
  status = EXCLUDED.status,
  strategic_theme = EXCLUDED.strategic_theme,
  start_date = EXCLUDED.start_date,
  end_date = EXCLUDED.end_date;

INSERT INTO initiatives (
  id, program_id, title, short_title, description, initiative_type, status, business_area_id,
  owner_user_id, sponsor_name, beneficiary_summary, start_date, end_date,
  created_by_user_id, updated_by_user_id
) VALUES
  ('70000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000004', 'Supplier Commitment Recovery Cell', 'Supplier Control', 'Surface late supplier commitments and escalation owners before wing-line shortages affect build plans.', 'transformation', 'in_progress', '10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'SVP Supply Chain', 'Supply planners, program control, and material escalation teams', '2026-01-20', '2026-10-31', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('70000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000004', 'Critical Parts Readiness Model', 'Parts Readiness', 'Prioritize constrained parts and shortage risk by program, aircraft, and delivery impact.', 'enhancement', 'in_progress', '10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'Director Materials', 'Material planners, service readiness leaders, and production control', '2026-01-15', '2026-11-15', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('70000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000004', 'Material Flow Escalation', 'Flow Escalation', 'Route material risks and shortage blockers to the right escalation owners before recovery time is lost.', 'project', 'in_progress', '10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'Director Supply Chain Execution', 'Material control, supplier management, and production leadership', '2026-02-10', '2026-12-10', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('70000000-0000-4000-8000-000000000009', '20000000-0000-4000-8000-000000000005', 'Critical Machine Readiness', 'Machine Readiness', 'Surface usable equipment health and downtime-risk signals for priority production assets.', 'transformation', 'in_progress', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'VP Manufacturing Systems', 'Production supervisors, cell leaders, and operations control', '2026-01-10', '2026-12-01', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('70000000-0000-4000-8000-000000000010', '20000000-0000-4000-8000-000000000005', 'Maintenance Warning Quality', 'Warning Quality', 'Make machine-health warnings useful before equipment failures interrupt production flow.', 'enhancement', 'in_progress', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'Director Operations Readiness', 'Production maintenance, tooling, and shift leadership', '2026-02-01', '2026-10-30', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('70000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000005', 'Production Priority Flow', 'Priority Flow', 'Surface blocked work, downtime risk, and priority queues across constrained production assets.', 'project', 'in_progress', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'VP Manufacturing', 'Production control, supervisors, and manufacturing leadership', '2026-01-25', '2026-09-30', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('70000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000006', 'Final Assembly Completion Control', 'Final Assembly', 'Surface completion blockers across late-stage assembly, inspection, and release gates before delivery risk grows.', 'transformation', 'in_progress', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'VP Delivery Operations', 'Final assembly, inspection, quality, and delivery readiness leaders', '2026-02-01', '2026-12-20', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('70000000-0000-4000-8000-000000000013', '20000000-0000-4000-8000-000000000006', 'Inspection and Record Closeout Acceleration', 'Closeout', 'Surface inspection holds, record gaps, and acceptance blockers before release review.', 'enhancement', 'in_progress', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'Director Quality Operations', 'Quality teams, production completion teams, and delivery commitments', '2026-01-15', '2026-11-30', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('70000000-0000-4000-8000-000000000014', '20000000-0000-4000-8000-000000000006', 'Release Readiness Handoff', 'Release Readiness', 'Coordinate final blockers and handoffs that determine release-to-next-step readiness.', 'project', 'planned', '10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'VP Delivery Operations', 'Delivery managers, completion leaders, and program sponsors', '2026-03-01', '2026-12-31', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('70000000-0000-4000-8000-000000000015', '20000000-0000-4000-8000-000000000007', 'Routing and Process Quality Uplift', 'Routing Quality', 'Clarify routings and process definitions where unclear instructions create execution friction.', 'enhancement', 'in_progress', '10000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'VP Manufacturing Engineering', 'Operators, manufacturing engineers, and quality partners', '2026-01-05', '2026-10-15', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('70000000-0000-4000-8000-000000000016', '20000000-0000-4000-8000-000000000007', 'Shop-Floor Engineering Response', 'Engineering Response', 'Create a faster operating rhythm for production engineering support and urgent dispositions.', 'project', 'in_progress', '10000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000002', 'Director Manufacturing Engineering', 'Production teams waiting on engineering guidance and disposition', '2026-01-15', '2026-09-15', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001'),
  ('70000000-0000-4000-8000-000000000017', '20000000-0000-4000-8000-000000000007', 'Fixture and Method Readiness', 'Method Readiness', 'Confirm engineered tooling, fixtures, and methods before production need dates.', 'enhancement', 'planned', '10000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'Director Methods Engineering', 'Production cells, tooling teams, and manufacturing engineering', '2026-02-01', '2026-11-15', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;

CREATE TEMP TABLE dense_value_seed (
  ordinal integer PRIMARY KEY,
  initiative_id uuid NOT NULL,
  kind text NOT NULL,
  start_date date NOT NULL,
  impact_score numeric(3,1) NOT NULL,
  title text NOT NULL,
  outcome_statement text NOT NULL
) ON COMMIT DROP;

INSERT INTO dense_value_seed (ordinal, initiative_id, kind, start_date, impact_score, title, outcome_statement) VALUES
  (9, '70000000-0000-4000-8000-000000000006', 'supplier', '2026-02-18', 3, 'Earlier supplier slip detection', 'Supply planners can see late supplier signals sooner, reducing surprise material shortages in weekly commit reviews.'),
  (10, '70000000-0000-4000-8000-000000000006', 'supplier', '2026-03-18', 4, 'Supplier recovery dates surfaced before line impact', 'Program teams can compare supplier recovery dates by aircraft impact and focus escalation on the highest-risk commitments.'),
  (11, '70000000-0000-4000-8000-000000000006', 'supplier', '2026-03-20', 5, 'Priority supplier risk surfaced sooner', 'Leadership can identify supplier commitments that threaten customer delivery earlier and intervene before schedule impact grows.'),
  (12, '70000000-0000-4000-8000-000000000006', 'visibility', '2026-04-09', 4, 'Constrained supplier commits prioritized by delivery risk', 'Supply chain leaders can review constrained supplier commitments without reconciling separate status files.'),
  (13, '70000000-0000-4000-8000-000000000006', 'supplier', '2026-06-18', 4, 'Faster escalation of late supplier promises', 'Escalation owners can act on late supplier promises faster because risk is routed with ownership and delivery context.'),
  (14, '70000000-0000-4000-8000-000000000006', 'supplier', '2026-09-10', 3, 'Supplier follow-up cadence tightened before commitment slips', 'Buyers and planners have a consistent supplier follow-up cadence, reducing time spent chasing commitment updates.'),
  (15, '70000000-0000-4000-8000-000000000007', 'inventory', '2026-01-30', 3, 'High-risk parts surfaced before line impact', 'Material teams can distinguish high-risk parts from routine shortages and focus attention on delivery-critical constraints.'),
  (16, '70000000-0000-4000-8000-000000000007', 'inventory', '2026-03-19', 4, 'Critical shortage priorities aligned sooner', 'Production and service leaders can agree on shortage priorities before constraints disrupt committed work.'),
  (17, '70000000-0000-4000-8000-000000000007', 'inventory', '2026-03-22', 4, 'Earlier awareness of alternate stock paths', 'Planners can identify alternate inventory paths earlier, reducing reactive searches for constrained parts.'),
  (18, '70000000-0000-4000-8000-000000000007', 'inventory', '2026-06-20', 5, 'Critical spare parts confirmed before recovery demand', 'MRO and production teams can protect high-priority support needs by seeing shortage risk and available inventory together.'),
  (19, '70000000-0000-4000-8000-000000000007', 'inventory', '2026-07-02', 4, 'Reduced delay risk from missing materials', 'Material readiness teams can act on missing production materials before they create delivery risk.'),
  (20, '70000000-0000-4000-8000-000000000007', 'inventory', '2026-10-01', 3, 'Replenishment actions prioritized by recovery impact', 'Inventory planners can prioritize replenishment by operational impact instead of age alone.'),
  (21, '70000000-0000-4000-8000-000000000008', 'visibility', '2026-02-24', 3, 'Material blockers routed with owner context', 'Escalation teams can see blocker ownership and next action without reassembling status from meetings.'),
  (22, '70000000-0000-4000-8000-000000000008', 'supplier', '2026-04-10', 4, 'Faster supplier escalation handoffs', 'Supplier management and material control can transfer escalation context faster for late material commitments.'),
  (23, '70000000-0000-4000-8000-000000000008', 'inventory', '2026-04-11', 4, 'Material risk triaged by build and service priority', 'Operations can triage material risks by affected build and service priority, reducing unstructured escalation noise.'),
  (24, '70000000-0000-4000-8000-000000000008', 'supplier', '2026-06-21', 5, 'Earlier intervention on delivery-critical shortages', 'Leadership can intervene sooner on material shortages most likely to affect committed delivery dates.'),
  (25, '70000000-0000-4000-8000-000000000008', 'visibility', '2026-08-18', 3, 'Reduced status reconciliation in material reviews', 'Material review teams spend less time reconciling updates and more time resolving blockers.'),
  (26, '70000000-0000-4000-8000-000000000008', 'inventory', '2026-10-08', 4, 'Shortage recovery coordinated across handoffs', 'Material control can coordinate recovery actions across buying, receiving, and production teams from one queue.'),
  (27, '70000000-0000-4000-8000-000000000009', 'visibility', '2026-02-05', 3, 'Cell blockers surfaced before queue impact', 'Cell leaders can see blockers by work center and act before queues become schedule risk.'),
  (28, '70000000-0000-4000-8000-000000000009', 'manufacturing', '2026-03-24', 4, 'Faster identification of production bottlenecks', 'Production supervisors can identify bottlenecks earlier and shift resources toward constrained operations.'),
  (29, '70000000-0000-4000-8000-000000000009', 'manufacturing', '2026-03-26', 4, 'Constrained work prioritized before queues age', 'Manufacturing leaders can prioritize constrained work using live queue and blocker signals.'),
  (30, '70000000-0000-4000-8000-000000000009', 'visibility', '2026-05-14', 5, 'Factory execution risk surfaced across priority cells', 'Operations leadership can review production execution risk across priority cells before queues age.'),
  (31, '70000000-0000-4000-8000-000000000009', 'manufacturing', '2026-07-16', 4, 'Reduced uncertainty around work-in-progress status', 'Teams can identify stalled in-process work faster, improving confidence in daily production commitments.'),
  (32, '70000000-0000-4000-8000-000000000009', 'manufacturing', '2026-09-18', 3, 'Shift handoff blockers clarified before queue aging', 'Shift teams can hand off blocker context with less manual explanation and fewer lost follow-ups.'),
  (33, '70000000-0000-4000-8000-000000000010', 'manufacturing', '2026-02-26', 3, 'Earlier awareness of tooling constraints', 'Production teams can see tooling constraints earlier and adjust schedules before work reaches the cell.'),
  (34, '70000000-0000-4000-8000-000000000010', 'visibility', '2026-04-08', 4, 'Equipment readiness risk flagged before downtime', 'Maintenance and production teams can identify equipment readiness gaps before they interrupt priority operations.'),
  (35, '70000000-0000-4000-8000-000000000010', 'manufacturing', '2026-04-12', 4, 'Reduced downtime risk from unavailable assets', 'Cell leaders can act on equipment readiness issues earlier, lowering the risk of avoidable downtime.'),
  (36, '70000000-0000-4000-8000-000000000010', 'manufacturing', '2026-06-19', 5, 'Critical manufacturing assets ready before constraint risk', 'Operations can protect constrained production steps by monitoring readiness of critical equipment and tooling.'),
  (37, '70000000-0000-4000-8000-000000000010', 'manufacturing', '2026-08-12', 3, 'Maintenance interventions planned before downtime risk', 'Maintenance teams can plan interventions against production priority instead of reacting to late surprises.'),
  (38, '70000000-0000-4000-8000-000000000010', 'visibility', '2026-10-06', 4, 'Recurring asset constraints flagged before downtime risk', 'Leaders can see recurring tooling and equipment constraints and focus corrective action on repeat disruptors.'),
  (39, '70000000-0000-4000-8000-000000000011', 'manufacturing', '2026-01-29', 3, 'WIP aging surfaced by priority line', 'Production control can see aging WIP by priority line and focus action on work that affects commitments.'),
  (40, '70000000-0000-4000-8000-000000000011', 'manufacturing', '2026-03-23', 4, 'Stalled production work prioritized before schedule risk', 'Manufacturing teams can identify blocked in-process work faster and prioritize action before schedule risk grows.'),
  (41, '70000000-0000-4000-8000-000000000011', 'visibility', '2026-03-24', 4, 'Blocked WIP decisions prioritized before schedule risk', 'Supervisors and production control can use one prioritized queue for blocked WIP decisions.'),
  (42, '70000000-0000-4000-8000-000000000011', 'manufacturing', '2026-06-24', 5, 'Reduced impact of aging WIP on delivery flow', 'Leaders can intervene on aging WIP that threatens delivery flow before it becomes a late-stage recovery effort.'),
  (43, '70000000-0000-4000-8000-000000000011', 'manufacturing', '2026-07-15', 4, 'Labor aligned to production priorities before queue growth', 'Shift leaders can align labor to the highest-value blocked work rather than reacting to the loudest escalation.'),
  (44, '70000000-0000-4000-8000-000000000011', 'manufacturing', '2026-09-02', 3, 'Blocked-work owners held through closure', 'Teams can track blocker follow-through more consistently, reducing repeated status checks.'),
  (45, '70000000-0000-4000-8000-000000000012', 'completion', '2026-02-28', 3, 'Final assembly blockers flagged before release risk', 'Delivery teams can identify late-stage completion blockers before they threaten release milestones.'),
  (46, '70000000-0000-4000-8000-000000000012', 'completion', '2026-04-07', 4, 'Priority build blockers cleared before completion risk', 'Production leaders can see open completion work by build and act before final assembly dates are missed.'),
  (47, '70000000-0000-4000-8000-000000000012', 'completion', '2026-04-09', 4, 'Faster closure of remaining completion blockers', 'Completion teams can focus on the blockers that most directly affect committed delivery timing.'),
  (48, '70000000-0000-4000-8000-000000000012', 'completion', '2026-06-20', 5, 'Stronger confidence in build completion timing', 'Executives can review completion risk with clearer evidence and fewer late surprises.'),
  (49, '70000000-0000-4000-8000-000000000012', 'completion', '2026-08-14', 4, 'Reduced delay moving finished work downstream', 'Delivery readiness teams can resolve handoff blockers sooner and protect release-to-next-step timing.'),
  (50, '70000000-0000-4000-8000-000000000012', 'completion', '2026-10-21', 3, 'Final open-item ownership clarified before release', 'Quality, inspection, and production teams can coordinate open items with clearer ownership.'),
  (51, '70000000-0000-4000-8000-000000000013', 'completion', '2026-01-27', 3, 'Inspection holds surfaced before release review', 'Quality leaders can review inspection holds before release review and reduce surprise delays near completion.'),
  (52, '70000000-0000-4000-8000-000000000013', 'completion', '2026-03-17', 4, 'Faster preparation of closeout records', 'Completion teams can prepare required records faster because gaps are surfaced before final release review.'),
  (53, '70000000-0000-4000-8000-000000000013', 'completion', '2026-03-21', 5, 'Reduced delay from missing completion records', 'Delivery teams can address missing records earlier, lowering the risk of late release disruption.'),
  (54, '70000000-0000-4000-8000-000000000013', 'visibility', '2026-06-18', 4, 'Inspection readiness gates surfaced before release review', 'Inspection and acceptance teams can see readiness gates in one place and focus on the highest-risk builds.'),
  (55, '70000000-0000-4000-8000-000000000013', 'completion', '2026-07-19', 4, 'Release documentation gaps closed before handoff risk', 'Documentation owners can close release gaps sooner with clearer aging and ownership signals.'),
  (56, '70000000-0000-4000-8000-000000000013', 'completion', '2026-09-24', 3, 'Record aging follow-up tightened before release delay', 'Teams can prevent closeout records from aging unnoticed across shifts and functional handoffs.'),
  (57, '70000000-0000-4000-8000-000000000014', 'visibility', '2026-03-10', 3, 'Release risk surfaced in leadership cadence', 'Program leaders can review release risk with consistent scope and fewer manual status packets.'),
  (58, '70000000-0000-4000-8000-000000000014', 'completion', '2026-04-14', 4, 'Delivery blockers coordinated by commitment date', 'Delivery leaders can coordinate blockers by commitment date and reduce late-stage recovery churn.'),
  (59, '70000000-0000-4000-8000-000000000014', 'completion', '2026-04-16', 4, 'Faster handoff from finished work to aircraft release', 'Teams can remove handoff blockers faster when release readiness is managed through one coordinated cadence.'),
  (60, '70000000-0000-4000-8000-000000000014', 'completion', '2026-06-25', 5, 'Stronger confidence in release readiness', 'Executives can see whether final blockers are clearing fast enough to protect committed delivery windows.'),
  (61, '70000000-0000-4000-8000-000000000014', 'completion', '2026-08-20', 4, 'Downstream handoff readiness protected before release', 'Operations can prepare downstream teams sooner with clearer release timing and blocker context.'),
  (62, '70000000-0000-4000-8000-000000000014', 'completion', '2026-11-06', 3, 'Reduced ambiguity around release ownership', 'Final release owners can see who is accountable for each blocker and reduce handoff confusion.'),
  (63, '70000000-0000-4000-8000-000000000015', 'engineering', '2026-01-22', 3, 'Routing gaps prioritized by production impact', 'Manufacturing engineering can prioritize routing gaps that create the most production friction.'),
  (64, '70000000-0000-4000-8000-000000000015', 'engineering', '2026-03-19', 4, 'Production process definitions clarified before rework risk', 'Operators and support engineers can rely on clearer process definitions, reducing confusion at the point of work.'),
  (65, '70000000-0000-4000-8000-000000000015', 'engineering', '2026-03-20', 4, 'Reduced execution friction from unclear routings', 'Production teams can execute work with fewer routing-related questions and handoff delays.'),
  (66, '70000000-0000-4000-8000-000000000015', 'engineering', '2026-05-28', 5, 'Stronger production support through better routing quality', 'Manufacturing engineering can reduce first-pass execution risk by aligning routings to actual production needs.'),
  (67, '70000000-0000-4000-8000-000000000015', 'engineering', '2026-07-12', 4, 'Production execution variation reduced before repeat rework', 'Operators can follow more standardized instructions, reducing variation and rework risk.'),
  (68, '70000000-0000-4000-8000-000000000015', 'engineering', '2026-10-03', 3, 'Production cells compared before recurring variation spreads', 'Engineering leaders can compare process adoption across cells and focus coaching where variation remains.'),
  (69, '70000000-0000-4000-8000-000000000016', 'disposition', '2026-02-11', 3, 'Engineering support blockers surfaced before production waits', 'Production leaders can see engineering support queues before unresolved questions stall priority work.'),
  (70, '70000000-0000-4000-8000-000000000016', 'disposition', '2026-03-25', 4, 'Faster manufacturing engineering response', 'Production teams receive engineering guidance sooner for blockers affecting active work.'),
  (71, '70000000-0000-4000-8000-000000000016', 'visibility', '2026-03-27', 4, 'Engineering support prioritized by aircraft impact', 'Manufacturing engineering can prioritize support requests by production impact rather than arrival order.'),
  (72, '70000000-0000-4000-8000-000000000016', 'disposition', '2026-06-19', 5, 'Reduced production delay awaiting engineering guidance', 'Teams can reduce production delay by routing urgent engineering blockers to the right response cell faster.'),
  (73, '70000000-0000-4000-8000-000000000016', 'disposition', '2026-07-21', 4, 'Production and engineering handoffs clarified before delay grows', 'Production and engineering teams share blocker context, reducing repeated clarification cycles.'),
  (74, '70000000-0000-4000-8000-000000000016', 'engineering', '2026-09-08', 3, 'Engineering actions followed through before blockers age', 'Engineering owners can track action follow-through more consistently for recurring production blockers.'),
  (75, '70000000-0000-4000-8000-000000000017', 'engineering', '2026-02-20', 3, 'Tooling readiness gaps surfaced before build demand', 'Manufacturing engineering can review tooling readiness gaps before production need dates.'),
  (76, '70000000-0000-4000-8000-000000000017', 'engineering', '2026-04-06', 4, 'Engineered fixture readiness confirmed before build demand', 'Production teams can prepare priority work with greater confidence that required fixtures are ready.'),
  (77, '70000000-0000-4000-8000-000000000017', 'manufacturing', '2026-04-13', 4, 'Reduced disruption from late method readiness', 'Operations can avoid late disruption by seeing method readiness gaps before work reaches constrained cells.'),
  (78, '70000000-0000-4000-8000-000000000017', 'engineering', '2026-06-21', 5, 'Production methods ready before inefficient execution spreads', 'Engineered tools and methods are ready earlier, helping teams protect critical production flow.'),
  (79, '70000000-0000-4000-8000-000000000017', 'visibility', '2026-08-11', 4, 'Method readiness risk surfaced before build release', 'Leaders can see which methods or fixtures need attention before they become schedule blockers.'),
  (80, '70000000-0000-4000-8000-000000000017', 'engineering', '2026-11-04', 3, 'Production-ready methods coordinated before release risk', 'Methods, tooling, and production teams can coordinate readiness with less manual status chasing.'),
  (86, '70000000-0000-4000-8000-000000000006', 'supplier', '2025-06-27', 4, 'Wing receiving recovery surfaced before shortage risk', 'Wing line material teams could see receiving recovery risk earlier and protect shortage decisions before production need dates.'),
  (87, '70000000-0000-4000-8000-000000000010', 'manufacturing', '2025-05-30', 4, 'Earlier planning for machine interventions', 'Maintenance and cell leaders could plan machine interventions sooner, improving throughput confidence for critical machining work.'),
  (88, '70000000-0000-4000-8000-000000000012', 'completion', '2025-06-20', 4, 'Line clearance blockers reduced before release review', 'Line 2 teams reduced open clearance blockers before release review, improving confidence in final assembly completion readiness.'),
  (89, '70000000-0000-4000-8000-000000000015', 'engineering', '2025-06-06', 4, 'Planning clarification turnaround improved', 'Structures teams received clearer routing and planning answers faster, reducing delay from recurring production clarification loops.');

INSERT INTO incremental_value_items (
  id, initiative_id, source_template_id, value_category_id, value_subtype_id,
  title, outcome_statement, technical_input_summary, impact_score, impact_label,
  quantification_type, confidence_level, beneficiary_type, start_date, end_date,
  is_point_in_time, evidence_summary, notes, created_by_user_id, updated_by_user_id
)
SELECT
  ('80000000-0000-4000-8000-' || lpad(ordinal::text, 12, '0'))::uuid,
  initiative_id,
  CASE kind
    WHEN 'supplier' THEN '50000000-0000-4000-8000-000000000001'::uuid
    WHEN 'inventory' THEN '50000000-0000-4000-8000-000000000002'::uuid
    WHEN 'manufacturing' THEN '50000000-0000-4000-8000-000000000004'::uuid
    WHEN 'completion' THEN '50000000-0000-4000-8000-000000000003'::uuid
    WHEN 'engineering' THEN '50000000-0000-4000-8000-000000000005'::uuid
    WHEN 'disposition' THEN '50000000-0000-4000-8000-000000000006'::uuid
    ELSE '50000000-0000-4000-8000-000000000008'::uuid
  END,
  CASE kind
    WHEN 'supplier' THEN '30000000-0000-4000-8000-000000000002'::uuid
    WHEN 'inventory' THEN '30000000-0000-4000-8000-000000000003'::uuid
    WHEN 'manufacturing' THEN '30000000-0000-4000-8000-000000000004'::uuid
    WHEN 'completion' THEN '30000000-0000-4000-8000-000000000005'::uuid
    WHEN 'engineering' THEN '30000000-0000-4000-8000-000000000006'::uuid
    WHEN 'disposition' THEN '30000000-0000-4000-8000-000000000019'::uuid
    ELSE '30000000-0000-4000-8000-000000000009'::uuid
  END,
  CASE kind
    WHEN 'supplier' THEN '40000000-0000-4000-8000-000000000002'::uuid
    WHEN 'inventory' THEN '40000000-0000-4000-8000-000000000003'::uuid
    WHEN 'manufacturing' THEN '40000000-0000-4000-8000-000000000004'::uuid
    WHEN 'completion' THEN '40000000-0000-4000-8000-000000000005'::uuid
    WHEN 'engineering' THEN '40000000-0000-4000-8000-000000000006'::uuid
    WHEN 'disposition' THEN '40000000-0000-4000-8000-000000000007'::uuid
    ELSE '40000000-0000-4000-8000-000000000010'::uuid
  END,
  title,
  outcome_statement,
  'Dense demo scenario: ' || lower(title) || '.',
  CASE impact_score
    WHEN 5 THEN 9.5
    WHEN 4 THEN 8.0
    WHEN 3 THEN 6.0
    WHEN 2 THEN 4.0
    ELSE 2.0
  END,
  CASE
    WHEN impact_score >= 5 THEN 'Needle mover'
    WHEN impact_score >= 4 THEN 'High impact'
    WHEN impact_score >= 3 THEN 'Solid impact'
    WHEN impact_score >= 2 THEN 'Emerging impact'
    ELSE 'Low impact'
  END,
  CASE WHEN kind = 'visibility' THEN 'qualitative' ELSE 'directional' END,
  CASE WHEN impact_score >= 4 THEN 'high' ELSE 'medium' END,
  CASE kind
    WHEN 'supplier' THEN 'supply_chain'
    WHEN 'inventory' THEN 'supply_chain'
    WHEN 'disposition' THEN 'field_service'
    WHEN 'visibility' THEN 'internal_operations'
    ELSE 'manufacturing'
  END,
  start_date,
  null,
  true,
  'Seeded dense portfolio proof point for timeline readability and LT demo validation.',
  'Dense scenario value item.',
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-000000000001'
FROM dense_value_seed
ON CONFLICT (id) DO NOTHING;

INSERT INTO incremental_value_item_kpis (incremental_value_item_id, kpi_id)
SELECT
  ('80000000-0000-4000-8000-' || lpad(seed.ordinal::text, 12, '0'))::uuid,
  kpi_id
FROM dense_value_seed seed
CROSS JOIN LATERAL unnest(
  CASE seed.kind
    WHEN 'supplier' THEN ARRAY['60000000-0000-4000-8000-000000000001'::uuid, '60000000-0000-4000-8000-000000000011'::uuid]
    WHEN 'inventory' THEN ARRAY['60000000-0000-4000-8000-000000000002'::uuid, '60000000-0000-4000-8000-000000000003'::uuid, '60000000-0000-4000-8000-000000000014'::uuid]
    WHEN 'manufacturing' THEN ARRAY['60000000-0000-4000-8000-000000000006'::uuid, '60000000-0000-4000-8000-000000000017'::uuid, '60000000-0000-4000-8000-000000000019'::uuid]
    WHEN 'completion' THEN ARRAY['60000000-0000-4000-8000-000000000004'::uuid, '60000000-0000-4000-8000-000000000005'::uuid, '60000000-0000-4000-8000-000000000045'::uuid]
    WHEN 'engineering' THEN ARRAY['60000000-0000-4000-8000-000000000007'::uuid, '60000000-0000-4000-8000-000000000048'::uuid, '60000000-0000-4000-8000-000000000049'::uuid]
    WHEN 'disposition' THEN ARRAY['60000000-0000-4000-8000-000000000008'::uuid, '60000000-0000-4000-8000-000000000046'::uuid]
    ELSE ARRAY['60000000-0000-4000-8000-000000000034'::uuid, '60000000-0000-4000-8000-000000000035'::uuid]
  END
) AS kpi_id
ON CONFLICT (incremental_value_item_id, kpi_id) DO NOTHING;

INSERT INTO incremental_value_items (
  id, initiative_id, source_template_id, value_category_id, value_subtype_id,
  title, outcome_statement, technical_input_summary, impact_score, impact_label,
  quantification_type, confidence_level, beneficiary_type, start_date, end_date,
  is_point_in_time, evidence_summary, notes, created_by_user_id, updated_by_user_id
) VALUES
  (
    '80000000-0000-4000-8000-000000000090',
    '70000000-0000-4000-8000-000000000013',
    '50000000-0000-4000-8000-000000000306',
    '30000000-0000-4000-8000-000000000005',
    '40000000-0000-4000-8000-000000000063',
    'Inspection closure readiness before release review',
    'Final assembly and quality leaders can review inspection holds and closure blockers before aircraft release reviews, reducing release-readiness surprise risk.',
    'Connected QMS inspection hold extract, owner aging, and closure status into the release-readiness cadence.',
    8.2,
    'High impact',
    'directional',
    'medium',
    'manufacturing',
    '2026-05-06',
    null,
    true,
    'QMS inspection hold extract is attached with owner aging and current freshness for the release-readiness review.',
    'Supports inspection closure readiness; do not treat as proof of aircraft delivery-rate movement.',
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001'
  ),
  (
    '80000000-0000-4000-8000-000000000091',
    '70000000-0000-4000-8000-000000000016',
    '50000000-0000-4000-8000-000000000318',
    '30000000-0000-4000-8000-000000000005',
    '40000000-0000-4000-8000-000000000066',
    'NCR/MRB disposition blockers surfaced before production-flow risk',
    'Manufacturing engineering and quality leaders can review NCR and MRB disposition blockers earlier, reducing production-flow risk before rework queues disrupt build plans.',
    'Connected MRB System disposition aging, NCR owner status, and engineering response queue context.',
    8.4,
    'High impact',
    'directional',
    'medium',
    'manufacturing',
    '2026-06-14',
    null,
    true,
    'MRB System disposition aging report is attached with review owner and next proof step for production blockers.',
    'Supports nonconformance disposition readiness; no scrap, FPY, or cost movement is claimed.',
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001'
  )
ON CONFLICT (id) DO UPDATE SET
  initiative_id = EXCLUDED.initiative_id,
  source_template_id = EXCLUDED.source_template_id,
  value_category_id = EXCLUDED.value_category_id,
  value_subtype_id = EXCLUDED.value_subtype_id,
  title = EXCLUDED.title,
  outcome_statement = EXCLUDED.outcome_statement,
  technical_input_summary = EXCLUDED.technical_input_summary,
  impact_score = EXCLUDED.impact_score,
  impact_label = EXCLUDED.impact_label,
  quantification_type = EXCLUDED.quantification_type,
  confidence_level = EXCLUDED.confidence_level,
  beneficiary_type = EXCLUDED.beneficiary_type,
  start_date = EXCLUDED.start_date,
  end_date = EXCLUDED.end_date,
  is_point_in_time = EXCLUDED.is_point_in_time,
  evidence_summary = EXCLUDED.evidence_summary,
  notes = EXCLUDED.notes,
  updated_by_user_id = EXCLUDED.updated_by_user_id,
  updated_at = now();

INSERT INTO incremental_value_item_kpis (incremental_value_item_id, kpi_id) VALUES
  ('80000000-0000-4000-8000-000000000090', '60000000-0000-4000-8000-000000000041'),
  ('80000000-0000-4000-8000-000000000090', '60000000-0000-4000-8000-000000000042'),
  ('80000000-0000-4000-8000-000000000090', '60000000-0000-4000-8000-000000000004'),
  ('80000000-0000-4000-8000-000000000091', '60000000-0000-4000-8000-000000000033'),
  ('80000000-0000-4000-8000-000000000091', '60000000-0000-4000-8000-000000000043'),
  ('80000000-0000-4000-8000-000000000091', '60000000-0000-4000-8000-000000000018'),
  ('80000000-0000-4000-8000-000000000091', '60000000-0000-4000-8000-000000000046')
ON CONFLICT (incremental_value_item_id, kpi_id) DO NOTHING;

WITH dense_quality_claims(value_item_id, payload) AS (
  VALUES
    (
      '80000000-0000-4000-8000-000000000090'::uuid,
      $$[
        {
          "id": "claim-dense-inspection-closure-readiness",
          "programId": "20000000-0000-4000-8000-000000000006",
          "initiativeId": "70000000-0000-4000-8000-000000000013",
          "valueItemId": "80000000-0000-4000-8000-000000000090",
          "outcomeMetricId": "outcome-completion-readiness",
          "leadingIndicatorIds": ["indicator-inspection-package-readiness", "indicator-late-stage-high-risk-blockers"],
          "contributionType": "risk_reduction",
          "attributionStrength": "contributing",
          "claimSummary": "Inspection hold closure visibility supports release-readiness review by showing open quality gates before aircraft release decisions.",
          "valueHypothesis": "Earlier visibility into inspection holds and closure blockers helps reduce risk around late release-readiness surprises.",
          "leadershipInterpretation": "Use this as operational readiness evidence; it does not claim aircraft delivery-rate movement.",
          "realizationStatus": "in_progress",
          "confidence": "medium",
          "reviewCadence": "monthly",
          "nextReviewDate": "2026-05-23",
          "lastReviewedDate": "2026-04-23",
          "reviewOwner": "Quality operations lead",
          "reviewNotes": "Confirm inspection closure status in the release-readiness meeting before briefing as ready to close.",
          "additiveSafe": false,
          "additiveWarning": "Inspection closure readiness is operational evidence and should not be added to financial or delivery-rate totals.",
          "evidenceSignalIds": ["evidence-dense-qms-inspection-hold-extract"],
          "evidenceSignals": [
            {
              "id": "evidence-dense-qms-inspection-hold-extract",
              "contributionClaimId": "claim-dense-inspection-closure-readiness",
              "programId": "20000000-0000-4000-8000-000000000006",
              "initiativeId": "70000000-0000-4000-8000-000000000013",
              "valueItemId": "80000000-0000-4000-8000-000000000090",
              "evidenceType": "control_signal",
              "signalName": "QMS inspection hold extract",
              "signalSummary": "QMS extract shows 14 open inspection holds with owner aging reviewed before the Line 2 release-readiness meeting.",
              "relatedOutcomeMetricId": "outcome-completion-readiness",
              "relatedLeadingIndicatorId": "indicator-inspection-package-readiness",
              "unitOfMeasure": "count",
              "baselineValue": 19,
              "currentValue": 14,
              "displayValue": "14 open inspection holds under review",
              "displayDelta": "-5 from prior release-readiness review",
              "timeWindow": "2026-04-23",
              "sourceLabel": "QMS inspection hold extract",
              "sourceSystem": "QMS",
              "freshness": "current",
              "operationalUnit": "Final assembly inspection closure",
              "plant": "Everett final assembly",
              "productionLine": "Final Assembly Line 2",
              "manufacturingCell": "Final inspection gate",
              "productFamily": "Commercial aircraft final assembly",
              "reviewOwner": "Quality operations lead",
              "nextProofStep": "Confirm hold closure status in the next aircraft release-readiness review before briefing as ready to close.",
              "confidence": "medium",
              "evidenceStrength": "moderate"
            }
          ]
        }
      ]$$::jsonb
    ),
    (
      '80000000-0000-4000-8000-000000000091'::uuid,
      $$[
        {
          "id": "claim-dense-ncr-mrb-disposition-flow",
          "programId": "20000000-0000-4000-8000-000000000007",
          "initiativeId": "70000000-0000-4000-8000-000000000016",
          "valueItemId": "80000000-0000-4000-8000-000000000091",
          "outcomeMetricId": "outcome-rework-scrap-reduction",
          "leadingIndicatorIds": ["indicator-mrb-disposition-cycle-time", "indicator-repeat-process-error-count"],
          "contributionType": "quality_improvement",
          "attributionStrength": "contributing",
          "claimSummary": "NCR/MRB disposition visibility supports rework-risk review by showing aged nonconformance blockers before production flow is disrupted.",
          "valueHypothesis": "Earlier disposition aging visibility helps reduce risk around rework queues and quality blockers that interrupt build flow.",
          "leadershipInterpretation": "Use this as contributing operational evidence; it does not claim scrap, FPY, or cost improvement.",
          "realizationStatus": "in_progress",
          "confidence": "medium",
          "reviewCadence": "monthly",
          "nextReviewDate": "2026-05-24",
          "lastReviewedDate": "2026-04-24",
          "reviewOwner": "MRB disposition owner",
          "reviewNotes": "Use as nonconformance disposition visibility until closure aging and production-flow impact are reviewed.",
          "additiveSafe": false,
          "additiveWarning": "NCR/MRB disposition visibility is not additive financial value and should not be presented as validated scrap or cost movement.",
          "evidenceSignalIds": ["evidence-dense-mrb-disposition-aging-report"],
          "evidenceSignals": [
            {
              "id": "evidence-dense-mrb-disposition-aging-report",
              "contributionClaimId": "claim-dense-ncr-mrb-disposition-flow",
              "programId": "20000000-0000-4000-8000-000000000007",
              "initiativeId": "70000000-0000-4000-8000-000000000016",
              "valueItemId": "80000000-0000-4000-8000-000000000091",
              "evidenceType": "control_signal",
              "signalName": "MRB disposition aging report",
              "signalSummary": "MRB System report shows 11 aged NCR/MRB dispositions over seven days with owners assigned for production-flow review.",
              "relatedOutcomeMetricId": "outcome-rework-scrap-reduction",
              "relatedLeadingIndicatorId": "indicator-mrb-disposition-cycle-time",
              "unitOfMeasure": "count",
              "currentValue": 11,
              "displayValue": "11 aged NCR/MRB dispositions under review",
              "timeWindow": "2026-04-24",
              "sourceLabel": "MRB disposition aging report",
              "sourceSystem": "MRB System",
              "freshness": "current",
              "operationalUnit": "Manufacturing engineering NCR disposition",
              "plant": "Structures manufacturing",
              "manufacturingCell": "Composite assembly cell",
              "productFamily": "Composite structures",
              "reviewOwner": "MRB disposition owner",
              "nextProofStep": "Confirm disposition closure and rework queue impact before briefing as operationally evidenced.",
              "confidence": "medium",
              "evidenceStrength": "moderate"
            }
          ]
        }
      ]$$::jsonb
    )
)
UPDATE incremental_value_items AS vi
SET contribution_claims = dense_quality_claims.payload,
    updated_at = now()
FROM dense_quality_claims
WHERE vi.id = dense_quality_claims.value_item_id;

INSERT INTO contribution_claims (
  id, value_item_id, program_id, initiative_id, outcome_metric_id,
  contribution_type, attribution_strength, realization_status, confidence,
  review_cadence, next_review_date, last_reviewed_date, review_owner,
  additive_safe, additive_warning, forecasted_impact, evidence_signal_ids,
  claim_payload, sort_order
) VALUES
  (
    'claim-dense-inspection-closure-readiness',
    '80000000-0000-4000-8000-000000000090',
    '20000000-0000-4000-8000-000000000006',
    '70000000-0000-4000-8000-000000000013',
    'outcome-completion-readiness',
    'risk_reduction',
    'contributing',
    'in_progress',
    'medium',
    'monthly',
    '2026-05-23',
    '2026-04-23',
    'Quality operations lead',
    false,
    'Inspection closure readiness is operational evidence and should not be added to financial or delivery-rate totals.',
    null,
    '["evidence-dense-qms-inspection-hold-extract"]'::jsonb,
    $${
      "id": "claim-dense-inspection-closure-readiness",
      "programId": "20000000-0000-4000-8000-000000000006",
      "initiativeId": "70000000-0000-4000-8000-000000000013",
      "valueItemId": "80000000-0000-4000-8000-000000000090",
      "outcomeMetricId": "outcome-completion-readiness",
      "leadingIndicatorIds": ["indicator-inspection-package-readiness", "indicator-late-stage-high-risk-blockers"],
      "contributionType": "risk_reduction",
      "attributionStrength": "contributing",
      "claimSummary": "Inspection hold closure visibility supports release-readiness review by showing open quality gates before aircraft release decisions.",
      "valueHypothesis": "Earlier visibility into inspection holds and closure blockers helps reduce risk around late release-readiness surprises.",
      "leadershipInterpretation": "Use this as operational readiness evidence; it does not claim aircraft delivery-rate movement.",
      "realizationStatus": "in_progress",
      "confidence": "medium",
      "reviewCadence": "monthly",
      "nextReviewDate": "2026-05-23",
      "lastReviewedDate": "2026-04-23",
      "reviewOwner": "Quality operations lead",
      "reviewNotes": "Confirm inspection closure status in the release-readiness meeting before briefing as ready to close.",
      "additiveSafe": false,
      "additiveWarning": "Inspection closure readiness is operational evidence and should not be added to financial or delivery-rate totals.",
      "evidenceSignalIds": ["evidence-dense-qms-inspection-hold-extract"]
    }$$::jsonb,
    0
  ),
  (
    'claim-dense-ncr-mrb-disposition-flow',
    '80000000-0000-4000-8000-000000000091',
    '20000000-0000-4000-8000-000000000007',
    '70000000-0000-4000-8000-000000000016',
    'outcome-rework-scrap-reduction',
    'quality_improvement',
    'contributing',
    'in_progress',
    'medium',
    'monthly',
    '2026-05-24',
    '2026-04-24',
    'MRB disposition owner',
    false,
    'NCR/MRB disposition visibility is not additive financial value and should not be presented as validated scrap or cost movement.',
    null,
    '["evidence-dense-mrb-disposition-aging-report"]'::jsonb,
    $${
      "id": "claim-dense-ncr-mrb-disposition-flow",
      "programId": "20000000-0000-4000-8000-000000000007",
      "initiativeId": "70000000-0000-4000-8000-000000000016",
      "valueItemId": "80000000-0000-4000-8000-000000000091",
      "outcomeMetricId": "outcome-rework-scrap-reduction",
      "leadingIndicatorIds": ["indicator-mrb-disposition-cycle-time", "indicator-repeat-process-error-count"],
      "contributionType": "quality_improvement",
      "attributionStrength": "contributing",
      "claimSummary": "NCR/MRB disposition visibility supports rework-risk review by showing aged nonconformance blockers before production flow is disrupted.",
      "valueHypothesis": "Earlier disposition aging visibility helps reduce risk around rework queues and quality blockers that interrupt build flow.",
      "leadershipInterpretation": "Use this as contributing operational evidence; it does not claim scrap, FPY, or cost improvement.",
      "realizationStatus": "in_progress",
      "confidence": "medium",
      "reviewCadence": "monthly",
      "nextReviewDate": "2026-05-24",
      "lastReviewedDate": "2026-04-24",
      "reviewOwner": "MRB disposition owner",
      "reviewNotes": "Use as nonconformance disposition visibility until closure aging and production-flow impact are reviewed.",
      "additiveSafe": false,
      "additiveWarning": "NCR/MRB disposition visibility is not additive financial value and should not be presented as validated scrap or cost movement.",
      "evidenceSignalIds": ["evidence-dense-mrb-disposition-aging-report"]
    }$$::jsonb,
    0
  )
ON CONFLICT (id) DO UPDATE SET
  value_item_id = EXCLUDED.value_item_id,
  program_id = EXCLUDED.program_id,
  initiative_id = EXCLUDED.initiative_id,
  outcome_metric_id = EXCLUDED.outcome_metric_id,
  contribution_type = EXCLUDED.contribution_type,
  attribution_strength = EXCLUDED.attribution_strength,
  realization_status = EXCLUDED.realization_status,
  confidence = EXCLUDED.confidence,
  review_cadence = EXCLUDED.review_cadence,
  next_review_date = EXCLUDED.next_review_date,
  last_reviewed_date = EXCLUDED.last_reviewed_date,
  review_owner = EXCLUDED.review_owner,
  additive_safe = EXCLUDED.additive_safe,
  additive_warning = EXCLUDED.additive_warning,
  evidence_signal_ids = EXCLUDED.evidence_signal_ids,
  claim_payload = EXCLUDED.claim_payload,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();

INSERT INTO evidence_signals (
  id, contribution_claim_id, value_item_id, program_id, initiative_id,
  evidence_type, signal_name, source_label, source_system, time_window,
  confidence, evidence_strength, evidence_payload, sort_order
) VALUES
  (
    'evidence-dense-qms-inspection-hold-extract',
    'claim-dense-inspection-closure-readiness',
    '80000000-0000-4000-8000-000000000090',
    '20000000-0000-4000-8000-000000000006',
    '70000000-0000-4000-8000-000000000013',
    'control_signal',
    'QMS inspection hold extract',
    'QMS inspection hold extract',
    'QMS',
    '2026-04-23',
    'medium',
    'moderate',
    $${
      "id": "evidence-dense-qms-inspection-hold-extract",
      "contributionClaimId": "claim-dense-inspection-closure-readiness",
      "programId": "20000000-0000-4000-8000-000000000006",
      "initiativeId": "70000000-0000-4000-8000-000000000013",
      "valueItemId": "80000000-0000-4000-8000-000000000090",
      "evidenceType": "control_signal",
      "signalName": "QMS inspection hold extract",
      "signalSummary": "QMS extract shows 14 open inspection holds with owner aging reviewed before the Line 2 release-readiness meeting.",
      "relatedOutcomeMetricId": "outcome-completion-readiness",
      "relatedLeadingIndicatorId": "indicator-inspection-package-readiness",
      "unitOfMeasure": "count",
      "baselineValue": 19,
      "currentValue": 14,
      "displayValue": "14 open inspection holds under review",
      "displayDelta": "-5 from prior release-readiness review",
      "timeWindow": "2026-04-23",
      "sourceLabel": "QMS inspection hold extract",
      "sourceSystem": "QMS",
      "freshness": "current",
      "operationalUnit": "Final assembly inspection closure",
      "plant": "Everett final assembly",
      "productionLine": "Final Assembly Line 2",
      "manufacturingCell": "Final inspection gate",
      "productFamily": "Commercial aircraft final assembly",
      "reviewOwner": "Quality operations lead",
      "nextProofStep": "Confirm hold closure status in the next aircraft release-readiness review before briefing as ready to close.",
      "confidence": "medium",
      "evidenceStrength": "moderate"
    }$$::jsonb,
    0
  ),
  (
    'evidence-dense-mrb-disposition-aging-report',
    'claim-dense-ncr-mrb-disposition-flow',
    '80000000-0000-4000-8000-000000000091',
    '20000000-0000-4000-8000-000000000007',
    '70000000-0000-4000-8000-000000000016',
    'control_signal',
    'MRB disposition aging report',
    'MRB disposition aging report',
    'MRB System',
    '2026-04-24',
    'medium',
    'moderate',
    $${
      "id": "evidence-dense-mrb-disposition-aging-report",
      "contributionClaimId": "claim-dense-ncr-mrb-disposition-flow",
      "programId": "20000000-0000-4000-8000-000000000007",
      "initiativeId": "70000000-0000-4000-8000-000000000016",
      "valueItemId": "80000000-0000-4000-8000-000000000091",
      "evidenceType": "control_signal",
      "signalName": "MRB disposition aging report",
      "signalSummary": "MRB System report shows 11 aged NCR/MRB dispositions over seven days with owners assigned for production-flow review.",
      "relatedOutcomeMetricId": "outcome-rework-scrap-reduction",
      "relatedLeadingIndicatorId": "indicator-mrb-disposition-cycle-time",
      "unitOfMeasure": "count",
      "currentValue": 11,
      "displayValue": "11 aged NCR/MRB dispositions under review",
      "timeWindow": "2026-04-24",
      "sourceLabel": "MRB disposition aging report",
      "sourceSystem": "MRB System",
      "freshness": "current",
      "operationalUnit": "Manufacturing engineering NCR disposition",
      "plant": "Structures manufacturing",
      "manufacturingCell": "Composite assembly cell",
      "productFamily": "Composite structures",
      "reviewOwner": "MRB disposition owner",
      "nextProofStep": "Confirm disposition closure and rework queue impact before briefing as operationally evidenced.",
      "confidence": "medium",
      "evidenceStrength": "moderate"
    }$$::jsonb,
    0
  )
ON CONFLICT (id) DO UPDATE SET
  contribution_claim_id = EXCLUDED.contribution_claim_id,
  value_item_id = EXCLUDED.value_item_id,
  program_id = EXCLUDED.program_id,
  initiative_id = EXCLUDED.initiative_id,
  evidence_type = EXCLUDED.evidence_type,
  signal_name = EXCLUDED.signal_name,
  source_label = EXCLUDED.source_label,
  source_system = EXCLUDED.source_system,
  time_window = EXCLUDED.time_window,
  confidence = EXCLUDED.confidence,
  evidence_strength = EXCLUDED.evidence_strength,
  evidence_payload = EXCLUDED.evidence_payload,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();

INSERT INTO saved_views (id, user_id, name, surface_type, state_json) VALUES
  (
    '90000000-0000-4000-8000-000000000003',
    '00000000-0000-4000-8000-000000000001',
    'Dense LT portfolio review',
    'presentation-timeline',
    '{"preset":"presentation","view":"year","programIds":"20000000-0000-4000-8000-000000000004,20000000-0000-4000-8000-000000000005,20000000-0000-4000-8000-000000000006,20000000-0000-4000-8000-000000000007","startDate":"2026-01-01","endDate":"2026-12-31","impactScore":"5"}'::jsonb
  ),
  (
    '90000000-0000-4000-8000-000000000004',
    '00000000-0000-4000-8000-000000000001',
    'Factory Machine Readiness program review',
    'presentation-timeline',
    '{"preset":"presentation","view":"year","programIds":"20000000-0000-4000-8000-000000000005","startDate":"2026-01-01","endDate":"2026-12-31","impactScore":"5"}'::jsonb
  ),
  (
    '90000000-0000-4000-8000-000000000005',
    '00000000-0000-4000-8000-000000000001',
    'Material Readiness Visibility review',
    'presentation-dashboard',
    '{"preset":"value_focus","view":"year","programIds":"20000000-0000-4000-8000-000000000004","startDate":"2026-01-01","endDate":"2026-12-31","impactScore":"5"}'::jsonb
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  surface_type = EXCLUDED.surface_type,
  state_json = EXCLUDED.state_json,
  updated_at = now();
