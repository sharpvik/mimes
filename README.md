# Mimes

Customer-development interviews with synthetic personas. Describe an idea, get
it summarized, find the customer segments worth talking to, then interview a
persona from each segment one-on-one or as a panel. Questions can carry images
(a design, a mockup, packaging, a pricing page) for personas to react to. As the conversations go,
the things worth acting on ("Add Google Calendar sync", "Price it at a flat
$20/month") are collected as action points, each backed by the quotes behind it.

Next.js 16 (App Router, Cache Components) on Postgres. Project analysis,
segments and personas come from the Python AI engine described in
`docs/python-ai-service-api.md`; interviews, panels, action points and
portraits run on OpenAI from this app. The UI
follows the design system in `design/` (ported to `components/ds/`).

## Tests

`npm test` runs the unit tests (vitest), as CI does on every pull request.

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
gg resource secrets mimes/openai >> .env.local     # OPENAI_API_KEY: interviews, panels, portraits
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
| `DB_URL` | Gagarin `db` resource | everything the engine returns, transcripts, action points, model token usage |
| `FILES_*` | Gagarin `files` bucket | persona portraits, project logos and images attached to questions |
| `OPENAI_API_KEY` | Gagarin `openai` external | interviews, panels, action points and persona portraits |
| `PLATFORM_BASE_URL` | Gagarin `platform` external | the AI engine (analysis, segments, personas) |

## Where things live

- `lib/engine.ts`: the only code that calls the AI engine (server-side; it sends no CORS headers).
- `lib/interviews.ts`: persona replies for interviews and panels on the OpenAI Responses API
  (`gpt-6.1-terra`, `store: false`). Transcripts stay in Postgres; long interviews keep a running
  summary plus the last 16 messages, and the shared project prefix is prompt-cached.
- `lib/action-points.ts`: reads each interview exchange and each finished panel round, after the
  response, and records or reinforces action points with their quotes.
- `lib/complaint-runs.ts`, `lib/complaints.ts`: match the complaints the severity run found online to the
  personas who'd say them about their own lives (each quote goes to one persona, shared out evenly among those it fits), whenever a new score or new
  personas arrive. Each persona speaks from its matches in interviews and panels, retold in its own
  words. Once it has a full profile, its Insights tab shows them under Pain points. A reply says which
  of them it retold (`{ reply, sources }` from the same call); they're stored with the message and
  shown under it as "Based on a real complaint" with a link to the page (`ReplySources` in
  `components/ds/chat.tsx`).
- Every model call logs its tokens (input, cached, output, reasoning) to the `ai_usage` table.
- `lib/data.ts`, `lib/db.ts`: Postgres access. The schema lives in `migrations/`.
- `lib/storage.ts`, `lib/portraits.ts`, `lib/logos.ts`: the bucket, OpenAI portraits, project logos.
- `lib/attachments.ts`: images attached to interview messages and panel questions. The browser
  scales each to 2048px and uploads it when picked (`components/app/upload-image.ts`); the message
  claims it on send. Personas get them as data URLs; the 8 most recent stay in view, older ones
  become a line saying they were shown. Served by `app/api/attachments/[id]`.
- `lib/runs.ts`: the slow engine calls (segments, full profiles, problem severity), run after the response
  with `after()`; pages poll the status columns while they run. Each analysis starts a severity run
  (`/api/problem-severity/enhance`, 20–60s), shown on the project page by `components/app/Severity.tsx`.
- `app/actions.ts`: server actions behind every form and button.
- `docs/api-examples/`: recorded engine requests and responses.

Deploys go to Gagarin from GitHub Actions on every push to `main`.
