# Mimes

Customer-development interviews with synthetic personas. Describe an idea, get
it summarized, find the customer segments worth talking to, then interview a
persona from each segment one-on-one or as a panel.

Next.js 16 (App Router, Cache Components) on Postgres. The AI work is done by
the Python AI engine described in `docs/python-ai-service-api.md`; the UI
follows the design system in `design/` (ported to `components/ds/`).

## Local development

Postgres and an S3 stand-in run in Docker; the app runs as a live dev server.

```sh
docker run -d --name mimes-pg -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=mimes -p 5433:5432 postgres:17-alpine
docker run -d --name mimes-s3 -p 8333:8333 chrislusf/seaweedfs:latest server -dir=/data -s3 -s3.port=8333
curl -X PUT http://localhost:8333/mimes-files      # create the bucket
cat > .env.local <<'ENV'
DB_URL=postgres://postgres:dev@localhost:5433/mimes
PLATFORM_BASE_URL=https://boris-ai-engine-886709362452.us-central1.run.app
FILES_ENDPOINT=http://localhost:8333
FILES_REGION=us-east-1
FILES_BUCKET=mimes-files
FILES_ACCESS_KEY_ID=dev
FILES_SECRET_ACCESS_KEY=dev
ENV
gg resource secrets mimes/openai >> .env.local     # OPENAI_API_KEY, for persona portraits
npm install
npm run db:migrate
npm run dev
```

To see the segment, persona and panel screens without waiting on the engine,
seed a demo project (local databases only):

```sh
node --env-file=.env.local scripts/seed-demo.mjs
```

## Database migrations

SQL files in `migrations/`, applied by dbmate. See `migrations/README.md`.
On a push to `main` that changes that folder, CI runs them on Gagarin before
deploying, and skips the deploy if they fail.

## Environment

| Variable | From | Used for |
|---|---|---|
| `DB_URL` | Gagarin `db` resource | everything the engine returns, plus interviews and panels |
| `FILES_*` | Gagarin `files` bucket | persona portraits and project logos |
| `OPENAI_API_KEY` | Gagarin `openai` external | painting persona portraits (optional: without it the buttons are hidden) |
| `PLATFORM_BASE_URL` | Gagarin `platform` external | the AI engine |

## Where things live

- `lib/engine.ts`: the only code that calls the AI engine (server-side; it sends no CORS headers).
- `lib/data.ts`, `lib/db.ts`: Postgres access. The schema lives in `migrations/`.
- `lib/storage.ts`, `lib/portraits.ts`, `lib/logos.ts`: the bucket, OpenAI portraits, project logos.
- `lib/runs.ts`: the slow persona-generation calls, run after the response with `after()`; pages poll while they run.
- `app/actions.ts`: server actions behind every form and button.
- `docs/api-examples/`: recorded engine requests and responses.

Deploys go to Gagarin from GitHub Actions on every push to `main`.
