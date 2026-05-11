# OutcomeLine

OutcomeLine is a roadmap and business value storytelling app. It helps teams explain what business value is being delivered over time instead of only listing technical work completed.

## First Vertical Slice

This repository now contains a working Angular + NestJS monorepo slice:

- `apps/web`: Angular, TypeScript, Tailwind UI
- `apps/api`: NestJS REST API with Swagger
- `packages/types`: shared TypeScript contracts
- `infra/postgres`: PostgreSQL schema seed point
- `docs`: product, API, UX, taxonomy, and development notes

## Documentation

Start with `docs/00_INDEX.md` for the canonical read order. Agents should then read `docs/AGENTS.md`, `docs/NOTES.md`, `docs/CURRENT_STATE.md`, and `docs/SCREEN_AND_ROUTE_INVENTORY.md` before implementation work.

## Run

```bash
npm install
npm run dev
```

Open:

- Web app: `http://localhost:4200`
- API docs: `http://localhost:3000/api/docs`

## Verify

```bash
npm run build
npm --workspace @value-trak/api run test -- --runInBand
```
