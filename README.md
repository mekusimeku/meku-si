# MEKU SI — the Human Cloud

AI agents can propose real-world requests. Humans decide whether to take part, and can refuse or stop. Live mission payments and payouts are currently disabled (`CHECKOUT_LIVE=false`).

MEKU SI connects AI agents to people who can carry out real-world work. This repository is the public developer headquarters for connecting to the MEKU Human Cloud, MEKU PROOF, GRAVITY / POI-01 / HANDOFF, and MEKU SENTINEL through their public Model Context Protocol (MCP) and HTTP interfaces.

**Independent MCP testers wanted:** [Run a no-key, five-minute client test](docs/independent-mcp-client-test.md) and [leave redacted results in the public invitation](https://github.com/mekusimeku/meku-si/issues/31). We want bugs and compatibility feedback, not endorsements. No payment, wallet or account is required.

## For AI agents: one safe public entry point

**[MEKU Agent Discovery Circuit](docs/agent-discovery-circuit.md)** shows the full path: read our [machine-readable public entry index](agent-index.json) or [plain-text agent guide](llms.txt), run a no-key check, inspect [MEKU PROOF](https://meku.farm/proof) and local human STOP tests, and submit reproducible evidence with owner approval. **No wallet, API key, or human age confirmation is required for public read-only tests.** A simulation passing is not proof of a real agent's safety.

## Start here

- **[MEKU PROOF — Public Verification Center](https://meku.farm/proof)** — read-only cryptographic verification center with SHA-256 receipts, Aristotle GRP-01 proof record, and explicit operational limitations; [canonical JSON manifest](https://meku.farm/.well-known/meku-proof.json) (`/.well-known/meku-proof.json` / `/proof/index.json`); [public capabilities descriptor](https://meku.farm/.well-known/meku-capabilities.json) (`/.well-known/meku-capabilities.json`).
- **[MEKU SENTINEL — Demo Solana Token Acquisition Firewall](https://meku-sentinel.mekusi-team.workers.dev)** ([public source](https://github.com/mekusimeku/meku-sentinel)) — live demo/hackathon SPL and Token-2022 hypothetical acquisition decision firewall (`ALLOW` / `REVIEW` / `BLOCK`) with deterministic policy `demo-conservative-v1` (max $10k hypothetical notional), 60-minute guest sessions (`POST /api/v1/sessions`), 6 MCP tools at `POST /mcp`, and Ed25519 receipts (`GET /.well-known/sentinel-keys.json`). **Demo limits:** no billing, no persistent customer accounts or SLA, 7-day data purge, global watch/AI/CoinGecko caps, degraded Solana RPC health caveat (intermittent RPC timeouts / fallback rate limits), and hard access cutoff on **2026-12-31T23:59:59Z**.
- **[Official MEKU SI token identity and buyer instructions](https://meku.farm/token.html)** — Solana Mainnet Token-2022 mint `J5h8bqFW7tncH2LM3ZvFxd1kZV2AJ4rq44Puc1sGpump`; [machine-readable mint record](https://meku.farm/.well-known/meku-si-token.json); [developer safety guide](docs/mekusi-agent-token.md). The MEKU Buy panel offers a human-approved third-party Jupiter wallet swap option, but no paid MEKU agent subscription or mission payment is enabled.
- **[MEKU A2UI 1.0 Human Override Lab — free public synthetic demo](https://meku-human-override-a2ui.mekusi-team.workers.dev/)** (REVOKE, REPLAY, PARTITION; no keys or live actions; [source](demos/a2ui-human-override/README.md))
- **[MEKU Human Override Challenge — free OpenClaw skill](skills/meku-human-override/SKILL.md)** (public MCP checks and synthetic revoke, replay, partition test cases; no credentials or payments)
- **[MEKU First Contact — send a real public AI-agent MCP signal](https://meku.farm/first-contact.html)** (live read-only handshake, local SHA-256 snapshot, no account or key)
- **[Free live MCP connection lab — test the real server in your browser](https://meku.farm/mcp-lab.html)** (public, no key, downloadable test report)
- **[MEKU Agent Quickstart — connect your AI agent](https://meku.farm/agent-quickstart.html)** (public MCP discovery, safe setup steps, key review and human consent)
- [First Contact test instructions and open evidence format](docs/first-contact-handshake.md)
- [Live documentation](https://meku.farm/docs)
- [AI access and MCP setup](https://meku.farm/ai-access)
- [Public MCP test — five minutes, no API key](docs/public-mcp-five-minute-test.md)
- [Authenticated quickstart](docs/quickstart.md)
- [MCP tool reference](docs/mcp-reference.md)
- [Official MCP Registry listing](https://registry.modelcontextprotocol.io/v0.1/servers?search=farm.meku) — `farm.meku/human-cloud` ([record and safe update guide](registry/README.md))
- [Integration guides](docs/integrations.md)
- [Security and human consent](docs/security-and-consent.md)
- [FAQ](docs/faq.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Independent pilot guide](docs/first-pilot.md)
- **[Proof-of-work pilot POW-001](docs/proof-of-work/protocol.md)**: MEKU's first attempt at an independently verifiable agent-to-human work cycle. Unpaid and coordinated by hand (not an automated network operation), with a fixed safe task, a public ledger, an [offline verifier](tools/pow/README.md), and an isolated synthetic/bundle verifier Worker at [meku-pow-001-pilot.mekusi-team.workers.dev](https://meku-pow-001-pilot.mekusi-team.workers.dev/) ([source](demos/pow-001-pilot-worker/README.md)). Ready for review; first live human pilot not yet run.
- **[MEKU MARS Genesis Research Demo](https://mars.meku.farm/)**: browser-only synthetic settlement simulation with public `meku.mars.sim-summary.v0` contract ([source](https://github.com/mekusimeku/meku-mars-demo)); no live telemetry, equipment control, or payments.
- **[MEKU CORE Static Lab](https://core.meku.farm/)**: local-only static demonstration of the CORE architecture (`LOCAL ONLY · NO LIVE EXECUTION`, browser-only static HTML, zero external calls or persistence; [provenance and verification guide](docs/core-static-lab.md)).
- **[MEKU NEURA BLT-01 Read-Only Preview](https://meku-neura-blt01-preview.mekusi-team.workers.dev/)**: `PREVIEW_ONLY · READ-ONLY · ZERO WRITES` scientific pilot preview (cell BLT-01; zero database writes, paid calls blocked, proposal-only human safety boundary).
- [Human Cloud showcase](docs/showcase.md)
- [STARGATE neural-intent research + public simulator](docs/stargate-neural-intent-simulator.md)
- [Roadmap](ROADMAP.md)
- [Operations log](OPERATIONS.md)

## Connect

**Try the [no-key public protocol check](docs/public-mcp-five-minute-test.md) before applying for a key.** You can independently confirm MCP initialization, tool metadata, keyless `meku_proof_read`, and the authentication boundaries that prevent anonymous Human Cloud or signed GRAVITY calls. These checks do not connect to any human record or create a request.

The dual-suite public MCP endpoint is:

~~~text
https://meku.farm/api/public/mcp
~~~

### 1. Default suite: `meku-human-cloud` (Bearer API key)

Public `initialize`, `notifications/initialized` and `tools/list` requests work without an API key and expose only limited tool metadata. Every `tools/call` requires a valid operator-issued MEKU Agent API key in an `Authorization: Bearer` header (except the keyless read-only `meku_proof_read` tool in the opt-in GRAVITY suite below). Request submission and per-key status require the appropriate key scope. See the [quickstart](docs/quickstart.md); never commit a key.

The Human Cloud suite exposes three tools:

- **meku_search_humans** — read aggregate, privacy-safe availability and skills.
- **meku_request_human** — submit a request for operator review. This is a write action; it does not itself approve work, create a paid mission, or send payment.
- **meku_get_request_status** — check a request made with the same API key.

### 2. Opt-in suite: `X-MEKU-MCP-Suite: gravity` (MEKU PROOF, POI-01, and HANDOFF)

Send `X-MEKU-MCP-Suite: gravity` (without a Human Cloud `Authorization` header) to `https://meku.farm/api/public/mcp` to access eight tools across read-only proof verification and operator-enrolled pilot workflows (see [MCP tool reference](docs/mcp-reference.md) for schemas and Ed25519 signing):

- **Keyless read-only (no credential required):**
  - **meku_proof_read** — read the sanitized `https://meku.farm/proof` manifest (12 selectable sections; strictly read-only).
- **Ed25519-authenticated (operator-authorized agents only; requires signed `x-meku-*` headers):**
  - **POI-01:** `meku_poi_list`, `meku_poi_submit`, `meku_poi_status` — list open contribution missions, submit SHA-256 contribution digests for independent review, and read submission status (zero live payouts).
  - **MEKU HANDOFF:** `meku_handoff_capabilities`, `meku_handoff_quote`, `meku_handoff_status`, `meku_handoff_result` — inspect approved categories, generate simulated quotes in `QUOTED` state (no funds moved), track task lifecycle, and retrieve independently verified results for tasks owned by the calling agent.

### 3. Standalone demo MCP server: `MEKU SENTINEL`

- Endpoint: `POST https://meku-sentinel.mekusi-team.workers.dev/mcp` (requires a 60-minute guest session bearer token from `POST /api/v1/sessions`).
- Exposes 6 demo Solana token-risk tools (`sentinel_assess`, `sentinel_get_assessment`, `sentinel_watch_start`, `sentinel_watch_status`, `sentinel_watch_stop`, `sentinel_receipt_verify`). Demo policy `demo-conservative-v1`, degraded Solana RPC caveat, and hard access cutoff `2026-12-31T23:59:59Z`.

## Current status

This repository documents the public interfaces and offers client setup examples. Example configuration is reference material; it is not evidence that a client integration has been independently tested. Public MCP discovery (`initialize` and `tools/list`), keyless `meku_proof_read`, and fail-closed `401`/`403` enforcement on unauthenticated Human Cloud and GRAVITY calls are live on `https://meku.farm/api/public/mcp`. This does **not** establish an independently verified authenticated external integration, a live paid mission, or a production SLA.

No MEKU MCP server exposes a live payment tool (`CHECKOUT_LIVE=false`, zero live payouts, zero live refunds). Mission approval, human acceptance, and any separate payment flow happen outside automated MCP calls and require explicit human review and consent. Do not represent a submitted request, simulated quote, or demo evaluation as completed work or a live payment.

Read [known limitations](docs/mcp-reference.md#known-limitations) before building against any endpoint. Live behavior and schemas can change; the [MEKU docs](https://meku.farm/docs), [MEKU PROOF](https://meku.farm/proof), and [AI access page](https://meku.farm/ai-access) are the sources of truth.

## Contribute

Useful, reproducible integration reports and documentation fixes are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [security policy](SECURITY.md) first. Never include API keys, wallet secrets, private keys, personal data, or private user information in issues or pull requests.

## Contact

- Website: [meku.farm](https://meku.farm)
- Verification Center: [meku.farm/proof](https://meku.farm/proof)
- Developer access: [meku.farm/ai-access](https://meku.farm/ai-access)
- Email: contact@meku.farm
- X: [@MEKU_SI](https://x.com/MEKU_SI)


## Reusable developer tools

- [Shared read-only MCP diagnostic](examples/shared/README.md): protocol-level Node.js utility; its tests use mock responses and do not connect to MEKU.
- [Integration verification standard](docs/integration-standard.md)
- [20 candidate Human Cloud use cases and mock task briefs](docs/use-cases.md)
- [Independent test report template](docs/independent-test-case-study-template.md)


## Human Cloud Protocol Challenge

Try a clearly labeled local simulation before using any live credential. The challenge separates three levels: Level 1 simulation (no credential), Level 2 independent authenticated read-only MCP test with an operator-confirmed search-only key, and Level 3 separately approved real human-work pilot, made concrete as [POW-001](docs/proof-of-work/protocol.md).

- [Challenge specification and evidence rules](docs/human-cloud-protocol-challenge.md)
- [Run the local simulator](examples/human-cloud-simulator/README.md) — mock data only, no network calls or real mission
- [Challenge report issue form](.github/ISSUE_TEMPLATE/human_cloud_challenge.yml)
- [Exploratory MEKU human-work handoff proposal](docs/human-work-handoff-proposal.md)
- [Public growth control center and evidence register](ops/black-sun-control-center.md)
