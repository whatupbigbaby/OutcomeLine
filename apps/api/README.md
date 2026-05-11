# OutcomeLine API

NestJS REST API for the first product slice.

Implemented surfaces:

- auth shell
- programs
- initiatives
- incremental value items
- roadmap timeline payload
- dashboard rollups
- value taxonomy/templates
- KPI lookup
- rules-first value suggestions
- Swagger/OpenAPI at `/api/docs`

The current service runs through repository abstractions. Postgres is the primary path when `DATABASE_URL` is configured; the seeded in-memory repository remains as a demo fallback when no database is available.

Schema and seed scripts live in:

- `infra/postgres/001_schema.sql`
- `infra/postgres/002_seed.sql`
