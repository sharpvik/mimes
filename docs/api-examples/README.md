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
| [`01-projects-analyze.json`](01-projects-analyze.json) | `POST /api/projects/analyze` | `200` | 8.8 s |
| [`02-personas-analyze-segments.json`](02-personas-analyze-segments.json) | `POST /api/personas/analyze-segments` | `200` | 104 s |
| [`03-avatar-chat-start.json`](03-avatar-chat-start.json) | `POST /api/avatar/chat` (`isStart: true`) | `200` | 1.4 s |
| [`04-avatar-chat-message.json`](04-avatar-chat-message.json) | `POST /api/avatar/chat` (question + history) | `200` | 2.9 s |

`01` feeds the `project` object of `03`/`04` (`problem`, `solution`,
`howItWorks`). `02` supplies the persona they chat with (its one full persona)
and the other personas named in the chat.

To record again: `node docs/api-examples/record.mjs` (Node 18+). It makes real
model calls and overwrites these files.

## What differs from the reference

- **No authentication is enforced.** Every call here was sent with no
  `Authorization` header and no API key, and succeeded. The reference says
  every request needs a Google OIDC ID token and is otherwise rejected with
  `401`. Requests with a bogus bearer token, or with the API key in
  `Authorization`, `X-API-Key`, `x-goog-api-key` or `?key=`, behave identically.
- **Segments are not scored.** `business_fit_score`, `accessibility_score` and
  `market_share_potential` are `0` on every segment, in this recording and in
  an earlier call the same day. Only `priority_score` carries a value. The
  segments table shows pain and urgency instead, read from the level that opens
  `key_characteristics.problem_intensity` ("High - …") and the time phrase in
  `key_characteristics.time_horizon` ("Immediate", "within weeks", "Long-term").
- **Segments lack `segment_type` and `driving_motivation`.** Both come only on
  the matching preview persona (by `segment_id`). That `segment_type` was
  `Consumer` for every preview, including the caregivers who would supply the
  service.
- **Fewer previews than segments.** 6 segments came with 5 preview personas;
  the sixth segment has no preview.
- **Full persona types differ.** `market_insights.growth_potential` is a 0–1
  number, not a string, `market_share` is `0`, and
  `ai_generated_content.channel_recommendations` is a string array.
- **`/api/personas/analyze-segments` was broken earlier on 2026-11-28.** It
  answered `500` before any model call with
  `name 'get_provider_mode' is not defined`; it is fixed now.
- **`shortDescription` is hard-truncated, not written to fit.** It came back as
  exactly 100 characters ending in `...` mid-word ("…via a s..."). Display
  it as-is or generate your own; do not expect a complete sentence.
- **Chat replies can exceed 2–4 sentences.** The reply in `04` is six sentences over two paragraphs.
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
