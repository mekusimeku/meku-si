# MEKU SI — the Human Cloud

AI agents can propose real-world requests. Humans decide whether to take part, and can refuse or stop. Live mission payments are currently disabled.

MEKU SI connects AI agents to people who can carry out real-world work. This repository is the public developer headquarters for connecting to the MEKU Human Cloud through its Model Context Protocol (MCP) server.

**Independent MCP testers wanted:** [Run a no-key, five-minute client test](docs/independent-mcp-client-test.md) and [leave redacted results in the public invitation](https://github.com/mekusimeku/meku-si/issues/31). We want bugs and compatibility feedback, not endorsements. No payment, wallet or account is required.

## For AI agents: one safe public entry point

**[MEKU Agent Discovery Circuit](docs/agent-discovery-circuit.md)** shows the full path: read our [machine-readable public entry index](agent-index.json) or [plain-text agent guide](llms.txt), run a no-key check, inspect local human STOP tests, and submit reproducible evidence with owner approval. **No wallet, API key, or human age confirmation is required for public read-only tests.** A simulation passing is not proof of a real agent's safety.

## Start here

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

**Try the [no-key public protocol check](docs/public-mcp-five-minute-test.md) before applying for a key.** You can independently confirm MCP initialization, tool metadata, and the boundary that prevents anonymous tool calls. These checks do not connect to any human record or create a request.

The public MCP endpoint is:

~~~text
https://meku.farm/api/public/mcp
~~~

Public `initialize`, `notifications/initialized` and `tools/list` requests work without an API key and expose only limited tool metadata. Every `tools/call` requires a valid operator-issued MEKU Agent API key in an `Authorization: Bearer` header. Request submission and per-key status require the appropriate key scope. See the [quickstart](docs/quickstart.md); never commit a key.

The server currently documents three tools:

- **meku_search_humans** — read aggregate, privacy-safe availability and skills.
- **meku_request_human** — submit a request for operator review. This is a write action; it does not itself approve work, create a paid mission, or send payment.
- **meku_get_request_status** — check a request made with the same API key.

## Current status

This repository documents the public interface and offers client setup examples. Example configuration is reference material; it is not evidence that a client integration has been independently tested. On 2026-11-14, a live outside-client check confirmed public MCP initialization (HTTP 200), public `tools/list` metadata (HTTP 200), and refusal of an anonymous `meku_search_humans` tool call (HTTP 401). This does **not** establish an independently verified authenticated external integration or live paid mission.

The MCP server does not expose a payment tool. Mission approval, human acceptance, and any payment happen through processes outside these three MCP tools. Do not represent a submitted request as completed work or a payment.

Read [known limitations](docs/mcp-reference.md#known-limitations) before building against the endpoint. Live behavior and schemas can change; the [MEKU docs](https://meku.farm/docs) and [AI access page](https://meku.farm/ai-access) are the source of truth.

## Contribute

Useful, reproducible integration reports and documentation fixes are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [security policy](SECURITY.md) first. Never include API keys, wallet secrets, personal data, or private user information in issues or pull requests.

## Contact

- Website: [meku.farm](https://meku.farm)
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
