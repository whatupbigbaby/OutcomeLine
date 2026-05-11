# UX

The source-of-truth UX direction remains `docs/06_UX_AND_WIREFRAMES.md`.

Agent use: treat this as a quick orientation note only. Use `docs/06_UX_AND_WIREFRAMES.md` plus `docs/SCREEN_AND_ROUTE_INVENTORY.md` before changing UI.

Implemented in this slice:

- timeline-first app shell
- Executive Scorecard routes
- Program -> Initiative -> Incremental Value Item hierarchy
- custom Gantt-style timeline
- value marker detail panel
- quick authoring drawer
- suggestion cards for business-facing wording
- presentation and capture routes with slide/screenshot-safe spacing
- Executive Benefit Summary with presentation/capture variants
- Program Gallery and Program Detail command-center surfaces
- Managed Value Library
- Roadmap Value Governance

`/benefits` quick rules:

- opens with an executive briefing note and leadership decision snapshot
- uses static clean-route cards in `/presentation/benefits` and `/capture/benefits`
- has no detail drawer in capture or presentation modes
- keeps raw governance mechanics out of executive-facing copy
- links to Roadmap Value Governance only for audit drillback, not as the primary benefit story
- shows forecast and finance-validation caveats instead of fake realized dollars

The key product principle is unchanged: the app should communicate business outcomes over time, not simply completed technical work.

Before changing UI, verify the exact current route/component in `docs/SCREEN_AND_ROUTE_INVENTORY.md`. Presentation and capture routes must hide chrome, edit controls, drawers, and hover-only UI.
