# Executive Richness Audit

Created: 2026-05-09  
Scope: post-simplification, post-re-enrichment route audit

## Purpose

This audit checks whether the current OutcomeLine experience is clean enough for executive briefing while still being rich enough to support decisions. It is intentionally non-destructive: no routes, data models, API contracts, seed data, contributor workflows, governance workflows, evidence/claim capabilities, or tests should be removed as a result of this document.

OutcomeLine is not a generic project tracker, generic KPI dashboard, or admin console. It is a roadmap plus business value storytelling application for briefing aerospace manufacturing and service executives on incremental value delivered over time through:

`Portfolio > Program > Initiative > Value Item > KPI / Metric`

## Overall Verdict

The app is much calmer than the pre-simplification version and no longer leads with governance mechanics. The re-enrichment pass restored useful second-read context, especially on Programs, Program Detail, Initiatives, Value Items, Timeline, and KPI Mapping. The product now mostly explains what changed, why it matters, and which Program, Initiative, Value Item, and KPI / Metric are connected.

The remaining risk is unevenness rather than simple clutter. Some screens are now balanced and useful, some are visually richer than their surrounding pages, and a few still feel either too sparse in first-view narrative or too close to a metric/governance console. The strongest next work is not another deletion pass. The strongest next work is controlled executive richness: fewer repeated patterns, clearer aerospace manufacturing consequence language, stronger leadership attention cues, and tighter first-viewport composition.

## Audit Rubric

- **First viewport**: whether the route initially feels too thin, too busy, visually uneven, or balanced.
- **Hierarchy**: whether `Portfolio > Program > Initiative > Value Item > KPI / Metric` is obvious without training.
- **Recent/upcoming value**: whether delivered and expected incremental value are visible.
- **Leadership attention**: whether leaders can see what needs a decision, read, or follow-up.
- **KPI / Metric caveat**: whether metric language is source-owned, avoids fake ROI or unsupported deltas, and is tied to roadmap work.
- **Aerospace specificity**: whether the route feels purpose-built for aerospace manufacturing/service value instead of generic roadmap management.

## Route Audit

### `/dashboard`

**Executive question:** What business value is the portfolio delivering recently, what is coming next, and where should leadership focus?

**First viewport:** Balanced, but layered. The page now has a stronger executive narrative than a plain dashboard, but there is a risk of duplicate summary language between portfolio headline content and executive scorecard-style support panels.

**Hierarchy:** Strong on the portfolio landing surface. Program and Value Item relationships are visible, though the KPI / Metric layer can still feel like a summary theme rather than a clearly source-owned outcome.

**Recent/upcoming value:** Visible and central. Recent gains and upcoming gains are easy to find.

**Leadership attention:** Meaningful, but some attention phrasing can become repetitive across cards. Repeated "decision needed" language weakens urgency.

**KPI / Metric caveat:** Partial to good. KPI / Metric movement is framed as roadmap-linked, but source ownership and caveats should be more visible in the first read.

**Aerospace specificity:** Medium-strong. Aerospace-specific value appears through Program and Value Item copy, but the route-level narrative can still read like a polished portfolio dashboard unless the domain consequence is brought forward.

**Next recommended improvement:** Add a compact portfolio narrative strip that names where value is accumulating by aerospace business theme, such as build readiness, supplier risk, quality escape prevention, AOG recovery, or working capital. Keep the summary concise and deduplicate repeated leadership attention statements.

### `/programs`

**Executive question:** Which Programs are delivering value, what are they driving, and where should leadership focus?

**First viewport:** Balanced but visually uneven. Program cards are now rich enough to be useful, but card heights and repeated attention language can make the grid feel less polished than the simplified intent.

**Hierarchy:** Strong. Program is the primary object, with Initiative, Value Item, and KPI / Metric context visible on each card.

**Recent/upcoming value:** Visible. Recent value delivered and next expected value are clear.

**Leadership attention:** Useful when specific, weaker when repeated across several cards with similar wording.

**KPI / Metric caveat:** Good, though the caveat is not always visually prominent. Cards correctly avoid fake financial precision.

**Aerospace specificity:** Strong when value missions and recent/next value copy are specific. Weaker when generated helper lines fall back to broad phrases like visibility, coordination, or tracking.

**Next recommended improvement:** Stabilize card rhythm and reduce repeated attention phrasing. Add or strengthen a concise business-area grouping or domain ribbon only if it helps executives scan aerospace value themes faster.

### `/programs/:programId`

**Executive question:** What value is this Program delivering through its Initiatives and Value Items, and which KPI / Metric is moving?

**First viewport:** Balanced to slightly busy. The Program Value Brief is the right framing, but the route can still carry more header and decision context than needed before the core value story settles.

**Hierarchy:** Strong. Program, Initiative, Value Item, and KPI / Metric are all present and understandable.

**Recent/upcoming value:** Visible and useful. Recent and upcoming Value Items are part of the core page.

**Leadership attention:** Meaningful. The risk is duplication, not absence, especially if attention notes appear in both header and later brief sections.

**KPI / Metric caveat:** Partial. KPI / Metric impact is visible, but the source-owned nature of metric movement should be more explicit near the first KPI summary.

**Aerospace specificity:** Strong when Program data is strong. The page can read like an executive brief, not a project admin screen.

**Next recommended improvement:** Consolidate the first viewport into one Program Value Brief header with one attention panel. Move duplicate decision or workbench context lower or behind contributor/backstage controls.

### `/initiatives`

**Executive question:** Which Initiatives belong to which Programs, what business outcomes do they drive, and what value moments are next?

**First viewport:** Balanced but visually uneven. Program grouping is clear and Initiative cards now include useful consequence, but the route still reflects a broad feature set behind the simplified surface.

**Hierarchy:** Strong. Parent Program is obvious, and Value Items plus KPI / Metric are visible.

**Recent/upcoming value:** Visible on cards and in the selected Initiative brief.

**Leadership attention:** Present and useful when the attention note is specific. Some cards can feel similar if every Initiative receives a generic next-action line.

**KPI / Metric caveat:** Partial. KPI / Metric links are visible, but source ownership and confidence should stay clearer when metrics are discussed.

**Aerospace specificity:** Medium-strong. The derived business consequence helps, but domain lenses are often secondary. The first viewport could work harder to say "aerospace manufacturing/service" through concrete value language.

**Next recommended improvement:** Add one concise consequence line per Program group or Initiative card that uses existing data to connect the work to build readiness, supplier constraint, quality, service recovery, inventory, or engineering response. Keep the current filters secondary.

### `/value-stories`

**Executive question:** What incremental value was or will be delivered, and which Initiative, Program, and KPI / Metric does it affect?

**First viewport:** Balanced. This is one of the stronger post-re-enrichment surfaces because the Value Item remains the heart of the product.

**Hierarchy:** Strong. Cards show parent Initiative, parent Program, and KPI / Metric linkage.

**Recent/upcoming value:** Strong. Recent and Upcoming labels are central and useful.

**Leadership attention:** Useful when present, but should remain selective. Not every Value Item needs a leadership attention line.

**KPI / Metric caveat:** Good enough for a library view, but metric source ownership should remain available in detail without cluttering the card.

**Aerospace specificity:** Medium. Specificity depends heavily on the seeded Value Item title and business value statement. The route itself does not yet provide much domain framing.

**Next recommended improvement:** Add a restrained aerospace value-chain summary or optional grouping, using existing concepts such as production readiness, supplier constraint, quality, service recovery, and working capital. Avoid turning it into another chip stack.

### `/timeline`

**Executive question:** When are Programs, Initiatives, and Value Items delivering business value over time?

**First viewport:** Balanced for a scoped Program view; too busy for an all-portfolio view. The timeline is still the hero surface, but it has the highest density risk because rows, bars, cards, controls, labels, and attention cues all compete in one visual field.

**Hierarchy:** Strong. Program grouping and Initiative bars make the hierarchy visible.

**Recent/upcoming value:** Strong. Recent vs Upcoming distinction is visible and useful.

**Leadership attention:** Present, but sometimes too dependent on secondary disclosure or marker interpretation. Leadership cues should be visible without turning the Gantt into a warning board.

**KPI / Metric caveat:** Good on cards where KPI / Metric or score appears. Caveats are naturally constrained by space.

**Aerospace specificity:** Medium-strong. Specificity comes through marker copy, not timeline structure. If Value Item summaries are generic, the whole hero surface becomes generic quickly.

**Next recommended improvement:** Add a stricter executive briefing default for all-program views: fewer visible markers, one leadership attention cue per Program, and one Program-level consequence line. Keep richer controls backstage for contributor use.

### `/presentation/timeline`

**Executive question:** What is the clean one-page executive story of recent and upcoming value over time?

**First viewport:** Balanced in focused presets; too busy in all-program mode. The route is PowerPoint-safe compared with the interactive timeline, but all-program density still risks shrinking the story into a packed artifact.

**Hierarchy:** Strong. Program groups, Initiative rows, and Value Item cards reinforce the hierarchy.

**Recent/upcoming value:** Strong. Timing and status are visible.

**Leadership attention:** Present but space-constrained. Attention markers can be helpful, but only if they do not compete with value item readability.

**KPI / Metric caveat:** Partial. KPI / Metric labels are visible, but the route has limited room to make source ownership obvious.

**Aerospace specificity:** Medium. The artifact is clean, but compression can make domain language too generic.

**Next recommended improvement:** Add an all-program slide budget rule that limits visible Value Items per Program and favors domain-specific consequence lines. Keep legend and metadata minimal.

### `/benefits`

**Executive question:** Which business outcomes are improving because of roadmap work, and what value items support that read?

**First viewport:** Slightly too busy and somewhat generic. The route is useful, but it can still feel like a benefit assurance or KPI console rather than a roadmap value story.

**Hierarchy:** Partial. KPI / Metric and benefit language lead; Program, Initiative, and Value Item context is present but not always the first thing an executive reads.

**Recent/upcoming value:** Visible, especially through delivered and upcoming support items.

**Leadership attention:** Meaningful when tied to source confidence, decision need, or briefing readiness.

**KPI / Metric caveat:** Strong. Actual/observed vs forecast language and source proof are the right guardrails.

**Aerospace specificity:** Medium. The route needs more manufacturing/service consequence in the first viewport, not only metric assurance language.

**Next recommended improvement:** Reframe the first viewport around "outcome movement supported by Value Items" and bring the top recent/upcoming Value Items above or beside benefit assurance detail. Keep evidence confidence available but secondary.

### `/benefits/trends`

**Executive question:** How are KPI / Metric trends moving over time, and which Value Items are connected to that movement?

**First viewport:** Busy. The route is better than a generic trend dashboard, but chart cards, movement labels, status strips, and support detail can still overpower the roadmap story.

**Hierarchy:** Partial to strong. The page says Program, Initiative, Value Item, and KPI / Metric, but the visual weight often belongs to trend mechanics.

**Recent/upcoming value:** Visible and connected to metric cards.

**Leadership attention:** Meaningful when present in the metric movement read.

**KPI / Metric caveat:** Strong. The page is careful about actual/observed and forecast language.

**Aerospace specificity:** Medium. Metric names may be aerospace-specific, but the chart language can still feel like a general BI report.

**Next recommended improvement:** Annotate key chart points with selected Value Item names and reduce duplicated movement/status text. The route should read as "roadmap value changed this outcome" before it reads as "trend analytics."

### `/outcome-mapping`

**Executive question:** Does roadmap work have a clear value chain from Program to Initiative to Value Item to KPI / Metric before briefing?

**First viewport:** Balanced for a product owner or governance partner; not intended as an executive front door. The simplified "Briefing Readiness" framing is much better than raw outcome mapping.

**Hierarchy:** Very strong. The page directly states and audits the hierarchy.

**Recent/upcoming value:** Visible through missing date, missing value statement, and delivered/upcoming link checks.

**Leadership attention:** Strong and actionable. Issues are tied to briefing clarity.

**KPI / Metric caveat:** Good. Missing KPI links are framed plainly without inventing impact.

**Aerospace specificity:** Weak to medium. The issue taxonomy is generic even when the underlying Program or Value Item has domain context.

**Next recommended improvement:** Add a domain consequence line to each major missing-link category where data supports it, such as "this may weaken the build-readiness story" or "this leaves supplier shortage impact uncaveated." Keep raw repair queues backstage.

### `/kpi-mapping`

**Executive question:** Which roadmap work is connected to each KPI / Metric, and how should leaders read that relationship?

**First viewport:** Balanced but admin-adjacent. The route is careful and trustworthy, but "mapping" framing can still sound like an internal data-management task.

**Hierarchy:** Strong on the cards. Linked Programs, Initiatives, and Value Items are visible.

**Recent/upcoming value:** Visible and useful.

**Leadership attention:** Weak to partial. The page is strong on linkage and caveat, less strong on what leadership should do with the metric relationship.

**KPI / Metric caveat:** Strongest in the app. The route explicitly avoids invented baselines, deltas, ROI, and ownership.

**Aerospace specificity:** Medium. Specificity depends on metric and value item names.

**Next recommended improvement:** Rename or visually frame the page as "KPI / Metric Value Movement" and add one source-owned leadership read per metric: what to watch, what is coming next, and whether the metric is brief-ready.

### `/review-pack/:id`

**Executive question:** What is the prepared leadership packet for this review, and what decisions or reads does it support?

**First viewport:** Working route is too launcher-like; presentation route is balanced. The presentation pack tells a better story than the setup surface.

**Hierarchy:** Partial on the working route, stronger in the presentation artifact. The working page focuses on artifact links; the presentation route includes value summary, timeline, benefits, proof/readiness, and decisions.

**Recent/upcoming value:** Visible in the presentation artifact and inherited from linked sections.

**Leadership attention:** Strong in the presentation decision slide; weaker in the working route's first viewport.

**KPI / Metric caveat:** Inherited from the embedded/linked artifacts. The pack should preserve those caveats when summarizing.

**Aerospace specificity:** Medium-strong when the packet is populated with specific Initiative and Value Item language. The working route labels can still sound like artifact management.

**Next recommended improvement:** Rework the working route first viewport into a meeting agenda and decision brief, with artifact links secondary. Show the top three value moments and top three leadership reads before capture links.

## Cross-App Findings

1. **The product is no longer too cluttered by default, but it is uneven.** Programs, Value Items, Timeline, and KPI Mapping are richer than some supporting screens.
2. **Aerospace specificity is mostly data-driven, not surface-driven.** When seeded copy is strong, the app feels purpose-built. When copy is generic, several screens could pass as a roadmap/KPI tool.
3. **Leadership attention exists, but repeated phrasing dulls it.** Attention should be selective, specific, and tied to action.
4. **KPI / Metric caveats are strongest on KPI Mapping and Benefits.** Other screens should lightly inherit the same source-owned language without adding clutter.
5. **Timeline remains the hero and the biggest density risk.** It needs curation rules more than more controls.
6. **Governance is now appropriately backstage, but trust should stay visible.** Briefing readiness cues should remain plain and useful without exposing evidence ledgers or claim lifecycle mechanics.
7. **Review Pack presentation is stronger than Review Pack setup.** The working route should feel like preparation for a leadership meeting, not an artifact directory.

## Next 10 Highest-Value Implementation Slices

1. **Portfolio executive narrative strip**  
   Add a compact first-viewport narrative that names where aerospace value is accumulating, what is coming next, and the one leadership read that matters most.

2. **Program card rhythm and attention cleanup**  
   Stabilize card heights, reduce repeated attention language, and make each Program's aerospace value mission more distinctive.

3. **Program Detail first-viewport consolidation**  
   Merge overlapping header, brief, and decision context into one strong Program Value Brief with a single attention panel.

4. **Timeline executive curation mode**  
   For all-program views, limit visible markers, surface one Program consequence line, and show one leadership attention cue per Program without requiring interaction.

5. **Presentation Timeline all-program slide budget**  
   Add stricter caps and domain-specific consequence text so the artifact stays readable when many Programs are shown.

6. **Benefits first-read reframing**  
   Move top recent/upcoming Value Items into the first viewport and make benefit assurance support the roadmap story rather than lead it.

7. **Metric Trends value annotations**  
   Connect chart points to named Value Items and remove redundant movement/status copy so trends read as roadmap-driven outcome movement.

8. **Outcome Mapping domain consequences**  
   Add plain aerospace consequence lines to missing-link issues while keeping repair queues and evidence mechanics backstage.

9. **KPI Mapping leadership read**  
   Add one caveated leadership read per KPI / Metric, tied to linked Programs, Initiatives, recent Value Items, and upcoming Value Items.

10. **Review Pack working route agenda**  
    Reframe the setup route as a leadership meeting agenda with top value moments and decisions first, artifact links second.

## Recommended Guardrails For The Next Pass

- Do not delete contributor or governance capability to achieve visual calm.
- Do not add more default filters to solve density. Prefer better curation and clearer hierarchy.
- Do not add ROI, financial precision, or KPI deltas unless the data is source-owned and explicitly supported.
- Do not make every card carry every detail. Use Level 1 summary, Level 2 consequence, and Level 3 backstage proof.
- Keep capture and presentation routes artifact-safe first, but not empty.
- Treat aerospace-specific consequence language as a product requirement, not decoration.

## Test And Build Note

No code was changed for this audit. Build and automated tests were not run.

## 2026-05-09 Performance And Regression Follow-Up

The first hardening slice acted on the audit's cross-app risk that executive-rich surfaces could drift either too thin or too cluttered. It did not delete routes, data models, API contracts, seed data, contributor workflows, governance workflows, evidence/claim capabilities, or tests.

What changed:

- Shell Global Search now loads after the first executive shell render instead of being part of the initial route bundle. The visible placeholder still names the hierarchy search path: Programs, Value Items, and KPI / Metrics.
- The shell no longer imports Angular Forms only for the workspace title field.
- The profiled initial production bundle dropped from 785.85 kB to 560.40 kB, removing the prior 700 kB warning. The remaining first-load profile is dominated by global CSS and Angular framework/router chunks; large route screens and Global Search remain lazy.
- Regression coverage was expanded for Portfolio/Program/Value Item card richness, no default governance-noise terms, clean presentation/capture timeline artifacts, and deferred-search discoverability.

Recommended next performance/readability watch:

1. Keep route components lazy; avoid importing route-only helpers from shell or first-load services.
2. Treat `styles.css` as the next likely performance cleanup area, but only remove selectors after route-level visual coverage proves they are dead.
3. Keep Global Search rich backstage, but do not let search-only operational-impact helpers return to the first-load bundle.
4. Continue adding regression checks that fail on both sparse generic cards and noisy governance mechanics.
