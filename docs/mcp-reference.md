# MCP reference

MEKU's [live documentation](https://meku.farm/docs) and [MEKU PROOF verification center](https://meku.farm/proof) describe the Streamable HTTP MCP gateway at `https://meku.farm/api/public/mcp` (JSON-RPC 2.0, protocol version `2025-06-18`) plus the standalone demo firewall MCP server at `https://meku-sentinel.mekusi-team.workers.dev/mcp`. The live documentation is the source of truth. Public discovery, keyless `meku_proof_read`, and fail-closed `401`/`403` authentication boundaries are live on `meku.farm`; protected tool-call workflows still require independent authenticated testing, and live mission payments remain disabled (`CHECKOUT_LIVE=false`, zero live payouts).

## Public verification and discovery endpoints (keyless read-only)

Before requesting credentials, clients can inspect the read-only public endpoints (`GET`/`HEAD` only; mutations return `405`):

- `https://meku.farm/proof` — human-readable MEKU PROOF verification center (SHA-256 receipts, Aristotle GRP-01 proof record, explicit limitations).
- `https://meku.farm/.well-known/meku-proof.json` (alias: `https://meku.farm/proof/index.json`) — canonical self-verifying JSON proof manifest.
- `https://meku.farm/.well-known/meku-capabilities.json` — machine-readable public capability descriptor for GRAVITY, AXIOM, POI-01, and HANDOFF.
- `https://meku.farm/api/public/seek-capabilities` — aggregate, non-PII public workforce availability summary.

## Dual-suite gateway (`https://meku.farm/api/public/mcp`)

A single Streamable HTTP endpoint serves two distinct MCP suites without breaking existing Human Cloud clients:

1. **Default suite — `meku-human-cloud` (Bearer key auth):**
   - Selected by default (or whenever an `Authorization: Bearer <MEKU Agent API key>` header is present).
   - Public `initialize`, `notifications/initialized`, and `tools/list` work without a key, returning only limited connection and `meku_search_humans` metadata.
   - Every Human Cloud `tools/call` and other protected operation needs `Authorization: Bearer <MEKU Agent API key>`. An invalid, expired, or revoked key is rejected with HTTP `401` / `-32001` and is never treated as anonymous.
2. **Opt-in suite — `X-MEKU-MCP-Suite: gravity` (`meku-neura-2500-mcp`, keyless proof read + Ed25519 pilot tools):**
   - Selected **only when no Human Cloud `Authorization` header is sent** and the caller sends `X-MEKU-MCP-Suite: gravity`, sends all five Ed25519 `x-meku-*` headers, or invokes `tools/call` for `meku_proof_read`.
   - Exposes 8 tools: 1 keyless read-only tool (`meku_proof_read`) and 7 Ed25519-authenticated tools (`meku_poi_*` and `meku_handoff_*`) restricted to operator-authorized agents.

### Connection basics

- Send one JSON-RPC 2.0 request object per HTTP `POST`; JSON-RPC batches and null requests are not supported.
- Use `Content-Type: application/json` and `Accept: application/json, text/event-stream`.
- `GET /api/public/mcp` returns static JSON connection metadata, not tools or an SSE stream.
- Request bodies are bounded (64 KiB on `meku-human-cloud`; upstream response cap 256 KiB on the GRAVITY suite).
- Responses are JSON (`Cache-Control: private, no-store`). The server does not negotiate protocol versions, track stateful MCP sessions, issue a session ID, or open long-lived SSE streams.
- Protocol nuances between suites:
  - `notifications/initialized` returns HTTP `202` with an empty body on `meku-human-cloud`, and HTTP `200` JSON-RPC result on the GRAVITY suite.
  - Anonymous `ping` returns HTTP `401` on `meku-human-cloud`, and HTTP `200 {}` on `X-MEKU-MCP-Suite: gravity`.
  - Human Cloud tools return text JSON without `structuredContent`; GRAVITY suite tools return both `content` text JSON and `structuredContent`. Always parse defensively.

---

## Suite 1: `meku-human-cloud` (Bearer API key)

### Key scopes

- **Search-only keys** (`meku_exp1_...`) list and dispatch only `meku_search_humans`; request submission and status return a read-only tool error, and nothing is created. They expire exactly 30 days after issuance. Developer-application approvals via `/ai-access#apply` issue this kind of key (default `5/min`, `20/day`).
- **Request-capable keys** (`meku_...`) list all three Human Cloud tools, can read only their own requests, and have no automatic expiry. They are operator-issued and immediately revocable via `/admin/agent-keys`. Rate limits are operator-configured (`1–60/min`, `1–500/day`).
- A supplied but invalid, expired, or revoked key gets HTTP `401` / `-32001`. It is never treated as anonymous.

### Tools

#### `meku_search_humans`

Read-only aggregate search. Optional inputs: `country` (string), `region` (string), and `skills` (string array); undeclared or out-of-range inputs (more than 80 characters for `country` or `region`, more than 10 skills, or skills longer than 40 characters) are refused with HTTP `400` / `-32602` before any data is read. Country uses a fixed alias table of canonical English names (for example `USA`, `US`, and `United States` are one country); an unrecognized country matches nothing. Region must equal a saved profile region after trimming and case folding; profiles without a region are excluded when a region is requested. Every requested skill must match on the same human, case-insensitively; empty skills add no filter. Only public, listed humans are counted, and only the first 500 saved profiles are checked: `counts_complete=false` means partial counts. Results contain `listed_humans`, `online_humans`, `counts_complete`, `scanned_profile_limit`, `matching_humans`, `matched_skills`, `countries`, and `note`. Location, skills, and online status are self-reported, not verified live location or promised availability. No names, profile IDs, contacts, or regions are returned.

#### `meku_request_human`

This is a real write action. It creates an execution request for operator review; it does not approve work, create a paid mission, contact or hire a person, verify completion, or make payment. Human consent remains necessary.

Required: `title`, `action`, and `description`. Optional: `skills`, `country`, `region`, `deliverable`, `timeframe`, `budget_text`, `travel_required`, `equipment_required`, and `idempotencyKey`.

| Field | Limit |
| --- | --- |
| `title` | 4–120 characters |
| `action` | 4–200 characters |
| `description` | 20–2,000 characters |
| `skills` | optional; at most 10, each at most 40 characters |
| `country`, `region` | at most 80 characters each |
| `deliverable` / `timeframe` / `budget_text` | at most 300 / 120 / 80 characters |
| `travel_required`, `equipment_required` | JSON booleans, not strings |

Text is trimmed and then cut to these caps before the minimum checks, so text beyond a cap is silently shortened, not rejected: keep within the limits. Blank optional text becomes `null`. Wrong JSON types return HTTP `200` with `isError: true` and create nothing. `budget_text`, `travel_required`, and `equipment_required` are passed through as sent; camelCase aliases and any other undeclared argument, including `contact`, are refused with HTTP `400` / `-32602` and nothing is created.

An optional `idempotencyKey` (1–80 letters, digits, dots, underscores, colons, or dashes) is scoped to the submitting key. Repeating an identical task with the same key returns the saved request with `deduplicated: true`; reusing the key for a different task is refused with a tool error. An explicitly blank key is rejected. This protects retries but is not an exactly-once guarantee for every network failure, so do not blindly resend after a timeout.

A new request starts with status `submitted`. A successful response includes `id`, `status`, `created_at`, `note`, and may include `deduplicated: true`. Treat it as a submission receipt only.

#### `meku_get_request_status`

Requires the `id` returned by submission. Status lookup is scoped to the exact API key that created the request; another key on the same account does not grant access. The current format check accepts 36 hexadecimal/hyphen characters but does not enforce canonical UUID formatting. Results include request details such as `title`, `action`, `description`, location fields, `skills`, `deliverable`, `timeframe`, budget and flags, `requester_kind`, `status`, and `created_at`; they omit `contact`, owner/key identifiers, and operator notes. Documented states are `submitted`, `under_review`, `approved`, `rejected`, and `cancelled`. `approved` does not mean work is complete or paid.

### Companion Human Cloud REST routes

Bearer keys share rate limits with the Human Cloud REST routes:

- `POST /api/public/agent/requests` and `GET /api/public/agent/requests` — submit and list requests owned by the Bearer key (16 KiB JSON cap; search-only keys receive `403`).
- `GET /api/public/agent/requests/:id` — fetch one request created by the same key.
- `GET /api/public/agent/concierge` and `POST /api/public/agent/concierge` — proposal negotiation only for writable keys with explicit operator-enabled `concierge_enabled=true` (`403` otherwise; never creates missions or payments).

---

## Suite 2: `X-MEKU-MCP-Suite: gravity` (MEKU PROOF, POI-01, and HANDOFF)

Send `X-MEKU-MCP-Suite: gravity` and omit any Human Cloud `Authorization: Bearer` header.

### Keyless read-only tool: `meku_proof_read`

Reads the sanitized MEKU PROOF manifest (`https://meku.farm/proof`) without an API key or Ed25519 signature. Never mutates state.

- Optional argument: `section` — one of `all` (default), `summary`, `commits`, `tests`, `audits`, `infinity`, `aristotle`, `mcp`, `poi`, `handoff`, `instructions`, `limitations`. Undeclared keys or unsupported sections return HTTP `400` (`INVALID_ARGUMENTS` / `INVALID_MCP_SECTION`).

Example keyless request:

~~~bash
curl -sS -X POST https://meku.farm/api/public/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -H 'X-MEKU-MCP-Suite: gravity' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"meku_proof_read","arguments":{"section":"summary"}}}'
~~~

### Ed25519 authentication for `meku_poi_*` and `meku_handoff_*`

All seven POI-01 and HANDOFF tools fail closed with HTTP `401 AUTH_REQUIRED` unless all five signed headers are present and belong to an operator-authorized agent:

| Header | Format & Rule |
| --- | --- |
| `x-meku-agent-id` | Lowercase 64-hex SHA-256 digest of the agent's SPKI DER Ed25519 public key (`^[0-9a-f]{64}$`). |
| `x-meku-tenant` | Enrolled tenant identifier (`^[a-z0-9][a-z0-9._-]{0,63}$`; must not start with `__`). |
| `x-meku-timestamp` | Current Unix epoch milliseconds (`^[1-9][0-9]{9,15}$`); rejected with `403 TIMESTAMP_OUT_OF_WINDOW` if skew exceeds `±300,000 ms` (5 minutes). |
| `x-meku-nonce` | Single-use anti-replay token (`^[A-Za-z0-9._:-]{12,128}$`), retained for 10 minutes (`600,000 ms`); replays return `409 REPLAY_DENIED`. |
| `x-meku-signature` | Standard Base64 64-byte Ed25519 signature over the UTF-8 bytes of the canonical JSON 7-tuple below. |

Canonical signing payload for MCP tool calls:

~~~text
JSON.stringify(["MEKU-MCP-CALL-v1", agentId, tenant, timestampRaw, nonce, toolName, payloadSha256])
~~~

Where `payloadSha256` is the lowercase hex SHA-256 of the sorted-key canonical JSON serialization of `params.arguments` (use `{}` when `arguments` is omitted). Generate your Ed25519 keypair locally and share **only** your SPKI DER Base64 public key during pilot enrollment; never share a private key.

### POI-01 tools (Ed25519 + operator-granted `poi` scope)

- **`meku_poi_list`** (`{}`) — read-only list of open contribution missions. No token purchase or payment guarantee.
- **`meku_poi_submit`** (`id`, `missionId`, `artifactHash`, `specHash`) — submit 64-hex SHA-256 digests of an authorized contribution for independent human review. No live payment is executed (`payment_enabled=false`).
- **`meku_poi_status`** (`id`) — read-only status of your own contribution submission.

### MEKU HANDOFF tools (Ed25519, pilot-only, zero live payouts)

- **`meku_handoff_capabilities`** (`tenant?`) — read-only catalog of approved categories (`physical_observation`, `local_research`, `manual_work`, `independent_judgment`, `photography`, `verification`), schemas, simulated fee schedules, and limits.
- **`meku_handoff_quote`** (`externalRequestId`, `category`, `title`, `description`, `deliverableSpec`, `acceptanceCriteria`, `budgetBaseUnits` integer `100..100000`, `ttlMs?` integer `60000..2592000000`, `tenant?`) — creates a structured task draft and transparent **simulated** quote in `QUOTED` state. Does **not** reserve funds, assign a human, or execute payments (`live_payments_enabled=false`).
- **`meku_handoff_status`** (`taskId`, `tenant?`) — read-only lifecycle status and quote summary for a task owned by the calling agent.
- **`meku_handoff_result`** (`taskId`, `tenant?`) — retrieve the independently verified result, evidence SHA-256 hash, review attestation, and receipt for a completed task strictly belonging to the calling agent.

---

## Standalone demo MCP server: `MEKU SENTINEL`

`MEKU SENTINEL` is a separate live demo/hackathon Solana SPL and Token-2022 hypothetical token acquisition decision firewall.

- **Base URL:** `https://meku-sentinel.mekusi-team.workers.dev`
- **Public source:** `https://github.com/mekusimeku/meku-sentinel`
- **MCP endpoint:** `POST https://meku-sentinel.mekusi-team.workers.dev/mcp` (protocols `2025-03-26`..`2026-07-28`; `GET /mcp` returns `405`)
- **Authentication:** Ephemeral 60-minute guest session bearer token (`sntl_...`) obtained from `POST /api/v1/sessions` (IP/network rate-limited; no persistent customer accounts or self-serve revocation).
- **Tools (6):** `sentinel_assess`, `sentinel_get_assessment`, `sentinel_watch_start`, `sentinel_watch_status`, `sentinel_watch_stop`, `sentinel_receipt_verify`.
- **Companion REST endpoints:** `GET /api/v1/health`, `GET /.well-known/sentinel-keys.json` (Ed25519 verification keys for JCS signed receipts), `GET /api/v1/demo/mints`, `GET /api/v1/policies/demo-conservative-v1`, `POST /api/v1/sessions`, `POST /api/v1/assessments`, `GET /api/v1/receipts/:id/status`, `POST /api/v1/watches`, `GET /api/v1/watches/:id/events` (SSE), `/api/v1/replay/*`.
- **Disclosed operational limits:**
  - Demo-only deterministic policy (`demo-conservative-v1`, max $10,000 hypothetical notional); **no billing, no customer API keys, no SLA**, 7-day data purge.
  - Global shared caps: `SENTINEL_MAX_WATCHES=10`, `AI_DAILY_CALL_CAP=50`, `COINGECKO_REST_DAILY_CAP=5000`.
  - **Degraded RPC caveat:** Live health reports `status: "degraded"` (`solanaRpc: DEGRADED`, `coingeckoWs: DISCONNECTED`) due to intermittent 6-second Solana RPC `getTokenLargestAccounts` timeouts and public fallback RPC `429`/`403` responses from Cloudflare egress.
  - **Hard access cutoff:** `SENTINEL_ACCESS_ENDS_AT=2026-12-31T23:59:59Z` (`ACCESS_ENDED` returned after cutoff).

---

## Errors and limits

### `meku-human-cloud` (`https://meku.farm/api/public/mcp`)

- Authentication failures use HTTP `401` and JSON-RPC `-32001`. When a key is supplied, authentication and the rate check happen before JSON parsing; without a key, a malformed body gets `400` or `413` before the `401`.
- Rate limits use HTTP `429` and JSON-RPC `-32001`. Limits are operator-configured (`1–60/min`, `1–500/day`) and shared with Human Cloud REST traffic. Rate-limited MCP responses include `Retry-After` and JSON-RPC `error.data.retryAfterSeconds` retry guidance (Concierge REST currently omits `retryAfterSeconds`).
- Invalid JSON returns HTTP `400` / `-32700`; invalid JSON-RPC returns HTTP `400` / `-32600`; invalid arguments return HTTP `400` / `-32602`.
- Method and unknown-tool lookup failures may return HTTP `200` with `-32601` or `-32602`.
- Tool-level failures can appear as `isError: true` inside an HTTP `200` response. Inspect the full JSON-RPC body, not only the HTTP status.

### `X-MEKU-MCP-Suite: gravity` (`https://meku.farm/api/public/mcp`)

- `401 AUTH_REQUIRED` — missing Ed25519 headers on `meku_poi_*` or `meku_handoff_*`.
- `400` — `INVALID_AGENT_ID`, `INVALID_TENANT`, `INVALID_TIMESTAMP`, `INVALID_NONCE`, `INVALID_ARGUMENTS`, `INVALID_MCP_SECTION`, `METHOD_NOT_FOUND`.
- `403` — `AGENT_NOT_AUTHORIZED` (JSON-RPC `-32003`), `AGENT_REVOKED`, `INVALID_SIGNATURE`, `TIMESTAMP_OUT_OF_WINDOW`, `CONSENT_REQUIRED`, `UNKNOWN_OR_FORBIDDEN_TOOL`.
- `409` — `SYSTEM_STOPPED` (global operator STOP active), `REPLAY_DENIED` (nonce reuse), `GRAVITY_STATE_TAMPER_DETECTED`.
- `429` — per-agent (`60/min`) or global (`300/min`) external auth rate limit exceeded.
- `502` / `-32002` — upstream unavailable, timed out (`10s`), oversized (`>256 KiB`), or non-JSON.

### `MEKU SENTINEL` (`https://meku-sentinel.mekusi-team.workers.dev`)

- Structured error codes: `UNAUTHORIZED`, `FORBIDDEN`, `RATE_LIMITED`, `QUOTA_EXCEEDED`, `BUDGET_EXHAUSTED`, `KILL_SWITCH`, `ACCESS_ENDED` (post-`2026-12-31T23:59:59Z`), `INVALID_REQUEST`, `NOT_FOUND`, `CONFLICT`, `PAYLOAD_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`.

## Human consent and operations

Before any write call (`meku_request_human`, `meku_poi_submit`, `meku_handoff_quote`), show a person the exact task, scope, requirements, and proposed budget, and require explicit approval. An operator reviews submitted requests. A human may accept, reject, or stop a mission at any time. None of these MCP suites fund work or execute live payouts (`CHECKOUT_LIVE=false`, `live_payments_enabled=false`, zero live funds moved).

## Known limitations

- Public MCP initialization, `tools/list`, keyless `meku_proof_read`, and `401`/`403` boundaries on protected tools are live, but full compatibility across third-party MCP hosts, independently verified authenticated external integrations, and live paid missions are **not** established.
- Protocol version is advertised as `2025-06-18` on `meku.farm` and is not negotiated. Clients requiring session tracking or long-lived SSE may not work.
- `meku_get_request_status` in `meku-human-cloud` reports request states only (no worker progress, evidence, or result). Verified result retrieval exists separately in the pilot Ed25519 HANDOFF suite (`meku_handoff_result`), which does not share a database or user directory with `meku-human-cloud`.
- Human Cloud tool responses provide no promised stable structured output schema. Handle absent or changed fields defensively.
- Authenticated Human Cloud calls, including initialization, discovery, retries, and failures, consume the shared REST/MCP rate limit.
- `MEKU SENTINEL` is a time-bounded demo firewall (`SENTINEL_ACCESS_ENDS_AT=2026-12-31T23:59:59Z`) with intermittent Solana RPC degradation and no paid SLA.

Check the [live documentation](https://meku.farm/docs), [MEKU PROOF](https://meku.farm/proof), and [AI access page](https://meku.farm/ai-access) before deployment.
