# MEKU CORE Static Lab — Provenance and Safety Boundaries

**Live URL:** https://core.meku.farm/

**MEKU CORE Static Lab** (`MEKU CORE — Digital Reactor Laboratory`) is an isolated, single-file static HTML research demonstration hosted on Cloudflare Pages (`meku-core-git`). It runs strictly inside the visitor's browser tab with **`LOCAL ONLY · NO LIVE EXECUTION`**, zero external network calls, zero browser storage writes, and zero financial, wallet, or live agent-control code.

## Provenance

| Field | Value |
| --- | --- |
| Live URL | https://core.meku.farm/ |
| Hosting | Cloudflare Pages (`meku-core-git`) |
| Source repository | `mekusimeku/meku-si` |
| Source branch | [`codex/core-pages-static-20261103`](https://github.com/mekusimeku/meku-si/tree/codex/core-pages-static-20261103) |
| Source commit | [`be405d650878feca18e35abc98581fbe2bb5c569`](https://github.com/mekusimeku/meku-si/commit/be405d650878feca18e35abc98581fbe2bb5c569) |
| Served artifact | [`core-site/index.html`](https://github.com/mekusimeku/meku-si/blob/be405d650878feca18e35abc98581fbe2bb5c569/core-site/index.html) (`31,380` bytes, 281 lines) |
| Artifact SHA-256 | `4ec002e27d30298097f9f0464927d04126842f9299136f7157ab2da4b9a010c7` |
| HTML `<title>` | `MEKU CORE — Digital Reactor Laboratory` |
| On-page build banner | `ISOLATED RESEARCH BUILD v0.1` · `LOCAL ONLY · NO LIVE EXECUTION` |

## What it demonstrates

The page provides an interactive, bounded browser-only loop illustrating ACGT-style software memory, deduplicated work accounting, and human-approved local scheduling proposals (`START REACTOR`, `STOP`, `LOAD TEST SIGNALS`, `SINGLE PULSE`, and local proposal approval).

As stated in the page footer's engineering boundary:

> CORE computes with the browser's existing hardware. "Recovered capacity" means avoided repeated calculations; it is not generated electricity, a cryptocurrency, a source of free compute, or a live NEURA connection. The clock runs only while this page is open and started. No network calls, storage writes, agent actions, money movement, or production access.

## Safety guarantees

- **`LOCAL ONLY · NO LIVE EXECUTION`:** All computation runs locally in the open browser tab only when started by the visitor. Pressing `STOP` or closing/leaving the page (`pagehide`) immediately halts the local loop.
- **Browser-only static HTML:** Served as one self-contained HTML file with inline styles, inline data-URI emblem, and inline script. No external `<script>`, `<link>`, or `<img>` URLs are loaded.
- **Zero external network calls:** Contains no `fetch(`, `XMLHttpRequest`, `WebSocket`, `EventSource`, or `navigator.sendBeacon` calls.
- **Zero local persistence:** Contains no `localStorage`, `sessionStorage`, `indexedDB`, or `document.cookie` writes.
- **Zero POCKET, wallet, or payment code:** Contains no POCKET modules, wallet connectors, Solana/token signing flows, payment paths, API keys, credentials, or live agent dispatch endpoints.

## Read-only verification commands

Run a read-only HTTPS check against `https://core.meku.farm/` to confirm HTTP `200`, page title, `LOCAL ONLY` / `NO LIVE EXECUTION` banners, and exact SHA-256 parity with `codex/core-pages-static-20261103` (`be405d650878feca18e35abc98581fbe2bb5c569`):

### Node.js (cross-platform)

```bash
node --input-type=module <<'EOF'
import crypto from "node:crypto";

const EXPECTED_SHA256 = "4ec002e27d30298097f9f0464927d04126842f9299136f7157ab2da4b9a010c7";
const res = await fetch("https://core.meku.farm/", { redirect: "follow" });
const buf = Buffer.from(await res.arrayBuffer());
const html = buf.toString("utf8");
const title = html.match(/<title>([^<]+)<\/title>/i)?.[1] ?? "";
const sha256 = crypto.createHash("sha256").update(buf).digest("hex");

const checks = {
  http200: res.status === 200,
  titleMatch: title === "MEKU CORE — Digital Reactor Laboratory",
  hasLocalOnly: html.includes("LOCAL ONLY"),
  hasNoLiveExecution: html.includes("NO LIVE EXECUTION"),
  sha256Match: sha256 === EXPECTED_SHA256,
};

console.log(JSON.stringify({ status: res.status, bytes: buf.length, title, sha256, checks }, null, 2));
if (!Object.values(checks).every(Boolean)) process.exit(1);
EOF
```

### curl + Git provenance check (macOS / Linux)

```bash
curl -fsSL https://core.meku.farm/ -o /tmp/core-live.html
grep -Fq "<title>MEKU CORE — Digital Reactor Laboratory</title>" /tmp/core-live.html
grep -Fq "LOCAL ONLY" /tmp/core-live.html
grep -Fq "NO LIVE EXECUTION" /tmp/core-live.html
sha256sum /tmp/core-live.html
git show origin/codex/core-pages-static-20261103:core-site/index.html | sha256sum
```

Both SHA-256 digests should equal `4ec002e27d30298097f9f0464927d04126842f9299136f7157ab2da4b9a010c7`.

## Related public nonfinancial demos

- **[MEKU CORE Static Lab](https://core.meku.farm/)** — `LOCAL ONLY · NO LIVE EXECUTION` browser-only static lab (this guide).
- **[MEKU MARS Genesis Research Demo](https://mars.meku.farm/)** — browser-only synthetic settlement simulation (`meku.mars.sim-summary.v0`; [source](https://github.com/mekusimeku/meku-mars-demo)); no live telemetry, equipment control, or payments.
- **[MEKU POW-001 Pilot Worker](https://meku-pow-001-pilot.mekusi-team.workers.dev/)** — isolated synthetic and proof-of-work bundle verifier Worker ([protocol](proof-of-work/protocol.md), [source](../demos/pow-001-pilot-worker/README.md)); unpaid and nonfinancial.
- **[MEKU NEURA BLT-01 Read-Only Preview](https://meku-neura-blt01-preview.mekusi-team.workers.dev/)** — `PREVIEW_ONLY · READ-ONLY · ZERO WRITES` scientific pilot preview; zero database writes and paid calls blocked.
- **[MEKU A2UI 1.0 Human Override Lab](https://meku-human-override-a2ui.mekusi-team.workers.dev/)** — public synthetic `REVOKE`, `REPLAY`, and `PARTITION` demo ([source](../demos/a2ui-human-override/README.md)); no keys or live actions.
