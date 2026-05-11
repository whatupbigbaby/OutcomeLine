# Visual Regression Harness

This suite protects the presentation-critical timeline and dashboard surfaces under both clean and dense demo data.

Run it after starting the stack, or let Playwright reuse/start local servers:

```bash
npm run test:visual
```

Refresh screenshot baselines intentionally after a reviewed visual change:

```bash
npm run test:visual:update
```

Covered surfaces:

- normal live timeline
- dense live timeline with drag panning, clustering, popover smoke, and row expansion
- normal executive timeline slide
- dense executive timeline slide
- dense capture timeline
- dense dashboard presentation scorecard
- Executive Benefit Summary live route
- Executive Benefit Summary presentation and capture variants
- Initiative Catalog live route first-viewport scan and proof-first workbench
- saved cadence view with multi-program scope
- Review Pack launcher for Factory Machine Readiness program review
- Review Pack launcher for Dense LT portfolio review
- Review Pack primary-card launch links and copied-link feedback
- one-program Machine Visibility executive review
- meeting-action route parity and copied-link feedback
- dense executive timeline browser print/PDF artifact smoke

The suite uses seeded program names so it works with either the in-memory fallback IDs or PostgreSQL UUIDs. Check `docs/CURRENT_STATE.md` before a full run; timeline-density coverage may need seed-name updates when dense demo names change.
