# Mimes

Customer-development interviews with synthetic personas. Describe an idea, get
it summarized, find the customer segments worth talking to, then interview a
persona from each segment one-on-one or as a panel.

Next.js 16 (App Router, Cache Components) on Postgres. The AI work is done by
the Python AI engine described in `docs/python-ai-service-api.md`; the UI
follows the design system in `design/` (ported to `components/ds/`).

## Local development

```sh
docker run -d --name mimes-pg -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=mimes -p 5433:5432 postgres:17-alpine
cat > .env.local <<'EOF'
DB_URL=postgres://postgres:dev@localhost:5433/mimes
PLATFORM_BASE_URL=https://boris-ai-engine-886709362452.us-central1.run.app
EOF
npm install
npm run dev
```

The schema is created on the first database query. To see the segment,
persona and panel screens without waiting on the engine, open the app once,
then seed a demo project (local databases only):

```sh
node --env-file=.env.local scripts/seed-demo.mjs
```

## Environment

| Variable | From | Used for |
|---|---|---|
| `DB_URL` | Gagarin `db` resource | everything the engine returns, plus interviews and panels |
| `PLATFORM_BASE_URL` | Gagarin `platform` external | the AI engine |

## Where things live

- `lib/engine.ts`: the only code that calls the AI engine (server-side; it sends no CORS headers).
- `lib/data.ts`, `lib/db.ts`: Postgres access and schema.
- `lib/runs.ts`: the slow persona-generation calls, run after the response with `after()`; pages poll while they run.
- `app/actions.ts`: server actions behind every form and button.
- `docs/api-examples/`: recorded engine requests and responses.

Deploys go to Gagarin from GitHub Actions on every push to `main`.
