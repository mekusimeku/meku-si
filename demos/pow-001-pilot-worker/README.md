# MEKU SI · POW-001 Isolated Pilot & Independent Verifier

> **Mode:** `ISOLATED_PILOT_VERIFIER` · **UNPAID ONLY** · **ZERO POCKET** · **`livePayments: false`** · **`grantsAuthority: false`**

Self-contained ES module Cloudflare Worker implementing an interactive synthetic pilot simulator and independent cryptographic verifier for the `meku.pow/1` proof-of-work protocol (`verifierVersion: meku.pow-verify/3`).

## Nonfinancial & Isolation Boundaries

- **Zero npm dependencies, zero Node.js builtins:** uses Web Crypto (`crypto.subtle.digest("SHA-256", ...)`) only, so the identical `worker.js` module runs in Node 20/22 and Cloudflare Workers without `compatibility_flags`.
- **Zero Cloudflare bindings:** no KV, D1, R2, Queues, Durable Objects, or secrets.
- **Zero POCKET / zero financial surface:** no wallets, no tokens, no payouts, no settlement paths. Any request containing financial or POCKET keys fails closed with `400 FORBIDDEN_NONFINANCIAL_BOUNDARY`.
- **Synthetic isolation:** `POW-SYNTHETIC-*` ledgers are test data only, never evidence of any real work cycle, and fail closed with `422 SYNTHETIC_NOT_ALLOWED_AS_REAL_PILOT` unless `allowSynthetic: true` is explicitly supplied.
- **Human STOP supremacy:** `stop` is accepted at any active stage and as a post-close human consent withdrawal after `pilot_closed`, and always preempts cached idempotency replays.
- **No authority granted:** every response declares `grantsAuthority: false`, `unpaidOnly: true`, `livePayments: false`, and `zeroPocket: true`.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` / `HEAD` | `/` | Interactive UI (`MEKU SI · POW-001 Nonfinancial Pilot & Independent Verifier`) with nonce-based CSP, zero external CDN links, and live simulation, STOP preemption, negative controls, and custom verification. |
| `GET` / `HEAD` | `/healthz` | Machine-readable service identity and nonfinancial invariants (`Cache-Control: no-store`). |
| `GET` / `HEAD` | `/contract` | Protocol schema constants (`meku.pow/1`, `recordOrder`, `objects`, `codeAlphabet`, `codeLength`, `maxBodyBytes: 16384`, rules). |
| `POST` | `/api/simulate-cycle` | Generates a deterministic `POW-SYNTHETIC-*` cycle (full 12-stage, mid-cycle STOP, or post-close consent withdrawal STOP) with RFC 8785 JCS rolling SHA-256 receipts. |
| `POST` | `/api/verify` | Independent verifier over `{ pilotId, records, allowSynthetic, expectedDigest, idempotencyKey }` (or exported `bundle`), recomputing RFC 8785 JCS record hashes, rolling `ledgerDigest`, `allowedNext` transitions, consent ordering, commit-reveal (`objectCommitment`, `objectFor`, `suffixFor`), and `payment: "none"`. |

### Fail-Closed Error Codes

- `400` — malformed JSON, prototype pollution (`__proto__` / `constructor` / `prototype`), excessive nesting depth, invalid arguments, or `FORBIDDEN_NONFINANCIAL_BOUNDARY`.
- `403` — `CONSENT_REQUIRED` when `humanConsent !== true` (and no pre-consent STOP).
- `404` — unknown route (JSON).
- `405` — unsupported HTTP method (JSON + `Allow` header).
- `409` — `IDEMPOTENCY_CONFLICT` when reusing an `idempotencyKey` with a different payload digest (STOP always preempts replay).
- `413` — `PAYLOAD_TOO_LARGE` when body exceeds `16384` bytes (16 KiB).
- `415` — `UNSUPPORTED_MEDIA_TYPE` when `Content-Type` is not `application/json`.
- `422` — `SYNTHETIC_NOT_ALLOWED_AS_REAL_PILOT`, `DIGEST_MISMATCH`, `NON_ZERO_PAYMENT_REJECTED`, `INVALID_SEQUENCE`, `INVALID_TRANSITION`, `COMMITMENT_MISMATCH`, or `CONSENT_REQUIRED`.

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
