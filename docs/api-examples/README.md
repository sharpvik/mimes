# AI engine — recorded calls

Real requests and responses against the AI engine described in
[`../python-ai-service-api.md`](../python-ai-service-api.md), recorded on
2026-11-28 from `https://boris-ai-engine-886709362452.us-central1.run.app`.

Each `NN-<name>.json` holds one exchange: `endpoint`, `sent_at`, `status`,
`duration_s`, the exact `request` body and the parsed `response`. The calls are
chained the way the app would make them, around one realistic project
("Kinfolk Care", an in-home eldercare marketplace in Austin, Texas):

| File | Endpoint | Status | Time |
|---|---|---|---|
| [`01-projects-analyze.json`](01-projects-analyze.json) | `POST /api/projects/analyze` | `200` | 8.7 s |
| [`02-personas-analyze-segments.json`](02-personas-analyze-segments.json) | `POST /api/personas/analyze-segments` | **`500`** | 0.2 s |
| [`03-avatar-chat-start.json`](03-avatar-chat-start.json) | `POST /api/avatar/chat` (`isStart: true`) | `200` | 1.6 s |
| [`04-avatar-chat-message.json`](04-avatar-chat-message.json) | `POST /api/avatar/chat` (question + history) | `200` | 3.7 s |

`01` feeds the `project` object of `03`/`04` (`problem`, `solution`,
`howItWorks`). `02` was meant to supply the persona for the chat; because it
failed, `03`/`04` use a hand-written persona in the documented `Persona` shape
(Priya Raman, see `record.mjs`).

To record again: `node docs/api-examples/record.mjs` (Node 18+). It makes real
model calls and overwrites these files.

## What differs from the reference

- **No authentication is enforced.** Every call here was sent with no
  `Authorization` header and no API key, and succeeded. The reference says
  every request needs a Google OIDC ID token and is otherwise rejected with
  `401`. Requests with a bogus bearer token, or with the API key in
  `Authorization`, `X-API-Key`, `x-goog-api-key` or `?key=`, behave identically.
- **`/api/personas/analyze-segments` is broken.** It answers `500` in ~0.2 s,
  before any model call, for every body tried (including a minimal
  `{"business_idea": "...", "region": "United States"}`):

  ```json
  {"error": "Multi-segment workflow failed: name 'get_provider_mode' is not defined", "success": false}
  ```

  That is a Python `NameError` in the deployed service, not a problem with the
  request. Needs a fix on the service side.
- **`shortDescription` is hard-truncated, not written to fit.** It came back as
  exactly 100 characters ending in `...` mid-word ("…via a subsc..."). Display
  it as-is or generate your own; do not expect a complete sentence.
- **Chat replies can exceed 2–4 sentences.** The reply in `04` is five sentences
  over two paragraphs.
- **Base URL.** The reference shows `di11a-ai-engine-<hash>-uc.a.run.app`; the
  service actually used is `boris-ai-engine-886709362452.us-central1.run.app`.

## Matches the reference

- `projects/analyze` returns exactly `success` + `data.{summary,
  shortDescription, problemStatement, solution, howItWorks}`, each within its
  word limit (103–111 words against 200/250).
- `avatar/chat` returns exactly `{ success, response }`. A `history` entry
  with `role: "assistant"` is accepted as the model turn.
- Bodies that fail validation get the JSON envelope:
  `{"error": "Missing request body", "success": false}` for `{}`. A body that
  is not JSON at all gets Flask's HTML `400 Bad Request` page instead.
