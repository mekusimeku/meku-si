# MEKU SI · POW-001 Isolated Pilot & Independent Verifier

> **Mode:** `ISOLATED_PILOT_VERIFIER` · **UNPAID ONLY** · **ZERO POCKET** · **`livePayments: false`** · **`grantsAuthority: false`**

Self-contained ES module Cloudflare Worker implementing an interactive synthetic pilot simulator and independent cryptographic verifier for the `meku.pow/1` proof-of-work protocol (`verifierVersion: meku.pow-verify/3`).

## Nonfinancial & Isolation Boundaries

- **Zero npm dependencies, zero Node.js builtins:** uses Web Crypto (`crypto.subtle.digest("SHA-256", ...)`) only, so the identical `worker.js` module runs in Node 20/22 and Cloudflare Workers without `compatibility_flags`.
- **Zero storage bindings / single read-only Service Binding:** no KV, D1, R2, Queues, Durable Objects, or secrets. `wrangler.toml` configures only one read-only Cloudflare Service Binding (`A2UI_SERVICE -> meku-human-override-a2ui`) for Edge B4, with a pinned `https_fetch` fallback in local tests.
- **Zero POCKET / zero financial surface:** no wallets, no tokens, no payouts, no settlement paths. Any request containing financial or POCKET keys/tokens fails closed with `400 FORBIDDEN_NONFINANCIAL_BOUNDARY` (`outboundFetchesPerformed: 0`).
- **Synthetic isolation:** `POW-SYNTHETIC-*` ledgers are test data only, never evidence of any real work cycle, and fail closed with `422 SYNTHETIC_NOT_ALLOWED_AS_REAL_PILOT` unless `allowSynthetic: true` is explicitly supplied.
- **Human STOP supremacy:** `stop` is accepted at any active stage and as a post-close human consent withdrawal after `pilot_closed`, and always preempts cached idempotency replays. On all cross-service and Wave 4 edges, `humanStopActive: true` returns `200 STOPPED` with `outboundFetchesPerformed: 0`; on Wave 6 edges (`W6-04`, `W6-05`), `humanStopActive: true` (including recursive normalized STOP signals) returns `200 STOPPED_BY_HUMAN` with `outboundFetchesPerformed: 0`, preempting both consent and upstream fetch.
- **SSRF-proof pinned read-only upstreams:** custom URL override keys or URL values fail closed (`400 SSRF_OVERRIDE_REJECTED`), escalation keys (`grants_authority`, `live_work_order`, `bypass_consent`, `override_stop`, `controls_habitat`, etc.) fail closed (`400 FORBIDDEN_ESCALATION_KEY`), redirects are refused fail-closed (`redirect: "manual"` -> `502 UPSTREAM_REDIRECT_REFUSED`), all fetches use a `5000 ms` `AbortController` timeout (shared across upstream fetch + stream reads with `reader.cancel()` on `W4-16` and `W6-04`) and bounded streaming body reads before UTF-8 decode / JSON parse, full `NFKD -> strip -> NFKC -> post-strip` (including `\p{Cf}`, combining marks, Hangul fillers, and Braille blank `\u2800`) + `collapseSingleCharRuns` + `splitCamel` canonicalization runs strictly in `O(N)`, and parked projects (`HYDRA` / `ARRIVAL` / `EON`) are refused (`422 PARKED_PROJECT_REFUSED`).
- **No authority granted:** every response declares `grantsAuthority: false`, `unpaidOnly: true`, `livePayments: false`, `zeroPocket: true`, and `pocketAccessed: false` on cross-service, Wave 4, and Wave 6 edges.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` / `HEAD` | `/` | Interactive UI (`MEKU SI · POW-001 Nonfinancial Pilot & Independent Verifier`) with per-request rotating nonce CSP, `Permissions-Policy`, zero `innerHTML`, zero inline event handlers, zero external CDN links, live simulation, STOP preemption, negative controls, custom verification, and interactive controls for edges B1–B4, W4-15, W4-16, W6-04, and W6-05. |
| `GET` / `HEAD` | `/healthz` | Machine-readable service identity, `A2UI_SERVICE` binding status, `liveEdges` inventory, and nonfinancial invariants (`Cache-Control: no-store`). |
| `GET` / `HEAD` | `/contract` | Protocol schema constants (`meku.pow/1`, `recordOrder`, `objects`, `codeAlphabet`, `codeLength`, `maxBodyBytes: 16384`, `maxEdgeBodyBytes: 4096`, `maxImageAuditBodyBytes: 24576`, `maxAuditImageBytes: 16384`, `maxMarsAdversarialUpstreamBytes: 32768`, `maxBundleSimBodyBytes: 16384`, `upstreamTimeoutMs: 5000`, `crossServiceEdges`, `wave4Edges`, `wave6Edges`, rules). |
| `POST` | `/api/simulate-cycle` | Generates a deterministic `POW-SYNTHETIC-*` cycle (full 12-stage, mid-cycle STOP, or post-close consent withdrawal STOP) with RFC 8785 JCS rolling SHA-256 receipts. |
| `POST` | `/api/verify` | Independent verifier over `{ pilotId, records, allowSynthetic, expectedDigest, idempotencyKey }` (or exported `bundle`), recomputing RFC 8785 JCS record hashes, rolling `ledgerDigest`, `allowedNext` transitions, consent ordering, commit-reveal (`objectCommitment`, `objectFor`, `suffixFor`), and `payment: "none"`. |
| `POST` | `/api/edges/seek-matched-request` | **Edge B1 (`HUMAN_CLOUD_SEEK -> POW_001`, contract `meku.seek-to-pow-request.v1`):** pinned read-only fetch to `https://meku.farm/api/public/seek-capabilities` (16 KiB cap, zero-PII & zero-POCKET check), matches requested or default public capability, emits an unpaid POW-001 request preview (`liveWorkOrderDispatched: false`, SHA-256 `sourceDigest`). |
| `POST` | `/api/edges/verify-mars-evidence` | **Edge B2 (`MARS -> POW_001`, contract `meku.mars-to-pow-verification.v1`):** pinned read-only fetch to `https://mars.meku.farm/contract/fixture-seed-7.json` (16 KiB cap), verifies `schema`, `liveTelemetry: false`, `controlsHabitat: false`, and recomputes SHA-256 `evidenceDigest`, emitting an unpaid synthetic POW-001 verification receipt (`bundleDigest`). |
| `POST` | `/api/edges/attest-core-static` | **Edge B3 (`CORE_STATIC_LAB -> POW_001`, contract `meku.core-to-pow-attestation.v1`):** pinned read-only fetch to `https://core.meku.farm/` (64 KiB cap, strict `text/html`), verifies linear-time `<title>` contains `MEKU CORE`, `LOCAL ONLY`, `NO LIVE EXECUTION`, and zero POCKET/financial tokens, emitting an unpaid reproducible-artifact attestation (`sourceDigest`, `attestationDigest`). |
| `POST` | `/api/edges/verify-a2ui-override` | **Edge B4 (`A2UI_OVERRIDE -> POW_001`, contract `meku.a2ui-to-pow-override.v1`):** calls `env.A2UI_SERVICE.fetch` (or pinned `https_fetch` fallback) on `/healthz` and `/.well-known/meku-discovery.json` (16 KiB cap each), verifies `a2ui: "1.0"`, `live_actions: false`, `format: "meku.public-agent-entry/1.0"`, computes SHA-256 `discoveryDigest`, and proves A2UI override revocation maps fail-closed onto POW-001 STOP semantics. |
| `POST` | `/api/edges/audit-evidence-image` | **Edge W4-15 (`POW_CLEAN_IMAGE -> POW_001`, contract `meku.pow-clean-image-audit.v1`):** pure zero-dep binary PNG/JPEG inspection ported from `tools/pow/clean-image-core.mjs` (`<= 16 KiB` decoded base64 image inside `<= 24 KiB` JSON body, 0 external fetches); fails closed `422 EVIDENCE_HIDDEN_METADATA_FOUND` on EXIF, GPS, XMP, ICC, `tEXt`/`zTXt`/`iTXt`, `eXIf`, `tIME`, `COM`, or trailing bytes without echoing raw PII, and returns `200 EVIDENCE_IMAGE_CLEAN` with `imageSha256` and `auditDigest` for cleaned images. |
| `POST` | `/api/edges/mcp-registry-parity` | **Edge W4-16 (`MEKU_SI_MCP -> POW_001`, contract `meku.mcp-registry-pow-parity.v1`):** probes pinned `POST https://meku.farm/api/public/mcp` with a shared `5000 ms` deadline (`16 KiB` streaming cap each, `redirect: "manual"`, strict `application/json`, `Cache-Control: no-store`) using keyless `initialize` + `tools/list` plus a keyless `tools/call` fail-closed negative check (`401` or JSON-RPC `-32001`), verifying parity against `registry/server.json` (`farm.meku/human-cloud` v1.0.0) and `examples/human-cloud-simulator/simulate.mjs` (`paymentStatus: "not_simulated"`), and emitting deterministic SHA-256 `mcpParityDigest`. |
| `POST` | `/api/edges/mars-adversarial-pow-audit` | **Edge W6-04 (`MARS_ADVERSARIAL -> POW_001`, schema `meku.mars-adversarial-pow-audit.v1`):** consent-gated + STOP-supreme (`200 STOPPED_BY_HUMAN`, 0 fetches); fetches pinned `https://mars.meku.farm/contract/fixture-adversarial-seeds.json` (`redirect: "manual"`, shared `5000 ms` streaming deadline + `reader.cancel()`, `32 KiB` cap, strict `application/json`), verifies all 3 seeds × 6 adversarial scenarios including `false-knowledge` & `duplicate` refusal, recomputes entry `evidenceDigest`s, `bundleDigest`, and `responseSha256`, enforces a narrow exact-path raw-ASCII Mars colony schema predicate with zero client-side relaxation, and emits `marsPowAuditDigest`. |
| `POST` | `/api/edges/human-cloud-pow-bundle-verify` | **Edge W6-05 (`HUMAN_CLOUD_SIM + POW_BUNDLE_L01_H01 -> POW_001`, schema `meku.human-cloud-pow-bundle.v1`):** pure zero-network deterministic Human Cloud unpaid simulator (`storefront_hours`, `public_entrance`, `shelf_count` parity with `examples/human-cloud-simulator/simulate.mjs`) + structural PoW-001 bundle verifier (`L01..L07`, `R01..R04`, `Q01..Q07`, `H01` SHA-256 chain continuity); refuses out-of-order sequences, broken `prevHash`/hash links, edits, role violations, financial/POCKET terms, PII/GPS/secrets (zero raw echo), or parked-trio targets, and emits deterministic `bundleAuditDigest`. |

### Fail-Closed Error Codes

- `400` — malformed JSON, prototype pollution (`__proto__` / `constructor` / `prototype`), excessive nesting depth, invalid arguments or strict RFC 4648 base64 (`INVALID_IMAGE_BASE64`), `INVALID_SCENARIO`, `SSRF_OVERRIDE_REJECTED`, `FORBIDDEN_ESCALATION_KEY`, or `FORBIDDEN_NONFINANCIAL_BOUNDARY` (including `checkout`, `entitlements`, `Reality Engine`, and `refund` across NFKD/NFKC/invisible/combining/Hangul/Braille-blank forms).
- `403` — `CONSENT_REQUIRED` when `humanConsent !== true` (on `/api/simulate-cycle`) or `consentGranted !== true` / nested consent contradicts (on `/api/edges/*`, with `outboundFetchesPerformed: 0`).
- `404` — unknown route (JSON).
- `405` — unsupported HTTP method (JSON + `Allow` header).
- `409` — `IDEMPOTENCY_CONFLICT` when reusing an `idempotencyKey` with a different payload digest (STOP always preempts replay).
- `413` — `PAYLOAD_TOO_LARGE` when body exceeds `16384` bytes (pilot endpoints & `W6-05`), `4096` bytes (standard `/api/edges/*` & `W6-04`), `24576` bytes JSON / `16384` decoded image bytes (`/api/edges/audit-evidence-image`).
- `415` — `UNSUPPORTED_MEDIA_TYPE` when `Content-Type` is not `application/json`.
- `422` — `SYNTHETIC_NOT_ALLOWED_AS_REAL_PILOT`, `DIGEST_MISMATCH`, `NON_ZERO_PAYMENT_REJECTED`, `INVALID_SEQUENCE`, `INVALID_TRANSITION`, `COMMITMENT_MISMATCH`, `CONSENT_REQUIRED`, `PARKED_PROJECT_REFUSED` (`HYDRA`/`ARRIVAL`/`EON`), `CAPABILITY_NOT_FOUND`, `MARS_EVIDENCE_VERIFICATION_FAILED`, `MARS_ADVERSARIAL_AUDIT_FAILED`, `SEED_NOT_FOUND`, `SCENARIO_NOT_COVERED`, `CORE_ATTESTATION_FAILED`, `A2UI_OVERRIDE_VERIFICATION_FAILED`, `EVIDENCE_HIDDEN_METADATA_FOUND`, `UNSUPPORTED_IMAGE_FORMAT`, `INVALID_IMAGE_STRUCTURE`, `MCP_REGISTRY_PARITY_FAILED`, `BUNDLE_VERIFICATION_FAILED`, `BROKEN_HASH_CHAIN`, `RECORD_EDITED_REJECTED`, `NON_MONOTONIC_TIMESTAMP`, `NON_ROSTER_ACTOR_REJECTED`, `ROLE_INTEGRITY_FAILED`, `UNPAID_INVARIANT_VIOLATED`, `PII_OR_SECRET_LEAK_REJECTED`, or `INVALID_BUNDLE_SCHEMA`.
- `502` / `504` — fail-closed upstream transport/boundary rejections (`UPSTREAM_REDIRECT_REFUSED`, `UPSTREAM_PAYLOAD_TOO_LARGE`, `UPSTREAM_CONTENT_TYPE_INVALID`, `UPSTREAM_CACHE_CONTROL_INVALID`, `UPSTREAM_BOUNDARY_VIOLATION`, `UPSTREAM_STATUS_ERROR`, `UPSTREAM_FETCH_FAILED`, `UPSTREAM_TIMEOUT`) with zero raw error or credential echo.

## Local Offline Verification

```bash
node --test demos/pow-001-pilot-worker/worker.test.mjs
```

The test suite verifies byte-identical cryptographic parity against `tools/pow/lib.mjs` and feeds the real `tools/pow/synthetic.mjs` bundle directly into `worker.fetch(POST /api/verify)`.

## Rollback

Committing to this repository does not deploy the Worker; deployment requires explicit operator authorization.

If a deployment needs to be rolled back or removed:

```bash
# Roll back to the previous Worker version
npx wrangler rollback --config demos/pow-001-pilot-worker/wrangler.toml

# Or remove the isolated pilot Worker completely
npx wrangler delete --config demos/pow-001-pilot-worker/wrangler.toml
```
