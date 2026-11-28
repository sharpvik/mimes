# Python AI Service — API Reference

Third-party integration reference for the `di11a-ai-engine` service on Google Cloud Run.

| Item | Value |
|---|---|
| Base URL | `https://di11a-ai-engine-<hash>-uc.a.run.app` (obtain from the service owner; no trailing slash) |
| GCP project | `boris-boarman-ai` |
| Cloud Run service | `di11a-ai-engine` |
| Region | `us-central1` |
| Protocol | HTTPS, JSON request and response bodies |
| Content type | `application/json` on every request |
| Browser calls | Not supported — no CORS headers are returned |

---

## 1. Authentication

Every request must carry a Google-signed OIDC ID token.

### 1.1 Requirements

| Requirement | Value |
|---|---|
| Header | `Authorization: Bearer <id_token>` |
| Token issuer | Google (`https://accounts.google.com`) |
| Token audience (`aud`) | The service base URL, exactly as issued — including scheme and host, with no trailing slash |
| Caller identity | `di11a-ai-engine@boris-boarman-ai.iam.gserviceaccount.com` |
| Required permission | `roles/run.invoker` on the `di11a-ai-engine` service, granted to the calling identity |
| Token lifetime | ~1 hour; request a new token before expiry |

The audience claim is enforced. A token minted for any other audience is rejected with `401` even when the identity and permissions are correct.

### 1.2 Obtaining a token

| Caller location | Method |
|---|---|
| Cloud Run, GKE, or GCE with the service account attached | Application Default Credentials — request an ID token for the base URL audience; no key material needed |
| Any environment able to impersonate the service account | Service account impersonation — the caller needs `roles/iam.serviceAccountTokenCreator` on `di11a-ai-engine@boris-boarman-ai.iam.gserviceaccount.com` |
| Outside Google Cloud (Vercel, AWS, on-premises) | Workload Identity Federation bound to the service account, then impersonation as above |

A principal holding the token-creator role can mint a token directly:

```bash
gcloud auth print-identity-token \
  --impersonate-service-account=di11a-ai-engine@boris-boarman-ai.iam.gserviceaccount.com \
  --audiences=https://di11a-ai-engine-<hash>-uc.a.run.app
```

### 1.3 Authentication failures

These come from Cloud Run, before the application runs; the body is not the JSON envelope used by the endpoints.

| Status | Cause |
|---|---|
| `401` | Header missing, token expired, or `aud` does not match the base URL |
| `403` | Token is valid, but the caller lacks `roles/run.invoker` |

---

## 2. Endpoints

All endpoints are `POST`. All require `Content-Type: application/json` and `Authorization: Bearer <id_token>`.

| Endpoint | Returns |
|---|---|
| `/api/projects/analyze` | Summary, problem statement, solution, mechanism |
| `/api/personas/analyze-segments` | Segments + preview personas + full personas |
| `/api/avatar/chat` | One in-character reply from a persona |

### 2.1 `POST /api/projects/analyze`

Generates the project narrative: summary, problem, and solution.

**Request fields**

| Field | Type | Required | Notes |
|---|---|---|---|
| `business_idea` | string | yes | Core concept. Empty input returns low-quality text rather than `400` |
| `name` | string | recommended | Project or venture name |
| `region` | string | recommended | Authoritative location; overrides any location named inside `business_idea` |
| `development_stage` | string | no | e.g. `idea`, `mvp`, `launched` |
| `project_status` | string | no | Lifecycle label |

The body may alternatively be nested under a `project` object; `project_name` is accepted in place of `name`.

**Response** — `200`

| Field | Type | Constraint |
|---|---|---|
| `success` | boolean | `true` |
| `data.summary` | string | ≤250 words |
| `data.shortDescription` | string | ≤100 characters |
| `data.problemStatement` | string | ≤200 words |
| `data.solution` | string | ≤200 words |
| `data.howItWorks` | string | ≤200 words |

These five fields are the complete payload; no additional keys are returned.

**Errors**

| Status | Cause |
|---|---|
| `400` | Missing or unparseable request body |
| `500` | Model call failed, or output could not be produced after internal retries |

### 2.2 `POST /api/personas/analyze-segments`

Runs segmentation, preview generation, and full persona generation in one request.

**Request fields**

| Field | Type | Required | Default | Notes |
|---|---|---|---|---|
| `business_idea` | string | yes | — | Drives every prompt in the pipeline |
| `project_name` | string | recommended | `Unnamed Project` | Brand grounding |
| `region` | string | recommended | `United States` | Demographic and salary grounding |
| `subscription_tier` | string | no | `explorer` | Echoed back unchanged; `explorer`, `pro`, `enterprise` |
| `max_full_personas` | integer | no | `1` | Number of complete personas; 1–3 recommended |
| `existing_segments_count` | integer | no | `15` | Pass the stored count to keep segmentation stable across regenerations |
| `segment_overrides` | object[] | no | `null` | Reuse stored segments instead of re-segmenting; each entry must include `persona_name` |
| `stored_segment_names` | string[] | no | `null` | Recorded in the response metadata for traceability |
| `completed_segment_names` | string[] | no | `[]` | Excluded from generation |
| `pending_segment_names` | string[] | no | `[]` | If non-empty, only these segments are regenerated; must match stored names or the call fails |
| `existing_personas` | object[] | no | `[]` | Prior personas (`{ name, segment_type }`), used to keep names unique |

**Response** — `200`

| Field | Type | Notes |
|---|---|---|
| `success` | boolean | `true` (also repeated inside `data`) |
| `data.workflow_type` | string | `multi_segment_analysis` |
| `data.subscription_tier` | string | Echo of the request value |
| `data.analysis_summary.total_segments_identified` | integer | |
| `data.analysis_summary.preview_personas_generated` | integer | |
| `data.analysis_summary.full_personas_generated` | integer | |
| `data.analysis_summary.processing_time` | number | Seconds |
| `data.analysis_summary.confidence_score` | number | 0–1 |
| `data.segmentation_data.all_segments` | object[] | `Segment` objects (2.2.1) |
| `data.segmentation_data.market_analysis` | object | Always `{}` |
| `data.segmentation_data.total_addressable_market` | integer | Always `0` |
| `data.preview_personas` | object[] | `PreviewPersona` objects (2.2.2) |
| `data.full_personas` | object[] | `Persona` objects (2.2.3) |
| `data.workflow_metadata` | object | `project_name`, `business_idea`, `region`, `model_version`, `analysis_date` (Unix seconds), `processing_metadata` |

**Errors**

| Status | Cause |
|---|---|
| `400` | Missing request body |
| `500` | AI provider not configured; segmentation, evaluation, or retry exhaustion; no segments identified; pending segment names did not match stored segments |
| `503` | Persona module unavailable on the service instance |

#### 2.2.1 `Segment`

| Field | Type | Notes |
|---|---|---|
| `segment_id` | string | Stable identifier |
| `name` | string | Segment name |
| `description` | string | Segment narrative |
| `estimated_size` | integer | Population estimate |
| `market_share_potential` | number | Obtainable share, 0–1 |
| `priority_score` | number | Generation order, highest first |
| `accessibility_score` | number | Ease of reach, 0–1 |
| `business_fit_score` | number | 0–1 |
| `key_characteristics` | object | `problem_intensity`, `decision_authority`, `budget_range`, `tech_comfort`, `segment_gender` |
| `segment_gender` | string | `Male`, `Female`, or `Mixed` |
| `persona_name` | string | Unique persona name for this segment — persist and resubmit it |
| `driving_motivation` | string | Why the segment needs the solution |
| `segment_type` | string | `Consumer`, `Business`, or `Supplier` |

#### 2.2.2 `PreviewPersona`

| Field | Type | Constraint |
|---|---|---|
| `preview_name` | string | ≤50 characters; equals the segment's `persona_name` |
| `occupation` | string | ≤45 characters |
| `location` | string | ≤45 characters; city within the target region |
| `segment_type` | string | Mirrors the segment |
| `segment_id` | string | Segment reference |
| `segment_name` | string | Segment display name |
| `driving_motivation` | string | Segment motivation |
| `estimated_size` | integer | Population estimate |
| `preview_description` | string | One-sentence rationale |
| `preview_metadata` | object | `generation_time` (Unix seconds), `model_version`, `preview_number`, `source_segment` |

#### 2.2.3 `Persona`

| Field | Type | Notes |
|---|---|---|
| `name` | string | ≤45 characters |
| `confidence_score` | number | 0–1 |
| `metadata` | object | `segment_name`, `segment_classification` (B2B/B2C), `generation_time`, `model_version`, `persona_number`, optional `population_calculation_factors` |
| `demographics` | object | `age`, `location`, `education`, `family_status`, `occupation`, `gender`, `languages` (comma-separated string), `income`, `income_source` |
| `psychographics` | object | `goals` (3), `values`, `motivations` (6), `frustrations` (3), `personality_traits`, `lifestyle_preferences` |
| `market_insights` | object | `segment_size`, `market_share`, `growth_potential`, `competitive_threats`, `marketing_channels` (5), `avg_customer_value`, `spending_behavior` |
| `ai_generated_content` | object | `bio`, `solution_narrative`, `pain_point_analysis`, `channel_recommendations`, `competitive_positioning` |

B2B/B2C classification is available only at `metadata.segment_classification`; it is not a top-level field.

### 2.3 `POST /api/avatar/chat`

Returns one in-character reply from a persona, grounded in the supplied project context and history. Nothing is stored.

**Request fields**

| Field | Type | Required | Notes |
|---|---|---|---|
| `persona` | object | yes | Must include `persona_name`; other keys feed the character: `occupation`, `age`, `location`, `income`, `gender`, `education`, `languages`, `family_status`, `spending_behavior`, `solution_narrative`, `key_pain_points`, `psychographics` |
| `persona.psychographics` | object | no | `goals`, `values`, `motivations`, `frustrations` arrays |
| `project` | object | recommended | `name`, `businessIdea`, `region`, `problem`, `solution`, `howItWorks`, `developmentStage`, `competitors` (first 5 used) |
| `otherPersonas` | object[] | no | First 4 used; entries supply `persona_name` and `occupation` |
| `history` | object[] | no | `{ role, content }`. `role` `user` is treated as the user turn; any other value is treated as the model turn |
| `message` | string | yes unless `isStart` | The founder's question |
| `isStart` | boolean | no | `true` requests an opening greeting and ignores `message` |

**Response** — `200`

| Field | Type | Notes |
|---|---|---|
| `success` | boolean | `true` |
| `response` | string | 2–4 sentences by default |

**Errors**

| Status | Cause |
|---|---|
| `400` | `persona.persona_name` missing, `message` empty when `isStart` is not `true`, or body unparseable |
| `500` | Model call failed |
| `503` | AI client unavailable |

---

## 3. Response Envelopes

| Endpoint | Success shape | Failure shape |
|---|---|---|
| `/api/projects/analyze` | `{ success: true, data: {...} }` | `{ success: false, error: string }` |
| `/api/personas/analyze-segments` | `{ success: true, data: {...} }` | `{ success: false, error: string }` |
| `/api/avatar/chat` | `{ success: true, response: string }` | `{ success: false, error: string }` |

---

## 4. Operational Limits

| Endpoint | Expected latency | Recommended timeout |
|---|---|---|
| `/api/projects/analyze` | 5–20 s | 90 s |
| `/api/personas/analyze-segments` | 20 s – 3 min | 300 s, executed as a background job |
| `/api/avatar/chat` | 2–8 s | 30 s |

- **No persistence.** The service stores no projects, personas, segments, or conversations. Persist every response yourself, and retain `segment.persona_name` so later calls can reuse it via `segment_overrides` or `existing_personas`.
- **No idempotency.** Repeating a request generates new content; a retried persona request produces different personas.
- **No per-user authorization.** The service cannot distinguish end users of the calling application. Enforce tenancy, quotas, and rate limits on your side.
