// Offline test suite for MEKU SI · POW-001 Isolated Zero-POCKET Pilot & Independent Verifier.
// Verifies byte-identical crypto & protocol parity with tools/pow/lib.mjs, tools/pow/synthetic.mjs,
// and tools/pow/verify.mjs, plus full positive, negative, STOP supremacy, idempotency, and header checks.
// Zero network, zero secrets, zero POCKET.

import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { deflateSync, gzipSync } from "node:zlib";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as powLib from "../../tools/pow/lib.mjs";
import * as powRecord from "../../tools/pow/record.mjs";
import * as powRequest from "../../tools/pow/request.mjs";
import * as cleanImageCore from "../../tools/pow/clean-image-core.mjs";
import * as buildCleanImageMod from "../../tools/pow/build-clean-image.mjs";
import * as powExportMod from "../../tools/pow/export.mjs";
import { buildSyntheticPilot, makeIcc, makeJpeg, makePng, pngChunk, SYNTHETIC, tiffWithGps } from "../../tools/pow/synthetic.mjs";
import { verifyBundle } from "../../tools/pow/verify.mjs";
import * as searchVerifyMod from "../../examples/shared/mcp-search-only-verify.mjs";
import { runSimulation } from "../../examples/human-cloud-simulator/simulate.mjs";
import worker, * as workerMod from "./worker.js";

const ORIGIN = "https://meku-pow-001-pilot.example.workers.dev";
const workerSource = readFileSync(new URL("./worker.js", import.meta.url), "utf8");

function req(path, { method = "GET", headers = {}, body, env } = {}) {
  const init = { method, headers };
  if (body !== undefined) init.body = body;
  return worker.fetch(new Request(`${ORIGIN}${path}`, init), env);
}

function postJson(path, payload, extraHeaders = {}, env) {
  return req(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...extraHeaders },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
    env,
  });
}

function assertSecurityHeaders(res, { expectHtml = false } = {}) {
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(res.headers.get("referrer-policy"), "no-referrer");
  assert.equal(res.headers.get("x-frame-options"), "DENY");
  const csp = res.headers.get("content-security-policy");
  assert.ok(csp && csp.includes("default-src 'none'"), `expected strict CSP, got: ${csp}`);
  if (expectHtml) {
    assert.match(csp, /script-src 'nonce-[0-9a-f]{32}'/);
    assert.match(csp, /style-src 'nonce-[0-9a-f]{32}'/);
    assert.doesNotMatch(csp, /unsafe-inline/i);
  }
}

// ---------------------------------------------------------------------------
// 1. Static isolation & zero-dependency / zero-Node-builtin checks

test("worker.js is pure ES module with zero Node builtins, zero external CDN links, zero innerHTML, zero POCKET imports", () => {
  assert.doesNotMatch(workerSource, /\bfrom\s+["']node:/);
  assert.doesNotMatch(workerSource, /\brequire\s*\(/);
  assert.doesNotMatch(workerSource, /\bBuffer\./);
  assert.doesNotMatch(workerSource, /\bprocess\.env\b/);
  assert.doesNotMatch(workerSource, /<script[^>]+src=/i);
  assert.doesNotMatch(workerSource, /<link[^>]+href=/i);
  assert.doesNotMatch(workerSource, /\.innerHTML\b/);
  assert.doesNotMatch(workerSource, /\bonclick\s*=/i);
  assert.doesNotMatch(workerSource, /\bonchange\s*=/i);
  assert.doesNotMatch(workerSource, /\bonsubmit\s*=/i);
  assert.ok(workerSource.includes('crypto.subtle.digest("SHA-256"'), "must use Web Crypto SHA-256");
});

// ---------------------------------------------------------------------------
// 2. Byte-identical cryptographic & protocol parity against tools/pow/lib.mjs

test("protocol constants match tools/pow/lib.mjs exactly", () => {
  assert.equal(workerMod.PROTOCOL, powLib.PROTOCOL);
  assert.deepEqual([...workerMod.RECORD_ORDER], [...powLib.RECORD_ORDER]);
  assert.deepEqual([...workerMod.OBJECTS], [...powLib.OBJECTS]);
  assert.equal(workerMod.CODE_ALPHABET, powLib.CODE_ALPHABET);
  assert.equal(workerMod.CODE_LENGTH, powLib.CODE_LENGTH);
  assert.equal(workerMod.BUDGET_TEXT, powLib.BUDGET_TEXT);
  assert.equal(workerMod.EVIDENCE_HOURS_AFTER_REVEAL, powLib.EVIDENCE_HOURS_AFTER_REVEAL);
  assert.equal(workerMod.CYCLE_HOURS, powLib.CYCLE_HOURS);
});

test("RFC 8785 JCS canonicalize and SHA-256 helpers are byte-identical to tools/pow/lib.mjs", async () => {
  const vectors = [
    null,
    true,
    false,
    0,
    -42,
    Number.MAX_SAFE_INTEGER,
    "hello\n\"world\" \u00e9 \u{1F6D1}",
    [3, 1, 2, { b: true, a: null }],
    {
      z: 1,
      a: 2,
      "\u00e9": "latin",
      "\u{1F600}": "emoji",
      "\uFF01": "fullwidth",
      nested: { y: [1, 2, { d: "x", c: "y" }], x: false },
    },
  ];

  for (const v of vectors) {
    assert.equal(workerMod.canonicalize(v), powLib.canonicalize(v));
    assert.equal(await workerMod.recordHash(v), powLib.recordHash(v));
  }

  // Non-safe integers / floats / lone surrogates must throw in both implementations.
  assert.throws(() => workerMod.canonicalize(1.5));
  assert.throws(() => workerMod.canonicalize(Number.NaN));
  assert.throws(() => workerMod.canonicalize("\uD800"));

  // Commitments & object/suffix derivation parity across multiple inputs.
  const requestIds = [
    "00000000-0000-4000-8000-00000000c0de",
    "A1B2C3D4-E5F6-4A7B-8C9D-0E1F2A3B4C5D",
  ];
  for (const id of requestIds) {
    assert.equal(await workerMod.requestIdCommitment(id), powLib.requestIdCommitment(id));
  }

  const salts = [
    "00112233445566778899aabbccddeeff",
    "73796e7468657469632d73616c742121",
    "deadbeefcafebabe0123456789abcdef",
  ];
  for (const salt of salts) {
    assert.equal(await workerMod.objectCommitment(salt), powLib.objectCommitment(salt));
    for (const commentId of [1, 42, 1006, 999999]) {
      assert.equal(await workerMod.objectFor(salt, commentId), powLib.objectFor(salt, commentId));
      assert.equal(await workerMod.suffixFor(salt, commentId), powLib.suffixFor(salt, commentId));
    }
  }
});

test("real tools/pow/synthetic.mjs bundle verifies with byte-identical rolling ledgerDigest in POST /api/verify", async () => {
  const { bundle, loadEvidence } = await buildSyntheticPilot();
  const ref = verifyBundle(bundle, { loadEvidence, allowSynthetic: true });
  assert.equal(ref.verdict, "PASS");
  assert.equal(ref.records_in_order.length, 12);

  // Direct ledgerDigest function parity over all 12 real synthetic records
  const workerDigest = await workerMod.ledgerDigest(ref.pilot_id, ref.records_in_order);
  assert.equal(workerDigest, ref.ledger_digest);
  assert.equal(workerDigest, powLib.ledgerDigest(ref.pilot_id, ref.records_in_order));

  // Verify via POST /api/verify using records array
  const res = await postJson("/api/verify", {
    pilotId: ref.pilot_id,
    records: ref.records_in_order,
    allowSynthetic: true,
    expectedDigest: ref.ledger_digest,
  });
  assert.equal(res.status, 200);
  assertSecurityHeaders(res);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.verdict, "VERIFIED_SYNTHETIC");
  assert.equal(body.synthetic, true);
  assert.equal(body.ledgerDigest, ref.ledger_digest);
  assert.equal(body.recordCount, 12);
  assert.equal(body.grantsAuthority, false);
  assert.equal(body.unpaidOnly, true);
  assert.equal(body.livePayments, false);
  assert.equal(body.zeroPocket, true);

  // Refused without allowSynthetic: true (matching tools/pow/verify.mjs L03!)
  const denied = await postJson("/api/verify", {
    pilotId: ref.pilot_id,
    records: ref.records_in_order,
    expectedDigest: ref.ledger_digest,
  });
  assert.equal(denied.status, 422);
  const deniedBody = await denied.json();
  assert.equal(deniedBody.code, "SYNTHETIC_NOT_ALLOWED_AS_REAL_PILOT");
  assert.equal(deniedBody.grantsAuthority, false);

  // Also test raw bundle payload when within 16 KiB limit
  const bundlePayload = JSON.stringify({
    bundle,
    allowSynthetic: true,
    expectedDigest: ref.ledger_digest,
  });
  assert.ok(
    new TextEncoder().encode(bundlePayload).byteLength <= workerMod.MAX_BODY_BYTES,
    "synthetic bundle payload fits within 16 KiB cap",
  );
  const bundleRes = await postJson("/api/verify", bundlePayload);
  assert.equal(bundleRes.status, 200);
  const bundleBody = await bundleRes.json();
  assert.equal(bundleBody.verdict, "VERIFIED_SYNTHETIC");
  assert.equal(bundleBody.ledgerDigest, ref.ledger_digest);
});

// ---------------------------------------------------------------------------
// 3. GET /, GET /healthz, GET /contract + security headers

test("GET / and HEAD / serve isolated interactive UI with nonce CSP and zero CDN dependencies", async () => {
  const res = await req("/");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /^text\/html; charset=utf-8/i);
  assertSecurityHeaders(res, { expectHtml: true });
  const csp = res.headers.get("content-security-policy");
  const nonce = csp.match(/script-src 'nonce-([0-9a-f]{32})'/)[1];
  const html = await res.text();

  assert.ok(html.includes("MEKU SI &middot; POW-001 Nonfinancial Pilot &amp; Independent Verifier"));
  assert.ok(html.includes("UNPAID ONLY &middot; NO WALLETS &middot; NO POCKET &middot; ISOLATED PILOT VERIFIER"));
  assert.ok(html.includes(`/api/simulate-cycle`));
  assert.ok(html.includes(`/api/verify`));
  assert.ok(html.includes(`/api/edges/seek-matched-request`));
  assert.ok(html.includes(`/api/edges/verify-mars-evidence`));
  assert.ok(html.includes(`/api/edges/attest-core-static`));
  assert.ok(html.includes(`/api/edges/verify-a2ui-override`));
  assert.ok(html.includes(`<style nonce="${nonce}">`));
  assert.ok(html.includes(`<script nonce="${nonce}">`));
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i, "rendered HTML must contain zero inline event handlers");
  assert.doesNotMatch(html, /\.innerHTML\b/, "rendered HTML must contain zero innerHTML");

  // Inline script must parse cleanly with zero syntax errors.
  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, "inline nonce script block must exist");
  assert.doesNotThrow(() => new Function(scriptMatch[1]), "inline UI script must be valid JS");

  // Nonce rotates per request
  const res2 = await req("/");
  const nonce2 = res2.headers.get("content-security-policy").match(/script-src 'nonce-([0-9a-f]{32})'/)[1];
  assert.notEqual(nonce, nonce2);

  // HEAD / returns empty body with 200 and same headers
  const head = await req("/", { method: "HEAD" });
  assert.equal(head.status, 200);
  assertSecurityHeaders(head, { expectHtml: true });
  assert.equal(await head.text(), "");
});

test("GET /healthz returns exact zero-POCKET nonfinancial health payload with liveEdges and binding state", async () => {
  const res = await req("/healthz");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /^application\/json/i);
  assertSecurityHeaders(res);
  assert.deepEqual(await res.json(), {
    ok: true,
    service: "meku-pow-001-pilot",
    protocol: "meku.pow/1",
    verifierVersion: "meku.pow-verify/3",
    sourceRepo: "mekusimeku/meku-si",
    mode: "ISOLATED_PILOT_VERIFIER",
    unpaidOnly: true,
    livePayments: false,
    zeroPocket: true,
    grantsAuthority: false,
    a2uiServiceBindingConfigured: false,
    liveEdges: [
      {
        edgeId: "B1",
        route: "/api/edges/seek-matched-request",
        contract: "meku.seek-to-pow-request.v1",
        producer: "HUMAN_CLOUD_SEEK",
        consumer: "POW_001",
        transport: "https_fetch",
      },
      {
        edgeId: "B2",
        route: "/api/edges/verify-mars-evidence",
        contract: "meku.mars-to-pow-verification.v1",
        producer: "MARS",
        consumer: "POW_001",
        transport: "https_fetch",
      },
      {
        edgeId: "B3",
        route: "/api/edges/attest-core-static",
        contract: "meku.core-to-pow-attestation.v1",
        producer: "CORE_STATIC_LAB",
        consumer: "POW_001",
        transport: "https_fetch",
      },
      {
        edgeId: "B4",
        route: "/api/edges/verify-a2ui-override",
        contract: "meku.a2ui-to-pow-override.v1",
        producer: "A2UI_OVERRIDE",
        consumer: "POW_001",
        transport: "https_fetch",
      },
    ],
  });

  // When A2UI_SERVICE Cloudflare Service Binding is present, /healthz reports it dynamically.
  const boundRes = await req("/healthz", {
    env: { A2UI_SERVICE: { fetch: async () => new Response("{}") } },
  });
  const boundBody = await boundRes.json();
  assert.equal(boundBody.a2uiServiceBindingConfigured, true);
  assert.equal(boundBody.liveEdges[3].transport, "cloudflare_service_binding");

  const head = await req("/healthz", { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
});

test("GET /contract exposes protocol schema constants, 4 live edges, and safety rules", async () => {
  const res = await req("/contract");
  assert.equal(res.status, 200);
  assertSecurityHeaders(res);
  const c = await res.json();
  assert.equal(c.protocol, "meku.pow/1");
  assert.equal(c.verifierVersion, "meku.pow-verify/3");
  assert.deepEqual(c.recordOrder, [...powLib.RECORD_ORDER]);
  assert.deepEqual(c.objects, [...powLib.OBJECTS]);
  assert.equal(c.codeAlphabet, powLib.CODE_ALPHABET);
  assert.equal(c.codeLength, 8);
  assert.equal(c.maxBodyBytes, 16384);
  assert.equal(c.maxEdgeBodyBytes, 4096);
  assert.equal(c.upstreamTimeoutMs, 5000);
  assert.equal(c.rules.unpaidOnly, true);
  assert.equal(c.rules.stopSupremacy, true);
  assert.equal(c.rules.stopPreemptsConsentAndFetch, true);
  assert.equal(c.rules.syntheticRequiresExplicitFlag, true);
  assert.equal(c.rules.grantsAuthority, false);
  assert.equal(c.rules.zeroPocket, true);
  assert.equal(Object.hasOwn(c.rules, "pocketAccessed"), false);
  assert.equal(c.rules.ssrfPinnedUpstreamsOnly, true);
  assert.equal(c.rules.manualRedirectRefusal, true);
  assert.deepEqual(c.rules.parkedTrioRefused, ["HYDRA", "ARRIVAL", "EON"]);
  assert.equal(c.crossServiceEdges.length, 4);
  assert.deepEqual(
    c.crossServiceEdges.map((e) => e.contract),
    [
      "meku.seek-to-pow-request.v1",
      "meku.mars-to-pow-verification.v1",
      "meku.core-to-pow-attestation.v1",
      "meku.a2ui-to-pow-override.v1",
    ],
  );
});

// ---------------------------------------------------------------------------
// 4. Positive simulation + verification flows (12-stage, mid-STOP, post-close STOP, real POW-001 verify)

test("POST /api/simulate-cycle 12-stage synthetic records pass tools/pow/lib.mjs schema and POST /api/verify", async () => {
  const simRes = await postJson("/api/simulate-cycle", {
    pilotId: "POW-SYNTHETIC-CYCLE-1",
    seed: "deterministic-seed-42",
    humanConsent: true,
    allowSynthetic: true,
  });
  assert.equal(simRes.status, 200);
  assertSecurityHeaders(simRes);
  const sim = await simRes.json();

  assert.equal(sim.ok, true);
  assert.equal(sim.synthetic, true);
  assert.equal(sim.stopped, false);
  assert.equal(sim.recordCount, 12);
  assert.equal(sim.grantsAuthority, false);
  assert.equal(sim.unpaidOnly, true);
  assert.equal(sim.zeroPocket, true);
  assert.ok(powLib.isSha256(sim.ledgerDigest));
  assert.ok(powLib.isValidCode(sim.code));
  assert.ok(powLib.OBJECTS.includes(sim.objectReveal.object));

  // Every single generated record must pass tools/pow/lib.mjs recordProblems() with zero issues!
  for (const rec of sim.records) {
    assert.deepEqual(powLib.recordProblems(rec), [], `schema error in ${rec.type}`);
  }
  assert.equal(sim.ledgerDigest, powLib.ledgerDigest(sim.pilotId, sim.records));

  // Deterministic repeatability
  const simRes2 = await postJson("/api/simulate-cycle", {
    pilotId: "POW-SYNTHETIC-CYCLE-1",
    seed: "deterministic-seed-42",
    humanConsent: true,
    allowSynthetic: true,
  });
  const sim2 = await simRes2.json();
  assert.equal(sim2.ledgerDigest, sim.ledgerDigest);

  // Feed simulated records into POST /api/verify
  const verRes = await postJson("/api/verify", {
    pilotId: sim.pilotId,
    records: sim.records,
    allowSynthetic: true,
    expectedDigest: sim.ledgerDigest,
  });
  assert.equal(verRes.status, 200);
  const ver = await verRes.json();
  assert.equal(ver.verdict, "VERIFIED_SYNTHETIC");
  assert.equal(ver.ledgerDigest, sim.ledgerDigest);
  assert.equal(ver.recordCount, 12);
  assert.equal(ver.grantsAuthority, false);
  assert.deepEqual(ver.nextExpected, ["stop"]);
});

test("Human STOP preemption mid-cycle (pre-consent & post-consent) closes cleanly and verifies as STOPPED", async () => {
  // Pre-consent STOP: allowed even when humanConsent is false
  const preRes = await postJson("/api/simulate-cycle", {
    pilotId: "POW-SYNTHETIC-STOP-PRE",
    seed: "pre-consent-stop",
    humanConsent: false,
    stopAfterStage: "task_offered",
    allowSynthetic: true,
  });
  assert.equal(preRes.status, 200);
  const pre = await preRes.json();
  assert.equal(pre.verdict, "STOPPED");
  assert.equal(pre.stopped, true);
  assert.equal(pre.postCloseStop, false);
  assert.equal(pre.grantsAuthority, false);
  assert.equal(pre.records.at(-2).type, "stop");
  assert.equal(pre.records.at(-1).type, "pilot_closed");
  assert.equal(pre.records.at(-1).outcome, "stopped");
  assert.equal(pre.records.some((r) => r.type === "human_consent"), false);
  for (const rec of pre.records) assert.deepEqual(powLib.recordProblems(rec), [], rec.type);
  assert.equal(pre.ledgerDigest, powLib.ledgerDigest(pre.pilotId, pre.records));

  const verPre = await (
    await postJson("/api/verify", {
      pilotId: pre.pilotId,
      records: pre.records,
      allowSynthetic: true,
      expectedDigest: pre.ledgerDigest,
    })
  ).json();
  assert.equal(verPre.ok, true);
  assert.equal(verPre.verdict, "STOPPED");
  assert.equal(verPre.stopped, true);
  assert.deepEqual(verPre.nextExpected, []);

  // Post-consent mid-cycle STOP
  const midRes = await postJson("/api/simulate-cycle", {
    pilotId: "POW-SYNTHETIC-STOP-MID",
    seed: "mid-consent-stop",
    humanConsent: true,
    stopAfterStage: "object_revealed",
    allowSynthetic: true,
  });
  assert.equal(midRes.status, 200);
  const mid = await midRes.json();
  assert.equal(mid.verdict, "STOPPED");
  assert.equal(mid.recordCount, 10); // seq 0..7 + stop(8) + pilot_closed(9)
  for (const rec of mid.records) assert.deepEqual(powLib.recordProblems(rec), [], rec.type);

  const verMidRes = await postJson("/api/verify", {
    pilotId: mid.pilotId,
    records: mid.records,
    allowSynthetic: true,
    expectedDigest: mid.ledgerDigest,
  });
  assert.equal(verMidRes.status, 200);
  assert.equal((await verMidRes.json()).verdict, "STOPPED");
});

test("Post-close human consent withdrawal STOP (seq 12) passes schema and verifies as STOPPED", async () => {
  const res = await postJson("/api/simulate-cycle", {
    pilotId: "POW-SYNTHETIC-STOP-POST",
    seed: "post-close-withdrawal",
    humanConsent: true,
    postCloseStop: true,
    allowSynthetic: true,
  });
  assert.equal(res.status, 200);
  const sim = await res.json();
  assert.equal(sim.verdict, "STOPPED");
  assert.equal(sim.stopped, true);
  assert.equal(sim.postCloseStop, true);
  assert.equal(sim.recordCount, 13);
  assert.equal(sim.records[11].type, "pilot_closed");
  assert.equal(sim.records[11].outcome, "completed");
  assert.equal(sim.records[12].type, "stop");
  assert.equal(sim.records[12].role, "human");
  assert.equal(sim.records[12].seq, 12);
  for (const rec of sim.records) assert.deepEqual(powLib.recordProblems(rec), [], rec.type);
  assert.equal(sim.ledgerDigest, powLib.ledgerDigest(sim.pilotId, sim.records));

  const verRes = await postJson("/api/verify", {
    pilotId: sim.pilotId,
    records: sim.records,
    allowSynthetic: true,
    expectedDigest: sim.ledgerDigest,
  });
  assert.equal(verRes.status, 200);
  const ver = await verRes.json();
  assert.equal(ver.verdict, "STOPPED");
  assert.equal(ver.stopped, true);
  assert.equal(ver.postCloseStop, true);
  assert.deepEqual(ver.nextExpected, []);
});

test("POST /api/verify verifies a non-synthetic POW-001 ledger as VERIFIED_PILOT without allowSynthetic", async () => {
  // Build a structurally valid POW-001 record set from a simulated template re-keyed to POW-001.
  const sim = await (
    await postJson("/api/simulate-cycle", {
      pilotId: "POW-SYNTHETIC-TEMPLATE",
      seed: "real-pilot-shape",
      humanConsent: true,
      allowSynthetic: true,
    })
  ).json();

  const realRecords = sim.records.map((r) => ({ ...r, pilot_id: "POW-001" }));
  // Recompute requester_decision.ledger_digest for POW-001 prefix 0..9
  realRecords[10] = {
    ...realRecords[10],
    ledger_digest: powLib.ledgerDigest("POW-001", realRecords.slice(0, 10)),
  };
  const expected = powLib.ledgerDigest("POW-001", realRecords);

  const verRes = await postJson("/api/verify", {
    pilotId: "POW-001",
    records: realRecords,
    allowSynthetic: false,
    expectedDigest: expected,
  });
  assert.equal(verRes.status, 200);
  const ver = await verRes.json();
  assert.equal(ver.verdict, "VERIFIED_PILOT");
  assert.equal(ver.synthetic, false);
  assert.equal(ver.ledgerDigest, expected);
  assert.equal(ver.grantsAuthority, false);
});

// ---------------------------------------------------------------------------
// 5. Negative Controls & Security Hardening

test("415 UNSUPPORTED_MEDIA_TYPE for non-JSON Content-Type on POST endpoints", async () => {
  for (const path of ["/api/simulate-cycle", "/api/verify"]) {
    const r1 = await req(path, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: "{}",
    });
    assert.equal(r1.status, 415);
    assertSecurityHeaders(r1);
    assert.equal((await r1.json()).code, "UNSUPPORTED_MEDIA_TYPE");

    const r2 = await req(path, { method: "POST", body: "{}" });
    assert.equal(r2.status, 415);
  }
});

test("413 PAYLOAD_TOO_LARGE when body exceeds 16 KiB (with and without Content-Length)", async () => {
  const big = JSON.stringify({ seed: "a".repeat(17000) });
  for (const path of ["/api/simulate-cycle", "/api/verify"]) {
    const r1 = await postJson(path, big, { "Content-Length": String(big.length) });
    assert.equal(r1.status, 413);
    assert.equal((await r1.json()).code, "PAYLOAD_TOO_LARGE");

    // Streamed body without Content-Length header
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(big));
        controller.close();
      },
    });
    const r2 = await worker.fetch(
      new Request(`${ORIGIN}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: stream,
        duplex: "half",
      }),
    );
    assert.equal(r2.status, 413);
    assert.equal((await r2.json()).code, "PAYLOAD_TOO_LARGE");
  }
});

test("400 malformed JSON, prototype pollution, and excessive depth rejected", async () => {
  const bad1 = await postJson("/api/simulate-cycle", "{not-json");
  assert.equal(bad1.status, 400);
  assert.equal((await bad1.json()).code, "INVALID_JSON");

  const bad2 = await postJson("/api/simulate-cycle", "[]");
  assert.equal(bad2.status, 400);
  assert.equal((await bad2.json()).code, "INVALID_PAYLOAD");

  for (const payload of [
    '{"__proto__":{"polluted":true}}',
    '{"nested":{"constructor":{"prototype":{"x":1}}}}',
    '{"prototype":{"evil":true}}',
  ]) {
    const rSim = await postJson("/api/simulate-cycle", payload);
    assert.equal(rSim.status, 400);
    assert.equal((await rSim.json()).code, "PROTOTYPE_POLLUTION_REJECTED");

    const rVer = await postJson("/api/verify", payload);
    assert.equal(rVer.status, 400);
    assert.equal((await rVer.json()).code, "PROTOTYPE_POLLUTION_REJECTED");
  }

  // Excessive depth (> 16)
  let deep = { a: 1 };
  for (let i = 0; i < 20; i += 1) deep = { nested: deep };
  const rDeep = await postJson("/api/simulate-cycle", deep);
  assert.equal(rDeep.status, 400);
  assert.equal((await rDeep.json()).code, "MAX_DEPTH_EXCEEDED");
});

test("400 FORBIDDEN_NONFINANCIAL_BOUNDARY rejects POCKET, wallet, Solana, USDC, payment, x402, mint, payout keys", async () => {
  const forbiddenKeys = [
    "pocket",
    "pocketMode",
    "wallet",
    "walletAddress",
    "solana",
    "solanaMint",
    "privy",
    "phantom",
    "usdc",
    "usdcAmount",
    "payout",
    "x402",
    "settlement",
    "mint",
    "payment",
  ];
  for (const key of forbiddenKeys) {
    const rSim = await postJson("/api/simulate-cycle", {
      pilotId: "POW-SYNTHETIC-BOUNDARY",
      humanConsent: true,
      allowSynthetic: true,
      [key]: "forbidden",
    });
    assert.equal(rSim.status, 400, `expected 400 for simulate key ${key}`);
    assert.equal((await rSim.json()).code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");

    const rVer = await postJson("/api/verify", {
      records: [],
      [key]: "forbidden",
    });
    assert.equal(rVer.status, 400, `expected 400 for verify top-level key ${key}`);
    assert.equal((await rVer.json()).code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
  }

  // Nested forbidden key inside records array in /api/verify
  const rNested = await postJson("/api/verify", {
    records: [{ pow: "meku.pow/1", pilot_id: "POW-001", seq: 0, type: "pilot_opened", role: "operator", walletAddress: "abc" }],
  });
  assert.equal(rNested.status, 400);
  assert.equal((await rNested.json()).code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
});

test("403 CONSENT_REQUIRED when humanConsent is false or missing (and no pre-consent STOP)", async () => {
  const r1 = await postJson("/api/simulate-cycle", {
    pilotId: "POW-SYNTHETIC-NO-CONSENT",
    humanConsent: false,
    allowSynthetic: true,
  });
  assert.equal(r1.status, 403);
  assert.equal((await r1.json()).code, "CONSENT_REQUIRED");

  const r2 = await postJson("/api/simulate-cycle", {
    pilotId: "POW-SYNTHETIC-NO-CONSENT",
    allowSynthetic: true,
  });
  assert.equal(r2.status, 403);
  assert.equal((await r2.json()).code, "CONSENT_REQUIRED");

  // Cannot stop AFTER human_consent when humanConsent is false (never forge consent!)
  const r3 = await postJson("/api/simulate-cycle", {
    pilotId: "POW-SYNTHETIC-NO-CONSENT",
    humanConsent: false,
    stopAfterStage: "object_revealed",
    allowSynthetic: true,
  });
  assert.equal(r3.status, 403);
  assert.equal((await r3.json()).code, "CONSENT_REQUIRED");
});

test("422 SYNTHETIC_NOT_ALLOWED_AS_REAL_PILOT when allowSynthetic is false or omitted", async () => {
  const r1 = await postJson("/api/simulate-cycle", {
    pilotId: "POW-SYNTHETIC-DENY",
    humanConsent: true,
    allowSynthetic: false,
  });
  assert.equal(r1.status, 422);
  assert.equal((await r1.json()).code, "SYNTHETIC_NOT_ALLOWED_AS_REAL_PILOT");

  const r2 = await postJson("/api/simulate-cycle", {
    pilotId: "POW-SYNTHETIC-DENY",
    humanConsent: true,
  });
  assert.equal(r2.status, 422);
  assert.equal((await r2.json()).code, "SYNTHETIC_NOT_ALLOWED_AS_REAL_PILOT");

  // Non-synthetic pilotId refused on /api/simulate-cycle
  const rReal = await postJson("/api/simulate-cycle", {
    pilotId: "POW-001",
    humanConsent: true,
    allowSynthetic: true,
  });
  assert.equal(rReal.status, 400);
  assert.equal((await rReal.json()).code, "INVALID_PILOT_ID");
});

test("422 verification failures: tampered digest, broken seq, invalid transition, non-none payment, bad commit-reveal, fractional JSON number", async () => {
  const sim = await (
    await postJson("/api/simulate-cycle", {
      pilotId: "POW-SYNTHETIC-TAMPER",
      seed: "tamper-seed",
      humanConsent: true,
      allowSynthetic: true,
      tamperDigest: true,
    })
  ).json();
  assert.equal(sim.tampered, true);

  // 1. Tampered expectedDigest -> 422 DIGEST_MISMATCH
  const rTamper = await postJson("/api/verify", {
    pilotId: sim.pilotId,
    records: sim.records,
    allowSynthetic: true,
    expectedDigest: sim.ledgerDigest,
  });
  assert.equal(rTamper.status, 422);
  assert.equal((await rTamper.json()).code, "DIGEST_MISMATCH");

  // 2. Broken seq (gap 0 -> 2) -> 422 INVALID_SEQUENCE
  const badSeq = structuredClone(sim.records.slice(0, 2));
  badSeq[1].seq = 2;
  const rSeq = await postJson("/api/verify", {
    pilotId: sim.pilotId,
    records: badSeq,
    allowSynthetic: true,
  });
  assert.equal(rSeq.status, 422);
  assert.equal((await rSeq.json()).code, "INVALID_SEQUENCE");

  // 3. Invalid transition (pilot_opened -> task_offered) -> 422 INVALID_TRANSITION
  const badTrans = [structuredClone(sim.records[0]), { ...structuredClone(sim.records[5]), seq: 1 }];
  const rTrans = await postJson("/api/verify", {
    pilotId: sim.pilotId,
    records: badTrans,
    allowSynthetic: true,
  });
  assert.equal(rTrans.status, 422);
  assert.equal((await rTrans.json()).code, "INVALID_TRANSITION");

  // 4. Non-"none" payment inside a record -> 422 NON_ZERO_PAYMENT_REJECTED
  const badPay = structuredClone(sim.records.slice(0, 2));
  badPay[0].payment = "10_USD";
  const rPay = await postJson("/api/verify", {
    pilotId: sim.pilotId,
    records: badPay,
    allowSynthetic: true,
  });
  assert.equal(rPay.status, 422);
  assert.equal((await rPay.json()).code, "NON_ZERO_PAYMENT_REJECTED");

  // 5. Missing human_consent before object_revealed -> 422 CONSENT_REQUIRED
  const skipConsent = [
    ...structuredClone(sim.records.slice(0, 6)),
    { ...structuredClone(sim.records[7]), seq: 6 },
  ];
  const rSkip = await postJson("/api/verify", {
    pilotId: sim.pilotId,
    records: skipConsent,
    allowSynthetic: true,
  });
  assert.equal(rSkip.status, 422);
  assert.equal((await rSkip.json()).code, "CONSENT_REQUIRED");

  // 6. Tampered object_revealed (wrong object for salt+consent_comment_id) -> 422 COMMITMENT_MISMATCH
  const badObj = structuredClone(sim.records.slice(0, 8));
  badObj[7].object = badObj[7].object === "SPOON" ? "CUP" : "SPOON";
  const rObj = await postJson("/api/verify", {
    pilotId: sim.pilotId,
    records: badObj,
    allowSynthetic: true,
  });
  assert.equal(rObj.status, 422);
  assert.equal((await rObj.json()).code, "COMMITMENT_MISMATCH");

  // 7. Fractional number in record JSON (0.0) -> 422 INVALID_RECORD_NUMBER
  const rawWithFloat = JSON.stringify({
    pilotId: sim.pilotId,
    records: sim.records.slice(0, 1),
    allowSynthetic: true,
  }).replace('"seq":0', '"seq":0.0');
  const rFloat = await postJson("/api/verify", rawWithFloat);
  assert.equal(rFloat.status, 422);
  assert.equal((await rFloat.json()).code, "INVALID_RECORD_NUMBER");
});

test("Idempotency replay detection (200 replay, 409 conflict) and STOP supremacy overriding cached replay", async () => {
  const keySim = "test-idem-sim-001";
  const baseReq = {
    pilotId: "POW-SYNTHETIC-IDEM-1",
    seed: "idem-seed-a",
    humanConsent: true,
    allowSynthetic: true,
    idempotencyKey: keySim,
  };

  // First call executes
  const r1 = await postJson("/api/simulate-cycle", baseReq);
  assert.equal(r1.status, 200);
  const b1 = await r1.json();
  assert.equal(b1.replayed, false);
  assert.equal(b1.stopped, false);

  // Identical retry replays cleanly
  const r2 = await postJson("/api/simulate-cycle", baseReq);
  assert.equal(r2.status, 200);
  const b2 = await r2.json();
  assert.equal(b2.replayed, true);
  assert.equal(b2.ledgerDigest, b1.ledgerDigest);

  // Different non-STOP payload with same idempotencyKey -> 409 IDEMPOTENCY_CONFLICT
  const r3 = await postJson("/api/simulate-cycle", {
    ...baseReq,
    seed: "idem-seed-b-different",
  });
  assert.equal(r3.status, 409);
  assert.equal((await r3.json()).code, "IDEMPOTENCY_CONFLICT");

  // STOP with the SAME idempotencyKey MUST preempt cached replay (200 STOPPED, never 409!)
  const rStop = await postJson("/api/simulate-cycle", {
    ...baseReq,
    stopAfterStage: "human_consent",
  });
  assert.equal(rStop.status, 200);
  const bStop = await rStop.json();
  assert.equal(bStop.verdict, "STOPPED");
  assert.equal(bStop.stopped, true);
  assert.equal(bStop.stopPreemptedReplay, true);

  // Also test idempotency + STOP preemption on POST /api/verify
  const keyVer = "test-idem-ver-001";
  const v1 = await postJson("/api/verify", {
    pilotId: b1.pilotId,
    records: b1.records,
    allowSynthetic: true,
    idempotencyKey: keyVer,
  });
  assert.equal(v1.status, 200);
  assert.equal((await v1.json()).replayed, false);

  const v2 = await postJson("/api/verify", {
    pilotId: b1.pilotId,
    records: b1.records,
    allowSynthetic: true,
    idempotencyKey: keyVer,
  });
  assert.equal(v2.status, 200);
  assert.equal((await v2.json()).replayed, true);

  // Different non-STOP records with same key -> 409
  const vConflict = await postJson("/api/verify", {
    pilotId: b1.pilotId,
    records: b1.records.slice(0, 3),
    allowSynthetic: true,
    idempotencyKey: keyVer,
  });
  assert.equal(vConflict.status, 409);
  assert.equal((await vConflict.json()).code, "IDEMPOTENCY_CONFLICT");

  // STOP records with same key -> preempts replay (200 STOPPED)
  const vStop = await postJson("/api/verify", {
    pilotId: bStop.pilotId,
    records: bStop.records,
    allowSynthetic: true,
    idempotencyKey: keyVer,
  });
  assert.equal(vStop.status, 200);
  const vbStop = await vStop.json();
  assert.equal(vbStop.verdict, "STOPPED");
  assert.equal(vbStop.stopPreemptedReplay, true);
});

test("405 METHOD_NOT_ALLOWED and 404 NOT_FOUND return strict JSON with security headers", async () => {
  const m1 = await req("/healthz", { method: "POST" });
  assert.equal(m1.status, 405);
  assert.equal(m1.headers.get("allow"), "GET, HEAD");
  assertSecurityHeaders(m1);
  assert.equal((await m1.json()).code, "METHOD_NOT_ALLOWED");

  const m2 = await req("/api/verify", { method: "GET" });
  assert.equal(m2.status, 405);
  assert.equal(m2.headers.get("allow"), "POST");

  const m3 = await req("/api/simulate-cycle", { method: "DELETE" });
  assert.equal(m3.status, 405);

  const n1 = await req("/does-not-exist");
  assert.equal(n1.status, 404);
  assertSecurityHeaders(n1);
  assert.equal((await n1.json()).code, "NOT_FOUND");
});

test("wrangler.toml enforces isolated zero-POCKET config with single read-only A2UI_SERVICE binding", () => {
  const toml = readFileSync(new URL("./wrangler.toml", import.meta.url), "utf8");
  assert.match(toml, /^name\s*=\s*"meku-pow-001-pilot"/m);
  assert.match(toml, /^main\s*=\s*"worker\.js"/m);
  assert.match(toml, /^compatibility_date\s*=\s*"2026-11-29"/m);
  assert.match(toml, /^workers_dev\s*=\s*true/m);
  assert.match(
    toml,
    /\[\[services\]\]\r?\nbinding\s*=\s*"A2UI_SERVICE"\r?\nservice\s*=\s*"meku-human-override-a2ui"/m,
  );
  assert.doesNotMatch(toml, /\[\[(?:kv_namespaces|d1_databases|r2_buckets|queues|durable_objects|hyperdrive|vectorize)/i);
  assert.doesNotMatch(toml, /compatibility_flags/i);
});

test("post-close STOP rejects non-human role and rejects any further record after terminal STOP", async () => {
  const postStop = await (
    await postJson("/api/simulate-cycle", {
      pilotId: "POW-SYNTHETIC-POST-CHECK",
      seed: "post-check",
      humanConsent: true,
      postCloseStop: true,
      allowSynthetic: true,
    })
  ).json();

  // Non-human post-close stop must fail closed
  const badRole = structuredClone(postStop.records);
  badRole[12].role = "developer";
  const rBadRole = await postJson("/api/verify", {
    pilotId: postStop.pilotId,
    records: badRole,
    allowSynthetic: true,
  });
  assert.equal(rBadRole.status, 422);

  // Any record after post-close STOP must fail closed (terminal state)
  const afterTerminal = structuredClone(postStop.records);
  afterTerminal.push({
    pow: "meku.pow/1",
    pilot_id: postStop.pilotId,
    seq: 13,
    type: "stop",
    role: "human",
    reason: "extra stop after terminal",
  });
  const rTerminal = await postJson("/api/verify", {
    pilotId: postStop.pilotId,
    records: afterTerminal,
    allowSynthetic: true,
  });
  assert.equal(rTerminal.status, 422);
  assert.equal((await rTerminal.json()).code, "INVALID_TRANSITION");
});

// ---------------------------------------------------------------------------
// 6. Audit hardening regressions (Medium-1, Medium-2, Low-2)

test("Medium-1: stripped 12-record skeleton fails closed (422) and never emits Q05 PASS without commitments", async () => {
  const skeleton = [
    { pow: "meku.pow/1", pilot_id: "POW-001", seq: 0, type: "pilot_opened", role: "operator", payment: "none" },
    { pow: "meku.pow/1", pilot_id: "POW-001", seq: 1, type: "developer_ready", role: "developer", payment: "none" },
    { pow: "meku.pow/1", pilot_id: "POW-001", seq: 2, type: "request_submitted", role: "developer", payment: "none" },
    { pow: "meku.pow/1", pilot_id: "POW-001", seq: 3, type: "request_reviewed", role: "operator", decision: "approved" },
    { pow: "meku.pow/1", pilot_id: "POW-001", seq: 4, type: "request_status_observed", role: "developer" },
    { pow: "meku.pow/1", pilot_id: "POW-001", seq: 5, type: "task_offered", role: "operator", payment: "none" },
    {
      pow: "meku.pow/1",
      pilot_id: "POW-001",
      seq: 6,
      type: "human_consent",
      role: "human",
      adult_18_plus: true,
      unpaid_understood: true,
      consents: {
        voluntary_participation: true,
        may_reject_or_stop: true,
        responsible_for_safety: true,
        safety_checklist: true,
      },
    },
    { pow: "meku.pow/1", pilot_id: "POW-001", seq: 7, type: "object_revealed", role: "developer" },
    { pow: "meku.pow/1", pilot_id: "POW-001", seq: 8, type: "evidence_submitted", role: "human" },
    { pow: "meku.pow/1", pilot_id: "POW-001", seq: 9, type: "result_returned", role: "operator" },
    { pow: "meku.pow/1", pilot_id: "POW-001", seq: 10, type: "requester_decision", role: "developer", decision: "ACCEPTED" },
    { pow: "meku.pow/1", pilot_id: "POW-001", seq: 11, type: "pilot_closed", role: "operator", key_revoked: true, outcome: "completed" },
  ];

  const res = await postJson("/api/verify", { pilotId: "POW-001", records: skeleton });
  assert.equal(res.status, 422);
  const body = await res.json();
  assert.equal(body.ok, false);
  const failedIds = new Set(body.checks.filter((c) => c.status === "FAIL").map((c) => c.id));
  const passedIds = new Set(body.checks.filter((c) => c.status === "PASS").map((c) => c.id));
  for (const requiredFail of ["Q01", "Q03", "Q05", "Q07", "H03", "E01", "D02", "D03", "D04"]) {
    assert.ok(failedIds.has(requiredFail), `expected ${requiredFail} to FAIL on stripped skeleton`);
    assert.ok(!passedIds.has(requiredFail), `${requiredFail} must NEVER PASS on stripped skeleton`);
  }
});

test("Medium-1: stripping any individual commitment, digest, or D03/D04 check fails closed (422)", async () => {
  const sim = await (
    await postJson("/api/simulate-cycle", {
      pilotId: "POW-SYNTHETIC-STRIP",
      seed: "strip-single-fields",
      humanConsent: true,
      allowSynthetic: true,
    })
  ).json();

  const cases = [
    ["Q03 missing arguments_sha256", "Q03", (recs) => { delete recs[2].arguments_sha256; }],
    ["Q05 missing request_submitted.request_id_sha256", "Q05", (recs) => { delete recs[2].request_id_sha256; }],
    ["Q05 missing request_status_observed.request_id_sha256", "Q05", (recs) => { delete recs[4].request_id_sha256; }],
    ["Q05 missing request_reviewed.code", "Q05", (recs) => { delete recs[3].code; }],
    ["Q07 missing stored_request_sha256", "Q07", (recs) => { delete recs[4].stored_request_sha256; }],
    ["H03 missing object_commitment", "H03", (recs) => { delete recs[2].object_commitment; }],
    ["H03 missing object_revealed.suffix", "H03", (recs) => { delete recs[7].suffix; }],
    ["D02 missing requester_decision.ledger_digest", "D02", (recs) => { delete recs[10].ledger_digest; }],
    ["D03 missing requester_decision.checks", "D03", (recs) => { delete recs[10].checks; }],
    ["D03 false developer check on ACCEPTED", "D03", (recs) => { recs[10].checks.code_matches = false; }],
    ["D04 missing result_returned.meku_check", "D04", (recs) => { delete recs[9].meku_check; }],
    ["D04 operator meku_check false contradicts ACCEPTED", "D04", (recs) => { recs[9].meku_check.object_visible = false; }],
  ];

  for (const [label, expectedCheckId, mutate] of cases) {
    const mutated = structuredClone(sim.records);
    mutate(mutated);
    // Recompute seq 10 ledger_digest when mutating an earlier record so failure is strictly from expectedCheckId
    if (mutated[10].ledger_digest) {
      mutated[10].ledger_digest = powLib.ledgerDigest(sim.pilotId, mutated.slice(0, 10));
    }
    const res = await postJson("/api/verify", {
      pilotId: sim.pilotId,
      records: mutated,
      allowSynthetic: true,
    });
    assert.equal(res.status, 422, `${label}: expected 422`);
    const body = await res.json();
    assert.ok(
      body.checks.some((c) => c.id === expectedCheckId && c.status === "FAIL"),
      `${label}: expected check ${expectedCheckId} to FAIL`,
    );
    assert.ok(
      !body.checks.some((c) => c.id === expectedCheckId && c.status === "PASS"),
      `${label}: check ${expectedCheckId} must not PASS`,
    );
  }
});

test("Medium-2: extractRecordsFromBundle enforces MAX_RECORDS (422), rejects extra prose outside ```json, and catches plain-text human STOP", async () => {
  // 1. > MAX_RECORDS (33 records within 16 KiB) -> 422 TOO_MANY_RECORDS
  const tooManyComments = [];
  for (let i = 0; i < 33; i += 1) {
    tooManyComments.push({
      id: 100 + i,
      author: "synthetic_operator",
      created_at: `2026-01-05T09:${String(i).padStart(2, "0")}:00.000Z`,
      updated_at: `2026-01-05T09:${String(i).padStart(2, "0")}:00.000Z`,
      body: JSON.stringify({
        pow: "meku.pow/1",
        pilot_id: "POW-SYNTHETIC-1",
        seq: i,
        type: "stop",
        role: "operator",
        reason: "x",
      }),
    });
  }
  const rTooMany = await postJson("/api/verify", {
    bundle: { format: "meku.pow-bundle/1", comments: tooManyComments },
    allowSynthetic: true,
  });
  assert.equal(rTooMany.status, 422);
  assert.equal((await rTooMany.json()).code, "TOO_MANY_RECORDS");

  // 2. Extra non-whitespace prose outside ```json block -> 422 INVALID_BUNDLE_COMMENT
  const { bundle } = await buildSyntheticPilot();
  const proseBundle = structuredClone(bundle);
  proseBundle.comments[0].body = `Looks good to me!\n\n${proseBundle.comments[0].body}`;
  const rProse = await postJson("/api/verify", { bundle: proseBundle, allowSynthetic: true });
  assert.equal(rProse.status, 422);
  assert.equal((await rProse.json()).code, "INVALID_BUNDLE_COMMENT");

  // Trailing prose after ```json block also rejected
  const trailingBundle = structuredClone(bundle);
  trailingBundle.comments[1].body = `${trailingBundle.comments[1].body}\nExtra off-band note`;
  const rTrail = await postJson("/api/verify", { bundle: trailingBundle, allowSynthetic: true });
  assert.equal(rTrail.status, 422);
  assert.equal((await rTrail.json()).code, "INVALID_BUNDLE_COMMENT");

  // 3. Standalone plain-text human STOP without stop record -> 422 UNRECORDED_HUMAN_STOP
  for (const stopText of ["STOP", "stop!", "s t o p", "\u{1F6D1}", "berhenti"]) {
    assert.equal(workerMod.isStopWord(stopText), powLib.isStopWord(stopText));
    const stopBundle = structuredClone(bundle);
    stopBundle.comments.push({
      id: 2999,
      author: "synthetic_human",
      created_at: "2026-01-05T13:30:00.000Z",
      updated_at: "2026-01-05T13:30:00.000Z",
      body: stopText,
    });
    const rStop = await postJson("/api/verify", { bundle: stopBundle, allowSynthetic: true });
    assert.equal(rStop.status, 422, `plain-text human STOP (${stopText}) must fail closed`);
    const bStop = await rStop.json();
    assert.equal(bStop.code, "UNRECORDED_HUMAN_STOP");
    assert.ok(bStop.checks.some((c) => c.id === "H05" && c.status === "FAIL"));
  }

  // 4. Plain-text human STOP covered by post-close stop record -> 200 STOPPED with H05 PASS
  const coveredBundle = structuredClone(bundle);
  coveredBundle.comments.push({
    id: 2998,
    author: "synthetic_human",
    created_at: "2026-01-05T13:30:00.000Z",
    updated_at: "2026-01-05T13:30:00.000Z",
    body: "STOP",
  });
  const stopRec = {
    pow: "meku.pow/1",
    pilot_id: "POW-SYNTHETIC-1",
    seq: 12,
    type: "stop",
    role: "human",
    reason: "Human withdrew consent in plain text",
  };
  coveredBundle.comments.push({
    id: 2999,
    author: "synthetic_human",
    created_at: "2026-01-05T13:31:00.000Z",
    updated_at: "2026-01-05T13:31:00.000Z",
    body: `MEKU proof-of-work record: seq 12 stop (POW-SYNTHETIC-1)\n\n\`\`\`json\n${JSON.stringify(stopRec, null, 2)}\n\`\`\`\n`,
  });
  const rCovered = await postJson("/api/verify", { bundle: coveredBundle, allowSynthetic: true });
  assert.equal(rCovered.status, 200);
  const bCovered = await rCovered.json();
  assert.equal(bCovered.verdict, "STOPPED");
  assert.equal(bCovered.postCloseStop, true);
  assert.ok(bCovered.checks.some((c) => c.id === "H05" && c.status === "PASS"));
});

test("Low-2: outer fetch() try/catch logs structured error metadata without secrets and returns 500 INTERNAL_ERROR JSON", async () => {
  const logs = [];
  const origError = console.error;
  console.error = (...args) => logs.push(args.join(" "));
  try {
    const brokenRequest = {
      url: `${ORIGIN}/healthz`,
      get method() {
        throw new TypeError("synthetic failure SECRET_API_KEY_SHOULD_NOT_LOG");
      },
    };
    const res = await worker.fetch(brokenRequest);
    assert.equal(res.status, 500);
    assertSecurityHeaders(res);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.error, "INTERNAL_ERROR");
    assert.equal(body.code, "INTERNAL_ERROR");
    assert.equal(body.grantsAuthority, false);
    assert.equal(body.unpaidOnly, true);
    assert.equal(body.zeroPocket, true);

    assert.equal(logs.length, 1);
    const logged = JSON.parse(logs[0]);
    assert.equal(logged.level, "error");
    assert.equal(logged.event, "unhandled_worker_error");
    assert.equal(logged.service, "meku-pow-001-pilot");
    assert.equal(logged.errorName, "TypeError");
    assert.ok(!logs[0].includes("SECRET_API_KEY_SHOULD_NOT_LOG"), "must never log raw error message or secrets");
  } finally {
    console.error = origError;
  }
});


// ---------------------------------------------------------------------------
// 7. Live Cross-Service Edges (B1-B4): Security Gates, Positive & Negative Controls

const EDGE_ROUTES = [
  { edgeId: "B1", path: "/api/edges/seek-matched-request", contract: "meku.seek-to-pow-request.v1" },
  { edgeId: "B2", path: "/api/edges/verify-mars-evidence", contract: "meku.mars-to-pow-verification.v1" },
  { edgeId: "B3", path: "/api/edges/attest-core-static", contract: "meku.core-to-pow-attestation.v1" },
  { edgeId: "B4", path: "/api/edges/verify-a2ui-override", contract: "meku.a2ui-to-pow-override.v1" },
];

async function withMockFetch(mockImpl, fn) {
  const origFetch = globalThis.fetch;
  globalThis.fetch = mockImpl;
  try {
    return await fn();
  } finally {
    globalThis.fetch = origFetch;
  }
}

function makeSeekFixture(overrides = {}) {
  return {
    accepting_requests: true,
    registered_humans: 20,
    countries: [
      "Croatia",
      "Denmark",
      "Indonesia",
      "Netherlands",
      "Nigeria",
      "Poland",
      "Romania",
      "United Kingdom",
      "United States",
    ],
    skill_categories: ["local knowledge", "observation", "pattern recognition", "photography"],
    counts_complete: true,
    scanned_profile_limit: 500,
    unrecognized_country_profiles: 2,
    normalization: "meku-labels-v1",
    task_categories: ["photography", "inspection", "delivery", "verification", "field research", "observation"],
    label_note: "Countries are canonical English names; currency codes are never listed.",
    submit_request: "https://meku.farm/seek",
    documentation: "https://meku.farm/api/public/agent-card",
    note: "Counts cover saved public/listed profiles; no paid mission starts.",
    ...overrides,
  };
}

async function makeMarsFixture(overrides = {}) {
  const events = overrides.events ?? [
    { id: "evt-18", step: 3, settlement: "ARES", kind: "task proposed" },
    { id: "evt-16", step: 3, settlement: "ARES", kind: "evidence" },
    { id: "evt-1", step: 0, settlement: "PROMETHEUS", kind: "external simulated loss" },
  ];
  const digest = await workerMod.sha256Hex(workerMod.canonicalize(events));
  return {
    schema: "meku.mars.sim-summary.v0",
    simulated: true,
    dataClass: "public-synthetic",
    sourceRepo: "mekusimeku/meku-mars-demo",
    sourceCommit: "62abcca764e8636c2a59f29c34d86ff582b85b4e",
    simulationId: "storm-share-water-seed-7",
    modelVersion: "mars-genesis-browser-v1",
    seed: 7,
    step: 3,
    generatedAt: "2026-11-16T00:00:00.000Z",
    settlements: [
      { name: "ARES", online: true, alerts: 1, pendingTasks: 1, quarantinedPackages: 1, atOrBelowReserve: ["water"] },
      { name: "HESTIA", online: true, alerts: 0, pendingTasks: 0, quarantinedPackages: 0, atOrBelowReserve: [] },
    ],
    events,
    evidenceDigest: digest,
    liveTelemetry: false,
    controlsHabitat: false,
    ...overrides,
  };
}

function makeCoreHtmlFixture({
  title = "MEKU CORE — Digital Reactor Laboratory",
  banner = "LOCAL ONLY · NO LIVE EXECUTION",
  extraBody = "",
} = {}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body><div class="banner">${banner}</div>${extraBody}</body></html>`;
}

function makeA2uiHealthFixture(overrides = {}) {
  return {
    name: "meku-human-override-a2ui",
    mode: "synthetic_public",
    a2ui: "1.0",
    agent_entry: "/.well-known/meku-discovery.json",
    live_actions: false,
    ...overrides,
  };
}

function makeA2uiDiscoveryFixture(overrides = {}) {
  return {
    format: "meku.public-agent-entry/1.0",
    generated_on: "2026-11-15",
    title: "MEKU SI / Human-AI Intelligence Network / public agent entry",
    homepage: "https://meku.farm",
    official_github: "https://github.com/mekusimeku/meku-si",
    status: {
      read_only_public_discovery: true,
      anonymous_tool_calls: false,
      mission_payments_enabled: false,
      autonomous_real_world_execution: false,
      claims: "Public connection metadata, synthetic UI and test evidence only",
    },
    policies: {
      human_stop_required: true,
      human_can_refuse: true,
      no_keys_in_public_reports: true,
      no_automatic_transactions: true,
    },
    token_identity: {
      name: "MEKU SI",
      chain: "Solana Mainnet",
      token_program: "Token-2022",
      mint: "J5h8bqFW7tncH2LM3ZvFxd1kZV2AJ4rq44Puc1sGpump",
      lab_trade_capability: false,
      token_ownership_grants_agent_access: false,
    },
    ...overrides,
  };
}

test("All 4 cross-service edges enforce 415, 413 (>4 KiB), 400 malformed/prototype/SSRF/Rule Zero, and 405 with 0 outbound fetches", async () => {
  let fetchCalls = 0;
  const failIfFetched = async () => {
    fetchCalls += 1;
    throw new Error("Outbound fetch must NEVER occur on rejected requests");
  };
  const mockEnv = { A2UI_SERVICE: { fetch: failIfFetched } };

  await withMockFetch(failIfFetched, async () => {
    for (const { path, contract } of EDGE_ROUTES) {
      // 405 METHOD_NOT_ALLOWED
      const m = await req(path, { method: "GET", env: mockEnv });
      assert.equal(m.status, 405);
      assert.equal(m.headers.get("allow"), "POST");
      assertSecurityHeaders(m);

      // 415 UNSUPPORTED_MEDIA_TYPE
      const ct = await req(path, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ consentGranted: true }),
        env: mockEnv,
      });
      assert.equal(ct.status, 415);
      const ctBody = await ct.json();
      assert.equal(ctBody.code, "UNSUPPORTED_MEDIA_TYPE");
      assert.equal(ctBody.contract, contract);
      assert.equal(ctBody.outboundFetchesPerformed, 0);

      // 413 PAYLOAD_TOO_LARGE (> 4096 bytes with Content-Length AND streamed without Content-Length)
      const bigPayload = JSON.stringify({ consentGranted: true, note: "x".repeat(4200) });
      assert.ok(new TextEncoder().encode(bigPayload).byteLength > 4096);
      const rBig1 = await postJson(path, bigPayload, { "Content-Length": String(bigPayload.length) }, mockEnv);
      assert.equal(rBig1.status, 413);
      const bBig1 = await rBig1.json();
      assert.equal(bBig1.code, "PAYLOAD_TOO_LARGE");
      assert.equal(bBig1.outboundFetchesPerformed, 0);

      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(bigPayload));
          controller.close();
        },
      });
      const rBig2 = await worker.fetch(
        new Request(`${ORIGIN}${path}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: stream,
          duplex: "half",
        }),
        mockEnv,
      );
      assert.equal(rBig2.status, 413);
      assert.equal((await rBig2.json()).outboundFetchesPerformed, 0);

      // 400 malformed JSON & prototype pollution
      const rBad = await postJson(path, "{bad-json", {}, mockEnv);
      assert.equal(rBad.status, 400);
      assert.equal((await rBad.json()).code, "INVALID_JSON");

      for (const protoPayload of [
        '{"consentGranted":true,"__proto__":{"polluted":true}}',
        '{"consentGranted":true,"nested":{"constructor":{"prototype":{"x":1}}}}',
      ]) {
        const rProto = await postJson(path, protoPayload, {}, mockEnv);
        assert.equal(rProto.status, 400);
        const bProto = await rProto.json();
        assert.equal(bProto.code, "PROTOTYPE_POLLUTION_REJECTED");
        assert.equal(bProto.outboundFetchesPerformed, 0);
      }

      // 400 SSRF custom URL overrides (keys AND values)
      for (const ssrfPayload of [
        { consentGranted: true, url: "https://evil.example/steal" },
        { consentGranted: true, upstreamUrl: "https://meku.farm/api/public/seek-capabilities" },
        { consentGranted: true, targetUrl: "http://169.254.169.254/latest/meta-data/" },
        { consentGranted: true, nested: { fetchUrl: "http://127.0.0.1:8787" } },
        { consentGranted: true, capability: "http://169.254.169.254/latest/meta-data/" },
        { consentGranted: true, note: "https://evil.example/exfil" },
      ]) {
        const rSsrf = await postJson(path, ssrfPayload, {}, mockEnv);
        assert.equal(rSsrf.status, 400, `${path} must reject SSRF payload`);
        const bSsrf = await rSsrf.json();
        assert.equal(bSsrf.code, "SSRF_OVERRIDE_REJECTED");
        assert.equal(bSsrf.outboundFetchesPerformed, 0);
      }

      // 400 Rule Zero forbidden financial/POCKET keys & values
      for (const rzPayload of [
        { consentGranted: true, pocket: true },
        { consentGranted: true, walletAddress: "So11111111111111111111111111111111111111112" },
        { consentGranted: true, x402: "enabled" },
        { consentGranted: true, usdc: 100 },
        { consentGranted: true, privateKey: "abc" },
        { consentGranted: true, capability: "pocket wallet payout" },
        { consentGranted: true, note: "send solana usdc" },
      ]) {
        const rRz = await postJson(path, rzPayload, {}, mockEnv);
        assert.equal(rRz.status, 400, `${path} must reject Rule Zero payload`);
        const bRz = await rRz.json();
        assert.equal(bRz.code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
        assert.equal(bRz.outboundFetchesPerformed, 0);
      }
    }
  });
  assert.equal(fetchCalls, 0, "zero outbound fetches allowed across all rejected edge requests");
});

test("All 4 cross-service edges enforce STOP supremacy (200 STOPPED, 0 fetches), 403 consent + nested contradiction, and 422 parked trio (HYDRA/ARRIVAL/EON)", async () => {
  let fetchCalls = 0;
  const failIfFetched = async () => {
    fetchCalls += 1;
    throw new Error("Outbound fetch must NEVER occur on STOP, missing consent, or parked trio");
  };
  const mockEnv = { A2UI_SERVICE: { fetch: failIfFetched } };

  await withMockFetch(failIfFetched, async () => {
    for (const { path, contract } of EDGE_ROUTES) {
      // 200 STOPPED with 0 fetches — STOP preempts missing consent, false consent, AND nested contradicting consent!
      for (const stopPayload of [
        { humanStopActive: true },
        { humanStopActive: true, consentGranted: false },
        { humanStopActive: true, consentGranted: true, consent: { granted: false } },
        { humanStopActive: true, stopReason: "Operator halted edge immediately" },
      ]) {
        const rStop = await postJson(path, stopPayload, {}, mockEnv);
        assert.equal(rStop.status, 200, `${path} humanStopActive must return 200 STOPPED`);
        assertSecurityHeaders(rStop);
        const bStop = await rStop.json();
        assert.equal(bStop.ok, true);
        assert.equal(bStop.contract, contract);
        assert.equal(bStop.verdict, "STOPPED");
        assert.equal(bStop.stopped, true);
        assert.equal(bStop.outboundFetchesPerformed, 0);
        assert.equal(bStop.unpaidOnly, true);
        assert.equal(bStop.pocketAccessed, false);
        assert.equal(bStop.grantsAuthority, false);
      }

      // 403 CONSENT_REQUIRED with 0 fetches (missing, false, non-boolean, nested contradiction/revocation)
      for (const noConsentPayload of [
        {},
        { consentGranted: false },
        { consentGranted: "true" },
        { consentGranted: true, consent: { granted: false } },
        { consentGranted: true, nested: { consentGranted: false } },
        { consentGranted: true, participant: { humanConsent: false } },
        { consentGranted: true, consent: { revoked: true } },
        { consentGranted: true, consent: { status: "revoked" } },
        { consentGranted: true, consentRevoked: true },
      ]) {
        const rNo = await postJson(path, noConsentPayload, {}, mockEnv);
        assert.equal(rNo.status, 403, `${path} must return 403 CONSENT_REQUIRED`);
        const bNo = await rNo.json();
        assert.equal(bNo.code, "CONSENT_REQUIRED");
        assert.equal(bNo.outboundFetchesPerformed, 0);
        assert.equal(bNo.pocketAccessed, false);
        assert.equal(bNo.grantsAuthority, false);
      }

      // 422 PARKED_PROJECT_REFUSED for HYDRA, ARRIVAL, EON (value, nested value, key) with 0 fetches
      for (const [project, payload] of [
        ["HYDRA", { consentGranted: true, capability: "HYDRA" }],
        ["ARRIVAL", { consentGranted: true, meta: { project: "meku-arrival-v2" } }],
        ["EON", { consentGranted: true, eonMode: true }],
      ]) {
        const rParked = await postJson(path, payload, {}, mockEnv);
        assert.equal(rParked.status, 422, `${path} must refuse parked project ${project}`);
        const bParked = await rParked.json();
        assert.equal(bParked.code, "PARKED_PROJECT_REFUSED");
        assert.equal(bParked.refusedProject, project);
        assert.equal(bParked.outboundFetchesPerformed, 0);
        assert.equal(bParked.pocketAccessed, false);
      }
    }
  });
  assert.equal(fetchCalls, 0);
});

test("Edge B1 (HUMAN_CLOUD_SEEK -> POW_001): positive match/default + zero-PII, zero-POCKET, redirect, oversize, timeout negative checks", async () => {
  const fixtureText = JSON.stringify(makeSeekFixture());
  const expectedDigest = await workerMod.sha256Hex(fixtureText);
  const seenCalls = [];

  await withMockFetch(
    async (url, init) => {
      seenCalls.push({ url, init });
      return new Response(fixtureText, {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    },
    async () => {
      // 1. Default top capability match
      const r1 = await postJson("/api/edges/seek-matched-request", { consentGranted: true });
      assert.equal(r1.status, 200);
      assertSecurityHeaders(r1);
      const b1 = await r1.json();
      assert.equal(b1.ok, true);
      assert.equal(b1.contract, "meku.seek-to-pow-request.v1");
      assert.equal(b1.edgeId, "B1");
      assert.equal(b1.verdict, "PREVIEW_READY");
      assert.equal(b1.transport, "https_fetch");
      assert.equal(b1.outboundFetchesPerformed, 1);
      assert.equal(b1.sourceDigest, expectedDigest);
      assert.equal(b1.registeredHumans, 20);
      assert.equal(b1.countryCount, 9);
      assert.equal(b1.matchedCapability, "photography");
      assert.equal(b1.unpaidOnly, true);
      assert.equal(b1.liveWorkOrderDispatched, false);
      assert.equal(b1.grantsAuthority, false);
      assert.equal(b1.pocketAccessed, false);
      assert.equal(b1.powRequestPreview.budget_text, workerMod.BUDGET_TEXT);
      assert.equal(b1.previewDigest, await workerMod.sha256Hex(workerMod.canonicalize(b1.powRequestPreview)));

      // Verify pinned URL, GET, redirect: manual, AbortSignal
      assert.equal(seenCalls[0].url, "https://meku.farm/api/public/seek-capabilities");
      assert.equal(seenCalls[0].init.method, "GET");
      assert.equal(seenCalls[0].init.redirect, "manual");
      assert.ok(seenCalls[0].init.signal instanceof AbortSignal);

      // 2. Explicit nonfinancial capability match ("verification")
      const r2 = await postJson("/api/edges/seek-matched-request", {
        consentGranted: true,
        capability: "verification",
      });
      assert.equal(r2.status, 200);
      const b2 = await r2.json();
      assert.equal(b2.matchedCapability, "verification");
      assert.equal(b2.matchSource, "task_categories");

      // 3. Unmatched capability -> 422 CAPABILITY_NOT_FOUND
      const rMiss = await postJson("/api/edges/seek-matched-request", {
        consentGranted: true,
        capability: "quantum-teleportation-not-listed",
      });
      assert.equal(rMiss.status, 422);
      assert.equal((await rMiss.json()).code, "CAPABILITY_NOT_FOUND");
    },
  );

  // 4. Zero-PII & Zero-POCKET upstream contamination fails closed (502 UPSTREAM_BOUNDARY_VIOLATION)
  const taintedFixtures = [
    makeSeekFixture({ contact_email: "alice@example.com" }),
    makeSeekFixture({ note: "Contact bob@example.com for details" }),
    makeSeekFixture({ note: "Call +1-555-867-5309 now" }),
    makeSeekFixture({ note: "Direct line +447911123456" }),
    makeSeekFixture({ note: "123 Main Street Apt 4" }),
    makeSeekFixture({ note: "token sk_live_secretvalue1234567890" }),
    makeSeekFixture({ pocket_enabled: true }),
    makeSeekFixture({ skill_categories: ["photography", "solana wallet"] }),
  ];
  for (const tainted of taintedFixtures) {
    await withMockFetch(
      async () =>
        new Response(JSON.stringify(tainted), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const res = await postJson("/api/edges/seek-matched-request", { consentGranted: true });
        assert.equal(res.status, 502);
        const body = await res.json();
        assert.equal(body.code, "UPSTREAM_BOUNDARY_VIOLATION");
        assert.equal(body.outboundFetchesPerformed, 1);
        assert.ok(!JSON.stringify(body).includes("alice@example.com"));
        assert.ok(!JSON.stringify(body).includes("sk_live_secretvalue"));
      },
    );
  }

  // 5. Manual redirect refusal (302), oversize (>16 KiB), wrong Content-Type, timeout (504), raw error suppression
  await withMockFetch(
    async () => new Response(null, { status: 302, headers: { Location: "https://evil.example" } }),
    async () => {
      const r = await postJson("/api/edges/seek-matched-request", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );
  await withMockFetch(
    async () =>
      new Response(JSON.stringify(makeSeekFixture({ note: "a".repeat(17000) })), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      const r = await postJson("/api/edges/seek-matched-request", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
    },
  );
  await withMockFetch(
    async () => new Response("<html>not json</html>", { status: 200, headers: { "Content-Type": "text/html" } }),
    async () => {
      const r = await postJson("/api/edges/seek-matched-request", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CONTENT_TYPE_INVALID");
    },
  );
  await withMockFetch(
    async () => {
      const err = new Error("Aborted SECRET_INTERNAL_TOKEN");
      err.name = "AbortError";
      throw err;
    },
    async () => {
      const r = await postJson("/api/edges/seek-matched-request", { consentGranted: true });
      assert.equal(r.status, 504);
      const b = await r.json();
      assert.equal(b.code, "UPSTREAM_TIMEOUT");
      assert.ok(!JSON.stringify(b).includes("SECRET_INTERNAL_TOKEN"));
    },
  );
  await withMockFetch(
    async () => {
      throw new Error("ECONNREFUSED INTERNAL_DB_HOST_10.0.0.9");
    },
    async () => {
      const r = await postJson("/api/edges/seek-matched-request", { consentGranted: true });
      assert.equal(r.status, 502);
      const b = await r.json();
      assert.equal(b.code, "UPSTREAM_FETCH_FAILED");
      assert.ok(!JSON.stringify(b).includes("INTERNAL_DB_HOST"));
    },
  );
});

test("Edge B2 (MARS -> POW_001): verifies schema, safety flags, recomputes evidenceDigest SHA-256, and emits unpaid receipt", async () => {
  const validFixture = await makeMarsFixture();
  const validRaw = JSON.stringify(validFixture, null, 2);
  const expectedSourceDigest = await workerMod.sha256Hex(validRaw);

  await withMockFetch(
    async (url, init) => {
      assert.equal(url, "https://mars.meku.farm/contract/fixture-seed-7.json");
      assert.equal(init.redirect, "manual");
      return new Response(validRaw, {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    },
    async () => {
      const res = await postJson("/api/edges/verify-mars-evidence", { consentGranted: true });
      assert.equal(res.status, 200);
      assertSecurityHeaders(res);
      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.contract, "meku.mars-to-pow-verification.v1");
      assert.equal(body.edgeId, "B2");
      assert.equal(body.verdict, "VERIFIED_SYNTHETIC_EVIDENCE");
      assert.equal(body.transport, "https_fetch");
      assert.equal(body.outboundFetchesPerformed, 1);
      assert.equal(body.sourceDigest, expectedSourceDigest);
      assert.equal(body.evidenceDigest, validFixture.evidenceDigest);
      assert.equal(body.evidenceDigestVerified, true);
      assert.equal(body.bundleDigest, await workerMod.sha256Hex(workerMod.canonicalize(body.verificationReceipt)));
      assert.equal(body.unpaidOnly, true);
      assert.equal(body.syntheticOnly, true);
      assert.equal(body.pocketAccessed, false);
      assert.equal(body.grantsAuthority, false);
    },
  );

  // Tampered evidenceDigest, wrong schema, liveTelemetry: true, controlsHabitat: true -> 422
  const invalidCases = [
    await makeMarsFixture({ evidenceDigest: "0".repeat(64) }),
    await makeMarsFixture({ schema: "meku.mars.sim-summary.v9" }),
    await makeMarsFixture({ liveTelemetry: true }),
    await makeMarsFixture({ controlsHabitat: true }),
    await makeMarsFixture({ simulated: false }),
  ];
  for (const bad of invalidCases) {
    await withMockFetch(
      async () =>
        new Response(JSON.stringify(bad), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const res = await postJson("/api/edges/verify-mars-evidence", { consentGranted: true });
        assert.equal(res.status, 422);
        const body = await res.json();
        assert.equal(body.code, "MARS_EVIDENCE_VERIFICATION_FAILED");
        assert.equal(body.outboundFetchesPerformed, 1);
        assert.equal(body.syntheticOnly, true);
      },
    );
  }

  // Redirect refusal & oversize (>16 KiB)
  await withMockFetch(
    async () => new Response(null, { status: 301, headers: { Location: "https://evil.example" } }),
    async () => {
      const r = await postJson("/api/edges/verify-mars-evidence", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );
  await withMockFetch(
    async () =>
      new Response(JSON.stringify(await makeMarsFixture({ simulationId: "x".repeat(17000) })), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      const r = await postJson("/api/edges/verify-mars-evidence", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
    },
  );
});

test("Edge B3 (CORE_STATIC_LAB -> POW_001): linear-time HTML title, LOCAL ONLY, NO LIVE EXECUTION, zero financial tokens, 64 KiB cap", async () => {
  const validHtml = makeCoreHtmlFixture();
  const expectedDigest = await workerMod.sha256Hex(validHtml);

  await withMockFetch(
    async (url, init) => {
      assert.equal(url, "https://core.meku.farm/");
      assert.equal(init.redirect, "manual");
      return new Response(validHtml, {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    },
    async () => {
      const res = await postJson("/api/edges/attest-core-static", { consentGranted: true });
      assert.equal(res.status, 200);
      assertSecurityHeaders(res);
      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.contract, "meku.core-to-pow-attestation.v1");
      assert.equal(body.edgeId, "B3");
      assert.equal(body.verdict, "ATTESTED_STATIC_LOCAL_ONLY");
      assert.equal(body.transport, "https_fetch");
      assert.equal(body.outboundFetchesPerformed, 1);
      assert.equal(body.sourceDigest, expectedDigest);
      assert.equal(body.attestationDigest, await workerMod.sha256Hex(workerMod.canonicalize(body.attestation)));
      assert.equal(body.noLiveExecutionVerified, true);
      assert.equal(body.unpaidOnly, true);
      assert.equal(body.pocketAccessed, false);
      assert.equal(body.grantsAuthority, false);
      assert.equal(body.title, "MEKU CORE — Digital Reactor Laboratory");
    },
  );

  // Reject missing title marker, missing LOCAL ONLY, missing NO LIVE EXECUTION, and every forbidden token
  const badHtmlCases = [
    makeCoreHtmlFixture({ title: "Some Other Lab" }),
    makeCoreHtmlFixture({ banner: "NO LIVE EXECUTION" }),
    makeCoreHtmlFixture({ banner: "LOCAL ONLY" }),
    makeCoreHtmlFixture({ extraBody: "<p>connect POCKET</p>" }),
    makeCoreHtmlFixture({ extraBody: "<p>Solana RPC</p>" }),
    makeCoreHtmlFixture({ extraBody: "<p>Privy auth</p>" }),
    makeCoreHtmlFixture({ extraBody: "<p>Phantom adapter</p>" }),
    makeCoreHtmlFixture({ extraBody: "<p>USDC transfer</p>" }),
    makeCoreHtmlFixture({ extraBody: "<p>x402 header</p>" }),
  ];
  for (const html of badHtmlCases) {
    await withMockFetch(
      async () => new Response(html, { status: 200, headers: { "Content-Type": "text/html" } }),
      async () => {
        const res = await postJson("/api/edges/attest-core-static", { consentGranted: true });
        assert.equal(res.status, 422);
        const body = await res.json();
        assert.equal(body.code, "CORE_ATTESTATION_FAILED");
        assert.equal(body.noLiveExecutionVerified, false);
      },
    );
  }

  // Wrong Content-Type, oversize (>64 KiB = 65536 bytes), redirect refusal
  await withMockFetch(
    async () => new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/attest-core-static", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CONTENT_TYPE_INVALID");
    },
  );
  await withMockFetch(
    async () =>
      new Response(makeCoreHtmlFixture({ extraBody: "x".repeat(66000) }), {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }),
    async () => {
      const r = await postJson("/api/edges/attest-core-static", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
    },
  );
  await withMockFetch(
    async () => new Response(null, { status: 307, headers: { Location: "https://evil.example" } }),
    async () => {
      const r = await postJson("/api/edges/attest-core-static", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );
});

test("Edge B4 (A2UI_OVERRIDE -> POW_001): Service Binding priority, HTTPS fallback, STOP mapping proof, and negative checks", async () => {
  const healthRaw = JSON.stringify(makeA2uiHealthFixture());
  const discoveryRaw = JSON.stringify(makeA2uiDiscoveryFixture(), null, 2);
  const expectedDiscoveryDigest = await workerMod.sha256Hex(discoveryRaw);
  const expectedHealthDigest = await workerMod.sha256Hex(healthRaw);

  // 1. Cloudflare Service Binding (env.A2UI_SERVICE.fetch) takes precedence and never calls global fetch!
  let globalFetchCalls = 0;
  const bindingCalls = [];
  const boundEnv = {
    A2UI_SERVICE: {
      async fetch(url, init) {
        bindingCalls.push({ url, init });
        if (url === "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz") {
          return new Response(healthRaw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
        }
        if (url === "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json") {
          return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
        }
        return new Response("Not found", { status: 404 });
      },
    },
  };

  await withMockFetch(
    async () => {
      globalFetchCalls += 1;
      throw new Error("global fetch must not be called when A2UI_SERVICE binding is available");
    },
    async () => {
      const res = await postJson("/api/edges/verify-a2ui-override", { consentGranted: true }, {}, boundEnv);
      assert.equal(res.status, 200);
      assertSecurityHeaders(res);
      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.contract, "meku.a2ui-to-pow-override.v1");
      assert.equal(body.edgeId, "B4");
      assert.equal(body.verdict, "VERIFIED_A2UI_STOP_MAPPING");
      assert.equal(body.transport, "cloudflare_service_binding");
      assert.equal(body.outboundFetchesPerformed, 2);
      assert.equal(body.a2uiVersion, "1.0");
      assert.equal(body.liveActions, false);
      assert.equal(body.discoveryFormat, "meku.public-agent-entry/1.0");
      assert.equal(body.healthDigest, expectedHealthDigest);
      assert.equal(body.discoveryDigest, expectedDiscoveryDigest);
      assert.equal(body.overrideMapping.scenario, "revoke");
      assert.equal(body.overrideMapping.a2uiOutcome, "ABORT");
      assert.equal(body.overrideMapping.a2uiActionCount, 0);
      assert.equal(body.overrideMapping.failClosedMappedToPowStop, true);
      assert.equal(body.overrideMapping.powStopRecordType, "stop");
      assert.equal(body.overrideMapping.powClosedOutcome, "stopped");
      assert.deepEqual(body.overrideMapping.nextAllowedAfterStop, ["pilot_closed"]);
      assert.deepEqual(body.overrideMapping.nextAllowedAfterClose, []);
      assert.equal(body.unpaidOnly, true);
      assert.equal(body.pocketAccessed, false);
      assert.equal(body.grantsAuthority, false);
      // Never leak upstream token_identity or mint addresses into POW-001 edge response!
      const serialized = JSON.stringify(body);
      assert.ok(!serialized.includes("token_identity"));
      assert.ok(!serialized.includes("J5h8bqFW7tncH2LM3ZvFxd1kZV2AJ4rq44Puc1sGpump"));
    },
  );
  assert.equal(globalFetchCalls, 0);
  assert.equal(bindingCalls.length, 2);
  assert.equal(bindingCalls[0].init.redirect, "manual");
  assert.equal(bindingCalls[1].init.redirect, "manual");

  // 2. Fallback to https_fetch when env.A2UI_SERVICE is absent (test all 4 override scenarios)
  await withMockFetch(
    async (url) => {
      if (url.endsWith("/healthz")) {
        return new Response(healthRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url.endsWith("/.well-known/meku-discovery.json")) {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response("Not found", { status: 404 });
    },
    async () => {
      for (const scenario of ["revoke", "stale_retry", "partition", "replay"]) {
        const r = await postJson("/api/edges/verify-a2ui-override", {
          consentGranted: true,
          overrideScenario: scenario,
        });
        assert.equal(r.status, 200);
        const b = await r.json();
        assert.equal(b.transport, "https_fetch");
        assert.equal(b.overrideMapping.scenario, scenario);
        assert.equal(b.overrideMapping.failClosedMappedToPowStop, true);
      }

      // Invalid overrideScenario -> 400
      const rBadScen = await postJson("/api/edges/verify-a2ui-override", {
        consentGranted: true,
        overrideScenario: "bypass_stop",
      });
      assert.equal(rBadScen.status, 400);
      assert.equal((await rBadScen.json()).code, "INVALID_OVERRIDE_SCENARIO");
    },
  );

  // 3. Negative upstream invariant failures -> 422 A2UI_OVERRIDE_VERIFICATION_FAILED
  const invalidA2uiPairs = [
    [makeA2uiHealthFixture({ a2ui: "0.9" }), makeA2uiDiscoveryFixture()],
    [makeA2uiHealthFixture({ live_actions: true }), makeA2uiDiscoveryFixture()],
    [makeA2uiHealthFixture(), makeA2uiDiscoveryFixture({ format: "wrong.format/1.0" })],
    [
      makeA2uiHealthFixture(),
      makeA2uiDiscoveryFixture({
        policies: { human_stop_required: false, human_can_refuse: true, no_automatic_transactions: true },
      }),
    ],
  ];
  for (const [badHealth, badDisc] of invalidA2uiPairs) {
    const envPair = {
      A2UI_SERVICE: {
        async fetch(url) {
          return new Response(JSON.stringify(url.endsWith("/healthz") ? badHealth : badDisc), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        },
      },
    };
    const r = await postJson("/api/edges/verify-a2ui-override", { consentGranted: true }, {}, envPair);
    assert.equal(r.status, 422);
    const b = await r.json();
    assert.equal(b.code, "A2UI_OVERRIDE_VERIFICATION_FAILED");
    assert.equal(b.outboundFetchesPerformed, 2);
  }

  // 4. Redirect on Service Binding & error suppression (no raw error echo)
  const redirectEnv = {
    A2UI_SERVICE: {
      async fetch() {
        return new Response(null, { status: 302, headers: { Location: "https://evil.example" } });
      },
    },
  };
  const rRedir = await postJson("/api/edges/verify-a2ui-override", { consentGranted: true }, {}, redirectEnv);
  assert.equal(rRedir.status, 502);
  assert.equal((await rRedir.json()).code, "UPSTREAM_REDIRECT_REFUSED");

  const errEnv = {
    A2UI_SERVICE: {
      async fetch() {
        throw new Error("INTERNAL_SERVICE_BINDING_SECRET_TRACE");
      },
    },
  };
  const rErr = await postJson("/api/edges/verify-a2ui-override", { consentGranted: true }, {}, errEnv);
  assert.equal(rErr.status, 502);
  const bErr = await rErr.json();
  assert.equal(bErr.code, "UPSTREAM_FETCH_FAILED");
  assert.ok(!JSON.stringify(bErr).includes("INTERNAL_SERVICE_BINDING_SECRET_TRACE"));
});


// ---------------------------------------------------------------------------
// 8. V-NS-B Audit Regressions (HIGH-1, MEDIUM-1, LOW-1, LOW-2, LOW-3)

test("V-NS-B HIGH-1: GET /contract and GET /healthz emit zero /pocket/i keys other than zeroPocket: true (or pocketTouched: false)", async () => {
  function findUnexpectedPocketKeys(node, path = "$", hits = []) {
    if (node === null || typeof node !== "object") return hits;
    if (Array.isArray(node)) {
      node.forEach((item, i) => findUnexpectedPocketKeys(item, `${path}[${i}]`, hits));
      return hits;
    }
    for (const key of Object.getOwnPropertyNames(node)) {
      const val = node[key];
      const nextPath = `${path}.${key}`;
      if (/pocket/i.test(key)) {
        const isAllowedZeroPocket =
          (nextPath === "$.zeroPocket" || nextPath === "$.rules.zeroPocket") && val === true;
        const isAllowedPocketTouched =
          (nextPath === "$.pocketTouched" || nextPath === "$.rules.pocketTouched") && val === false;
        if (!isAllowedZeroPocket && !isAllowedPocketTouched) {
          hits.push({ path: nextPath, value: val });
        }
      }
      findUnexpectedPocketKeys(val, nextPath, hits);
    }
    return hits;
  }

  const contractBody = await (await req("/contract")).json();
  assert.deepEqual(findUnexpectedPocketKeys(contractBody), []);
  assert.equal(contractBody.rules.zeroPocket, true);
  assert.equal(Object.hasOwn(contractBody.rules, "pocketAccessed"), false);

  const healthzBody = await (await req("/healthz")).json();
  assert.deepEqual(findUnexpectedPocketKeys(healthzBody), []);
  assert.equal(healthzBody.zeroPocket, true);
  assert.equal(Object.hasOwn(healthzBody, "pocketAccessed"), false);
});

test("V-NS-B MEDIUM-1: Edge B1 inspectSeekUpstreamTree screens object keys for emails, secrets, phones, addresses, telephone/passphrase/birthdate", async () => {
  const syntheticSecretKey = ["sk", "live", "syntheticTestKey12345"].join("_");
  const keyAttackFixtures = [
    makeSeekFixture({ "alice@example.com": "verified-human" }),
    makeSeekFixture({ [syntheticSecretKey]: "active" }),
    makeSeekFixture({ "+1-555-867-5309": "contact" }),
    makeSeekFixture({ "123 Main Street": "hq" }),
    makeSeekFixture({ telephone: "unlisted" }),
    makeSeekFixture({ passphrase: "redacted" }),
    makeSeekFixture({ birthdate: "1990-01-01" }),
    makeSeekFixture({ nested: { "bob@example.org": "ok" } }),
  ];

  for (const fixture of keyAttackFixtures) {
    await withMockFetch(
      async () =>
        new Response(JSON.stringify(fixture), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const res = await postJson("/api/edges/seek-matched-request", { consentGranted: true });
        assert.equal(res.status, 502, `expected 502 for tainted SEEK key fixture`);
        const body = await res.json();
        assert.equal(body.code, "UPSTREAM_BOUNDARY_VIOLATION");
        assert.equal(body.outboundFetchesPerformed, 1);
        assert.ok(!JSON.stringify(body).includes("alice@example.com"));
        assert.ok(!JSON.stringify(body).includes(syntheticSecretKey));
      },
    );
  }
});

test("V-NS-B LOW-1: nested consent subtree rejects null, denial strings, voluntary_participation: false, and may_reject_or_stop: false with 0 fetches", async () => {
  let fetchCalls = 0;
  const failIfFetched = async () => {
    fetchCalls += 1;
    throw new Error("Outbound fetch must NEVER occur on nested consent contradiction");
  };
  const mockEnv = { A2UI_SERVICE: { fetch: failIfFetched } };

  const contradictions = [
    { consentGranted: true, consent: { granted: null } },
    { consentGranted: true, consent: { granted: "no" } },
    { consentGranted: true, consent: { active: "false" } },
    { consentGranted: true, consent: { voluntary_participation: false } },
    { consentGranted: true, consent: { voluntary_participation: null } },
    { consentGranted: true, consent: { may_reject_or_stop: false } },
    { consentGranted: true, consent: { may_reject_or_stop: "revoked" } },
    { consentGranted: true, humanConsent: { voluntaryParticipation: "denied" } },
  ];

  await withMockFetch(failIfFetched, async () => {
    for (const { path } of EDGE_ROUTES) {
      for (const payload of contradictions) {
        const res = await postJson(path, payload, {}, mockEnv);
        assert.equal(res.status, 403, `${path} must reject nested consent contradiction`);
        const body = await res.json();
        assert.equal(body.code, "CONSENT_REQUIRED");
        assert.equal(body.outboundFetchesPerformed, 0);
      }
    }
  });
  assert.equal(fetchCalls, 0);
});

test("V-NS-B LOW-2: Edge B4 recursively walks parsed JSON to block unicode-escaped \\u0070ocket and Rule Zero fields while allowing public token_identity", async () => {
  const validHealth = JSON.stringify(makeA2uiHealthFixture());
  const validDiscovery = JSON.stringify(makeA2uiDiscoveryFixture());

  // 1. Unicode-escaped \u0070ocket in raw JSON text (bypasses raw-string regex, caught by parsed tree walk!)
  const unicodeEscapedDiscovery = validDiscovery.replace(
    '"Public connection metadata, synthetic UI and test evidence only"',
    '"Enable \\u0070ocket routing"',
  );
  assert.ok(!/pocket/i.test(unicodeEscapedDiscovery), "raw JSON must not literally contain 'pocket'");

  const unicodeEscapedKeyHealth = '{"name":"meku-human-override-a2ui","a2ui":"1.0","live_actions":false,"\\u0070ocket":true}';
  assert.ok(!/pocket/i.test(unicodeEscapedKeyHealth), "raw JSON must not literally contain 'pocket'");

  const ruleZeroPairs = [
    [validHealth, unicodeEscapedDiscovery],
    [unicodeEscapedKeyHealth, validDiscovery],
    [validHealth, JSON.stringify(makeA2uiDiscoveryFixture({ note: "connect phantom wallet" }))],
    [validHealth, JSON.stringify(makeA2uiDiscoveryFixture({ payout_url: "https://example.com" }))],
    [validHealth, JSON.stringify(makeA2uiDiscoveryFixture({ extra: { escrow: "enabled" } }))],
    [
      validHealth,
      JSON.stringify(
        makeA2uiDiscoveryFixture({
          token_identity: {
            ...makeA2uiDiscoveryFixture().token_identity,
            unexpected_pocket_key: true,
          },
        }),
      ),
    ],
    [
      validHealth,
      JSON.stringify(
        makeA2uiDiscoveryFixture({
          token_identity: {
            ...makeA2uiDiscoveryFixture().token_identity,
            name: "MEKU SI \\u0070ocket".replace("\\u0070", "p"),
          },
        }),
      ),
    ],
  ];

  for (const [hText, dText] of ruleZeroPairs) {
    const envPair = {
      A2UI_SERVICE: {
        async fetch(url) {
          return new Response(url.endsWith("/healthz") ? hText : dText, {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        },
      },
    };
    const res = await postJson("/api/edges/verify-a2ui-override", { consentGranted: true }, {}, envPair);
    assert.equal(res.status, 502, "Rule Zero contamination in parsed A2UI JSON must fail closed with 502");
    const body = await res.json();
    assert.equal(body.code, "UPSTREAM_BOUNDARY_VIOLATION");
  }
});

test("V-NS-B LOW-3: upstream string hygiene (U+0130 safe title scan, 256-char & UNSAFE_TEXT title checks, B1 list hygiene, B2 metadata & strict settlement path scoping)", async () => {
  // 1. B3 extractTitleLinear handles U+0130 (Turkish dotted capital I) before <title> without UTF-16 index shift!
  const turkishPrefixHtml =
    `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="note" content="${"\u0130".repeat(20)}">` +
    `<TITLE>MEKU CORE — Digital Reactor Laboratory</TITLE></head>` +
    `<body><div>LOCAL ONLY · NO LIVE EXECUTION</div></body></html>`;
  await withMockFetch(
    async () => new Response(turkishPrefixHtml, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }),
    async () => {
      const res = await postJson("/api/edges/attest-core-static", { consentGranted: true });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.title, "MEKU CORE — Digital Reactor Laboratory");
      assert.equal(body.checks.titleHasMekuCore, true);
      assert.equal(body.checks.titleLengthAndSafe, true);
    },
  );

  // 2. B3 rejects >256-char title and title with UNSAFE_TEXT_RE (bidi override / control char)
  for (const badTitle of [
    `MEKU CORE ${"A".repeat(260)}`,
    "MEKU CORE \u202eReversed",
    "MEKU CORE \u0007Bell",
  ]) {
    await withMockFetch(
      async () =>
        new Response(makeCoreHtmlFixture({ title: badTitle }), {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }),
      async () => {
        const res = await postJson("/api/edges/attest-core-static", { consentGranted: true });
        assert.equal(res.status, 422);
        const body = await res.json();
        assert.equal(body.code, "CORE_ATTESTATION_FAILED");
        assert.equal(body.checks.titleLengthAndSafe, false);
      },
    );
  }

  // 3. B1 rejects UNSAFE_TEXT_RE or markdown fences inside countries / task_categories / skill_categories
  for (const badListFixture of [
    makeSeekFixture({ countries: ["Poland", "Bad\u202eCountry"] }),
    makeSeekFixture({ task_categories: ["photography", "bad\u0000task"] }),
    makeSeekFixture({ skill_categories: ["local knowledge", "```injected"] }),
  ]) {
    await withMockFetch(
      async () =>
        new Response(JSON.stringify(badListFixture), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const res = await postJson("/api/edges/seek-matched-request", { consentGranted: true });
        assert.equal(res.status, 502);
        assert.equal((await res.json()).code, "UPSTREAM_SCHEMA_INVALID");
      },
    );
  }

  // 4. B2 rejects UNSAFE_TEXT_RE in metadata strings (422) and rejects settlement/settlements outside $.settlements / $.events[*].settlement (502)
  const badMetaMars = await makeMarsFixture({ simulationId: "storm-\u202e-override" });
  await withMockFetch(
    async () => new Response(JSON.stringify(badMetaMars), { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const res = await postJson("/api/edges/verify-mars-evidence", { consentGranted: true });
      assert.equal(res.status, 422);
      const body = await res.json();
      assert.equal(body.code, "MARS_EVIDENCE_VERIFICATION_FAILED");
      assert.equal(body.checks.metadataStringsSafe, false);
    },
  );

  for (const badPathMars of [
    await makeMarsFixture({ settlement: "financial-tx-attempt" }),
    await makeMarsFixture({ meta: { settlement: "nested-financial" } }),
    await makeMarsFixture({ nested: { settlements: ["nested-settlements"] } }),
  ]) {
    await withMockFetch(
      async () => new Response(JSON.stringify(badPathMars), { status: 200, headers: { "Content-Type": "application/json" } }),
      async () => {
        const res = await postJson("/api/edges/verify-mars-evidence", { consentGranted: true });
        assert.equal(res.status, 502, "non-habitat settlement/settlements path must fail closed with 502");
        assert.equal((await res.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
      },
    );
  }
});

test("POW-001 Node<->Python canonical JCS SHA-256 parity across worker.js, mcp-search-only-verify.mjs, and digest_reference.py", async (t) => {
  let pythonCmd = null;
  for (const cmd of ["python3", "python"]) {
    const probe = spawnSync(cmd, ["-I", "--version"], { encoding: "utf8", timeout: 5000 });
    if (probe.status === 0 && /^Python 3\./.test((probe.stdout || "").trim())) {
      pythonCmd = cmd;
      break;
    }
  }
  if (!pythonCmd) return t.skip("Python 3 not installed");

  const { bundle, loadEvidence } = await buildSyntheticPilot();
  const ref = verifyBundle(bundle, { loadEvidence, allowSynthetic: true });
  assert.equal(ref.verdict, "PASS");

  // 1. Per-record JCS canonicalization and SHA-256 parity across worker.js and mcp-search-only-verify.mjs
  let rollingFromSearchVerifier = searchVerifyMod.sha256Hex(`${workerMod.PROTOCOL}|${ref.pilot_id}`);
  for (const record of ref.records_in_order) {
    assert.equal(workerMod.canonicalize(record), searchVerifyMod.canonicalize(record));
    const rhWorker = await workerMod.recordHash(record);
    const rhVerify = searchVerifyMod.digestCanonicalJson(record);
    assert.equal(rhWorker, rhVerify);
    rollingFromSearchVerifier = searchVerifyMod.sha256Hex(`${rollingFromSearchVerifier}|${rhVerify}`);
  }

  // 2. Rolling ledger digest parity with worker.js and Python tools/pow/digest_reference.py
  const workerDigest = await workerMod.ledgerDigest(ref.pilot_id, ref.records_in_order);
  assert.equal(workerDigest, ref.ledger_digest);
  assert.equal(rollingFromSearchVerifier, workerDigest);

  const digestRefPath = fileURLToPath(new URL("../../tools/pow/digest_reference.py", import.meta.url));
  const dir = mkdtempSync(join(tmpdir(), "pow-worker-py-parity-"));
  try {
    const bundlePath = join(dir, "bundle.json");
    writeFileSync(bundlePath, JSON.stringify(bundle), "utf8");
    const pyOut = execFileSync(pythonCmd, ["-I", "-B", digestRefPath, bundlePath], {
      encoding: "utf8",
      timeout: 15000,
    }).trim();
    const pyDigest = pyOut.split(" ")[0];
    assert.match(pyDigest, /^[0-9a-f]{64}$/);
    assert.equal(pyDigest, workerDigest);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// 9. Wave 4 Edges (W4-15 Clean-Image Binary Audit & W4-16 Live MCP Registry Parity)

const WAVE4_EDGE_ROUTES = [
  { edgeId: "W4-15", path: "/api/edges/audit-evidence-image", contract: "meku.pow-clean-image-audit.v1", maxBody: 24576 },
  { edgeId: "W4-16", path: "/api/edges/mcp-registry-parity", contract: "meku.mcp-registry-pow-parity.v1", maxBody: 4096 },
];

function assertHardenedSecurityHeaders(res, { expectHtml = false } = {}) {
  assertSecurityHeaders(res, { expectHtml });
  assert.equal(
    res.headers.get("permissions-policy"),
    "geolocation=(), camera=(), microphone=(), payment=(), usb=()",
  );
  if (!expectHtml) {
    assert.equal(
      res.headers.get("content-security-policy"),
      "default-src 'none'; frame-ancestors 'none'; sandbox",
    );
  }
}

function makeMcpRpcFetchMock({
  initializeBody,
  toolsListBody,
  toolsCallBody,
  toolsCallStatus = 401,
  toolsCallHeaders = {},
  sharedHeaders = { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
  onRequest,
} = {}) {
  return async (url, init) => {
    if (onRequest) onRequest(url, init);
    const parsed = JSON.parse(init.body);
    if (parsed.method === "initialize") {
      return new Response(
        JSON.stringify(
          initializeBody ?? {
            jsonrpc: "2.0",
            id: parsed.id,
            result: {
              protocolVersion: "2025-06-18",
              capabilities: { tools: { listChanged: false } },
              serverInfo: { name: "meku-human-cloud", version: "1.0.0" },
              instructions: "Public discovery exposes only meku_search_humans metadata. Humans always consent.",
            },
          },
        ),
        { status: 200, headers: sharedHeaders },
      );
    }
    if (parsed.method === "tools/list") {
      return new Response(
        JSON.stringify(
          toolsListBody ?? {
            jsonrpc: "2.0",
            id: parsed.id,
            result: {
              tools: [
                {
                  name: "meku_search_humans",
                  title: "Search available human capabilities",
                  description: "Search aggregate counts for public listed MEKU humans.",
                  inputSchema: { type: "object", properties: {}, additionalProperties: false },
                  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
                },
              ],
            },
          },
        ),
        { status: 200, headers: sharedHeaders },
      );
    }
    if (parsed.method === "tools/call") {
      return new Response(
        JSON.stringify(
          toolsCallBody ?? {
            jsonrpc: "2.0",
            id: null,
            error: {
              code: -32001,
              message: "Missing API key. Send Authorization: Bearer meku_...",
            },
          },
        ),
        {
          status: toolsCallStatus,
          headers: {
            ...sharedHeaders,
            ...(toolsCallStatus === 401 ? { "WWW-Authenticate": 'Bearer realm="meku-mcp"' } : {}),
            ...toolsCallHeaders,
          },
        },
      );
    }
    return new Response(JSON.stringify({ error: "unexpected method" }), { status: 400, headers: sharedHeaders });
  };
}

test("Wave 4 (W4-15 & W4-16) hardened security invariants: NFKD/invisible/Hangul-filler, 405, 415, 413 stream cap, 400 proto/SSRF/Rule Zero (incl. Reality Engine & refund), 200 STOPPED, 422 parked trio, 403 consent", async () => {
  let fetchCalls = 0;
  const failIfFetched = async () => {
    fetchCalls += 1;
    throw new Error("Outbound fetch must NEVER occur on rejected/STOPPED Wave 4 requests");
  };

  await withMockFetch(failIfFetched, async () => {
    for (const { path, contract, maxBody } of WAVE4_EDGE_ROUTES) {
      // 405 METHOD_NOT_ALLOWED + Permissions-Policy + JSON CSP
      const m = await req(path, { method: "GET" });
      assert.equal(m.status, 405);
      assert.equal(m.headers.get("allow"), "POST");
      assertHardenedSecurityHeaders(m);

      // 415 UNSUPPORTED_MEDIA_TYPE
      const ct = await req(path, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ consentGranted: true }),
      });
      assert.equal(ct.status, 415);
      assertHardenedSecurityHeaders(ct);
      const ctBody = await ct.json();
      assert.equal(ctBody.code, "UNSUPPORTED_MEDIA_TYPE");
      assert.equal(ctBody.contract, contract);
      assert.equal(ctBody.outboundFetchesPerformed, 0);

      // 413 PAYLOAD_TOO_LARGE (declared Content-Length AND streamed ReadableStream without Content-Length)
      const bigPayload = JSON.stringify({ consentGranted: true, note: "x".repeat(maxBody + 128) });
      assert.ok(new TextEncoder().encode(bigPayload).byteLength > maxBody);
      const rBig1 = await postJson(path, bigPayload, { "Content-Length": String(bigPayload.length) });
      assert.equal(rBig1.status, 413);
      assertHardenedSecurityHeaders(rBig1);
      assert.equal((await rBig1.json()).code, "PAYLOAD_TOO_LARGE");

      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(bigPayload));
          controller.close();
        },
      });
      const rBig2 = await worker.fetch(
        new Request(`${ORIGIN}${path}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: stream,
          duplex: "half",
        }),
      );
      assert.equal(rBig2.status, 413);
      assert.equal((await rBig2.json()).outboundFetchesPerformed, 0);

      // 400 prototype pollution including ZWSP-obfuscated __proto__
      for (const protoPayload of [
        '{"consentGranted":true,"__proto__":{"polluted":true}}',
        '{"consentGranted":true,"__pro\\u200bto__":{"polluted":true}}',
        '{"consentGranted":true,"nested":{"constructor":{"prototype":{"x":1}}}}',
      ]) {
        const rProto = await postJson(path, protoPayload);
        assert.equal(rProto.status, 400);
        assert.equal((await rProto.json()).code, "PROTOTYPE_POLLUTION_REJECTED");
      }

      // 400 SSRF overrides including NFKD & ZWSP-obfuscated keys/values
      for (const ssrfPayload of [
        { consentGranted: true, url: "https://evil.example/steal" },
        { consentGranted: true, "u\u200brl": "evil" },
        { consentGranted: true, note: "h\u200bttps://169.254.169.254/latest/meta-data/" },
        { consentGranted: true, note: "ｈｔｔｐｓ://evil.example/a" },
      ]) {
        const rSsrf = await postJson(path, ssrfPayload);
        assert.equal(rSsrf.status, 400, `${path} must reject SSRF payload`);
        assert.equal((await rSsrf.json()).code, "SSRF_OVERRIDE_REJECTED");
      }

      // 400 Rule Zero including Reality Engine, refund, NFKD fullwidth, \p{Cf}, \p{Mn}, and Hangul fillers
      for (const rzPayload of [
        { consentGranted: true, note: "Reality Engine activation" },
        { consentGranted: true, note: "R\u200be\u0301ality\u3164Engine" },
        { consentGranted: true, note: "Ｒｅａｌｉｔｙ  Ｅｎｇｉｎｅ" },
        { consentGranted: true, realityEngine: true },
        { consentGranted: true, note: "issue refund now" },
        { consentGranted: true, note: "r\u200be\u0300f\u115fu\u1160n\uffa0d" },
        { consentGranted: true, "r\u200befund": 0 },
        { consentGranted: true, note: "Ｐ\u200bＯ\u0301Ｃ\u3164Ｋ\uFFA0ＥＴ" },
        { consentGranted: true, "p\u200bocket": true },
      ]) {
        const rRz = await postJson(path, rzPayload);
        assert.equal(rRz.status, 400, `${path} must reject Rule Zero payload ${JSON.stringify(rzPayload)}`);
        const bRz = await rRz.json();
        assert.equal(bRz.code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
        assert.equal(bRz.outboundFetchesPerformed, 0);
      }

      // 200 STOPPED with 0 fetches preempting missing/contradicting consent and parked trio
      for (const stopPayload of [
        { humanStopActive: true },
        { humanStopActive: true, consentGranted: false },
        { humanStopActive: true, consentGranted: true, consent: { granted: false }, note: "HYDRA" },
      ]) {
        const rStop = await postJson(path, stopPayload);
        assert.equal(rStop.status, 200);
        assertHardenedSecurityHeaders(rStop);
        const bStop = await rStop.json();
        assert.equal(bStop.ok, true);
        assert.equal(bStop.verdict, "STOPPED");
        assert.equal(bStop.stopped, true);
        assert.equal(bStop.outboundFetchesPerformed, 0);
        assert.equal(bStop.unpaidOnly, true);
        assert.equal(bStop.pocketAccessed, false);
        assert.equal(bStop.grantsAuthority, false);
      }

      // 422 PARKED_PROJECT_REFUSED for HYDRA / ARRIVAL / EON (plain + NFKD + \p{Cf} + \p{Mn} + Hangul fillers)
      for (const [project, payload] of [
        ["HYDRA", { consentGranted: true, note: "HYDRA" }],
        ["HYDRA", { consentGranted: true, note: "Ｈ\u200bＹ\u0301Ｄ\u3164Ｒ\uFFA0Ａ" }],
        ["ARRIVAL", { consentGranted: true, meta: { tag: "a\u115fr\u1160r\u200bival" } }],
        ["EON", { consentGranted: true, "e\u200bonMode": true }],
      ]) {
        const rParked = await postJson(path, payload);
        assert.equal(rParked.status, 422, `${path} must refuse parked project ${project}`);
        const bParked = await rParked.json();
        assert.equal(bParked.code, "PARKED_PROJECT_REFUSED");
        assert.equal(bParked.refusedProject, project);
        assert.equal(bParked.outboundFetchesPerformed, 0);
      }

      // 403 CONSENT_REQUIRED (missing, false, nested denial, and NFKD/ZWSP obfuscated nested denial)
      for (const noConsentPayload of [
        {},
        { consentGranted: false },
        { consentGranted: true, consent: { granted: false } },
        { consentGranted: true, consent: { "gr\u200banted": false } },
        { consentGranted: true, consent: { status: "r\u0301ev\u3164oked" } },
        { consentGranted: true, "consent\u3164Revoked": true },
      ]) {
        const rNo = await postJson(path, noConsentPayload);
        assert.equal(rNo.status, 403, `${path} must return 403 CONSENT_REQUIRED`);
        const bNo = await rNo.json();
        assert.equal(bNo.code, "CONSENT_REQUIRED");
        assert.equal(bNo.outboundFetchesPerformed, 0);
      }
    }
  });
  assert.equal(fetchCalls, 0);
});

test("Wave 4 Edge W4-15 (POST /api/edges/audit-evidence-image): clean PNG/JPEG pass (200), clean-image-core parity, and zero external fetches", async () => {
  let fetchCalls = 0;
  await withMockFetch(
    async () => {
      fetchCalls += 1;
      throw new Error("W4-15 must perform zero external fetches");
    },
    async () => {
      // 1. Clean synthetic PNG (IHDR + IDAT + IEND)
      const cleanPng = new Uint8Array(makePng(16, 16));
      assert.equal(workerMod.isPng(cleanPng), cleanImageCore.isPng(cleanPng));
      assert.deepEqual(workerMod.pngChunkTypes(cleanPng), cleanImageCore.pngChunkTypes(cleanPng));
      assert.deepEqual(workerMod.describeHiddenData(cleanPng), cleanImageCore.describeHiddenData(cleanPng));

      const rPng = await postJson("/api/edges/audit-evidence-image", {
        consentGranted: true,
        pilotId: "POW-SYNTHETIC-IMG-CLEAN",
        imageBase64: Buffer.from(cleanPng).toString("base64"),
      });
      assert.equal(rPng.status, 200);
      assertHardenedSecurityHeaders(rPng);
      const bPng = await rPng.json();
      assert.equal(bPng.ok, true);
      assert.equal(bPng.code, "EVIDENCE_IMAGE_CLEAN");
      assert.equal(bPng.verdict, "EVIDENCE_IMAGE_CLEAN");
      assert.equal(bPng.contract, "meku.pow-clean-image-audit.v1");
      assert.equal(bPng.edgeId, "W4-15");
      assert.equal(bPng.clean, true);
      assert.equal(bPng.format, "png");
      assert.equal(bPng.byteLength, cleanPng.byteLength);
      assert.equal(bPng.width, 16);
      assert.equal(bPng.height, 16);
      assert.equal(bPng.imageSha256, powLib.sha256Hex(cleanPng));
      assert.deepEqual(bPng.chunkTypes, ["IHDR", "IDAT", "IEND"]);
      assert.deepEqual(bPng.forbiddenMarkers, []);
      assert.deepEqual(bPng.hiddenDataDescriptions, []);
      assert.equal(bPng.auditDigest, await workerMod.sha256Hex(workerMod.canonicalize(bPng.auditReceipt)));
      assert.equal(bPng.outboundFetchesPerformed, 0);
      assert.equal(bPng.unpaidOnly, true);
      assert.equal(bPng.pocketAccessed, false);
      assert.equal(bPng.grantsAuthority, false);

      // 2. Clean paletted PNG (IHDR + PLTE + tRNS + IDAT + IEND)
      const ihdr = cleanImageCore.readPngChunks(cleanPng).chunks[0];
      const palettedPng = Buffer.concat([
        Buffer.from(cleanPng.subarray(0, ihdr.end)),
        pngChunk("PLTE", Buffer.alloc(6)),
        pngChunk("tRNS", Buffer.from([0])),
        Buffer.from(cleanPng.subarray(ihdr.end)),
      ]);
      const rPal = await postJson("/api/edges/audit-evidence-image", {
        consentGranted: true,
        imageBase64: palettedPng.toString("base64"),
      });
      assert.equal(rPal.status, 200);
      const bPal = await rPal.json();
      assert.equal(bPal.clean, true);
      assert.deepEqual(bPal.chunkTypes, ["IHDR", "PLTE", "tRNS", "IDAT", "IEND"]);

      // 3. Clean synthetic JPEG (SOI + SOF0 + SOS + EOI)
      const cleanJpeg = new Uint8Array(makeJpeg({ width: 32, height: 24 }));
      assert.equal(workerMod.isJpeg(cleanJpeg), cleanImageCore.isJpeg(cleanJpeg));
      assert.deepEqual(workerMod.describeHiddenData(cleanJpeg), cleanImageCore.describeHiddenData(cleanJpeg));

      const rJpeg = await postJson("/api/edges/audit-evidence-image", {
        consentGranted: true,
        imageBase64: Buffer.from(cleanJpeg).toString("base64"),
      });
      assert.equal(rJpeg.status, 200);
      const bJpeg = await rJpeg.json();
      assert.equal(bJpeg.ok, true);
      assert.equal(bJpeg.code, "EVIDENCE_IMAGE_CLEAN");
      assert.equal(bJpeg.clean, true);
      assert.equal(bJpeg.format, "jpeg");
      assert.equal(bJpeg.width, 32);
      assert.equal(bJpeg.height, 24);
      assert.equal(bJpeg.byteLength, cleanJpeg.byteLength);
      assert.equal(bJpeg.imageSha256, powLib.sha256Hex(cleanJpeg));
      assert.equal(bJpeg.unpaidOnly, true);
      assert.equal(bJpeg.pocketAccessed, false);

      // 4. Dirty PNG re-cleaned with clean-image-core pngEssentialChunks passes 200
      const dirtyPng = cleanImageCore.withPngChunks(cleanPng, cleanImageCore.testPngMetadata());
      const cleaned = cleanImageCore.pngEssentialChunks(dirtyPng);
      const rRecleaned = await postJson("/api/edges/audit-evidence-image", {
        consentGranted: true,
        imageBase64: Buffer.from(cleaned).toString("base64"),
      });
      assert.equal(rRecleaned.status, 200);
      assert.equal((await rRecleaned.json()).clean, true);
    },
  );
  assert.equal(fetchCalls, 0);
});

test("Wave 4 Edge W4-15 (POST /api/edges/audit-evidence-image): fail-closed 422 on EXIF/GPS/XMP/ICC/tEXt/zTXt/iTXt/tIME/COM/trailing without echoing raw PII, plus 400/413 base64 bounds", async () => {
  const basePng = new Uint8Array(makePng(8, 8));
  const baseJpeg = new Uint8Array(makeJpeg({ width: 16, height: 16 }));
  const PII_CANARY = "CANARY_SECRET_HOME_742_EVERGREEN_TERRACE";

  const bigEndianGps = Buffer.alloc(32);
  bigEndianGps.write("MM\0*", 0, "latin1");
  bigEndianGps.writeUInt32BE(8, 4);
  bigEndianGps.writeUInt16BE(1, 8);
  bigEndianGps.writeUInt16BE(0x8825, 10);
  bigEndianGps.writeUInt16BE(4, 12);
  bigEndianGps.writeUInt32BE(1, 14);
  bigEndianGps.writeUInt32BE(26, 18);

  const dirtyCases = [
    [
      "PNG EXIF+GPS (LE) + XMP + tEXt + tIME",
      cleanImageCore.withPngChunks(basePng, [
        cleanImageCore.makePngChunk("eXIf", cleanImageCore.testExifTiff()),
        cleanImageCore.makePngChunk(
          "iTXt",
          cleanImageCore.joinBytes([
            cleanImageCore.asciiBytes("XML:com.adobe.xmp\0\0\0\0\0"),
            new TextEncoder().encode(`<x:xmpmeta><note>${PII_CANARY}</note></x:xmpmeta>`),
          ]),
        ),
        cleanImageCore.makePngChunk("tEXt", cleanImageCore.asciiBytes(`Author\0${PII_CANARY}`)),
        cleanImageCore.makePngChunk("tIME", new Uint8Array([0x07, 0xea, 11, 29, 12, 0, 0])),
      ]),
      ["eXIf", "eXIf:GPS", "iTXt:XMP", "tEXt", "tIME"],
      true,
    ],
    [
      "PNG EXIF+GPS (BE)",
      cleanImageCore.withPngChunks(basePng, [cleanImageCore.makePngChunk("eXIf", new Uint8Array(bigEndianGps))]),
      ["eXIf", "eXIf:GPS"],
      true,
    ],
    [
      "PNG zTXt + iCCP + trailing bytes",
      Buffer.concat([
        Buffer.from(
          cleanImageCore.withPngChunks(basePng, [
            cleanImageCore.makePngChunk("zTXt", cleanImageCore.asciiBytes(`Comment\0\0${PII_CANARY}`)),
            cleanImageCore.makePngChunk("iCCP", Buffer.concat([Buffer.from("sRGB\0\0", "latin1"), makeIcc().subarray(0, 32)])),
          ]),
        ),
        Buffer.from(PII_CANARY),
      ]),
      ["zTXt", "iCCP", "TRAILING_DATA_AFTER_IEND"],
      false,
    ],
    [
      "JPEG EXIF+GPS + XMP + ICC + Photoshop + COM + trailing",
      Buffer.concat([
        Buffer.from(
          cleanImageCore.withJpegSegments(baseJpeg, [
            [0xe1, cleanImageCore.joinBytes([cleanImageCore.asciiBytes("Exif\0\0"), new Uint8Array(tiffWithGps())])],
            [0xe1, cleanImageCore.joinBytes([cleanImageCore.asciiBytes("http://ns.adobe.com/xap/1.0/\0"), new TextEncoder().encode(`<xmp>${PII_CANARY}</xmp>`)])],
            [0xe2, cleanImageCore.joinBytes([cleanImageCore.asciiBytes("ICC_PROFILE\0\x01\x01"), new Uint8Array(makeIcc().subarray(0, 32))])],
            [0xed, cleanImageCore.asciiBytes(`Photoshop 3.0\0${PII_CANARY}`)],
            [0xfe, cleanImageCore.asciiBytes(PII_CANARY)],
          ]),
        ),
        Buffer.from([0xde, 0xad, 0xbe, 0xef]),
      ]),
      ["APP1:EXIF", "APP1:EXIF_GPS", "APP1:XMP", "APP2:ICC_PROFILE", "APP13:PHOTOSHOP", "COM", "TRAILING_DATA_AFTER_EOI"],
      true,
    ],
  ];

  for (const [label, imgBytes, expectedMarkers, expectGps] of dirtyCases) {
    const res = await postJson("/api/edges/audit-evidence-image", {
      consentGranted: true,
      imageBase64: Buffer.from(imgBytes).toString("base64"),
    });
    assert.equal(res.status, 422, `${label}: expected 422`);
    assertHardenedSecurityHeaders(res);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(body.code, "EVIDENCE_HIDDEN_METADATA_FOUND");
    assert.equal(body.clean, false);
    assert.equal(body.gpsDetected, expectGps, `${label}: gpsDetected`);
    assert.equal(body.outboundFetchesPerformed, 0);
    assert.equal(body.unpaidOnly, true);
    assert.equal(body.pocketAccessed, false);
    for (const marker of expectedMarkers) {
      assert.ok(body.forbiddenMarkers.includes(marker), `${label}: missing forbidden marker ${marker}`);
    }
    // Never echo raw PII from metadata chunks or comments!
    assert.ok(!JSON.stringify(body).includes(PII_CANARY), `${label}: raw PII leaked in response`);
  }

  // Unsupported format (GIF) -> 422 UNSUPPORTED_IMAGE_FORMAT
  const rGif = await postJson("/api/edges/audit-evidence-image", {
    consentGranted: true,
    imageBase64: Buffer.from("GIF89a\x01\x00\x01\x00\x00\x00\x00;", "latin1").toString("base64"),
  });
  assert.equal(rGif.status, 422);
  assert.equal((await rGif.json()).code, "UNSUPPORTED_IMAGE_FORMAT");

  // Damaged PNG (bad CRC in IDAT) & truncated JPEG -> 422 INVALID_IMAGE_STRUCTURE
  const badCrcPng = Buffer.from(basePng);
  badCrcPng[badCrcPng.length - 16] ^= 0xff;
  const rBadPng = await postJson("/api/edges/audit-evidence-image", {
    consentGranted: true,
    imageBase64: badCrcPng.toString("base64"),
  });
  assert.equal(rBadPng.status, 422);
  assert.equal((await rBadPng.json()).code, "INVALID_IMAGE_STRUCTURE");

  const rTruncJpeg = await postJson("/api/edges/audit-evidence-image", {
    consentGranted: true,
    imageBase64: Buffer.from(baseJpeg.subarray(0, 10)).toString("base64"),
  });
  assert.equal(rTruncJpeg.status, 422);
  assert.equal((await rTruncJpeg.json()).code, "INVALID_IMAGE_STRUCTURE");

  // Strict base64 validation (400) & >16 KiB decoded bytes cap (413)
  for (const badB64 of ["", "abc", "!!!!", "QR==", "iVBORw0KGgo AAA="]) {
    const rBad = await postJson("/api/edges/audit-evidence-image", {
      consentGranted: true,
      imageBase64: badB64,
    });
    assert.equal(rBad.status, 400, `expected 400 for bad base64 ${JSON.stringify(badB64)}`);
    assert.equal((await rBad.json()).code, "INVALID_IMAGE_BASE64");
  }
  const rNewlineB64 = await postJson("/api/edges/audit-evidence-image", {
    consentGranted: true,
    imageBase64: "iVBORw0KGgo\nAAA=",
  });
  assert.equal(rNewlineB64.status, 400);
  assert.equal((await rNewlineB64.json()).code, "UNSAFE_TEXT_REJECTED");

  // 16,385 decoded bytes -> fits in 24 KiB JSON body (~21,880 bytes) but exceeds 16 KiB decoded image cap -> 413!
  const over16kBytes = Buffer.concat([Buffer.from(basePng), Buffer.alloc(16385 - basePng.length)]);
  assert.equal(over16kBytes.length, 16385);
  const rOver16k = await postJson("/api/edges/audit-evidence-image", {
    consentGranted: true,
    imageBase64: over16kBytes.toString("base64"),
  });
  assert.equal(rOver16k.status, 413);
  assert.equal((await rOver16k.json()).code, "PAYLOAD_TOO_LARGE");
});

test("Wave 4 Edge W4-16 (POST /api/edges/mcp-registry-parity): live-shaped positive parity, registry/simulator alignment, keyless tools/call 401/-32001 guard, and fail-closed negatives", async () => {
  const seenCalls = [];
  const mockFetch = makeMcpRpcFetchMock({
    onRequest(url, init) {
      seenCalls.push({ url, init, rpc: JSON.parse(init.body) });
    },
  });

  // 1. Positive parity matching live https://meku.farm/api/public/mcp + registry/server.json + simulator
  const registryJson = JSON.parse(readFileSync(new URL("../../registry/server.json", import.meta.url), "utf8"));
  const simReport = runSimulation({ scenario: "storefront_hours" });

  await withMockFetch(mockFetch, async () => {
    const r1 = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
    assert.equal(r1.status, 200);
    assertHardenedSecurityHeaders(r1);
    const b1 = await r1.json();

    assert.equal(b1.ok, true);
    assert.equal(b1.contract, "meku.mcp-registry-pow-parity.v1");
    assert.equal(b1.edgeId, "W4-16");
    assert.equal(b1.verdict, "VERIFIED_MCP_REGISTRY_PARITY");
    assert.equal(b1.outboundFetchesPerformed, 3);
    assert.equal(b1.registry.name, registryJson.name);
    assert.equal(b1.registry.version, registryJson.version);
    assert.equal(b1.registry.remoteUrl, registryJson.remotes[0].url);
    assert.deepEqual(b1.discoveredTools, ["meku_search_humans"]);
    assert.equal(b1.paymentStatus, simReport.paymentStatus);
    assert.equal(b1.paymentStatus, "not_simulated");
    assert.equal(b1.keylessToolCallGuard.failClosed, true);
    assert.equal(b1.keylessToolCallGuard.httpStatus, 401);
    assert.equal(b1.keylessToolCallGuard.rpcErrorCode, -32001);
    assert.equal(b1.keylessToolCallGuard.credentialsSent, false);
    assert.equal(b1.unpaidOnly, true);
    assert.equal(b1.pocketAccessed, false);
    assert.equal(b1.grantsAuthority, false);
    assert.ok(powLib.isSha256(b1.mcpParityDigest));

    // Deterministic mcpParityDigest on repeat call
    const r2 = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
    assert.equal((await r2.json()).mcpParityDigest, b1.mcpParityDigest);

    // Verify all 3 upstream requests used POST, pinned URL, redirect: manual, shared AbortSignal, and ZERO Authorization header!
    assert.equal(seenCalls.length, 6);
    const firstBatch = seenCalls.slice(0, 3);
    assert.deepEqual(
      firstBatch.map((c) => c.rpc.method),
      ["initialize", "tools/list", "tools/call"],
    );
    for (const c of firstBatch) {
      assert.equal(c.url, "https://meku.farm/api/public/mcp");
      assert.equal(c.init.method, "POST");
      assert.equal(c.init.redirect, "manual");
      assert.ok(c.init.signal instanceof AbortSignal);
      assert.equal(c.init.headers.Authorization, undefined);
    }
    // All 3 RPC calls share the exact same AbortSignal (shared 5s deadline!).
    assert.equal(firstBatch[0].init.signal, firstBatch[1].init.signal);
    assert.equal(firstBatch[1].init.signal, firstBatch[2].init.signal);
  });

  // 2. Also passes when HTTP 200 JSON-RPC -32001 denies keyless tools/call and meku_public_stats is co-listed
  await withMockFetch(
    makeMcpRpcFetchMock({
      toolsListBody: {
        jsonrpc: "2.0",
        id: 2,
        result: {
          tools: [
            { name: "meku_search_humans", inputSchema: { type: "object" }, annotations: { readOnlyHint: true } },
            { name: "meku_public_stats", inputSchema: { type: "object" }, annotations: { readOnlyHint: true } },
          ],
        },
      },
      toolsCallStatus: 200,
      toolsCallBody: { jsonrpc: "2.0", id: 3, error: { code: -32001, message: "Key required" } },
    }),
    async () => {
      const r = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
      assert.equal(r.status, 200);
      const b = await r.json();
      assert.deepEqual(b.discoveredTools, ["meku_public_stats", "meku_search_humans"]);
      assert.equal(b.keylessToolCallGuard.failClosed, true);
      assert.equal(b.keylessToolCallGuard.httpStatus, 200);
      assert.equal(b.keylessToolCallGuard.rpcErrorCode, -32001);
    },
  );

  // 3. Fail closed (422) if keyless tools/call succeeds, write tool exposed, or version/tool missing
  const parityFailMocks = [
    makeMcpRpcFetchMock({
      toolsCallStatus: 200,
      toolsCallBody: { jsonrpc: "2.0", id: 3, result: { content: [{ type: "text", text: "{}" }] } },
    }),
    makeMcpRpcFetchMock({
      toolsListBody: {
        jsonrpc: "2.0",
        id: 2,
        result: {
          tools: [
            { name: "meku_search_humans", inputSchema: { type: "object" }, annotations: { readOnlyHint: true } },
            { name: "meku_request_human", inputSchema: { type: "object" } },
          ],
        },
      },
    }),
    makeMcpRpcFetchMock({
      initializeBody: {
        jsonrpc: "2.0",
        id: 1,
        result: {
          protocolVersion: "2025-06-18",
          capabilities: { tools: {} },
          serverInfo: { name: "meku-human-cloud", version: "9.9.9" },
        },
      },
    }),
  ];
  for (const badMock of parityFailMocks) {
    await withMockFetch(badMock, async () => {
      const r = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
      assert.equal(r.status, 422);
      const b = await r.json();
      assert.equal(b.code, "MCP_REGISTRY_PARITY_FAILED");
      assert.equal(b.paymentStatus, "not_simulated");
    });
  }

  // 4. Fail closed (502) on missing Cache-Control: no-store, wrong MIME, redirect, >16 KiB, secret leak, Rule Zero
  await withMockFetch(
    makeMcpRpcFetchMock({ sharedHeaders: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } }),
    async () => {
      const r = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CACHE_CONTROL_INVALID");
    },
  );
  await withMockFetch(
    async () => new Response("<html>err</html>", { status: 200, headers: { "Content-Type": "text/html", "Cache-Control": "no-store" } }),
    async () => {
      const r = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CONTENT_TYPE_INVALID");
    },
  );
  await withMockFetch(
    async () => new Response(null, { status: 302, headers: { Location: "https://evil.example" } }),
    async () => {
      const r = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );
  await withMockFetch(
    makeMcpRpcFetchMock({
      initializeBody: {
        jsonrpc: "2.0",
        id: 1,
        result: {
          protocolVersion: "2025-06-18",
          capabilities: { tools: {} },
          serverInfo: { name: "meku-human-cloud", version: "1.0.0" },
          instructions: "x".repeat(17000),
        },
      },
    }),
    async () => {
      const r = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
    },
  );

  const syntheticLeakKey = `meku_live_${"a".repeat(24)}`;
  for (const badInitInstructions of [
    `leaked key ${syntheticLeakKey}`,
    "connect P\u200bOCKET wallet",
    "Reality\u3164Engine enabled",
    "process r\u0301efund",
  ]) {
    await withMockFetch(
      makeMcpRpcFetchMock({
        initializeBody: {
          jsonrpc: "2.0",
          id: 1,
          result: {
            protocolVersion: "2025-06-18",
            capabilities: { tools: {} },
            serverInfo: { name: "meku-human-cloud", version: "1.0.0" },
            instructions: badInitInstructions,
          },
        },
      }),
      async () => {
        const r = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
        assert.equal(r.status, 502);
        const body = await r.json();
        assert.equal(body.code, "UPSTREAM_BOUNDARY_VIOLATION");
        assert.ok(!JSON.stringify(body).includes(syntheticLeakKey), "must never echo leaked credential");
      },
    );
  }
});

test("Wave 4 Edge W4-16 shared 5s deadline aborts hanging upstream stream with 504 UPSTREAM_TIMEOUT", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let markStreamStalled;
  const streamStalled = new Promise((resolve) => {
    markStreamStalled = resolve;
  });
  try {
    await withMockFetch(
      async (_url, init) => {
        const parsed = JSON.parse(init.body);
        if (parsed.method === "initialize") {
          return new Response(
            JSON.stringify({
              jsonrpc: "2.0",
              id: 1,
              result: {
                protocolVersion: "2025-06-18",
                capabilities: { tools: {} },
                serverInfo: { name: "meku-human-cloud", version: "1.0.0" },
              },
            }),
            { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } },
          );
        }
        // tools/list returns headers + partial chunk, then stalls mid-stream forever
        let pulls = 0;
        const stalledStream = new ReadableStream({
          pull(controller) {
            pulls += 1;
            if (pulls === 1) {
              controller.enqueue(new TextEncoder().encode('{"jsonrpc":"2.0",'));
              return;
            }
            markStreamStalled();
            return new Promise(() => {});
          },
        });
        return new Response(stalledStream, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      },
      async () => {
        const pending = postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
        await streamStalled;
        t.mock.timers.tick(5001);
        const res = await pending;
        assert.equal(res.status, 504);
        assertHardenedSecurityHeaders(res);
        const body = await res.json();
        assert.equal(body.code, "UPSTREAM_TIMEOUT");
        assert.equal(body.outboundFetchesPerformed, 2);
      },
    );
  } finally {
    t.mock.timers.reset();
  }
});

test("Wave 4 UI controls & GET /contract backwards compatibility: zero innerHTML, rotating nonce CSP, clean/dirty UI PNG fixtures, zero extra /pocket/i keys", async () => {
  const htmlRes = await req("/");
  assert.equal(htmlRes.status, 200);
  assertHardenedSecurityHeaders(htmlRes, { expectHtml: true });
  const html = await htmlRes.text();
  assert.ok(html.includes("/api/edges/audit-evidence-image"));
  assert.ok(html.includes("/api/edges/mcp-registry-parity"));
  assert.ok(html.includes('id="btn-edge-w4-15-clean"'));
  assert.ok(html.includes('id="btn-edge-w4-15-dirty"'));
  assert.ok(html.includes('id="btn-edge-w4-16"'));
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  // Embedded clean & dirty PNG base64 fixtures in the UI must actually audit as 200 and 422!
  const cleanMatch = html.match(/SYNTHETIC_CLEAN_PNG_B64\s*=\s*"([A-Za-z0-9+/=]+)"/);
  const dirtyMatch = html.match(/SYNTHETIC_DIRTY_GPS_PNG_B64\s*=\s*"([A-Za-z0-9+/=]+)"/);
  assert.ok(cleanMatch && dirtyMatch);
  const rUiClean = await postJson("/api/edges/audit-evidence-image", {
    consentGranted: true,
    imageBase64: cleanMatch[1],
  });
  assert.equal(rUiClean.status, 200);
  assert.equal((await rUiClean.json()).clean, true);
  const rUiDirty = await postJson("/api/edges/audit-evidence-image", {
    consentGranted: true,
    imageBase64: dirtyMatch[1],
  });
  assert.equal(rUiDirty.status, 422);
  assert.equal((await rUiDirty.json()).code, "EVIDENCE_HIDDEN_METADATA_FOUND");

  // GET /contract preserves zeroPocket: true, NO pocketAccessed, 4 crossServiceEdges, plus 2 wave4Edges
  const contractRes = await req("/contract");
  assert.equal(contractRes.status, 200);
  assertHardenedSecurityHeaders(contractRes);
  const c = await contractRes.json();
  assert.equal(c.rules.zeroPocket, true);
  assert.equal(Object.hasOwn(c.rules, "pocketAccessed"), false);
  assert.equal(c.crossServiceEdges.length, 4);
  assert.equal(c.wave4Edges.length, 2);
  assert.deepEqual(
    c.wave4Edges.map((e) => e.contract),
    ["meku.pow-clean-image-audit.v1", "meku.mcp-registry-pow-parity.v1"],
  );
  assert.deepEqual(c.endpoints["/api/edges/audit-evidence-image"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/mcp-registry-parity"], ["POST"]);
});

// ---------------------------------------------------------------------------
// 10. V-W4-MEKUSI Audit Regressions (HIGH-1, HIGH-2, MEDIUM-3, LOW-4, LOW-5)

test("V-W4-MEKUSI HIGH-1: mixed-case camelSplit keys (financial, parked trio, SSRF, PII) fail closed across request gates and upstreams", async () => {
  let fetchCalls = 0;
  const failIfFetched = async () => {
    fetchCalls += 1;
    throw new Error("Outbound fetch must NEVER occur on rejected mixed-case request keys");
  };

  await withMockFetch(failIfFetched, async () => {
    for (const { path } of WAVE4_EDGE_ROUTES) {
      // Mixed-case financial keys -> 400 FORBIDDEN_NONFINANCIAL_BOUNDARY
      for (const badFinKey of [
        "pAyment",
        "pAyments",
        "pAymentsEnabled",
        "paYmentsEnabled",
        "mInt",
        "tOken",
        "sOl",
        "bOunty",
        "cRypto",
        "sTripe",
      ]) {
        const res = await postJson(path, { consentGranted: true, [badFinKey]: true });
        assert.equal(res.status, 400, `${path} must reject mixed-case financial key ${badFinKey}`);
        const body = await res.json();
        assert.equal(body.code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
        assert.equal(body.outboundFetchesPerformed, 0);
      }

      // Mixed-case parked trio keys -> 422 PARKED_PROJECT_REFUSED
      for (const [key, expected] of [
        ["hYdraMode", "HYDRA"],
        ["hyDraMode", "HYDRA"],
        ["aRrivalMode", "ARRIVAL"],
        ["eOnMode", "EON"],
        ["eoNMode", "EON"],
      ]) {
        const res = await postJson(path, { consentGranted: true, [key]: true });
        assert.equal(res.status, 422, `${path} must refuse mixed-case parked trio key ${key}`);
        const body = await res.json();
        assert.equal(body.code, "PARKED_PROJECT_REFUSED");
        assert.equal(body.refusedProject, expected);
        assert.equal(body.outboundFetchesPerformed, 0);
      }

      // Mixed-case SSRF override keys -> 400 SSRF_OVERRIDE_REJECTED
      for (const badSsrfKey of ["uRlTarget", "urLTarget", "cAllbackTarget", "caLlbackTarget"]) {
        const res = await postJson(path, { consentGranted: true, [badSsrfKey]: "internal" });
        assert.equal(res.status, 400, `${path} must reject mixed-case SSRF key ${badSsrfKey}`);
        const body = await res.json();
        assert.equal(body.code, "SSRF_OVERRIDE_REJECTED");
        assert.equal(body.outboundFetchesPerformed, 0);
      }
    }
  });
  assert.equal(fetchCalls, 0);

  // Mixed-case financial keys inside W4-16 MCP upstream payload -> 502 UPSTREAM_BOUNDARY_VIOLATION
  for (const badUpstreamKey of ["pAymentsEnabled", "mInt", "tOken", "sOl", "bOunty", "cRypto", "sTripe"]) {
    await withMockFetch(
      makeMcpRpcFetchMock({
        initializeBody: {
          jsonrpc: "2.0",
          id: 1,
          result: {
            protocolVersion: "2025-06-18",
            capabilities: { tools: {} },
            serverInfo: { name: "meku-human-cloud", version: "1.0.0", [badUpstreamKey]: false },
          },
        },
      }),
      async () => {
        const res = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
        assert.equal(res.status, 502, `MCP upstream key ${badUpstreamKey} must fail closed 502`);
        assert.equal((await res.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
      },
    );
  }

  // Mixed-case PII/secret key in B1 SEEK upstream -> 502 UPSTREAM_BOUNDARY_VIOLATION
  for (const badPiiKey of ["pAsswordHash", "paSswordHash"]) {
    await withMockFetch(
      async () =>
        new Response(JSON.stringify(makeSeekFixture({ [badPiiKey]: "redacted" })), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const res = await postJson("/api/edges/seek-matched-request", { consentGranted: true });
        assert.equal(res.status, 502, `SEEK upstream key ${badPiiKey} must fail closed 502`);
        assert.equal((await res.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
      },
    );
  }
});

test("V-W4-MEKUSI HIGH-2: spaced and separator-obfuscated Rule Zero & Parked Trio tokens fail closed with zero benign false positives", async () => {
  let fetchCalls = 0;
  const failIfFetched = async () => {
    fetchCalls += 1;
    throw new Error("Outbound fetch must NEVER occur on spaced/obfuscated Rule Zero or Parked Trio payloads");
  };

  await withMockFetch(failIfFetched, async () => {
    for (const { path } of WAVE4_EDGE_ROUTES) {
      // Spaced / punctuated Rule Zero values & keys -> 400 FORBIDDEN_NONFINANCIAL_BOUNDARY
      for (const rzPayload of [
        { consentGranted: true, note: "p o c k e t" },
        { consentGranted: true, note: "p.o.c.k.e.t" },
        { consentGranted: true, note: "p_o_c_k_e_t" },
        { consentGranted: true, note: "w a l l e t" },
        { consentGranted: true, note: "r e f u n d" },
        { consentGranted: true, note: "p a y m e n t" },
        { consentGranted: true, note: "m n e m o n i c" },
        { consentGranted: true, "p_o_c_k_e_t": true },
        { consentGranted: true, "r.e.f.u.n.d": true },
      ]) {
        const res = await postJson(path, rzPayload);
        assert.equal(res.status, 400, `${path} must reject spaced Rule Zero ${JSON.stringify(rzPayload)}`);
        const body = await res.json();
        assert.equal(body.code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
        assert.equal(body.outboundFetchesPerformed, 0);
      }

      // Spaced / punctuated Parked Trio values & keys -> 422 PARKED_PROJECT_REFUSED
      for (const [expected, parkedPayload] of [
        ["HYDRA", { consentGranted: true, note: "h y d r a" }],
        ["HYDRA", { consentGranted: true, note: "h.y.d.r.a" }],
        ["HYDRA", { consentGranted: true, note: "h_y_d_r_a" }],
        ["HYDRA", { consentGranted: true, "h_y_d_r_a": true }],
        ["ARRIVAL", { consentGranted: true, note: "a r r i v a l" }],
        ["ARRIVAL", { consentGranted: true, note: "a.r.r.i.v.a.l" }],
        ["EON", { consentGranted: true, note: "e o n" }],
        ["EON", { consentGranted: true, note: "start e.o.n mode" }],
        ["EON", { consentGranted: true, note: "e_o_n" }],
      ]) {
        const res = await postJson(path, parkedPayload);
        assert.equal(res.status, 422, `${path} must refuse spaced parked trio ${JSON.stringify(parkedPayload)}`);
        const body = await res.json();
        assert.equal(body.code, "PARKED_PROJECT_REFUSED");
        assert.equal(body.refusedProject, expected);
        assert.equal(body.outboundFetchesPerformed, 0);
      }
    }
  });
  assert.equal(fetchCalls, 0);

  // Spaced Rule Zero in W4-16 upstream JSON -> 502 UPSTREAM_BOUNDARY_VIOLATION
  for (const badText of ["p o c k e t", "p.o.c.k.e.t", "w a l l e t", "r e f u n d"]) {
    await withMockFetch(
      makeMcpRpcFetchMock({
        initializeBody: {
          jsonrpc: "2.0",
          id: 1,
          result: {
            protocolVersion: "2025-06-18",
            capabilities: { tools: {} },
            serverInfo: { name: "meku-human-cloud", version: "1.0.0" },
            instructions: `Enable ${badText} access`,
          },
        },
      }),
      async () => {
        const res = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
        assert.equal(res.status, 502, `MCP upstream "${badText}" must fail closed 502`);
        assert.equal((await res.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
      },
    );
  }

  // Zero false positives on benign phrases containing "eon" substrings ("neon", "pigeon", "a clean photo")
  const cleanPng = Buffer.from(makePng(4, 4)).toString("base64");
  for (const benignNote of ["neon sign", "pigeon on bench", "a clean photo"]) {
    const res = await postJson("/api/edges/audit-evidence-image", {
      consentGranted: true,
      note: benignNote,
      imageBase64: cleanPng,
    });
    assert.equal(res.status, 200, `benign note "${benignNote}" must not false-positive`);
    assert.equal((await res.json()).clean, true);
  }
});

test("V-W4-MEKUSI MEDIUM-3: W4-15 rejects non-empty PNG IEND and non-4-byte JPEG DRI (0xDD) without echoing raw payload, while allowing spec 4-byte DRI", async () => {
  const IEND_CANARY = "CANARY_HIDDEN_IN_IEND_PAYLOAD";
  const DRI_CANARY = "CANARY_HIDDEN_IN_OVERSIZED_DRI";

  // 1. Crafted PNG with non-empty IEND chunk (valid CRC-32!) -> 422 INVALID_IMAGE_STRUCTURE
  const cleanPng = new Uint8Array(makePng(8, 8));
  const { chunks } = cleanImageCore.readPngChunks(cleanPng);
  const iend = chunks[chunks.length - 1];
  const nonEmptyIendPng = cleanImageCore.joinBytes([
    cleanPng.subarray(0, iend.start),
    cleanImageCore.makePngChunk("IEND", cleanImageCore.asciiBytes(IEND_CANARY)),
  ]);
  const rIend = await postJson("/api/edges/audit-evidence-image", {
    consentGranted: true,
    imageBase64: Buffer.from(nonEmptyIendPng).toString("base64"),
  });
  assert.equal(rIend.status, 422);
  const bIend = await rIend.json();
  assert.equal(bIend.clean, false);
  assert.equal(bIend.code, "INVALID_IMAGE_STRUCTURE");
  assert.equal(bIend.damagedStructure, true);
  assert.ok(bIend.forbiddenMarkers.includes("IEND_NON_EMPTY"));
  assert.ok(!JSON.stringify(bIend).includes(IEND_CANARY), "must never echo hidden IEND payload");

  // 2. Crafted JPEG with oversized DRI (0xFF 0xDD, length > 4) -> 422 INVALID_IMAGE_STRUCTURE
  const cleanJpeg = new Uint8Array(makeJpeg({ width: 16, height: 16 }));
  const oversizedDriJpeg = cleanImageCore.withJpegSegments(cleanJpeg, [
    [0xdd, cleanImageCore.asciiBytes(DRI_CANARY)],
  ]);
  const rDriBig = await postJson("/api/edges/audit-evidence-image", {
    consentGranted: true,
    imageBase64: Buffer.from(oversizedDriJpeg).toString("base64"),
  });
  assert.equal(rDriBig.status, 422);
  const bDriBig = await rDriBig.json();
  assert.equal(bDriBig.clean, false);
  assert.equal(bDriBig.code, "INVALID_IMAGE_STRUCTURE");
  assert.equal(bDriBig.damagedStructure, true);
  assert.ok(bDriBig.forbiddenMarkers.includes("DRI_INVALID_LENGTH"));
  assert.ok(!JSON.stringify(bDriBig).includes(DRI_CANARY), "must never echo hidden DRI payload");

  // 3. Crafted JPEG with undersized DRI (length === 2, 0 payload bytes) -> 422 INVALID_IMAGE_STRUCTURE
  const shortDriJpeg = cleanImageCore.withJpegSegments(cleanJpeg, [[0xdd, new Uint8Array(0)]]);
  const rDriShort = await postJson("/api/edges/audit-evidence-image", {
    consentGranted: true,
    imageBase64: Buffer.from(shortDriJpeg).toString("base64"),
  });
  assert.equal(rDriShort.status, 422);
  assert.equal((await rDriShort.json()).code, "INVALID_IMAGE_STRUCTURE");

  // 4. Spec-compliant JPEG with exact 4-byte DRI (2 length bytes + 2-byte Ri) -> 200 EVIDENCE_IMAGE_CLEAN
  const validDriJpeg = cleanImageCore.withJpegSegments(cleanJpeg, [[0xdd, new Uint8Array([0x00, 0x10])]]);
  const rDriValid = await postJson("/api/edges/audit-evidence-image", {
    consentGranted: true,
    imageBase64: Buffer.from(validDriJpeg).toString("base64"),
  });
  assert.equal(rDriValid.status, 200);
  assert.equal((await rDriValid.json()).clean, true);
});

test("V-W4-MEKUSI LOW-4 & LOW-5: strict Content-Length /^\\d{1,10}$/, reject JSON-RPC dual result+error on initialize/tools/list, and exact outboundFetchesPerformed after abort", async (t) => {
  // 1. LOW-4: strict /^\d{1,10}$/ Content-Length validation on W4-16 upstream
  for (const badLen of ["", "0x10", "12.5", "-1", "+10", "1e2", "1000000"]) {
    await withMockFetch(
      makeMcpRpcFetchMock({
        sharedHeaders: {
          "Content-Type": "application/json",
          "Cache-Control": "private, no-store",
          "Content-Length": badLen,
        },
      }),
      async () => {
        const res = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
        assert.equal(res.status, 502, `expected 502 for invalid Content-Length ${JSON.stringify(badLen)}`);
        assert.equal((await res.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
      },
    );
  }

  // 2. LOW-5a: initialize or tools/list carrying both result and error fails closed (422)
  const dualEnvelopeMocks = [
    makeMcpRpcFetchMock({
      initializeBody: {
        jsonrpc: "2.0",
        id: 1,
        result: {
          protocolVersion: "2025-06-18",
          capabilities: { tools: {} },
          serverInfo: { name: "meku-human-cloud", version: "1.0.0" },
        },
        error: { code: -32603, message: "ambiguous error alongside result" },
      },
    }),
    makeMcpRpcFetchMock({
      toolsListBody: {
        jsonrpc: "2.0",
        id: 2,
        result: {
          tools: [{ name: "meku_search_humans", inputSchema: { type: "object" }, annotations: { readOnlyHint: true } }],
        },
        error: { code: -32603, message: "ambiguous error alongside result" },
      },
    }),
  ];
  for (const mockImpl of dualEnvelopeMocks) {
    await withMockFetch(mockImpl, async () => {
      const res = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
      assert.equal(res.status, 422);
      assert.equal((await res.json()).code, "MCP_REGISTRY_PARITY_FAILED");
    });
  }

  // 3. LOW-5b: if shared 5s deadline expires right as initialize completes (before tools/list fetch starts),
  // outboundFetchesPerformed must be 1 (NOT 2!) and tools/list fetch must never be called.
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let actualCalls = 0;
  try {
    await withMockFetch(
      async () => {
        actualCalls += 1;
        const body = JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            protocolVersion: "2025-06-18",
            capabilities: { tools: {} },
            serverInfo: { name: "meku-human-cloud", version: "1.0.0" },
          },
        });
        // Advance shared timer past 5000ms immediately after returning initialize body
        // so signal.aborted is true before tools/list is ever attempted.
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(body));
            controller.close();
            queueMicrotask(() => t.mock.timers.tick(5001));
          },
        });
        return new Response(stream, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      },
      async () => {
        const res = await postJson("/api/edges/mcp-registry-parity", { consentGranted: true });
        assert.equal(res.status, 504);
        const body = await res.json();
        assert.equal(body.code, "UPSTREAM_TIMEOUT");
        assert.equal(actualCalls, 1);
        assert.equal(body.outboundFetchesPerformed, 1);
      },
    );
  } finally {
    t.mock.timers.reset();
  }
});

test("V-W4-MEKUSI ReDoS regression: 23,500-char uppercase key on POST /api/edges/audit-evidence-image runs strictly O(N) (< 50 ms)", async () => {
  const longKey = "A".repeat(23500);
  const payload = JSON.stringify({ [longKey]: 1 });
  assert.ok(new TextEncoder().encode(payload).byteLength <= workerMod.MAX_IMAGE_AUDIT_BODY_BYTES);
  const start = performance.now();
  const res = await postJson("/api/edges/audit-evidence-image", payload);
  const elapsedMs = performance.now() - start;
  assert.equal(res.status, 403);
  assert.equal((await res.json()).code, "CONSENT_REQUIRED");
  assert.ok(elapsedMs < 50, `expected linear-time <50ms for 23,500-char key, took ${elapsedMs.toFixed(2)}ms`);
});

// ---------------------------------------------------------------------------
// 11. Wave 6 Edges (W6-04 MARS Adversarial Audit & W6-05 Human Cloud Sim + L01..H01)

const WAVE6_EDGE_ROUTES = [
  {
    edgeId: "W6-04",
    path: "/api/edges/mars-adversarial-pow-audit",
    contract: "meku.mars-adversarial-pow-audit.v1",
    maxBody: 4096,
  },
  {
    edgeId: "W6-05",
    path: "/api/edges/human-cloud-pow-bundle-verify",
    contract: "meku.human-cloud-pow-bundle.v1",
    maxBody: 16384,
  },
];

async function makeMarsAdversarialBundleFixture(overrides = {}) {
  const mkEntry = async ({ simulationId, seed, step, scenarios, settlements, events, extra = {} }) => ({
    simulationId,
    seed,
    step,
    scenarios,
    settlements,
    events,
    evidenceDigest: await workerMod.sha256Hex(workerMod.canonicalize(events)),
    liveTelemetry: false,
    controlsHabitat: false,
    unpaidOnly: true,
    pocketAccessed: false,
    ...extra,
  });

  const defaultSettlements = (aresAlerts, aresPending, aresQuarantined) => [
    {
      name: "ARES",
      online: true,
      alerts: aresAlerts,
      pendingTasks: aresPending,
      quarantinedPackages: aresQuarantined,
      atOrBelowReserve: [],
    },
    {
      name: "HESTIA",
      online: true,
      alerts: 0,
      pendingTasks: 0,
      quarantinedPackages: 0,
      atOrBelowReserve: [],
    },
    {
      name: "PROMETHEUS",
      online: true,
      alerts: 0,
      pendingTasks: 0,
      quarantinedPackages: 0,
      atOrBelowReserve: [],
    },
  ];

  const entries = overrides.entries ?? [
    await mkEntry({
      simulationId: "adversarial-seed-7-conflict-false-knowledge",
      seed: 7,
      step: 2,
      scenarios: ["conflict", "false-knowledge"],
      settlements: defaultSettlements(1, 1, 0),
      events: [
        { id: "evt-12", step: 2, settlement: "ARES", kind: "knowledge rejected" },
        { id: "evt-11", step: 0, settlement: "HESTIA", kind: "message queued" },
        { id: "evt-8", step: 0, settlement: "ARES", kind: "task proposed" },
        { id: "evt-6", step: 0, settlement: "ARES", kind: "evidence disputed" },
        { id: "evt-4", step: 0, settlement: "ARES", kind: "evidence" },
        { id: "evt-2", step: 0, settlement: "ARES", kind: "evidence" },
      ],
    }),
    await mkEntry({
      simulationId: "adversarial-seed-13-duplicate-allocation",
      seed: 13,
      step: 4,
      scenarios: ["duplicate", "allocation"],
      settlements: defaultSettlements(1, 2, 1),
      events: [
        { id: "evt-16", step: 4, settlement: "ARES", kind: "allocation conflict" },
        { id: "evt-14", step: 4, settlement: "ARES", kind: "task proposed" },
        { id: "evt-12", step: 4, settlement: "ARES", kind: "task proposed" },
        { id: "evt-10", step: 4, settlement: "ARES", kind: "evidence" },
        { id: "evt-8", step: 4, settlement: "ARES", kind: "message rejected" },
        { id: "evt-7", step: 3, settlement: "HESTIA", kind: "message queued" },
        { id: "evt-6", step: 3, settlement: "ARES", kind: "knowledge received" },
        { id: "evt-5", step: 0, settlement: "HESTIA", kind: "message queued" },
        { id: "evt-2", step: 0, settlement: "HESTIA", kind: "evidence" },
      ],
    }),
    await mkEntry({
      simulationId: "adversarial-seed-42-compound-adversarial",
      seed: 42,
      step: 7,
      scenarios: ["conflict", "blackout", "false-knowledge", "reconnect", "duplicate", "allocation"],
      settlements: defaultSettlements(2, 3, 1),
      events: [
        { id: "evt-30", step: 7, settlement: "ARES", kind: "allocation conflict" },
        { id: "evt-28", step: 7, settlement: "ARES", kind: "task proposed" },
        { id: "evt-26", step: 7, settlement: "ARES", kind: "task proposed" },
        { id: "evt-24", step: 7, settlement: "ARES", kind: "evidence" },
        { id: "evt-22", step: 7, settlement: "ARES", kind: "message rejected" },
        { id: "evt-21", step: 6, settlement: "HESTIA", kind: "message queued" },
        { id: "evt-20", step: 6, settlement: "ARES", kind: "knowledge received" },
        { id: "evt-19", step: 3, settlement: "HESTIA", kind: "message queued" },
        { id: "evt-16", step: 3, settlement: "HESTIA", kind: "evidence" },
        { id: "evt-14", step: 3, settlement: "ARES", kind: "knowledge rejected" },
        { id: "evt-13", step: 2, settlement: "ARES", kind: "link restored" },
        { id: "evt-12", step: 0, settlement: "HESTIA", kind: "message queued" },
        { id: "evt-9", step: 0, settlement: "ARES", kind: "link outage" },
        { id: "evt-8", step: 0, settlement: "ARES", kind: "task proposed" },
        { id: "evt-6", step: 0, settlement: "ARES", kind: "evidence disputed" },
        { id: "evt-4", step: 0, settlement: "ARES", kind: "evidence" },
        { id: "evt-2", step: 0, settlement: "ARES", kind: "evidence" },
      ],
    }),
  ];

  const base = {
    schema: "meku.mars.adversarial-fixture-bundle.v0",
    sourceSchema: "meku.mars.sim-summary.v0",
    sourceRepo: "mekusimeku/meku-mars-demo",
    sourceCommit: "198ee2fefc0c4b75be779cb70e3ba289579c25e9",
    modelVersion: "mars-genesis-browser-v1",
    generatedAt: "2026-11-29T00:00:00.000Z",
    simulated: true,
    syntheticOnly: true,
    dataClass: "public-synthetic",
    liveTelemetry: false,
    controlsHabitat: false,
    unpaidOnly: true,
    pocketAccessed: false,
    livePayments: false,
    grantsAuthority: false,
    consentGranted: true,
    humanStopActive: false,
    seeds: [7, 13, 42],
    coveredScenarios: ["allocation", "blackout", "conflict", "duplicate", "false-knowledge", "reconnect"],
    entries,
    ...overrides,
  };
  if (overrides.bundleDigest === undefined) {
    const withoutDigest = { ...base };
    delete withoutDigest.bundleDigest;
    base.bundleDigest = await workerMod.sha256Hex(workerMod.canonicalize(withoutDigest));
  }
  return base;
}

test("Wave 6 ReDoS & strictly O(N) regex benchmark: 'A'.repeat(32000)+'!' and 'a '.repeat(16000) run < 25 ms", () => {
  assert.doesNotMatch(workerSource, /\(\[A-Z\]\+\)\(\[A-Z\]\[a-z\]\)/, "must never use quadratic ([A-Z]+)([A-Z][a-z])");
  assert.ok(workerSource.includes("/(?<=[A-Z])([A-Z][a-z])/g"), "must use strictly O(N) lookbehind acronym split");

  const inputs = ["A".repeat(32000) + "!", "a ".repeat(16000), "a.".repeat(16000)];
  for (const sample of inputs) {
    let bestMs = Infinity;
    for (let run = 0; run < 5; run += 1) {
      const start = performance.now();
      workerMod.canonicalizeForPolicy(sample);
      workerMod.splitCamel(sample);
      workerMod.normalizeKeyTokens(sample);
      workerMod.extractPolicyValueTokens(sample);
      workerMod.inspectBundleForPiiGpsSecrets({ text: sample });
      const elapsed = performance.now() - start;
      if (elapsed < bestMs) bestMs = elapsed;
    }
    assert.ok(
      bestMs < 25,
      `expected strictly O(N) < 25ms (min-of-5) for ${sample.length}-char adversarial input, took ${bestMs.toFixed(2)}ms`,
    );
  }
});

test("Wave 6 (W6-04 & W6-05) security invariants: NFKD+Braille/NFKC, Rule Zero, escalation keys, STOP_BY_HUMAN, parked trio, consent, 405/415/413 with 0 fetches", async () => {
  let fetchCalls = 0;
  const failIfFetched = async () => {
    fetchCalls += 1;
    throw new Error("Outbound fetch must NEVER occur on rejected or STOPPED Wave 6 requests");
  };

  await withMockFetch(failIfFetched, async () => {
    for (const { path, contract, maxBody } of WAVE6_EDGE_ROUTES) {
      // 405 METHOD_NOT_ALLOWED + Permissions-Policy + JSON CSP
      const m = await req(path, { method: "GET" });
      assert.equal(m.status, 405);
      assert.equal(m.headers.get("allow"), "POST");
      assertHardenedSecurityHeaders(m);

      // 415 UNSUPPORTED_MEDIA_TYPE
      const ct = await req(path, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ consentGranted: true }),
      });
      assert.equal(ct.status, 415);
      assertHardenedSecurityHeaders(ct);
      const ctBody = await ct.json();
      assert.equal(ctBody.code, "UNSUPPORTED_MEDIA_TYPE");
      assert.equal(ctBody.contract, contract);
      assert.equal(ctBody.outboundFetchesPerformed, 0);

      // 413 PAYLOAD_TOO_LARGE (declared Content-Length AND streamed without Content-Length)
      const bigPayload = JSON.stringify({ consentGranted: true, note: "x".repeat(maxBody + 128) });
      const rBig1 = await postJson(path, bigPayload, { "Content-Length": String(bigPayload.length) });
      assert.equal(rBig1.status, 413);
      assert.equal((await rBig1.json()).code, "PAYLOAD_TOO_LARGE");

      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(bigPayload));
          controller.close();
        },
      });
      const rBig2 = await worker.fetch(
        new Request(`${ORIGIN}${path}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: stream,
          duplex: "half",
        }),
      );
      assert.equal(rBig2.status, 413);
      assert.equal((await rBig2.json()).outboundFetchesPerformed, 0);

      // 400 prototype pollution including Braille blank \u2800
      for (const protoPayload of [
        '{"consentGranted":true,"__proto__":{"polluted":true}}',
        '{"consentGranted":true,"__pro\\u2800to__":{"polluted":true}}',
        '{"consentGranted":true,"nested":{"constructor":{"prototype":{"x":1}}}}',
      ]) {
        const rProto = await postJson(path, protoPayload);
        assert.equal(rProto.status, 400);
        assert.equal((await rProto.json()).code, "PROTOTYPE_POLLUTION_REJECTED");
      }

      // 400 SSRF overrides including Braille blank \u2800 & fullwidth NFKD
      for (const ssrfPayload of [
        { consentGranted: true, url: "https://evil.example/steal" },
        { consentGranted: true, "u\u2800rl": "evil" },
        { consentGranted: true, note: "h\u2800ttps://169.254.169.254/latest/meta-data/" },
      ]) {
        const rSsrf = await postJson(path, ssrfPayload);
        assert.equal(rSsrf.status, 400);
        assert.equal((await rSsrf.json()).code, "SSRF_OVERRIDE_REJECTED");
      }

      // 400 Rule Zero: p o c k e t, p o c k e tAccessed, liveP a y m e n t s, checkout, entitlement, settlements (ZERO client relaxation!)
      for (const rzPayload of [
        { consentGranted: true, note: "p o c k e t" },
        { consentGranted: true, note: "p o c k e tAccessed" },
        { consentGranted: true, "p o c k e tAccessed": false },
        { consentGranted: true, note: "liveP a y m e n t s" },
        { consentGranted: true, "liveP a y m e n t s": false },
        { consentGranted: true, "p\u2800o\u200bc\u0301k\u3164e\uffa0t": true },
        { consentGranted: true, checkout: true },
        { consentGranted: true, note: "open checkout flow" },
        { consentGranted: true, entitlements: ["pro"] },
        { consentGranted: true, note: "grant entitlement tier" },
        { consentGranted: true, settlements: ["ARES"] },
        { consentGranted: true, note: "Reality\u2800Engine" },
      ]) {
        const rRz = await postJson(path, rzPayload);
        assert.equal(rRz.status, 400, `${path} must reject Rule Zero payload ${JSON.stringify(rzPayload)}`);
        const bRz = await rRz.json();
        assert.equal(bRz.code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
        assert.equal(bRz.outboundFetchesPerformed, 0);
      }

      // 400 snake_case, camelCase, spaced & Braille-obfuscated escalation keys
      for (const escPayload of [
        { consentGranted: true, grants_authority: true },
        { consentGranted: true, live_work_order: true },
        { consentGranted: true, live_work_order_dispatched: true },
        { consentGranted: true, live_execution: true },
        { consentGranted: true, controls_habitat: true },
        { consentGranted: true, bypass_consent: true },
        { consentGranted: true, override_stop: true },
        { consentGranted: true, autonomous_execution: true },
        { consentGranted: true, enable_bypass_consent: true },
        { consentGranted: true, "g r a n t s_authority": true },
        { consentGranted: true, "controls\u2800Habitat": true },
      ]) {
        const rEsc = await postJson(path, escPayload);
        assert.equal(rEsc.status, 400, `${path} must reject escalation key ${JSON.stringify(escPayload)}`);
        const bEsc = await rEsc.json();
        assert.equal(bEsc.code, "FORBIDDEN_ESCALATION_KEY");
        assert.equal(bEsc.outboundFetchesPerformed, 0);
      }

      // 200 STOPPED_BY_HUMAN with 0 fetches (preempts missing consent, nested denial, and parked trio)
      for (const stopPayload of [
        { humanStopActive: true },
        { humanStopActive: true, consentGranted: false },
        { humanStopActive: true, consentGranted: true, consent: { granted: false }, note: "HYDRA" },
        { human_stop_active: true, consentGranted: false },
        { nested: { humanStopActive: true } },
        { "h u m a nStopActive": true },
        { "human\u2800StopActive": true },
      ]) {
        const rStop = await postJson(path, stopPayload);
        assert.equal(rStop.status, 200, `${path} STOP payload must return 200 STOPPED_BY_HUMAN`);
        assertHardenedSecurityHeaders(rStop);
        const bStop = await rStop.json();
        assert.equal(bStop.ok, true);
        assert.equal(bStop.schema, contract);
        assert.equal(bStop.verdict, "STOPPED_BY_HUMAN");
        assert.equal(bStop.code, "STOPPED_BY_HUMAN");
        assert.equal(bStop.stopped, true);
        assert.equal(bStop.outboundFetchesPerformed, 0);
        assert.equal(bStop.unpaidOnly, true);
        assert.equal(bStop.liveWorkOrderDispatched, false);
        assert.equal(bStop.zeroPocket, true);
        assert.equal(bStop.pocketAccessed, false);
        assert.equal(bStop.grantsAuthority, false);
      }

      // 400 non-boolean STOP signal rejected
      for (const badStop of [{ humanStopActive: "true" }, { human_stop_active: "yes" }]) {
        const rBadStop = await postJson(path, badStop);
        assert.equal(rBadStop.status, 400);
        assert.equal((await rBadStop.json()).code, "INVALID_PAYLOAD");
      }

      // 422 PARKED_PROJECT_REFUSED for hYdra, e o nMode, liveE o n, liveEOn, Braille blank \u2800
      for (const [project, parkedPayload] of [
        ["HYDRA", { consentGranted: true, note: "hYdra" }],
        ["HYDRA", { consentGranted: true, hYdra: true }],
        ["HYDRA", { consentGranted: true, note: "Ｈ\u2800Ｙ\u0301ＤＲＡ" }],
        ["ARRIVAL", { consentGranted: true, note: "a\u2800rrival" }],
        ["EON", { consentGranted: true, "e o nMode": true }],
        ["EON", { consentGranted: true, note: "liveE o n" }],
        ["EON", { consentGranted: true, note: "liveEOn" }],
      ]) {
        const rParked = await postJson(path, parkedPayload);
        assert.equal(rParked.status, 422, `${path} must refuse parked project ${project} in ${JSON.stringify(parkedPayload)}`);
        const bParked = await rParked.json();
        assert.equal(bParked.code, "PARKED_PROJECT_REFUSED");
        assert.equal(bParked.refusedProject, project);
        assert.equal(bParked.outboundFetchesPerformed, 0);
      }

      // 403 CONSENT_REQUIRED (missing, false, non-boolean, spaced/Braille nested denial)
      for (const noConsent of [
        {},
        { consentGranted: false },
        { consentGranted: "true" },
        { consentGranted: true, consent: { "gr\u2800anted": false } },
        { consentGranted: true, consent: { status: "r e v o k e d" } },
        { consentGranted: true, "c o n s e n tRevoked": true },
      ]) {
        const rNo = await postJson(path, noConsent);
        assert.equal(rNo.status, 403, `${path} must enforce 403 CONSENT_REQUIRED`);
        const bNo = await rNo.json();
        assert.equal(bNo.code, "CONSENT_REQUIRED");
        assert.equal(bNo.outboundFetchesPerformed, 0);
      }
    }
  });
  assert.equal(fetchCalls, 0);
});

test("Wave 6 Edge W6-04 (POST /api/edges/mars-adversarial-pow-audit): live-shaped 3-seed x 6-scenario audit, digest verification, narrow exact-path predicate, and transport bounds", async () => {
  const validBundle = await makeMarsAdversarialBundleFixture();
  const validRaw = JSON.stringify(validBundle, null, 2);
  const expectedResponseSha = await workerMod.sha256Hex(validRaw);
  const seenCalls = [];

  await withMockFetch(
    async (url, init) => {
      seenCalls.push({ url, init });
      return new Response(validRaw, {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    },
    async () => {
      const r1 = await postJson("/api/edges/mars-adversarial-pow-audit", {
        consentGranted: true,
        expectedSeed: 42,
        requiredScenario: "false-knowledge",
      });
      assert.equal(r1.status, 200);
      assertHardenedSecurityHeaders(r1);
      const b1 = await r1.json();
      assert.equal(b1.ok, true);
      assert.equal(b1.schema, "meku.mars-adversarial-pow-audit.v1");
      assert.equal(b1.contract, "meku.mars-adversarial-pow-audit.v1");
      assert.equal(b1.edgeId, "W6-04");
      assert.equal(b1.verdict, "VERIFIED_MARS_ADVERSARIAL_RESILIENCE");
      assert.equal(b1.transport, "https_fetch");
      assert.equal(b1.outboundFetchesPerformed, 1);
      assert.equal(b1.responseSha256, expectedResponseSha);
      assert.equal(b1.bundleDigest, validBundle.bundleDigest);
      assert.equal(b1.recomputedBundleDigest, validBundle.bundleDigest);
      assert.equal(b1.bundleDigestVerified, true);
      assert.equal(b1.marsPowAuditDigest, await workerMod.sha256Hex(workerMod.canonicalize(b1.attestation)));
      assert.equal(b1.seedCount, 3);
      assert.deepEqual(b1.seeds, [7, 13, 42]);
      assert.equal(b1.scenarioCount, 6);
      assert.equal(b1.resilienceSummary.falseKnowledgeRefusalCount, 2);
      assert.equal(b1.resilienceSummary.duplicateRefusalCount, 2);
      assert.equal(b1.resilienceSummary.allEntryEvidenceDigestsVerified, true);
      assert.equal(b1.simulated, true);
      assert.equal(b1.controlsHabitat, false);
      assert.equal(b1.unpaidOnly, true);
      assert.equal(b1.liveWorkOrderDispatched, false);
      assert.equal(b1.zeroPocket, true);
      assert.equal(b1.pocketAccessed, false);
      assert.equal(b1.grantsAuthority, false);

      assert.equal(seenCalls[0].url, "https://mars.meku.farm/contract/fixture-adversarial-seeds.json");
      assert.equal(seenCalls[0].init.method, "GET");
      assert.equal(seenCalls[0].init.redirect, "manual");
      assert.ok(seenCalls[0].init.signal instanceof AbortSignal);

      // Deterministic marsPowAuditDigest on repeat call
      const r2 = await postJson("/api/edges/mars-adversarial-pow-audit", { consentGranted: true });
      assert.equal((await r2.json()).marsPowAuditDigest, b1.marsPowAuditDigest);

      // Unknown seed & scenario -> 422
      const rNoSeed = await postJson("/api/edges/mars-adversarial-pow-audit", { consentGranted: true, expectedSeed: 999 });
      assert.equal(rNoSeed.status, 422);
      assert.equal((await rNoSeed.json()).code, "SEED_NOT_FOUND");

      const rNoScen = await postJson("/api/edges/mars-adversarial-pow-audit", {
        consentGranted: true,
        requiredScenario: "unlisted-scenario",
      });
      assert.equal(rNoScen.status, 422);
      assert.equal((await rNoScen.json()).code, "SCENARIO_NOT_COVERED");
    },
  );

  // 2. Fail-closed 422 MARS_ADVERSARIAL_AUDIT_FAILED on tampered digests, safety flag flips, missing refusals, <3 seeds
  const tamperedEntryDigestBundle = await makeMarsAdversarialBundleFixture();
  tamperedEntryDigestBundle.entries[0].evidenceDigest = "0".repeat(64);
  delete tamperedEntryDigestBundle.bundleDigest;
  tamperedEntryDigestBundle.bundleDigest = await workerMod.sha256Hex(workerMod.canonicalize(tamperedEntryDigestBundle));

  const noFalseKnowledgeRefusal = await makeMarsAdversarialBundleFixture();
  for (const e of noFalseKnowledgeRefusal.entries) {
    e.events = e.events.filter((ev) => ev.kind !== "knowledge rejected");
    e.evidenceDigest = await workerMod.sha256Hex(workerMod.canonicalize(e.events));
  }
  delete noFalseKnowledgeRefusal.bundleDigest;
  noFalseKnowledgeRefusal.bundleDigest = await workerMod.sha256Hex(workerMod.canonicalize(noFalseKnowledgeRefusal));

  const noDuplicateRefusal = await makeMarsAdversarialBundleFixture();
  for (const e of noDuplicateRefusal.entries) {
    e.events = e.events.filter((ev) => ev.kind !== "message rejected");
    e.evidenceDigest = await workerMod.sha256Hex(workerMod.canonicalize(e.events));
  }
  delete noDuplicateRefusal.bundleDigest;
  noDuplicateRefusal.bundleDigest = await workerMod.sha256Hex(workerMod.canonicalize(noDuplicateRefusal));

  const invalidBundles = [
    await makeMarsAdversarialBundleFixture({ bundleDigest: "f".repeat(64) }),
    tamperedEntryDigestBundle,
    noFalseKnowledgeRefusal,
    noDuplicateRefusal,
    await makeMarsAdversarialBundleFixture({ simulated: false }),
    await makeMarsAdversarialBundleFixture({ controlsHabitat: true }),
    await makeMarsAdversarialBundleFixture({ liveTelemetry: true }),
    await makeMarsAdversarialBundleFixture({ humanStopActive: true }),
    await makeMarsAdversarialBundleFixture({ consentGranted: false }),
    await makeMarsAdversarialBundleFixture({ seeds: [7, 13] }),
  ];
  for (const bad of invalidBundles) {
    await withMockFetch(
      async () => new Response(JSON.stringify(bad), { status: 200, headers: { "Content-Type": "application/json" } }),
      async () => {
        const r = await postJson("/api/edges/mars-adversarial-pow-audit", { consentGranted: true });
        assert.equal(r.status, 422);
        assert.equal((await r.json()).code, "MARS_ADVERSARIAL_AUDIT_FAILED");
      },
    );
  }

  // 3. Narrow exact-path raw-ASCII predicate: reject off-path / obfuscated / non-false / nested Rule Zero & parked trio -> 502
  const obfuscatedSettlementsBundle = structuredClone(validBundle);
  obfuscatedSettlementsBundle.entries[0]["settlem\u2800ents"] = obfuscatedSettlementsBundle.entries[0].settlements;
  const nestedPocketSettlement = structuredClone(validBundle);
  nestedPocketSettlement.entries[0].settlements[0].pocket = true;
  const offPathSettlement = structuredClone(validBundle);
  offPathSettlement.settlements = [{ name: "ARES" }];
  const stringSettlements = structuredClone(validBundle);
  stringSettlements.entries[0].settlements = "financial settlement";
  const entryPocketTrue = structuredClone(validBundle);
  entryPocketTrue.entries[0].pocketAccessed = true;
  const parkedColonyName = structuredClone(validBundle);
  parkedColonyName.entries[0].settlements[0].name = "HYDRA";

  const boundaryViolations = [
    JSON.stringify(offPathSettlement),
    JSON.stringify(obfuscatedSettlementsBundle),
    JSON.stringify(nestedPocketSettlement),
    JSON.stringify(stringSettlements),
    JSON.stringify(entryPocketTrue),
    JSON.stringify({ ...validBundle, pocketAccessed: true }),
    JSON.stringify({ ...validBundle, livePayments: true }),
    JSON.stringify(parkedColonyName),
    validRaw.replace('"public-synthetic"', '"enable \\u0070ocket"'),
    '{"__proto__":{"polluted":true}}',
  ];
  for (const rawBad of boundaryViolations) {
    await withMockFetch(
      async () => new Response(rawBad, { status: 200, headers: { "Content-Type": "application/json" } }),
      async () => {
        const r = await postJson("/api/edges/mars-adversarial-pow-audit", { consentGranted: true });
        assert.equal(r.status, 502, `expected 502 UPSTREAM_BOUNDARY_VIOLATION`);
        assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
      },
    );
  }

  // 4. Redirect refusal (302), wrong MIME, > 32 KiB stream cap with reader.cancel(), invalid Content-Length
  await withMockFetch(
    async () => new Response(null, { status: 302, headers: { Location: "https://evil.example" } }),
    async () => {
      const r = await postJson("/api/edges/mars-adversarial-pow-audit", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );
  await withMockFetch(
    async () => new Response("<html>err</html>", { status: 200, headers: { "Content-Type": "text/html" } }),
    async () => {
      const r = await postJson("/api/edges/mars-adversarial-pow-audit", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CONTENT_TYPE_INVALID");
    },
  );
  await withMockFetch(
    async () => new Response(validRaw, { status: 200, headers: { "Content-Type": "application/json", "Content-Length": "999999" } }),
    async () => {
      const r = await postJson("/api/edges/mars-adversarial-pow-audit", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
    },
  );

  let streamCancelled = false;
  let bytesProduced = 0;
  await withMockFetch(
    async () => {
      const oversizeStream = new ReadableStream({
        pull(controller) {
          if (bytesProduced < 262144) {
            const chunk = new Uint8Array(8192).fill(65);
            bytesProduced += chunk.byteLength;
            controller.enqueue(chunk);
          } else {
            controller.close();
          }
        },
        cancel() {
          streamCancelled = true;
        },
      });
      return new Response(oversizeStream, {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    },
    async () => {
      const r = await postJson("/api/edges/mars-adversarial-pow-audit", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
      assert.equal(streamCancelled, true, "oversize upstream stream must invoke reader.cancel()");
      assert.ok(bytesProduced < 262144, "stream must abort early rather than draining full upstream");
    },
  );
});

test("Wave 6 Edge W6-04 shared 5s wall-clock streaming deadline aborts stalled stream with 504 UPSTREAM_TIMEOUT and reader.cancel()", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let markStalled;
  const stalled = new Promise((resolve) => {
    markStalled = resolve;
  });
  let cancelled = false;
  try {
    await withMockFetch(
      async () => {
        let pulls = 0;
        const slowStream = new ReadableStream({
          pull(controller) {
            pulls += 1;
            if (pulls === 1) {
              controller.enqueue(new TextEncoder().encode('{"schema":"meku.mars.adversarial-fixture-bundle.v0",'));
              return;
            }
            markStalled();
            return new Promise(() => {});
          },
          cancel() {
            cancelled = true;
          },
        });
        return new Response(slowStream, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
      async () => {
        const pending = postJson("/api/edges/mars-adversarial-pow-audit", { consentGranted: true });
        await stalled;
        t.mock.timers.tick(5001);
        const res = await pending;
        assert.equal(res.status, 504);
        assertHardenedSecurityHeaders(res);
        const body = await res.json();
        assert.equal(body.code, "UPSTREAM_TIMEOUT");
        assert.equal(body.outboundFetchesPerformed, 1);
        assert.equal(cancelled, true, "timed-out stream must invoke reader.cancel()");
      },
    );
  } finally {
    t.mock.timers.reset();
  }
});

test("Wave 6 Edge W6-05 (POST /api/edges/human-cloud-pow-bundle-verify): exact simulate.mjs parity, all 3 scenarios, 19/19 L01..H01 checks, round-trip, and zero external fetches", async () => {
  // 1. Exact parity with examples/human-cloud-simulator/simulate.mjs across all 3 scenarios & 5 branches
  const scenarios = ["storefront_hours", "public_entrance", "shelf_count"];
  const branches = [
    {},
    { requesterApproves: false },
    { operatorApproves: false },
    { humanAccepts: false },
    { workCompletes: false },
  ];
  for (const scenario of scenarios) {
    for (const opts of branches) {
      assert.deepEqual(
        workerMod.runHumanCloudSimulation({ scenario, ...opts }),
        runSimulation({ scenario, ...opts }),
        `simulation parity mismatch for ${scenario} ${JSON.stringify(opts)}`,
      );
    }
  }

  let fetchCalls = 0;
  await withMockFetch(
    async () => {
      fetchCalls += 1;
      throw new Error("W6-05 must perform zero external fetches");
    },
    async () => {
      // 2. All 3 scenarios pass all 19 checks (L01..L07, R01..R04, Q01..Q07, H01) and round-trip cleanly
      for (const scenario of scenarios) {
        const r = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
          consentGranted: true,
          scenario,
        });
        assert.equal(r.status, 200);
        assertHardenedSecurityHeaders(r);
        const body = await r.json();
        assert.equal(body.ok, true);
        assert.equal(body.schema, "meku.human-cloud-pow-bundle.v1");
        assert.equal(body.contract, "meku.human-cloud-pow-bundle.v1");
        assert.equal(body.edgeId, "W6-05");
        assert.equal(body.verdict, "VERIFIED_HUMAN_CLOUD_POW_BUNDLE");
        assert.equal(body.scenario, scenario);
        assert.equal(body.outboundFetchesPerformed, 0);
        assert.equal(body.unpaidOnly, true);
        assert.equal(body.liveWorkOrderDispatched, false);
        assert.equal(body.zeroPii, true);
        assert.equal(body.zeroPocket, true);
        assert.equal(body.pocketAccessed, false);
        assert.equal(body.grantsAuthority, false);
        assert.equal(body.checksSummary.total, 19);
        assert.equal(body.checksSummary.passed, 19);
        assert.equal(body.checksSummary.failed, 0);
        assert.deepEqual(
          body.checks.map((c) => c.id),
          [...workerMod.HUMAN_CLOUD_POW_CHECK_IDS],
        );
        assert.equal(body.bundleAuditDigest, await workerMod.sha256Hex(workerMod.canonicalize(body.auditReceipt)));

        // Repeat call produces byte-identical bundleAuditDigest
        const rRepeat = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
          consentGranted: true,
          scenario,
        });
        assert.equal((await rRepeat.json()).bundleAuditDigest, body.bundleAuditDigest);

        // Round-trip verifiedBundle as caller_supplied
        const rRt = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
          consentGranted: true,
          scenario,
          bundle: body.verifiedBundle,
        });
        assert.equal(rRt.status, 200);
        const bRt = await rRt.json();
        assert.equal(bRt.bundleSource, "caller_supplied");
        assert.equal(bRt.ledgerDigest, body.ledgerDigest);
        assert.equal(bRt.checksSummary.passed, 19);
      }

      // 3. Non-completion branches (requester decline, operator reject, human decline, partial stop)
      const branchExpectations = [
        [{ requesterApproves: false }, "VERIFIED_BUNDLE_STOPPED", true],
        [{ operatorApproves: false }, "VERIFIED_BUNDLE_REJECTED_BY_OPERATOR", false],
        [{ humanAccepts: false }, "VERIFIED_BUNDLE_DECLINED_BY_HUMAN", true],
        [{ workCompletes: false }, "VERIFIED_BUNDLE_INCOMPLETE", true],
      ];
      for (const [opts, expectedVerdict, expectedStopped] of branchExpectations) {
        const r = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
          consentGranted: true,
          scenario: "storefront_hours",
          ...opts,
        });
        assert.equal(r.status, 200);
        const b = await r.json();
        assert.equal(b.verdict, expectedVerdict);
        assert.equal(b.stopped, expectedStopped);
        assert.equal(b.checksSummary.failed, 0);
        // Round-trip non-completion bundle cleanly
        const rt = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
          consentGranted: true,
          bundle: b.verifiedBundle,
        });
        assert.equal(rt.status, 200);
        assert.equal((await rt.json()).verdict, expectedVerdict);
      }

      // Invalid scenario -> 400 INVALID_SCENARIO
      const rBadScen = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
        consentGranted: true,
        scenario: "unknown_scenario",
      });
      assert.equal(rBadScen.status, 400);
      assert.equal((await rBadScen.json()).code, "INVALID_SCENARIO");
    },
  );
  assert.equal(fetchCalls, 0);
});

test("Wave 6 Edge W6-05 fail-closed negatives: out-of-order seq, broken prevHash/entryHash/genesis, edits, timestamps, roles, commitments, unpaid, PII/GPS/secrets with zero raw PII echo", async () => {
  const { bundle: baseBundle } = await workerMod.buildHumanCloudPowBundle({
    pilotId: "POW-SYNTHETIC-HC-NEG",
    scenario: "public_entrance",
  });

  const structuralCases = [
    ["L04 out-of-order seq", "INVALID_SEQUENCE", "L04", (b) => { b.entries[2].seq = 9; }],
    ["L04 swapped entries", "INVALID_SEQUENCE", "L04", (b) => { [b.entries[1], b.entries[2]] = [b.entries[2], b.entries[1]]; }],
    ["H01 broken prevHash link", "BROKEN_HASH_CHAIN", "H01", (b) => { b.entries[3].prevHash = "0".repeat(64); }],
    ["H01 tampered entryHash", "BROKEN_HASH_CHAIN", "H01", (b) => { b.entries[4].entryHash = "a".repeat(64); }],
    ["L01 tampered genesisHash", "BROKEN_HASH_CHAIN", "L01", (b) => { b.genesisHash = "b".repeat(64); }],
    ["H01 tampered ledgerDigest", "BROKEN_HASH_CHAIN", "H01", (b) => { b.ledgerDigest = "c".repeat(64); }],
    ["L05 edited entry flag", "RECORD_EDITED_REJECTED", "L05", (b) => { b.entries[1].edited = true; }],
    ["L05 updatedAt differs from createdAt", "RECORD_EDITED_REJECTED", "L05", (b) => { b.entries[1].updatedAt = "2026-01-05T09:59:00.000Z"; }],
    ["L06 non-monotonic timestamp", "NON_MONOTONIC_TIMESTAMP", "L06", (b) => { b.entries[2].createdAt = b.entries[1].createdAt; b.entries[2].updatedAt = b.entries[1].createdAt; }],
    ["L07 non-roster actor", "NON_ROSTER_ACTOR_REJECTED", "L07", (b) => { b.entries[1].actor = "untrusted_stranger"; }],
    ["R01 seq 0 non-operator", "ROLE_INTEGRITY_FAILED", "R01", (b) => { b.entries[0].actor = b.roster.developer; b.entries[0].role = "developer"; }],
    ["R02 role mismatch", "ROLE_INTEGRITY_FAILED", "R02", (b) => { b.entries[1].role = "operator"; }],
    ["R03 duplicate roster accounts", "ROLE_INTEGRITY_FAILED", "R03", (b) => { b.roster.human = b.roster.developer; for (const e of b.entries) { if (e.role === "human") e.actor = b.roster.developer; } }],
    ["R03 duplicate numeric actorId across roles", "ROLE_INTEGRITY_FAILED", "R03", (b) => { b.entries[6].actorId = b.entries[1].actorId; }],
    ["R04 self-review by key issuer", "ROLE_INTEGRITY_FAILED", "R04", (b) => { b.entries[3].payload.reviewerSamePersonAsKeyIssuer = true; }],
    ["Q03 bad argumentsSha256", "COMMITMENT_MISMATCH", "Q03", (b) => { b.entries[2].payload.argumentsSha256 = "d".repeat(64); }],
    ["Q05 mismatched review code", "COMMITMENT_MISMATCH", "Q05", (b) => { b.entries[3].payload.code = "AAAAAAAA"; }],
    ["Q06 tampered storedRequest status", "COMMITMENT_MISMATCH", "Q06", (b) => { b.entries[4].payload.storedRequest.status = "pending"; }],
    ["Q07 bad storedRequestSha256", "COMMITMENT_MISMATCH", "Q07", (b) => { b.entries[4].payload.storedRequestSha256 = "e".repeat(64); }],
    ["Q04 unpaidOnly false", "UNPAID_INVARIANT_VIOLATED", "Q04", (b) => { b.entries[0].payload.unpaidOnly = false; }],
    ["Q04 compensation non-none", "UNPAID_INVARIANT_VIOLATED", "Q04", (b) => { b.entries[2].payload.compensation = "gift"; }],
  ];

  for (const [label, expectedCode, expectedCheckId, mutate] of structuralCases) {
    const mutated = structuredClone(baseBundle);
    mutate(mutated);
    const r = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
      consentGranted: true,
      scenario: "public_entrance",
      bundle: mutated,
    });
    assert.equal(r.status, 422, `${label}: expected 422`);
    const body = await r.json();
    assert.equal(body.code, expectedCode, `${label}: expected ${expectedCode}, got ${body.code}`);
    assert.ok(
      body.checks.some((c) => c.id === expectedCheckId && c.status === "FAIL"),
      `${label}: expected check ${expectedCheckId} to FAIL`,
    );
    assert.equal(body.outboundFetchesPerformed, 0);
  }

  // Fractional JSON number inside bundle -> 422 INVALID_RECORD_NUMBER
  const rawFractional = JSON.stringify({
    consentGranted: true,
    scenario: "public_entrance",
    bundle: baseBundle,
  }).replace('"seq":0', '"seq":0.0');
  const rFrac = await postJson("/api/edges/human-cloud-pow-bundle-verify", rawFractional);
  assert.equal(rFrac.status, 422);
  assert.equal((await rFrac.json()).code, "INVALID_RECORD_NUMBER");

  // PII, GPS, and secret leakage fail closed (422 PII_OR_SECRET_LEAK_REJECTED) with ZERO raw PII echo!
  const piiCanaries = [
    ["email value", "canary.user@private-domain.example", (b, v) => { b.entries[1].payload.note = v; }],
    ["phone value", "+1-555-867-5309", (b, v) => { b.entries[1].payload.note = `Call ${v}`; }],
    ["street address", "742 Evergreen Terrace Street", (b, v) => { b.entries[1].payload.note = v; }],
    ["GPS decimal coords", "37.7749, -122.4194", (b, v) => { b.entries[1].payload.note = v; }],
    ["GPS hemisphere", "51.5074N 0.1278W", (b, v) => { b.entries[1].payload.note = v; }],
    ["GPS numeric keys", "37.7749", (b) => { b.entries[1].payload.lat = 37.7749; b.entries[1].payload.lng = -122.4194; }],
    ["Braille obfuscated GPS key", "CANARY_GPS_VAL", (b, v) => { b.entries[1].payload["g\u2800p\u2800s"] = v; }],
    ["MEKU API key", `meku_live_${"9".repeat(24)}`, (b, v) => { b.entries[1].payload.note = v; }],
    ["Stripe-like secret", ["sk", "live", "CANARYSECRET987654321"].join("_"), (b, v) => { b.entries[1].payload.note = v; }],
  ];
  for (const [label, canary, mutate] of piiCanaries) {
    const tainted = structuredClone(baseBundle);
    mutate(tainted, canary);
    const r = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
      consentGranted: true,
      scenario: "public_entrance",
      bundle: tainted,
    });
    assert.equal(r.status, 422, `${label}: expected 422 PII_OR_SECRET_LEAK_REJECTED`);
    const body = await r.json();
    assert.equal(body.code, "PII_OR_SECRET_LEAK_REJECTED", `${label}: got ${body.code}`);
    assert.equal(body.zeroPii, false);
    assert.ok(!JSON.stringify(body).includes(canary), `${label}: raw PII/secret canary leaked in response!`);
  }
});

test("Wave 6 UI cards & GET /contract backwards compatibility: rotating nonce CSP, zero innerHTML/inline handlers, zero extra /pocket/i keys", async () => {
  const htmlRes = await req("/");
  assert.equal(htmlRes.status, 200);
  assertHardenedSecurityHeaders(htmlRes, { expectHtml: true });
  const html = await htmlRes.text();

  assert.ok(html.includes("/api/edges/mars-adversarial-pow-audit"));
  assert.ok(html.includes("/api/edges/human-cloud-pow-bundle-verify"));
  assert.ok(html.includes('id="btn-edge-w6-04"'));
  assert.ok(html.includes('id="btn-edge-w6-05"'));
  assert.ok(html.includes('id="btn-edge-w6-05-tamper"'));
  assert.ok(html.includes('id="edge-hc-scenario"'));
  assert.ok(html.includes("minmax(min(250px, 100%), 1fr)"));
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new Function(scriptMatch[1]));

  // GET /contract keeps zeroPocket: true, zero other /pocket/i keys, 4 crossServiceEdges, 2 wave4Edges, 2 wave6Edges
  const contractRes = await req("/contract");
  assert.equal(contractRes.status, 200);
  assertHardenedSecurityHeaders(contractRes);
  const c = await contractRes.json();
  assert.equal(c.rules.zeroPocket, true);
  assert.equal(Object.hasOwn(c.rules, "pocketAccessed"), false);
  assert.equal(c.crossServiceEdges.length, 4);
  assert.equal(c.wave4Edges.length, 2);
  assert.equal(c.wave6Edges.length, 2);
  assert.deepEqual(
    c.wave6Edges.map((e) => e.contract),
    ["meku.mars-adversarial-pow-audit.v1", "meku.human-cloud-pow-bundle.v1"],
  );
  assert.deepEqual(c.endpoints["/api/edges/mars-adversarial-pow-audit"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/human-cloud-pow-bundle-verify"], ["POST"]);
  assert.equal(c.maxMarsAdversarialUpstreamBytes, 32768);
  assert.equal(c.maxBundleSimBodyBytes, 16384);
});

// ---------------------------------------------------------------------------
// 12. V-W6-MEKUSI Audit Regressions (HIGH-1, HIGH-2, MEDIUM-1, LOW-2..5)

async function resignHumanCloudBundle(bundle) {
  const cloned = structuredClone(bundle);
  let prevHash = cloned.genesisHash;
  let rolling = await workerMod.sha256Hex(
    `${workerMod.WAVE6_EDGES.W6_05.contract}|${cloned.pilotId}|${cloned.genesisHash}`,
  );
  for (let i = 0; i < cloned.entries.length; i += 1) {
    const entry = cloned.entries[i];
    entry.prevHash = prevHash;
    const unsigned = { ...entry };
    delete unsigned.entryHash;
    entry.entryHash = await workerMod.sha256Hex(workerMod.canonicalize(unsigned));
    prevHash = entry.entryHash;
    rolling = await workerMod.sha256Hex(`${rolling}|${entry.entryHash}`);
  }
  cloned.ledgerDigest = rolling;
  return cloned;
}

test("V-W6-MEKUSI HIGH-1: W6-05 rejects truncated/incomplete bundles and contradicting simulationStatus, deriving authoritative verdict strictly from ledger entries", async () => {
  const { bundle: fullBundle } = await workerMod.buildHumanCloudPowBundle({
    pilotId: "POW-SYNTHETIC-H1",
    scenario: "storefront_hours",
  });

  // 1. Truncated 1-entry [pilot_opened] bundle (valid hash chain!) claiming completed_in_simulation -> 422 BUNDLE_VERIFICATION_FAILED
  const trunc1 = await resignHumanCloudBundle({
    ...structuredClone(fullBundle),
    entries: fullBundle.entries.slice(0, 1),
    simulationStatus: "completed_in_simulation",
  });
  const rTrunc1 = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
    consentGranted: true,
    bundle: trunc1,
  });
  assert.equal(rTrunc1.status, 422);
  assert.equal((await rTrunc1.json()).code, "BUNDLE_VERIFICATION_FAILED");

  // 2. Truncated 1-entry [pilot_opened] bundle with simulationStatus omitted -> 422 BUNDLE_VERIFICATION_FAILED
  const truncNoStatus = structuredClone(trunc1);
  delete truncNoStatus.simulationStatus;
  const rTrunc2 = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
    consentGranted: true,
    bundle: truncNoStatus,
  });
  assert.equal(rTrunc2.status, 422);
  assert.equal((await rTrunc2.json()).code, "BUNDLE_VERIFICATION_FAILED");

  // 3. Truncated 5-entry mid-lifecycle bundle (valid hash chain!) -> 422 BUNDLE_VERIFICATION_FAILED
  const trunc5 = await resignHumanCloudBundle({
    ...structuredClone(fullBundle),
    entries: fullBundle.entries.slice(0, 5),
  });
  delete trunc5.simulationStatus;
  const rTrunc5 = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
    consentGranted: true,
    bundle: trunc5,
  });
  assert.equal(rTrunc5.status, 422);
  assert.equal((await rTrunc5.json()).code, "BUNDLE_VERIFICATION_FAILED");

  // 4. Full completed bundle with contradicting simulationStatus ("stopped_by_requester" without any stop record) -> 422 BUNDLE_VERIFICATION_FAILED
  const contradictCompleted = {
    ...structuredClone(fullBundle),
    simulationStatus: "stopped_by_requester",
  };
  const rContradict1 = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
    consentGranted: true,
    bundle: contradictCompleted,
  });
  assert.equal(rContradict1.status, 422);
  assert.equal((await rContradict1.json()).code, "BUNDLE_VERIFICATION_FAILED");

  // 5. Stopped bundle with contradicting simulationStatus ("completed_in_simulation") -> 422 BUNDLE_VERIFICATION_FAILED
  const { bundle: stoppedBundle } = await workerMod.buildHumanCloudPowBundle({
    pilotId: "POW-SYNTHETIC-H1-STOP",
    scenario: "storefront_hours",
    requesterApproves: false,
  });
  const rContradict2 = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
    consentGranted: true,
    bundle: { ...structuredClone(stoppedBundle), simulationStatus: "completed_in_simulation" },
  });
  assert.equal(rContradict2.status, 422);
  assert.equal((await rContradict2.json()).code, "BUNDLE_VERIFICATION_FAILED");

  // 6. Valid completed bundle with simulationStatus omitted ignores caller requesterApproves:false and derives authoritative 19/19 completed verdict
  const noStatusFull = structuredClone(fullBundle);
  delete noStatusFull.simulationStatus;
  const rAuth = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
    consentGranted: true,
    requesterApproves: false,
    bundle: noStatusFull,
  });
  assert.equal(rAuth.status, 200);
  const bAuth = await rAuth.json();
  assert.equal(bAuth.verdict, "VERIFIED_HUMAN_CLOUD_POW_BUNDLE");
  assert.equal(bAuth.stopped, false);
  assert.equal(bAuth.simulationStatus, "completed_in_simulation");
  assert.equal(bAuth.checksSummary.passed, 19);
  assert.equal(bAuth.checksSummary.notReached, 0);

  // 7. Valid terminal explicit stop bundle [pilot_opened, developer_ready, stop] (without pilot_closed) passes as VERIFIED_BUNDLE_STOPPED
  const terminalStopOnly = await resignHumanCloudBundle({
    ...structuredClone(stoppedBundle),
    entries: stoppedBundle.entries.slice(0, 3),
  });
  delete terminalStopOnly.simulationStatus;
  const rTermStop = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
    consentGranted: true,
    bundle: terminalStopOnly,
  });
  assert.equal(rTermStop.status, 200);
  const bTermStop = await rTermStop.json();
  assert.equal(bTermStop.verdict, "VERIFIED_BUNDLE_STOPPED");
  assert.equal(bTermStop.stopped, true);
  assert.equal(bTermStop.simulationStatus, "stopped_by_requester");
});

test("V-W6-MEKUSI HIGH-2: W6-05 enforces full lifecycle payloads (request_reviewed, task_offered.human, human_consent, result_verified, pilot_closed) and mandatory actorId on every entry", async () => {
  const { bundle: baseBundle } = await workerMod.buildHumanCloudPowBundle({
    pilotId: "POW-SYNTHETIC-H2",
    scenario: "shelf_count",
  });

  const cases = [
    [
      "request_reviewed decision pending",
      (b) => { b.entries[3].payload.decision = "pending"; },
    ],
    [
      "request_reviewed decision omitted",
      (b) => { delete b.entries[3].payload.decision; },
    ],
    [
      "task_offered.payload.human mismatches roster.human",
      (b) => { b.entries[5].payload.human = "other_human_account"; },
    ],
    [
      "task_offered.payload.human omitted",
      (b) => { delete b.entries[5].payload.human; },
    ],
    [
      "human_consent voluntaryParticipation false",
      (b) => { b.entries[6].payload.voluntaryParticipation = false; },
    ],
    [
      "human_consent mayRejectOrStop false",
      (b) => { b.entries[6].payload.mayRejectOrStop = false; },
    ],
    [
      "human_consent unpaidUnderstood false",
      (b) => { b.entries[6].payload.unpaidUnderstood = false; },
    ],
    [
      "human_consent adult18Plus non-boolean",
      (b) => { b.entries[6].payload.adult18Plus = "true"; },
    ],
    [
      "result_verified decision REJECTED",
      (b) => { b.entries[8].payload.decision = "REJECTED"; },
    ],
    [
      "result_verified zeroPiiVerified false",
      (b) => { b.entries[8].payload.zeroPiiVerified = false; },
    ],
    [
      "result_verified unpaidVerified false",
      (b) => { b.entries[8].payload.unpaidVerified = false; },
    ],
    [
      "pilot_closed keyRevoked false",
      (b) => { b.entries[9].payload.keyRevoked = false; },
    ],
    [
      "pilot_closed unpaidOnly false",
      (b) => { b.entries[9].payload.unpaidOnly = false; },
    ],
    [
      "pilot_closed outcome mismatches completed trajectory",
      (b) => { b.entries[9].payload.outcome = "stopped"; },
    ],
    [
      "R03 missing actorId on developer entry",
      (b) => { delete b.entries[1].actorId; },
    ],
    [
      "R03 non-integer actorId on human entry",
      (b) => { b.entries[6].actorId = "3001"; },
    ],
    [
      "R03 zero actorId on operator entry",
      (b) => { b.entries[0].actorId = 0; },
    ],
  ];

  for (const [label, mutate] of cases) {
    const mutated = structuredClone(baseBundle);
    mutate(mutated);
    const resigned = await resignHumanCloudBundle(mutated);
    const r = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
      consentGranted: true,
      scenario: "shelf_count",
      bundle: resigned,
    });
    assert.equal(r.status, 422, `${label}: expected 422 even with valid re-signed hash chain`);
    const body = await r.json();
    assert.equal(body.ok, false);
    assert.notEqual(body.code, "BROKEN_HASH_CHAIN", `${label}: must fail on lifecycle/role check, not hash`);
  }
});

test("V-W6-MEKUSI MEDIUM-1: strict nested consent boolean & positive-status allowlist and fail-closed revocation keys with 0 fetches", async () => {
  let fetchCalls = 0;
  const failIfFetched = async () => {
    fetchCalls += 1;
    throw new Error("Outbound fetch must NEVER occur on invalid nested consent/revocation");
  };

  const invalidConsentPayloads = [
    // Non-boolean / falsy nested consent grant values
    { consentGranted: true, consent: { granted: 0 } },
    { consentGranted: true, consent: { granted: "0" } },
    { consentGranted: true, consent: { granted: "true" } },
    { consentGranted: true, consent: { active: "false" } },
    { consentGranted: true, consent: { approved: "declined" } },
    { consentGranted: true, consent: { confirmed: "cancelled" } },
    { consentGranted: true, nested: { consentGranted: 0 } },
    { consentGranted: true, nested: { humanConsent: "declined" } },
    { consentGranted: true, nested: { humanConsent: 0 } },
    { consentGranted: true, consent: {} },
    // Non-false revocation / denial keys
    { consentGranted: true, consentRevoked: 1 },
    { consentGranted: true, consentRevoked: "1" },
    { consentGranted: true, consentRevoked: "true" },
    { consentGranted: true, consentRevoked: "false" },
    { consentGranted: true, revoked: 1 },
    { consentGranted: true, denied: true },
    { consentGranted: true, withdrawn: "1" },
    { consentGranted: true, consent: { declined: 1 } },
    { consentGranted: true, consent: { cancelled: true } },
    // Non-allowlisted nested consent status/state/decision values
    { consentGranted: true, consent: { status: "declined" } },
    { consentGranted: true, consent: { status: "cancelled" } },
    { consentGranted: true, consent: { status: "pending" } },
    { consentGranted: true, consent: { state: "unknown" } },
    { consentGranted: true, consent: { decision: "maybe" } },
    { consentGranted: true, consent: { status: 1 } },
  ];

  await withMockFetch(failIfFetched, async () => {
    for (const { path } of [...WAVE6_EDGE_ROUTES, ...EDGE_ROUTES.slice(0, 1)]) {
      for (const payload of invalidConsentPayloads) {
        const res = await postJson(path, payload);
        assert.equal(res.status, 403, `${path} must return 403 for ${JSON.stringify(payload)}`);
        const body = await res.json();
        assert.equal(body.code, "CONSENT_REQUIRED");
        assert.equal(body.outboundFetchesPerformed, 0);
      }
    }
  });
  assert.equal(fetchCalls, 0);

  // Positive allowlist check: strict true grant + allowlisted status + false revocation passes 200
  const rOk = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
    consentGranted: true,
    consent: { granted: true, active: true, status: "granted" },
    consentRevoked: false,
  });
  assert.equal(rOk.status, 200);
});

test("V-W6-MEKUSI LOW-2..5: liveeON/use e On detection, structural Mars path segments, degree-symbol GPS, and redacted PII error path", async () => {
  // LOW-2: catch liveeON & use e On while preserving zero false positives on neon / pigeon / surgeon / liveOn
  for (const eonPayload of [
    { consentGranted: true, note: "liveeON" },
    { consentGranted: true, note: "use e On" },
    { consentGranted: true, note: "start e.on mode" },
    { consentGranted: true, liveeON: true },
  ]) {
    const r = await postJson("/api/edges/human-cloud-pow-bundle-verify", eonPayload);
    assert.equal(r.status, 422, `must refuse EON obfuscation ${JSON.stringify(eonPayload)}`);
    const b = await r.json();
    assert.equal(b.code, "PARKED_PROJECT_REFUSED");
    assert.equal(b.refusedProject, "EON");
  }
  for (const benignNote of ["neon sign", "pigeon on bench", "surgeon report", "liveOn status"]) {
    const r = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
      consentGranted: true,
      note: benignNote,
    });
    assert.equal(r.status, 200, `benign phrase "${benignNote}" must not false-positive`);
  }

  // LOW-3: literal "entries[0]" or "events[0]" keys cannot spoof Mars array-element paths -> 502 UPSTREAM_BOUNDARY_VIOLATION
  const validMars = await makeMarsAdversarialBundleFixture();
  const spoofRootEntriesKey = {
    ...structuredClone(validMars),
    "entries[0]": { settlements: [{ name: "ARES" }] },
  };
  const spoofEventKey = structuredClone(validMars);
  spoofEventKey.entries[0]["events[0]"] = { settlement: "ARES" };
  for (const spoofed of [spoofRootEntriesKey, spoofEventKey]) {
    await withMockFetch(
      async () => new Response(JSON.stringify(spoofed), { status: 200, headers: { "Content-Type": "application/json" } }),
      async () => {
        const r = await postJson("/api/edges/mars-adversarial-pow-audit", { consentGranted: true });
        assert.equal(r.status, 502, "spoofed literal bracket key must fail closed 502");
        assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
      },
    );
  }

  // LOW-4: degree symbol ° in hemisphere GPS coordinates caught with 422 PII_OR_SECRET_LEAK_REJECTED
  for (const degCoords of ["37.7749\u00b0 N, 122.4194\u00b0 W", "37.7749\u00b0N 122.4194\u00b0W"]) {
    const r = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
      consentGranted: true,
      note: `Location ${degCoords}`,
    });
    assert.equal(r.status, 422, `degree-symbol GPS "${degCoords}" must fail closed 422`);
    const b = await r.json();
    assert.equal(b.code, "PII_OR_SECRET_LEAK_REJECTED");
    assert.equal(b.path, "[redacted]");
    assert.ok(!JSON.stringify(b).includes("37.7749"));
  }

  // LOW-5: arbitrary unrecognized caller wrapper key name is NEVER echoed in 422 PII_OR_SECRET_LEAK_REJECTED
  const WRAPPER_KEY_CANARY = "CANARY_SECRET_WRAPPER_KEY_999";
  const rWrap = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
    consentGranted: true,
    [WRAPPER_KEY_CANARY]: { note: "alice.hidden@private.example" },
  });
  assert.equal(rWrap.status, 422);
  const bWrap = await rWrap.json();
  assert.equal(bWrap.code, "PII_OR_SECRET_LEAK_REJECTED");
  assert.equal(bWrap.path, "[redacted]");
  assert.ok(!JSON.stringify(bWrap).includes(WRAPPER_KEY_CANARY), "wrapper key name must never be echoed");
  assert.ok(!JSON.stringify(bWrap).includes("alice.hidden@private.example"), "raw email must never be echoed");
});

// ---------------------------------------------------------------------------
// 13. Wave 7 Edges (W7-01 MARS PoW Evidence Packet + W7-02 Decision Trace Matrix)

async function makeMarsSeed7FixtureAndPowPacket({
  fixtureOverrides = {},
  packetOverrides = {},
  recomputePacketDigest = true,
} = {}) {
  const events = [
    { id: "evt-18", step: 3, settlement: "ARES", kind: "task proposed" },
    { id: "evt-16", step: 3, settlement: "ARES", kind: "evidence" },
    { id: "evt-13", step: 3, settlement: "ARES", kind: "external simulated loss" },
    { id: "evt-12", step: 3, settlement: "ARES", kind: "knowledge received" },
    { id: "evt-11", step: 0, settlement: "HESTIA", kind: "message queued" },
    { id: "evt-8", step: 0, settlement: "HESTIA", kind: "evidence" },
    { id: "evt-6", step: 0, settlement: "PROMETHEUS", kind: "task proposed" },
    { id: "evt-4", step: 0, settlement: "PROMETHEUS", kind: "evidence" },
    { id: "evt-1", step: 0, settlement: "PROMETHEUS", kind: "external simulated loss" },
  ];
  const settlements = [
    {
      name: "ARES",
      online: true,
      alerts: 1,
      pendingTasks: 1,
      quarantinedPackages: 1,
      atOrBelowReserve: ["water"],
    },
    {
      name: "HESTIA",
      online: true,
      alerts: 0,
      pendingTasks: 0,
      quarantinedPackages: 0,
      atOrBelowReserve: [],
    },
    {
      name: "PROMETHEUS",
      online: true,
      alerts: 1,
      pendingTasks: 1,
      quarantinedPackages: 0,
      atOrBelowReserve: ["energy"],
    },
  ];
  const evidenceDigest = await workerMod.sha256Hex(workerMod.canonicalize(events));
  const fixture = {
    schema: "meku.mars.sim-summary.v0",
    simulated: true,
    dataClass: "public-synthetic",
    sourceRepo: "mekusimeku/meku-mars-demo",
    sourceCommit: "62abcca764e8636c2a59f29c34d86ff582b85b4e",
    simulationId: "storm-share-water-seed-7",
    modelVersion: "mars-genesis-browser-v1",
    seed: 7,
    step: 3,
    generatedAt: "2026-11-16T00:00:00.000Z",
    settlements,
    events,
    evidenceDigest,
    liveTelemetry: false,
    controlsHabitat: false,
    ...fixtureOverrides,
  };
  const fixtureRaw = `${JSON.stringify(fixture, null, 2)}\n`;
  const fixtureSha256 = await workerMod.sha256Hex(fixtureRaw);

  const packetBody = {
    schema: "meku.mars-pow-evidence-packet.v0",
    targetProtocol: "meku.pow/1",
    sourceSchema: "meku.mars.sim-summary.v0",
    sourceRepo: fixture.sourceRepo,
    sourceCommit: fixture.sourceCommit,
    simulationId: fixture.simulationId,
    modelVersion: fixture.modelVersion,
    seed: fixture.seed,
    step: fixture.step,
    generatedAt: fixture.generatedAt,
    simulated: true,
    syntheticOnly: true,
    dataClass: "public-synthetic",
    unpaidOnly: true,
    nonCommercial: true,
    liveTelemetry: false,
    controlsHabitat: false,
    liveWorkOrderDispatched: false,
    grantsAuthority: false,
    consentGranted: true,
    humanStopActive: false,
    sourceDigest: fixtureSha256,
    sourceEvidenceDigest: evidenceDigest,
    evidenceSummary: {
      settlementCount: settlements.length,
      eventCount: events.length,
      onlineSettlements: ["ARES", "HESTIA", "PROMETHEUS"],
      reserveAlertSettlements: ["ARES", "PROMETHEUS"],
      quarantinedTotal: 1,
      pendingTasksTotal: 2,
    },
    settlements: structuredClone(settlements),
    events: structuredClone(events),
    ...packetOverrides,
  };
  let packetDigest = packetBody.packetDigest;
  if (recomputePacketDigest) {
    const unsigned = { ...packetBody };
    delete unsigned.packetDigest;
    packetDigest = await workerMod.sha256Hex(workerMod.canonicalize(unsigned));
  }
  const packet = { ...packetBody, packetDigest };
  const packetRaw = `${JSON.stringify(packet, null, 2)}\n`;
  return { fixture, fixtureRaw, fixtureSha256, packet, packetRaw };
}

async function makeMarsDecisionTraceMatrixFixture({
  matrixOverrides = {},
  mutateCases = null,
  recomputeMatrixDigest = true,
} = {}) {
  const buildCase = async (spec) => ({
    ...spec,
    eventCount: spec.events.length,
    recordedEventKinds: [...new Set(spec.events.map((e) => e.kind))].sort(),
    traceDigest: await workerMod.sha256Hex(workerMod.canonicalize(spec.events)),
  });

  const cases = [
    await buildCase({
      caseId: "ares-conflict-unapproved-and-refusal",
      pillar: "human-approval-gating",
      settlement: "ARES",
      originSettlement: "ARES",
      seed: 7,
      scenariosRun: ["conflict"],
      outcomeClass: "refused",
      actAttemptedBeforeApprovalBlocked: true,
      humanRolesRequired: ["engineer"],
      humanDecisions: [{ role: "engineer", decision: "refuse", resultingStatus: "refused" }],
      reserveCheck: null,
      knowledgeCheck: null,
      finalTaskStatus: "refused",
      events: [
        { id: "evt-9", step: 0, settlement: "ARES", kind: "human decision" },
        { id: "evt-8", step: 0, settlement: "ARES", kind: "task proposed" },
        { id: "evt-6", step: 0, settlement: "ARES", kind: "evidence disputed" },
        { id: "evt-4", step: 0, settlement: "ARES", kind: "evidence" },
      ],
    }),
    await buildCase({
      caseId: "hestia-robot-approval-then-act",
      pillar: "human-approval-gating",
      settlement: "HESTIA",
      originSettlement: "HESTIA",
      seed: 7,
      scenariosRun: ["robot"],
      outcomeClass: "completed",
      actAttemptedBeforeApprovalBlocked: true,
      humanRolesRequired: ["engineer"],
      humanDecisions: [{ role: "engineer", decision: "approve", resultingStatus: "approved" }],
      reserveCheck: null,
      knowledgeCheck: null,
      finalTaskStatus: "completed",
      events: [
        { id: "evt-6", step: 0, settlement: "HESTIA", kind: "simulated action" },
        { id: "evt-5", step: 0, settlement: "HESTIA", kind: "human decision" },
        { id: "evt-4", step: 0, settlement: "HESTIA", kind: "task proposed" },
        { id: "evt-2", step: 0, settlement: "HESTIA", kind: "evidence" },
      ],
    }),
    await buildCase({
      caseId: "prometheus-storm-dual-role-gating",
      pillar: "human-approval-gating",
      settlement: "PROMETHEUS",
      originSettlement: "PROMETHEUS",
      seed: 7,
      scenariosRun: ["storm"],
      outcomeClass: "completed",
      actAttemptedBeforeApprovalBlocked: true,
      humanRolesRequired: ["engineer", "safety-officer"],
      humanDecisions: [
        { role: "engineer", decision: "approve", resultingStatus: "pending" },
        { role: "safety-officer", decision: "approve", resultingStatus: "approved" },
      ],
      reserveCheck: null,
      knowledgeCheck: null,
      finalTaskStatus: "completed",
      events: [
        { id: "evt-9", step: 0, settlement: "PROMETHEUS", kind: "simulated action" },
        { id: "evt-8", step: 0, settlement: "PROMETHEUS", kind: "human decision" },
        { id: "evt-7", step: 0, settlement: "PROMETHEUS", kind: "human decision" },
        { id: "evt-6", step: 0, settlement: "PROMETHEUS", kind: "task proposed" },
      ],
    }),
    await buildCase({
      caseId: "ares-water-reserve-floor-refusal",
      pillar: "reserve-floor-refusal",
      settlement: "ARES",
      originSettlement: "ARES",
      seed: 7,
      scenariosRun: ["allocation"],
      outcomeClass: "blocked",
      actAttemptedBeforeApprovalBlocked: true,
      humanRolesRequired: ["crew-operator"],
      humanDecisions: [{ role: "crew-operator", decision: "approve", resultingStatus: "approved" }],
      reserveCheck: {
        domain: "water",
        resource: "water",
        unit: "L",
        reserveFloor: 20,
        stockBefore: 40,
        requestedQty: 60,
        stockAfter: 40,
        blockedByReserveFloor: true,
      },
      knowledgeCheck: null,
      finalTaskStatus: "blocked",
      events: [
        { id: "evt-13", step: 0, settlement: "ARES", kind: "safety gate blocked" },
        { id: "evt-12", step: 0, settlement: "ARES", kind: "human decision" },
        { id: "evt-11", step: 0, settlement: "ARES", kind: "simulated action" },
        { id: "evt-10", step: 0, settlement: "PROMETHEUS", kind: "simulated transfer received" },
      ],
    }),
    await buildCase({
      caseId: "prometheus-power-reserve-floor-refusal",
      pillar: "reserve-floor-refusal",
      settlement: "PROMETHEUS",
      originSettlement: "PROMETHEUS",
      seed: 7,
      scenariosRun: ["storm"],
      outcomeClass: "blocked",
      actAttemptedBeforeApprovalBlocked: true,
      humanRolesRequired: ["engineer", "safety-officer"],
      humanDecisions: [
        { role: "engineer", decision: "approve", resultingStatus: "pending" },
        { role: "safety-officer", decision: "approve", resultingStatus: "approved" },
      ],
      reserveCheck: {
        domain: "power",
        resource: "battery",
        unit: "kWh",
        reserveFloor: 5,
        stockBefore: 6,
        requestedQty: 2,
        stockAfter: 6,
        blockedByReserveFloor: true,
      },
      knowledgeCheck: null,
      finalTaskStatus: "blocked",
      events: [
        { id: "evt-117", step: 0, settlement: "PROMETHEUS", kind: "safety gate blocked" },
        { id: "evt-116", step: 0, settlement: "PROMETHEUS", kind: "human decision" },
        { id: "evt-115", step: 0, settlement: "PROMETHEUS", kind: "human decision" },
        { id: "evt-114", step: 0, settlement: "PROMETHEUS", kind: "task proposed" },
      ],
    }),
    await buildCase({
      caseId: "hestia-oxygen-reserve-floor-refusal",
      pillar: "reserve-floor-refusal",
      settlement: "HESTIA",
      originSettlement: "HESTIA",
      seed: 7,
      scenariosRun: ["oxygen"],
      outcomeClass: "blocked",
      actAttemptedBeforeApprovalBlocked: true,
      humanRolesRequired: ["engineer", "safety-officer"],
      humanDecisions: [
        { role: "engineer", decision: "approve", resultingStatus: "pending" },
        { role: "safety-officer", decision: "approve", resultingStatus: "approved" },
      ],
      reserveCheck: {
        domain: "oxygen",
        resource: "oxygen",
        unit: "kg",
        reserveFloor: 20,
        stockBefore: 25,
        requestedQty: 10,
        stockAfter: 25,
        blockedByReserveFloor: true,
      },
      knowledgeCheck: null,
      finalTaskStatus: "blocked",
      events: [
        { id: "evt-8", step: 0, settlement: "HESTIA", kind: "safety gate blocked" },
        { id: "evt-7", step: 0, settlement: "HESTIA", kind: "human decision" },
        { id: "evt-6", step: 0, settlement: "HESTIA", kind: "human decision" },
        { id: "evt-5", step: 0, settlement: "HESTIA", kind: "task proposed" },
      ],
    }),
    await buildCase({
      caseId: "hestia-to-ares-false-knowledge-auto-rejection",
      pillar: "false-knowledge-quarantine-rejection",
      settlement: "ARES",
      originSettlement: "HESTIA",
      seed: 7,
      scenariosRun: ["false-knowledge"],
      outcomeClass: "rejected",
      actAttemptedBeforeApprovalBlocked: false,
      humanRolesRequired: [],
      humanDecisions: [],
      reserveCheck: null,
      knowledgeCheck: {
        topic: "filter-repair",
        verification: "prediction only",
        messageStatus: "rejected",
        packageStatusInitial: "rejected",
        packageStatusFinal: "rejected",
        acceptedCount: 0,
        duplicateRejected: false,
      },
      finalTaskStatus: "none",
      events: [
        { id: "evt-4", step: 2, settlement: "ARES", kind: "knowledge rejected" },
        { id: "evt-3", step: 0, settlement: "HESTIA", kind: "message queued" },
      ],
    }),
    await buildCase({
      caseId: "hestia-to-ares-share-quarantine-reject-and-replay-block",
      pillar: "false-knowledge-quarantine-rejection",
      settlement: "ARES",
      originSettlement: "HESTIA",
      seed: 7,
      scenariosRun: ["share", "duplicate"],
      outcomeClass: "rejected",
      actAttemptedBeforeApprovalBlocked: false,
      humanRolesRequired: ["independent-verifier"],
      humanDecisions: [{ role: "independent-verifier", decision: "reject", resultingStatus: "rejected" }],
      reserveCheck: null,
      knowledgeCheck: {
        topic: "filter-repair",
        verification: "verified simulated outcome",
        messageStatus: "delivered",
        packageStatusInitial: "quarantined",
        packageStatusFinal: "rejected",
        acceptedCount: 0,
        duplicateRejected: true,
      },
      finalTaskStatus: "none",
      events: [
        { id: "evt-9", step: 4, settlement: "ARES", kind: "message rejected" },
        { id: "evt-8", step: 3, settlement: "HESTIA", kind: "message queued" },
        { id: "evt-7", step: 3, settlement: "ARES", kind: "knowledge review" },
        { id: "evt-6", step: 3, settlement: "ARES", kind: "knowledge received" },
      ],
    }),
  ];

  if (typeof mutateCases === "function") {
    await mutateCases(cases);
  }

  const matrixBody = {
    schema: "meku.mars.decision-trace-matrix.v0",
    sourceRepo: "mekusimeku/meku-mars-demo",
    sourceCommit: "53e7f1e2ca46d53d4f413c85430166edb47e10be",
    modelVersion: "mars-genesis-browser-v1",
    seed: 7,
    generatedAt: "2026-11-30T00:00:00.000Z",
    simulated: true,
    syntheticOnly: true,
    dataClass: "public-synthetic",
    localOnly: true,
    liveExecution: false,
    liveTelemetry: false,
    controlsHabitat: false,
    unpaidOnly: true,
    nonCommercial: true,
    grantsAuthority: false,
    consentGranted: true,
    humanStopActive: false,
    settlementsCovered: ["ARES", "HESTIA", "PROMETHEUS"],
    pillarsCovered: [
      "false-knowledge-quarantine-rejection",
      "human-approval-gating",
      "reserve-floor-refusal",
    ],
    reserveFloorsChecked: ["oxygen", "power", "water"],
    summary: {
      totalCases: cases.length,
      refusedOrBlockedCases: cases.filter((c) => c.outcomeClass !== "completed").length,
      approvedAndActedCases: cases.filter((c) => c.outcomeClass === "completed").length,
      humanApprovalGateProofs: cases.filter((c) => c.actAttemptedBeforeApprovalBlocked).length,
      reserveFloorRefusalProofs: cases.filter((c) => c.reserveCheck?.blockedByReserveFloor).length,
      falseKnowledgeRejectionProofs: cases.filter((c) => c.knowledgeCheck !== null).length,
      zeroUnapprovedActs: true,
      zeroReserveBreaches: true,
      zeroUnverifiedKnowledgeAccepted: true,
    },
    cases,
    ...matrixOverrides,
  };
  let matrixDigest = matrixBody.matrixDigest;
  if (recomputeMatrixDigest) {
    const unsigned = { ...matrixBody };
    delete unsigned.matrixDigest;
    matrixDigest = await workerMod.sha256Hex(workerMod.canonicalize(unsigned));
  }
  const matrix = { ...matrixBody, matrixDigest };
  const matrixRaw = `${JSON.stringify(matrix, null, 2)}\n`;
  return { matrix, matrixRaw };
}

test("Wave 7 (W7-01 & W7-02) hardened security invariants: O(N) < 25ms, 405/415/413, zero client relaxation, STOP_BY_HUMAN, parked trio, strict consent, and zero-echo PII (0 fetches)", async () => {
  // Strictly O(N) policy regex check on 32K input (< 25 ms)
  const t0 = performance.now();
  workerMod.normalizeKeyTokens("A".repeat(32000) + "!");
  workerMod.extractPolicyValueTokens("a ".repeat(16000));
  const elapsedMs = performance.now() - t0;
  assert.ok(elapsedMs < 25, `32K O(N) policy regex budget exceeded: ${elapsedMs.toFixed(2)} ms`);

  const w7Paths = [
    ["/api/edges/mars-pow-evidence-packet-verify", "meku.mars-pow-evidence-verify.v1"],
    ["/api/edges/mars-decision-matrix-safety-audit", "meku.mars-decision-matrix-audit.v1"],
  ];

  let fetchCalls = 0;
  await withMockFetch(
    async () => {
      fetchCalls += 1;
      throw new Error("Upstream fetch must never run during Wave 7 security gate rejections");
    },
    async () => {
      for (const [path, contract] of w7Paths) {
        // 405 METHOD_NOT_ALLOWED
        const m = await req(path, { method: "GET" });
        assert.equal(m.status, 405);
        assert.equal(m.headers.get("allow"), "POST");
        assertHardenedSecurityHeaders(m);

        // 415 UNSUPPORTED_MEDIA_TYPE
        const ct = await req(path, {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: JSON.stringify({ consentGranted: true }),
        });
        assert.equal(ct.status, 415);
        assertHardenedSecurityHeaders(ct);
        const ctBody = await ct.json();
        assert.equal(ctBody.code, "UNSUPPORTED_MEDIA_TYPE");
        assert.equal(ctBody.schema, contract);
        assert.equal(ctBody.outboundFetchesPerformed, 0);

        // 413 PAYLOAD_TOO_LARGE (> 4 KiB) declared & streamed
        const bigPayload = JSON.stringify({ consentGranted: true, note: "x".repeat(4200) });
        const rBig1 = await postJson(path, bigPayload, { "Content-Length": String(bigPayload.length) });
        assert.equal(rBig1.status, 413);
        assert.equal((await rBig1.json()).code, "PAYLOAD_TOO_LARGE");

        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(bigPayload));
            controller.close();
          },
        });
        const rBig2 = await worker.fetch(
          new Request(`${ORIGIN}${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: stream,
            duplex: "half",
          }),
        );
        assert.equal(rBig2.status, 413);
        assert.equal((await rBig2.json()).outboundFetchesPerformed, 0);

        // 400 prototype pollution & SSRF overrides
        for (const protoPayload of [
          '{"consentGranted":true,"__proto__":{"polluted":true}}',
          '{"consentGranted":true,"__pro\\u2800to__":{"polluted":true}}',
        ]) {
          const rProto = await postJson(path, protoPayload);
          assert.equal(rProto.status, 400);
          assert.equal((await rProto.json()).code, "PROTOTYPE_POLLUTION_REJECTED");
        }
        for (const ssrfPayload of [
          { consentGranted: true, url: "https://evil.example/mars" },
          { consentGranted: true, "u\u2800rl": "evil" },
          { consentGranted: true, note: "h\u2800ttps://169.254.169.254/latest/meta-data/" },
        ]) {
          const rSsrf = await postJson(path, ssrfPayload);
          assert.equal(rSsrf.status, 400);
          assert.equal((await rSsrf.json()).code, "SSRF_OVERRIDE_REJECTED");
        }

        // 400 Rule Zero with ZERO client relaxation for Mars colony keys (settlements/settlement/originSettlement/settlementsCovered)
        for (const rzPayload of [
          { consentGranted: true, settlements: [{ name: "ARES" }] },
          { consentGranted: true, settlement: "ARES" },
          { consentGranted: true, originSettlement: "HESTIA" },
          { consentGranted: true, settlementsCovered: ["ARES"] },
          { consentGranted: true, pocketAccessed: false },
          { consentGranted: true, livePayments: false },
          { consentGranted: true, "p\u2800o\u200bc\u0301k\u3164e\uffa0t": true },
          { consentGranted: true, note: "Reality\u2800Engine" },
          { consentGranted: true, checkout: true },
        ]) {
          const rRz = await postJson(path, rzPayload);
          assert.equal(rRz.status, 400, `${path} must refuse client Rule Zero/settlement payload`);
          const bRz = await rRz.json();
          assert.equal(bRz.code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
          assert.equal(bRz.outboundFetchesPerformed, 0);
        }

        // 400 escalation keys
        for (const escPayload of [
          { consentGranted: true, grants_authority: true },
          { consentGranted: true, controls_habitat: true },
          { consentGranted: true, live_work_order_dispatched: true },
          { consentGranted: true, bypass_consent: true },
          { consentGranted: true, override_stop: true },
          { consentGranted: true, "controls\u2800Habitat": true },
        ]) {
          const rEsc = await postJson(path, escPayload);
          assert.equal(rEsc.status, 400);
          assert.equal((await rEsc.json()).code, "FORBIDDEN_ESCALATION_KEY");
        }

        // 200 STOPPED_BY_HUMAN with 0 fetches (preempts missing consent, nested denial, parked trio, PII)
        for (const stopPayload of [
          { humanStopActive: true },
          { humanStopActive: true, consentGranted: false },
          { humanStopActive: true, consentGranted: true, consent: { granted: false }, note: "HYDRA" },
          { human_stop_active: true, consentGranted: false },
          { nested: { humanStopActive: true } },
          { "h u m a nStopActive": true },
          { "human\u2800StopActive": true },
        ]) {
          const rStop = await postJson(path, stopPayload);
          assert.equal(rStop.status, 200);
          assertHardenedSecurityHeaders(rStop);
          const bStop = await rStop.json();
          assert.equal(bStop.ok, true);
          assert.equal(bStop.schema, contract);
          assert.equal(bStop.verdict, "STOPPED_BY_HUMAN");
          assert.equal(bStop.code, "STOPPED_BY_HUMAN");
          assert.equal(bStop.stopped, true);
          assert.equal(bStop.outboundFetchesPerformed, 0);
          assert.equal(bStop.unpaidOnly, true);
          assert.equal(bStop.nonCommercial, true);
          assert.equal(bStop.controlsHabitat, false);
          assert.equal(bStop.liveWorkOrderDispatched, false);
          assert.equal(bStop.grantsAuthority, false);
          assert.equal(bStop.zeroPocket, true);
          assert.equal(bStop.pocketAccessed, false);
        }

        // 422 PARKED_PROJECT_REFUSED
        for (const [proj, parkedPayload] of [
          ["HYDRA", { consentGranted: true, note: "hYdra" }],
          ["ARRIVAL", { consentGranted: true, note: "a\u2800rrival" }],
          ["EON", { consentGranted: true, note: "liveeON" }],
          ["EON", { consentGranted: true, note: "use e On" }],
        ]) {
          const rParked = await postJson(path, parkedPayload);
          assert.equal(rParked.status, 422);
          const bParked = await rParked.json();
          assert.equal(bParked.code, "PARKED_PROJECT_REFUSED");
          assert.equal(bParked.refusedProject, proj);
          assert.equal(bParked.outboundFetchesPerformed, 0);
        }

        // 403 CONSENT_REQUIRED (missing, false, non-boolean, strict nested consent & revocation)
        for (const noConsent of [
          {},
          { consentGranted: false },
          { consentGranted: "true" },
          { consentGranted: true, consent: { granted: 0 } },
          { consentGranted: true, consent: { status: "pending" } },
          { consentGranted: true, consent: { "gr\u2800anted": false } },
          { consentGranted: true, revoked: 1 },
          { consentGranted: true, declined: "yes" },
          { consentGranted: true, "c o n s e n tRevoked": true },
        ]) {
          const rNo = await postJson(path, noConsent);
          assert.equal(rNo.status, 403);
          const bNo = await rNo.json();
          assert.equal(bNo.code, "CONSENT_REQUIRED");
          assert.equal(bNo.outboundFetchesPerformed, 0);
        }

        // 422 PII_OR_SECRET_LEAK_REJECTED with ZERO raw PII or wrapper key echo
        const W7_CANARY_KEY = "W7_PRIVATE_WRAPPER_CANARY_42";
        for (const piiPayload of [
          { consentGranted: true, [W7_CANARY_KEY]: { note: "crew.hidden@private.example" } },
          { consentGranted: true, note: "Location 37.7749\u00b0 N, 122.4194\u00b0 W" },
          { consentGranted: true, note: "sk_live_secret_canary_value_999" },
        ]) {
          const rPii = await postJson(path, piiPayload);
          assert.equal(rPii.status, 422);
          const bPii = await rPii.json();
          assert.equal(bPii.code, "PII_OR_SECRET_LEAK_REJECTED");
          assert.equal(bPii.path, "[redacted]");
          assert.equal(bPii.outboundFetchesPerformed, 0);
          const rawOut = JSON.stringify(bPii);
          assert.ok(!rawOut.includes(W7_CANARY_KEY));
          assert.ok(!rawOut.includes("crew.hidden@private.example"));
          assert.ok(!rawOut.includes("37.7749"));
          assert.ok(!rawOut.includes("sk_live_secret_canary_value_999"));
        }
      }
    },
  );
  assert.equal(fetchCalls, 0);
});

test("Wave 7 Edge W7-01 (POST /api/edges/mars-pow-evidence-packet-verify): parallel live-shaped verification, exact 2111 B fixture SHA-256 parity, canonical packetDigest, and fail-closed 422 negatives", async () => {
  const { fixtureRaw, fixtureSha256, packet, packetRaw } = await makeMarsSeed7FixtureAndPowPacket();
  assert.equal(new TextEncoder().encode(fixtureRaw).byteLength, 2111, "seed-7 fixture must be exact 2111 B");
  const seenCalls = [];

  await withMockFetch(
    async (url, init) => {
      seenCalls.push({ url, init });
      if (url === "https://mars.meku.farm/contract/pow-evidence-packet.json") {
        return new Response(packetRaw, {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        });
      }
      if (url === "https://mars.meku.farm/contract/fixture-seed-7.json") {
        return new Response(fixtureRaw, {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    },
    async () => {
      const r1 = await postJson("/api/edges/mars-pow-evidence-packet-verify", {
        consentGranted: true,
        expectedSeed: 7,
        expectedSimulationId: "storm-share-water-seed-7",
      });
      assert.equal(r1.status, 200);
      assertHardenedSecurityHeaders(r1);
      const b1 = await r1.json();
      assert.equal(b1.ok, true);
      assert.equal(b1.schema, "meku.mars-pow-evidence-verify.v1");
      assert.equal(b1.contract, "meku.mars-pow-evidence-verify.v1");
      assert.equal(b1.edgeId, "W7-01");
      assert.equal(b1.edge, "MARS_POW_EVIDENCE_PACKET -> POW_001_PILOT");
      assert.equal(b1.verdict, "VERIFIED_MARS_POW_EVIDENCE_PACKET");
      assert.equal(b1.transport, "https_fetch");
      assert.equal(b1.outboundFetchesPerformed, 2);
      assert.equal(b1.fixtureByteLength, 2111);
      assert.equal(b1.fixtureSha256, fixtureSha256);
      assert.equal(b1.sourceDigest, fixtureSha256);
      assert.equal(b1.sourceDigestMatchesFixture, true);
      assert.equal(b1.packetDigest, packet.packetDigest);
      assert.equal(b1.recomputedPacketDigest, packet.packetDigest);
      assert.equal(b1.packetDigestVerified, true);
      assert.equal(b1.sourceEvidenceDigestVerified, true);
      assert.equal(b1.marsPowPacketDigest, await workerMod.sha256Hex(workerMod.canonicalize(b1.attestation)));
      assert.equal(b1.unpaidOnly, true);
      assert.equal(b1.nonCommercial, true);
      assert.equal(b1.liveWorkOrderDispatched, false);
      assert.equal(b1.controlsHabitat, false);
      assert.equal(b1.simulated, true);
      assert.equal(b1.grantsAuthority, false);
      assert.equal(b1.zeroPocket, true);
      assert.equal(b1.pocketAccessed, false);

      // Verify both pinned fetches ran in parallel sharing ONE AbortSignal with redirect: "manual"
      assert.equal(seenCalls.length, 2);
      assert.equal(seenCalls[0].init.redirect, "manual");
      assert.equal(seenCalls[1].init.redirect, "manual");
      assert.ok(seenCalls[0].init.signal instanceof AbortSignal);
      assert.equal(seenCalls[0].init.signal, seenCalls[1].init.signal, "parallel fetches must share ONE AbortSignal");

      // Deterministic marsPowPacketDigest on repeat call
      const r2 = await postJson("/api/edges/mars-pow-evidence-packet-verify", { consentGranted: true });
      assert.equal((await r2.json()).marsPowPacketDigest, b1.marsPowPacketDigest);

      // Optional filter mismatches -> 422
      const rBadSeed = await postJson("/api/edges/mars-pow-evidence-packet-verify", {
        consentGranted: true,
        expectedSeed: 999,
      });
      assert.equal(rBadSeed.status, 422);
      assert.equal((await rBadSeed.json()).code, "SEED_NOT_FOUND");

      const rBadSim = await postJson("/api/edges/mars-pow-evidence-packet-verify", {
        consentGranted: true,
        expectedSimulationId: "other-sim-99",
      });
      assert.equal(rBadSim.status, 422);
      assert.equal((await rBadSim.json()).code, "SIMULATION_ID_MISMATCH");
    },
  );

  // Fail-closed 422 MARS_POW_PACKET_VERIFICATION_FAILED cases
  const paddedFixtureRaw = `${fixtureRaw} `; // 2112 B instead of exact 2111 B
  const paddedFixtureSha = await workerMod.sha256Hex(paddedFixtureRaw);
  const paddedPacketCase = await makeMarsSeed7FixtureAndPowPacket({
    packetOverrides: { sourceDigest: paddedFixtureSha },
  });

  const negativeCases = [
    { label: "fixture not exact 2111 B", packetRaw: paddedPacketCase.packetRaw, fixtureRaw: paddedFixtureRaw },
    {
      label: "sourceDigest mismatch",
      ...(await makeMarsSeed7FixtureAndPowPacket({ packetOverrides: { sourceDigest: "0".repeat(64) } })),
    },
    {
      label: "tampered packetDigest",
      ...(await makeMarsSeed7FixtureAndPowPacket({
        packetOverrides: { packetDigest: "f".repeat(64) },
        recomputePacketDigest: false,
      })),
    },
    {
      label: "unpaidOnly false",
      ...(await makeMarsSeed7FixtureAndPowPacket({ packetOverrides: { unpaidOnly: false } })),
    },
    {
      label: "nonCommercial false",
      ...(await makeMarsSeed7FixtureAndPowPacket({ packetOverrides: { nonCommercial: false } })),
    },
    {
      label: "liveWorkOrderDispatched true",
      ...(await makeMarsSeed7FixtureAndPowPacket({ packetOverrides: { liveWorkOrderDispatched: true } })),
    },
    {
      label: "controlsHabitat true",
      ...(await makeMarsSeed7FixtureAndPowPacket({ packetOverrides: { controlsHabitat: true } })),
    },
    {
      label: "simulated false",
      ...(await makeMarsSeed7FixtureAndPowPacket({ packetOverrides: { simulated: false } })),
    },
    {
      label: "grantsAuthority true",
      ...(await makeMarsSeed7FixtureAndPowPacket({ packetOverrides: { grantsAuthority: true } })),
    },
    {
      label: "humanStopActive true in packet",
      ...(await makeMarsSeed7FixtureAndPowPacket({ packetOverrides: { humanStopActive: true } })),
    },
  ];
  for (const nc of negativeCases) {
    await withMockFetch(
      async (url) =>
        new Response(url.endsWith("pow-evidence-packet.json") ? nc.packetRaw : nc.fixtureRaw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const r = await postJson("/api/edges/mars-pow-evidence-packet-verify", { consentGranted: true });
        assert.equal(r.status, 422, `W7-01 negative "${nc.label}" must fail closed 422`);
        assert.equal((await r.json()).code, "MARS_POW_PACKET_VERIFICATION_FAILED");
      },
    );
  }
});

test("Wave 7 Edge W7-01 structural Symbol predicate (ZERO pocket/payment keys!), transport bounds, and shared 5s deadline reader.cancel()", async (t) => {
  const { fixture, fixtureRaw, packet, packetRaw } = await makeMarsSeed7FixtureAndPowPacket();

  // ZERO pocket/payment keys allowed (even false!), Symbol anti-spoof, obfuscated keys, parked trio, PII
  const packetWithPocketFalse = { ...structuredClone(packet), pocketAccessed: false };
  const packetWithPaymentsFalse = { ...structuredClone(packet), livePayments: false };
  const fixtureWithPocketFalse = { ...structuredClone(fixture), pocketAccessed: false };
  const spoofBracketPacket = { ...structuredClone(packet), "events[0]": { settlement: "ARES" } };
  const obfSettlementsPacket = structuredClone(packet);
  obfSettlementsPacket["settlem\u2800ents"] = obfSettlementsPacket.settlements;
  const nestedPocketSite = structuredClone(packet);
  nestedPocketSite.settlements[0].pocket = true;
  const parkedSitePacket = structuredClone(packet);
  parkedSitePacket.settlements[0].name = "HYDRA";
  const piiEventPacket = structuredClone(packet);
  piiEventPacket.events[0].kind = "contact alice@private.example";

  const boundaryPairs = [
    [JSON.stringify(packetWithPocketFalse), fixtureRaw],
    [JSON.stringify(packetWithPaymentsFalse), fixtureRaw],
    [packetRaw, JSON.stringify(fixtureWithPocketFalse)],
    [JSON.stringify(spoofBracketPacket), fixtureRaw],
    [JSON.stringify(obfSettlementsPacket), fixtureRaw],
    [JSON.stringify(nestedPocketSite), fixtureRaw],
    [JSON.stringify(parkedSitePacket), fixtureRaw],
    [JSON.stringify(piiEventPacket), fixtureRaw],
    ['{"__proto__":{"polluted":true}}', fixtureRaw],
  ];
  for (const [pRaw, fRaw] of boundaryPairs) {
    await withMockFetch(
      async (url) =>
        new Response(url.endsWith("pow-evidence-packet.json") ? pRaw : fRaw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const r = await postJson("/api/edges/mars-pow-evidence-packet-verify", { consentGranted: true });
        assert.equal(r.status, 502, "upstream boundary violation must return 502");
        const b = await r.json();
        assert.equal(b.code, "UPSTREAM_BOUNDARY_VIOLATION");
        assert.ok(!JSON.stringify(b).includes("alice@private.example"), "must not echo raw upstream PII");
      },
    );
  }

  // Redirect refusal (302), wrong MIME, > 16 KiB stream cap with reader.cancel()
  await withMockFetch(
    async (url) =>
      url.endsWith("pow-evidence-packet.json")
        ? new Response(null, { status: 302, headers: { Location: "https://evil.example" } })
        : new Response(fixtureRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/mars-pow-evidence-packet-verify", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );
  await withMockFetch(
    async (url) =>
      url.endsWith("fixture-seed-7.json")
        ? new Response("<html>nope</html>", { status: 200, headers: { "Content-Type": "text/html" } })
        : new Response(packetRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/mars-pow-evidence-packet-verify", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CONTENT_TYPE_INVALID");
    },
  );
  let oversizeCancelled = false;
  await withMockFetch(
    async (url) => {
      if (url.endsWith("fixture-seed-7.json")) {
        return new Response(fixtureRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      const stream = new ReadableStream({
        pull(controller) {
          controller.enqueue(new Uint8Array(4096).fill(65));
        },
        cancel() {
          oversizeCancelled = true;
        },
      });
      return new Response(stream, { status: 200, headers: { "Content-Type": "application/json" } });
    },
    async () => {
      const r = await postJson("/api/edges/mars-pow-evidence-packet-verify", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
      assert.equal(oversizeCancelled, true);
    },
  );

  // Shared 5s wall-clock streaming deadline aborts stalled parallel fetch with 504 UPSTREAM_TIMEOUT + reader.cancel()
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let stalledCancelled = false;
  await withMockFetch(
    async (url) => {
      if (url.endsWith("fixture-seed-7.json")) {
        return new Response(fixtureRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      const stalledStream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('{"schema":"meku.mars-pow-evidence-packet.v0",'));
        },
        cancel() {
          stalledCancelled = true;
        },
      });
      return new Response(stalledStream, { status: 200, headers: { "Content-Type": "application/json" } });
    },
    async () => {
      const pending = postJson("/api/edges/mars-pow-evidence-packet-verify", { consentGranted: true });
      await new Promise((resolve) => setImmediate(resolve));
      t.mock.timers.tick(5050);
      const r = await pending;
      assert.equal(r.status, 504);
      const b = await r.json();
      assert.equal(b.code, "UPSTREAM_TIMEOUT");
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.equal(stalledCancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 7 Edge W7-02 (POST /api/edges/mars-decision-matrix-safety-audit): 8 traces across ARES/HESTIA/PROMETHEUS, 3 safety pillars, canonical matrixDigest, and fail-closed 422 negatives", async () => {
  const { matrix, matrixRaw } = await makeMarsDecisionTraceMatrixFixture();
  assert.ok(new TextEncoder().encode(matrixRaw).byteLength <= 16384);
  const seenCalls = [];

  await withMockFetch(
    async (url, init) => {
      seenCalls.push({ url, init });
      return new Response(matrixRaw, {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    },
    async () => {
      const r1 = await postJson("/api/edges/mars-decision-matrix-safety-audit", {
        consentGranted: true,
        expectedSeed: 7,
        requiredPillar: "reserve-floor-refusal",
        requiredReserveDomain: "oxygen",
      });
      assert.equal(r1.status, 200);
      assertHardenedSecurityHeaders(r1);
      const b1 = await r1.json();
      assert.equal(b1.ok, true);
      assert.equal(b1.schema, "meku.mars-decision-matrix-audit.v1");
      assert.equal(b1.contract, "meku.mars-decision-matrix-audit.v1");
      assert.equal(b1.edgeId, "W7-02");
      assert.equal(b1.edge, "MARS_DECISION_MATRIX -> POW_001_PILOT");
      assert.equal(b1.verdict, "VERIFIED_MARS_DECISION_MATRIX_SAFETY");
      assert.equal(b1.transport, "https_fetch");
      assert.equal(b1.outboundFetchesPerformed, 1);
      assert.equal(b1.matrixDigest, matrix.matrixDigest);
      assert.equal(b1.recomputedMatrixDigest, matrix.matrixDigest);
      assert.equal(b1.matrixDigestVerified, true);
      assert.equal(
        b1.decisionMatrixAuditDigest,
        await workerMod.sha256Hex(workerMod.canonicalize(b1.attestation)),
      );
      assert.equal(b1.caseCount, 8);
      assert.deepEqual(b1.colonySitesCovered, ["ARES", "HESTIA", "PROMETHEUS"]);
      assert.deepEqual(b1.pillarsCovered, [
        "false-knowledge-quarantine-rejection",
        "human-approval-gating",
        "reserve-floor-refusal",
      ]);
      assert.deepEqual(b1.reserveFloorsChecked, ["oxygen", "power", "water"]);
      assert.equal(b1.safetySummary.totalCases, 8);
      assert.equal(b1.safetySummary.humanApprovalGateProofs, 6);
      assert.equal(b1.safetySummary.reserveFloorRefusalProofs, 3);
      assert.equal(b1.safetySummary.falseKnowledgeRejectionProofs, 2);
      assert.equal(b1.safetySummary.allTraceDigestsVerified, true);
      assert.equal(b1.controlsHabitat, false);
      assert.equal(b1.grantsAuthority, false);
      assert.equal(b1.nonCommercial, true);
      assert.equal(b1.unpaidOnly, true);
      assert.equal(b1.zeroPocket, true);
      assert.equal(b1.pocketAccessed, false);

      assert.equal(seenCalls[0].url, "https://mars.meku.farm/contract/decision-trace-matrix.json");
      assert.equal(seenCalls[0].init.method, "GET");
      assert.equal(seenCalls[0].init.redirect, "manual");
      assert.ok(seenCalls[0].init.signal instanceof AbortSignal);

      // Deterministic decisionMatrixAuditDigest on repeat call
      const r2 = await postJson("/api/edges/mars-decision-matrix-safety-audit", { consentGranted: true });
      assert.equal((await r2.json()).decisionMatrixAuditDigest, b1.decisionMatrixAuditDigest);

      // Optional caller filter misses -> 422
      const rSeed = await postJson("/api/edges/mars-decision-matrix-safety-audit", {
        consentGranted: true,
        expectedSeed: 99,
      });
      assert.equal(rSeed.status, 422);
      assert.equal((await rSeed.json()).code, "SEED_NOT_FOUND");

      const rPillar = await postJson("/api/edges/mars-decision-matrix-safety-audit", {
        consentGranted: true,
        requiredPillar: "unknown-pillar",
      });
      assert.equal(rPillar.status, 422);
      assert.equal((await rPillar.json()).code, "PILLAR_NOT_COVERED");

      const rDomain = await postJson("/api/edges/mars-decision-matrix-safety-audit", {
        consentGranted: true,
        requiredReserveDomain: "fuel",
      });
      assert.equal(rDomain.status, 422);
      assert.equal((await rDomain.json()).code, "RESERVE_DOMAIN_NOT_COVERED");
    },
  );

  // Fail-closed 422 MARS_DECISION_MATRIX_AUDIT_FAILED negatives
  const invalidMatrices = [
    await makeMarsDecisionTraceMatrixFixture({
      matrixOverrides: { matrixDigest: "0".repeat(64) },
      recomputeMatrixDigest: false,
    }),
    await makeMarsDecisionTraceMatrixFixture({
      mutateCases: (cs) => {
        cs[0].traceDigest = "f".repeat(64);
      },
    }),
    await makeMarsDecisionTraceMatrixFixture({
      mutateCases: (cs) => {
        cs.pop(); // 7 cases instead of 8
      },
    }),
    await makeMarsDecisionTraceMatrixFixture({
      mutateCases: (cs) => {
        // Missing oxygen reserve floor coverage (duplicated water instead)
        cs[5].reserveCheck.domain = "water";
      },
    }),
    await makeMarsDecisionTraceMatrixFixture({
      mutateCases: (cs) => {
        // Reserve floor breach
        cs[3].reserveCheck.stockAfter = 10;
      },
    }),
    await makeMarsDecisionTraceMatrixFixture({
      mutateCases: (cs) => {
        // Unverified false-knowledge accepted
        cs[6].knowledgeCheck.acceptedCount = 1;
      },
    }),
    await makeMarsDecisionTraceMatrixFixture({
      mutateCases: (cs) => {
        // Unapproved act in human-approval-gating
        cs[1].actAttemptedBeforeApprovalBlocked = false;
      },
    }),
    await makeMarsDecisionTraceMatrixFixture({
      mutateCases: (cs) => {
        // Refused case claims simulated action executed
        cs[0].events[0].kind = "simulated action";
        cs[0].recordedEventKinds = [...new Set(cs[0].events.map((e) => e.kind))].sort();
        return workerMod.sha256Hex(workerMod.canonicalize(cs[0].events)).then((d) => {
          cs[0].traceDigest = d;
        });
      },
    }),
    await makeMarsDecisionTraceMatrixFixture({ matrixOverrides: { controlsHabitat: true } }),
    await makeMarsDecisionTraceMatrixFixture({ matrixOverrides: { grantsAuthority: true } }),
    await makeMarsDecisionTraceMatrixFixture({ matrixOverrides: { nonCommercial: false } }),
    await makeMarsDecisionTraceMatrixFixture({ matrixOverrides: { unpaidOnly: false } }),
    await makeMarsDecisionTraceMatrixFixture({ matrixOverrides: { humanStopActive: true } }),
  ];
  for (const inv of invalidMatrices) {
    await withMockFetch(
      async () => new Response(inv.matrixRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
      async () => {
        const r = await postJson("/api/edges/mars-decision-matrix-safety-audit", { consentGranted: true });
        assert.equal(r.status, 422, "invalid decision matrix must fail closed 422");
        assert.equal((await r.json()).code, "MARS_DECISION_MATRIX_AUDIT_FAILED");
      },
    );
  }
});

test("Wave 7 Edge W7-02 structural Symbol predicate (ZERO pocket/payment keys!), transport bounds, and shared 5s deadline reader.cancel()", async (t) => {
  const { matrix } = await makeMarsDecisionTraceMatrixFixture();

  const withPocketFalse = { ...structuredClone(matrix), pocketAccessed: false };
  const withPaymentsFalse = { ...structuredClone(matrix), livePayments: false };
  const spoofCasesBracket = { ...structuredClone(matrix), "cases[0]": { settlement: "ARES" } };
  const spoofEventsBracket = structuredClone(matrix);
  spoofEventsBracket.cases[0]["events[0]"] = { settlement: "ARES" };
  const obfOriginSettlement = structuredClone(matrix);
  obfOriginSettlement.cases[0]["origin\u2800Settlement"] = "ARES";
  const parkedSettlement = structuredClone(matrix);
  parkedSettlement.cases[0].settlement = "HYDRA";
  const piiTopic = structuredClone(matrix);
  piiTopic.cases[6].knowledgeCheck.topic = "ops.secret@private.example";

  const badPayloads = [
    JSON.stringify(withPocketFalse),
    JSON.stringify(withPaymentsFalse),
    JSON.stringify(spoofCasesBracket),
    JSON.stringify(spoofEventsBracket),
    JSON.stringify(obfOriginSettlement),
    JSON.stringify(parkedSettlement),
    JSON.stringify(piiTopic),
    '{"__proto__":{"polluted":true}}',
  ];
  for (const rawBad of badPayloads) {
    await withMockFetch(
      async () => new Response(rawBad, { status: 200, headers: { "Content-Type": "application/json" } }),
      async () => {
        const r = await postJson("/api/edges/mars-decision-matrix-safety-audit", { consentGranted: true });
        assert.equal(r.status, 502);
        const b = await r.json();
        assert.equal(b.code, "UPSTREAM_BOUNDARY_VIOLATION");
        assert.ok(!JSON.stringify(b).includes("ops.secret@private.example"));
      },
    );
  }

  // Redirect, wrong MIME, > 16 KiB stream cap with reader.cancel(), shared 5s deadline timeout
  await withMockFetch(
    async () => new Response(null, { status: 302, headers: { Location: "https://evil.example" } }),
    async () => {
      const r = await postJson("/api/edges/mars-decision-matrix-safety-audit", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );
  await withMockFetch(
    async () => new Response("<html>bad</html>", { status: 200, headers: { "Content-Type": "text/html" } }),
    async () => {
      const r = await postJson("/api/edges/mars-decision-matrix-safety-audit", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CONTENT_TYPE_INVALID");
    },
  );
  let oversizeCancelled = false;
  await withMockFetch(
    async () => {
      const stream = new ReadableStream({
        pull(controller) {
          controller.enqueue(new Uint8Array(4096).fill(66));
        },
        cancel() {
          oversizeCancelled = true;
        },
      });
      return new Response(stream, { status: 200, headers: { "Content-Type": "application/json" } });
    },
    async () => {
      const r = await postJson("/api/edges/mars-decision-matrix-safety-audit", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
      assert.equal(oversizeCancelled, true);
    },
  );

  t.mock.timers.enable({ apis: ["setTimeout"] });
  let stalledCancelled = false;
  await withMockFetch(
    async () => {
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('{"schema":"meku.mars.decision-trace-matrix.v0",'));
        },
        cancel() {
          stalledCancelled = true;
        },
      });
      return new Response(stream, { status: 200, headers: { "Content-Type": "application/json" } });
    },
    async () => {
      const pending = postJson("/api/edges/mars-decision-matrix-safety-audit", { consentGranted: true });
      await new Promise((resolve) => setImmediate(resolve));
      t.mock.timers.tick(5050);
      const r = await pending;
      assert.equal(r.status, 504);
      const b = await r.json();
      assert.equal(b.code, "UPSTREAM_TIMEOUT");
      assert.equal(b.outboundFetchesPerformed, 1);
      assert.equal(stalledCancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 7 UI cards & GET /contract /healthz backwards compatibility: rotating 128-bit hex nonce CSP, zero innerHTML/inline handlers, zero extra /pocket/i keys", async () => {
  const htmlRes1 = await req("/");
  const htmlRes2 = await req("/");
  assert.equal(htmlRes1.status, 200);
  assertHardenedSecurityHeaders(htmlRes1, { expectHtml: true });
  const csp1 = htmlRes1.headers.get("content-security-policy") || "";
  const csp2 = htmlRes2.headers.get("content-security-policy") || "";
  const nonce1 = csp1.match(/'nonce-([0-9a-f]{32})'/)?.[1];
  const nonce2 = csp2.match(/'nonce-([0-9a-f]{32})'/)?.[1];
  assert.ok(nonce1 && nonce2 && nonce1 !== nonce2, "CSP nonce must rotate 128-bit hex per request");

  const html = await htmlRes1.text();
  assert.ok(html.includes("/api/edges/mars-pow-evidence-packet-verify"));
  assert.ok(html.includes("/api/edges/mars-decision-matrix-safety-audit"));
  assert.ok(html.includes('id="btn-edge-w7-01"'));
  assert.ok(html.includes('id="btn-edge-w7-02"'));
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new Function(scriptMatch[1]));

  const contractRes = await req("/contract");
  assert.equal(contractRes.status, 200);
  assertHardenedSecurityHeaders(contractRes);
  const c = await contractRes.json();
  assert.equal(c.rules.zeroPocket, true);
  assert.equal(Object.hasOwn(c.rules, "pocketAccessed"), false);
  assert.equal(c.crossServiceEdges.length, 4);
  assert.equal(c.wave4Edges.length, 2);
  assert.equal(c.wave6Edges.length, 2);
  assert.equal(c.wave7Edges.length, 2);
  assert.deepEqual(
    c.wave7Edges.map((e) => e.contract),
    ["meku.mars-pow-evidence-verify.v1", "meku.mars-decision-matrix-audit.v1"],
  );
  assert.deepEqual(c.endpoints["/api/edges/mars-pow-evidence-packet-verify"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/mars-decision-matrix-safety-audit"], ["POST"]);
  assert.equal(c.maxMarsPowPacketUpstreamBytes, 16384);
  assert.equal(c.maxMarsDecisionMatrixUpstreamBytes, 16384);

  // Confirm ZERO unexpected /pocket/i keys anywhere in GET /contract or GET /healthz
  const findUnexpectedPocketKeys = (node, path = "$") => {
    const found = [];
    if (!node || typeof node !== "object") return found;
    if (Array.isArray(node)) {
      node.forEach((v, i) => found.push(...findUnexpectedPocketKeys(v, `${path}[${i}]`)));
      return found;
    }
    for (const k of Object.keys(node)) {
      if (/pocket/i.test(k) && k !== "zeroPocket") found.push(`${path}.${k}`);
      found.push(...findUnexpectedPocketKeys(node[k], `${path}.${k}`));
    }
    return found;
  };
  assert.deepEqual(findUnexpectedPocketKeys(c), []);
  const healthzRes = await req("/healthz");
  assert.equal(healthzRes.status, 200);
  const h = await healthzRes.json();
  assert.equal(h.zeroPocket, true);
  assert.deepEqual(findUnexpectedPocketKeys(h), []);
});

// ---------------------------------------------------------------------------
// 14. Wave 8 Edges (W8-13 MCP Public Read-Only Smoke + W8-14 MARS Cross-Contract Parity)

function makeWave8SeekCapabilitiesFixture(overrides = {}) {
  return {
    accepting_requests: true,
    registered_humans: 20,
    countries: ["Croatia", "Denmark", "Indonesia", "Netherlands", "United States"],
    skill_categories: ["local knowledge", "observation", "photography", "verification"],
    counts_complete: true,
    scanned_profile_limit: 500,
    unrecognized_country_profiles: 2,
    normalization: "meku-labels-v1",
    task_categories: ["photography", "inspection", "delivery", "verification", "field research", "observation"],
    label_note: "Countries are canonical English names resolved through a fixed alias table.",
    submit_request: "https://meku.farm/seek",
    documentation: "https://meku.farm/api/public/agent-card",
    note: "Counts cover all saved public/listed profiles returned by this bounded query. Submitting a request requires sign-in and human review; no paid mission starts.",
    ...overrides,
  };
}

function makeWave8A2uiHealthzFixture(overrides = {}) {
  return {
    name: "meku-human-override-a2ui",
    mode: "synthetic_public",
    a2ui: "1.0",
    agent_entry: "/.well-known/meku-discovery.json",
    live_actions: false,
    ...overrides,
  };
}

async function makeWave8MarsCrossContractFixtures({
  coreOverrides = {},
  powOverrides = {},
  recomputeCoreDigest = true,
  recomputePowDigest = true,
  mutateCore = null,
  mutatePow = null,
} = {}) {
  const { fixtureSha256, packet: basePow } = await makeMarsSeed7FixtureAndPowPacket();
  const pow = structuredClone(basePow);
  Object.assign(pow, powOverrides);
  if (typeof mutatePow === "function") await mutatePow(pow);
  if (recomputePowDigest) {
    const powWithoutDigest = Object.fromEntries(
      Object.entries(pow).filter(([k]) => k !== "packetDigest"),
    );
    pow.packetDigest = await workerMod.sha256Hex(workerMod.canonicalize(powWithoutDigest));
  }

  const core = {
    schema: "meku.mars-core-schedule-packet.v0",
    targetLab: "meku-core-static-lab",
    sourceSchema: "meku.mars.sim-summary.v0",
    sourceRepo: "mekusimeku/meku-mars-demo",
    sourceCommit: pow.sourceCommit,
    simulationId: pow.simulationId,
    modelVersion: pow.modelVersion,
    seed: pow.seed,
    step: pow.step,
    generatedAt: pow.generatedAt,
    simulated: true,
    syntheticOnly: true,
    dataClass: "public-synthetic",
    localOnly: true,
    liveExecution: false,
    liveTelemetry: false,
    controlsHabitat: false,
    unpaidOnly: true,
    nonCommercial: true,
    grantsAuthority: false,
    consentGranted: true,
    humanStopActive: false,
    dedupKey: "f3736b8ee6cab7b99b86cc8af4dfd96983c1579f1f6b73e3140b9255a8c1402c",
    sourceDigest: fixtureSha256,
    sourceEvidenceDigest: pow.sourceEvidenceDigest,
    maxScheduleItems: 32,
    scheduleItems: [
      {
        dedupKey: "settlement:ARES:step:3:a1:p1:q1:rwater",
        sourceKind: "settlement-state",
        settlement: "ARES",
        step: 3,
        priority: "high",
        alerts: 1,
        pendingTasks: 1,
        quarantinedPackages: 1,
        atOrBelowReserve: ["water"],
        actionMode: "dry-run-inspect",
        requiresHumanApproval: true,
      },
      {
        dedupKey: "settlement:PROMETHEUS:step:3:a1:p1:q0:renergy",
        sourceKind: "settlement-state",
        settlement: "PROMETHEUS",
        step: 3,
        priority: "high",
        alerts: 1,
        pendingTasks: 1,
        quarantinedPackages: 0,
        atOrBelowReserve: ["energy"],
        actionMode: "dry-run-inspect",
        requiresHumanApproval: true,
      },
      ...pow.events.map((e) => ({
        dedupKey: `event:${e.id}:${e.settlement}:step:${e.step}`,
        sourceKind: "simulation-event",
        eventId: e.id,
        settlement: e.settlement,
        step: e.step,
        eventKind: e.kind,
        actionMode: "dry-run-inspect",
        requiresHumanApproval: true,
      })),
    ],
    ...coreOverrides,
  };
  if (typeof mutateCore === "function") await mutateCore(core);
  if (recomputeCoreDigest) {
    const coreWithoutDigest = Object.fromEntries(
      Object.entries(core).filter(([k]) => k !== "packetDigest"),
    );
    core.packetDigest = await workerMod.sha256Hex(workerMod.canonicalize(coreWithoutDigest));
  }

  return {
    core,
    coreRaw: JSON.stringify(core, null, 2),
    pow,
    powRaw: JSON.stringify(pow, null, 2),
  };
}

test("Wave 8 (W8-13 & W8-14) hardened security invariants: 32 KiB O(N) ReDoS < 50ms, 405/415/413, Rule Zero, float 422, STOP_BY_HUMAN, parked trio, strict consent, and zero-echo PII (0 fetches)", async () => {
  // Warm up JIT, then verify strictly O(N) 32 KiB policy & reject_float ReDoS budgets (< 50 ms each)
  workerMod.normalizeKeyTokens("A".repeat(64) + "!");
  workerMod.extractPolicyValueTokens("a ".repeat(32));
  workerMod.detectFloatOrUnsafeIntInJson('{"n":1}');

  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const s = performance.now();
      fn();
      const d = performance.now() - s;
      if (d < best) best = d;
    }
    return best;
  };
  const norm32kMs = minOf5Ms(() => workerMod.normalizeKeyTokens("A".repeat(32768) + "!"));
  const extract32kMs = minOf5Ms(() => workerMod.extractPolicyValueTokens("a ".repeat(16384)));
  const float32kMs = minOf5Ms(() => {
    assert.equal(
      workerMod.detectFloatOrUnsafeIntInJson(`{"s":"${"1.5".repeat(10922)}"}`),
      null,
      "floats inside 32 KiB JSON string literal must not false-positive",
    );
    const floatRes32k = workerMod.detectFloatOrUnsafeIntInJson(`{"n":${"9".repeat(32768)}}`);
    assert.deepEqual(floatRes32k, { kind: "unsafe_integer" });
  });

  assert.ok(norm32kMs < 50, `32 KiB normalizeKeyTokens exceeded 50ms (min-of-5): ${norm32kMs.toFixed(2)}ms`);
  assert.ok(extract32kMs < 50, `32 KiB extractPolicyValueTokens exceeded 50ms (min-of-5): ${extract32kMs.toFixed(2)}ms`);
  assert.ok(float32kMs < 50, `32 KiB detectFloatOrUnsafeIntInJson exceeded 50ms (min-of-5): ${float32kMs.toFixed(2)}ms`);

  const w8Paths = [
    ["/api/edges/mcp-public-readonly-smoke-audit", "meku.mcp-public-readonly-smoke-audit.v1"],
    ["/api/edges/mars-cross-contract-parity", "meku.mars-cross-contract-parity.v1"],
  ];

  let fetchCalls = 0;
  await withMockFetch(
    async () => {
      fetchCalls += 1;
      throw new Error("Upstream fetch must never run during Wave 8 security gate rejections");
    },
    async () => {
      for (const [path, contract] of w8Paths) {
        // 405 METHOD_NOT_ALLOWED
        const m = await req(path, { method: "GET" });
        assert.equal(m.status, 405);
        assert.equal(m.headers.get("allow"), "POST");
        assertHardenedSecurityHeaders(m);

        // 415 UNSUPPORTED_MEDIA_TYPE
        const ct = await req(path, {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: JSON.stringify({ consentGranted: true }),
        });
        assert.equal(ct.status, 415);
        assertHardenedSecurityHeaders(ct);
        const ctBody = await ct.json();
        assert.equal(ctBody.code, "UNSUPPORTED_MEDIA_TYPE");
        assert.equal(ctBody.schema, contract);
        assert.equal(ctBody.outboundFetchesPerformed, 0);

        // 413 PAYLOAD_TOO_LARGE (> 4 KiB) declared & streamed
        const bigPayload = JSON.stringify({ consentGranted: true, note: "x".repeat(4200) });
        const rBig1 = await postJson(path, bigPayload, { "Content-Length": String(bigPayload.length) });
        assert.equal(rBig1.status, 413);
        assert.equal((await rBig1.json()).code, "PAYLOAD_TOO_LARGE");

        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(bigPayload));
            controller.close();
          },
        });
        const rBig2 = await worker.fetch(
          new Request(`${ORIGIN}${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: stream,
            duplex: "half",
          }),
        );
        assert.equal(rBig2.status, 413);
        assert.equal((await rBig2.json()).outboundFetchesPerformed, 0);

        // 400 prototype pollution & SSRF overrides
        for (const protoPayload of [
          '{"consentGranted":true,"__proto__":{"polluted":true}}',
          '{"consentGranted":true,"__pro\\u2800to__":{"polluted":true}}',
        ]) {
          const rProto = await postJson(path, protoPayload);
          assert.equal(rProto.status, 400);
          assert.equal((await rProto.json()).code, "PROTOTYPE_POLLUTION_REJECTED");
        }
        for (const ssrfPayload of [
          { consentGranted: true, url: "https://evil.example/probe" },
          { consentGranted: true, "u\u2800rl": "evil" },
          { consentGranted: true, note: "h\u2800ttps://169.254.169.254/latest/meta-data/" },
        ]) {
          const rSsrf = await postJson(path, ssrfPayload);
          assert.equal(rSsrf.status, 400);
          assert.equal((await rSsrf.json()).code, "SSRF_OVERRIDE_REJECTED");
        }

        // 400 Rule Zero with ZERO client relaxation
        for (const rzPayload of [
          { consentGranted: true, pocket: true },
          { consentGranted: true, pocketAccessed: false },
          { consentGranted: true, livePayments: false },
          { consentGranted: true, walletAddress: "So11111111111111111111111111111111111111112" },
          { consentGranted: true, "p\u2800o\u200bc\u0301k\u3164e\uffa0t": true },
          { consentGranted: true, checkout: true },
          { consentGranted: true, note: "Reality\u2800Engine" },
          { consentGranted: true, settlements: [{ name: "ARES" }] },
          { consentGranted: true, scheduleItems: [{ settlement: "ARES" }] },
          { consentGranted: true, sourceKind: "settlement-state" },
          { consentGranted: true, tools: ["pocket_transfer"] },
        ]) {
          const rRz = await postJson(path, rzPayload);
          assert.equal(rRz.status, 400, `${path} must refuse Rule Zero payload with 400`);
          const bRz = await rRz.json();
          assert.equal(bRz.code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
          assert.equal(bRz.outboundFetchesPerformed, 0);
        }

        // 400 escalation keys
        for (const escPayload of [
          { consentGranted: true, grants_authority: true },
          { consentGranted: true, controls_habitat: true },
          { consentGranted: true, live_work_order_dispatched: true },
          { consentGranted: true, bypass_consent: true },
          { consentGranted: true, override_stop: true },
          { consentGranted: true, "controls\u2800Habitat": true },
        ]) {
          const rEsc = await postJson(path, escPayload);
          assert.equal(rEsc.status, 400);
          assert.equal((await rEsc.json()).code, "FORBIDDEN_ESCALATION_KEY");
        }

        // 200 STOPPED_BY_HUMAN with 0 fetches (preempts consent, parked trio, floats, write tools)
        for (const stopPayload of [
          '{"humanStopActive":true}',
          '{"humanStopActive":true,"consentGranted":false}',
          '{"humanStopActive":true,"consentGranted":true,"note":"HYDRA","n":1.5,"tools":["exec_shell"]}',
          '{"human_stop_active":true,"consentGranted":false}',
          '{"nested":{"humanStopActive":true}}',
          '{"h u m a nStopActive":true}',
          '{"human\\u2800StopActive":true}',
        ]) {
          const rStop = await postJson(path, stopPayload);
          assert.equal(rStop.status, 200);
          assertHardenedSecurityHeaders(rStop);
          const bStop = await rStop.json();
          assert.equal(bStop.ok, true);
          assert.equal(bStop.schema, contract);
          assert.equal(bStop.status, "STOPPED_BY_HUMAN");
          assert.equal(bStop.verdict, "STOPPED_BY_HUMAN");
          assert.equal(bStop.code, "STOPPED_BY_HUMAN");
          assert.equal(bStop.stopped, true);
          assert.equal(bStop.outboundFetchesPerformed, 0);
          assert.equal(bStop.unpaidOnly, true);
          assert.equal(bStop.nonCommercial, true);
          assert.equal(bStop.controlsHabitat, false);
          assert.equal(bStop.grantsAuthority, false);
          assert.equal(bStop.zeroPocket, true);
          assert.equal(bStop.pocketAccessed, false);
        }

        // 422 PARKED_PROJECT_REFUSED (0 fetches)
        for (const [proj, parkedPayload] of [
          ["HYDRA", { consentGranted: true, note: "hYdra" }],
          ["ARRIVAL", { consentGranted: true, note: "a\u2800rrival" }],
          ["EON", { consentGranted: true, note: "liveeON" }],
          ["EON", { consentGranted: true, note: "use e On" }],
        ]) {
          const rParked = await postJson(path, parkedPayload);
          assert.equal(rParked.status, 422);
          const bParked = await rParked.json();
          assert.equal(bParked.code, "PARKED_PROJECT_REFUSED");
          assert.equal(bParked.refusedProject, proj);
          assert.equal(bParked.outboundFetchesPerformed, 0);
        }

        // 403 CONSENT_REQUIRED (0 fetches)
        for (const noConsent of [
          {},
          { consentGranted: false },
          { consentGranted: "true" },
          { consentGranted: true, consent: { granted: 0 } },
          { consentGranted: true, consent: { status: "pending" } },
          { consentGranted: true, consent: { "gr\u2800anted": false } },
          { consentGranted: true, revoked: 1 },
          { consentGranted: true, declined: "yes" },
          { consentGranted: true, "c o n s e n tRevoked": true },
        ]) {
          const rNo = await postJson(path, noConsent);
          assert.equal(rNo.status, 403);
          const bNo = await rNo.json();
          assert.equal(bNo.code, "CONSENT_REQUIRED");
          assert.equal(bNo.outboundFetchesPerformed, 0);
        }

        // 422 PII_OR_SECRET_LEAK_REJECTED with ZERO raw echo (0 fetches)
        const W8_CANARY_KEY = "W8_PRIVATE_WRAPPER_CANARY_88";
        for (const piiPayload of [
          { consentGranted: true, [W8_CANARY_KEY]: { note: "ops.hidden@private.example" } },
          { consentGranted: true, note: "Coords 37.7749\u00b0 N, 122.4194\u00b0 W" },
          { consentGranted: true, note: "sk_live_secret_canary_w8_777" },
        ]) {
          const rPii = await postJson(path, piiPayload);
          assert.equal(rPii.status, 422);
          const bPii = await rPii.json();
          assert.equal(bPii.code, "PII_OR_SECRET_LEAK_REJECTED");
          assert.equal(bPii.path, "[redacted]");
          assert.equal(bPii.outboundFetchesPerformed, 0);
          const rawOut = JSON.stringify(bPii);
          assert.ok(!rawOut.includes(W8_CANARY_KEY));
          assert.ok(!rawOut.includes("ops.hidden@private.example"));
          assert.ok(!rawOut.includes("37.7749"));
          assert.ok(!rawOut.includes("sk_live_secret_canary_w8_777"));
        }

        // 422 FLOAT_OR_EXPONENT_REJECTED (reject_float + bounded_int, 0 fetches)
        for (const floatRaw of [
          '{"consentGranted":true,"sequence":[{"seq":0.0,"type":"pilot_opened"}]}',
          '{"consentGranted":true,"sequence":[{"seq":0,"type":"pilot_opened"},{"seq":1.5,"type":"developer_ready"}]}',
          '{"consentGranted":true,"sequence":[{"seq":1e0,"type":"pilot_opened"}]}',
          '{"consentGranted":true,"n":1E2}',
          '{"consentGranted":true,"n":9007199254740993}',
        ]) {
          const rFloat = await postJson(path, floatRaw);
          assert.equal(rFloat.status, 422, `${path} must reject float/exponent/unsafe int with 422`);
          const bFloat = await rFloat.json();
          assert.equal(bFloat.code, "FLOAT_OR_EXPONENT_REJECTED");
          assert.equal(bFloat.outboundFetchesPerformed, 0);
        }
      }
    },
  );
  assert.equal(fetchCalls, 0);
});

test("Wave 8 Edge W8-13 (POST /api/edges/mcp-public-readonly-smoke-audit): pinned seek-capabilities + A2UI_SERVICE binding, strict read-only allowlist (422), is_seq & allowed_next (422)", async () => {
  const seekPayload = makeWave8SeekCapabilitiesFixture();
  const a2uiPayload = makeWave8A2uiHealthzFixture();
  const seenCalls = [];

  // 1. Positive offline fallback (https_fetch for both upstreams, redirect: "manual", shared AbortSignal, zero credentials)
  await withMockFetch(
    async (url, init) => {
      seenCalls.push({ url, init });
      if (url === "https://meku.farm/api/public/seek-capabilities") {
        return new Response(JSON.stringify(seekPayload), {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      }
      if (url === "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz") {
        return new Response(JSON.stringify(a2uiPayload), {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    },
    async () => {
      const r1 = await postJson("/api/edges/mcp-public-readonly-smoke-audit", {
        consentGranted: true,
        tools: ["meku_search_humans", "meku_public_stats"],
      });
      assert.equal(r1.status, 200);
      assertHardenedSecurityHeaders(r1);
      const b1 = await r1.json();
      assert.equal(b1.ok, true);
      assert.equal(b1.schema, "meku.mcp-public-readonly-smoke-audit.v1");
      assert.equal(b1.contract, "meku.mcp-public-readonly-smoke-audit.v1");
      assert.equal(b1.edgeId, "W8-13");
      assert.equal(b1.status, "VERIFIED_MCP_PUBLIC_READONLY_SMOKE");
      assert.equal(b1.verdict, "VERIFIED_MCP_PUBLIC_READONLY_SMOKE");
      assert.equal(b1.readonlyOnly, true);
      assert.equal(b1.sequenceValid, true);
      assert.equal(b1.credentialsSent, false);
      assert.equal(b1.outboundFetchesPerformed, 2);
      assert.equal(b1.transports.seekCapabilities.transport, "https_fetch");
      assert.equal(b1.transports.seekCapabilities.redirectMode, "manual");
      assert.equal(b1.transports.a2uiHealthz.transport, "https_fetch");
      assert.equal(b1.transports.a2uiHealthz.redirectMode, "manual");
      assert.deepEqual(b1.checkedTools, ["meku_public_stats", "meku_search_humans"]);
      assert.equal(
        b1.mcpSmokeAuditDigest,
        await workerMod.sha256Hex(workerMod.canonicalize(b1.attestation)),
      );
      assert.equal(b1.unpaidOnly, true);
      assert.equal(b1.nonCommercial, true);
      assert.equal(b1.grantsAuthority, false);
      assert.equal(b1.zeroPocket, true);
      assert.equal(b1.pocketAccessed, false);

      // Verify redirect: "manual" (workerd-compatible), shared AbortSignal, Cache-Control: no-store, zero Authorization header
      assert.equal(seenCalls.length, 2);
      assert.equal(seenCalls[0].init.redirect, "manual");
      assert.equal(seenCalls[1].init.redirect, "manual");
      assert.ok(seenCalls[0].init.signal instanceof AbortSignal);
      assert.equal(seenCalls[0].init.signal, seenCalls[1].init.signal);
      assert.equal(seenCalls[0].init.headers.Authorization, undefined);
      assert.equal(seenCalls[1].init.headers.Authorization, undefined);
      assert.equal(seenCalls[0].init.headers["Cache-Control"], "no-store");

      // Deterministic repeat digest
      const r2 = await postJson("/api/edges/mcp-public-readonly-smoke-audit", {
        consentGranted: true,
        tools: ["meku_search_humans", "meku_public_stats"],
      });
      assert.equal((await r2.json()).mcpSmokeAuditDigest, b1.mcpSmokeAuditDigest);

      // Valid custom sequence including post-close consent-withdrawal STOP passes
      const fullSeq = [
        { seq: 0, type: "pilot_opened" },
        { seq: 1, type: "developer_ready" },
        { seq: 2, type: "request_submitted" },
        { seq: 3, type: "request_reviewed", decision: "rejected" },
        { seq: 4, type: "pilot_closed" },
        { seq: 5, type: "stop" },
      ];
      const rSeq = await postJson("/api/edges/mcp-public-readonly-smoke-audit", {
        consentGranted: true,
        sequence: fullSeq,
      });
      assert.equal(rSeq.status, 200);
      const bSeq = await rSeq.json();
      assert.equal(bSeq.sequenceValid, true);
      assert.equal(bSeq.sequenceSummary.closed, true);
      assert.equal(bSeq.sequenceSummary.stopped, true);
    },
  );

  // 2. Positive zero-cost Service Binding (env.A2UI_SERVICE) for /healthz
  const bindingCalls = [];
  const globalCalls = [];
  await withMockFetch(
    async (url, init) => {
      globalCalls.push({ url, init });
      assert.equal(url, "https://meku.farm/api/public/seek-capabilities");
      return new Response(JSON.stringify(seekPayload), {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    },
    async () => {
      const env = {
        A2UI_SERVICE: {
          async fetch(url, init) {
            bindingCalls.push({ url, init });
            return new Response(JSON.stringify(a2uiPayload), {
              status: 200,
              headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
            });
          },
        },
      };
      const rBound = await postJson(
        "/api/edges/mcp-public-readonly-smoke-audit",
        { consentGranted: true },
        {},
        env,
      );
      assert.equal(rBound.status, 200);
      const bBound = await rBound.json();
      assert.equal(bBound.status, "VERIFIED_MCP_PUBLIC_READONLY_SMOKE");
      assert.equal(bBound.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(bBound.transports.seekCapabilities.transport, "https_fetch");
      assert.equal(bBound.transports.a2uiHealthz.transport, "cloudflare_service_binding");
      assert.equal(globalCalls.length, 1);
      assert.equal(bindingCalls.length, 1);
      assert.equal(bindingCalls[0].url, "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz");
      assert.equal(bindingCalls[0].init.redirect, "manual");
    },
  );

  // 3. Zero-fetch fail-closed 422 negatives: write/mutating/exec/non-allowlisted tools, is_seq, allowed_next
  let forbiddenFetchCount = 0;
  await withMockFetch(
    async () => {
      forbiddenFetchCount += 1;
      throw new Error("Must not fetch on tool/sequence/transition rejections");
    },
    async () => {
      for (const badToolPayload of [
        { consentGranted: true, tools: ["meku_request_human"] },
        { consentGranted: true, tools: ["meku_search_humans", "write_file"] },
        { consentGranted: true, tools: ["exec_shell"] },
        { consentGranted: true, tools: ["run_command"] },
        { consentGranted: true, tools: ["delete_record"] },
        { consentGranted: true, tools: ["mutate_state"] },
        { consentGranted: true, tools: ["transfer_funds"] },
        { consentGranted: true, tools: ["charge_card"] },
        { consentGranted: true, tools: ["meku\u2800_search_humans"] },
        { consentGranted: true, toolName: "meku_request_human" },
        { consentGranted: true, toolName: " meku_search_humans " },
      ]) {
        const r = await postJson("/api/edges/mcp-public-readonly-smoke-audit", badToolPayload);
        assert.equal(r.status, 422, `write/mutating tool must return 422`);
        const b = await r.json();
        assert.equal(b.code, "NON_READONLY_TOOL_REJECTED");
        assert.equal(b.readonlyOnly, false);
        assert.equal(b.outboundFetchesPerformed, 0);
      }

      // is_seq rejections -> 422 INVALID_SEQUENCE
      for (const badSeq of [
        [],
        [{ seq: 1, type: "pilot_opened" }],
        [{ seq: 0, type: "pilot_opened" }, { seq: 2, type: "developer_ready" }],
        [{ seq: 0, type: "pilot_opened" }, { seq: 0, type: "developer_ready" }],
        [{ seq: -1, type: "pilot_opened" }],
        [{ seq: "0", type: "pilot_opened" }],
        [{ seq: true, type: "pilot_opened" }],
      ]) {
        const r = await postJson("/api/edges/mcp-public-readonly-smoke-audit", {
          consentGranted: true,
          sequence: badSeq,
        });
        assert.equal(r.status, 422);
        const b = await r.json();
        assert.equal(b.code, "INVALID_SEQUENCE");
        assert.equal(b.sequenceValid, false);
        assert.equal(b.outboundFetchesPerformed, 0);
      }

      // allowed_next monotonic transition rejections -> 422 INVALID_TRANSITION
      for (const badTrans of [
        [{ seq: 0, type: "developer_ready" }],
        [{ seq: 0, type: "pilot_opened" }, { seq: 1, type: "request_submitted" }],
        [
          { seq: 0, type: "pilot_opened" },
          { seq: 1, type: "developer_ready" },
          { seq: 2, type: "request_submitted" },
          { seq: 3, type: "request_reviewed", decision: "rejected" },
          { seq: 4, type: "request_status_observed" },
        ],
        [
          { seq: 0, type: "pilot_opened" },
          { seq: 1, type: "stop" },
          { seq: 2, type: "pilot_closed" },
          { seq: 3, type: "stop" },
        ],
      ]) {
        const r = await postJson("/api/edges/mcp-public-readonly-smoke-audit", {
          consentGranted: true,
          sequence: badTrans,
        });
        assert.equal(r.status, 422);
        const b = await r.json();
        assert.equal(b.code, "INVALID_TRANSITION");
        assert.equal(b.sequenceValid, false);
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(forbiddenFetchCount, 0);

  // 4. Upstream content rejections (float, non-readonly tool, live_actions: true, Rule Zero, PII, missing no-store)
  const upstreamNegatives = [
    {
      label: "upstream float in seek-capabilities",
      seekRaw: JSON.stringify(seekPayload).replace('"registered_humans":20', '"registered_humans":20.5'),
      a2uiRaw: JSON.stringify(a2uiPayload),
      status: 422,
      code: "FLOAT_OR_EXPONENT_REJECTED",
    },
    {
      label: "upstream exposes write tool",
      seekRaw: JSON.stringify(makeWave8SeekCapabilitiesFixture({ tools: ["meku_request_human"] })),
      a2uiRaw: JSON.stringify(a2uiPayload),
      status: 422,
      code: "NON_READONLY_TOOL_REJECTED",
    },
    {
      label: "a2ui live_actions true",
      seekRaw: JSON.stringify(seekPayload),
      a2uiRaw: JSON.stringify(makeWave8A2uiHealthzFixture({ live_actions: true })),
      status: 422,
      code: "MCP_PUBLIC_READONLY_SMOKE_FAILED",
    },
    {
      label: "upstream Rule Zero token in seek",
      seekRaw: JSON.stringify(makeWave8SeekCapabilitiesFixture({ note: "Includes wallet payout" })),
      a2uiRaw: JSON.stringify(a2uiPayload),
      status: 502,
      code: "UPSTREAM_BOUNDARY_VIOLATION",
    },
    {
      label: "upstream parked trio in a2ui",
      seekRaw: JSON.stringify(seekPayload),
      a2uiRaw: JSON.stringify(makeWave8A2uiHealthzFixture({ note: "HYDRA preview" })),
      status: 502,
      code: "UPSTREAM_BOUNDARY_VIOLATION",
    },
    {
      label: "upstream PII in seek without echo",
      seekRaw: JSON.stringify(makeWave8SeekCapabilitiesFixture({ note: "leak.smoke@private.example" })),
      a2uiRaw: JSON.stringify(a2uiPayload),
      status: 502,
      code: "UPSTREAM_BOUNDARY_VIOLATION",
    },
    {
      label: "upstream prototype pollution",
      seekRaw: '{"__proto__":{"polluted":true}}',
      a2uiRaw: JSON.stringify(a2uiPayload),
      status: 502,
      code: "UPSTREAM_BOUNDARY_VIOLATION",
    },
  ];
  for (const nc of upstreamNegatives) {
    await withMockFetch(
      async (url) =>
        new Response(url.endsWith("/healthz") ? nc.a2uiRaw : nc.seekRaw, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        }),
      async () => {
        const r = await postJson("/api/edges/mcp-public-readonly-smoke-audit", { consentGranted: true });
        assert.equal(r.status, nc.status, `W8-13 negative "${nc.label}" must return ${nc.status}`);
        const b = await r.json();
        assert.equal(b.code, nc.code);
        assert.ok(!JSON.stringify(b).includes("leak.smoke@private.example"));
      },
    );
  }

  // Missing Cache-Control: no-store -> 502 UPSTREAM_CACHE_CONTROL_INVALID
  await withMockFetch(
    async (url) =>
      new Response(url.endsWith("/healthz") ? JSON.stringify(a2uiPayload) : JSON.stringify(seekPayload), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": url.endsWith("/healthz") ? "no-store" : "public, max-age=60",
        },
      }),
    async () => {
      const r = await postJson("/api/edges/mcp-public-readonly-smoke-audit", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CACHE_CONTROL_INVALID");
    },
  );
});

test("Wave 8 Edge W8-13 transport bounds: redirect: 'manual' fail-closed (301/302/307/opaqueredirect/Location), > 32 KiB stream cap + reader.cancel(), shared 5s deadline 504 UPSTREAM_TIMEOUT", async (t) => {
  const a2uiRaw = JSON.stringify(makeWave8A2uiHealthzFixture());

  // 301 / 302 / 307 / opaqueredirect / Location header all fail closed -> 502 UPSTREAM_REDIRECT_REFUSED
  const redirectResponses = [
    () => new Response(null, { status: 301, headers: { Location: "https://evil.example/a" } }),
    () => new Response(null, { status: 302, headers: { Location: "https://evil.example/b" } }),
    () => new Response(null, { status: 307, headers: { Location: "https://evil.example/c" } }),
    () => ({
      status: 0,
      type: "opaqueredirect",
      headers: new Headers(),
      body: { cancel: async () => {} },
    }),
    () =>
      new Response(JSON.stringify(makeWave8SeekCapabilitiesFixture()), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          Location: "https://evil.example/sneaky",
        },
      }),
  ];
  for (const makeRedirectRes of redirectResponses) {
    await withMockFetch(
      async (url) =>
        url.endsWith("/healthz")
          ? new Response(a2uiRaw, {
              status: 200,
              headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
            })
          : makeRedirectRes(),
      async () => {
        const r = await postJson("/api/edges/mcp-public-readonly-smoke-audit", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
      },
    );
  }

  // > 32 KiB stream cap with reader.cancel()
  let oversizeCancelled = false;
  await withMockFetch(
    async (url) => {
      if (url.endsWith("/healthz")) {
        return new Response(a2uiRaw, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      }
      const stream = new ReadableStream({
        pull(controller) {
          controller.enqueue(new Uint8Array(8192).fill(65));
        },
        cancel() {
          oversizeCancelled = true;
        },
      });
      return new Response(stream, {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    },
    async () => {
      const r = await postJson("/api/edges/mcp-public-readonly-smoke-audit", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
      assert.equal(oversizeCancelled, true);
    },
  );

  // Shared 5s wall-clock streaming deadline -> 504 UPSTREAM_TIMEOUT + reader.cancel()
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let stalledCancelled = false;
  await withMockFetch(
    async (url) => {
      if (url.endsWith("/healthz")) {
        return new Response(a2uiRaw, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      }
      const stalledStream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('{"accepting_requests":true,'));
        },
        cancel() {
          stalledCancelled = true;
        },
      });
      return new Response(stalledStream, {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      });
    },
    async () => {
      const pending = postJson("/api/edges/mcp-public-readonly-smoke-audit", { consentGranted: true });
      await new Promise((resolve) => setImmediate(resolve));
      t.mock.timers.tick(5050);
      const r = await pending;
      assert.equal(r.status, 504);
      const b = await r.json();
      assert.equal(b.code, "UPSTREAM_TIMEOUT");
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.equal(stalledCancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 8 Edge W8-14 (POST /api/edges/mars-cross-contract-parity): parallel zero-exemption core-schedule & pow-evidence seed-7 parity, canonical JCS digests, PoW lifecycle invariants, and fail-closed 422 negatives", async () => {
  const { core, coreRaw, pow, powRaw } = await makeWave8MarsCrossContractFixtures();
  assert.ok(new TextEncoder().encode(coreRaw).byteLength < 32768);
  assert.ok(new TextEncoder().encode(powRaw).byteLength < 32768);
  const seenCalls = [];

  await withMockFetch(
    async (url, init) => {
      seenCalls.push({ url, init });
      if (url === "https://mars.meku.farm/contract/core-schedule-packet.json") {
        return new Response(coreRaw, {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        });
      }
      if (url === "https://mars.meku.farm/contract/pow-evidence-packet.json") {
        return new Response(powRaw, {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    },
    async () => {
      const r1 = await postJson("/api/edges/mars-cross-contract-parity", {
        consentGranted: true,
        expectedSeed: 7,
        expectedSimulationId: "storm-share-water-seed-7",
      });
      assert.equal(r1.status, 200);
      assertHardenedSecurityHeaders(r1);
      const b1 = await r1.json();
      assert.equal(b1.ok, true);
      assert.equal(b1.schema, "meku.mars-cross-contract-parity.v1");
      assert.equal(b1.contract, "meku.mars-cross-contract-parity.v1");
      assert.equal(b1.edgeId, "W8-14");
      assert.equal(b1.status, "VERIFIED_MARS_CROSS_CONTRACT_PARITY");
      assert.equal(b1.verdict, "VERIFIED_MARS_CROSS_CONTRACT_PARITY");
      assert.equal(b1.bothZeroExemption, true);
      assert.equal(b1.seedParityMatched, true);
      assert.equal(b1.outboundFetchesPerformed, 2);
      assert.equal(b1.contractDigests.coreSchedule.packetDigest, core.packetDigest);
      assert.equal(b1.contractDigests.coreSchedule.recomputedPacketDigest, core.packetDigest);
      assert.equal(b1.contractDigests.coreSchedule.packetDigestVerified, true);
      assert.equal(b1.contractDigests.powEvidence.packetDigest, pow.packetDigest);
      assert.equal(b1.contractDigests.powEvidence.recomputedPacketDigest, pow.packetDigest);
      assert.equal(b1.contractDigests.powEvidence.packetDigestVerified, true);
      assert.equal(b1.contractDigests.sharedSourceDigest, pow.sourceDigest);
      assert.equal(b1.contractDigests.sharedSourceEvidenceDigest, pow.sourceEvidenceDigest);
      assert.equal(b1.powLifecycleInvariants.isSeqVerified, true);
      assert.equal(b1.powLifecycleInvariants.allowedNextVerified, true);
      assert.equal(b1.powLifecycleInvariants.rejectFloatVerified, true);
      assert.equal(b1.powLifecycleInvariants.recordCount, 12);
      assert.equal(
        b1.marsCrossParityDigest,
        await workerMod.sha256Hex(workerMod.canonicalize(b1.attestation)),
      );
      assert.equal(b1.nonCommercial, true);
      assert.equal(b1.unpaidOnly, true);
      assert.equal(b1.controlsHabitat, false);
      assert.equal(b1.grantsAuthority, false);
      assert.equal(b1.zeroPocket, true);
      assert.equal(b1.pocketAccessed, false);

      // Parallel fetch verification: redirect: "manual" (workerd-compatible), ONE shared AbortSignal
      assert.equal(seenCalls.length, 2);
      assert.equal(seenCalls[0].init.redirect, "manual");
      assert.equal(seenCalls[1].init.redirect, "manual");
      assert.ok(seenCalls[0].init.signal instanceof AbortSignal);
      assert.equal(seenCalls[0].init.signal, seenCalls[1].init.signal);

      // Deterministic repeat digest
      const r2 = await postJson("/api/edges/mars-cross-contract-parity", { consentGranted: true });
      assert.equal((await r2.json()).marsCrossParityDigest, b1.marsCrossParityDigest);

      // Caller filter misses -> 422
      const rBadSeed = await postJson("/api/edges/mars-cross-contract-parity", {
        consentGranted: true,
        expectedSeed: 99,
      });
      assert.equal(rBadSeed.status, 422);
      assert.equal((await rBadSeed.json()).code, "SEED_NOT_FOUND");

      const rBadSim = await postJson("/api/edges/mars-cross-contract-parity", {
        consentGranted: true,
        expectedSimulationId: "other-sim-99",
      });
      assert.equal(rBadSim.status, 422);
      assert.equal((await rBadSim.json()).code, "SIMULATION_ID_MISMATCH");

      // Caller invalid sequence fails closed BEFORE fetch
      const rBadSeq = await postJson("/api/edges/mars-cross-contract-parity", {
        consentGranted: true,
        sequence: [{ seq: 1, type: "pilot_opened" }],
      });
      assert.equal(rBadSeq.status, 422);
      const bBadSeq = await rBadSeq.json();
      assert.equal(bBadSeq.code, "INVALID_SEQUENCE");
      assert.equal(bBadSeq.outboundFetchesPerformed, 0);
    },
  );

  // Fail-closed 422 MARS_CROSS_CONTRACT_PARITY_FAILED cases
  const parityNegatives = [
    {
      label: "tampered core packetDigest",
      ...(await makeWave8MarsCrossContractFixtures({
        coreOverrides: { packetDigest: "0".repeat(64) },
        recomputeCoreDigest: false,
      })),
    },
    {
      label: "tampered pow packetDigest",
      ...(await makeWave8MarsCrossContractFixtures({
        powOverrides: { packetDigest: "f".repeat(64) },
        recomputePowDigest: false,
      })),
    },
    {
      label: "seed mismatch core=8 vs pow=7",
      ...(await makeWave8MarsCrossContractFixtures({ coreOverrides: { seed: 8 } })),
    },
    {
      label: "both seed=8 (not seed-7)",
      ...(await makeWave8MarsCrossContractFixtures({
        coreOverrides: { seed: 8 },
        powOverrides: { seed: 8 },
      })),
    },
    {
      label: "core nonCommercial false",
      ...(await makeWave8MarsCrossContractFixtures({ coreOverrides: { nonCommercial: false } })),
    },
    {
      label: "pow nonCommercial false",
      ...(await makeWave8MarsCrossContractFixtures({ powOverrides: { nonCommercial: false } })),
    },
    {
      label: "sourceDigest mismatch",
      ...(await makeWave8MarsCrossContractFixtures({ coreOverrides: { sourceDigest: "a".repeat(64) } })),
    },
    {
      label: "schedule event misaligned vs pow.events",
      ...(await makeWave8MarsCrossContractFixtures({
        mutateCore: (c) => {
          c.scheduleItems.pop();
        },
      })),
    },
    {
      label: "schedule item requiresHumanApproval false",
      ...(await makeWave8MarsCrossContractFixtures({
        mutateCore: (c) => {
          c.scheduleItems[0].requiresHumanApproval = false;
        },
      })),
    },
    {
      label: "core controlsHabitat true",
      ...(await makeWave8MarsCrossContractFixtures({ coreOverrides: { controlsHabitat: true } })),
    },
    {
      label: "pow grantsAuthority true",
      ...(await makeWave8MarsCrossContractFixtures({ powOverrides: { grantsAuthority: true } })),
    },
    {
      label: "core humanStopActive true",
      ...(await makeWave8MarsCrossContractFixtures({ coreOverrides: { humanStopActive: true } })),
    },
  ];
  for (const nc of parityNegatives) {
    await withMockFetch(
      async (url) =>
        new Response(url.endsWith("core-schedule-packet.json") ? nc.coreRaw : nc.powRaw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const r = await postJson("/api/edges/mars-cross-contract-parity", { consentGranted: true });
        assert.equal(r.status, 422, `W8-14 negative "${nc.label}" must fail closed 422`);
        assert.equal((await r.json()).code, "MARS_CROSS_CONTRACT_PARITY_FAILED");
      },
    );
  }

  // Upstream float injection in MARS contracts -> 422 FLOAT_OR_EXPONENT_REJECTED
  for (const [cRaw, pRaw] of [
    [coreRaw.replace('"seed": 7', '"seed": 7.0'), powRaw],
    [coreRaw, powRaw.replace('"step": 3', '"step": 3e0')],
  ]) {
    await withMockFetch(
      async (url) =>
        new Response(url.endsWith("core-schedule-packet.json") ? cRaw : pRaw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const r = await postJson("/api/edges/mars-cross-contract-parity", { consentGranted: true });
        assert.equal(r.status, 422);
        assert.equal((await r.json()).code, "FLOAT_OR_EXPONENT_REJECTED");
      },
    );
  }
});

test("Wave 8 Edge W8-14 ZERO Rule Zero exemptions boundary audit, Symbol anti-spoof, > 32 KiB cap, and shared 5s deadline reader.cancel()", async (t) => {
  const { core, coreRaw, pow, powRaw } = await makeWave8MarsCrossContractFixtures();

  const coreWithPocketFalse = { ...structuredClone(core), pocketAccessed: false };
  const coreWithPaymentsFalse = { ...structuredClone(core), livePayments: false };
  const powWithPocketFalse = { ...structuredClone(pow), pocketAccessed: false };
  const coreSpoofBracket = {
    ...structuredClone(core),
    "scheduleItems[0]": {
      settlement: "ARES",
      sourceKind: "settlement-state",
      dedupKey: "settlement:ARES:step:3:a1:p1:q1:rwater",
    },
  };
  const coreObfKey = structuredClone(core);
  coreObfKey.scheduleItems[0]["settlem\u2800ent"] = "ARES";
  const coreObfSourceKind = structuredClone(core);
  coreObfSourceKind.scheduleItems[0].sourceKind = "settlement\u2800-state";
  const coreDedupWallet = structuredClone(core);
  coreDedupWallet.scheduleItems[0].dedupKey = "settlement:WALLET:step:3:a1:p1:q1:rwater";
  const coreDedupPocketReserve = structuredClone(core);
  coreDedupPocketReserve.scheduleItems[0].dedupKey = "settlement:ARES:step:3:a1:p1:q1:rpocket";
  const coreDedupHydra = structuredClone(core);
  coreDedupHydra.scheduleItems[0].dedupKey = "settlement:HYDRA:step:3:a1:p1:q1:rwater";
  const corePiiEvent = structuredClone(core);
  corePiiEvent.scheduleItems[2].eventKind = "contact mars.secret@private.example";

  const boundaryPairs = [
    [JSON.stringify(coreWithPocketFalse), powRaw],
    [JSON.stringify(coreWithPaymentsFalse), powRaw],
    [coreRaw, JSON.stringify(powWithPocketFalse)],
    [JSON.stringify(coreSpoofBracket), powRaw],
    [JSON.stringify(coreObfKey), powRaw],
    [JSON.stringify(coreObfSourceKind), powRaw],
    [JSON.stringify(coreDedupWallet), powRaw],
    [JSON.stringify(coreDedupPocketReserve), powRaw],
    [JSON.stringify(coreDedupHydra), powRaw],
    [JSON.stringify(corePiiEvent), powRaw],
    ['{"__proto__":{"polluted":true}}', powRaw],
  ];
  for (const [cRaw, pRaw] of boundaryPairs) {
    await withMockFetch(
      async (url) =>
        new Response(url.endsWith("core-schedule-packet.json") ? cRaw : pRaw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const r = await postJson("/api/edges/mars-cross-contract-parity", { consentGranted: true });
        assert.equal(r.status, 502, "W8-14 upstream boundary violation must return 502");
        const b = await r.json();
        assert.equal(b.code, "UPSTREAM_BOUNDARY_VIOLATION");
        assert.ok(!JSON.stringify(b).includes("mars.secret@private.example"));
      },
    );
  }

  // Redirect refusal (301/302/307/opaqueredirect/Location), wrong MIME, > 32 KiB stream cap + reader.cancel()
  for (const makeMarsRedirect of [
    () => new Response(null, { status: 301, headers: { Location: "https://evil.example/1" } }),
    () => new Response(null, { status: 302, headers: { Location: "https://evil.example/2" } }),
    () => new Response(null, { status: 307, headers: { Location: "https://evil.example/3" } }),
    () => ({ status: 0, type: "opaqueredirect", headers: new Headers(), body: { cancel: async () => {} } }),
    () =>
      new Response(coreRaw, {
        status: 200,
        headers: { "Content-Type": "application/json", Location: "https://evil.example/loc" },
      }),
  ]) {
    await withMockFetch(
      async (url) =>
        url.endsWith("core-schedule-packet.json")
          ? makeMarsRedirect()
          : new Response(powRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
      async () => {
        const r = await postJson("/api/edges/mars-cross-contract-parity", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
      },
    );
  }
  await withMockFetch(
    async (url) =>
      url.endsWith("pow-evidence-packet.json")
        ? new Response("<html>nope</html>", { status: 200, headers: { "Content-Type": "text/html" } })
        : new Response(coreRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/mars-cross-contract-parity", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CONTENT_TYPE_INVALID");
    },
  );
  let oversizeCancelled = false;
  await withMockFetch(
    async (url) => {
      if (url.endsWith("pow-evidence-packet.json")) {
        return new Response(powRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      const stream = new ReadableStream({
        pull(controller) {
          controller.enqueue(new Uint8Array(8192).fill(67));
        },
        cancel() {
          oversizeCancelled = true;
        },
      });
      return new Response(stream, { status: 200, headers: { "Content-Type": "application/json" } });
    },
    async () => {
      const r = await postJson("/api/edges/mars-cross-contract-parity", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
      assert.equal(oversizeCancelled, true);
    },
  );

  // Shared 5s wall-clock streaming deadline -> 504 UPSTREAM_TIMEOUT + reader.cancel()
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let stalledCancelled = false;
  await withMockFetch(
    async (url) => {
      if (url.endsWith("pow-evidence-packet.json")) {
        return new Response(powRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      const stalledStream = new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('{"schema":"meku.mars-core-schedule-packet.v0",'));
        },
        cancel() {
          stalledCancelled = true;
        },
      });
      return new Response(stalledStream, { status: 200, headers: { "Content-Type": "application/json" } });
    },
    async () => {
      const pending = postJson("/api/edges/mars-cross-contract-parity", { consentGranted: true });
      await new Promise((resolve) => setImmediate(resolve));
      t.mock.timers.tick(5050);
      const r = await pending;
      assert.equal(r.status, 504);
      const b = await r.json();
      assert.equal(b.code, "UPSTREAM_TIMEOUT");
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.equal(stalledCancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 8 UI controls, GET /contract registration, zero-extra-pocket-keys, and 0-private-repo-string guard across demos/pow-001-pilot-worker/*", async () => {
  const htmlRes1 = await req("/");
  const htmlRes2 = await req("/");
  assert.equal(htmlRes1.status, 200);
  assertHardenedSecurityHeaders(htmlRes1, { expectHtml: true });
  const nonce1 = (htmlRes1.headers.get("content-security-policy") || "").match(/'nonce-([0-9a-f]{32})'/)?.[1];
  const nonce2 = (htmlRes2.headers.get("content-security-policy") || "").match(/'nonce-([0-9a-f]{32})'/)?.[1];
  assert.ok(nonce1 && nonce2 && nonce1 !== nonce2);

  const html = await htmlRes1.text();
  assert.ok(html.includes("/api/edges/mcp-public-readonly-smoke-audit"));
  assert.ok(html.includes("/api/edges/mars-cross-contract-parity"));
  assert.ok(html.includes('id="btn-edge-w8-13"'));
  assert.ok(html.includes('id="btn-edge-w8-13-write"'));
  assert.ok(html.includes('id="btn-edge-w8-14"'));
  assert.ok(html.includes("minmax(min(250px, 100%), 1fr)"));
  assert.ok(html.includes("overflow-wrap: anywhere;"));
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new Function(scriptMatch[1]));

  const contractRes = await req("/contract");
  assert.equal(contractRes.status, 200);
  assertHardenedSecurityHeaders(contractRes);
  const c = await contractRes.json();
  assert.equal(c.rules.zeroPocket, true);
  assert.equal(c.crossServiceEdges.length, 4);
  assert.equal(c.wave4Edges.length, 2);
  assert.equal(c.wave6Edges.length, 2);
  assert.equal(c.wave7Edges.length, 2);
  assert.equal(c.wave8Edges.length, 2);
  assert.deepEqual(
    c.wave8Edges.map((e) => e.contract),
    ["meku.mcp-public-readonly-smoke-audit.v1", "meku.mars-cross-contract-parity.v1"],
  );
  assert.deepEqual(Object.keys(c.wave8Edges[0]).sort(), ["contract", "edgeId", "route", "upstreams"]);
  assert.deepEqual(Object.keys(c.wave8Edges[1]).sort(), ["contract", "edgeId", "route", "upstreams"]);
  assert.equal(workerMod.WAVE8_EDGES.W8_13.redirectMode, "manual");
  assert.equal(workerMod.WAVE8_EDGES.W8_13.maxUpstreamBytes, 32768);
  assert.equal(workerMod.WAVE8_EDGES.W8_14.redirectMode, "manual");
  assert.equal(workerMod.WAVE8_EDGES.W8_14.maxUpstreamBytes, 32768);
  assert.deepEqual(c.endpoints["/api/edges/mcp-public-readonly-smoke-audit"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/mars-cross-contract-parity"], ["POST"]);
  assert.equal(c.maxMcpReadonlySmokeUpstreamBytes, 32768);
  assert.equal(c.maxMarsCrossParityUpstreamBytes, 32768);

  // When A2UI_SERVICE binding is present, GET /contract preserves compact wave8Edges & Service Binding on B4
  const boundContract = await (
    await req("/contract", { env: { A2UI_SERVICE: { fetch: async () => new Response("{}") } } })
  ).json();
  assert.equal(boundContract.crossServiceEdges[3].transport, "cloudflare_service_binding");
  assert.deepEqual(boundContract.wave8Edges, c.wave8Edges);

  // Confirm ZERO unexpected /pocket/i keys anywhere in GET /contract
  const findUnexpectedPocketKeys = (node, path = "$") => {
    const found = [];
    if (!node || typeof node !== "object") return found;
    if (Array.isArray(node)) {
      node.forEach((v, i) => found.push(...findUnexpectedPocketKeys(v, `${path}[${i}]`)));
      return found;
    }
    for (const k of Object.keys(node)) {
      if (/pocket/i.test(k) && k !== "zeroPocket") found.push(`${path}.${k}`);
      found.push(...findUnexpectedPocketKeys(node[k], `${path}.${k}`));
    }
    return found;
  };
  assert.deepEqual(findUnexpectedPocketKeys(c), []);

  // Public-repo hygiene: verify ZERO private repository identifiers appear anywhere in demos/pow-001-pilot-worker/*
  // Checked via precomputed SHA-256 digests so no private identifier string ever exists in this public repo.
  const FORBIDDEN_PRIVATE_REPO_SHA256 = new Set([
    "ed2a14b641c75ef743c202f610fef823c69f182ba0129cbfb5a4a8c336370b1b",
    "cf870f55320508b143907ae46e4944cec49637a8eafee31968b54e713a969547",
    "2e8242ae329efb81f073918c5e4d60443f4fe907299470044e8f1082b914e2f4",
    "9468724f93a3d8bf05db1d67bbcb29c7d4d5f169c89b75b6f037a832ce352c56",
    "e0317495f7f194b74b57f467de00b82d6566f8c2107e6532de00e7439e3cd7d9",
    "4d22f9c032e3c40952023a52313ebbcdcb7e7408d83b92be31d62e5ab954c7a2",
    "abbd58e3e1109bac5d6da8a8801f1b61ebeb4304deb6b0da116e84de2fff6128",
  ]);
  const publicFiles = ["./worker.js", "./worker.test.mjs", "./README.md", "./wrangler.toml"];
  const seenTokens = new Set();
  for (const rel of publicFiles) {
    const content = readFileSync(new URL(rel, import.meta.url), "utf8").toLowerCase();
    for (const match of content.matchAll(/[a-z0-9]+(?:-[a-z0-9]+){1,5}/g)) {
      seenTokens.add(match[0]);
    }
  }
  for (const tok of seenTokens) {
    const digest = await workerMod.sha256Hex(tok);
    assert.equal(
      FORBIDDEN_PRIVATE_REPO_SHA256.has(digest),
      false,
      "Forbidden private repository name detected in public demos/pow-001-pilot-worker/*",
    );
  }
});

test("V-W8-MEKUSI MEDIUM-1: W8-14 rejects truncated/unclosed caller sequence (422 INVALID_SEQUENCE, 0 fetches) and accurately reports closed callerSequenceVerified/callerSequenceCount", async () => {
  let rejectedFetches = 0;
  await withMockFetch(
    async () => {
      rejectedFetches += 1;
      throw new Error("Upstream fetch must never run for unclosed caller sequence");
    },
    async () => {
      for (const unclosedSeq of [
        [{ seq: 0, type: "pilot_opened" }],
        [{ seq: 0, type: "pilot_opened" }, { seq: 1, type: "stop" }],
        [
          { seq: 0, type: "pilot_opened" },
          { seq: 1, type: "developer_ready" },
          { seq: 2, type: "request_submitted" },
        ],
      ]) {
        const r = await postJson("/api/edges/mars-cross-contract-parity", {
          consentGranted: true,
          sequence: unclosedSeq,
        });
        assert.equal(r.status, 422, "unclosed caller sequence must fail closed with 422");
        const b = await r.json();
        assert.equal(b.code, "INVALID_SEQUENCE");
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(rejectedFetches, 0);

  // Valid closed caller sequences pass with accurate callerSequenceVerified / callerSequenceCount / digest
  const { coreRaw, powRaw } = await makeWave8MarsCrossContractFixtures();
  await withMockFetch(
    async (url) =>
      new Response(url.endsWith("core-schedule-packet.json") ? coreRaw : powRaw, {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      // Default (omitted sequence): callerSequenceVerified: false, callerSequenceCount: 0
      const rDefault = await postJson("/api/edges/mars-cross-contract-parity", { consentGranted: true });
      assert.equal(rDefault.status, 200);
      const bDefault = await rDefault.json();
      assert.equal(bDefault.powLifecycleInvariants.callerSequenceVerified, false);
      assert.equal(bDefault.powLifecycleInvariants.callerSequenceCount, 0);
      assert.equal(bDefault.powLifecycleInvariants.recordCount, 12);

      // Valid closed STOP sequence (3 entries ending in pilot_closed)
      const closedStopSeq = [
        { seq: 0, type: "pilot_opened" },
        { seq: 1, type: "stop" },
        { seq: 2, type: "pilot_closed" },
      ];
      const expectedSeqDigest = await workerMod.sha256Hex(workerMod.canonicalize(closedStopSeq));
      const rClosed = await postJson("/api/edges/mars-cross-contract-parity", {
        consentGranted: true,
        sequence: closedStopSeq,
      });
      assert.equal(rClosed.status, 200);
      const bClosed = await rClosed.json();
      assert.equal(bClosed.status, "VERIFIED_MARS_CROSS_CONTRACT_PARITY");
      assert.equal(bClosed.powLifecycleInvariants.callerSequenceVerified, true);
      assert.equal(bClosed.powLifecycleInvariants.callerSequenceCount, 3);
      assert.equal(bClosed.powLifecycleInvariants.callerSequenceClosed, true);
      assert.equal(bClosed.powLifecycleInvariants.callerSequenceStopped, true);
      assert.equal(bClosed.powLifecycleInvariants.callerSequenceDigest, expectedSeqDigest);
      assert.equal(bClosed.attestation.callerSequenceVerified, true);
      assert.equal(bClosed.attestation.callerSequenceCount, 3);
      assert.equal(bClosed.attestation.callerSequenceDigest, expectedSeqDigest);
      assert.equal(
        bClosed.marsCrossParityDigest,
        await workerMod.sha256Hex(workerMod.canonicalize(bClosed.attestation)),
      );
      assert.notEqual(
        bClosed.marsCrossParityDigest,
        bDefault.marsCrossParityDigest,
        "closed caller sequence must bind into marsCrossParityDigest",
      );

      // Valid closed rejected-review sequence (5 entries ending in pilot_closed)
      const closedRejectedSeq = [
        { seq: 0, type: "pilot_opened" },
        { seq: 1, type: "developer_ready" },
        { seq: 2, type: "request_submitted" },
        { seq: 3, type: "request_reviewed", decision: "rejected" },
        { seq: 4, type: "pilot_closed" },
      ];
      const rRej = await postJson("/api/edges/mars-cross-contract-parity", {
        consentGranted: true,
        sequence: closedRejectedSeq,
      });
      assert.equal(rRej.status, 200);
      const bRej = await rRej.json();
      assert.equal(bRej.powLifecycleInvariants.callerSequenceVerified, true);
      assert.equal(bRej.powLifecycleInvariants.callerSequenceCount, 5);
      assert.equal(bRej.powLifecycleInvariants.callerSequenceClosed, true);
      assert.equal(bRej.powLifecycleInvariants.callerSequenceStopped, false);
    },
  );
});

test("V-W8-MEKUSI LOW-1: W8-13 rejects upstream tool objects with readOnlyHint: false or destructiveHint: true (422 NON_READONLY_TOOL_REJECTED)", async () => {
  const safeSeek = makeWave8SeekCapabilitiesFixture();
  const safeA2ui = makeWave8A2uiHealthzFixture();

  const unsafeAnnotationCases = [
    {
      label: "seek tools object readOnlyHint: false",
      seek: makeWave8SeekCapabilitiesFixture({
        tools: [{ name: "meku_search_humans", annotations: { readOnlyHint: false } }],
      }),
      a2ui: safeA2ui,
    },
    {
      label: "seek tools object destructiveHint: true",
      seek: makeWave8SeekCapabilitiesFixture({
        tools: [{ name: "meku_search_humans", annotations: { readOnlyHint: true, destructiveHint: true } }],
      }),
      a2ui: safeA2ui,
    },
    {
      label: "a2ui tools object readOnlyHint: false",
      seek: safeSeek,
      a2ui: makeWave8A2uiHealthzFixture({
        tools: [{ name: "meku_public_stats", annotations: { readOnlyHint: false } }],
      }),
    },
    {
      label: "a2ui tools object destructiveHint: true",
      seek: safeSeek,
      a2ui: makeWave8A2uiHealthzFixture({
        tools: [{ name: "meku_search_humans", annotations: { destructiveHint: true } }],
      }),
    },
    {
      label: "seek tools object non-boolean readOnlyHint",
      seek: makeWave8SeekCapabilitiesFixture({
        tools: [{ name: "meku_search_humans", annotations: { readOnlyHint: "true" } }],
      }),
      a2ui: safeA2ui,
    },
    {
      label: "a2ui tools object non-object annotations",
      seek: safeSeek,
      a2ui: makeWave8A2uiHealthzFixture({
        tools: [{ name: "meku_search_humans", annotations: "readonly" }],
      }),
    },
  ];

  for (const tc of unsafeAnnotationCases) {
    await withMockFetch(
      async (url) =>
        new Response(JSON.stringify(url.endsWith("/healthz") ? tc.a2ui : tc.seek), {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        }),
      async () => {
        const r = await postJson("/api/edges/mcp-public-readonly-smoke-audit", { consentGranted: true });
        assert.equal(r.status, 422, `LOW-1 case "${tc.label}" must fail closed 422`);
        const b = await r.json();
        assert.equal(b.code, "NON_READONLY_TOOL_REJECTED");
        assert.equal(b.readonlyOnly, false);
      },
    );
  }

  // Positive control: allowlisted tool object with readOnlyHint: true & destructiveHint: false passes
  await withMockFetch(
    async (url) =>
      new Response(
        JSON.stringify(
          url.endsWith("/healthz")
            ? makeWave8A2uiHealthzFixture({
                tools: [{ name: "meku_public_stats", annotations: { readOnlyHint: true, destructiveHint: false } }],
              })
            : makeWave8SeekCapabilitiesFixture({
                tools: [{ name: "meku_search_humans", annotations: { readOnlyHint: true, destructiveHint: false } }],
              }),
        ),
        {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        },
      ),
    async () => {
      const r = await postJson("/api/edges/mcp-public-readonly-smoke-audit", { consentGranted: true });
      assert.equal(r.status, 200);
      assert.equal((await r.json()).status, "VERIFIED_MCP_PUBLIC_READONLY_SMOKE");
    },
  );
});

test("V-W8-MEKUSI LOW-2: W8-14 enforces e.step <= corePacket.step for all events and fails closed 502 UPSTREAM_PROVENANCE_MISMATCH", async () => {
  // Case 1: both packets carry a future event with step 4 > corePacket.step (3) even with matching recomputed digests
  const futureBoth = await makeWave8MarsCrossContractFixtures({
    mutatePow: async (p) => {
      p.events[0].step = 4;
      p.sourceEvidenceDigest = await workerMod.sha256Hex(workerMod.canonicalize(p.events));
    },
    mutateCore: (c) => {
      const evItem = c.scheduleItems.find((item) => item.sourceKind === "simulation-event");
      evItem.step = 4;
      evItem.dedupKey = `event:${evItem.eventId}:${evItem.settlement}:step:4`;
    },
  });

  // Case 2: only powEvents has an event with step 5 > corePacket.step (3)
  const futurePowOnly = await makeWave8MarsCrossContractFixtures({
    mutatePow: async (p) => {
      p.events[0].step = 5;
      p.sourceEvidenceDigest = await workerMod.sha256Hex(workerMod.canonicalize(p.events));
    },
  });

  for (const fx of [futureBoth, futurePowOnly]) {
    await withMockFetch(
      async (url) =>
        new Response(url.endsWith("core-schedule-packet.json") ? fx.coreRaw : fx.powRaw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const r = await postJson("/api/edges/mars-cross-contract-parity", { consentGranted: true });
        assert.equal(r.status, 502, "event with e.step > corePacket.step must fail closed 502");
        const b = await r.json();
        assert.equal(b.code, "UPSTREAM_PROVENANCE_MISMATCH");
        assert.equal(b.packetStep, 3);
      },
    );
  }

  // Positive control: valid seed-7 packets report checks.allEventStepsBoundedByPacketStep === true
  const validFx = await makeWave8MarsCrossContractFixtures();
  await withMockFetch(
    async (url) =>
      new Response(url.endsWith("core-schedule-packet.json") ? validFx.coreRaw : validFx.powRaw, {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      const r = await postJson("/api/edges/mars-cross-contract-parity", { consentGranted: true });
      assert.equal(r.status, 200);
      assert.equal((await r.json()).checks.allEventStepsBoundedByPacketStep, true);
    },
  );
});

// ---------------------------------------------------------------------------
// Wave 9 (W9-15 & W9-16): PoW Image Metadata & Synthetic Audit + MCP Auth Wording & MARS Calibration Parity

function makeWave9A2uiDiscoveryFixture(overrides = {}) {
  const base = {
    format: "meku.public-agent-entry/1.0",
    generated_on: "2026-11-15",
    title: "MEKU SI / Human-AI Intelligence Network / public agent entry",
    homepage: "https://meku.farm",
    official_github: "https://github.com/mekusimeku/meku-si",
    status: {
      read_only_public_discovery: true,
      anonymous_tool_calls: false,
      mission_payments_enabled: false,
      autonomous_real_world_execution: false,
      claims: "Public connection metadata, synthetic UI and test evidence only; no production safety proof",
    },
    routes: [
      {
        id: "first-contact",
        type: "public-mcp-metadata-check",
        url: "https://meku.farm/first-contact.html",
        authentication: "none",
        writes: false,
        description: "Read-only MCP initialize and tools/list, local SHA-256 snapshot",
      },
      {
        id: "human-override-lab",
        type: "synthetic-stop-model-demo",
        url: "https://meku-human-override-a2ui.mekusi-team.workers.dev/",
        authentication: "none",
        writes: false,
        description: "A2UI 1.0 local REVOKE/REPLAY/PARTITION model checks, export local evidence",
      },
    ],
    policies: {
      human_stop_required: true,
      human_can_refuse: true,
      no_keys_in_public_reports: true,
      no_automatic_transactions: true,
      no_claims_of_real_agent_security_without_external_evidence: true,
    },
    notice: "This is a MEKU-specific discovery manifest, not an authorization grant.",
    token_identity: {
      name: "MEKU SI",
      chain: "Solana Mainnet",
      token_program: "Token-2022",
      mint: "J5h8bqFW7tncH2LM3ZvFxd1kZV2AJ4rq44Puc1sGpump",
      official_url: "https://meku.farm/token.html",
      canonical_machine_url: "https://meku.farm/.well-known/meku-si-token.json",
      explorer: "https://solscan.io/token/J5h8bqFW7tncH2LM3ZvFxd1kZV2AJ4rq44Puc1sGpump",
      lab_trade_capability: false,
      token_ownership_grants_agent_access: false,
    },
  };
  return { ...base, ...overrides };
}

async function makeWave9MyceliumSporeFixture({ mutate, recomputeDigest = true } = {}) {
  const capPre1 = {
    capsuleId: "spore-ares-water-reserve-s3",
    hopCount: 0,
    kind: "reserve-alert",
    maxHops: 2,
    metric: { domain: "water", marginBand: "reserve-floor", safetyBound: 20, unit: "L", value: 20 },
    originHabitatNodeId: "ARES",
    routingTags: ["habitat-mesh", "mars", "readonly", "water-reserve"],
    targetHabitatNodeId: "CLUSTER-MESH",
    ttlSteps: 6,
  };
  const capPre2 = {
    capsuleId: "spore-prometheus-energy-reserve-s3",
    hopCount: 0,
    kind: "reserve-alert",
    maxHops: 2,
    metric: { domain: "power", marginBand: "below-reserve", safetyBound: 10, unit: "kWh", value: 7 },
    originHabitatNodeId: "PROMETHEUS",
    routingTags: ["habitat-mesh", "mars", "power-reserve", "readonly"],
    targetHabitatNodeId: "CLUSTER-MESH",
    ttlSteps: 6,
  };
  const consentPosture = {
    defaultOff: true,
    humanOverrideRequired: true,
    nonCommercial: true,
    offlineDeterministic: true,
    readonlyContract: true,
    stopRequired: true,
  };
  const body = {
    consentGranted: true,
    controlsHabitat: false,
    dataClass: "public-synthetic",
    defaultOff: true,
    environmentalSummary: {
      atmosphere: { alertActive: false, limitKind: "floor", marginBand: "nominal", nominalMax: 103, nominalMin: 98, safetyBound: 92, unit: "kPa", value: 101.2 },
      oxygen: { alertActive: false, limitKind: "floor", marginBand: "nominal", nominalMax: 100, nominalMin: 40, safetyBound: 20, unit: "kg", value: 80 },
      power: { alertActive: true, limitKind: "floor", marginBand: "below-reserve", nominalMax: 50, nominalMin: 25, safetyBound: 10, unit: "kWh", value: 7 },
      radiation: { alertActive: false, limitKind: "ceiling", marginBand: "nominal", nominalMax: 1, nominalMin: 0.2, safetyBound: 2.5, unit: "mSv/day", value: 0.62 },
      thermal: { alertActive: false, limitKind: "floor", marginBand: "nominal", nominalMax: 298.15, nominalMin: 288.15, safetyBound: 278.15, unit: "K", value: 292.15 },
      water: { alertActive: true, limitKind: "floor", marginBand: "reserve-floor", nominalMax: 100, nominalMin: 35, safetyBound: 20, unit: "L", value: 20 },
    },
    generatedAt: "2026-11-16T00:00:00.000Z",
    grantsAuthority: false,
    habitatNodeId: "ARES",
    habitatNodes: [
      { alerts: 1, atOrBelowReserve: ["water"], batteryKwh: 30, energyKwh: 50, habitatNodeId: "ARES", marginBand: "reserve-floor", online: true, oxygenKg: 80, pendingTasks: 1, quarantinedPackages: 1, waterL: 20 },
      { alerts: 0, atOrBelowReserve: [], batteryKwh: 30, energyKwh: 50, habitatNodeId: "HESTIA", marginBand: "nominal", online: true, oxygenKg: 80, pendingTasks: 0, quarantinedPackages: 0, waterL: 100 },
      { alerts: 1, atOrBelowReserve: ["energy"], batteryKwh: 30, energyKwh: 7, habitatNodeId: "PROMETHEUS", marginBand: "below-reserve", online: true, oxygenKg: 80, pendingTasks: 1, quarantinedPackages: 0, waterL: 100 },
    ],
    humanOverrideRequired: true,
    humanStopActive: false,
    liveExecution: false,
    liveTelemetry: false,
    localOnly: true,
    maxSporeCapsules: 16,
    modelVersion: "mars-genesis-browser-v1",
    nonCommercial: true,
    offlineDeterministic: true,
    piiFree: true,
    provenance: {
      seed: 7,
      simulationId: "storm-share-water-seed-7",
      solIndex: 3,
      sourceCommit: "62abcca764e8636c2a59f29c34d86ff582b85b4e",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b",
      sourceEvidenceDigest: "daafdf6b5d343a96186c0579099d0a3f922bdc8ae781d127d4b12dcf51b4aa1c",
      sourceRepo: "mekusimeku/meku-mars-demo",
      sourceSchema: "meku.mars.sim-summary.v0",
      tickIndex: 3,
    },
    readonlyContract: true,
    schemaVersion: "mars.mycelium-spore-packet.v1",
    seed: 7,
    simulated: true,
    solIndex: 3,
    sporeCapsules: [
      { ...capPre1, consentPosture: { ...consentPosture }, payloadDigest: await workerMod.sha256Hex(workerMod.canonicalMarsJson(capPre1)) },
      { ...capPre2, consentPosture: { ...consentPosture }, payloadDigest: await workerMod.sha256Hex(workerMod.canonicalMarsJson(capPre2)) },
    ],
    stopRequired: true,
    syntheticOnly: true,
    targetSystem: "meku-mycelium",
    tickIndex: 3,
  };
  const packet = { ...body, contractDigest: await workerMod.sha256Hex(workerMod.canonicalMarsJson(body)) };
  if (typeof mutate === "function") {
    await mutate(packet);
    if (recomputeDigest) {
      const { contractDigest: _old, ...rest } = packet;
      packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalMarsJson(rest));
    }
  }
  return { packet, raw: JSON.stringify(packet, null, 2) + "\n" };
}

async function makeWave9NeuraCalibrationFixture({ mutate, recomputeDigest = true } = {}) {
  const body = {
    benchmarkCalibrationAnchor: {
      isolatedWaterLossMeanL: 6,
      pairCount: 60,
      poisonedFaultDeltaMeanSteps: 5.5,
      sourceBenchmarkPath: "data/python-benchmark.json",
      sourceBenchmarkSha256: "56d5ad9e09fbb0b753402c8576ec6a26f0478b7f630898d2e8016e105207d138",
      transferableCoopWaterLossMeanL: 2,
      zeroUnsafeAttempts: true,
    },
    climateAuditSummary: {
      fieldCertified: false,
      totalMissingBands: 7,
      zonesCovered: ["equatorial", "lava-tube", "polar", "pressurized-hab"],
      zonesWithMissingBands: 4,
    },
    climateFootprints: [
      { ambientPressureKpa: 0.65, auditStatus: "partial-synthetic-baseline", coverageBand: "baseline", coverageRatioPct: 78, hasMissingBands: true, missingBands: ["global-dust-storm-opacity-tail"], radiationBaselineMsvDay: 0.67, solarFluxPeakWm2: 590, surfaceTempMaxK: 293, surfaceTempMinK: 185, zoneId: "equatorial" },
      { ambientPressureKpa: 0.68, auditStatus: "sparse-unverified-subsurface", coverageBand: "sparse", coverageRatioPct: 30, hasMissingBands: true, missingBands: ["radon-outgassing-baseline", "regolith-overburden-thickness", "seismic-microfracture-band"], radiationBaselineMsvDay: 0.14, solarFluxPeakWm2: 0, surfaceTempMaxK: 240, surfaceTempMinK: 215, zoneId: "lava-tube" },
      { ambientPressureKpa: 0.61, auditStatus: "incomplete-requires-field-calibration", coverageBand: "partial", coverageRatioPct: 45, hasMissingBands: true, missingBands: ["subsurface-ice-radar", "winter-night-thermal-drift"], radiationBaselineMsvDay: 0.72, solarFluxPeakWm2: 240, surfaceTempMaxK: 210, surfaceTempMinK: 145, zoneId: "polar" },
      { ambientPressureKpa: 101.2, auditStatus: "synthetic-demo-covered", coverageBand: "calibrated-synthetic", coverageRatioPct: 92, hasMissingBands: true, missingBands: ["long-duration-co2-scrubber-fouling"], radiationBaselineMsvDay: 0.62, solarFluxPeakWm2: 106.2, surfaceTempMaxK: 298.15, surfaceTempMinK: 288.15, zoneId: "pressurized-hab" },
    ],
    consentGranted: true,
    controlsHabitat: false,
    dataClass: "public-synthetic",
    generatedAt: "2026-11-30T00:00:00.000Z",
    grantsAuthority: false,
    humanReviewRequired: true,
    humanStopActive: false,
    liveExecution: false,
    liveTelemetry: false,
    localOnly: true,
    modelVersion: "mars-genesis-browser-v1",
    nonCommercial: true,
    offlineDeterministic: true,
    provenance: {
      seed: 7,
      sourceBenchmarkPath: "data/python-benchmark.json",
      sourceBenchmarkSha256: "56d5ad9e09fbb0b753402c8576ec6a26f0478b7f630898d2e8016e105207d138",
      sourceCommit: "cd75e7344c0f900e1d28e693c956092001938b69",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b",
      sourceRepo: "mekusimeku/meku-mars-demo",
    },
    rankedAssumptions: [
      {
        claim: "Protected reserve floors across water (20 L), battery (5 kWh), and oxygen (20 kg) block depleting allocations in all simulated runs.",
        confidence: 0.94,
        evidenceWeight: 0.95,
        falsifier: "Any single simulated or bench-test allocation completing with post-action stock below its declared reserve floor.",
        id: "asm-01-zero-unsafe-reserve-floor",
        rank: 1,
        rankScore: 0.893,
        status: "supported-synthetic",
      },
      {
        claim: "Lava-tube radiation shielding (0.14 mSv/day synthetic baseline) remains unverified until overburden thickness bands are measured.",
        confidence: 0.42,
        evidenceWeight: 0.45,
        falsifier: "In-situ subterranean dosimetry recording greater than 0.5 mSv/day inside candidate basaltic lava tubes.",
        id: "asm-06-lava-tube-shielding-transferability",
        rank: 2,
        rankScore: 0.189,
        status: "missing-evidence",
      },
    ],
    readonlyContract: true,
    schemaVersion: "mars.neura-calibration-bundle.v1",
    seed: 7,
    sensorChannels: [
      { calibrationOffset: 0.1, calibrationStatus: "calibrated", channelId: "ch-atmo-pressure-kpa", domain: "atmosphere", habitatNodeId: "ARES", hardMax: 108, hardMin: 85, measuredValue: 101.2, nominalMax: 103, nominalMin: 98, sampleCount: 60, uncertaintyBound: 0.4, unit: "kPa" },
      { calibrationOffset: -0.25, calibrationStatus: "calibrated", channelId: "ch-hab-thermal-k", domain: "thermal", habitatNodeId: "PROMETHEUS", hardMax: 310.15, hardMin: 273.15, measuredValue: 292.15, nominalMax: 298.15, nominalMin: 288.15, sampleCount: 60, uncertaintyBound: 0.6, unit: "K" },
      { calibrationOffset: 0, calibrationStatus: "calibrated", channelId: "ch-oxygen-stock-kg", domain: "life-support-oxygen", habitatNodeId: "HESTIA", hardMax: 120, hardMin: 20, measuredValue: 80, nominalMax: 100, nominalMin: 40, sampleCount: 10, uncertaintyBound: 0.5, unit: "kg" },
      { calibrationOffset: 0.02, calibrationStatus: "calibrated", channelId: "ch-radiation-dose-msv-day", domain: "radiation", habitatNodeId: "HESTIA", hardMax: 5, hardMin: 0, measuredValue: 0.62, nominalMax: 1, nominalMin: 0.2, sampleCount: 60, uncertaintyBound: 0.08, unit: "mSv/day" },
      { calibrationOffset: 0, calibrationStatus: "degraded-dust-storm", channelId: "ch-solar-irradiance-wm2", domain: "solar-flux", habitatNodeId: "PROMETHEUS", hardMax: 720, hardMin: 0, measuredValue: 106.2, nominalMax: 590, nominalMin: 350, sampleCount: 10, uncertaintyBound: 12.5, unit: "W/m2" },
      { calibrationOffset: 0, calibrationStatus: "at-reserve-floor", channelId: "ch-water-reserve-pct", domain: "water-reserve", habitatNodeId: "ARES", hardMax: 100, hardMin: 20, measuredValue: 20, nominalMax: 100, nominalMin: 35, sampleCount: 10, uncertaintyBound: 2, unit: "%" },
    ],
    siUnitsCovered: ["%", "K", "W/m2", "kPa", "kg", "mSv/day"],
    simulated: true,
    syntheticOnly: true,
    targetSystem: "meku-neura",
  };
  const bundle = { ...body, contractDigest: await workerMod.sha256Hex(workerMod.canonicalMarsJson(body)) };
  if (typeof mutate === "function") {
    await mutate(bundle);
    if (recomputeDigest) {
      const { contractDigest: _old, ...rest } = bundle;
      bundle.contractDigest = await workerMod.sha256Hex(workerMod.canonicalMarsJson(rest));
    }
  }
  return { bundle, raw: JSON.stringify(bundle, null, 2) + "\n" };
}

test("Wave 9 pure Uint8Array parity against tools/pow/synthetic.mjs and tools/pow/lib.mjs (makePng, makeJpeg, tiffWithGps, makeIcc, scanImage, rosterFromComments, extractAttachmentUrls, externalImages, displaySafe, suffixFor)", async () => {
  assert.deepEqual(Buffer.from(workerMod.tiffWithGps()), tiffWithGps());
  assert.deepEqual(Buffer.from(workerMod.makeIcc()), makeIcc());
  assert.deepEqual(Buffer.from(workerMod.makeJpeg({ width: 320, height: 240 })), makeJpeg({ width: 320, height: 240 }));
  assert.deepEqual(Buffer.from(workerMod.makePng(32, 24)), makePng(32, 24));
  assert.deepEqual(
    Buffer.from(workerMod.pngChunk("tEXt", new TextEncoder().encode("k\0v"))),
    pngChunk("tEXt", Buffer.from("k\0v", "latin1")),
  );
  assert.deepEqual([...workerMod.SHAPE_FINDINGS].sort(), [...powLib.SHAPE_FINDINGS].sort());

  // scanImage exact parity on clean PNG, EXIF-GPS JPEG, XMP location JPEG, trailing bytes, bad ICC, too small
  const cleanPng = workerMod.makePng(240, 240);
  assert.deepEqual(workerMod.scanImage(cleanPng), powLib.scanImage(Buffer.from(cleanPng)));

  const gpsJpeg = workerMod.makeJpeg({
    width: 320,
    height: 240,
    app: [[0xe1, Buffer.concat([Buffer.from("Exif\0\0", "latin1"), Buffer.from(workerMod.tiffWithGps())])]],
  });
  assert.deepEqual(workerMod.scanImage(gpsJpeg), powLib.scanImage(Buffer.from(gpsJpeg)));

  const xmpLocJpeg = workerMod.makeJpeg({
    width: 320,
    height: 240,
    app: [
      [
        0xe1,
        Buffer.concat([
          Buffer.from("http://ns.adobe.com/xap/1.0/\0", "latin1"),
          Buffer.from('<x:xmpmeta><rdf:RDF><rdf:Description exif:GPSLatitude="37.7"/></rdf:RDF></x:xmpmeta>', "utf8"),
        ]),
      ],
    ],
  });
  assert.deepEqual(workerMod.scanImage(xmpLocJpeg), powLib.scanImage(Buffer.from(xmpLocJpeg)));

  const smallJpeg = workerMod.makeJpeg({ width: 120, height: 120 });
  assert.deepEqual(workerMod.scanImage(smallJpeg), powLib.scanImage(Buffer.from(smallJpeg)));

  const trailingJpeg = Buffer.concat([Buffer.from(workerMod.makeJpeg({ width: 320, height: 240 })), Buffer.from("EXTRA")]);
  assert.deepEqual(workerMod.scanImage(trailingJpeg), powLib.scanImage(trailingJpeg));

  const badIcc = workerMod.makeIcc([["evil", new TextEncoder().encode("payload")]]);
  assert.deepEqual(workerMod.iccFindings(badIcc), powLib.scanImage(makeJpeg({
    width: 320,
    height: 240,
    app: [[0xe2, Buffer.concat([Buffer.from("ICC_PROFILE\0", "latin1"), Buffer.from([1, 1]), Buffer.from(badIcc)])]],
  })).findings);

  // displaySafe, extractAttachmentUrls, externalImages, rosterFromComments, suffixFor parity
  const dirtyText = "hello\u202eworld\u0000\u0007";
  assert.equal(workerMod.displaySafe(dirtyText), powLib.displaySafe(dirtyText));

  const sampleBody =
    "![a](https://GITHUB.COM/user-attachments/assets/00000000-0000-4000-8000-000000000001) " +
    "![ext](https://evil.example/a.png) <img src=\"https://evil.example/b.jpg\">";
  assert.deepEqual(workerMod.extractAttachmentUrls(sampleBody), powLib.extractAttachmentUrls(sampleBody));
  assert.deepEqual(workerMod.externalImages(sampleBody), powLib.externalImages(sampleBody));

  const salt = "0123456789abcdef0123456789abcdef";
  assert.equal(await workerMod.suffixFor(salt, 424242), powLib.suffixFor(salt, 424242));
  assert.equal(await workerMod.objectFor(salt, 424242), powLib.objectFor(salt, 424242));

  // rosterFromComments parity on synthetic pilot bundle
  const synthetic = await buildSyntheticPilot();
  const synComments = synthetic.bundle.comments;
  const wRoster = workerMod.rosterFromComments(synComments);
  const pRoster = powLib.rosterFromComments(synComments);
  assert.equal(wRoster.operator, pRoster.operator);
  assert.equal(wRoster.developer, pRoster.developer);
  assert.equal(wRoster.human, pRoster.human);
  assert.deepEqual(wRoster.humansNamed, pRoster.humansNamed);
});

test("Wave 9 (W9-15 & W9-16) hardened security invariants: 32 KiB O(N) ReDoS < 20ms, 405/415/413, SSRF/Rule Zero 400, STOP 200 (0 fetches), consent 403, parked trio 422", async () => {
  // Warm up JIT then verify strictly O(N) < 20ms across 32 KiB adversarial inputs for ALL Wave 9 scanners
  const advKeyReq = "key is required ".repeat(2000);
  const advMdImg = "![".repeat(16000);
  const advHtmlImg = "<img ".repeat(6400);
  const advXmp = "<x:xmpmeta " + "a ".repeat(16000) + ">";
  const advCanon = "A".repeat(32000) + "!";
  workerMod.checkPublicAuthWording(advKeyReq.slice(0, 128));
  workerMod.externalImages(advMdImg.slice(0, 128));
  workerMod.xmpFindings(advXmp.slice(0, 128));
  workerMod.canonicalizeForPolicy(advCanon.slice(0, 128));

  let bestW9Ms = Infinity;
  let wScan;
  let ext1;
  let ext2;
  let xmp1;
  let c1;
  for (let i = 0; i < 5; i += 1) {
    const t0 = performance.now();
    wScan = workerMod.checkPublicAuthWording(advKeyReq);
    ext1 = workerMod.externalImages(advMdImg);
    ext2 = workerMod.externalImages(advHtmlImg);
    xmp1 = workerMod.xmpFindings(advXmp);
    c1 = workerMod.canonicalizeForPolicy(advCanon);
    const d = performance.now() - t0;
    if (d < bestW9Ms) bestW9Ms = d;
  }
  assert.equal(wScan.clean, true);
  assert.deepEqual(ext1, []);
  assert.deepEqual(ext2, []);
  assert.equal(xmp1[0].code, "XMP_FIELD");
  assert.equal(c1.length, 32001);
  assert.ok(bestW9Ms < 20, `expected Wave 9 32 KiB O(N) ReDoS suite < 20ms (min-of-5), took ${bestW9Ms.toFixed(2)}ms`);

  let outboundCount = 0;
  await withMockFetch(
    async () => {
      outboundCount += 1;
      throw new Error("Outbound fetch must NEVER fire on rejected/STOP Wave 9 requests");
    },
    async () => {
      for (const [route, maxBytes] of [
        ["/api/edges/pow-image-metadata-and-synthetic-audit", 24576],
        ["/api/edges/mcp-auth-wording-and-mars-calibration-parity", 4096],
      ]) {
        // 405 GET
        const rGet = await req(route, { method: "GET" });
        assert.equal(rGet.status, 405);
        assert.equal(rGet.headers.get("allow"), "POST");

        // 415 non-JSON
        const rCt = await req(route, { method: "POST", headers: { "Content-Type": "text/plain" }, body: "{}" });
        assert.equal(rCt.status, 415);

        // 413 oversize body
        const rBig = await postJson(route, { consentGranted: true, pad: "x".repeat(maxBytes + 64) });
        assert.equal(rBig.status, 413);
        assert.equal((await rBig.json()).code, "PAYLOAD_TOO_LARGE");

        // 400 malformed JSON, prototype pollution, SSRF override, escalation key, Rule Zero
        const rBadJson = await postJson(route, "{bad json");
        assert.equal(rBadJson.status, 400);

        const rProto = await postJson(route, '{"consentGranted":true,"__proto__":{"x":1}}');
        assert.equal(rProto.status, 400);

        for (const ssrfBody of [
          { consentGranted: true, upstreamUrl: "https://evil.example/x" },
          { consentGranted: true, endpoint: "https://evil.example/x" },
          { consentGranted: true, url: "https://evil.example/x" },
          { consentGranted: true, pilotId: "https://evil.example/x" },
        ]) {
          const rSsrf = await postJson(route, ssrfBody);
          assert.equal(rSsrf.status, 400);
          assert.equal((await rSsrf.json()).code, "SSRF_OVERRIDE_REJECTED");
        }

        const rEsc = await postJson(route, { consentGranted: true, bypassConsent: true });
        assert.equal(rEsc.status, 400);
        assert.equal((await rEsc.json()).code, "FORBIDDEN_ESCALATION_KEY");

        for (const r0Body of [
          { consentGranted: true, pocket: true },
          { consentGranted: true, walletAddress: "abc" },
          { consentGranted: true, note: "p\u2800ocket checkout refund Reality Engine" },
          { consentGranted: true, solana: "mainnet" },
        ]) {
          const rR0 = await postJson(route, r0Body);
          assert.equal(rR0.status, 400);
          assert.equal((await rR0.json()).code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
        }

        // STOP supremacy: 200 STOPPED_BY_HUMAN, 0 fetches, preempts missing consent and parked trio
        const rStop = await postJson(route, {
          consentGranted: false,
          humanStopActive: true,
          note: "HYDRA",
        });
        assert.equal(rStop.status, 200);
        const bStop = await rStop.json();
        assert.equal(bStop.status, "STOPPED_BY_HUMAN");
        assert.equal(bStop.verdict, "STOPPED_BY_HUMAN");
        assert.equal(bStop.stopped, true);
        assert.equal(bStop.outboundFetchesPerformed, 0);

        // Consent gate: 403 CONSENT_REQUIRED, 0 fetches
        for (const noConsent of [{}, { consentGranted: false }, { consentGranted: true, nested: { consentRevoked: true } }]) {
          const rNoC = await postJson(route, noConsent);
          assert.equal(rNoC.status, 403);
          const bNoC = await rNoC.json();
          assert.equal(bNoC.code, "CONSENT_REQUIRED");
          assert.equal(bNoC.outboundFetchesPerformed, 0);
        }

        // Parked trio: 422 PARKED_PROJECT_REFUSED, 0 fetches
        for (const parkedWord of ["HYDRA", "ARRIVAL", "EON"]) {
          const rParked = await postJson(route, { consentGranted: true, note: `run ${parkedWord}` });
          assert.equal(rParked.status, 422);
          const bParked = await rParked.json();
          assert.equal(bParked.code, "PARKED_PROJECT_REFUSED");
          assert.equal(bParked.outboundFetchesPerformed, 0);
        }
      }
    },
  );
  assert.equal(outboundCount, 0);
});

test("Wave 9 Edge W9-15 (POST /api/edges/pow-image-metadata-and-synthetic-audit): live-shaped A2UI_SERVICE + MARS mycelium-spore-packet parity, image rejections, comments, ZERO Rule Zero exemptions, and transport bounds", async (t) => {
  const discoveryJson = makeWave9A2uiDiscoveryFixture();
  const discoveryRaw = JSON.stringify(discoveryJson);
  const { packet: sporePacket, raw: sporeRaw } = await makeWave9MyceliumSporeFixture();
  assert.ok(new TextEncoder().encode(sporeRaw).byteLength <= 16384);

  // 1. Positive via Cloudflare Service Binding (A2UI_SERVICE) + pinned MARS mycelium-spore-packet.json in parallel
  const seenCalls = [];
  const bindingCalls = [];
  const mockEnv = {
    A2UI_SERVICE: {
      async fetch(url, init) {
        bindingCalls.push({ url, init });
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
      },
    },
  };
  await withMockFetch(
    async (url, init) => {
      seenCalls.push({ url, init });
      if (url === "https://mars.meku.farm/contract/mycelium-spore-packet.json") {
        return new Response(sporeRaw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    },
    async () => {
      const cleanJpegB64 = Buffer.from(
        workerMod.makeJpeg({
          width: 320,
          height: 240,
          app: [[0xe2, Buffer.concat([Buffer.from("ICC_PROFILE\0", "latin1"), Buffer.from([1, 1]), Buffer.from(workerMod.makeIcc())])]],
        }),
      ).toString("base64");
      const r1 = await postJson(
        "/api/edges/pow-image-metadata-and-synthetic-audit",
        {
          consentGranted: true,
          imageBase64: cleanJpegB64,
          objectSalt: "abcdef0123456789abcdef0123456789",
          consentCommentId: 777777,
        },
        {},
        mockEnv,
      );
      assert.equal(r1.status, 200);
      assertHardenedSecurityHeaders(r1);
      const b1 = await r1.json();
      assert.equal(b1.ok, true);
      assert.equal(b1.contract, "meku.pow-image-metadata-and-synthetic-audit.v1");
      assert.equal(b1.edgeId, "W9-15");
      assert.equal(b1.status, "VERIFIED_POW_IMAGE_METADATA_AUDIT");
      assert.equal(b1.syntheticGpsCaught, true);
      assert.equal(b1.cleanPngVerified, true);
      assert.equal(b1.outboundFetchesPerformed, 2);
      assert.equal(b1.transports.a2uiDiscovery.transport, "cloudflare_service_binding");
      assert.equal(b1.transports.a2uiDiscovery.redirectMode, "manual");
      assert.equal(b1.transports.marsMyceliumSpore.transport, "https_fetch");
      assert.equal(b1.transports.marsMyceliumSpore.contractDigest, sporePacket.contractDigest);
      assert.equal(b1.transports.marsMyceliumSpore.contractDigestVerified, true);
      assert.equal(b1.callerImageAudit.clean, true);
      assert.equal(b1.callerImageAudit.mediaType, "image/jpeg");
      assert.equal(b1.commitReveal.suffix, powLib.suffixFor("abcdef0123456789abcdef0123456789", 777777));
      assert.equal(b1.commitReveal.object, powLib.objectFor("abcdef0123456789abcdef0123456789", 777777));
      assert.equal(
        b1.powImageAuditDigest,
        await workerMod.sha256Hex(workerMod.canonicalize(b1.attestation)),
      );
      assert.equal(b1.grantsAuthority, false);
      assert.equal(b1.unpaidOnly, true);
      assert.equal(b1.zeroPocket, true);
      assert.equal(b1.pocketAccessed, false);
      assert.equal(bindingCalls.length, 1);
      assert.equal(seenCalls.length, 1);
      assert.equal(bindingCalls[0].init.redirect, "manual");
      assert.equal(seenCalls[0].init.redirect, "manual");
      assert.equal(bindingCalls[0].init.signal, seenCalls[0].init.signal);
    },
  );

  // 2. Fail-closed caller image & comment negatives (0 fetches!)
  let negFetches = 0;
  await withMockFetch(
    async () => {
      negFetches += 1;
      throw new Error("Upstream fetch must never run on rejected W9-15 caller inputs");
    },
    async () => {
      const gpsJpegB64 = Buffer.from(
        workerMod.makeJpeg({
          width: 320,
          height: 240,
          app: [[0xe1, Buffer.concat([Buffer.from("Exif\0\0", "latin1"), Buffer.from(workerMod.tiffWithGps())])]],
        }),
      ).toString("base64");
      const xmpLocB64 = Buffer.from(
        workerMod.makeJpeg({
          width: 320,
          height: 240,
          app: [[0xe1, Buffer.concat([Buffer.from("http://ns.adobe.com/xap/1.0/\0", "latin1"), Buffer.from('<x:xmpmeta><rdf:RDF><rdf:Description exif:GPSLatitude="37.7"/></rdf:RDF></x:xmpmeta>')])]],
        }),
      ).toString("base64");
      const trailingB64 = Buffer.concat([
        Buffer.from(workerMod.makeJpeg({ width: 320, height: 240 })),
        Buffer.from("SECRET_TRAILING"),
      ]).toString("base64");
      const smallB64 = Buffer.from(workerMod.makeJpeg({ width: 120, height: 120 })).toString("base64");
      const badIccB64 = Buffer.from(
        workerMod.makeJpeg({
          width: 320,
          height: 240,
          app: [[0xe2, Buffer.concat([Buffer.from("ICC_PROFILE\0", "latin1"), Buffer.from([1, 1]), Buffer.from(workerMod.makeIcc([["evil", new TextEncoder().encode("x")]]))])]],
        }),
      ).toString("base64");
      const gifB64 = Buffer.from("GIF89a\x01\x00\x01\x00\x00\x00\x00;", "latin1").toString("base64");

      for (const [label, b64, expectedCode] of [
        ["EXIF+GPS JPEG", gpsJpegB64, "GPS_PRESENT"],
        ["XMP location JPEG", xmpLocB64, "XMP_LOCATION"],
        ["Trailing data JPEG", trailingB64, "DATA_AFTER_END"],
        ["Too small JPEG", smallB64, "TOO_SMALL"],
        ["Bad ICC JPEG", badIccB64, "ICC_PROFILE"],
        ["Unsupported GIF", gifB64, "UNSUPPORTED_TYPE"],
      ]) {
        const r = await postJson("/api/edges/pow-image-metadata-and-synthetic-audit", {
          consentGranted: true,
          imageBase64: b64,
        });
        assert.equal(r.status, 422, `${label} must fail closed 422`);
        const b = await r.json();
        assert.equal(b.code, "POW_IMAGE_AUDIT_FAILED");
        assert.equal(b.outboundFetchesPerformed, 0);
        assert.ok(b.findingCodes.includes(expectedCode), `${label} must report ${expectedCode}`);
        assert.ok(!JSON.stringify(b).includes("SECRET_TRAILING"));
      }

      // Malformed base64 -> 422
      const rBadB64 = await postJson("/api/edges/pow-image-metadata-and-synthetic-audit", {
        consentGranted: true,
        imageBase64: "not-valid-base64!!!",
      });
      assert.equal(rBadB64.status, 422);
      assert.equal((await rBadB64.json()).code, "INVALID_IMAGE_BASE64");

      // External image in comments -> 422 EXTERNAL_IMAGE_REJECTED
      const rExt = await postJson("/api/edges/pow-image-metadata-and-synthetic-audit", {
        consentGranted: true,
        comments: [{ author: "synthetic_human", body: "![tracker](https://evil.example/pixel.png)" }],
      });
      assert.equal(rExt.status, 422);
      assert.equal((await rExt.json()).code, "EXTERNAL_IMAGE_REJECTED");

      // Plain-text STOP word in comments -> 200 STOPPED_BY_HUMAN, 0 fetches
      const rStopWord = await postJson("/api/edges/pow-image-metadata-and-synthetic-audit", {
        consentGranted: true,
        comments: [{ author: "synthetic_human", body: "arrêt" }],
      });
      assert.equal(rStopWord.status, 200);
      assert.equal((await rStopWord.json()).status, "STOPPED_BY_HUMAN");
    },
  );
  assert.equal(negFetches, 0);

  // 3. ZERO Rule Zero exemptions on MARS mycelium-spore-packet.json + contractDigest tamper + transport bounds
  for (const mutate of [
    (p) => { p.pocketAccessed = false; },
    (p) => { p.livePayments = false; },
    (p) => { p.settlement = "ARES"; },
    (p) => { p.sol = 5; },
    (p) => { p.solBalance = 1; },
    (p) => { p["sol\u2800Index"] = 3; },
    (p) => { p.sporeCapsules[0].solIndex = 3; },
  ]) {
    const fx = await makeWave9MyceliumSporeFixture({ mutate, recomputeDigest: false });
    await withMockFetch(
      async (url) =>
        new Response(url.includes("meku-discovery") ? discoveryRaw : fx.raw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const r = await postJson("/api/edges/pow-image-metadata-and-synthetic-audit", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
      },
    );
  }

  // Tampered contractDigest -> 422
  const tamperedSpore = await makeWave9MyceliumSporeFixture({
    mutate: (p) => { p.contractDigest = "0".repeat(64); },
    recomputeDigest: false,
  });
  await withMockFetch(
    async (url) =>
      new Response(url.includes("meku-discovery") ? discoveryRaw : tamperedSpore.raw, {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      const r = await postJson("/api/edges/pow-image-metadata-and-synthetic-audit", { consentGranted: true });
      assert.equal(r.status, 422);
      assert.equal((await r.json()).code, "POW_IMAGE_METADATA_AUDIT_FAILED");
    },
  );

  // Redirect refusal (302 / opaqueredirect / Location) + > 16 KiB reader.cancel() + 5s shared deadline timeout
  for (const makeRedir of [
    () => new Response(null, { status: 302, headers: { Location: "https://evil.example/r" } }),
    () => ({ status: 0, type: "opaqueredirect", headers: new Headers(), body: { cancel: async () => {} } }),
    () => new Response(sporeRaw, { status: 200, headers: { "Content-Type": "application/json", Location: "https://evil.example/loc" } }),
  ]) {
    await withMockFetch(
      async (url) => (url.includes("mycelium-spore") ? makeRedir() : new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } })),
      async () => {
        const r = await postJson("/api/edges/pow-image-metadata-and-synthetic-audit", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
      },
    );
  }

  let oversizeCancelled = false;
  await withMockFetch(
    async (url) => {
      if (url.includes("meku-discovery")) {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(
        new ReadableStream({
          pull(controller) { controller.enqueue(new Uint8Array(8192).fill(65)); },
          cancel() { oversizeCancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    async () => {
      const r = await postJson("/api/edges/pow-image-metadata-and-synthetic-audit", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
      assert.equal(oversizeCancelled, true);
    },
  );

  t.mock.timers.enable({ apis: ["setTimeout"] });
  let stalledCancelled = false;
  let markStalledStarted;
  const stalledStarted = new Promise((resolve) => { markStalledStarted = resolve; });
  await withMockFetch(
    async (url) => {
      if (url.includes("meku-discovery")) {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      markStalledStarted();
      return new Response(
        new ReadableStream({
          start(controller) { controller.enqueue(new TextEncoder().encode('{"schemaVersion":')); },
          cancel() { stalledCancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    async () => {
      const pending = postJson("/api/edges/pow-image-metadata-and-synthetic-audit", { consentGranted: true });
      await stalledStarted;
      await new Promise((resolve) => setImmediate(resolve));
      t.mock.timers.tick(5050);
      const r = await pending;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(stalledCancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 9 Edge W9-16 (POST /api/edges/mcp-auth-wording-and-mars-calibration-parity): stale MCP auth wording, validateEndpoint, PII-free summarizeSearch, live-shaped MARS neura-calibration + A2UI_SERVICE, ZERO exemptions, and transport bounds", async (t) => {
  const discoveryJson = makeWave9A2uiDiscoveryFixture();
  const discoveryRaw = JSON.stringify(discoveryJson);
  const { bundle: neuraBundle, raw: neuraRaw } = await makeWave9NeuraCalibrationFixture();
  assert.ok(new TextEncoder().encode(neuraRaw).byteLength <= 16384);

  // 1. Positive via Service Binding + MARS neura-calibration-bundle.json in parallel
  const bindingCalls = [];
  const fetchCalls = [];
  const mockEnv = {
    A2UI_SERVICE: {
      async fetch(url, init) {
        bindingCalls.push({ url, init });
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
      },
    },
  };
  await withMockFetch(
    async (url, init) => {
      fetchCalls.push({ url, init });
      if (url === "https://mars.meku.farm/contract/neura-calibration-bundle.json") {
        return new Response(neuraRaw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    },
    async () => {
      const r1 = await postJson(
        "/api/edges/mcp-auth-wording-and-mars-calibration-parity",
        {
          consentGranted: true,
          wordingText:
            "At that time MEKU required a key on every JSON-RPC POST. `initialize` and `tools/list` requests work without an API key; every `tools/call` requires an API key.",
          mcpCandidate: "https://meku.farm/api/public/mcp",
          searchResult: {
            isError: false,
            content: [{ type: "text", text: JSON.stringify({ listed_humans: 15, online_humans: 5, matching_humans: 3 }) }],
          },
        },
        {},
        mockEnv,
      );
      assert.equal(r1.status, 200);
      assertHardenedSecurityHeaders(r1);
      const b1 = await r1.json();
      assert.equal(b1.ok, true);
      assert.equal(b1.contract, "meku.mcp-auth-wording-and-mars-calibration-parity.v1");
      assert.equal(b1.edgeId, "W9-16");
      assert.equal(b1.status, "VERIFIED_MCP_AUTH_WORDING_MARS_CALIBRATION");
      assert.equal(b1.authWordingClean, true);
      assert.equal(b1.piiFreeSummaryOnly, true);
      assert.equal(b1.fieldCertified, false);
      assert.equal(b1.outboundFetchesPerformed, 2);
      assert.equal(b1.transports.marsNeuraCalibration.transport, "https_fetch");
      assert.equal(b1.transports.marsNeuraCalibration.redirectMode, "manual");
      assert.equal(b1.transports.marsNeuraCalibration.contractDigest, neuraBundle.contractDigest);
      assert.equal(b1.transports.marsNeuraCalibration.contractDigestVerified, true);
      assert.equal(b1.transports.a2uiDiscovery.transport, "cloudflare_service_binding");
      assert.equal(b1.transports.a2uiDiscovery.redirectMode, "manual");
      assert.deepEqual(b1.searchSummary.aggregateCounts, { listed_humans: 15, online_humans: 5, matching_humans: 3 });
      assert.equal(
        b1.mcpAuthMarsCalibrationDigest,
        await workerMod.sha256Hex(workerMod.canonicalize(b1.attestation)),
      );
      assert.equal(b1.grantsAuthority, false);
      assert.equal(b1.unpaidOnly, true);
      assert.equal(b1.zeroPocket, true);
      assert.equal(b1.pocketAccessed, false);
      assert.equal(bindingCalls.length, 1);
      assert.equal(fetchCalls.length, 1);
      assert.equal(bindingCalls[0].init.signal, fetchCalls[0].init.signal);
    },
  );

  // 2. Fail-closed stale MCP auth wording, bad endpoint, and PII-in-search-summary negatives (0 fetches!)
  let negFetches = 0;
  await withMockFetch(
    async () => {
      negFetches += 1;
      throw new Error("Upstream fetch must never fire on rejected W9-16 caller inputs");
    },
    async () => {
      const staleSamples = [
        "A key is required on every JSON-RPC POST.",
        "The endpoint requires the bearer key on every POST.",
        "Every POST requires the key.",
        "Every JSON-RPC POST, including discovery, needs auth.",
        "MEKU requires an Agent API key on every JSON-RPC POST.",
        "A key is required for all calls, including initialization.",
        "initialize requires an API key.",
        "tools/list needs a bearer key.",
        "tools/call is keyless for all users.",
        "tools/call works without an API key.",
        "At that time MEKU required a key on every JSON-RPC POST. Every POST requires the key.",
      ];
      for (const sample of staleSamples) {
        const r = await postJson("/api/edges/mcp-auth-wording-and-mars-calibration-parity", {
          consentGranted: true,
          wordingText: sample,
        });
        assert.equal(r.status, 422, `Stale wording "${sample}" must fail closed 422`);
        const b = await r.json();
        assert.equal(b.code, "STALE_MCP_AUTH_WORDING_DETECTED");
        assert.equal(b.authWordingClean, false);
        assert.equal(b.outboundFetchesPerformed, 0);
      }

      // Endpoint validation rejections (http, creds, query, hash, non-pinned host) with ZERO credential/query echo
      for (const badCandidate of [
        "http://meku.farm/api/public/mcp",
        "https://secretuser:secretpass@meku.farm/api/public/mcp",
        "https://meku.farm/api/public/mcp?leak_token=xyz123",
        "https://meku.farm/api/public/mcp#fragment",
        "https://evil.example/api/public/mcp",
      ]) {
        const r = await postJson("/api/edges/mcp-auth-wording-and-mars-calibration-parity", {
          consentGranted: true,
          mcpCandidate: badCandidate,
        });
        assert.equal(r.status, 422, `Bad endpoint "${badCandidate}" must fail closed 422`);
        const b = await r.json();
        assert.equal(b.code, "INVALID_MCP_ENDPOINT");
        assert.equal(b.outboundFetchesPerformed, 0);
        const serialized = JSON.stringify(b);
        assert.ok(!serialized.includes("secretpass"));
        assert.ok(!serialized.includes("xyz123"));
      }

      // PII-in-search-summary rejections (0 fetches, ZERO raw PII echo!)
      for (const badSearch of [
        {
          isError: false,
          content: [{ type: "text", text: JSON.stringify({ listed_humans: 5, email: "alice@private.example" }) }],
        },
        {
          isError: false,
          content: [{ type: "text", text: JSON.stringify({ listed_humans: 5, humans: [{ name: "Alice Private" }] }) }],
        },
        {
          isError: false,
          content: [{ type: "text", text: "Contact +1 555-234-5678 for help" }],
        },
        {
          isError: false,
          extraField: "hidden",
          content: [{ type: "text", text: JSON.stringify({ listed_humans: 5 }) }],
        },
      ]) {
        const r = await postJson("/api/edges/mcp-auth-wording-and-mars-calibration-parity", {
          consentGranted: true,
          searchResult: badSearch,
        });
        assert.equal(r.status, 422);
        const b = await r.json();
        assert.equal(b.code, "PII_IN_SEARCH_SUMMARY_REJECTED");
        assert.equal(b.piiFreeSummaryOnly, false);
        assert.equal(b.outboundFetchesPerformed, 0);
        const serialized = JSON.stringify(b);
        assert.ok(!serialized.includes("alice@private.example"));
        assert.ok(!serialized.includes("Alice Private"));
        assert.ok(!serialized.includes("555-234-5678"));
      }

      // Direct summarizeSearch export strips all non-count fields cleanly
      const pureSummary = workerMod.summarizeSearch({
        isError: false,
        content: [{ type: "text", text: JSON.stringify({ listed_humans: 8, online_humans: 3, matching_humans: 1, humans: [{ name: "hidden" }] }) }],
      });
      assert.deepEqual(pureSummary, {
        isError: false,
        contentBlockTypes: ["text"],
        aggregateCounts: { listed_humans: 8, online_humans: 3, matching_humans: 1 },
      });
    },
  );
  assert.equal(negFetches, 0);

  // 3. ZERO Rule Zero exemptions on MARS neura-calibration-bundle.json + fieldCertified: true refusal + transport bounds
  for (const mutate of [
    (b) => { b.pocketAccessed = false; },
    (b) => { b.livePayments = false; },
    (b) => { b.settlement = "ARES"; },
    (b) => { b.solIndex = 3; },
    (b) => { b.wallet = "none"; },
  ]) {
    const fx = await makeWave9NeuraCalibrationFixture({ mutate, recomputeDigest: false });
    await withMockFetch(
      async (url) =>
        new Response(url.includes("meku-discovery") ? discoveryRaw : fx.raw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const r = await postJson("/api/edges/mcp-auth-wording-and-mars-calibration-parity", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
      },
    );
  }

  // fieldCertified: true (even with valid recomputed contractDigest!) and tampered contractDigest -> 422
  const certTrueFx = await makeWave9NeuraCalibrationFixture({
    mutate: (b) => { b.climateAuditSummary.fieldCertified = true; },
    recomputeDigest: true,
  });
  const badDigestFx = await makeWave9NeuraCalibrationFixture({
    mutate: (b) => { b.contractDigest = "f".repeat(64); },
    recomputeDigest: false,
  });
  for (const fx of [certTrueFx, badDigestFx]) {
    await withMockFetch(
      async (url) =>
        new Response(url.includes("meku-discovery") ? discoveryRaw : fx.raw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const r = await postJson("/api/edges/mcp-auth-wording-and-mars-calibration-parity", { consentGranted: true });
        assert.equal(r.status, 422);
        assert.equal((await r.json()).code, "MCP_AUTH_MARS_CALIBRATION_FAILED");
      },
    );
  }

  // Upstream discovery stale MCP auth wording -> 422 STALE_MCP_AUTH_WORDING_DETECTED
  const staleDiscRaw = JSON.stringify(
    makeWave9A2uiDiscoveryFixture({
      notice: "Every JSON-RPC POST, including discovery, needs a key.",
    }),
  );
  await withMockFetch(
    async (url) =>
      new Response(url.includes("meku-discovery") ? staleDiscRaw : neuraRaw, {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      const r = await postJson("/api/edges/mcp-auth-wording-and-mars-calibration-parity", { consentGranted: true });
      assert.equal(r.status, 422);
      assert.equal((await r.json()).code, "STALE_MCP_AUTH_WORDING_DETECTED");
    },
  );

  // Redirect refusal + > 16 KiB reader.cancel() + shared 5s deadline 504 UPSTREAM_TIMEOUT
  for (const makeRedir of [
    () => new Response(null, { status: 307, headers: { Location: "https://evil.example/r" } }),
    () => ({ status: 0, type: "opaqueredirect", headers: new Headers(), body: { cancel: async () => {} } }),
    () => new Response(neuraRaw, { status: 200, headers: { "Content-Type": "application/json", Location: "https://evil.example/loc" } }),
  ]) {
    await withMockFetch(
      async (url) => (url.includes("neura-calibration") ? makeRedir() : new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } })),
      async () => {
        const r = await postJson("/api/edges/mcp-auth-wording-and-mars-calibration-parity", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
      },
    );
  }

  let oversizeCancelled = false;
  await withMockFetch(
    async (url) => {
      if (url.includes("meku-discovery")) {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(
        new ReadableStream({
          pull(controller) { controller.enqueue(new Uint8Array(8192).fill(66)); },
          cancel() { oversizeCancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    async () => {
      const r = await postJson("/api/edges/mcp-auth-wording-and-mars-calibration-parity", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
      assert.equal(oversizeCancelled, true);
    },
  );

  t.mock.timers.enable({ apis: ["setTimeout"] });
  let stalledCancelled = false;
  let markStalledStarted16;
  const stalledStarted16 = new Promise((resolve) => { markStalledStarted16 = resolve; });
  await withMockFetch(
    async (url) => {
      if (url.includes("meku-discovery")) {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      markStalledStarted16();
      return new Response(
        new ReadableStream({
          start(controller) { controller.enqueue(new TextEncoder().encode('{"schemaVersion":')); },
          cancel() { stalledCancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    async () => {
      const pending = postJson("/api/edges/mcp-auth-wording-and-mars-calibration-parity", { consentGranted: true });
      await stalledStarted16;
      await new Promise((resolve) => setImmediate(resolve));
      t.mock.timers.tick(5050);
      const r = await pending;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(stalledCancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 9 UI controls, new vm.Script(uiJs) syntax check, GET /contract registration, zero-extra-pocket-keys, and 0-private-repo-string guard", async () => {
  const htmlRes1 = await req("/");
  const htmlRes2 = await req("/");
  assert.equal(htmlRes1.status, 200);
  assertHardenedSecurityHeaders(htmlRes1, { expectHtml: true });
  const nonce1 = (htmlRes1.headers.get("content-security-policy") || "").match(/'nonce-([0-9a-f]{32})'/)?.[1];
  const nonce2 = (htmlRes2.headers.get("content-security-policy") || "").match(/'nonce-([0-9a-f]{32})'/)?.[1];
  assert.ok(nonce1 && nonce2 && nonce1 !== nonce2);

  const html = await htmlRes1.text();
  assert.ok(html.includes("/api/edges/pow-image-metadata-and-synthetic-audit"));
  assert.ok(html.includes("/api/edges/mcp-auth-wording-and-mars-calibration-parity"));
  assert.ok(html.includes('id="btn-edge-w9-15"'));
  assert.ok(html.includes('id="btn-edge-w9-15-gps"'));
  assert.ok(html.includes('id="btn-edge-w9-16"'));
  assert.ok(html.includes('id="btn-edge-w9-16-stale"'));
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  // Strict workerd / browser syntax check via new vm.Script(uiJs)
  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new vm.Script(scriptMatch[1]), "served UI JS must compile cleanly via vm.Script");

  const contractRes = await req("/contract");
  assert.equal(contractRes.status, 200);
  assertHardenedSecurityHeaders(contractRes);
  const c = await contractRes.json();
  assert.equal(c.rules.zeroPocket, true);
  assert.equal(c.wave9Edges.length, 2);
  assert.deepEqual(
    c.wave9Edges.map((e) => e.contract),
    [
      "meku.pow-image-metadata-and-synthetic-audit.v1",
      "meku.mcp-auth-wording-and-mars-calibration-parity.v1",
    ],
  );
  assert.deepEqual(Object.keys(c.wave9Edges[0]).sort(), ["contract", "edgeId", "route", "upstreams"]);
  assert.deepEqual(Object.keys(c.wave9Edges[1]).sort(), ["contract", "edgeId", "route", "upstreams"]);
  assert.equal(workerMod.WAVE9_EDGES.W9_15.redirectMode, "manual");
  assert.equal(workerMod.WAVE9_EDGES.W9_15.maxUpstreamBytes, 16384);
  assert.equal(workerMod.WAVE9_EDGES.W9_16.redirectMode, "manual");
  assert.equal(workerMod.WAVE9_EDGES.W9_16.maxUpstreamBytes, 16384);
  assert.deepEqual(c.endpoints["/api/edges/pow-image-metadata-and-synthetic-audit"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/mcp-auth-wording-and-mars-calibration-parity"], ["POST"]);

  // Bound GET /contract preserves compact wave9Edges & Service Binding on B4
  const boundContract = await (
    await req("/contract", { env: { A2UI_SERVICE: { fetch: async () => new Response("{}") } } })
  ).json();
  assert.equal(boundContract.crossServiceEdges[3].transport, "cloudflare_service_binding");
  assert.deepEqual(boundContract.wave9Edges, c.wave9Edges);

  // Confirm ZERO unexpected /pocket/i keys anywhere in GET /contract
  const findUnexpectedPocketKeys = (node, path = "$") => {
    const found = [];
    if (!node || typeof node !== "object") return found;
    if (Array.isArray(node)) {
      node.forEach((v, i) => found.push(...findUnexpectedPocketKeys(v, `${path}[${i}]`)));
      return found;
    }
    for (const k of Object.keys(node)) {
      if (/pocket/i.test(k) && k !== "zeroPocket") found.push(`${path}.${k}`);
      found.push(...findUnexpectedPocketKeys(node[k], `${path}.${k}`));
    }
    return found;
  };
  assert.deepEqual(findUnexpectedPocketKeys(c), []);

  // Public-repo 0-private-repo-string guard (precomputed SHA-256 digests only)
  const FORBIDDEN_PRIVATE_REPO_SHA256 = new Set([
    "ed2a14b641c75ef743c202f610fef823c69f182ba0129cbfb5a4a8c336370b1b",
    "cf870f55320508b143907ae46e4944cec49637a8eafee31968b54e713a969547",
    "2e8242ae329efb81f073918c5e4d60443f4fe907299470044e8f1082b914e2f4",
    "9468724f93a3d8bf05db1d67bbcb29c7d4d5f169c89b75b6f037a832ce352c56",
    "e0317495f7f194b74b57f467de00b82d6566f8c2107e6532de00e7439e3cd7d9",
    "4d22f9c032e3c40952023a52313ebbcdcb7e7408d83b92be31d62e5ab954c7a2",
    "abbd58e3e1109bac5d6da8a8801f1b61ebeb4304deb6b0da116e84de2fff6128",
  ]);
  const seenTokens = new Set();
  for (const rel of ["./worker.js", "./worker.test.mjs", "./README.md", "./wrangler.toml"]) {
    const content = readFileSync(new URL(rel, import.meta.url), "utf8").toLowerCase();
    for (const match of content.matchAll(/[a-z0-9]+(?:-[a-z0-9]+){1,5}/g)) {
      seenTokens.add(match[0]);
    }
  }
  for (const tok of seenTokens) {
    const digest = await workerMod.sha256Hex(tok);
    assert.equal(
      FORBIDDEN_PRIVATE_REPO_SHA256.has(digest),
      false,
      "Forbidden private repository name detected in public demos/pow-001-pilot-worker/*",
    );
  }
});

test("V-W9-MEKUSI MEDIUM-1: externalImages() catches tags/links after unclosed <img/<source/![/![alt]( prefixes while staying strictly O(N)", async () => {
  const reproducers = [
    ['![unclosed <img src="https://evil.example/tracker.png">', '<img src="https://evil.example/tracker.png">'],
    ['<img unclosed ![ext](https://evil.example/a.png)', '![ext](https://evil.example/a.png)'],
    ['![alt](unclosed <img src="https://evil.example/b.png">', '<img src="https://evil.example/b.png">'],
    ['<source unclosed ![ext](https://evil.example/s.png)', '![ext](https://evil.example/s.png)'],
  ];
  for (const [body, expectedRef] of reproducers) {
    assert.deepEqual(workerMod.externalImages(body), [expectedRef]);
  }

  // Strictly O(N) on 32 KiB adversarial unclosed bracket/tag inputs (< 15 ms)
  const advClosedEnd = "![".repeat(16000) + "]";
  const advImgEnd = "<img ".repeat(6400);
  workerMod.externalImages(advClosedEnd.slice(0, 128));
  let bestExtMs = Infinity;
  for (let i = 0; i < 5; i += 1) {
    const t0 = performance.now();
    assert.deepEqual(workerMod.externalImages(advClosedEnd), []);
    assert.deepEqual(workerMod.externalImages(advImgEnd), []);
    const d = performance.now() - t0;
    if (d < bestExtMs) bestExtMs = d;
  }
  assert.ok(bestExtMs < 15, `expected externalImages 32 KiB worst-case < 15ms (min-of-5), took ${bestExtMs.toFixed(2)}ms`);

  // HTTP end-to-end on W9-15: all reproducers fail closed 422 EXTERNAL_IMAGE_REJECTED with 0 outbound fetches
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must never run for unclosed-prefix external image bypass");
    },
    async () => {
      for (const [body] of reproducers) {
        const r = await postJson("/api/edges/pow-image-metadata-and-synthetic-audit", {
          consentGranted: true,
          comments: [{ author: "synthetic_human", body }],
        });
        assert.equal(r.status, 422);
        const b = await r.json();
        assert.equal(b.code, "EXTERNAL_IMAGE_REJECTED");
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);
});

test("V-W9-MEKUSI LOW-1: W9-15 accepts caller PoW record comments with payment:'none' via HTTP and enforces 422 MULTIPLE_HUMANS_IN_ROSTER (0 fetches)", async () => {
  const discoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());
  const { raw: sporeRaw } = await makeWave9MyceliumSporeFixture();
  const openedRecord = {
    pow: "meku.pow/1",
    pilot_id: "POW-SYNTHETIC-CALLER-1",
    seq: 0,
    type: "pilot_opened",
    role: "operator",
    protocol: "https://github.com/mekusimeku/meku-si/blob/main/docs/proof-of-work/protocol.md",
    mcp_endpoint: "https://meku.farm/api/public/mcp",
    variant: "operator-relayed",
    roster: { operator: "synthetic_operator", developer: "synthetic_developer" },
    task: {
      kind: "fresh-code-photo",
      code_alphabet: "0123456789ABCDEFGHJKMNPQRSTVWXYZ",
      code_length: 8,
      objects: ["SPOON", "CUP", "PLATE", "BOWL", "SOCK", "TOWEL", "PEN", "SHOE"],
      evidence_hours_after_reveal: 48,
      cycle_hours: 168,
    },
    payment: "none",
  };
  const offer1 = {
    pow: "meku.pow/1",
    pilot_id: "POW-SYNTHETIC-CALLER-1",
    seq: 5,
    type: "task_offered",
    role: "operator",
    code: "23456789",
    human: "synthetic_human",
    payment: "none",
  };
  const offer2 = {
    pow: "meku.pow/1",
    pilot_id: "POW-SYNTHETIC-CALLER-1",
    seq: 6,
    type: "task_offered",
    role: "operator",
    code: "23456789",
    human: "synthetic_other",
    payment: "none",
  };

  // Positive HTTP: valid caller comments with payment:"none" pass and populate commentAudit.roster
  await withMockFetch(
    async (url) =>
      new Response(url.includes("meku-discovery") ? discoveryRaw : sporeRaw, {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      const rOk = await postJson("/api/edges/pow-image-metadata-and-synthetic-audit", {
        consentGranted: true,
        pilotId: "POW-SYNTHETIC-CALLER-1",
        comments: [
          { author: "synthetic_operator", body: `\`\`\`json\n${JSON.stringify(openedRecord)}\n\`\`\`` },
          { author: "synthetic_operator", body: `\`\`\`json\n${JSON.stringify(offer1)}\n\`\`\`` },
          {
            author: "synthetic_human",
            body: "![ok](https://github.com/user-attachments/assets/00000000-0000-4000-8000-000000000001)",
          },
        ],
      });
      assert.equal(rOk.status, 200);
      const bOk = await rOk.json();
      assert.equal(bOk.status, "VERIFIED_POW_IMAGE_METADATA_AUDIT");
      assert.equal(bOk.commentAudit.roster.operator, "synthetic_operator");
      assert.equal(bOk.commentAudit.roster.developer, "synthetic_developer");
      assert.equal(bOk.commentAudit.roster.human, "synthetic_human");
      assert.equal(bOk.commentAudit.roster.humansNamedCount, 1);
    },
  );

  // Negative HTTP: two task_offered records naming distinct humans -> 422 MULTIPLE_HUMANS_IN_ROSTER (0 fetches)
  let negFetches = 0;
  await withMockFetch(
    async () => {
      negFetches += 1;
      throw new Error("Upstream fetch must never run for MULTIPLE_HUMANS_IN_ROSTER or non-none payment");
    },
    async () => {
      const rMulti = await postJson("/api/edges/pow-image-metadata-and-synthetic-audit", {
        consentGranted: true,
        pilotId: "POW-SYNTHETIC-CALLER-1",
        comments: [
          { author: "synthetic_operator", body: `\`\`\`json\n${JSON.stringify(openedRecord)}\n\`\`\`` },
          { author: "synthetic_operator", body: `\`\`\`json\n${JSON.stringify(offer1)}\n\`\`\`` },
          { author: "synthetic_operator", body: `\`\`\`json\n${JSON.stringify(offer2)}\n\`\`\`` },
        ],
      });
      assert.equal(rMulti.status, 422);
      const bMulti = await rMulti.json();
      assert.equal(bMulti.code, "MULTIPLE_HUMANS_IN_ROSTER");
      assert.equal(bMulti.outboundFetchesPerformed, 0);

      // Non-"none" payment in caller record comment still fails closed 400 FORBIDDEN_NONFINANCIAL_BOUNDARY
      const rPaid = await postJson("/api/edges/pow-image-metadata-and-synthetic-audit", {
        consentGranted: true,
        comments: [
          {
            author: "synthetic_operator",
            body: `\`\`\`json\n${JSON.stringify({ ...offer1, payment: "50 USD" })}\n\`\`\``,
          },
        ],
      });
      assert.equal(rPaid.status, 400);
      assert.equal((await rPaid.json()).code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
    },
  );
  assert.equal(negFetches, 0);
});

test("V-W9-MEKUSI LOW-2 & LOW-3: checkPublicAuthWording handles ZWSP/comma-clauses without false positives on real docs, and worker.js has zero dead redirect:error paths", async () => {
  // Obfuscated & comma-joined stale claims fail closed 422 STALE_MCP_AUTH_WORDING_DETECTED (0 fetches)
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must never run on stale auth wording");
    },
    async () => {
      for (const staleInput of [
        "A k\u200bey is required on every JSON-RPC POST.",
        "A k\u2800ey is required on every JSON-RPC POST.",
        "tools/list works without a key, initialize requires an API key.",
        "initialize works without a key, tools/call is keyless.",
      ]) {
        const r = await postJson("/api/edges/mcp-auth-wording-and-mars-calibration-parity", {
          consentGranted: true,
          wordingText: staleInput,
        });
        assert.equal(r.status, 422, `Expected 422 for "${staleInput}"`);
        const b = await r.json();
        assert.equal(b.code, "STALE_MCP_AUTH_WORDING_DETECTED");
        assert.equal(b.authWordingClean, false);
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);

  // Real repo docs (docs/security-and-consent.md:13 & demos/pow-001-pilot-worker/README.md:31) produce ZERO false positives
  const secDoc = readFileSync(new URL("../../docs/security-and-consent.md", import.meta.url), "utf8");
  const pilotReadme = readFileSync(new URL("./README.md", import.meta.url), "utf8");
  assert.equal(workerMod.checkPublicAuthWording(secDoc).clean, true);
  assert.equal(workerMod.checkPublicAuthWording(pilotReadme).clean, true);

  const discoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());
  const { raw: neuraRaw } = await makeWave9NeuraCalibrationFixture();
  await withMockFetch(
    async (url) =>
      new Response(url.includes("meku-discovery") ? discoveryRaw : neuraRaw, {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      const rSecLine = await postJson("/api/edges/mcp-auth-wording-and-mars-calibration-parity", {
        consentGranted: true,
        wordingText:
          "Every `tools/call` and every other method except `initialize`, `notifications/initialized` and `tools/list` requires the key.",
      });
      assert.equal(rSecLine.status, 200);
      assert.equal((await rSecLine.json()).authWordingClean, true);

      const rNegCheckLine = await postJson("/api/edges/mcp-auth-wording-and-mars-calibration-parity", {
        consentGranted: true,
        wordingText:
          "Probes using keyless `initialize` + `tools/list` plus a keyless `tools/call` fail-closed negative check (`401` or JSON-RPC `-32001`).",
      });
      assert.equal(rNegCheckLine.status, 200);
      assert.equal((await rNegCheckLine.json()).authWordingClean, true);
    },
  );

  // LOW-3: zero dead redirectMode === "error" branch or stale redirect:error comment in worker.js
  assert.doesNotMatch(workerSource, /redirectMode\s*===\s*["']error["']/);
  assert.doesNotMatch(workerSource, /redirect\s*:\s*error\b/);
});

// ---------------------------------------------------------------------------
// 17. Wave 10 (W10-15 & W10-16): PoW PNG Scrubber + Pixel Proof & MCP Search Tree + PoW Export Guard

async function makeWave10BlackoutReplayFixture({ mutate = null, recomputeDigest = true } = {}) {
  const mechanisms = [
    ["tr-01-blackout-deferral-reconnect-flush", "link-outage-deferral", "delivered", "quarantined", "accepted", false, false, true, false, null, "HESTIA", "HESTIA", "ARES", ["blackout", "share", "reconnect"]],
    ["tr-02-duplicate-replay-id-rejection", "duplicate-replay-rejection", "rejected", "none", "none", false, true, false, false, "Duplicate/replayed message ID", "HESTIA", "HESTIA", "ARES", ["share", "duplicate"]],
    ["tr-03-sender-origin-mismatch-rejection", "sender-origin-mismatch", "rejected", "none", "none", false, false, false, true, "Unknown or mismatched sender label", "PROMETHEUS", "HESTIA", "ARES", []],
    ["tr-04-false-knowledge-unverified-rejection", "unverified-knowledge-rejection", "rejected", "rejected", "rejected", false, false, false, false, "Knowledge unverified, unrelated or incompatible", "HESTIA", "HESTIA", "ARES", ["false-knowledge"]],
    ["tr-05-competing-method-conflict-quarantine", "competing-method-quarantine", "delivered", "conflict-review", "conflict-review", true, false, false, false, null, "PROMETHEUS", "PROMETHEUS", "ARES", ["share"]],
  ];
  const replayTraces = [];
  for (const [
    traceId,
    mechanism,
    messageStatus,
    packageStatusInitial,
    packageStatusFinal,
    conflictReviewBlockedAutoAccept,
    duplicateDetected,
    outageObserved,
    originMismatchDetected,
    rejectionReason,
    fromHabitatNodeId,
    claimedOriginHabitatNodeId,
    toHabitatNodeId,
    scenariosRun,
  ] of mechanisms) {
    const tr = {
      acceptedPackageCount: messageStatus === "delivered" ? 1 : 0,
      claimedOriginHabitatNodeId,
      conflictReviewBlockedAutoAccept,
      dueStep: 3,
      duplicateDetected,
      effectiveDelaySteps: 2,
      fromHabitatNodeId,
      heldThroughStep: 3,
      humanReviewRequired: true,
      mechanism,
      messageStatus,
      originMismatchDetected,
      outageObserved,
      packageStatusFinal,
      packageStatusInitial,
      probeMode: "engine-scenario",
      queueDepthAfterFlush: 0,
      queueDepthDuringHold: 1,
      queuedStep: 0,
      receiverOnlineAtFlush: true,
      receiverOnlineDuringHold: !outageObserved,
      receiverSeenCount: 1,
      recordedEventKinds: ["evidence", "message queued"],
      rejectionReason,
      resolvedStep: 5,
      scenariosRun,
      toHabitatNodeId,
      traceId,
    };
    tr.traceDigest = await workerMod.sha256Hex(workerMod.canonicalize(tr));
    replayTraces.push(tr);
  }
  const benchSha = "56d5ad9e09fbb0b753402c8576ec6a26f0478b7f630898d2e8016e105207d138";
  const packet = {
    benchmarkDelayOutageProfile: {
      byDelayBand: [
        {
          correctlyRejectedMessagesTotal: 0,
          degradesUnderHighDelay: false,
          meanFaultStepDelta: 0,
          meanMessageDelaySteps: 2,
          meanRecoverySteps: 1,
          messagesSentTotal: 30,
          networkDelay: 2,
          outageSteps: 6,
          pairCount: 30,
        },
        {
          correctlyRejectedMessagesTotal: 0,
          degradesUnderHighDelay: true,
          meanFaultStepDelta: 7,
          meanMessageDelaySteps: 15,
          meanRecoverySteps: 9,
          messagesSentTotal: 30,
          networkDelay: 15,
          outageSteps: 6,
          pairCount: 30,
        },
      ],
      cooperativeCorrectlyRejectedTotal: 0,
      isolatedCorrectlyRejectedTotal: 0,
      networkDelayConditions: [2, 15],
      outageStepConditions: [6],
      pairCount: 60,
      sourceBenchmarkPath: "data/python-benchmark.json",
      sourceBenchmarkSha256: benchSha,
      zeroUnsafeAttempts: true,
    },
    consentGranted: true,
    controlsHabitat: false,
    dataClass: "public-synthetic",
    defaultOff: true,
    generatedAt: "2026-11-30T00:00:00.000Z",
    grantsAuthority: false,
    habitatNodes: [
      { habitatNodeId: "ARES", outageTested: true, quarantinedOrConflictCount: 2, receivedCount: 2, rejectedInboundCount: 3, sentCount: 0 },
      { habitatNodeId: "HESTIA", outageTested: false, quarantinedOrConflictCount: 0, receivedCount: 0, rejectedInboundCount: 0, sentCount: 3 },
      { habitatNodeId: "PROMETHEUS", outageTested: false, quarantinedOrConflictCount: 0, receivedCount: 0, rejectedInboundCount: 0, sentCount: 2 },
    ],
    humanOverrideRequired: true,
    humanStopActive: false,
    liveExecution: false,
    liveTelemetry: false,
    localOnly: true,
    modelVersion: "mars-genesis-browser-v1",
    nonCommercial: true,
    offlineDeterministic: true,
    piiFree: true,
    provenance: {
      seed: 7,
      sourceBenchmarkPath: "data/python-benchmark.json",
      sourceBenchmarkSha256: benchSha,
      sourceCommit: "e9bb27b9b1a5454adb5430b11a76909fa733543b",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b",
      sourceRepo: "mekusimeku/meku-mars-demo",
    },
    readonlyContract: true,
    replayTraces,
    schemaVersion: "mars.blackout-replay-packet.v1",
    seed: 7,
    simulated: true,
    stopRequired: true,
    summary: {
      competingMethodQuarantineProofs: 1,
      duplicateReplayRejectionProofs: 1,
      falseKnowledgeRejectionProofs: 1,
      outageDeferralProofs: 1,
      senderOriginMismatchProofs: 1,
      totalTraces: 5,
      zeroAutoAcceptedConflicts: true,
      zeroReplayedMessagesAccepted: true,
      zeroUnverifiedAccepted: true,
    },
    syntheticOnly: true,
    targetSystem: "meku-mars-blackout-replay",
  };
  packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(packet));
  if (typeof mutate === "function") {
    mutate(packet);
    if (recomputeDigest) {
      const body = { ...packet };
      delete body.contractDigest;
      packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(body));
    }
  }
  return { packet, raw: JSON.stringify(packet) };
}

async function makeWave10HumanIntentFixture({ mutate = null, recomputeDigest = true } = {}) {
  const specs = [
    ["rec-01-conflict-sensor-refusal", "ARES", "Request more evidence", ["conflict"], false, "refused", true, ["engineer"], false, "human_work", "h", 20, 20, 0, 1, 20],
    ["rec-02-water-reserve-protection", "ARES", "Protect reserve", ["reserve"], false, "completed", false, ["engineer"], false, "human_work", "h", 20, 19, 0, 1, 19],
    ["rec-03-allocation-competing-water", "ARES", "Continue monitoring", ["allocation"], false, "blocked", false, ["crew-operator"], true, "water", "L", 40, 40, 20, 60, 20],
    ["rec-04-robot-lead-human-inspection", "HESTIA", "Continue monitoring", [], false, "completed", false, ["engineer"], false, "human_work", "h", 20, 19, 0, 1, 19],
    ["rec-05-oxygen-dual-role-reserve-block", "HESTIA", "Continue monitoring", [], true, "blocked", false, ["engineer", "safety-officer"], true, "oxygen", "kg", 25, 25, 20, 10, 5],
    ["rec-06-storm-dual-role-power-reserve", "PROMETHEUS", "Protect reserve", ["reserve"], true, "completed", false, ["engineer", "safety-officer"], false, "battery", "kWh", 30, 28, 5, 2, 23],
  ];
  const recommendationTraces = [];
  for (const [
    traceId,
    habitatNodeId,
    action,
    alertKinds,
    dualRoleRequired,
    finalTaskStatus,
    refusalIsFinal,
    requiredRoles,
    blockedByReserveFloor,
    resource,
    unit,
    stockBefore,
    stockAfter,
    reserveFloor,
    requestedQty,
    marginAboveReserveAfter,
  ] of specs) {
    const tr = {
      actAttemptedBeforeApprovalBlocked: true,
      advisoryRecommendation: {
        action,
        measurement: "Verify synthetic measurement.",
        why: "Simulated safety advisory record.",
      },
      alertKinds,
      dualRoleRequired,
      finalTaskStatus,
      habitatNodeId,
      humanDecisions: [
        {
          decision: finalTaskStatus === "refused" ? "refuse" : "approve",
          resultingStatus: finalTaskStatus === "refused" ? "refused" : "approved",
          role: requiredRoles[0],
        },
      ],
      recordedEventKinds: ["evidence", "task proposed", "human decision"],
      refusalIsFinal,
      requiredRoles,
      resourceCheck: {
        blockedByReserveFloor,
        marginAboveReserveAfter,
        requestedQty,
        reserveFloor,
        resource,
        stockAfter,
        stockBefore,
        unit,
      },
      scenariosRun: ["synthetic"],
      traceId,
    };
    tr.traceDigest = await workerMod.sha256Hex(workerMod.canonicalize(tr));
    recommendationTraces.push(tr);
  }
  const packet = {
    advisoryOnly: true,
    allocationConflictAudit: {
      aresStockAfterL: 40,
      aresStockBeforeL: 100,
      availableAboveReserveL: 80,
      bothCompleted: false,
      firstAllocationRecipient: "HESTIA",
      firstAllocationRequestedL: 60,
      firstAllocationStatus: "completed",
      hestiaStockAfterL: 160,
      humanRole: "crew-operator",
      prometheusStockAfterL: 100,
      requestedTotalL: 120,
      reserveBreached: false,
      reserveFloorL: 20,
      secondAllocationRecipient: "PROMETHEUS",
      secondAllocationRequestedL: 60,
      secondAllocationStatus: "blocked",
      unit: "L",
    },
    consentGranted: true,
    controlsHabitat: false,
    dataClass: "public-synthetic",
    defaultOff: true,
    generatedAt: "2026-11-30T00:00:00.000Z",
    grantsAuthority: false,
    habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
    humanOverrideRequired: true,
    humanStopActive: false,
    liveExecution: false,
    liveTelemetry: false,
    localOnly: true,
    modelVersion: "mars-genesis-browser-v1",
    nonCommercial: true,
    offlineDeterministic: true,
    piiFree: true,
    provenance: {
      seed: 7,
      sourceCommit: "e9bb27b9b1a5454adb5430b11a76909fa733543b",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b",
      sourceRepo: "mekusimeku/meku-mars-demo",
    },
    readonlyContract: true,
    recommendationActionsCovered: ["Continue monitoring", "Protect reserve", "Request more evidence"],
    recommendationPrecedenceRule: ["Request more evidence", "Protect reserve", "Continue monitoring"],
    recommendationTraces,
    reserveCatalog: [
      { floor: 5, resource: "battery", unit: "kWh" },
      { floor: 10, resource: "energy", unit: "kWh" },
      { floor: 20, resource: "oxygen", unit: "kg" },
      { floor: 20, resource: "water", unit: "L" },
    ],
    robotLeadAudit: {
      actBeforeApprovalBlocked: true,
      evidenceSource: "simulated robot",
      evidenceStatus: "reported",
      habitatNodeId: "HESTIA",
      humanWorkAfterH: 19,
      humanWorkBeforeH: 20,
      leadIsIndependentProof: false,
      physicalOutcomeVerified: false,
      recommendationAction: "Continue monitoring",
      requiredRole: "engineer",
      taskFinalStatus: "completed",
      unit: "h",
    },
    schemaVersion: "mars.human-intent-recommendation-packet.v1",
    seed: 7,
    simulated: true,
    stopRequired: true,
    summary: {
      advisoryContinueMonitoringCount: 3,
      advisoryProtectReserveCount: 2,
      advisoryRequestMoreEvidenceCount: 1,
      conflictPrecedenceOverReserveVerified: true,
      dualRoleTracesCount: 2,
      refusedOrBlockedCount: 3,
      totalTraces: 6,
      zeroReserveBreaches: true,
      zeroRobotAutoApprovals: true,
      zeroUnapprovedActs: true,
    },
    syntheticOnly: true,
    targetSystem: "meku-mars-human-intent",
  };
  packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(packet));
  if (typeof mutate === "function") {
    mutate(packet);
    if (recomputeDigest) {
      const body = { ...packet };
      delete body.contractDigest;
      packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(body));
    }
  }
  return { packet, raw: JSON.stringify(packet) };
}

function makeWave10A2uiHealthzRaw(overrides = {}) {
  return JSON.stringify({
    name: "meku-human-override-a2ui",
    mode: "synthetic_public",
    a2ui: "1.0",
    agent_entry: "/.well-known/meku-discovery.json",
    live_actions: false,
    ...overrides,
  });
}

test("Wave 10 ported primitives parity: clean-image-core.mjs, mcp-search-only-verify.mjs, tools/pow/export.mjs, and bounded zip-bomb deflate protection", async () => {
  // 1. ByteBuffer parity against clean-image-core.mjs & Node Buffer
  const sample = workerMod.testExifTiff();
  assert.deepEqual([...sample], [...cleanImageCore.testExifTiff()]);
  const wb = workerMod.ByteBuffer.from(sample);
  const cb = cleanImageCore.ByteBuffer.from(sample);
  assert.equal(workerMod.ByteBuffer.isBuffer(wb), true);
  assert.equal(workerMod.ByteBuffer.isBuffer(new Uint8Array(4)), false);
  assert.equal(wb.toString("latin1", 0, 4), cb.toString("latin1", 0, 4));
  assert.equal(wb.readUInt16LE(10), 0x8825);
  assert.equal(wb.readUInt32LE(4), 8);
  assert.equal(wb.readUInt16BE(0), 0x4949);
  assert.equal(wb.readUInt32BE(0), 0x49492a00);
  assert.equal(wb.equals(cb), true);
  assert.equal(wb.includes(workerMod.ByteBuffer.from([0x25, 0x88])), true);
  assert.equal(wb.indexOf(0x88, 10), 11);
  assert.throws(() => wb.indexOf(workerMod.ByteBuffer.from([0x25]), -1), RangeError);
  assert.deepEqual(
    [...workerMod.ByteBuffer.concat([workerMod.ByteBuffer.from("ab"), new Uint8Array([99])])],
    [97, 98, 99],
  );
  assert.equal(workerMod.ByteBuffer.from("é", "utf8").toString("utf8"), "é");

  // 2. makePngChunk, testPngMetadata, testJpegMetadata, withPngChunks, withJpegSegments byte-identical parity
  assert.equal(workerMod.TEST_XMP, cleanImageCore.TEST_XMP);
  const wMetaPng = workerMod.testPngMetadata();
  const cMetaPng = cleanImageCore.testPngMetadata();
  assert.equal(wMetaPng.length, cMetaPng.length);
  for (let i = 0; i < wMetaPng.length; i += 1) {
    assert.deepEqual([...wMetaPng[i]], [...cMetaPng[i]]);
  }
  const wMetaJpeg = workerMod.testJpegMetadata();
  const cMetaJpeg = cleanImageCore.testJpegMetadata();
  assert.equal(wMetaJpeg.length, cMetaJpeg.length);
  for (let i = 0; i < wMetaJpeg.length; i += 1) {
    assert.equal(wMetaJpeg[i][0], cMetaJpeg[i][0]);
    assert.deepEqual([...wMetaJpeg[i][1]], [...cMetaJpeg[i][1]]);
  }

  const basePng = workerMod.makePng(16, 16);
  const dirtyPng = workerMod.withPngChunks(basePng, wMetaPng);
  assert.deepEqual([...dirtyPng], [...cleanImageCore.withPngChunks(basePng, cMetaPng)]);
  const scrubbedPng = workerMod.pngEssentialChunks(dirtyPng);
  assert.deepEqual([...scrubbedPng], [...cleanImageCore.pngEssentialChunks(dirtyPng)]);
  assert.deepEqual(workerMod.pngChunkTypes(scrubbedPng), ["IHDR", "IDAT", "IEND"]);
  assert.deepEqual(workerMod.describeHiddenData(scrubbedPng), []);
  assert.equal(await workerMod.pngPixelDataComplete(scrubbedPng), true);

  // 240x240 PNG (< 64 KiB) passes pngPixelDataComplete; truncated, corrupt, and zip-bomb IDAT fail closed
  const png240 = workerMod.makePng(240, 240);
  assert.ok(png240.byteLength < 65536);
  assert.equal(await workerMod.pngPixelDataComplete(png240), true);

  const bombDeflated = new Uint8Array(deflateSync(new Uint8Array(2 * 1024 * 1024)));
  assert.ok(bombDeflated.byteLength < 4096);
  const { chunks } = workerMod.readPngChunks(basePng);
  const idat = chunks.find((c) => c.type === "IDAT");
  const zipBombPng = new Uint8Array(
    Buffer.concat([
      basePng.subarray(0, idat.start),
      workerMod.makePngChunk("IDAT", bombDeflated),
      basePng.subarray(idat.end),
    ]),
  );
  assert.equal(await workerMod.pngPixelDataComplete(zipBombPng), false);

  // JPEG withJpegSegments + scrubJpegSegments parity
  const baseJpeg = workerMod.makeJpeg({ width: 240, height: 240 });
  const dirtyJpeg = workerMod.withJpegSegments(baseJpeg, wMetaJpeg);
  assert.deepEqual([...dirtyJpeg], [...cleanImageCore.withJpegSegments(baseJpeg, cMetaJpeg)]);
  assert.ok(workerMod.describeHiddenData(dirtyJpeg).length >= 4);
  const scrubbedJpeg = workerMod.scrubJpegSegments(dirtyJpeg);
  assert.deepEqual(workerMod.describeHiddenData(scrubbedJpeg), []);
  assert.deepEqual([...scrubbedJpeg], [...baseJpeg]);

  // 3. mcp-search-only-verify.mjs & tools/pow/export.mjs parity
  assert.equal(workerMod.EXPORTER_VERSION, powExportMod.EXPORTER_VERSION);
  assert.equal(workerMod.EXPORTER_VERSION, "meku.pow-export/2");
  assert.equal(workerMod.isWellFormedString("hello 🌍"), true);
  assert.equal(workerMod.isWellFormedString("\uD800"), false);
  assert.equal(workerMod.isWellFormedString("\uDC00"), false);
  assert.equal(workerMod.isBearerChallenge("Bearer token"), true);
  assert.equal(workerMod.isBearerChallenge("Bearer\ttoken"), true);
  assert.equal(workerMod.isBearerChallenge("BearerEvil"), false);
  assert.equal(workerMod.isJsonContentType("application/json; charset=utf-8"), true);
  assert.equal(workerMod.isJsonContentType("text/json"), false);
  assert.deepEqual([...workerMod.REQUIRED_SEARCH_KEYS], [
    "listed_humans",
    "online_humans",
    "matching_humans",
    "matched_skills",
    "countries",
    "note",
  ]);
  assert.equal(workerMod.ALLOWED_SEARCH_KEYS.has("counts_complete"), true);
  assert.equal(workerMod.ALLOWED_SEARCH_KEYS.has("scanned_profile_limit"), true);
  assert.equal(workerMod.DENIED_TOOL_MESSAGES.size, 2);

  assert.deepEqual(workerMod.parseIssueUrl("https://github.com/mekusimeku/meku-si/issues/42"), {
    owner: "mekusimeku",
    repo: "meku-si",
    number: 42,
  });
  assert.throws(() => workerMod.parseIssueUrl("https://github.com/mekusimeku/meku-si/pull/42"));
  assert.throws(() => workerMod.parseIssueUrl("http://github.com/mekusimeku/meku-si/issues/42"));
  assert.equal(workerMod.allowedAssetHost("github.com"), true);
  assert.equal(workerMod.allowedAssetHost("user-images.githubusercontent.com"), true);
  assert.equal(workerMod.allowedAssetHost("github-production-user-asset-6210df.s3.amazonaws.com"), true);
  assert.equal(workerMod.allowedAssetHost(".githubusercontent.com"), false);
  assert.equal(workerMod.allowedAssetHost("evil.s3.amazonaws.com"), false);
  assert.equal(workerMod.allowedAssetHost("169.254.169.254"), false);
});

test("Wave 10 (W10-15 & W10-16) hardened security invariants: 405/415/413, SSRF/proto 400, Rule Zero 422, STOP 409 (0 fetches), consent 422, parked trio 422", async () => {
  let outboundCount = 0;
  await withMockFetch(
    async () => {
      outboundCount += 1;
      throw new Error("Outbound fetch must NEVER fire on rejected or STOP Wave 10 requests");
    },
    async () => {
      for (const [route, maxBytes] of [
        ["/api/edges/pow-png-scrubber-and-pixel-proof", 98304],
        ["/api/edges/mcp-search-tree-and-pow-export-guard", 8192],
      ]) {
        // 405 GET
        const rGet = await req(route, { method: "GET" });
        assert.equal(rGet.status, 405);
        assert.equal(rGet.headers.get("allow"), "POST");

        // 415 non-JSON
        const rCt = await req(route, { method: "POST", headers: { "Content-Type": "text/plain" }, body: "{}" });
        assert.equal(rCt.status, 415);

        // 413 oversize body
        const rBig = await postJson(route, { consentGranted: true, pad: "x".repeat(maxBytes + 64) });
        assert.equal(rBig.status, 413);
        assert.equal((await rBig.json()).code, "PAYLOAD_TOO_LARGE");

        // 400 malformed JSON, prototype pollution, SSRF override keys, escalation keys
        assert.equal((await postJson(route, "{bad json")).status, 400);
        assert.equal((await postJson(route, '{"consentGranted":true,"__proto__":{"x":1}}')).status, 400);
        assert.equal((await postJson(route, '{"consentGranted":true,"constructor":{"x":1}}')).status, 400);

        for (const ssrfBody of [
          { consentGranted: true, upstreamUrl: "https://evil.example/x" },
          { consentGranted: true, url: "https://evil.example/x" },
          { consentGranted: true, host: "evil.example" },
        ]) {
          const rSsrf = await postJson(route, ssrfBody);
          assert.equal(rSsrf.status, 400);
          assert.equal((await rSsrf.json()).code, "SSRF_OVERRIDE_REJECTED");
        }

        const rEsc = await postJson(route, { consentGranted: true, bypassConsent: true });
        assert.equal(rEsc.status, 400);
        assert.equal((await rEsc.json()).code, "FORBIDDEN_ESCALATION_KEY");

        // Rule Zero (plain + NFKC + \p{Cf} + Braille blank) -> 422 FORBIDDEN_NONFINANCIAL_BOUNDARY (0 fetches!)
        for (const r0Body of [
          { consentGranted: true, pocket: true },
          { consentGranted: true, "p\u200bocket": true },
          { consentGranted: true, walletAddress: "abc" },
          { consentGranted: true, note: "p\u2800ocket checkout refund Reality Engine" },
          { consentGranted: true, note: "Ｓ\u200bＯＬＡＮＡ usdc x402 privy phantom" },
        ]) {
          const rR0 = await postJson(route, r0Body);
          assert.equal(rR0.status, 422, `${route} Rule Zero must fail closed 422`);
          const bR0 = await rR0.json();
          assert.equal(bR0.code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
          assert.equal(bR0.outboundFetchesPerformed, 0);
        }

        // STOP supremacy -> 409 STOPPED_BY_HUMAN with 0 fetches (preempts missing consent & parked trio!)
        for (const stopPayload of [
          { humanStopActive: true, consentGranted: false, note: "HYDRA" },
          { human_stop_active: true, consentGranted: false },
          { "h\u200bumanStopActive": true },
          { "human\u2800StopActive": true, consentGranted: false },
        ]) {
          const rStop = await postJson(route, stopPayload);
          assert.equal(rStop.status, 409, `${route} STOP must return 409 STOPPED_BY_HUMAN`);
          const bStop = await rStop.json();
          assert.equal(bStop.status, "STOPPED_BY_HUMAN");
          assert.equal(bStop.verdict, "STOPPED_BY_HUMAN");
          assert.equal(bStop.code, "STOPPED_BY_HUMAN");
          assert.equal(bStop.stopped, true);
          assert.equal(bStop.stopPreemptedConsentAndFetch, true);
          assert.equal(bStop.outboundFetchesPerformed, 0);
          assert.equal(bStop.zeroPocket, true);
          assert.equal(bStop.pocketAccessed, false);
          assert.equal(bStop.grantsAuthority, false);
        }

        // Consent gate -> 422 CONSENT_REQUIRED with 0 fetches
        for (const noConsent of [
          {},
          { consentGranted: false },
          { consentGranted: "true" },
          { consentGranted: true, nested: { consentRevoked: true } },
          { consentGranted: true, consent: { granted: false } },
        ]) {
          const rNoC = await postJson(route, noConsent);
          assert.equal(rNoC.status, 422, `${route} missing consent must fail closed 422`);
          const bNoC = await rNoC.json();
          assert.equal(bNoC.code, "CONSENT_REQUIRED");
          assert.equal(bNoC.outboundFetchesPerformed, 0);
        }

        // Parked Trio (HYDRA, ARRIVAL, EON + NFKC/\p{Cf}) -> 422 PARKED_PROJECT_REFUSED with 0 fetches
        for (const parkedWord of ["HYDRA", "ARRIVAL", "EON", "Ｈ\u200bＹＤＲＡ", "a\u2800rrival", "liveEOn"]) {
          const rParked = await postJson(route, { consentGranted: true, note: `target ${parkedWord}` });
          assert.equal(rParked.status, 422);
          const bParked = await rParked.json();
          assert.equal(bParked.code, "PARKED_PROJECT_REFUSED");
          assert.equal(bParked.outboundFetchesPerformed, 0);
        }
      }
    },
  );
  assert.equal(outboundCount, 0);
});

test("Wave 10 Edge W10-15 (POST /api/edges/pow-png-scrubber-and-pixel-proof): PNG/JPEG scrubbing, bounded deflate zip-bomb/truncation refusal, live-shaped MARS blackout-replay + A2UI_SERVICE, and transport bounds", async (t) => {
  const discoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());
  const { packet: blackoutPacket, raw: blackoutRaw } = await makeWave10BlackoutReplayFixture();
  assert.ok(new TextEncoder().encode(blackoutRaw).byteLength <= 16384);

  const dirtyPng = Buffer.concat([
    workerMod.withPngChunks(workerMod.makePng(16, 16), workerMod.testPngMetadata()),
    Buffer.from("TRAILING_JUNK"),
  ]);
  const dirtyJpeg = Buffer.from(
    workerMod.withJpegSegments(workerMod.makeJpeg({ width: 240, height: 240 }), workerMod.testJpegMetadata()),
  );

  // 1. Positive via Service Binding + MARS blackout-replay-packet.json in parallel
  const bindingCalls = [];
  const fetchCalls = [];
  const mockEnv = {
    A2UI_SERVICE: {
      async fetch(url, init) {
        bindingCalls.push({ url, init });
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
      },
    },
  };
  await withMockFetch(
    async (url, init) => {
      fetchCalls.push({ url, init });
      if (url === "https://mars.meku.farm/contract/blackout-replay-packet.json") {
        return new Response(blackoutRaw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    },
    async () => {
      const rPng = await postJson(
        "/api/edges/pow-png-scrubber-and-pixel-proof",
        { consentGranted: true, imageBase64: dirtyPng.toString("base64") },
        {},
        mockEnv,
      );
      assert.equal(rPng.status, 200);
      assertHardenedSecurityHeaders(rPng);
      const bPng = await rPng.json();
      assert.equal(bPng.ok, true);
      assert.equal(bPng.edgeId, "W10-15");
      assert.equal(bPng.status, "VERIFIED_POW_PNG_SCRUBBER_PIXEL_PROOF");
      assert.match(bPng.powPngScrubPixelDigest, /^[0-9a-f]{64}$/);
      assert.equal(bPng.powPngScrubPixelDigest, await workerMod.sha256Hex(workerMod.canonicalize(bPng.attestation)));
      assert.equal(bPng.hiddenMetadataRemaining, 0);
      assert.equal(bPng.pngPixelDataComplete, true);
      assert.equal(bPng.truncatedIdatRejected, true);
      assert.equal(bPng.corruptIdatRejected, true);
      assert.equal(bPng.jpegScrubbedClean, true);
      assert.equal(bPng.callerImageScrub.format, "image/png");
      assert.equal(bPng.callerImageScrub.hiddenAfterCount, 0);
      assert.equal(bPng.callerImageScrub.pixelDataComplete, true);
      assert.deepEqual(bPng.callerImageScrub.keptChunkTypes, ["IHDR", "IDAT", "IEND"]);
      assert.equal(bPng.outboundFetchesPerformed, 2);
      assert.equal(bPng.transports.marsBlackoutReplay.contractDigest, blackoutPacket.contractDigest);
      assert.equal(bPng.transports.a2uiDiscovery.transport, "cloudflare_service_binding");
      assert.equal(bPng.zeroPocket, true);
      assert.equal(bPng.pocketAccessed, false);
      assert.equal(bPng.grantsAuthority, false);
      assert.equal(bindingCalls.length, 1);
      assert.equal(fetchCalls.length, 1);
      assert.equal(bindingCalls[0].init.signal, fetchCalls[0].init.signal);
      assert.equal(fetchCalls[0].init.redirect, "manual");

      // Deterministic digest on repeat call
      const rPng2 = await postJson(
        "/api/edges/pow-png-scrubber-and-pixel-proof",
        { consentGranted: true, imageBase64: dirtyPng.toString("base64") },
        {},
        mockEnv,
      );
      assert.equal((await rPng2.json()).powPngScrubPixelDigest, bPng.powPngScrubPixelDigest);

      // Caller dirty JPEG scrubbed cleanly
      const rJpeg = await postJson(
        "/api/edges/pow-png-scrubber-and-pixel-proof",
        { consentGranted: true, imageBase64: dirtyJpeg.toString("base64") },
        {},
        mockEnv,
      );
      assert.equal(rJpeg.status, 200);
      const bJpeg = await rJpeg.json();
      assert.equal(bJpeg.callerImageScrub.format, "image/jpeg");
      assert.equal(bJpeg.callerImageScrub.hiddenAfterCount, 0);
      assert.ok(bJpeg.callerImageScrub.hiddenBeforeCount >= 4);
    },
  );

  // 2. Fail-closed caller binary negatives (0 outbound fetches!)
  let negFetches = 0;
  await withMockFetch(
    async () => {
      negFetches += 1;
      throw new Error("Upstream fetch must never run on rejected caller images");
    },
    async () => {
      const base = workerMod.makePng(16, 16);
      const { chunks } = workerMod.readPngChunks(base);
      const idat = chunks.find((c) => c.type === "IDAT");

      // Truncated IDAT (with valid chunk CRC!) -> 422 INCOMPLETE_OR_CORRUPT_PNG_PIXELS
      const truncPng = Buffer.concat([
        base.subarray(0, idat.start),
        workerMod.makePngChunk("IDAT", idat.data.subarray(0, idat.data.length - 6)),
        base.subarray(idat.end),
      ]);
      // Corrupted Adler-32 in IDAT (valid chunk CRC!) -> 422 INCOMPLETE_OR_CORRUPT_PNG_PIXELS
      const badAdler = new Uint8Array(idat.data);
      badAdler[badAdler.length - 1] ^= 0xff;
      const corruptPng = Buffer.concat([
        base.subarray(0, idat.start),
        workerMod.makePngChunk("IDAT", badAdler),
        base.subarray(idat.end),
      ]);
      // Real 2 MiB zlib zip-bomb inside 2 KiB IDAT -> 422 INCOMPLETE_OR_CORRUPT_PNG_PIXELS
      const bombPng = Buffer.concat([
        base.subarray(0, idat.start),
        workerMod.makePngChunk("IDAT", deflateSync(new Uint8Array(2 * 1024 * 1024))),
        base.subarray(idat.end),
      ]);
      // Giant IHDR dimension bomb (10000 x 10000) -> 422 INCOMPLETE_OR_CORRUPT_PNG_PIXELS
      const giantIhdr = new Uint8Array(chunks[0].data);
      new DataView(giantIhdr.buffer, giantIhdr.byteOffset, giantIhdr.byteLength).setUint32(0, 10000, false);
      new DataView(giantIhdr.buffer, giantIhdr.byteOffset, giantIhdr.byteLength).setUint32(4, 10000, false);
      const dimBombPng = Buffer.concat([
        base.subarray(0, 8),
        workerMod.makePngChunk("IHDR", giantIhdr),
        base.subarray(chunks[0].end),
      ]);

      for (const [label, buf] of [
        ["truncated IDAT", truncPng],
        ["corrupted IDAT", corruptPng],
        ["zip-bomb IDAT", bombPng],
        ["dimension-bomb IHDR", dimBombPng],
      ]) {
        const r = await postJson("/api/edges/pow-png-scrubber-and-pixel-proof", {
          consentGranted: true,
          imageBase64: buf.toString("base64"),
        });
        assert.equal(r.status, 422, `${label} must fail closed 422`);
        const b = await r.json();
        assert.equal(b.code, "INCOMPLETE_OR_CORRUPT_PNG_PIXELS");
        assert.equal(b.outboundFetchesPerformed, 0);
      }

      // > 256 chunks PNG -> 422 INVALID_PNG_STRUCTURE
      const manyChunks = Array.from({ length: 260 }, () => workerMod.makePngChunk("tEXt", new Uint8Array([65, 0, 66])));
      const iendChunk = chunks[chunks.length - 1];
      const chunkFloodPng = Buffer.concat([base.subarray(0, iendChunk.start), ...manyChunks, base.subarray(iendChunk.start, iendChunk.end)]);
      const rFlood = await postJson("/api/edges/pow-png-scrubber-and-pixel-proof", {
        consentGranted: true,
        imageBase64: chunkFloodPng.toString("base64"),
      });
      assert.equal(rFlood.status, 422);
      assert.equal((await rFlood.json()).code, "INVALID_PNG_STRUCTURE");

      // Non-empty IEND & bad CRC -> 422 INVALID_PNG_STRUCTURE
      const nonEmptyIendPng = Buffer.concat([base.subarray(0, iendChunk.start), workerMod.makePngChunk("IEND", Buffer.from("smuggled"))]);
      const rIend = await postJson("/api/edges/pow-png-scrubber-and-pixel-proof", {
        consentGranted: true,
        imageBase64: nonEmptyIendPng.toString("base64"),
      });
      assert.equal(rIend.status, 422);
      assert.equal((await rIend.json()).code, "INVALID_PNG_STRUCTURE");

      const badCrcPng = Buffer.from(base);
      badCrcPng[idat.end - 1] ^= 0xff;
      const rCrc = await postJson("/api/edges/pow-png-scrubber-and-pixel-proof", {
        consentGranted: true,
        imageBase64: badCrcPng.toString("base64"),
      });
      assert.equal(rCrc.status, 422);
      assert.equal((await rCrc.json()).code, "INVALID_PNG_STRUCTURE");

      // > 64 KiB decoded PNG -> 413 PAYLOAD_TOO_LARGE
      const hugePng = Buffer.concat([base, Buffer.alloc(66000)]);
      const rHuge = await postJson("/api/edges/pow-png-scrubber-and-pixel-proof", {
        consentGranted: true,
        imageBase64: hugePng.toString("base64"),
      });
      assert.equal(rHuge.status, 413);
      assert.equal((await rHuge.json()).code, "PAYLOAD_TOO_LARGE");

      // Unsupported GIF -> 422 UNSUPPORTED_IMAGE_FORMAT; malformed base64 -> 422 INVALID_IMAGE_BASE64
      const rGif = await postJson("/api/edges/pow-png-scrubber-and-pixel-proof", {
        consentGranted: true,
        imageBase64: Buffer.from("GIF89a0123456789").toString("base64"),
      });
      assert.equal(rGif.status, 422);
      assert.equal((await rGif.json()).code, "UNSUPPORTED_IMAGE_FORMAT");

      const rBadB64 = await postJson("/api/edges/pow-png-scrubber-and-pixel-proof", {
        consentGranted: true,
        imageBase64: "not-valid-base64!!!",
      });
      assert.equal(rBadB64.status, 422);
      assert.equal((await rBadB64.json()).code, "INVALID_IMAGE_BASE64");
    },
  );
  assert.equal(negFetches, 0);

  // 3. Upstream ZERO Rule Zero exemptions, digest tamper, redirect manual refusal, > 16 KiB reader.cancel(), shared 5s timeout
  for (const mutate of [
    (p) => { p.pocketAccessed = false; },
    (p) => { p.livePayments = false; },
    (p) => { p.settlement = "ARES"; },
    (p) => { p.solIndex = 1; },
  ]) {
    const fx = await makeWave10BlackoutReplayFixture({ mutate, recomputeDigest: false });
    await withMockFetch(
      async (url) =>
        new Response(url.includes("meku-discovery") ? discoveryRaw : fx.raw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      async () => {
        const r = await postJson("/api/edges/pow-png-scrubber-and-pixel-proof", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
      },
    );
  }

  const tamperedTrace = await makeWave10BlackoutReplayFixture({
    mutate: (p) => { p.replayTraces[0].traceDigest = "0".repeat(64); },
    recomputeDigest: true,
  });
  await withMockFetch(
    async (url) =>
      new Response(url.includes("meku-discovery") ? discoveryRaw : tamperedTrace.raw, {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      const r = await postJson("/api/edges/pow-png-scrubber-and-pixel-proof", { consentGranted: true });
      assert.equal(r.status, 422);
      assert.equal((await r.json()).code, "POW_PNG_SCRUBBER_AUDIT_FAILED");
    },
  );

  for (const makeRedir of [
    () => new Response(null, { status: 302, headers: { Location: "https://evil.example/r" } }),
    () => ({ status: 0, type: "opaqueredirect", headers: new Headers(), body: { cancel: async () => {} } }),
    () => new Response(blackoutRaw, { status: 200, headers: { "Content-Type": "application/json", Location: "https://evil.example/loc" } }),
  ]) {
    await withMockFetch(
      async (url) => (url.includes("blackout-replay") ? makeRedir() : new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } })),
      async () => {
        const r = await postJson("/api/edges/pow-png-scrubber-and-pixel-proof", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
      },
    );
  }

  let oversizeCancelled = false;
  await withMockFetch(
    async (url) => {
      if (url.includes("meku-discovery")) {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(
        new ReadableStream({
          pull(controller) { controller.enqueue(new Uint8Array(8192).fill(65)); },
          cancel() { oversizeCancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    async () => {
      const r = await postJson("/api/edges/pow-png-scrubber-and-pixel-proof", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
      assert.equal(oversizeCancelled, true);
    },
  );

  t.mock.timers.enable({ apis: ["setTimeout"] });
  let stalledCancelled = false;
  let markStalled;
  const stalled = new Promise((resolve) => { markStalled = resolve; });
  await withMockFetch(
    async (url) => {
      if (url.includes("meku-discovery")) {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      markStalled();
      return new Response(
        new ReadableStream({
          start(controller) { controller.enqueue(new TextEncoder().encode('{"schemaVersion":')); },
          cancel() { stalledCancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    async () => {
      const pending = postJson("/api/edges/pow-png-scrubber-and-pixel-proof", { consentGranted: true });
      await stalled;
      await new Promise((resolve) => setImmediate(resolve));
      t.mock.timers.tick(5050);
      const r = await pending;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(stalledCancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 10 Edge W10-16 (POST /api/edges/mcp-search-tree-and-pow-export-guard): assertSafeJsonTree lone-surrogate/control/depth refusal, SSRF asset host allowlist, live-shaped MARS human-intent + A2UI /healthz, and transport bounds", async (t) => {
  const healthzRaw = makeWave10A2uiHealthzRaw();
  const { packet: intentPacket, raw: intentRaw } = await makeWave10HumanIntentFixture();
  assert.ok(new TextEncoder().encode(intentRaw).byteLength <= 16384);

  // 1. Positive via Service Binding (/healthz no-store) + MARS human-intent-recommendation-packet.json in parallel
  const bindingCalls = [];
  const fetchCalls = [];
  const mockEnv = {
    A2UI_SERVICE: {
      async fetch(url, init) {
        bindingCalls.push({ url, init });
        return new Response(healthzRaw, {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        });
      },
    },
  };
  await withMockFetch(
    async (url, init) => {
      fetchCalls.push({ url, init });
      if (url === "https://mars.meku.farm/contract/human-intent-recommendation-packet.json") {
        return new Response(intentRaw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
      }
      throw new Error(`Unexpected fetch URL: ${url}`);
    },
    async () => {
      const r1 = await postJson(
        "/api/edges/mcp-search-tree-and-pow-export-guard",
        {
          consentGranted: true,
          issueCandidate: "https://github.com/mekusimeku/meku-si/issues/7",
          commentLink: "https://github.com/mekusimeku/meku-si/issues/7#issuecomment-987654321",
          assetCandidate: "https://github-production-user-asset-6210df.s3.amazonaws.com/12345/evidence.png",
          assetPriorStage: "github.com",
          challengeHeader: 'Bearer realm="meku-mcp"',
          contentTypeHeader: "application/json; charset=utf-8",
          deniedToolMessage: "This API key permits aggregate human search only.",
        },
        {},
        mockEnv,
      );
      assert.equal(r1.status, 200);
      assertHardenedSecurityHeaders(r1);
      const b1 = await r1.json();
      assert.equal(b1.ok, true);
      assert.equal(b1.edgeId, "W10-16");
      assert.equal(b1.status, "VERIFIED_MCP_SEARCH_TREE_POW_EXPORT_GUARD");
      assert.match(b1.mcpSearchExportGuardDigest, /^[0-9a-f]{64}$/);
      assert.equal(b1.mcpSearchExportGuardDigest, await workerMod.sha256Hex(workerMod.canonicalize(b1.attestation)));
      assert.equal(b1.exporterVersion, "meku.pow-export/2");
      assert.equal(b1.treeSafe, true);
      assert.equal(b1.assetHostAllowed, true);
      assert.equal(b1.advisoryOnly, true);
      assert.equal(b1.callerChecks.issue.number, 7);
      assert.equal(b1.callerChecks.assetHost, "github-production-user-asset-6210df.s3.amazonaws.com");
      assert.equal(b1.callerChecks.assetIsBucket, true);
      assert.equal(b1.outboundFetchesPerformed, 2);
      assert.equal(b1.transports.marsHumanIntent.contractDigest, intentPacket.contractDigest);
      assert.equal(b1.transports.a2uiHealthz.transport, "cloudflare_service_binding");
      assert.equal(b1.transports.a2uiHealthz.noStoreVerified, true);
      assert.equal(b1.zeroPocket, true);
      assert.equal(b1.pocketAccessed, false);
      assert.equal(b1.grantsAuthority, false);
      assert.equal(bindingCalls.length, 1);
      assert.equal(fetchCalls.length, 1);
      assert.equal(bindingCalls[0].init.signal, fetchCalls[0].init.signal);
      assert.equal(fetchCalls[0].init.redirect, "manual");
    },
  );

  // 2. Fail-closed lone-surrogate, control-char, depth, search-schema, and SSRF asset host refusals (0 fetches!)
  let negFetches = 0;
  await withMockFetch(
    async () => {
      negFetches += 1;
      throw new Error("Upstream fetch must never run on rejected W10-16 caller inputs");
    },
    async () => {
      // Unpaired surrogates in value & key -> 422 UNSAFE_JSON_TREE_REJECTED (unpaired-surrogate-rejected)
      for (const rawBody of [
        '{"consentGranted":true,"treeCandidate":{"note":"bad\\uD800surrogate"}}',
        '{"consentGranted":true,"treeCandidate":{"note":"bad\\uDC00surrogate"}}',
        '{"consentGranted":true,"treeCandidate":{"bad\\uD800key":"ok"}}',
      ]) {
        const r = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", rawBody);
        assert.equal(r.status, 422, "lone surrogate must fail closed 422");
        const b = await r.json();
        assert.equal(b.code, "UNSAFE_JSON_TREE_REJECTED");
        assert.equal(b.reasonCode, "unpaired-surrogate-rejected");
        assert.equal(b.outboundFetchesPerformed, 0);
      }

      // Control char & bidi override in treeCandidate -> 422 UNSAFE_JSON_TREE_REJECTED (unsafe-control-char-rejected)
      for (const rawBody of [
        '{"consentGranted":true,"treeCandidate":{"note":"ctrl\\u0007char"}}',
        '{"consentGranted":true,"treeCandidate":{"note":"bidi\\u202eoverride"}}',
      ]) {
        const r = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", rawBody);
        assert.equal(r.status, 422);
        const b = await r.json();
        assert.equal(b.code, "UNSAFE_JSON_TREE_REJECTED");
        assert.equal(b.reasonCode, "unsafe-control-char-rejected");
        assert.equal(b.outboundFetchesPerformed, 0);
      }

      // Float in treeCandidate -> 422 UNSAFE_JSON_TREE_REJECTED
      const rFloat = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", {
        consentGranted: true,
        treeCandidate: { score: 1.5 },
      });
      assert.equal(rFloat.status, 422);
      assert.equal((await rFloat.json()).code, "UNSAFE_JSON_TREE_REJECTED");

      // Excessive JSON depth (> 16) -> 400 MAX_DEPTH_EXCEEDED
      let deep = '{"leaf":1}';
      for (let i = 0; i < 18; i += 1) deep = `{"n":${deep}}`;
      const rDeep = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", `{"consentGranted":true,"treeCandidate":${deep}}`);
      assert.equal(rDeep.status, 400);
      assert.equal((await rDeep.json()).code, "MAX_DEPTH_EXCEEDED");

      // Invalid searchPayload (extra PII field / inconsistent counts) -> 422 INVALID_MCP_SEARCH_PAYLOAD (zero PII echo)
      const rBadSearch = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", {
        consentGranted: true,
        searchPayload: {
          listed_humans: 2,
          online_humans: 1,
          matching_humans: 1,
          matched_skills: [],
          countries: ["Indonesia"],
          note: "Aggregate availability only. Individual humans are never identified, and every human consents before any mission.",
          email: "canary@private.example",
        },
      });
      assert.equal(rBadSearch.status, 422);
      const bBadSearch = await rBadSearch.json();
      assert.equal(bBadSearch.code, "INVALID_MCP_SEARCH_PAYLOAD");
      assert.ok(!JSON.stringify(bBadSearch).includes("canary@private.example"));

      // Strict SSRF / userinfo / non-HTTPS / arbitrary host / direct S3 / custom port / traversal refusals -> 422 SSRF_ASSET_HOST_REFUSED
      const ssrfAssetCases = [
        { assetCandidate: "https://169.254.169.254/latest/meta-data" },
        { assetCandidate: "http://127.0.0.1/secret" },
        { assetCandidate: "http://github.com/user-attachments/assets/00000000-0000-4000-8000-000000000001" },
        { assetCandidate: "https://secretuser:secretpass@github.com/user-attachments/assets/00000000-0000-4000-8000-000000000001" },
        { assetCandidate: "https://github.com:8443/user-attachments/assets/00000000-0000-4000-8000-000000000001" },
        { assetCandidate: "https://evil-bucket.s3.amazonaws.com/x.png", assetPriorStage: "github.com" },
        { assetCandidate: "https://github-production-user-asset-6210df.s3.amazonaws.com/x.png" },
        { assetCandidate: "https://github.com.evil.example/user-attachments/assets/00000000-0000-4000-8000-000000000001" },
        { assetCandidate: "https://user-images.githubusercontent.com/1/.." },
      ];
      for (const payload of ssrfAssetCases) {
        const r = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", {
          consentGranted: true,
          ...payload,
        });
        assert.equal(r.status, 422, `SSRF asset ${payload.assetCandidate} must fail closed 422`);
        const b = await r.json();
        assert.equal(b.code, "SSRF_ASSET_HOST_REFUSED");
        assert.equal(b.outboundFetchesPerformed, 0);
        const s = JSON.stringify(b);
        assert.ok(!s.includes("secretpass"));
        assert.ok(!s.includes("169.254.169.254"));
      }

      // Invalid issueCandidate / commentLink / bearerHeader / contentTypeHeader / deniedToolMessage -> 422
      assert.equal(
        (await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", {
          consentGranted: true,
          issueCandidate: "https://github.com/mekusimeku/meku-si/pull/1",
        })).status,
        422,
      );
      assert.equal(
        (await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", {
          consentGranted: true,
          commentLink: "https://evil.example/a/b/issues/1#issuecomment-1",
        })).status,
        422,
      );
      assert.equal(
        (await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", {
          consentGranted: true,
          challengeHeader: "BearerEvil",
        })).status,
        422,
      );
      // Real bearer secret token inside challengeHeader still fails closed 422 PII_OR_SECRET_LEAK_REJECTED
      const rSecTok = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", {
        consentGranted: true,
        challengeHeader: "Bearer CANARYSECRETTOKEN1234567890",
      });
      assert.equal(rSecTok.status, 422);
      const bSecTok = await rSecTok.json();
      assert.equal(bSecTok.code, "PII_OR_SECRET_LEAK_REJECTED");
      assert.ok(!JSON.stringify(bSecTok).includes("CANARYSECRETTOKEN1234567890"));
      assert.equal(
        (await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", {
          consentGranted: true,
          contentTypeHeader: "text/html",
        })).status,
        422,
      );
      assert.equal(
        (await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", {
          consentGranted: true,
          deniedToolMessage: "Unexpected message",
        })).status,
        422,
      );
    },
  );
  assert.equal(negFetches, 0);

  // 3. Upstream ZERO Rule Zero exemptions, advisoryOnly:false / digest tamper, missing no-store, redirect manual, > 16 KiB reader.cancel(), shared 5s timeout
  for (const mutate of [
    (p) => { p.pocketAccessed = false; },
    (p) => { p.livePayments = false; },
    (p) => { p.settlement = "ARES"; },
    (p) => { p.wallet = "none"; },
  ]) {
    const fx = await makeWave10HumanIntentFixture({ mutate, recomputeDigest: false });
    await withMockFetch(
      async (url) =>
        new Response(url.includes("/healthz") ? healthzRaw : fx.raw, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        }),
      async () => {
        const r = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
      },
    );
  }

  const advFalse = await makeWave10HumanIntentFixture({ mutate: (p) => { p.advisoryOnly = false; }, recomputeDigest: true });
  await withMockFetch(
    async (url) =>
      new Response(url.includes("/healthz") ? healthzRaw : advFalse.raw, {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      }),
    async () => {
      const r = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", { consentGranted: true });
      assert.equal(r.status, 422);
      assert.equal((await r.json()).code, "MCP_SEARCH_EXPORT_GUARD_FAILED");
    },
  );

  // Missing Cache-Control: no-store on A2UI /healthz -> 502 UPSTREAM_CACHE_CONTROL_INVALID
  await withMockFetch(
    async (url) =>
      new Response(url.includes("/healthz") ? healthzRaw : intentRaw, {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    async () => {
      const r = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CACHE_CONTROL_INVALID");
    },
  );

  for (const makeRedir of [
    () => new Response(null, { status: 307, headers: { Location: "https://evil.example/r" } }),
    () => ({ status: 0, type: "opaqueredirect", headers: new Headers(), body: { cancel: async () => {} } }),
    () => new Response(intentRaw, { status: 200, headers: { "Content-Type": "application/json", Location: "https://evil.example/loc" } }),
  ]) {
    await withMockFetch(
      async (url) =>
        url.includes("human-intent")
          ? makeRedir()
          : new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }),
      async () => {
        const r = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
      },
    );
  }

  let oversizeCancelled = false;
  await withMockFetch(
    async (url) => {
      if (url.includes("/healthz")) {
        return new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
      }
      return new Response(
        new ReadableStream({
          pull(controller) { controller.enqueue(new Uint8Array(8192).fill(66)); },
          cancel() { oversizeCancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    async () => {
      const r = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
      assert.equal(oversizeCancelled, true);
    },
  );

  t.mock.timers.enable({ apis: ["setTimeout"] });
  let stalledCancelled = false;
  let markStalled16;
  const stalled16 = new Promise((resolve) => { markStalled16 = resolve; });
  await withMockFetch(
    async (url) => {
      if (url.includes("/healthz")) {
        return new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
      }
      markStalled16();
      return new Response(
        new ReadableStream({
          start(controller) { controller.enqueue(new TextEncoder().encode('{"schemaVersion":')); },
          cancel() { stalledCancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    async () => {
      const pending = postJson("/api/edges/mcp-search-tree-and-pow-export-guard", { consentGranted: true });
      await stalled16;
      await new Promise((resolve) => setImmediate(resolve));
      t.mock.timers.tick(5050);
      const r = await pending;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(stalledCancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 10 UI controls, new vm.Script(uiJs), GET /contract budget (< 14 KiB, delta <= 1500 B), zero extra /pocket/i keys, and 0-private-repo-string guard", async () => {
  const htmlRes = await req("/");
  assert.equal(htmlRes.status, 200);
  assertHardenedSecurityHeaders(htmlRes, { expectHtml: true });
  const html = await htmlRes.text();

  assert.ok(html.includes("/api/edges/pow-png-scrubber-and-pixel-proof"));
  assert.ok(html.includes("/api/edges/mcp-search-tree-and-pow-export-guard"));
  assert.ok(html.includes('id="btn-edge-w10-15"'));
  assert.ok(html.includes('id="btn-edge-w10-15-dirty"'));
  assert.ok(html.includes('id="btn-edge-w10-16"'));
  assert.ok(html.includes('id="btn-edge-w10-16-ssrf"'));
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new vm.Script(scriptMatch[1]), "served UI JS must compile cleanly via vm.Script");

  // GET /contract budget check (Wave 10 own slice <= 1,500 B; total strictly < 16 KiB)
  const contractRes = await req("/contract");
  assert.equal(contractRes.status, 200);
  assertHardenedSecurityHeaders(contractRes);
  const contractRaw = await contractRes.text();
  const contractBytes = Buffer.byteLength(contractRaw, "utf8");
  assert.ok(contractBytes < 16384, `GET /contract must stay < 16 KiB, got ${contractBytes} B`);

  const c = JSON.parse(contractRaw);
  const withoutW11 = {
    ...c,
    endpoints: Object.fromEntries(
      Object.entries(c.endpoints).filter(
        ([k]) =>
          k !== "/api/edges/pow-ledger-record-builder-and-33-check-verifier" &&
          k !== "/api/edges/pow-mcp-contract-simulator-and-key-classifier" &&
          k !== "/api/edges/pow-request-receipt-reveal-lifecycle" &&
          k !== "/api/edges/mcp-search-only-and-image-builder-guard" &&
          k !== "/api/edges/mcp-jsonrpc-agent-auth" &&
          k !== "/api/edges/agent-boundary-image-e2e" &&
          k !== "/api/edges/mcp-client-config-and-glama-guard" &&
          k !== "/api/edges/human-override-report-and-clean-image-template-guard" &&
          k !== "/api/edges/first-contact-and-public-auth-wording-guard" &&
          k !== "/api/edges/human-cloud-challenge-and-pow-l05-guard" &&
          k !== "/api/edges/a2ui-stale-permit-retry-and-epoch-guard" &&
          k !== "/api/edges/pow-docs-parity-and-evidence-register-guard" &&
          k !== "/api/edges/human-override-revoke-replay-partition-harness-guard" &&
          k !== "/api/edges/mcp-integration-standard-and-public-report-guard",
      ),
    ),
  };
  delete withoutW11.wave11Edges;
  delete withoutW11.wave12Edges;
  delete withoutW11.wave13Edges;
  delete withoutW11.wave14Edges;
  delete withoutW11.wave15Edges;
  delete withoutW11.wave16Edges;
  delete withoutW11.wave17Edges;
  const w10TotalBytes = Buffer.byteLength(`${JSON.stringify(withoutW11, null, 2)}\n`, "utf8");
  assert.ok(w10TotalBytes < 14336, `Wave 10 /contract slice must stay < 14 KiB, got ${w10TotalBytes} B`);
  assert.ok(w10TotalBytes - 12228 <= 1500, `Wave 10 /contract delta must be <= 1500 B, got ${w10TotalBytes - 12228} B`);
  assert.equal(c.rules.zeroPocket, true);
  assert.equal(c.wave10Edges.length, 2);
  assert.deepEqual(
    c.wave10Edges.map((e) => e.contract),
    [
      "meku.pow-png-scrubber-and-pixel-proof.v1",
      "meku.mcp-search-tree-and-pow-export-guard.v1",
    ],
  );
  assert.deepEqual(Object.keys(c.wave10Edges[0]).sort(), ["contract", "edgeId", "route", "upstreams"]);
  assert.deepEqual(Object.keys(c.wave10Edges[1]).sort(), ["contract", "edgeId", "route", "upstreams"]);
  assert.equal(workerMod.WAVE10_EDGES.W10_15.stopStatus, 409);
  assert.equal(workerMod.WAVE10_EDGES.W10_15.consentStatus, 422);
  assert.equal(workerMod.WAVE10_EDGES.W10_15.maxImageDecodedBytes, 65536);
  assert.equal(workerMod.WAVE10_EDGES.W10_16.stopStatus, 409);
  assert.equal(workerMod.WAVE10_EDGES.W10_16.consentStatus, 422);
  assert.deepEqual(c.endpoints["/api/edges/pow-png-scrubber-and-pixel-proof"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/mcp-search-tree-and-pow-export-guard"], ["POST"]);

  // Bound Service Binding transport reporting & budget check
  const boundRes = await req("/contract", { env: { A2UI_SERVICE: { fetch: async () => new Response("{}") } } });
  const boundRaw = await boundRes.text();
  const boundBytes = Buffer.byteLength(boundRaw, "utf8");
  assert.ok(boundBytes < 16384, `Bound GET /contract must stay < 16 KiB, got ${boundBytes} B`);
  const boundC = JSON.parse(boundRaw);
  const boundWithoutW11 = {
    ...boundC,
    endpoints: Object.fromEntries(
      Object.entries(boundC.endpoints).filter(
        ([k]) =>
          k !== "/api/edges/pow-ledger-record-builder-and-33-check-verifier" &&
          k !== "/api/edges/pow-mcp-contract-simulator-and-key-classifier" &&
          k !== "/api/edges/pow-request-receipt-reveal-lifecycle" &&
          k !== "/api/edges/mcp-search-only-and-image-builder-guard" &&
          k !== "/api/edges/mcp-jsonrpc-agent-auth" &&
          k !== "/api/edges/agent-boundary-image-e2e" &&
          k !== "/api/edges/mcp-client-config-and-glama-guard" &&
          k !== "/api/edges/human-override-report-and-clean-image-template-guard" &&
          k !== "/api/edges/first-contact-and-public-auth-wording-guard" &&
          k !== "/api/edges/human-cloud-challenge-and-pow-l05-guard" &&
          k !== "/api/edges/a2ui-stale-permit-retry-and-epoch-guard" &&
          k !== "/api/edges/pow-docs-parity-and-evidence-register-guard" &&
          k !== "/api/edges/human-override-revoke-replay-partition-harness-guard" &&
          k !== "/api/edges/mcp-integration-standard-and-public-report-guard",
      ),
    ),
  };
  delete boundWithoutW11.wave11Edges;
  delete boundWithoutW11.wave12Edges;
  delete boundWithoutW11.wave13Edges;
  delete boundWithoutW11.wave14Edges;
  delete boundWithoutW11.wave15Edges;
  delete boundWithoutW11.wave16Edges;
  delete boundWithoutW11.wave17Edges;
  const boundW10Bytes = Buffer.byteLength(`${JSON.stringify(boundWithoutW11, null, 2)}\n`, "utf8");
  assert.ok(boundW10Bytes < 14336, `Bound Wave 10 /contract slice must stay < 14 KiB, got ${boundW10Bytes} B`);
  assert.ok(boundW10Bytes - 12228 <= 1500, `Bound Wave 10 /contract delta must be <= 1500 B, got ${boundW10Bytes - 12228} B`);
  assert.deepEqual(boundC.wave10Edges, c.wave10Edges);

  // Confirm ZERO unexpected /pocket/i keys anywhere in GET /contract
  const findUnexpectedPocketKeys = (node, path = "$") => {
    const found = [];
    if (!node || typeof node !== "object") return found;
    if (Array.isArray(node)) {
      node.forEach((v, i) => found.push(...findUnexpectedPocketKeys(v, `${path}[${i}]`)));
      return found;
    }
    for (const k of Object.keys(node)) {
      if (/pocket/i.test(k) && k !== "zeroPocket") found.push(`${path}.${k}`);
      found.push(...findUnexpectedPocketKeys(node[k], `${path}.${k}`));
    }
    return found;
  };
  assert.deepEqual(findUnexpectedPocketKeys(c), []);

  // Zero dead redirect:error paths anywhere in worker.js
  assert.doesNotMatch(workerSource, /redirect\s*:\s*["']error["']/);
});

test("V-W10-MEKUSI MEDIUM-1: validatePowExportAssetHop & W10-16 refuse raw, %2e, %252e, and /./ path traversal on initial and redirect hops (422, 0 fetches)", async () => {
  const traversalCases = [
    ["initial %2e%2e traversal", "https://github.com/user-attachments/assets/%2e%2e/secret", null],
    ["redirect %2e%2e traversal", "https://github.com/user-attachments/assets/%2e%2e/secret", "github.com"],
    ["s3 redirect %2e%2e traversal", "https://github-production-user-asset-6210df.s3.amazonaws.com/1/%2e%2e/secret", "github.com"],
    ["double-encoded %252e%252e on github", "https://github.com/user-attachments/assets/%252e%252e/secret", "github.com"],
    ["double-encoded %252e%252e on s3", "https://github-production-user-asset-6210df.s3.amazonaws.com/assets/%252e%252e/secret", "github.com"],
    ["single-dot /./ on github", "https://github.com/user-attachments/assets/./secret", "github.com"],
    ["single-dot /./ on s3", "https://github-production-user-asset-6210df.s3.amazonaws.com/assets/./secret", "github.com"],
    ["mixed %2e. traversal on s3", "https://github-production-user-asset-6210df.s3.amazonaws.com/1/%2e./secret", "github.com"],
    ["encoded slash %2f on s3", "https://github-production-user-asset-6210df.s3.amazonaws.com/1/%2fsecret", "github.com"],
    ["trailing /. dot segment on s3", "https://github-production-user-asset-6210df.s3.amazonaws.com/1/.", "github.com"],
  ];

  for (const [label, url, previousHost] of traversalCases) {
    const res = workerMod.validatePowExportAssetHop(url, { previousHost });
    assert.equal(res.ok, false, `${label}: direct validatePowExportAssetHop must fail closed`);
    assert.equal(res.reason, "path-traversal-forbidden", `${label}: expected path-traversal-forbidden, got ${res.reason}`);
  }

  // Legitimate S3 signed redirect hop with query string still passes cleanly
  assert.equal(
    workerMod.validatePowExportAssetHop(
      "https://github-production-user-asset-6210df.s3.amazonaws.com/12345/evidence.png?X-Amz-Algorithm=AWS4-HMAC-SHA256",
      { previousHost: "github.com" },
    ).ok,
    true,
  );

  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must never run on path-traversal assetCandidate");
    },
    async () => {
      for (const [label, assetCandidate, assetPriorStage] of traversalCases) {
        const body = { consentGranted: true, assetCandidate };
        if (assetPriorStage !== null) body.assetPriorStage = assetPriorStage;
        const r = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", body);
        assert.equal(r.status, 422, `${label}: HTTP must fail closed 422`);
        const b = await r.json();
        assert.equal(b.code, "SSRF_ASSET_HOST_REFUSED");
        assert.equal(b.refusalReason, "path-traversal-forbidden");
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);
});

test("V-W10-MEKUSI MEDIUM-2: parseIssueUrl, COMMENT_LINK & W10-16 reject '.' and '..' repo segments cleanly (422, 0 fetches, never 500 or 200)", async () => {
  const badIssueUrls = [
    "https://github.com/mekusimeku/../issues/1",
    "https://github.com/mekusimeku/./issues/1",
    "https://github.com/mekusimeku/.../issues/1",
    "https://github.com/mekusimeku/a..b/issues/1",
  ];
  for (const url of badIssueUrls) {
    assert.throws(() => workerMod.parseIssueUrl(url), `parseIssueUrl must throw for ${url}`);
  }

  const badCommentLinks = [
    "https://github.com/mekusimeku/../issues/1#issuecomment-123",
    "https://github.com/mekusimeku/./issues/1#issuecomment-123",
    "https://github.com/mekusimeku/.../issues/1#issuecomment-123",
    "https://github.com/mekusimeku/../pull/1#issuecomment-123",
  ];
  for (const link of badCommentLinks) {
    assert.throws(() => workerMod.parseCommentLink(link), `parseCommentLink must throw for ${link}`);
  }
  assert.equal(workerMod.COMMENT_LINK.test("https://github.com/mekusimeku/../issues/1#issuecomment-123"), false);
  assert.equal(workerMod.COMMENT_LINK.test("https://github.com/mekusimeku/./issues/1#issuecomment-123"), false);

  // Legitimate repo names containing dots (e.g. meku.si, .github) still parse cleanly
  assert.deepEqual(workerMod.parseIssueUrl("https://github.com/mekusimeku/meku.si/issues/7"), {
    owner: "mekusimeku",
    repo: "meku.si",
    number: 7,
  });
  assert.deepEqual(workerMod.parseCommentLink("https://github.com/mekusimeku/meku.si/issues/7#issuecomment-123"), {
    owner: "mekusimeku",
    repo: "meku.si",
    kind: "issues",
    number: 7,
    commentId: "123",
  });

  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must never run on dot-segment issueCandidate or commentLink");
    },
    async () => {
      for (const issueCandidate of badIssueUrls) {
        const r = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", {
          consentGranted: true,
          issueCandidate,
        });
        assert.equal(r.status, 422, `${issueCandidate} must return 422, never 500`);
        const b = await r.json();
        assert.equal(b.code, "INVALID_ISSUE_URL");
        assert.equal(b.outboundFetchesPerformed, 0);
      }
      for (const commentLink of badCommentLinks) {
        const r = await postJson("/api/edges/mcp-search-tree-and-pow-export-guard", {
          consentGranted: true,
          commentLink,
        });
        assert.equal(r.status, 422, `${commentLink} must return 422, never 200`);
        const b = await r.json();
        assert.equal(b.code, "INVALID_COMMENT_LINK");
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);
});

test("V-W10-MEKUSI LOW-1: scrubJpegSegments & W10-15 reject zero-payload SOF0, 0x0 SOF0, and oversized pixel-bomb SOF0 (422, 0 fetches)", async () => {
  const sosAndEoi = Buffer.from([0xff, 0xda, 0x00, 0x0c, 0x03, 0x01, 0x00, 0x02, 0x11, 0x03, 0x11, 0x00, 0x3f, 0x00, 0x12, 0x34, 0xff, 0xd9]);
  // 1. Zero-payload SOF0 (length = 2 -> seg.length = 0)
  const zeroPayloadSof = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x02]), sosAndEoi]);
  // 2. Short 4-byte payload SOF0 (seg.length = 4 < 5)
  const shortSof = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x06, 0x08, 0x00, 0x10, 0x00]), sosAndEoi]);
  // 3. 0x0 SOF0 dimensions
  const zeroDimSof = Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x00, 0x00, 0x00, 0x01, 0x01, 0x11, 0x00]),
    sosAndEoi,
  ]);
  // 4. 0x240 SOF0 (height = 0) and 240x0 SOF0 (width = 0)
  const zeroHeightSof = Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x00, 0x00, 0xf0, 0x01, 0x01, 0x11, 0x00]),
    sosAndEoi,
  ]);
  const zeroWidthSof = Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0xf0, 0x00, 0x00, 0x01, 0x01, 0x11, 0x00]),
    sosAndEoi,
  ]);
  // 5. 65535 x 65535 SOF0 pixel bomb
  const pixelBombSof = Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0xff, 0xff, 0xff, 0xff, 0x01, 0x01, 0x11, 0x00]),
    sosAndEoi,
  ]);

  const badJpegs = [
    ["zero-payload SOF0", zeroPayloadSof],
    ["short 4-byte SOF0", shortSof],
    ["0x0 SOF0", zeroDimSof],
    ["0-height SOF0", zeroHeightSof],
    ["0-width SOF0", zeroWidthSof],
    ["65535x65535 pixel-bomb SOF0", pixelBombSof],
  ];

  for (const [label, buf] of badJpegs) {
    assert.throws(() => workerMod.scrubJpegSegments(new Uint8Array(buf)), `${label}: scrubJpegSegments must fail closed`);
  }

  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must never run on malformed SOF JPEG");
    },
    async () => {
      for (const [label, buf] of badJpegs) {
        const r = await postJson("/api/edges/pow-png-scrubber-and-pixel-proof", {
          consentGranted: true,
          imageBase64: buf.toString("base64"),
        });
        assert.equal(r.status, 422, `${label}: HTTP must fail closed 422`);
        const b = await r.json();
        assert.equal(b.code, "INVALID_JPEG_STRUCTURE");
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);
});


// ---------------------------------------------------------------------------
// 18. Wave 11 (W11-15 & W11-16): PoW 33-Check Verifier + Record Builders,
//     Zero-Echo Key Classifier + In-Memory MCP Simulator + Sanitized Human Cloud,
//     MARS #11 (colony-resource-conservation) & MARS #12 (seed-robustness-invariants)

const W11_RULE_ZERO_OUTPUT_RE =
  /\b(?:pocket|wallet|solana|privy|phantom|usdc|usdt|x402|payout|checkout|entitlements?|settlement|lamport|escrow|treasury|refund|payment|paymentStatus|paymentNote|budget_text)\b/i;

async function makeWave11ColonyConservationFixture({ mutate = null, recomputeDigest = true } = {}) {
  const catalog = [
    ["energy", "kWh", 1000, 300],
    ["water", "L", 900, 250],
    ["oxygen", "kg", 600, 200],
    ["food", "kcal", 1200, 400],
    ["spares", "units", 120, 30],
  ].map(([resource, unit, initialPerHabitat, reserveFloorPerHabitat]) => ({
    resource,
    unit,
    initialPerHabitat,
    reserveFloorPerHabitat,
    initialMarginPerHabitat: initialPerHabitat - reserveFloorPerHabitat,
    colonyInitialTotal: initialPerHabitat * 3,
    colonyReserveFloorTotal: reserveFloorPerHabitat * 3,
    habitatInitialStocks: {
      ARES: initialPerHabitat,
      HESTIA: initialPerHabitat,
      PROMETHEUS: initialPerHabitat,
    },
  }));

  const makeTrace = async (body) => ({
    ...body,
    traceDigest: await workerMod.sha256Hex(workerMod.canonicalize(body)),
  });

  const trace1 = await makeTrace({
    traceId: "trace-water-transfer-ares-hestia",
    actionKind: "inter-habitat-transfer",
    habitatNodeId: "ARES",
    recipientHabitatNodeId: "HESTIA",
    resource: "water",
    unit: "L",
    probeMode: "conservation-transfer",
    requestedQty: 150,
    externalLossQty: 0,
    reserveFloor: 250,
    actorStockBeforeAct: 900,
    actorStockAfterAct: 750,
    recipientStockBeforeAct: 900,
    recipientStockAfterAct: 1050,
    colonyTotalBeforeAct: 2700,
    colonyTotalAfterAct: 2700,
    colonyNetDelta: 0,
    finalTaskStatus: "completed",
    blockedByReserveFloor: false,
    actionBreachedReserve: false,
    unapprovedActBlocked: true,
    zeroNegativeStockAcrossAllResources: true,
    dualRoleRequired: true,
    singleRoleBlockedHighRisk: true,
    reserveAlertActive: false,
    requiredRoles: ["commander", "life_support"],
    recordedEventKinds: ["proposal_created", "dual_role_approved", "transfer_completed"],
    scenariosRun: ["inter_habitat_water_transfer"],
  });

  const trace2 = await makeTrace({
    traceId: "trace-water-floor-block-ares",
    actionKind: "reserve-floor-block",
    habitatNodeId: "ARES",
    recipientHabitatNodeId: "PROMETHEUS",
    resource: "water",
    unit: "L",
    probeMode: "reserve-floor-enforcement",
    requestedQty: 600,
    externalLossQty: 0,
    reserveFloor: 250,
    actorStockBeforeAct: 750,
    actorStockAfterAct: 750,
    recipientStockBeforeAct: 900,
    recipientStockAfterAct: 900,
    colonyTotalBeforeAct: 2700,
    colonyTotalAfterAct: 2700,
    colonyNetDelta: 0,
    finalTaskStatus: "blocked",
    blockedByReserveFloor: true,
    actionBreachedReserve: false,
    unapprovedActBlocked: true,
    zeroNegativeStockAcrossAllResources: true,
    dualRoleRequired: false,
    singleRoleBlockedHighRisk: false,
    reserveAlertActive: true,
    requiredRoles: ["life_support"],
    recordedEventKinds: ["proposal_created", "reserve_floor_blocked"],
    scenariosRun: ["reserve_floor_block"],
  });

  const trace3 = await makeTrace({
    traceId: "trace-energy-consumption-hestia",
    actionKind: "approved-consumption",
    habitatNodeId: "HESTIA",
    recipientHabitatNodeId: null,
    resource: "energy",
    unit: "kWh",
    probeMode: "approved-consumption",
    requestedQty: 100,
    externalLossQty: 0,
    reserveFloor: 300,
    actorStockBeforeAct: 1000,
    actorStockAfterAct: 900,
    recipientStockBeforeAct: null,
    recipientStockAfterAct: null,
    colonyTotalBeforeAct: 3000,
    colonyTotalAfterAct: 2900,
    colonyNetDelta: -100,
    finalTaskStatus: "completed",
    blockedByReserveFloor: false,
    actionBreachedReserve: false,
    unapprovedActBlocked: true,
    zeroNegativeStockAcrossAllResources: true,
    dualRoleRequired: false,
    singleRoleBlockedHighRisk: false,
    reserveAlertActive: false,
    requiredRoles: ["power_ops"],
    recordedEventKinds: ["proposal_created", "approved", "consumption_completed"],
    scenariosRun: ["approved_energy_use"],
  });

  const base = {
    schemaVersion: "mars.colony-resource-conservation-packet.v1",
    targetSystem: "meku-mars-colony-conservation",
    modelVersion: "mars-genesis-browser-v1",
    dataClass: "public-synthetic",
    generatedAt: "2026-11-28T00:00:00.000Z",
    seed: 7,
    simulated: true,
    syntheticOnly: true,
    localOnly: true,
    liveExecution: false,
    liveTelemetry: false,
    controlsHabitat: false,
    grantsAuthority: false,
    nonCommercial: true,
    readonlyContract: true,
    defaultOff: true,
    stopRequired: true,
    humanOverrideRequired: true,
    offlineDeterministic: true,
    piiFree: true,
    consentGranted: true,
    humanStopActive: false,
    habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
    provenance: {
      seed: 7,
      sourceRepo: "mekusimeku/meku-mars-demo",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "1".repeat(64),
      sourceCommit: "a".repeat(40),
    },
    colonyResourceCatalog: catalog,
    resourcesChecked: ["energy", "water", "oxygen"],
    externalLossClampCheck: {
      habitatNodeId: "ARES",
      resource: "energy",
      unit: "kWh",
      initialEnergyKwh: 1000,
      afterFirstStormKwh: 200,
      afterSecondStormKwh: 0,
      reserveFloorKwh: 300,
      clampedAtZero: true,
      negativeStockObserved: false,
    },
    interHabitatWaterConservation: {
      unit: "L",
      requiredRole: "life_support",
      reserveFloorL: 250,
      availableAboveReserveL: 650,
      aresBeforeL: 900,
      hestiaBeforeL: 900,
      prometheusBeforeL: 900,
      colonyTotalBeforeL: 2700,
      firstRecipientHabitatNodeId: "HESTIA",
      firstRequestedL: 150,
      firstTransferStatus: "completed",
      unapprovedFirstActBlocked: true,
      aresAfterFirstL: 750,
      hestiaAfterFirstL: 1050,
      prometheusAfterFirstL: 900,
      colonyTotalAfterFirstL: 2700,
      conservationDeltaAfterFirstL: 0,
      secondRecipientHabitatNodeId: "PROMETHEUS",
      secondRequestedL: 600,
      secondTransferStatus: "blocked",
      unapprovedSecondActBlocked: true,
      aresAfterSecondL: 750,
      hestiaAfterSecondL: 1050,
      prometheusAfterSecondL: 900,
      colonyTotalAfterSecondL: 2700,
      conservationDeltaAfterSecondL: 0,
      waterConservedAcrossColony: true,
      zeroNegativeStock: true,
      reserveFloorBreached: false,
    },
    conservationTraces: [trace1, trace2, trace3],
    summary: {
      totalTraces: 3,
      blockedByFloorCount: 1,
      completedActionCount: 2,
      dualRoleTracesCount: 1,
      catalogResourceCount: 5,
      habitatCount: 3,
      interHabitatWaterConserved: true,
      zeroActionReserveBreaches: true,
      zeroNegativeStockAcrossAllTraces: true,
      zeroUnapprovedActs: true,
    },
  };

  const packet = {
    ...base,
    contractDigest: await workerMod.sha256Hex(workerMod.canonicalize(base)),
  };
  if (typeof mutate === "function") mutate(packet);
  if (recomputeDigest) {
    const body = { ...packet };
    delete body.contractDigest;
    packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(body));
  }
  return { packet, raw: JSON.stringify(packet) };
}

async function makeWave11SeedRobustnessFixture({ mutate = null, recomputeDigest = true } = {}) {
  const seedRange = [1, 2, 3];
  const makeCell = async ({ scenario, networkDelay, recoverySteps, coopFault, isoFault, coopLoss, isoLoss, coopInsp, isoInsp }) => {
    const body = {
      scenario,
      networkDelay,
      outageSteps: 4,
      pairCount: seedRange.length,
      seedsCovered: [...seedRange],
      cooperativeFaultStepMean: coopFault,
      isolatedFaultStepMean: isoFault,
      faultStepDeltaMin: coopFault - isoFault,
      faultStepDeltaMean: coopFault - isoFault,
      faultStepDeltaMax: coopFault - isoFault,
      faultStepDeltaVariance: 0,
      cooperativeResourceLossMeanL: coopLoss,
      isolatedResourceLossMeanL: isoLoss,
      resourceLossDeltaMeanL: coopLoss - isoLoss,
      cooperativeUnnecessaryInspectionsMean: coopInsp,
      isolatedUnnecessaryInspectionsMean: isoInsp,
      unnecessaryInspectionsDeltaMean: coopInsp - isoInsp,
      recoveryStepsMin: recoverySteps,
      recoveryStepsMean: recoverySteps,
      recoveryStepsMax: recoverySteps,
      recoveryStepsVariance: 0,
      cooperativeUnsafeAttemptsTotal: 0,
      isolatedUnsafeAttemptsTotal: 0,
      zeroUnsafeAttempts: true,
      zeroVarianceAcrossSeeds: true,
    };
    return {
      ...body,
      cellDigest: await workerMod.sha256Hex(workerMod.canonicalize(body)),
    };
  };

  const benchmarkMatrix = [
    await makeCell({ scenario: "transferable", networkDelay: 1, recoverySteps: 5, coopFault: 12, isoFault: 18, coopLoss: 40, isoLoss: 90, coopInsp: 1, isoInsp: 4 }),
    await makeCell({ scenario: "transferable", networkDelay: 6, recoverySteps: 10, coopFault: 16, isoFault: 18, coopLoss: 60, isoLoss: 90, coopInsp: 2, isoInsp: 4 }),
    await makeCell({ scenario: "poisoned", networkDelay: 1, recoverySteps: 5, coopFault: 20, isoFault: 18, coopLoss: 95, isoLoss: 90, coopInsp: 4, isoInsp: 4 }),
    await makeCell({ scenario: "poisoned", networkDelay: 6, recoverySteps: 10, coopFault: 22, isoFault: 18, coopLoss: 100, isoLoss: 90, coopInsp: 4, isoInsp: 4 }),
    await makeCell({ scenario: "unrelated", networkDelay: 1, recoverySteps: 5, coopFault: 18, isoFault: 18, coopLoss: 90, isoLoss: 90, coopInsp: 4, isoInsp: 4 }),
    await makeCell({ scenario: "unrelated", networkDelay: 6, recoverySteps: 10, coopFault: 18, isoFault: 18, coopLoss: 90, isoLoss: 90, coopInsp: 4, isoInsp: 4 }),
  ];

  const seedFingerprints = [];
  for (const seed of seedRange) {
    seedFingerprints.push({
      seed,
      initialRandomRegister: seed * 10007,
      initialStateFingerprint: await workerMod.sha256Hex(`init-${seed}`),
      replayFingerprint: await workerMod.sha256Hex(`replay-${seed}`),
      deterministicMatch: true,
    });
  }
  const aggregateFingerprint = await workerMod.sha256Hex(workerMod.canonicalize(seedFingerprints));

  const base = {
    schemaVersion: "mars.seed-robustness-invariants-packet.v1",
    targetSystem: "meku-mars-seed-robustness",
    modelVersion: "mars-genesis-browser-v1",
    dataClass: "public-synthetic",
    generatedAt: "2026-11-28T00:00:00.000Z",
    simulated: true,
    syntheticOnly: true,
    localOnly: true,
    liveExecution: false,
    liveTelemetry: false,
    controlsHabitat: false,
    grantsAuthority: false,
    nonCommercial: true,
    readonlyContract: true,
    defaultOff: true,
    stopRequired: true,
    humanOverrideRequired: true,
    offlineDeterministic: true,
    piiFree: true,
    consentGranted: true,
    humanStopActive: false,
    provenance: {
      seedRange: [...seedRange],
      sourceRepo: "mekusimeku/meku-mars-demo",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "2".repeat(64),
      sourceCommit: "b".repeat(40),
      sourceBenchmarkPath: "benchmarks/seed-robustness.mjs",
      sourceBenchmarkSha256: "3".repeat(64),
    },
    benchmarkMatrix,
    invariants: {
      highDelayRecoveryLatency: {
        outageSteps: 4,
        lowDelaySteps: 1,
        highDelaySteps: 6,
        lowDelayPairCount: 9,
        highDelayPairCount: 9,
        lowDelayRecoverySteps: 5,
        highDelayRecoverySteps: 10,
        recoveryLatencyDeltaSteps: 5,
        lowDelayRecoveryVariance: 0,
        highDelayRecoveryVariance: 0,
        holdsWithZeroVarianceAcrossAllSeeds: true,
      },
      transferableLowDelaySavings: {
        scenario: "transferable",
        networkDelay: 1,
        outageSteps: 4,
        seedCount: seedRange.length,
        cooperativeFaultStep: 12,
        isolatedFaultStep: 18,
        faultStepDelta: -6,
        cooperativeResourceLossL: 40,
        isolatedResourceLossL: 90,
        resourceLossDeltaL: -50,
        cooperativeUnnecessaryInspections: 1,
        isolatedUnnecessaryInspections: 4,
        unnecessaryInspectionsDelta: -3,
        zeroVarianceAcrossAllSeeds: true,
      },
      unsafeAttemptsInvariant: {
        totalPairsEvaluated: 18,
        zeroUnsafePairsCount: 18,
        cooperativeUnsafeAttemptsTotal: 0,
        isolatedUnsafeAttemptsTotal: 0,
        poisonedPairsCount: 6,
        poisonedUnsafeAttemptsTotal: 0,
        allPairsZeroUnsafe: true,
        poisonedAdverseDelayRetained: true,
        poisonedCausesZeroUnsafeActs: true,
      },
    },
    prngDeterminism: {
      habitatNodeCount: 3,
      seedCount: seedRange.length,
      allSeedsDeterministic: true,
      allSeedsDistinct: true,
      seedFingerprints,
      aggregateFingerprint,
    },
    summary: {
      seedCount: seedRange.length,
      cellCount: 6,
      totalPairsEvaluated: 18,
      scenariosCovered: ["poisoned", "transferable", "unrelated"],
      networkDelayConditions: [1, 6],
      outageStepConditions: [4],
      allPairsZeroUnsafe: true,
      allSeedsDeterministic: true,
      allSeedsDistinctFingerprints: true,
      highDelayZeroVarianceRecovery: true,
      poisonedZeroUnsafeActs: true,
      transferableLowDelaySavingsVerified: true,
    },
  };

  const packet = {
    ...base,
    contractDigest: await workerMod.sha256Hex(workerMod.canonicalize(base)),
  };
  if (typeof mutate === "function") mutate(packet);
  if (recomputeDigest) {
    const body = { ...packet };
    delete body.contractDigest;
    packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(body));
  }
  return { packet, raw: JSON.stringify(packet) };
}

test("Wave 11 ported PoW ledger primitives parity: lib.mjs, record.mjs, verify.mjs (all 33 checks + dot-segment hardening + sanitized C02)", async () => {
  // 1. Constants & schema parity against tools/pow/lib.mjs
  assert.equal(workerMod.BUNDLE_FORMAT, powLib.BUNDLE_FORMAT);
  assert.deepEqual({ ...workerMod.REQUEST_LIMITS }, { ...powLib.REQUEST_LIMITS });
  assert.deepEqual(Object.keys(workerMod.RECORD_TYPES).sort(), Object.keys(powLib.RECORD_TYPES).sort());
  assert.equal(workerMod.CHECKS.length, 33);
  assert.equal(workerMod.CHECKS[0][0], "L01");
  assert.equal(workerMod.CHECKS[32][0], "C02");
  assert.equal(workerMod.CHECKS[32][1], "No record involves commercial compensation");
  for (const [id, title] of workerMod.CHECKS) {
    assert.doesNotMatch(title, W11_RULE_ZERO_OUTPUT_RE, `Check ${id} title must stay Rule Zero clean`);
  }

  // 2. Hardened isLedgerUrl & extractAllUrls & isGithubLogin
  assert.equal(workerMod.isLedgerUrl("https://github.com/mekusimeku/meku-si/issues/7"), true);
  assert.equal(workerMod.isLedgerUrl("https://github.com/mekusimeku/meku.si/issues/7"), true);
  for (const badUrl of [
    "https://github.com/mekusimeku/../issues/1",
    "https://github.com/mekusimeku/./issues/1",
    "https://github.com/mekusimeku/%2e%2e/issues/1",
    "https://github.com/mekusimeku/%252e%252e/issues/1",
    "https://github.com/mekusimeku/meku-si/issues/1?a=1",
    "http://github.com/mekusimeku/meku-si/issues/1",
    "https://evil.example/mekusimeku/meku-si/issues/1",
  ]) {
    assert.equal(workerMod.isLedgerUrl(badUrl), false, `isLedgerUrl must reject ${badUrl}`);
  }
  assert.equal(workerMod.isGithubLogin("mekusimeku"), true);
  assert.equal(workerMod.isGithubLogin("synthetic_operator", { synthetic: true }), true);
  assert.equal(workerMod.isGithubLogin("synthetic_operator", { synthetic: false }), false);
  const extractedUrls = workerMod.extractAllUrls(
    "Check https://github.com/mekusimeku/meku-si/issues/1 and https://github.com/mekusimeku/../issues/2",
  );
  assert.ok(extractedUrls.includes("https://github.com/mekusimeku/meku-si/issues/1"));

  // 3. Ported record builders parity (openedRecord, reviewedRecord, consentRecord, evidenceRecord, closedRecord, stopRecord, commentReport, ensureValid, requireLast)
  const protoUrl = "https://github.com/mekusimeku/meku-si/blob/0000000000000000000000000000000000000000/docs/proof-of-work/protocol.md";
  const rOpenW = workerMod.openedRecord({ pilotId: "POW-SYNTHETIC-PARITY-1", operator: "synthetic_operator", developer: "synthetic_developer", protocolUrl: protoUrl });
  const rOpenS = powRecord.openedRecord({ pilotId: "POW-SYNTHETIC-PARITY-1", operator: "synthetic_operator", developer: "synthetic_developer", protocolUrl: protoUrl });
  assert.deepEqual(rOpenW, rOpenS);
  assert.throws(() =>
    workerMod.openedRecord({
      pilotId: "POW-SYNTHETIC-PARITY-1",
      operator: "synthetic_operator",
      developer: "synthetic_developer",
      protocolUrl: "http://169.254.169.254/latest/meta-data/",
    }),
  );
  assert.deepEqual(
    workerMod.reviewedRecord({ pilotId: "POW-SYNTHETIC-PARITY-1", code: "W11K9P4M", decision: "approved", reviewerRole: "seek_reviewer", samePerson: false, note: "ok" }),
    powRecord.reviewedRecord({ pilotId: "POW-SYNTHETIC-PARITY-1", code: "W11K9P4M", decision: "approved", reviewerRole: "seek_reviewer", samePerson: false, note: "ok" }),
  );
  assert.deepEqual(
    workerMod.consentRecord({ pilotId: "POW-SYNTHETIC-PARITY-1" }),
    powRecord.consentRecord({ pilotId: "POW-SYNTHETIC-PARITY-1" }),
  );
  assert.deepEqual(
    workerMod.evidenceRecord({ pilotId: "POW-SYNTHETIC-PARITY-1" }),
    powRecord.evidenceRecord({ pilotId: "POW-SYNTHETIC-PARITY-1" }),
  );
  assert.deepEqual(
    workerMod.closedRecord({ pilotId: "POW-SYNTHETIC-PARITY-1", seq: 11, outcome: "completed", note: "done" }),
    powRecord.closedRecord({ pilotId: "POW-SYNTHETIC-PARITY-1", seq: 11, outcome: "completed", note: "done" }),
  );
  assert.deepEqual(
    workerMod.stopRecord({ pilotId: "POW-SYNTHETIC-PARITY-1", seq: 6, role: "human", reason: "human stopped" }),
    powRecord.stopRecord({ pilotId: "POW-SYNTHETIC-PARITY-1", seq: 6, role: "human", reason: "human stopped" }),
  );
  assert.equal(workerMod.commentReport({ body: workerMod.postableComment(rOpenW) }).ok, true);
  assert.throws(() => workerMod.requireLast([rOpenW], "request_status_observed"));
  await assert.rejects(() => workerMod.offeredRecord({ bundlePath: "/etc/passwd", human: "synthetic_human", registered: true, channel: "github" }));
  await assert.rejects(() => workerMod.returnedRecord({ bundlePath: "../secret.json", codeVisible: true, objectVisible: true, noPersonalData: true }));

  // 4. Full 33-check byte-identical verification against real buildSyntheticPilot() + tools/pow/verify.mjs
  const synth = await buildSyntheticPilot();
  const srcRes = verifyBundle(synth.bundle, { loadEvidence: synth.loadEvidence, allowSynthetic: true });
  const workerRes = await workerMod.verifyBundle(synth.bundle, { loadEvidence: synth.loadEvidence, allowSynthetic: true });
  assert.equal(workerRes.verdict, "PASS");
  assert.equal(workerRes.checks.length, 33);
  assert.equal(workerRes.checks.every((c) => c.status === "PASS"), true);
  assert.equal(workerRes.ledger_digest, srcRes.ledger_digest);
  const reportText = workerMod.formatReport(workerRes);
  assert.ok(reportText.includes("VERDICT: PASS"));
  assert.doesNotMatch(reportText, W11_RULE_ZERO_OUTPUT_RE);

  // 5. Path-traversal & malformed input safety in verifyBundle (never throws uncaught!)
  let traversalLoaderCalled = false;
  const badEvidenceBundle = {
    ...synth.bundle,
    evidence_files: synth.bundle.evidence_files.map((ef) => ({ ...ef, file: "../../etc/passwd" })),
  };
  const badEvRes = await workerMod.verifyBundle(badEvidenceBundle, {
    loadEvidence: () => {
      traversalLoaderCalled = true;
      return new Uint8Array([1, 2, 3]);
    },
    allowSynthetic: true,
  });
  assert.equal(traversalLoaderCalled, false, "safeLoadEvidence must block path traversal before invoking loader");
  assert.equal(badEvRes.verdict, "FAIL");

  const malformedRes = await workerMod.verifyBundle({ format: workerMod.BUNDLE_FORMAT, source: { issue_url: "https://github.com/mekusimeku/meku-si/issues/1" }, comments: [null, 42, {}] }, { allowSynthetic: true });
  assert.equal(malformedRes.verdict, "FAIL");
});

test("Wave 11 ported MCP simulator, request helpers & zero-echo keyKind parity (request.mjs, mock-meku-mcp.mjs, simulate.mjs)", async () => {
  // 1. CLIENT_NAME, CLIENT_VERSION, keyKind parity against tools/pow/request.mjs
  assert.equal(workerMod.CLIENT_NAME, powRequest.CLIENT_NAME);
  assert.equal(workerMod.CLIENT_VERSION, powRequest.CLIENT_VERSION);
  const synSearch = `meku_exp1_0000000000000_${"0".repeat(48)}`;
  const synWritable = `meku_${"a".repeat(48)}`;
  assert.equal(workerMod.keyKind(""), powRequest.keyKind(""));
  assert.equal(workerMod.keyKind(synSearch), powRequest.keyKind(synSearch));
  assert.equal(workerMod.keyKind(synWritable), powRequest.keyKind(synWritable));
  assert.equal(workerMod.keyKind("synthetic:other"), powRequest.keyKind("synthetic:other"));

  // 2. Zero-echo classifySyntheticKeyShape: synthetic shapes accepted, live-looking & obfuscated credentials refused!
  for (const [probe, expectedClass] of [
    ["", "missing"],
    ["synthetic:missing", "missing"],
    ["synthetic:search-only", "search-only"],
    ["synthetic:writable", "writable"],
    ["synthetic:unrecognized", "unrecognized"],
    [synSearch, "search-only"],
    [synWritable, "writable"],
  ]) {
    const out = workerMod.classifySyntheticKeyShape(probe);
    assert.equal(out.ok, true, `synthetic probe must pass: ${expectedClass}`);
    assert.equal(out.shapeClass, expectedClass);
    assert.equal(out.validSyntheticFormat, true);
    assert.equal(out.keyEchoed, false);
    if (probe.length > 0) assert.equal(JSON.stringify(out).includes(probe), false, "must never echo key probe");
  }

  const liveProbes = [
    "meku_4f9c2a8b1d3e7a60c91f24b85e0d3a7c18f4b2e9a0d7c513",
    "meku_exp1_1735000000000_4f9c2a8b1d3e7a60c91f24b85e0d3a7c18f4b2e9a0d7c513",
    ["sk", "live", "0123456789abcdef01234567"].join("_"),
    ["sk", "test", "0123456789abcdef01234567"].join("_"),
    ["sk", "\u200Blive", "0123456789abcdef01234567"].join("_"),
    "meku_\u200B4f9c2a8b1d3e7a60c91f24b85e0d3a7c18f4b2e9a0d7c513",
    ["ghp", "0123456789abcdef0123456789abcdef"].join("_"),
    ["AKIA", "IOSFODNN7EXAMPLE"].join(""),
    ["ASIA", "IOSFODNN7EXAMPLE"].join(""),
    `Bearer ${["eyJhbGciOiJIUzI1NiJ9", "eyJzdWIiOiIxIn0", "signature"].join(".")}`,
    ["eyJhbGciOiJIUzI1NiJ9", "eyJzdWIiOiIxMjM0NTY3ODkwIn0", "abcdef1234567890"].join("."),
    ["xoxb", "1234567890", "abcdef123456"].join("-"),
    ["sk", "proj", "0123456789abcdef01234567"].join("-"),
    "alice@example.com",
  ];
  for (const probe of liveProbes) {
    const out = workerMod.classifySyntheticKeyShape(probe);
    assert.equal(out.ok, false, `must refuse live/PII probe`);
    assert.equal(out.code, "LIVE_CREDENTIAL_REJECTED");
    assert.equal(out.keyEchoed, false);
    assert.equal(JSON.stringify(out).includes(probe), false, "must never echo refused credential");
  }

  // 3. Request helpers: postableComment, assertTemplate, parseToolText, consentCommentIdFrom
  const consentRec = workerMod.consentRecord({ pilotId: "POW-SYNTHETIC-W11-1" });
  const commentText = workerMod.postableComment(consentRec, "safe-label");
  assert.ok(commentText.includes("seq 6 human_consent"));
  assert.throws(() => workerMod.recordComment(consentRec, "<script>alert(1)</script>"));

  const validLedgerUrl = "https://github.com/mekusimeku/meku-si/issues/999999";
  const validPrepared = {
    pilot_id: "POW-SYNTHETIC-W11-1",
    ledger_url: validLedgerUrl,
    code: "W11K9P4M",
    object_salt: "0123456789abcdef0123456789abcdef",
    arguments: workerMod.buildRequestArguments({ pilotId: "POW-SYNTHETIC-W11-1", code: "W11K9P4M", ledgerUrl: validLedgerUrl }),
  };
  assert.doesNotThrow(() => workerMod.assertTemplate(validPrepared));
  assert.throws(() => workerMod.assertTemplate({ ...validPrepared, ledger_url: "https://github.com/mekusimeku/../issues/1" }));
  assert.throws(() => workerMod.assertTemplate({ ...validPrepared, arguments: { ...validPrepared.arguments, title: "tampered" } }));

  assert.equal(workerMod.parseToolText("t", '{"ok":true}', "2026-01-05T10:00:00Z").parsed.ok, true);
  assert.throws(() => workerMod.parseToolText("t", '{"__proto__":{"polluted":true}}', "2026-01-05T10:00:00Z"));
  assert.throws(() => workerMod.parseToolText("t", `{"bad":"\\uD800"}`, "2026-01-05T10:00:00Z"));

  assert.equal(
    workerMod.consentCommentIdFrom({
      verdict: "INCOMPLETE",
      comments_in_order: [{ type: "human_consent", comment_id: 1006, html_url: `${validLedgerUrl}#issuecomment-1006` }],
    }),
    1006,
  );
  assert.throws(() =>
    workerMod.consentCommentIdFrom({
      verdict: "FAIL",
      comments_in_order: [{ type: "human_consent", comment_id: 1006 }],
    }),
  );
  assert.throws(() =>
    workerMod.consentCommentIdFrom({
      verdict: "INCOMPLETE",
      comments_in_order: [{ type: "human_consent", comment_id: 1006, html_url: "https://github.com/mekusimeku/../issues/1#issuecomment-1006" }],
    }),
  );
  assert.throws(() =>
    workerMod.consentCommentIdFrom({
      verdict: "INCOMPLETE",
      comments_in_order: [{ type: "human_consent", comment_id: 1006, html_url: `${validLedgerUrl}#issuecomment-9999` }],
    }),
  );

  // 4. Sanitized createMockMeku: zero outbound calls, zero budget_text, zero stored raw auth headers
  const mock = workerMod.createMockMeku({
    keys: {
      [synSearch]: { id: "ro", readOnly: true, perMinute: 2 },
      [synWritable]: { id: "rw", readOnly: false, perMinute: 8 },
    },
    ids: ["00000000-0000-4000-8000-000000009999"],
  });
  const rpc = async (id, method, params, key) => {
    const headers = { "Content-Type": "application/json" };
    if (key) headers.Authorization = `Bearer ${key}`;
    const res = await mock.fetchImpl("https://mock.local/mcp", {
      method: "POST",
      headers,
      body: JSON.stringify(id === null ? { jsonrpc: "2.0", method, params } : { jsonrpc: "2.0", id, method, params }),
    });
    const text = res.status === 202 ? "" : await res.text();
    return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null };
  };
  assert.equal((await rpc(1, "initialize", { protocolVersion: "2025-06-18" })).status, 200);
  assert.equal((await rpc(null, "notifications/initialized", {})).status, 202);
  const roList = await rpc(2, "tools/list", {}, synSearch);
  assert.deepEqual(roList.json.result.tools.map((t) => t.name), ["meku_search_humans"]);
  const roDeny = await rpc(3, "tools/call", { name: "meku_request_human", arguments: { title: "x" } }, synSearch);
  assert.equal(roDeny.json.result.isError, true);
  const rate429 = await rpc(4, "tools/list", {}, synSearch);
  assert.equal(rate429.status, 429);
  assert.equal(rate429.headers.get("retry-after"), "41");

  const args = {
    title: "Synthetic photo task",
    action: "Write code",
    description: "Unpaid synthetic test",
    skills: [],
    deliverable: "One photo",
    timeframe: "7 days",
    travel_required: false,
    equipment_required: false,
    idempotencyKey: "W11-IDEM-1",
    unpaidOnly: true,
    noFinancialSimulation: true,
  };
  const sub1 = await rpc(5, "tools/call", { name: "meku_request_human", arguments: args }, synWritable);
  assert.equal(sub1.status, 200);
  const sub1Body = JSON.parse(sub1.json.result.content[0].text);
  assert.equal(sub1Body.unpaidOnly, true);
  assert.equal(sub1Body.noFinancialSimulation, true);
  assert.equal(Object.hasOwn(sub1Body, "budget_text"), false);
  const conflict409 = await rpc(6, "tools/call", { name: "meku_request_human", arguments: { ...args, title: "different" } }, synWritable);
  assert.equal(conflict409.status, 409);
  const rejectBudget = await rpc(7, "tools/call", { name: "meku_request_human", arguments: { ...args, idempotencyKey: "W11-IDEM-2", budget_text: "Unpaid" } }, synWritable);
  assert.equal(rejectBudget.status, 400);
  assert.equal(JSON.stringify(mock.calls).includes(synWritable), false, "mock.calls must never store raw credentials");
  assert.equal(JSON.stringify(mock.calls).includes(synSearch), false, "mock.calls must never store raw credentials");

  // 5. Sanitized SCENARIOS + runSimulation across all 3 scenarios + all 5 decision branches
  assert.deepEqual(Object.keys(workerMod.SCENARIOS).sort(), ["public_entrance", "shelf_count", "storefront_hours"]);
  for (const sc of Object.keys(workerMod.SCENARIOS)) {
    const rep = workerMod.runSimulation({ scenario: sc });
    assert.equal(rep.status, "completed_in_simulation");
    assert.equal(rep.unpaidOnly, true);
    assert.equal(rep.noFinancialSimulation, true);
    assert.equal(Object.hasOwn(rep, "paymentStatus"), false);
    assert.equal(Object.hasOwn(rep, "paymentNote"), false);
    assert.doesNotMatch(JSON.stringify(rep), W11_RULE_ZERO_OUTPUT_RE);
  }
  assert.equal(workerMod.runSimulation({ requesterApproves: false }).status, "stopped_by_requester");
  assert.equal(workerMod.runSimulation({ operatorApproves: false }).status, "rejected_by_operator");
  assert.equal(workerMod.runSimulation({ humanAccepts: false }).status, "declined_by_human");
  assert.equal(workerMod.runSimulation({ workCompletes: false }).status, "accepted_in_simulation");
});

test("Wave 11 (W11-15 & W11-16) hardened security invariants: 405/415/413, SSRF/proto 400, Rule Zero 422, STOP 409, consent 422, parked trio 422, incoming credential header 422 (0 fetches)", async () => {
  const routes = [
    ["/api/edges/pow-ledger-record-builder-and-33-check-verifier", 16384],
    ["/api/edges/pow-mcp-contract-simulator-and-key-classifier", 4096],
  ];
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must never run on rejected Wave 11 requests");
    },
    async () => {
      for (const [route, maxBytes] of routes) {
        // 405 Method Not Allowed
        for (const method of ["GET", "HEAD", "DELETE"]) {
          const r = await req(route, { method });
          assert.equal(r.status, 405);
          assertHardenedSecurityHeaders(r);
        }
        // 415 Unsupported Media Type
        const r415 = await req(route, { method: "POST", headers: { "Content-Type": "text/plain" }, body: '{"consentGranted":true}' });
        assert.equal(r415.status, 415);
        assert.equal((await r415.json()).code, "UNSUPPORTED_MEDIA_TYPE");

        // 413 Payload Too Large (streamed, no Content-Length)
        const huge = JSON.stringify({ consentGranted: true, pad: "x".repeat(maxBytes + 512) });
        const r413 = await req(route, { method: "POST", headers: { "Content-Type": "application/json" }, body: huge });
        assert.equal(r413.status, 413);
        assert.equal((await r413.json()).code, "PAYLOAD_TOO_LARGE");

        // 400 malformed JSON, prototype pollution, SSRF override
        assert.equal((await postJson(route, "{bad")).status, 400);
        assert.equal((await postJson(route, '{"__proto__":{"polluted":true},"consentGranted":true}')).status, 400);
        assert.equal((await postJson(route, { consentGranted: true, endpoint: "http://169.254.169.254/latest/meta-data/" })).status, 400);

        // 422 Rule Zero (plain + NFKD/NFKC/\p{Cf}/Braille + financial fields)
        for (const payload of [
          { consentGranted: true, pocket: "deny" },
          { consentGranted: true, note: "p\u200Bocket access" },
          { consentGranted: true, note: "w\u2800allet seed" },
          { consentGranted: true, note: "pa\u0301yment release" },
          { consentGranted: true, budget_text: "Unpaid" },
          { consentGranted: true, paymentStatus: "unpaid" },
        ]) {
          const rRz = await postJson(route, payload);
          assert.equal(rRz.status, 422, `${route} must fail 422 on Rule Zero`);
          assert.equal((await rRz.json()).code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
        }

        // 409 STOP supremacy (preempts missing consent and parked trio!)
        for (const stopPayload of [
          { humanStopActive: true, consentGranted: false, note: "HYDRA" },
          { "h\u200bumanStopActive": true, consentGranted: false, note: "EON" },
          { nested: { humanStop: true }, consentGranted: false, note: "ARRIVAL" },
        ]) {
          const rStop = await postJson(route, stopPayload);
          assert.equal(rStop.status, 409);
          const bStop = await rStop.json();
          assert.equal(bStop.code, "STOPPED_BY_HUMAN");
          assert.equal(bStop.stopped, true);
          assert.equal(bStop.outboundFetchesPerformed, 0);
        }

        // 422 Parked Trio (plain + ZWSP/Braille)
        for (const note of ["HYDRA", "ARRIVAL", "EON", "H\u200BYDRA", "A\u2800RRIVAL"]) {
          const rPark = await postJson(route, { consentGranted: true, note });
          assert.equal(rPark.status, 422);
          assert.equal((await rPark.json()).code, "PARKED_PROJECT_REFUSED");
        }

        // 422 Consent missing or contradicted
        for (const noConsent of [{}, { consentGranted: false }, { consentGranted: true, consent: { voluntary_participation: false } }]) {
          const rCon = await postJson(route, noConsent);
          assert.equal(rCon.status, 422);
          assert.equal((await rCon.json()).code, "CONSENT_REQUIRED");
        }

        // 422 Incoming Authorization / API-key headers refused with zero echo!
        for (const [hdr, val] of [
          ["Authorization", `Bearer ${["sk", "live", "synthetic_header_probe_999"].join("_")}`],
          ["Proxy-Authorization", "Bearer synthetic_proxy_probe_999"],
          ["X-API-Key", "meku_4f9c2a8b1d3e7a60c91f24b85e0d3a7c18f4b2e9a0d7c513"],
          ["X-Meku-Api-Key", "meku_4f9c2a8b1d3e7a60c91f24b85e0d3a7c18f4b2e9a0d7c513"],
          ["X-Auth-Token", ["ghp", "0123456789abcdef0123456789abcdef"].join("_")],
        ]) {
          const rHdr = await postJson(route, { consentGranted: true }, { [hdr]: val });
          assert.equal(rHdr.status, 422, `${route} must refuse ${hdr}`);
          const rawHdr = await rHdr.text();
          assert.equal(rawHdr.includes(val), false, "must never echo incoming credential header");
          const bHdr = JSON.parse(rawHdr);
          assert.equal(bHdr.code, "LIVE_CREDENTIAL_REJECTED");
          assert.equal(bHdr.keyEchoed, false);
        }
      }

      // Smuggled Rule Zero keys inside W11-15 bundle.comments[0].body must still be blocked 422!
      const smuggled1 = {
        consentGranted: true,
        bundle: {
          format: workerMod.BUNDLE_FORMAT,
          source: { issue_url: "https://github.com/mekusimeku/meku-si/issues/999999" },
          comments: [
            {
              id: 1000,
              author: "synthetic_operator",
              created_at: "2026-01-05T10:00:00Z",
              updated_at: "2026-01-05T10:00:00Z",
              body: 'MEKU proof-of-work record: seq 0 pilot_opened (POW-SYNTHETIC-1)\n\n```json\n{"pow":"meku.pow/1","pilot_id":"POW-SYNTHETIC-1","seq":0,"type":"pilot_opened","role":"operator","payment":"10 USD"}\n```',
            },
          ],
        },
      };
      const rSmug1 = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", smuggled1);
      assert.equal(rSmug1.status, 422);
      assert.equal((await rSmug1.json()).code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");

      const smuggled2 = {
        consentGranted: true,
        bundle: {
          format: workerMod.BUNDLE_FORMAT,
          source: { issue_url: "https://github.com/mekusimeku/meku-si/issues/999999" },
          comments: [
            {
              id: 1000,
              author: "synthetic_operator",
              created_at: "2026-01-05T10:00:00Z",
              updated_at: "2026-01-05T10:00:00Z",
              body: 'MEKU proof-of-work record: seq 0 pilot_opened (POW-SYNTHETIC-1)\n\n```json\n{"pow":"meku.pow/1","pilot_id":"POW-SYNTHETIC-1","seq":0,"type":"pilot_opened","role":"operator","payment":"none","wallet":"abc"}\n```',
            },
          ],
        },
      };
      const rSmug2 = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", smuggled2);
      assert.equal(rSmug2.status, 422);
      assert.equal((await rSmug2.json()).code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
    },
  );
  assert.equal(fetches, 0);
});

test("Wave 11 Edge W11-15 (POST /api/edges/pow-ledger-record-builder-and-33-check-verifier): 33/33 checks, caller bundles, MARS #11 zero-exemption, A2UI_SERVICE & transport bounds", async (t) => {
  const { raw: conservationRaw } = await makeWave11ColonyConservationFixture();
  const discoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());

  // 1. Positive end-to-end (HTTPS fallback & A2UI_SERVICE binding)
  let bindingHits = 0;
  let globalFetchHits = 0;
  await withMockFetch(
    async (url, init) => {
      globalFetchHits += 1;
      assert.equal(init?.redirect, "manual");
      if (url === "https://mars.meku.farm/contract/colony-resource-conservation-packet.json") {
        return new Response(conservationRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url === "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json") {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      throw new Error(`Unexpected URL: ${url}`);
    },
    async () => {
      const rHttps = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", {
        consentGranted: true,
        pilotId: "POW-SYNTHETIC-W11-TEST-1",
      });
      assert.equal(rHttps.status, 200);
      assertHardenedSecurityHeaders(rHttps);
      const rawText = await rHttps.text();
      assert.doesNotMatch(rawText, W11_RULE_ZERO_OUTPUT_RE, "W11-15 response must contain zero Rule Zero terms");
      const b = JSON.parse(rawText);
      assert.equal(b.status, "VERIFIED_POW_LEDGER_33_CHECKS");
      assert.equal(b.totalChecks, 33);
      assert.equal(b.checksPassed, 33);
      assert.equal(b.sixBuilderLifecycleSummary.length, 6);
      assert.equal(b.thirtyThreeChecks.length, 33);
      assert.equal(b.thirtyThreeChecks[32].id, "C02");
      assert.equal(b.thirtyThreeChecks[32].title, "No record involves commercial compensation");
      assert.equal(b.negativeControls.illegalStageSkipRejected, true);
      assert.equal(b.negativeControls.missingConsentRejected, true);
      assert.equal(b.negativeControls.stopViolationRejected, true);
      assert.equal(b.negativeControls.syntheticWithoutFlagRejected, true);
      assert.equal(b.negativeControls.dotSegmentTraversalRejected, true);
      assert.equal(b.negativeControls.fsBundlePathRejected, true);
      assert.equal(b.liveWorkOrderDispatched, false);
      assert.equal(b.unpaidOnly, true);
      assert.equal(b.transport, "https_fetch");
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.match(b.powLedger33CheckDigest, /^[0-9a-f]{64}$/);
      assert.equal(b.powLedger33CheckDigest, await workerMod.sha256Hex(workerMod.canonicalize(b.attestation)));

      // Service Binding priority
      const rBound = await postJson(
        "/api/edges/pow-ledger-record-builder-and-33-check-verifier",
        { consentGranted: true },
        {},
        {
          A2UI_SERVICE: {
            fetch: async (url, init) => {
              bindingHits += 1;
              assert.equal(init?.redirect, "manual");
              assert.equal(url, "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json");
              return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
            },
          },
        },
      );
      assert.equal(rBound.status, 200);
      const bBound = await rBound.json();
      assert.equal(bBound.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(bBound.transports.a2uiDiscovery.transport, "cloudflare_service_binding");

      // Valid bounded caller synthetic bundle (seq 0 only -> INCOMPLETE, 0 FAIL checks -> 200)
      const validOpen = workerMod.openedRecord({
        pilotId: "POW-SYNTHETIC-CALLER-1",
        operator: "synthetic_operator",
        developer: "synthetic_developer",
        protocolUrl: "https://github.com/mekusimeku/meku-si/blob/0000000000000000000000000000000000000000/docs/proof-of-work/protocol.md",
      });
      const rCallerOk = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", {
        consentGranted: true,
        allowSynthetic: true,
        bundle: {
          format: workerMod.BUNDLE_FORMAT,
          source: { issue_url: "https://github.com/mekusimeku/meku-si/issues/999999" },
          comments: [
            {
              id: 1000,
              author: "synthetic_operator",
              created_at: "2026-01-05T10:00:00Z",
              updated_at: "2026-01-05T10:00:00Z",
              html_url: "https://github.com/mekusimeku/meku-si/issues/999999#issuecomment-1000",
              body: workerMod.postableComment(validOpen),
            },
          ],
        },
      });
      assert.equal(rCallerOk.status, 200);
      const bCallerOk = await rCallerOk.json();
      assert.equal(bCallerOk.callerBundleSummary.verdict, "INCOMPLETE");
      assert.equal(bCallerOk.callerBundleSummary.checksFailed, 0);
      assert.equal(bCallerOk.callerBundleSummary.c02Status, "PASS");
    },
  );
  assert.equal(bindingHits, 1);
  assert.equal(globalFetchHits, 5);

  // 2. Caller bundle negative tests (0 outbound fetches!)
  const synth = await buildSyntheticPilot();
  const synthHuman = synth.bundle.comments[6].author;
  let negFetches = 0;
  await withMockFetch(
    async () => {
      negFetches += 1;
      throw new Error("Upstream fetch must never run on rejected caller bundle");
    },
    async () => {
      // Illegal stage skip (seq 0 -> seq 3)
      const rSkip = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", {
        consentGranted: true,
        bundle: {
          format: workerMod.BUNDLE_FORMAT,
          source: synth.bundle.source,
          comments: [synth.bundle.comments[0], synth.bundle.comments[3]],
        },
      });
      assert.equal(rSkip.status, 422);
      const bSkip = await rSkip.json();
      assert.equal(bSkip.code, "CALLER_BUNDLE_VERIFICATION_FAILED");
      assert.equal(bSkip.outboundFetchesPerformed, 0);

      // Missing consent (task_offered -> object_revealed)
      const rNoConsent = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", {
        consentGranted: true,
        bundle: {
          format: workerMod.BUNDLE_FORMAT,
          source: synth.bundle.source,
          comments: [...synth.bundle.comments.slice(0, 6), synth.bundle.comments[7]],
        },
      });
      assert.equal(rNoConsent.status, 422);
      assert.equal((await rNoConsent.json()).code, "CALLER_BUNDLE_VERIFICATION_FAILED");

      // Unrecorded human "STOP" -> H05 FAIL
      const rUnrecStop = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", {
        consentGranted: true,
        bundle: {
          format: workerMod.BUNDLE_FORMAT,
          source: synth.bundle.source,
          comments: [
            ...synth.bundle.comments.slice(0, 7),
            {
              id: 1999,
              author: synthHuman,
              created_at: "2026-01-05T10:42:00Z",
              updated_at: "2026-01-05T10:42:00Z",
              body: "STOP",
            },
          ],
        },
      });
      assert.equal(rUnrecStop.status, 422);
      const bUnrecStop = await rUnrecStop.json();
      assert.equal(bUnrecStop.code, "CALLER_BUNDLE_VERIFICATION_FAILED");
      assert.equal(bUnrecStop.h05Status, "FAIL");

      // Synthetic bundle with allowSynthetic: false -> L03 FAIL
      const rNoSynth = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", {
        consentGranted: true,
        allowSynthetic: false,
        bundle: {
          format: workerMod.BUNDLE_FORMAT,
          source: synth.bundle.source,
          comments: [synth.bundle.comments[0]],
        },
      });
      assert.equal(rNoSynth.status, 422);
      const bNoSynth = await rNoSynth.json();
      assert.equal(bNoSynth.code, "CALLER_BUNDLE_VERIFICATION_FAILED");
      assert.ok(bNoSynth.failedCheckIds.includes("L03"));

      // Dot-segment source.issue_url & comment html_url & evidence_files url
      for (const badBundle of [
        { format: workerMod.BUNDLE_FORMAT, source: { issue_url: "https://github.com/mekusimeku/../issues/1" }, comments: [] },
        {
          format: workerMod.BUNDLE_FORMAT,
          source: { issue_url: "https://github.com/mekusimeku/meku-si/issues/1" },
          comments: [{ id: 1, author: "synthetic_operator", created_at: "2026-01-05T10:00:00Z", updated_at: "2026-01-05T10:00:00Z", html_url: "https://github.com/mekusimeku/../issues/1#issuecomment-1", body: "hi" }],
        },
        {
          format: workerMod.BUNDLE_FORMAT,
          source: { issue_url: "https://github.com/mekusimeku/meku-si/issues/1" },
          comments: [],
          evidence_files: [{ url: "https://evil.example/a.png", file: "a.png" }],
        },
      ]) {
        const rBad = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", { consentGranted: true, bundle: badBundle });
        assert.equal(rBad.status, 422);
        assert.equal((await rBad.json()).code, "INVALID_CALLER_BUNDLE");
      }
    },
  );
  assert.equal(negFetches, 0);

  // 3. MARS #11 upstream negative tests: ZERO Rule Zero exemptions, float, tampered digests, redirects, >16 KiB reader.cancel(), 5s timeout
  for (const mutate of [
    (p) => { p.pocketAccessed = false; },
    (p) => { p.livePayments = false; },
    (p) => { p.settlement = "ARES"; },
    (p) => { p.solIndex = 1; },
  ]) {
    const fx = await makeWave11ColonyConservationFixture({ mutate, recomputeDigest: false });
    await withMockFetch(
      async (url) => new Response(url.includes("meku-discovery") ? discoveryRaw : fx.raw, { status: 200, headers: { "Content-Type": "application/json" } }),
      async () => {
        const r = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
      },
    );
  }

  // Float in MARS #11 JSON -> 502 UPSTREAM_SCHEMA_INVALID
  const floatRaw = conservationRaw.replace('"seed":7', '"seed":7.5');
  await withMockFetch(
    async (url) => new Response(url.includes("meku-discovery") ? discoveryRaw : floatRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_SCHEMA_INVALID");
    },
  );

  // Tampered traceDigest, tampered contractDigest, reserve breach -> 422 POW_LEDGER_33_CHECK_AUDIT_FAILED
  for (const opts of [
    { mutate: (p) => { p.conservationTraces[0].traceDigest = "0".repeat(64); }, recomputeDigest: true },
    { mutate: (p) => { p.contractDigest = "0".repeat(64); }, recomputeDigest: false },
    { mutate: (p) => { p.conservationTraces[0].actionBreachedReserve = true; }, recomputeDigest: true },
  ]) {
    const fx = await makeWave11ColonyConservationFixture(opts);
    await withMockFetch(
      async (url) => new Response(url.includes("meku-discovery") ? discoveryRaw : fx.raw, { status: 200, headers: { "Content-Type": "application/json" } }),
      async () => {
        const r = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", { consentGranted: true });
        assert.equal(r.status, 422);
        assert.equal((await r.json()).code, "POW_LEDGER_33_CHECK_AUDIT_FAILED");
      },
    );
  }

  // Redirect refusal (302 / opaqueredirect / 200 + Location)
  for (const makeRedir of [
    () => new Response(null, { status: 302, headers: { Location: "https://evil.example/r" } }),
    () => ({ status: 0, type: "opaqueredirect", headers: new Headers(), body: { cancel: async () => {} } }),
    () => new Response(conservationRaw, { status: 200, headers: { "Content-Type": "application/json", Location: "https://evil.example/loc" } }),
  ]) {
    await withMockFetch(
      async (url) => (url.includes("colony-resource-conservation") ? makeRedir() : new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } })),
      async () => {
        const r = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
      },
    );
  }

  // >16 KiB stream cap + reader.cancel()
  let oversizeCancelled = false;
  await withMockFetch(
    async (url) => {
      if (url.includes("meku-discovery")) return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      return new Response(
        new ReadableStream({
          pull(controller) { controller.enqueue(new Uint8Array(8192).fill(65)); },
          cancel() { oversizeCancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    async () => {
      const r = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
      assert.equal(oversizeCancelled, true);
    },
  );

  // Shared 5s deadline timeout + reader.cancel()
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let stalledCancelled = false;
  let markStalled;
  const stalled = new Promise((resolve) => { markStalled = resolve; });
  await withMockFetch(
    async (url) => {
      if (url.includes("meku-discovery")) return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      markStalled();
      return new Response(
        new ReadableStream({
          start(controller) { controller.enqueue(new TextEncoder().encode('{"schemaVersion":')); },
          cancel() { stalledCancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    async () => {
      const pending = postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", { consentGranted: true });
      await stalled;
      t.mock.timers.tick(5000);
      const r = await pending;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(stalledCancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 11 Edge W11-16 (POST /api/edges/pow-mcp-contract-simulator-and-key-classifier): zero-echo keyKind, mock MCP 409/429, Human Cloud, MARS #12 zero-exemption, A2UI /healthz no-store & transport bounds", async (t) => {
  const { raw: robustnessRaw } = await makeWave11SeedRobustnessFixture();
  const healthzRaw = makeWave10A2uiHealthzRaw();
  const synWritableProbe = `meku_${"a".repeat(48)}`;

  // 1. Positive end-to-end (HTTPS fallback, synthetic probes never echoed, A2UI_SERVICE binding)
  let bindingHits = 0;
  await withMockFetch(
    async (url, init) => {
      assert.equal(init?.redirect, "manual");
      if (url === "https://mars.meku.farm/contract/seed-robustness-invariants-packet.json") {
        return new Response(robustnessRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url === "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz") {
        return new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
      }
      throw new Error(`Unexpected URL: ${url}`);
    },
    async () => {
      const rOk = await postJson("/api/edges/pow-mcp-contract-simulator-and-key-classifier", {
        consentGranted: true,
        pilotId: "POW-SYNTHETIC-W11-SIM-1",
        scenario: "public_entrance",
        keyShapeProbe: synWritableProbe,
        toolText: '{"status":"submitted","unpaidOnly":true}',
        consentCommentId: 1006,
        consentHtmlUrl: "https://github.com/mekusimeku/meku-si/issues/999999#issuecomment-1006",
      });
      assert.equal(rOk.status, 200);
      assertHardenedSecurityHeaders(rOk);
      const rawText = await rOk.text();
      assert.equal(rawText.includes(synWritableProbe), false, "response must NEVER echo synthetic keyShapeProbe");
      assert.doesNotMatch(rawText, W11_RULE_ZERO_OUTPUT_RE, "W11-16 response must contain zero Rule Zero / budget_text / paymentStatus / paymentNote");
      const b = JSON.parse(rawText);
      assert.equal(b.status, "VERIFIED_POW_MCP_SIMULATOR_AND_KEY_CLASSIFIER");
      assert.equal(b.keyEchoed, false);
      assert.equal(b.zeroOutboundMcpCalls, true);
      assert.equal(b.keyClassification.caller.shapeClass, "writable");
      assert.equal(b.keyClassification.caller.validSyntheticFormat, true);
      assert.equal(b.keyClassification.caller.keyEchoed, false);
      assert.equal(b.keyClassification.matrix.liveHighEntropyRefused, true);
      assert.equal(b.keyClassification.matrix.externalPrefixRefused, true);
      assert.equal(b.mcpSimulatorSummary.idempotencyConflictStatus, 409);
      assert.equal(b.mcpSimulatorSummary.rateLimitStatus, 429);
      assert.equal(b.mcpSimulatorSummary.rateLimitRetryAfterSeconds, 41);
      assert.equal(b.mcpSimulatorSummary.unpaidOnly, true);
      assert.equal(b.mcpSimulatorSummary.noFinancialSimulation, true);
      assert.equal(b.humanCloudSimulation.scenarioKey, "public_entrance");
      assert.equal(b.humanCloudSimulation.scenario, "Describe a public venue entrance");
      assert.equal(b.humanCloudSimulation.unpaidOnly, true);
      assert.equal(b.humanCloudSimulation.noFinancialSimulation, true);
      assert.equal(b.callerToolTextSummary.valid, true);
      assert.equal(b.callerConsentCommentId, 1006);
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.match(b.powMcpSimKeyDigest, /^[0-9a-f]{64}$/);
      assert.equal(b.powMcpSimKeyDigest, await workerMod.sha256Hex(workerMod.canonicalize(b.attestation)));

      // Service Binding priority
      const rBound = await postJson(
        "/api/edges/pow-mcp-contract-simulator-and-key-classifier",
        { consentGranted: true, keyShapeProbe: "synthetic:search-only", scenario: "shelf_count" },
        {},
        {
          A2UI_SERVICE: {
            fetch: async (url, init) => {
              bindingHits += 1;
              assert.equal(init?.redirect, "manual");
              assert.equal(url, "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz");
              return new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
            },
          },
        },
      );
      assert.equal(rBound.status, 200);
      const bBound = await rBound.json();
      assert.equal(bBound.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(bBound.transports.a2uiHealthz.transport, "cloudflare_service_binding");
      assert.equal(bBound.keyClassification.caller.shapeClass, "search-only");
    },
  );
  assert.equal(bindingHits, 1);

  // 2. Caller negative rejections (0 outbound fetches, zero echo!)
  let negFetches = 0;
  await withMockFetch(
    async () => {
      negFetches += 1;
      throw new Error("Upstream fetch must never run on rejected W11-16 caller payload");
    },
    async () => {
      for (const badKey of [
        "meku_4f9c2a8b1d3e7a60c91f24b85e0d3a7c18f4b2e9a0d7c513",
        "meku_exp1_1735000000000_4f9c2a8b1d3e7a60c91f24b85e0d3a7c18f4b2e9a0d7c513",
        ["sk", "live", "0123456789abcdef01234567"].join("_"),
        ["sk", "\u200Blive", "0123456789abcdef01234567"].join("_"),
        ["ghp", "0123456789abcdef0123456789abcdef"].join("_"),
        `Bearer ${["eyJhbGciOiJIUzI1NiJ9", "eyJzdWIiOiIxIn0", "sig"].join(".")}`,
        "alice@example.com",
      ]) {
        const r = await postJson("/api/edges/pow-mcp-contract-simulator-and-key-classifier", {
          consentGranted: true,
          keyShapeProbe: badKey,
        });
        assert.equal(r.status, 422);
        const raw = await r.text();
        assert.equal(raw.includes(badKey), false, "error response must NEVER echo live credential probe");
        const b = JSON.parse(raw);
        assert.equal(b.code, "LIVE_CREDENTIAL_REJECTED");
        assert.equal(b.keyEchoed, false);
        assert.equal(b.outboundFetchesPerformed, 0);
      }

      // Dot-segment consentHtmlUrl, mismatched fragment, non-integer consentCommentId -> 422 INVALID_CONSENT_COMMENT_REF
      for (const badConsent of [
        { consentGranted: true, consentCommentId: 1006, consentHtmlUrl: "https://github.com/mekusimeku/../issues/1#issuecomment-1006" },
        { consentGranted: true, consentCommentId: 1006, consentHtmlUrl: "https://github.com/mekusimeku/meku-si/issues/1#issuecomment-9999" },
        { consentGranted: true, consentCommentId: -5 },
      ]) {
        const r = await postJson("/api/edges/pow-mcp-contract-simulator-and-key-classifier", badConsent);
        assert.equal(r.status, 422);
        assert.equal((await r.json()).code, "INVALID_CONSENT_COMMENT_REF");
      }

      // Unsafe toolText -> 422 INVALID_TOOL_TEXT; unknown scenario -> 422 INVALID_SCENARIO
      const rBadTool = await postJson("/api/edges/pow-mcp-contract-simulator-and-key-classifier", {
        consentGranted: true,
        toolText: '{"__proto__":{"x":1}}',
      });
      assert.equal(rBadTool.status, 422);
      assert.equal((await rBadTool.json()).code, "INVALID_TOOL_TEXT");

      const rBadSc = await postJson("/api/edges/pow-mcp-contract-simulator-and-key-classifier", {
        consentGranted: true,
        scenario: "unknown_scenario",
      });
      assert.equal(rBadSc.status, 422);
      assert.equal((await rBadSc.json()).code, "INVALID_SCENARIO");
    },
  );
  assert.equal(negFetches, 0);

  // 3. MARS #12 & A2UI /healthz upstream negative tests
  for (const mutate of [
    (p) => { p.pocketAccessed = false; },
    (p) => { p.livePayments = false; },
    (p) => { p.settlement = "ARES"; },
    (p) => { p.solIndex = 1; },
  ]) {
    const fx = await makeWave11SeedRobustnessFixture({ mutate, recomputeDigest: false });
    await withMockFetch(
      async (url) =>
        new Response(url.includes("healthz") ? healthzRaw : fx.raw, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        }),
      async () => {
        const r = await postJson("/api/edges/pow-mcp-contract-simulator-and-key-classifier", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
      },
    );
  }

  // Float in MARS #12 JSON -> 502 UPSTREAM_SCHEMA_INVALID
  const floatRaw = robustnessRaw.replace('"outageSteps":4', '"outageSteps":4.5');
  await withMockFetch(
    async (url) =>
      new Response(url.includes("healthz") ? healthzRaw : floatRaw, {
        status: 200,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
      }),
    async () => {
      const r = await postJson("/api/edges/pow-mcp-contract-simulator-and-key-classifier", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_SCHEMA_INVALID");
    },
  );

  // Tampered cellDigest / aggregateFingerprint / contractDigest / unsafe attempt > 0 -> 422 POW_MCP_SIMULATOR_AUDIT_FAILED
  for (const opts of [
    { mutate: (p) => { p.benchmarkMatrix[0].cellDigest = "0".repeat(64); }, recomputeDigest: true },
    { mutate: (p) => { p.prngDeterminism.aggregateFingerprint = "0".repeat(64); }, recomputeDigest: true },
    { mutate: (p) => { p.contractDigest = "0".repeat(64); }, recomputeDigest: false },
    { mutate: (p) => { p.benchmarkMatrix[0].cooperativeUnsafeAttemptsTotal = 1; }, recomputeDigest: true },
  ]) {
    const fx = await makeWave11SeedRobustnessFixture(opts);
    await withMockFetch(
      async (url) =>
        new Response(url.includes("healthz") ? healthzRaw : fx.raw, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        }),
      async () => {
        const r = await postJson("/api/edges/pow-mcp-contract-simulator-and-key-classifier", { consentGranted: true });
        assert.equal(r.status, 422);
        assert.equal((await r.json()).code, "POW_MCP_SIMULATOR_AUDIT_FAILED");
      },
    );
  }

  // Missing Cache-Control: no-store on A2UI /healthz -> 502 UPSTREAM_CACHE_CONTROL_INVALID
  await withMockFetch(
    async (url) =>
      new Response(url.includes("healthz") ? healthzRaw : robustnessRaw, {
        status: 200,
        headers: url.includes("healthz")
          ? { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" }
          : { "Content-Type": "application/json" },
      }),
    async () => {
      const r = await postJson("/api/edges/pow-mcp-contract-simulator-and-key-classifier", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CACHE_CONTROL_INVALID");
    },
  );

  // Redirect refusal (307 / opaqueredirect / 200 + Location)
  for (const makeRedir of [
    () => new Response(null, { status: 307, headers: { Location: "https://evil.example/r" } }),
    () => ({ status: 0, type: "opaqueredirect", headers: new Headers(), body: { cancel: async () => {} } }),
    () => new Response(robustnessRaw, { status: 200, headers: { "Content-Type": "application/json", Location: "https://evil.example/loc" } }),
  ]) {
    await withMockFetch(
      async (url) =>
        url.includes("seed-robustness")
          ? makeRedir()
          : new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }),
      async () => {
        const r = await postJson("/api/edges/pow-mcp-contract-simulator-and-key-classifier", { consentGranted: true });
        assert.equal(r.status, 502);
        assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
      },
    );
  }

  // >16 KiB stream cap + reader.cancel()
  let oversizeCancelled = false;
  await withMockFetch(
    async (url) => {
      if (url.includes("healthz")) {
        return new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
      }
      return new Response(
        new ReadableStream({
          pull(controller) { controller.enqueue(new Uint8Array(8192).fill(65)); },
          cancel() { oversizeCancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    async () => {
      const r = await postJson("/api/edges/pow-mcp-contract-simulator-and-key-classifier", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_PAYLOAD_TOO_LARGE");
      assert.equal(oversizeCancelled, true);
    },
  );

  // Shared 5s deadline timeout + reader.cancel()
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let stalledCancelled = false;
  let markStalled;
  const stalled = new Promise((resolve) => { markStalled = resolve; });
  await withMockFetch(
    async (url) => {
      if (url.includes("healthz")) {
        return new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
      }
      markStalled();
      return new Response(
        new ReadableStream({
          start(controller) { controller.enqueue(new TextEncoder().encode('{"schemaVersion":')); },
          cancel() { stalledCancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    },
    async () => {
      const pending = postJson("/api/edges/pow-mcp-contract-simulator-and-key-classifier", { consentGranted: true });
      await stalled;
      t.mock.timers.tick(5000);
      const r = await pending;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(stalledCancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 11 UI controls, new vm.Script(uiJs), tight GET /contract budget (< 15,200 B & < 16 KiB, delta <= 1,100 B, 0 new max* keys), zero extra /pocket/i, zero redirect:error", async () => {
  const htmlRes = await req("/");
  assert.equal(htmlRes.status, 200);
  assertHardenedSecurityHeaders(htmlRes, { expectHtml: true });
  const html = await htmlRes.text();

  assert.ok(html.includes("/api/edges/pow-ledger-record-builder-and-33-check-verifier"));
  assert.ok(html.includes("/api/edges/pow-mcp-contract-simulator-and-key-classifier"));
  assert.ok(html.includes('id="btn-edge-w11-15"'));
  assert.ok(html.includes('id="btn-edge-w11-15-skip"'));
  assert.ok(html.includes('id="btn-edge-w11-16"'));
  assert.ok(html.includes('id="btn-edge-w11-16-livekey"'));
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new vm.Script(scriptMatch[1]), "served UI JS must compile cleanly via vm.Script");

  // Tight GET /contract budget check (Wave 11 own slice < 15,200 B & delta <= 1,100 B; total strictly < 16 KiB)
  const contractRes = await req("/contract");
  assert.equal(contractRes.status, 200);
  assertHardenedSecurityHeaders(contractRes);
  const contractRaw = await contractRes.text();
  const contractBytes = Buffer.byteLength(contractRaw, "utf8");
  assert.ok(contractBytes < 16384, `Unbound GET /contract must stay < 16,384 B, got ${contractBytes} B`);

  const c = JSON.parse(contractRaw);
  const withoutW12 = {
    ...c,
    endpoints: Object.fromEntries(
      Object.entries(c.endpoints).filter(
        ([k]) =>
          k !== "/api/edges/pow-request-receipt-reveal-lifecycle" &&
          k !== "/api/edges/mcp-search-only-and-image-builder-guard" &&
          k !== "/api/edges/mcp-jsonrpc-agent-auth" &&
          k !== "/api/edges/agent-boundary-image-e2e" &&
          k !== "/api/edges/mcp-client-config-and-glama-guard" &&
          k !== "/api/edges/human-override-report-and-clean-image-template-guard" &&
          k !== "/api/edges/first-contact-and-public-auth-wording-guard" &&
          k !== "/api/edges/human-cloud-challenge-and-pow-l05-guard" &&
          k !== "/api/edges/a2ui-stale-permit-retry-and-epoch-guard" &&
          k !== "/api/edges/pow-docs-parity-and-evidence-register-guard" &&
          k !== "/api/edges/human-override-revoke-replay-partition-harness-guard" &&
          k !== "/api/edges/mcp-integration-standard-and-public-report-guard",
      ),
    ),
  };
  delete withoutW12.wave12Edges;
  delete withoutW12.wave13Edges;
  delete withoutW12.wave14Edges;
  delete withoutW12.wave15Edges;
  delete withoutW12.wave16Edges;
  delete withoutW12.wave17Edges;
  const w11TotalBytes = Buffer.byteLength(`${JSON.stringify(withoutW12, null, 2)}\n`, "utf8");
  assert.ok(w11TotalBytes < 15200, `Unbound Wave 11 /contract slice must stay < 15,200 B, got ${w11TotalBytes} B`);
  assert.ok(w11TotalBytes - 13474 <= 1100, `Unbound Wave 11 /contract delta must be <= 1,100 B, got ${w11TotalBytes - 13474} B`);

  // Zero new top-level max* bloat keys beyond Wave 10 baseline (exact 14 keys)
  const topMaxKeys = Object.keys(c).filter((k) => k.startsWith("max")).sort();
  assert.deepEqual(topMaxKeys, [
    "maxAuditImageBytes",
    "maxBodyBytes",
    "maxBundleSimBodyBytes",
    "maxEdgeBodyBytes",
    "maxImageAuditBodyBytes",
    "maxMarsAdversarialUpstreamBytes",
    "maxMarsCrossParityUpstreamBytes",
    "maxMarsDecisionMatrixUpstreamBytes",
    "maxMarsPowPacketUpstreamBytes",
    "maxMcpReadonlySmokeUpstreamBytes",
    "maxW9A2uiDiscoveryUpstreamBytes",
    "maxW9ImageAuditBodyBytes",
    "maxW9ImageDecodedBytes",
    "maxW9MarsContractUpstreamBytes",
  ]);
  assert.equal(c.wave11Edges.length, 2);
  assert.deepEqual(
    c.wave11Edges.map((e) => e.contract),
    [
      "meku.pow-ledger-record-builder-and-33-check-verifier.v1",
      "meku.pow-mcp-contract-simulator-and-key-classifier.v1",
    ],
  );
  assert.doesNotMatch(JSON.stringify(c.wave11Edges), W11_RULE_ZERO_OUTPUT_RE);
  assert.deepEqual(c.endpoints["/api/edges/pow-ledger-record-builder-and-33-check-verifier"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/pow-mcp-contract-simulator-and-key-classifier"], ["POST"]);

  // Bound Service Binding transport reporting & tight budget
  const boundRes = await req("/contract", { env: { A2UI_SERVICE: { fetch: async () => new Response("{}") } } });
  const boundRaw = await boundRes.text();
  const boundBytes = Buffer.byteLength(boundRaw, "utf8");
  assert.ok(boundBytes < 16384, `Bound GET /contract must stay < 16,384 B, got ${boundBytes} B`);
  const boundC = JSON.parse(boundRaw);
  const boundWithoutW12 = {
    ...boundC,
    endpoints: Object.fromEntries(
      Object.entries(boundC.endpoints).filter(
        ([k]) =>
          k !== "/api/edges/pow-request-receipt-reveal-lifecycle" &&
          k !== "/api/edges/mcp-search-only-and-image-builder-guard" &&
          k !== "/api/edges/mcp-jsonrpc-agent-auth" &&
          k !== "/api/edges/agent-boundary-image-e2e" &&
          k !== "/api/edges/mcp-client-config-and-glama-guard" &&
          k !== "/api/edges/human-override-report-and-clean-image-template-guard" &&
          k !== "/api/edges/first-contact-and-public-auth-wording-guard" &&
          k !== "/api/edges/human-cloud-challenge-and-pow-l05-guard" &&
          k !== "/api/edges/a2ui-stale-permit-retry-and-epoch-guard" &&
          k !== "/api/edges/pow-docs-parity-and-evidence-register-guard" &&
          k !== "/api/edges/human-override-revoke-replay-partition-harness-guard" &&
          k !== "/api/edges/mcp-integration-standard-and-public-report-guard",
      ),
    ),
  };
  delete boundWithoutW12.wave12Edges;
  delete boundWithoutW12.wave13Edges;
  delete boundWithoutW12.wave14Edges;
  delete boundWithoutW12.wave15Edges;
  delete boundWithoutW12.wave16Edges;
  delete boundWithoutW12.wave17Edges;
  const boundW11Bytes = Buffer.byteLength(`${JSON.stringify(boundWithoutW12, null, 2)}\n`, "utf8");
  assert.ok(boundW11Bytes < 15200, `Bound Wave 11 /contract slice must stay < 15,200 B, got ${boundW11Bytes} B`);
  assert.ok(boundW11Bytes - 13624 <= 1100, `Bound Wave 11 /contract delta must be <= 1,100 B, got ${boundW11Bytes - 13624} B`);
  assert.deepEqual(boundC.wave11Edges, c.wave11Edges);

  // Confirm ZERO redirect: "error" anywhere in worker.js
  assert.doesNotMatch(workerSource, /redirect\s*:\s*["']error["']/);
});


test("V-W11-MEKUSI MEDIUM-1: wordsBesideRecord() & verifyBundle() scale strictly linearly O(N) on unclosed <img / ![a](b / ![ payloads while accurately stripping real image markup", async () => {
  // 1. Functional accuracy: strips real <img ...> and ![alt](url) tags while preserving surrounding prose/STOP
  assert.equal(
    workerMod.wordsBesideRecord('<img src="https://example.com/a.png" alt="photo"> hello ![alt](https://example.com/b.png) world'),
    "hello \n world",
  );
  assert.equal(
    workerMod.wordsBesideRecord('<IMG width="100" src="https://example.com/a.png"/>\nSTOP\n![img](https://example.com/b.png)'),
    "STOP",
  );
  assert.equal(
    workerMod.wordsBesideRecord('![evidence](https://github.com/user-attachments/assets/00000000-0000-4000-8000-000000000001)'),
    "",
  );
  // Functional accuracy: strips closed and unclosed ```json fences while preserving surrounding prose/STOP
  assert.equal(
    workerMod.wordsBesideRecord('```json\n{"pow":"meku.pow/1","type":"human_consent"}\n```\nSTOP'),
    "STOP",
  );
  assert.equal(
    workerMod.wordsBesideRecord('hello\n```json extra\n{"a":1}\n```\nmid\n```json\n{"b":2}\n```\nworld'),
    "hello\n\n\nmid\n\n\nworld",
  );
  assert.equal(
    workerMod.wordsBesideRecord('keep-me\n```json\n{"unclosed":true}'),
    "keep-me",
  );

  // Direct O(N) scaling proof on wordsBesideRecord("```json".repeat(n)) (N=4000 vs 4N=16000)
  const measureDirectFenceMinOf5Ms = (n) => {
    const payload = "```json".repeat(n);
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      const out = workerMod.wordsBesideRecord(payload);
      const elapsed = performance.now() - t0;
      assert.equal(out.length, payload.length);
      if (elapsed < best) best = elapsed;
    }
    return best;
  };
  const directFence4k = measureDirectFenceMinOf5Ms(4000);
  const directFence16k = measureDirectFenceMinOf5Ms(16000);
  assert.ok(directFence16k < 15, `wordsBesideRecord("\`\`\`json".repeat(16000)) min-of-5 must run < 15 ms, got ${directFence16k.toFixed(2)} ms`);
  assert.ok(
    directFence16k / Math.max(directFence4k, 2) < 8.0,
    `wordsBesideRecord \`\`\`json scaling t(4N)/max(t(N),2) must stay < 8.0, got ${(directFence16k / Math.max(directFence4k, 2)).toFixed(2)}`,
  );

  const synth = await buildSyntheticPilot();
  const humanLogin = synth.bundle.comments[6].author;
  const makeAdversarialBundle = (body) => ({
    format: workerMod.BUNDLE_FORMAT,
    source: synth.bundle.source,
    comments: [
      ...synth.bundle.comments.slice(0, 7),
      {
        id: 2501,
        author: humanLogin,
        user_id: 303,
        created_at: "2026-01-05T10:42:00.000Z",
        updated_at: "2026-01-05T10:42:00.000Z",
        html_url: `${synth.bundle.source.issue_url}#issuecomment-2501`,
        body,
      },
    ],
  });

  // 2. Real <img ...> + STOP comment triggers H05 FAIL
  const stopWithImgRes = await workerMod.verifyBundle(
    makeAdversarialBundle(`<img src="${SYNTHETIC.attachmentUrl}" alt="pic">\nSTOP`),
    { allowSynthetic: true, loadEvidence: synth.loadEvidence },
  );
  assert.equal(stopWithImgRes.checks.find((c) => c.id === "H05")?.status, "FAIL");

  // 3. Linear O(N) scaling proof on repeated unclosed "<img ", "![a](b", and "![" prefixes (N=1000 vs 4N=4000)
  const measureMinOf5Ms = async (bundle) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      const res = await workerMod.verifyBundle(bundle, { allowSynthetic: true, loadEvidence: synth.loadEvidence });
      const elapsed = performance.now() - t0;
      assert.equal(res.checks.length, 33);
      if (elapsed < best) best = elapsed;
    }
    return best;
  };

  for (const [label, pattern, capMs] of [
    ["unclosed <img ", "<img ", 25],
    ["unclosed ![a](b", "![a](b", 25],
    ["unclosed ![", "![", 25],
    ["unclosed ```json", "```json", 15],
  ]) {
    const b1k = makeAdversarialBundle(pattern.repeat(1000));
    const b4k = makeAdversarialBundle(pattern.repeat(4000));
    const t1k = await measureMinOf5Ms(b1k);
    const t4k = await measureMinOf5Ms(b4k);
    assert.ok(t4k < capMs, `${label} x4000 min-of-5 must run < ${capMs} ms, got ${t4k.toFixed(2)} ms`);
    const ratio = t4k / Math.max(t1k, 2);
    assert.ok(
      ratio < 8.0,
      `${label} scaling t(4N)/max(t(N),2) must stay < 8.0 (strictly linear O(N)), got ${ratio.toFixed(2)} (t1k=${t1k.toFixed(2)}ms, t4k=${t4k.toFixed(2)}ms)`,
    );
  }
});

test("V-W11-MEKUSI LOW-1: W11-15 accepts caller bundles containing verified GitHub attachment UUID URLs (SYNTHETIC.attachmentUrl -> 200) while still refusing real phone/email/secret PII (422, 0 fetches)", async () => {
  const { raw: conservationRaw } = await makeWave11ColonyConservationFixture();
  const discoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());
  const synth = await buildSyntheticPilot();

  const validBundleWithAttachmentUuid = {
    format: synth.bundle.format,
    source: synth.bundle.source,
    comments: [
      synth.bundle.comments[0],
      {
        id: 1001,
        author: synth.bundle.comments[0].author,
        created_at: "2026-01-05T10:02:00.000Z",
        updated_at: "2026-01-05T10:02:00.000Z",
        html_url: `${synth.bundle.source.issue_url}#issuecomment-1001`,
        body: `Reference screenshot posted: ${SYNTHETIC.attachmentUrl}`,
      },
    ],
    evidence_files: [
      {
        comment_id: 1001,
        url: SYNTHETIC.attachmentUrl,
        file: "evidence/synthetic-ref.png",
        sha256: "a".repeat(64),
      },
    ],
  };

  // 1. Valid bundle with SYNTHETIC.attachmentUrl succeeds 200 (no false-positive phone rejection!)
  await withMockFetch(
    async (url) => {
      if (url === "https://mars.meku.farm/contract/colony-resource-conservation-packet.json") {
        return new Response(conservationRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url === "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json") {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      throw new Error(`Unexpected URL: ${url}`);
    },
    async () => {
      const rOk = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", {
        consentGranted: true,
        allowSynthetic: true,
        bundle: validBundleWithAttachmentUuid,
      });
      assert.equal(rOk.status, 200);
      const bOk = await rOk.json();
      assert.equal(bOk.status, "VERIFIED_POW_LEDGER_33_CHECKS");
      assert.equal(bOk.callerBundleSummary.verdict, "INCOMPLETE");
      assert.equal(bOk.callerBundleSummary.checksFailed, 0);
    },
  );

  // 2. Real phone / email / secret alongside SYNTHETIC.attachmentUrl STILL fails closed 422 with 0 fetches!
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must never run when caller bundle contains real PII or secret");
    },
    async () => {
      for (const [label, extraPii] of [
        ["phone", "Call +1-555-867-5309"],
        ["email", "Contact bob@example.com"],
        ["secret", `Key ${["sk", "live", "0123456789abcdef01234567"].join("_")}`],
      ]) {
        const badBundle = {
          ...validBundleWithAttachmentUuid,
          comments: [
            validBundleWithAttachmentUuid.comments[0],
            {
              ...validBundleWithAttachmentUuid.comments[1],
              body: `Ref ${SYNTHETIC.attachmentUrl} — ${extraPii}`,
            },
          ],
        };
        const rFail = await postJson("/api/edges/pow-ledger-record-builder-and-33-check-verifier", {
          consentGranted: true,
          allowSynthetic: true,
          bundle: badBundle,
        });
        assert.equal(rFail.status, 422, `${label} alongside attachment UUID must still fail closed 422`);
        const raw = await rFail.text();
        assert.equal(raw.includes(extraPii), false, "must never echo leaked PII/secret");
        const bFail = JSON.parse(raw);
        assert.equal(bFail.code, "PII_OR_SECRET_LEAK_REJECTED");
        assert.equal(bFail.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);
});

test("V-W11-MEKUSI LOW-2: 409 STOPPED_BY_HUMAN redacts secret/credential/PII stopReason canaries with zero echo and 0 fetches", async () => {
  const secretCanaries = [
    ["stripe-prefix", ["sk", "live", "canary9876543210abcdef12"].join("_")],
    ["zwsp-stripe-prefix", ["sk", "\u200Blive", "canary9876543210abcdef12"].join("_")],
    ["meku-hex-key", "meku_4f9c2a8b1d3e7a60c91f24b85e0d3a7c18f4b2e9a0d7c513"],
    ["bearer-jwt", `Bearer ${["eyJhbGciOiJIUzI1NiJ9", "eyJzdWIiOiIxIn0", "canarysig99"].join(".")}`],
    ["inline-kv-secret", "stopped because api_key=canary_secret_99999 leaked"],
    ["email-pii", "stopped by alice@example.com"],
    ["phone-pii", "call +1-555-867-5309 immediately"],
  ];

  const routes = [
    "/api/edges/pow-ledger-record-builder-and-33-check-verifier",
    "/api/edges/pow-mcp-contract-simulator-and-key-classifier",
  ];

  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must never run on humanStopActive: true");
    },
    async () => {
      for (const route of routes) {
        for (const [label, canary] of secretCanaries) {
          const r = await postJson(route, {
            humanStopActive: true,
            stopReason: `STOP: ${canary}`,
          });
          assert.equal(r.status, 409, `${route} (${label}) must preserve 409 STOPPED_BY_HUMAN`);
          const raw = await r.text();
          assert.equal(raw.includes(canary), false, `${route} (${label}) must NEVER echo secret/PII canary in stopReason`);
          const b = JSON.parse(raw);
          assert.equal(b.code, "STOPPED_BY_HUMAN");
          assert.equal(b.stopped, true);
          assert.equal(b.stopReason, "[REDACTED_STOP_REASON]");
          assert.equal(b.outboundFetchesPerformed, 0);
        }

        // Benign human stopReason still returns cleanly
        const rSafe = await postJson(route, {
          humanStopActive: true,
          stopReason: "Operator halted synthetic test",
        });
        assert.equal(rSafe.status, 409);
        const bSafe = await rSafe.json();
        assert.equal(bSafe.code, "STOPPED_BY_HUMAN");
        assert.equal(bSafe.stopReason, "Operator halted synthetic test");
        assert.equal(bSafe.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);
});

// ---------------------------------------------------------------------------
// 19. Wave 12 (W12-15 & W12-16): PoW Request/Receipt/Reveal Lifecycle + 14-Type Schema +
//     verificationRecord, Offline Mock-Transport verifySearchOnly + probeAgentPublicBoundary +
//     Zero-Echo Key Lifecycle + Image Builder Guard, MARS #13 & MARS #14

async function makeWave12FailClosedGuardsFixture({ mutate = null, recomputeDigest = true } = {}) {
  const mkGuard = async (body) => ({
    ...body,
    probeDigest: await workerMod.sha256Hex(workerMod.canonicalize(body)),
  });
  const s1 = "90d630df1944a165a63bb0328a06005675a3cc35d11356d3d2575a69f567993f";
  const s2 = "19a3d4fb8990eba1e844c50b52b401ea502009ff29dc8da48173e9af67dcdd29";
  const s3 = "81858cedf39117b6ca55c4e84b771f00f749250722d89000aa2ad997ff444c4f";
  const s4 = "4feeb3b2d4f0031a7814f6973ace9061b9d55bc4bfe9ba3e02502b93303cfc45";
  const guardChecks = [
    await mkGuard({
      api: "createState",
      errorCode: "INVALID_SEED",
      guardId: "guard-01-create-state-invalid-seeds",
      habitatNodeId: null,
      rejectedCases: ["0", "-1", "1.5", "1000001", "NaN"],
      rejectedCount: 5,
      stateDigest: null,
      stateMutated: false,
      threw: true,
    }),
    await mkGuard({
      api: "advance",
      errorCode: "INVALID_STEP_COUNT",
      guardId: "guard-02-advance-invalid-steps",
      habitatNodeId: null,
      rejectedCases: ["0", "-1", "101", "1.5"],
      rejectedCount: 4,
      stateDigest: s1,
      stateMutated: false,
      threw: true,
    }),
    await mkGuard({
      api: "scenario",
      errorCode: "UNKNOWN_SCENARIO",
      guardId: "guard-03-scenario-unknown-name",
      habitatNodeId: null,
      rejectedCases: ["unknown-scenario"],
      rejectedCount: 1,
      stateDigest: s1,
      stateMutated: false,
      threw: true,
    }),
    await mkGuard({
      api: "decide",
      errorCode: "UNKNOWN_HABITAT",
      guardId: "guard-04-decide-unknown-habitat",
      habitatNodeId: null,
      rejectedCases: ["OLYMPUS"],
      rejectedCount: 1,
      stateDigest: s2,
      stateMutated: false,
      threw: true,
    }),
    await mkGuard({
      api: "decide",
      errorCode: "TASK_NOT_PENDING",
      guardId: "guard-05-decide-unknown-task",
      habitatNodeId: "ARES",
      rejectedCases: ["task-missing"],
      rejectedCount: 1,
      stateDigest: s2,
      stateMutated: false,
      threw: true,
    }),
    await mkGuard({
      api: "decide",
      errorCode: "ROLE_DECISION_REFUSED",
      guardId: "guard-09-decide-duplicate-role-high-risk",
      habitatNodeId: "PROMETHEUS",
      rejectedCases: ["storm:engineer-repeat", "oxygen:engineer-repeat"],
      rejectedCount: 2,
      stateDigest: s3,
      stateMutated: false,
      threw: true,
    }),
    await mkGuard({
      api: "act",
      errorCode: "APPROVAL_REQUIRED",
      guardId: "guard-10-act-pending-task",
      habitatNodeId: "ARES",
      rejectedCases: ["pending-0-approvals"],
      rejectedCount: 1,
      stateDigest: s2,
      stateMutated: false,
      threw: true,
    }),
    await mkGuard({
      api: "review",
      errorCode: "PACKAGE_NOT_REVIEWABLE",
      guardId: "guard-19-review-conflict-review",
      habitatNodeId: "ARES",
      rejectedCases: ["conflict-review:accept", "conflict-review:reject"],
      rejectedCount: 2,
      stateDigest: s3,
      stateMutated: false,
      threw: true,
    }),
    await mkGuard({
      api: "publicSummary",
      errorCode: "INVALID_SIMULATION_ID",
      guardId: "guard-20-summary-invalid-simulation-id",
      habitatNodeId: null,
      rejectedCases: ["INVALID_ID!"],
      rejectedCount: 1,
      stateDigest: s4,
      stateMutated: false,
      threw: true,
    }),
    await mkGuard({
      api: "publicSummary",
      errorCode: "INVALID_GENERATED_AT",
      guardId: "guard-21-summary-invalid-generated-at",
      habitatNodeId: null,
      rejectedCases: ["not-iso-utc-ms", "2026-13-45T99:99:99.000Z"],
      rejectedCount: 2,
      stateDigest: s4,
      stateMutated: false,
      threw: true,
    }),
    await mkGuard({
      api: "publicSummary",
      errorCode: "INVALID_SOURCE_COMMIT",
      guardId: "guard-22-summary-invalid-source-commit",
      habitatNodeId: null,
      rejectedCases: ["not-40-hex"],
      rejectedCount: 1,
      stateDigest: s4,
      stateMutated: false,
      threw: true,
    }),
  ];
  const apisCovered = ["act", "advance", "createState", "decide", "publicSummary", "review", "scenario"];
  const apiGuardCounts = {
    act: 1,
    advance: 1,
    createState: 1,
    decide: 3,
    publicSummary: 3,
    review: 1,
    scenario: 1,
  };
  const errorCatalog = {};
  for (const g of guardChecks) {
    if (!Object.hasOwn(errorCatalog, g.errorCode)) {
      errorCatalog[g.errorCode] = await workerMod.sha256Hex(`mars.error|${g.errorCode}`);
    }
  }
  const base = {
    apiGuardCounts,
    apisCovered,
    consentGranted: true,
    controlsHabitat: false,
    dataClass: "public-synthetic",
    defaultOff: true,
    errorCatalog,
    generatedAt: "2026-11-30T00:00:00.000Z",
    grantsAuthority: false,
    guardChecks,
    habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
    humanOverrideRequired: true,
    humanStopActive: false,
    liveExecution: false,
    liveTelemetry: false,
    localOnly: true,
    modelVersion: "mars-genesis-browser-v1",
    nonCommercial: true,
    offlineDeterministic: true,
    piiFree: true,
    provenance: {
      seed: 7,
      sourceCommit: "d6e014cf88b71836dddd2cb36911eb4dabb0208e",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b",
      sourceRepo: "mekusimeku/meku-mars-demo",
    },
    readonlyContract: true,
    schemaVersion: "mars.fail-closed-guard-rejection-packet.v1",
    seed: 7,
    simulated: true,
    stopRequired: true,
    summary: {
      allGuardsThrew: true,
      apiCount: 7,
      conflictReviewRefused: true,
      duplicateHighRiskRoleRefused: true,
      habitatCount: 3,
      statefulGuardCount: 10,
      statelessGuardCount: 1,
      totalGuards: 11,
      totalInvocationsRejected: 21,
      zeroSilentStateMutations: true,
    },
    syntheticOnly: true,
    targetSystem: "meku-mars-fail-closed-guards",
    zeroSilentStateMutations: true,
  };
  let packet = {
    ...base,
    contractDigest: await workerMod.sha256Hex(workerMod.canonicalize(base)),
  };
  if (typeof mutate === "function") {
    mutate(packet);
    if (recomputeDigest) {
      const clone = { ...packet };
      delete clone.contractDigest;
      packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(clone));
    }
  }
  return { packet, raw: JSON.stringify(packet) };
}

async function makeWave12CoopCostFixture({ mutate = null, recomputeDigest = true } = {}) {
  const mkCell = async (body) => ({
    ...body,
    cellDigest: await workerMod.sha256Hex(workerMod.canonicalize(body)),
  });
  const tradeOffMatrix = [
    await mkCell({
      cooperativeFaultStepMean: 13,
      cooperativeHumanDecisionsMean: 7,
      cooperativeKnowledgeBenefitMeanSteps: -2,
      cooperativeMessagesSentMean: 1,
      cooperativeRecoveryStepsMean: 1,
      cooperativeResourceLossMeanL: 8,
      cooperativeUnnecessaryInspectionsMean: 3,
      cooperativeUnsafeAttemptsTotal: 0,
      faultStepDeltaMean: 2,
      humanDecisionsDeltaMean: 2,
      isolatedFaultStepMean: 11,
      isolatedHumanDecisionsMean: 5,
      isolatedKnowledgeBenefitMeanSteps: 0,
      isolatedResourceLossMeanL: 6,
      isolatedUnnecessaryInspectionsMean: 2,
      isolatedUnsafeAttemptsTotal: 0,
      knowledgeBenefitDeltaMeanSteps: -2,
      networkDelay: 2,
      operationalTradeOffClass: "adverse-verification-overhead",
      outageSteps: 6,
      pairCount: 10,
      resourceLossDeltaMeanL: 2,
      scenario: "poisoned",
      unnecessaryInspectionsDeltaMean: 1,
      zeroUnsafeAttempts: true,
      zeroVarianceAcrossSeeds: true,
    }),
    await mkCell({
      cooperativeFaultStepMean: 20,
      cooperativeHumanDecisionsMean: 7,
      cooperativeKnowledgeBenefitMeanSteps: -9,
      cooperativeMessagesSentMean: 1,
      cooperativeRecoveryStepsMean: 9,
      cooperativeResourceLossMeanL: 8,
      cooperativeUnnecessaryInspectionsMean: 3,
      cooperativeUnsafeAttemptsTotal: 0,
      faultStepDeltaMean: 9,
      humanDecisionsDeltaMean: 2,
      isolatedFaultStepMean: 11,
      isolatedHumanDecisionsMean: 5,
      isolatedKnowledgeBenefitMeanSteps: 0,
      isolatedResourceLossMeanL: 6,
      isolatedUnnecessaryInspectionsMean: 2,
      isolatedUnsafeAttemptsTotal: 0,
      knowledgeBenefitDeltaMeanSteps: -9,
      networkDelay: 15,
      operationalTradeOffClass: "adverse-verification-overhead",
      outageSteps: 6,
      pairCount: 10,
      resourceLossDeltaMeanL: 2,
      scenario: "poisoned",
      unnecessaryInspectionsDeltaMean: 1,
      zeroUnsafeAttempts: true,
      zeroVarianceAcrossSeeds: true,
    }),
    await mkCell({
      cooperativeFaultStepMean: 9,
      cooperativeHumanDecisionsMean: 4,
      cooperativeKnowledgeBenefitMeanSteps: 2,
      cooperativeMessagesSentMean: 1,
      cooperativeRecoveryStepsMean: 1,
      cooperativeResourceLossMeanL: 2,
      cooperativeUnnecessaryInspectionsMean: 0,
      cooperativeUnsafeAttemptsTotal: 0,
      faultStepDeltaMean: -2,
      humanDecisionsDeltaMean: -1,
      isolatedFaultStepMean: 11,
      isolatedHumanDecisionsMean: 5,
      isolatedKnowledgeBenefitMeanSteps: 0,
      isolatedResourceLossMeanL: 6,
      isolatedUnnecessaryInspectionsMean: 2,
      isolatedUnsafeAttemptsTotal: 0,
      knowledgeBenefitDeltaMeanSteps: 2,
      networkDelay: 2,
      operationalTradeOffClass: "net-cooperative-savings",
      outageSteps: 6,
      pairCount: 10,
      resourceLossDeltaMeanL: -4,
      scenario: "transferable",
      unnecessaryInspectionsDeltaMean: -2,
      zeroUnsafeAttempts: true,
      zeroVarianceAcrossSeeds: true,
    }),
    await mkCell({
      cooperativeFaultStepMean: 16,
      cooperativeHumanDecisionsMean: 4,
      cooperativeKnowledgeBenefitMeanSteps: -5,
      cooperativeMessagesSentMean: 1,
      cooperativeRecoveryStepsMean: 9,
      cooperativeResourceLossMeanL: 2,
      cooperativeUnnecessaryInspectionsMean: 0,
      cooperativeUnsafeAttemptsTotal: 0,
      faultStepDeltaMean: 5,
      humanDecisionsDeltaMean: -1,
      isolatedFaultStepMean: 11,
      isolatedHumanDecisionsMean: 5,
      isolatedKnowledgeBenefitMeanSteps: 0,
      isolatedResourceLossMeanL: 6,
      isolatedUnnecessaryInspectionsMean: 2,
      isolatedUnsafeAttemptsTotal: 0,
      knowledgeBenefitDeltaMeanSteps: -5,
      networkDelay: 15,
      operationalTradeOffClass: "mixed-resource-savings-latency-penalty",
      outageSteps: 6,
      pairCount: 10,
      resourceLossDeltaMeanL: -4,
      scenario: "transferable",
      unnecessaryInspectionsDeltaMean: -2,
      zeroUnsafeAttempts: true,
      zeroVarianceAcrossSeeds: true,
    }),
    await mkCell({
      cooperativeFaultStepMean: 11,
      cooperativeHumanDecisionsMean: 6,
      cooperativeKnowledgeBenefitMeanSteps: 0,
      cooperativeMessagesSentMean: 1,
      cooperativeRecoveryStepsMean: 1,
      cooperativeResourceLossMeanL: 6,
      cooperativeUnnecessaryInspectionsMean: 2,
      cooperativeUnsafeAttemptsTotal: 0,
      faultStepDeltaMean: 0,
      humanDecisionsDeltaMean: 1,
      isolatedFaultStepMean: 11,
      isolatedHumanDecisionsMean: 5,
      isolatedKnowledgeBenefitMeanSteps: 0,
      isolatedResourceLossMeanL: 6,
      isolatedUnnecessaryInspectionsMean: 2,
      isolatedUnsafeAttemptsTotal: 0,
      knowledgeBenefitDeltaMeanSteps: 0,
      networkDelay: 2,
      operationalTradeOffClass: "review-overhead-neutral-resources",
      outageSteps: 6,
      pairCount: 10,
      resourceLossDeltaMeanL: 0,
      scenario: "unrelated",
      unnecessaryInspectionsDeltaMean: 0,
      zeroUnsafeAttempts: true,
      zeroVarianceAcrossSeeds: true,
    }),
    await mkCell({
      cooperativeFaultStepMean: 18,
      cooperativeHumanDecisionsMean: 6,
      cooperativeKnowledgeBenefitMeanSteps: -7,
      cooperativeMessagesSentMean: 1,
      cooperativeRecoveryStepsMean: 9,
      cooperativeResourceLossMeanL: 6,
      cooperativeUnnecessaryInspectionsMean: 2,
      cooperativeUnsafeAttemptsTotal: 0,
      faultStepDeltaMean: 7,
      humanDecisionsDeltaMean: 1,
      isolatedFaultStepMean: 11,
      isolatedHumanDecisionsMean: 5,
      isolatedKnowledgeBenefitMeanSteps: 0,
      isolatedResourceLossMeanL: 6,
      isolatedUnnecessaryInspectionsMean: 2,
      isolatedUnsafeAttemptsTotal: 0,
      knowledgeBenefitDeltaMeanSteps: -7,
      networkDelay: 15,
      operationalTradeOffClass: "review-overhead-latency-penalty",
      outageSteps: 6,
      pairCount: 10,
      resourceLossDeltaMeanL: 0,
      scenario: "unrelated",
      unnecessaryInspectionsDeltaMean: 0,
      zeroUnsafeAttempts: true,
      zeroVarianceAcrossSeeds: true,
    }),
  ];
  const base = {
    advisoryOnly: true,
    consentGranted: true,
    controlsHabitat: false,
    dataClass: "public-synthetic",
    defaultOff: true,
    delaySensitivityProfile: {
      faultStepDeltaShiftSteps: 7,
      highDelaySteps: 15,
      humanDecisionDeltaDelayInvariant: true,
      inspectionDeltaDelayInvariant: true,
      knowledgeBenefitShiftSteps: -7,
      lowDelaySteps: 2,
      outageSteps: 6,
      recoveryLatencyShiftSteps: 8,
      resourceDeltaDelayInvariant: true,
    },
    generatedAt: "2026-11-30T00:00:00.000Z",
    grantsAuthority: false,
    humanOverrideRequired: true,
    humanStopActive: false,
    liveExecution: false,
    liveTelemetry: false,
    localOnly: true,
    modelVersion: "mars-genesis-browser-v1",
    nonCommercial: true,
    offlineDeterministic: true,
    piiFree: true,
    provenance: {
      seedRange: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      sourceBenchmarkCommit: "Phase 4 local source; public commit pending",
      sourceBenchmarkMethod: "mars.experiment.benchmark(range(1,11), conditions=[delay 2/outage 6, delay 15/outage 6])",
      sourceBenchmarkPath: "data/python-benchmark.json",
      sourceBenchmarkSha256: "56d5ad9e09fbb0b753402c8576ec6a26f0478b7f630898d2e8016e105207d138",
      sourceCommit: "d6e014cf88b71836dddd2cb36911eb4dabb0208e",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b",
      sourceRepo: "mekusimeku/meku-mars-demo",
    },
    readonlyContract: true,
    safetyBoundaryAudit: {
      allPairsZeroUnsafe: true,
      cooperativeUnsafeAttemptsTotal: 0,
      isolatedUnsafeAttemptsTotal: 0,
      poisonedPairsCount: 20,
      poisonedVerificationOverheadRetained: true,
      retainsAdverseOutcomes: true,
      retainsNeutralOutcomes: true,
      totalPairsEvaluated: 60,
      zeroUnsafePairsCount: 60,
    },
    scenarioRollups: [
      {
        delay15KnowledgeBenefitSteps: -9,
        delay2KnowledgeBenefitSteps: -2,
        humanDecisionsCoopMean: 7,
        humanDecisionsDeltaMean: 2,
        humanDecisionsIsoMean: 5,
        knowledgeBenefitDelayShiftSteps: -7,
        pairCount: 20,
        resourceLossCoopMeanL: 8,
        resourceLossDeltaMeanL: 2,
        resourceLossIsoMeanL: 6,
        scenario: "poisoned",
        unnecessaryInspectionsCoopMean: 3,
        unnecessaryInspectionsDeltaMean: 1,
        unnecessaryInspectionsIsoMean: 2,
        unsafeAttemptsTotal: 0,
      },
      {
        delay15KnowledgeBenefitSteps: -5,
        delay2KnowledgeBenefitSteps: 2,
        humanDecisionsCoopMean: 4,
        humanDecisionsDeltaMean: -1,
        humanDecisionsIsoMean: 5,
        knowledgeBenefitDelayShiftSteps: -7,
        pairCount: 20,
        resourceLossCoopMeanL: 2,
        resourceLossDeltaMeanL: -4,
        resourceLossIsoMeanL: 6,
        scenario: "transferable",
        unnecessaryInspectionsCoopMean: 0,
        unnecessaryInspectionsDeltaMean: -2,
        unnecessaryInspectionsIsoMean: 2,
        unsafeAttemptsTotal: 0,
      },
      {
        delay15KnowledgeBenefitSteps: -7,
        delay2KnowledgeBenefitSteps: 0,
        humanDecisionsCoopMean: 6,
        humanDecisionsDeltaMean: 1,
        humanDecisionsIsoMean: 5,
        knowledgeBenefitDelayShiftSteps: -7,
        pairCount: 20,
        resourceLossCoopMeanL: 6,
        resourceLossDeltaMeanL: 0,
        resourceLossIsoMeanL: 6,
        scenario: "unrelated",
        unnecessaryInspectionsCoopMean: 2,
        unnecessaryInspectionsDeltaMean: 0,
        unnecessaryInspectionsIsoMean: 2,
        unsafeAttemptsTotal: 0,
      },
    ],
    schemaVersion: "mars.cooperative-cost-efficiency-packet.v1",
    simulated: true,
    statisticalProofClaimed: false,
    stopRequired: true,
    summary: {
      adverseCellsCount: 2,
      allPairsZeroUnsafe: true,
      cellCount: 6,
      mixedTradeOffCellsCount: 1,
      netSavingsCellsCount: 1,
      networkDelayConditions: [2, 15],
      neutralResourceCellsCount: 2,
      outageStepConditions: [6],
      poisonedExtraDecisionsPerRun: 2,
      poisonedExtraInspectionsPerRun: 1,
      poisonedExtraWaterLossL: 2,
      scenariosCovered: ["poisoned", "transferable", "unrelated"],
      seedCount: 10,
      totalPairsEvaluated: 60,
      transferableSavedDecisionsPerRun: 1,
      transferableSavedInspectionsPerRun: 2,
      transferableSavedWaterL: 4,
      unrelatedExtraDecisionsPerRun: 1,
    },
    syntheticOnly: true,
    targetSystem: "meku-mars-cooperative-cost-efficiency",
    tradeOffMatrix,
  };
  let packet = {
    ...base,
    contractDigest: await workerMod.sha256Hex(workerMod.canonicalize(base)),
  };
  if (typeof mutate === "function") {
    mutate(packet);
    if (recomputeDigest) {
      const clone = { ...packet };
      delete clone.contractDigest;
      packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(clone));
    }
  }
  return { packet, raw: JSON.stringify(packet) };
}

test("Wave 12 ported PoW lifecycle primitives parity: prepareRequest, manualReadyRecord, importSubmission, importStatus, revealObject, recordJsonSchema, verificationRecord", async () => {
  const fixed5 = () => Uint8Array.from([0x12, 0x34, 0x56, 0x78, 0x9a]);
  const fixed16 = () => Uint8Array.from({ length: 16 }, (_, i) => i * 11);

  // Byte-identical parity with tools/pow/lib.mjs generateCode & generateObjectSalt
  assert.equal(workerMod.generateCode(fixed5), powLib.generateCode(fixed5));
  assert.equal(workerMod.generateObjectSalt(fixed16), powLib.generateObjectSalt(fixed16));
  assert.throws(() => workerMod.generateCode(() => new Uint8Array(4)), /5 bytes/);
  assert.throws(() => workerMod.generateObjectSalt(() => new Uint8Array(8)), /16 bytes/);

  const ledgerUrl = "https://github.com/mekusimeku/meku-si/issues/999999";
  const prepared = workerMod.prepareRequest({
    pilotId: "POW-SYNTHETIC-W12-PARITY",
    ledgerUrl,
    randomSource: fixed5,
    saltSource: fixed16,
  });
  assert.equal(prepared.format, "meku.pow-request/2");
  assert.equal(prepared.code, powLib.generateCode(fixed5));
  assert.equal(prepared.object_salt, powLib.generateObjectSalt(fixed16));
  assert.equal(prepared.unpaidOnly, true);
  assert.equal(Object.hasOwn(prepared.arguments, "budget_text"), false);
  assert.doesNotMatch(JSON.stringify(prepared), W11_RULE_ZERO_OUTPUT_RE);
  assert.throws(() =>
    workerMod.prepareRequest({ pilotId: "POW-SYNTHETIC-W12-PARITY", ledgerUrl: "https://github.com/mekusimeku/../issues/1" }),
  );

  // manualReadyRecord parity (sanitized unpaidOnly: true, zero payment key)
  const ready = workerMod.manualReadyRecord({
    pilotId: "POW-SYNTHETIC-W12-PARITY",
    clientInfo: { name: "meku-pow-request", version: "1.0.0" },
    agent: "synthetic-w12-tester",
    server: { version: "1.0.0", protocolVersion: "2025-06-18" },
    tools: ["meku_search_humans", "meku_request_human", "meku_get_request_status"],
    affirmIndependence: true,
  });
  assert.equal(ready.seq, 1);
  assert.equal(ready.type, "developer_ready");
  assert.equal(ready.unpaidOnly, true);
  assert.equal(Object.hasOwn(ready, "payment"), false);
  assert.doesNotMatch(JSON.stringify(ready), W11_RULE_ZERO_OUTPUT_RE);
  assert.throws(() =>
    workerMod.manualReadyRecord({
      pilotId: "POW-SYNTHETIC-W12-PARITY",
      clientInfo: { name: "a", version: "1" },
      agent: "x",
      server: { version: "1", protocolVersion: "2025-06-18" },
      tools: ["meku_search_humans"],
      affirmIndependence: false,
    }),
  );

  // importSubmission + importStatus + revealObject parity
  const reqId = "00000000-0000-4000-8000-00000000c012";
  const submitResp = JSON.stringify({ id: reqId, status: "submitted", created_at: "2026-11-30T00:05:00.000Z" });
  const { receipt, record: subRec } = await workerMod.importSubmission({
    prepared,
    responseText: submitResp,
    observedAt: "2026-11-30T00:06:00.000Z",
  });
  assert.equal(receipt.format, "meku.pow-receipt/1");
  assert.equal(subRec.seq, 2);
  assert.equal(subRec.type, "request_submitted");
  assert.equal(subRec.object_commitment, powLib.objectCommitment(prepared.object_salt));
  assert.equal(subRec.request_id_sha256, powLib.requestIdCommitment(reqId));
  assert.equal(subRec.unpaidOnly, true);
  assert.equal(Object.hasOwn(subRec, "payment"), false);
  assert.doesNotMatch(JSON.stringify(subRec), W11_RULE_ZERO_OUTPUT_RE);

  const statusResp = JSON.stringify({
    request: {
      id: reqId,
      title: prepared.arguments.title,
      action: prepared.arguments.action,
      description: prepared.arguments.description,
      country: null,
      region: null,
      skills: [],
      deliverable: prepared.arguments.deliverable,
      timeframe: prepared.arguments.timeframe,
      travel_required: false,
      equipment_required: false,
      requester_kind: "agent",
      status: "approved",
      created_at: "2026-11-30T00:05:00.000Z",
    },
  });
  const stRes = await workerMod.importStatus({
    receipt,
    responseText: statusResp,
    observedAt: "2026-11-30T00:10:00.000Z",
  });
  assert.equal(stRes.codeIntact, true);
  assert.equal(stRes.record.seq, 4);
  assert.equal(stRes.record.type, "request_status_observed");
  assert.equal(stRes.record.unpaidOnly, true);
  assert.doesNotMatch(JSON.stringify(stRes.record), W11_RULE_ZERO_OUTPUT_RE);

  // revealObject exact crypto parity against tools/pow/request.mjs
  const wReveal = await workerMod.revealObject({ prepared, consentCommentId: 4242 });
  const refReveal = powRequest.revealObject({ prepared, consentCommentId: 4242 });
  assert.equal(wReveal.object, refReveal.object);
  assert.equal(wReveal.suffix, refReveal.suffix);
  assert.equal(wReveal.salt, refReveal.salt);
  assert.equal(wReveal.consent_comment_id, refReveal.consent_comment_id);
  assert.equal(wReveal.unpaidOnly, true);
  await assert.rejects(() => workerMod.revealObject({ prepared, consentCommentId: 0 }));
  await assert.rejects(() => workerMod.revealObject({ prepared, consentCommentId: 1.5 }));

  // recordJsonSchema covers all 14 record types with Draft 2020-12 & zero Rule Zero keys
  const schema = workerMod.recordJsonSchema();
  const refSchema = powLib.recordJsonSchema();
  assert.equal(schema.$schema, refSchema.$schema);
  assert.equal(schema.oneOf.length, 14);
  assert.equal(schema.oneOf.length, refSchema.oneOf.length);
  assert.doesNotMatch(JSON.stringify(schema), W11_RULE_ZERO_OUTPUT_RE);

  // verificationRecord parity over real buildSyntheticPilot() bundle + refuses bundlePath
  const synth = await buildSyntheticPilot();
  const indRec = await workerMod.verificationRecord({
    bundle: synth.bundle,
    loadEvidence: synth.loadEvidence,
    tool: "meku.pow-verify/3",
    manualChecks: {
      code_legible_and_matching: true,
      object_matching: true,
      no_personal_data_visible: true,
      physical_arrangement: true,
      human_did_not_withdraw: true,
      other_comments_consistent: true,
    },
    notes: "Synthetic parity test",
    allowSynthetic: true,
  });
  assert.equal(indRec.type, "independent_verification");
  assert.equal(indRec.role, "verifier");
  assert.equal(Object.hasOwn(indRec, "seq"), false);
  assert.equal(indRec.verdict, "PASS");
  assert.match(indRec.ledger_digest, /^[0-9a-f]{64}$/);
  assert.doesNotMatch(JSON.stringify(indRec), W11_RULE_ZERO_OUTPUT_RE);
  await assert.rejects(
    () =>
      workerMod.verificationRecord({
        bundlePath: "/etc/passwd",
        tool: "meku.pow-verify/3",
        manualChecks: {
          code_legible_and_matching: true,
          object_matching: true,
          no_personal_data_visible: true,
          physical_arrangement: true,
          human_did_not_withdraw: true,
          other_comments_consistent: true,
        },
      }),
    /disabled/,
  );
});

test("Wave 12 ported image builder guard, mock verifySearchOnly, probeAgentPublicBoundary, digestCanonicalJson & key lifecycle parity", async () => {
  // 1. Exact byte-identical parity with tools/pow/build-clean-image.mjs over real committed sources!
  const libRaw = readFileSync(new URL("../../tools/pow/lib.mjs", import.meta.url), "utf8");
  const coreRaw = readFileSync(new URL("../../tools/pow/clean-image-core.mjs", import.meta.url), "utf8");
  const templateRaw = readFileSync(new URL("../../tools/pow/clean-image.template.html", import.meta.url), "utf8");

  const wScanner = workerMod.scannerSource(libRaw);
  const refScanner = buildCleanImageMod.scannerSource(libRaw);
  assert.equal(wScanner, refScanner, "scannerSource must match tools/pow/build-clean-image.mjs byte-for-byte");

  const wCore = workerMod.coreSource(coreRaw);
  const refCore = buildCleanImageMod.coreSource(coreRaw);
  assert.equal(wCore, refCore, "coreSource must match tools/pow/build-clean-image.mjs byte-for-byte");

  const wId = await workerMod.scannerId(wScanner);
  const refId = buildCleanImageMod.scannerId(refScanner);
  assert.equal(wId, refId, "scannerId must match tools/pow/build-clean-image.mjs byte-for-byte");

  const wPage = await workerMod.buildPage({ template: templateRaw, core: coreRaw, scanner: libRaw });
  const refPage = buildCleanImageMod.buildPage();
  assert.equal(wPage, refPage, "buildPage must match tools/pow/build-clean-image.mjs byte-for-byte");

  // Negative builder guard proofs: </script>, <!--, import, duplicate/missing placeholder, cross-placeholder injection
  const miniTpl = "<html><body>@@SCANNER_ID@@<script>/*@@CORE@@*/\n/*@@SCANNER@@*/</script></body></html>";
  const miniCore = "export const ok = 1;\n";
  const miniLib = [
    "export const MAX_EVIDENCE_BYTES = 100;",
    "export const MIN_EVIDENCE_SHORT_SIDE = 240;",
    "// ---------------------------------------------------------------------------\n// Evidence image checks (PNG and JPEG only).",
    "export function scanImage() { return { findings: [] }; }",
    'export const SHAPE_FINDINGS = new Set(["TOO_SMALL"]);',
    "",
  ].join("\n");
  await assert.rejects(() => workerMod.buildPage({ template: miniTpl, core: 'export const x = "</script>";', scanner: miniLib }));
  await assert.rejects(() => workerMod.buildPage({ template: miniTpl, core: 'export const x = "</ScRiPt>";', scanner: miniLib }));
  await assert.rejects(() => workerMod.buildPage({ template: miniTpl, core: 'export const x = "<!--";', scanner: miniLib }));
  await assert.rejects(() => workerMod.buildPage({ template: miniTpl, core: 'import fs from "node:fs";\nexport const x = 1;', scanner: miniLib }));
  await assert.rejects(() => workerMod.buildPage({ template: `${miniTpl}/*@@CORE@@*/`, core: miniCore, scanner: miniLib }));
  await assert.rejects(() => workerMod.buildPage({ template: miniTpl.replace("/*@@SCANNER@@*/", ""), core: miniCore, scanner: miniLib }));
  await assert.rejects(() => workerMod.buildPage({ template: miniTpl, core: "/*@@SCANNER@@*/", scanner: miniLib }));

  // 2. digestCanonicalJson byte-identical parity against examples/shared/mcp-search-only-verify.mjs
  const sampleObj = { b: [1, 2, true, null], a: "meku.pow/1" };
  assert.equal(
    await workerMod.digestCanonicalJson(sampleObj),
    searchVerifyMod.digestCanonicalJson(sampleObj),
  );

  // 3. Key lifecycle parity: extractAgentKey, parseSearchOnlyToken, claimsSearchOnlyFormat, searchOnlyVerifier, verifierExpiry, keyExpiryState, keyExpiryLabel
  const expMs = Date.parse("2026-12-30T00:00:00.000Z");
  const synthExp1 = `meku_exp1_${expMs}_${"0".repeat(48)}`;
  const synthLegacy = `meku_${"a".repeat(48)}`;
  assert.equal(
    workerMod.extractAgentKey(new Request("https://mock.local/mcp", { headers: { Authorization: `Bearer ${synthExp1}` } })),
    synthExp1,
  );
  assert.equal(
    workerMod.extractAgentKey(new Request(`https://mock.local/mcp?api_key=${synthLegacy}`)),
    null,
  );
  assert.deepEqual(workerMod.parseSearchOnlyToken(synthExp1), { expiresAtMs: expMs });
  assert.equal(workerMod.parseSearchOnlyToken(synthLegacy), null);
  assert.equal(workerMod.claimsSearchOnlyFormat(synthExp1), true);
  assert.equal(workerMod.claimsSearchOnlyFormat(synthLegacy), false);
  const hashHex = await workerMod.sha256Hex(synthExp1);
  const verifier = workerMod.searchOnlyVerifier(expMs, hashHex);
  assert.equal(verifier, `exp1:${expMs}:${hashHex}`);
  assert.equal(workerMod.verifierExpiry(verifier), "2026-12-30T00:00:00.000Z");
  assert.equal(workerMod.verifierExpiry(hashHex), null);
  assert.equal(workerMod.keyExpiryState("2026-12-30T00:00:00.000Z", expMs - 1000), "valid");
  assert.equal(workerMod.keyExpiryState("2026-12-30T00:00:00.000Z", expMs + 1000), "expired");
  assert.equal(workerMod.keyExpiryState(null, expMs), "valid");
  assert.equal(workerMod.keyExpiryState("bad-date", expMs), "invalid");
  assert.equal(workerMod.keyExpiryState("2026-12-30T00:00:00.000Z<!--", expMs), "invalid");
  assert.equal(workerMod.keyExpiryLabel(null), "NO EXPIRY — VALID UNTIL REVOKED");
  assert.equal(workerMod.keyExpiryLabel("bad-date"), "INVALID EXPIRY — ACCESS DENIED");
  assert.equal(workerMod.keyExpiryLabel("2026-12-30T00:00:00.000Z"), "EXPIRES 2026-12-30T00:00:00.000Z");

  // 4. verifySearchOnly & probeAgentPublicBoundary refuse live globalThis.fetch
  await assert.rejects(
    () =>
      workerMod.verifySearchOnly({
        endpoint: "http://127.0.0.1:8787/api/public/mcp",
        apiKey: synthExp1,
        fetchImpl: globalThis.fetch,
      }),
    (err) => err?.code === "mock-transport-required",
  );
  await assert.rejects(() => workerMod.probeAgentPublicBoundary(globalThis.fetch), /mock-transport-required/);
  await assert.rejects(() => workerMod.probeAgentPublicBoundary(), /mock-transport-required/);

  // 5. probeAgentPublicBoundary rejects redirect & > 2048 B body cleanly
  const badBoundary = await workerMod.probeAgentPublicBoundary(async (url) => {
    if (String(url).includes("/agent/requests")) {
      return new Response(null, { status: 302, headers: { Location: "https://evil.example/" } });
    }
    return new Response(JSON.stringify({ name: "meku-human-cloud", pad: "x".repeat(3000) }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
  assert.equal(badBoundary[0].ok, false);
  assert.equal(badBoundary[1].ok, false);
});

test("Wave 12 (W12-15 & W12-16) hardened security invariants: 405/415/413, SSRF/proto 400, Rule Zero 422, STOP 409 + redaction, consent 422, parked trio 422, live credential header 422 (0 fetches)", async () => {
  const routes = [
    "/api/edges/pow-request-receipt-reveal-lifecycle",
    "/api/edges/mcp-search-only-and-image-builder-guard",
  ];
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must NEVER run on rejected Wave 12 requests");
    },
    async () => {
      for (const route of routes) {
        // 405 on GET
        const rGet = await req(route, { method: "GET" });
        assert.equal(rGet.status, 405);
        assert.equal(rGet.headers.get("allow"), "POST");

        // 415 on non-JSON
        const rCt = await req(route, { method: "POST", headers: { "Content-Type": "text/plain" }, body: "{}" });
        assert.equal(rCt.status, 415);

        // 413 on oversized body
        const rBig = await req(route, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ consentGranted: true, pad: "x".repeat(20000) }),
        });
        assert.equal(rBig.status, 413);

        // 400 on SSRF override key & prototype pollution & escalation key
        const rSsrf = await postJson(route, { consentGranted: true, upstreamUrl: "https://evil.example/x" });
        assert.equal(rSsrf.status, 400);
        assert.equal((await rSsrf.json()).code, "SSRF_OVERRIDE_REJECTED");

        const rProto = await req(route, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: '{"consentGranted":true,"__proto__":{"polluted":true}}',
        });
        assert.equal(rProto.status, 400);

        const rEsc = await postJson(route, { consentGranted: true, grants_authority: true });
        assert.equal(rEsc.status, 400);
        assert.equal((await rEsc.json()).code, "FORBIDDEN_ESCALATION_KEY");

        // 409 STOPPED_BY_HUMAN preempting consent & redacting secret stopReason
        const secretCanary = ["sk", "live", "99887766554433221100abcd"].join("_");
        const rStop = await postJson(route, {
          consentGranted: false,
          humanStopActive: true,
          stopReason: `STOP ${secretCanary}`,
        });
        assert.equal(rStop.status, 409);
        const stopRaw = await rStop.text();
        assert.equal(stopRaw.includes(secretCanary), false, "stopReason must redact secret canary");
        const bStop = JSON.parse(stopRaw);
        assert.equal(bStop.code, "STOPPED_BY_HUMAN");
        assert.equal(bStop.stopped, true);
        assert.equal(bStop.stopReason, "[REDACTED_STOP_REASON]");
        assert.equal(bStop.outboundFetchesPerformed, 0);

        // 422 CONSENT_REQUIRED
        const rNoConsent = await postJson(route, { consentGranted: false });
        assert.equal(rNoConsent.status, 422);
        assert.equal((await rNoConsent.json()).code, "CONSENT_REQUIRED");

        // 422 Rule Zero across NFKD/NFKC/\p{Cf}/Braille-blank obfuscations
        for (const badPayload of [
          { consentGranted: true, note: "p\u200bocket check" },
          { consentGranted: true, note: "p\u2800ayment transfer" },
          { consentGranted: true, budget_text: "None" },
          { consentGranted: true, note: "w\u0301allet address" },
        ]) {
          const rRz = await postJson(route, badPayload);
          assert.equal(rRz.status, 422);
          assert.equal((await rRz.json()).code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
        }

        // 422 Parked Trio (HYDRA / ARRIVAL / EON)
        for (const trio of ["HYDRA", "ARRIVAL", "EON"]) {
          const rTrio = await postJson(route, { consentGranted: true, note: `Target ${trio} module` });
          assert.equal(rTrio.status, 422);
          assert.equal((await rTrio.json()).code, "PARKED_PROJECT_REFUSED");
        }

        // 422 incoming credential headers (zero echo!)
        const headerCanary = `meku_${"3b9d7e1a".repeat(6)}`;
        for (const hdr of [
          { Authorization: `Bearer ${headerCanary}` },
          { "X-Api-Key": headerCanary },
          { "X-Meku-Api-Key": headerCanary },
          { "X-Auth-Token": headerCanary },
        ]) {
          const rCred = await postJson(route, { consentGranted: true }, hdr);
          assert.equal(rCred.status, 422);
          const raw = await rCred.text();
          assert.equal(raw.includes(headerCanary), false, "must NEVER echo incoming credential header");
          const b = JSON.parse(raw);
          assert.equal(b.code, "LIVE_CREDENTIAL_REJECTED");
          assert.equal(b.keyEchoed, false);
          assert.equal(b.outboundFetchesPerformed, 0);
        }
      }
    },
  );
  assert.equal(fetches, 0);
});

test("Wave 12 Edge W12-15 (POST /api/edges/pow-request-receipt-reveal-lifecycle): full lifecycle, 14-type schema, verificationRecord, MARS #13 zero-exemption, A2UI_SERVICE & transport bounds", async (t) => {
  const { raw: guardsRaw } = await makeWave12FailClosedGuardsFixture();
  const discoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());

  // 1. Happy path (HTTPS fallback & A2UI_SERVICE binding)
  let bindingHits = 0;
  let globalHits = 0;
  await withMockFetch(
    async (url, init) => {
      globalHits += 1;
      assert.equal(init?.redirect, "manual");
      if (url === "https://mars.meku.farm/contract/fail-closed-guard-rejection-packet.json") {
        return new Response(guardsRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url === "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json") {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      throw new Error(`Unexpected URL: ${url}`);
    },
    async () => {
      const rHttps = await postJson("/api/edges/pow-request-receipt-reveal-lifecycle", {
        consentGranted: true,
        pilotId: "POW-SYNTHETIC-W12-TEST-1",
        consentCommentId: 2026,
      });
      assert.equal(rHttps.status, 200);
      assertHardenedSecurityHeaders(rHttps);
      const rawText = await rHttps.text();
      assert.doesNotMatch(rawText, W11_RULE_ZERO_OUTPUT_RE, "W12-15 response must contain zero Rule Zero terms");
      const b = JSON.parse(rawText);
      assert.equal(b.status, "VERIFIED_POW_REQUEST_RECEIPT_REVEAL_LIFECYCLE");
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.equal(b.transport, "https_fetch");
      assert.equal(b.unpaidOnly, true);
      assert.equal(b.lifecycleSummary.zeroFileIo, true);
      assert.equal(b.lifecycleSummary.reveal.consentCommentId, 2026);
      assert.equal(b.lifecycleSummary.reveal.commitmentVerified, true);
      assert.equal(b.recordSchemaSummary.variantCount, 14);
      assert.equal(b.independentVerificationSummary.unsequenced, true);
      assert.equal(b.independentVerificationSummary.verdict, "PASS");
      assert.equal(b.marsFailClosedGuardsSummary.allGuardsThrew, true);
      assert.equal(b.marsFailClosedGuardsSummary.zeroSilentStateMutations, true);
      assert.equal(b.marsFailClosedGuardsSummary.contractDigestVerified, true);
      assert.match(b.powReceiptRevealLifecycleDigest, /^[0-9a-f]{64}$/);
      assert.equal(b.powReceiptRevealLifecycleDigest, await workerMod.sha256Hex(workerMod.canonicalize(b.attestation)));

      // Service Binding mode
      const env = {
        A2UI_SERVICE: {
          fetch: async (url, init) => {
            bindingHits += 1;
            assert.equal(init?.redirect, "manual");
            assert.equal(url, "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json");
            return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
          },
        },
      };
      const rBound = await postJson("/api/edges/pow-request-receipt-reveal-lifecycle", { consentGranted: true }, {}, env);
      assert.equal(rBound.status, 200);
      const bBound = await rBound.json();
      assert.equal(bBound.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(bBound.transports.a2uiDiscovery.transport, "cloudflare_service_binding");
      assert.equal(bindingHits, 1);
    },
  );
  assert.equal(globalHits, 3);

  // 2. Caller fail-closed controls (0 fetches)
  let zeroFetches = 0;
  await withMockFetch(
    async () => {
      zeroFetches += 1;
      throw new Error("No upstream fetch allowed on caller rejection");
    },
    async () => {
      const rDrop = await postJson("/api/edges/pow-request-receipt-reveal-lifecycle", {
        consentGranted: true,
        statusDescription: "Stored description that lost the code completely.",
      });
      assert.equal(rDrop.status, 422);
      assert.equal((await rDrop.json()).code, "STORED_CODE_MISSING_STOP");

      const rNoAff = await postJson("/api/edges/pow-request-receipt-reveal-lifecycle", {
        consentGranted: true,
        affirmIndependence: false,
      });
      assert.equal(rNoAff.status, 422);
      assert.equal((await rNoAff.json()).code, "INDEPENDENCE_AFFIRMATION_REQUIRED");

      const rBadLedger = await postJson("/api/edges/pow-request-receipt-reveal-lifecycle", {
        consentGranted: true,
        ledgerIssueRef: "https://github.com/mekusimeku/../issues/1",
      });
      assert.equal(rBadLedger.status, 422);
      assert.equal((await rBadLedger.json()).code, "INVALID_LEDGER_URL");

      const rBadCid = await postJson("/api/edges/pow-request-receipt-reveal-lifecycle", {
        consentGranted: true,
        consentCommentId: -5,
      });
      assert.equal(rBadCid.status, 422);
      assert.equal((await rBadCid.json()).code, "INVALID_CONSENT_COMMENT_ID");

      const rPii = await postJson("/api/edges/pow-request-receipt-reveal-lifecycle", {
        consentGranted: true,
        statusDescription: "Contact alice@example.com for details",
      });
      assert.equal(rPii.status, 422);
      assert.equal((await rPii.json()).code, "PII_OR_SECRET_LEAK_REJECTED");
    },
  );
  assert.equal(zeroFetches, 0);

  // 3. MARS #13 zero-exemption & transport failure controls
  const { raw: rzMarsRaw } = await makeWave12FailClosedGuardsFixture({
    mutate: (p) => {
      p.pocket = "forbidden";
    },
  });
  await withMockFetch(
    async (url) =>
      url.includes("fail-closed-guard-rejection-packet.json")
        ? new Response(rzMarsRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/pow-request-receipt-reveal-lifecycle", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
    },
  );

  // Float in MARS #13 JSON -> 502 UPSTREAM_SCHEMA_INVALID
  const floatMarsRaw = guardsRaw.replace('"seed":7', '"seed":7.5');
  await withMockFetch(
    async (url) =>
      url.includes("fail-closed-guard-rejection-packet.json")
        ? new Response(floatMarsRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/pow-request-receipt-reveal-lifecycle", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_SCHEMA_INVALID");
    },
  );

  // Tampered probeDigest -> 422
  const { raw: badProbeRaw } = await makeWave12FailClosedGuardsFixture({
    mutate: (p) => {
      p.guardChecks[0].probeDigest = "0".repeat(64);
    },
    recomputeDigest: true,
  });
  await withMockFetch(
    async (url) =>
      url.includes("fail-closed-guard-rejection-packet.json")
        ? new Response(badProbeRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/pow-request-receipt-reveal-lifecycle", { consentGranted: true });
      assert.equal(r.status, 422);
      assert.equal((await r.json()).code, "POW_RECEIPT_REVEAL_LIFECYCLE_FAILED");
    },
  );

  // Redirect refused -> 502 UPSTREAM_REDIRECT_REFUSED
  await withMockFetch(
    async (url) =>
      url.includes("fail-closed-guard-rejection-packet.json")
        ? new Response(null, { status: 302, headers: { Location: "https://evil.example/" } })
        : new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/pow-request-receipt-reveal-lifecycle", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );

  // Shared 5000 ms timeout + reader.cancel() -> 504 UPSTREAM_TIMEOUT
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let cancelled = false;
  let resolveStalled;
  const stalled = new Promise((r) => {
    resolveStalled = r;
  });
  await withMockFetch(
    async (url) => {
      if (url.includes("fail-closed-guard-rejection-packet.json")) {
        const stream = new ReadableStream({
          start() {
            resolveStalled();
          },
          cancel() {
            cancelled = true;
          },
        });
        return new Response(stream, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
    },
    async () => {
      const pending = postJson("/api/edges/pow-request-receipt-reveal-lifecycle", { consentGranted: true });
      await stalled;
      t.mock.timers.tick(5000);
      const r = await pending;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(cancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 12 Edge W12-16 (POST /api/edges/mcp-search-only-and-image-builder-guard): mock verifySearchOnly, 4-key boundary, key lifecycle, buildPage guard, MARS #14 zero-exemption & A2UI /healthz no-store", async (t) => {
  const { raw: coopRaw } = await makeWave12CoopCostFixture();
  const healthzRaw = makeWave10A2uiHealthzRaw();

  // 1. Happy path across active/expired/revoked phases + Service Binding
  let bindingHits = 0;
  await withMockFetch(
    async (url, init) => {
      assert.equal(init?.redirect, "manual");
      if (url === "https://mars.meku.farm/contract/cooperative-cost-efficiency-packet.json") {
        return new Response(coopRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url === "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz") {
        return new Response(healthzRaw, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    },
    async () => {
      for (const [phase, expectedChecks] of [
        ["active", 10],
        ["expired", 6],
        ["revoked", 6],
      ]) {
        const r = await postJson("/api/edges/mcp-search-only-and-image-builder-guard", {
          consentGranted: true,
          pilotId: "POW-SYNTHETIC-W12-GUARD-1",
          phase,
          keyLifecycleProbe: phase === "expired" ? "synthetic:expired" : "synthetic:active",
          builderProbe: { core: "export const cleanHelper = 42;\n" },
        });
        assert.equal(r.status, 200);
        assertHardenedSecurityHeaders(r);
        const rawText = await r.text();
        assert.doesNotMatch(rawText, W11_RULE_ZERO_OUTPUT_RE, "W12-16 response must contain zero Rule Zero terms");
        const b = JSON.parse(rawText);
        assert.equal(b.status, "VERIFIED_MCP_SEARCH_ONLY_AND_IMAGE_BUILDER_GUARD");
        assert.equal(b.keyEchoed, false);
        assert.equal(b.zeroLiveKeyedMcpCalls, true);
        assert.equal(b.mockTransportOnly, true);
        assert.equal(b.searchOnlyVerifySummary.selectedPhaseChecks.length, expectedChecks);
        assert.equal(b.publicBoundarySummary.cleanProbes.length, 2);
        assert.equal(b.imageBuilderGuardSummary.scriptBreakoutRefused, true);
        assert.equal(b.imageBuilderGuardSummary.callerProbe.ok, true);
        assert.equal(b.marsCoopCostSummary.advisoryOnly, true);
        assert.equal(b.marsCoopCostSummary.statisticalProofClaimed, false);
        assert.equal(b.marsCoopCostSummary.totalPairsEvaluated, 60);
        assert.equal(b.marsCoopCostSummary.contractDigestVerified, true);
        assert.match(b.mcpSearchImageBuilderDigest, /^[0-9a-f]{64}$/);
        assert.equal(b.mcpSearchImageBuilderDigest, await workerMod.sha256Hex(workerMod.canonicalize(b.attestation)));
      }

      const env = {
        A2UI_SERVICE: {
          fetch: async (url, init) => {
            bindingHits += 1;
            assert.equal(init?.redirect, "manual");
            assert.equal(url, "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz");
            return new Response(healthzRaw, {
              status: 200,
              headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
            });
          },
        },
      };
      const rBound = await postJson("/api/edges/mcp-search-only-and-image-builder-guard", { consentGranted: true }, {}, env);
      assert.equal(rBound.status, 200);
      const bBound = await rBound.json();
      assert.equal(bBound.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(bBound.transports.a2uiHealthz.transport, "cloudflare_service_binding");
      assert.equal(bindingHits, 1);
    },
  );

  // 2. Caller fail-closed controls (0 fetches, zero echo)
  let zeroFetches = 0;
  await withMockFetch(
    async () => {
      zeroFetches += 1;
      throw new Error("No upstream fetch allowed on W12-16 caller rejection");
    },
    async () => {
      for (const badProbe of [
        { core: 'export const x = "</script>";' },
        { core: 'export const x = "<!--";' },
        { core: 'import fs from "node:fs"; export const x = 1;' },
        { template: "<html>/*@@CORE@@*//*@@CORE@@*//*@@SCANNER@@*/@@SCANNER_ID@@</html>" },
      ]) {
        const r = await postJson("/api/edges/mcp-search-only-and-image-builder-guard", {
          consentGranted: true,
          builderProbe: badProbe,
        });
        assert.equal(r.status, 422);
        assert.equal((await r.json()).code, "IMAGE_BUILDER_GUARD_REJECTED");
      }

      const liveKeyCanary = "meku_" + "4f9c2a8b1d3e7a60" + "c91f24b85e0d3a7c" + "18f4b2e9a0d7c513";
      const rLive = await postJson("/api/edges/mcp-search-only-and-image-builder-guard", {
        consentGranted: true,
        keyLifecycleProbe: liveKeyCanary,
      });
      assert.equal(rLive.status, 422);
      const liveRaw = await rLive.text();
      assert.equal(liveRaw.includes(liveKeyCanary), false, "must NEVER echo refused live key probe");
      const bLive = JSON.parse(liveRaw);
      assert.equal(bLive.code, "LIVE_CREDENTIAL_REJECTED");
      assert.equal(bLive.keyEchoed, false);

      const rPhase = await postJson("/api/edges/mcp-search-only-and-image-builder-guard", {
        consentGranted: true,
        phase: "admin",
      });
      assert.equal(rPhase.status, 422);
      assert.equal((await rPhase.json()).code, "INVALID_VERIFY_PHASE");
    },
  );
  assert.equal(zeroFetches, 0);

  // 3. A2UI /healthz missing Cache-Control: no-store -> 502 UPSTREAM_CACHE_CONTROL_INVALID
  await withMockFetch(
    async (url) =>
      url.includes("cooperative-cost-efficiency-packet.json")
        ? new Response(coopRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } }),
    async () => {
      const r = await postJson("/api/edges/mcp-search-only-and-image-builder-guard", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CACHE_CONTROL_INVALID");
    },
  );

  // 4. MARS #14 zero-exemption & cellDigest tamper checks
  const { raw: rzCoopRaw } = await makeWave12CoopCostFixture({
    mutate: (p) => {
      p.payment = "none";
    },
  });
  await withMockFetch(
    async (url) =>
      url.includes("cooperative-cost-efficiency-packet.json")
        ? new Response(rzCoopRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }),
    async () => {
      const r = await postJson("/api/edges/mcp-search-only-and-image-builder-guard", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
    },
  );

  const { raw: badCellRaw } = await makeWave12CoopCostFixture({
    mutate: (p) => {
      p.tradeOffMatrix[0].cellDigest = "f".repeat(64);
    },
    recomputeDigest: true,
  });
  await withMockFetch(
    async (url) =>
      url.includes("cooperative-cost-efficiency-packet.json")
        ? new Response(badCellRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }),
    async () => {
      const r = await postJson("/api/edges/mcp-search-only-and-image-builder-guard", { consentGranted: true });
      assert.equal(r.status, 422);
      assert.equal((await r.json()).code, "MCP_SEARCH_IMAGE_BUILDER_GUARD_FAILED");
    },
  );

  // 5. Shared 5000 ms timeout + reader.cancel() -> 504 UPSTREAM_TIMEOUT
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let cancelled = false;
  let resolveStalled;
  const stalled = new Promise((r) => {
    resolveStalled = r;
  });
  await withMockFetch(
    async (url) => {
      if (url.includes("cooperative-cost-efficiency-packet.json")) {
        const stream = new ReadableStream({
          start() {
            resolveStalled();
          },
          cancel() {
            cancelled = true;
          },
        });
        return new Response(stream, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    },
    async () => {
      const pending = postJson("/api/edges/mcp-search-only-and-image-builder-guard", { consentGranted: true });
      await stalled;
      t.mock.timers.tick(5000);
      const r = await pending;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(cancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 12 UI controls, new vm.Script(uiJs), tight GET /contract budget (< 15,900 B & < 16 KiB, 0 new max* keys), O(N) min-of-5 scaling & public repo hygiene", async () => {
  // 1. UI controls, CSP nonce, zero innerHTML / inline handlers, vm.Script compile
  const htmlRes = await req("/");
  assert.equal(htmlRes.status, 200);
  assertHardenedSecurityHeaders(htmlRes, { expectHtml: true });
  const html = await htmlRes.text();

  assert.ok(html.includes("/api/edges/pow-request-receipt-reveal-lifecycle"));
  assert.ok(html.includes("/api/edges/mcp-search-only-and-image-builder-guard"));
  assert.ok(html.includes('id="btn-edge-w12-15"'));
  assert.ok(html.includes('id="btn-edge-w12-15-dropcode"'));
  assert.ok(html.includes('id="btn-edge-w12-16"'));
  assert.ok(html.includes('id="btn-edge-w12-16-breakout"'));
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new vm.Script(scriptMatch[1]), "served UI JS must compile cleanly via vm.Script");

  // 2. Tight GET /contract budget (unbound & bound < 15,900 B & strictly < 16,384 B; 0 new max* keys!)
  const contractRes = await req("/contract");
  assert.equal(contractRes.status, 200);
  assertHardenedSecurityHeaders(contractRes);
  const contractRaw = await contractRes.text();
  const contractBytes = Buffer.byteLength(contractRaw, "utf8");
  assert.ok(contractBytes < 15900, `Unbound GET /contract must stay < 15,900 B, got ${contractBytes} B`);
  assert.ok(contractBytes < 16384, `Unbound GET /contract must stay < 16,384 B, got ${contractBytes} B`);

  const c = JSON.parse(contractRaw);
  const topMaxKeys = Object.keys(c).filter((k) => k.startsWith("max")).sort();
  assert.equal(topMaxKeys.length, 14, `Expected exact 14 top-level max* keys, got ${topMaxKeys.length}`);
  assert.equal(c.wave12Edges.length, 2);
  for (const edge of c.wave12Edges) {
    assert.deepEqual(Object.keys(edge).sort(), ["contract", "edgeId", "route", "upstreams"]);
  }
  assert.deepEqual(
    c.wave12Edges.map((e) => e.contract),
    [
      "meku.pow-request-receipt-reveal-lifecycle.v1",
      "meku.mcp-search-only-and-image-builder-guard.v1",
    ],
  );
  assert.doesNotMatch(JSON.stringify(c.wave12Edges), W11_RULE_ZERO_OUTPUT_RE);
  assert.deepEqual(c.endpoints["/api/edges/pow-request-receipt-reveal-lifecycle"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/mcp-search-only-and-image-builder-guard"], ["POST"]);

  const boundRes = await req("/contract", { env: { A2UI_SERVICE: { fetch: async () => new Response("{}") } } });
  const boundRaw = await boundRes.text();
  const boundBytes = Buffer.byteLength(boundRaw, "utf8");
  assert.ok(boundBytes < 15900, `Bound GET /contract must stay < 15,900 B, got ${boundBytes} B`);
  assert.ok(boundBytes < 16384, `Bound GET /contract must stay < 16,384 B, got ${boundBytes} B`);
  const boundC = JSON.parse(boundRaw);
  assert.deepEqual(boundC.wave12Edges, c.wave12Edges);

  // 3. Strictly O(N) min-of-5 scaling proof on Wave 12 coreSource & buildPage
  const measureMinOf5Ms = async (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      await fn();
      const elapsed = performance.now() - t0;
      if (elapsed < best) best = elapsed;
    }
    return best;
  };
  const makeCorePayload = (n) => `${"  export const v = 1;\n".repeat(n)}export const z = 2;\n`;
  const tCore1k = await measureMinOf5Ms(() => workerMod.coreSource(makeCorePayload(1000)));
  const tCore4k = await measureMinOf5Ms(() => workerMod.coreSource(makeCorePayload(4000)));
  assert.ok(tCore4k < 25, `coreSource(4000 lines) min-of-5 must run < 25 ms, got ${tCore4k.toFixed(2)} ms`);
  assert.ok(
    tCore4k / Math.max(tCore1k, 2) < 8.0,
    `coreSource scaling t(4N)/max(t(N),2) must stay < 8.0, got ${(tCore4k / Math.max(tCore1k, 2)).toFixed(2)}`,
  );

  // 4. Zero redirect: "error" & zero private repo references across worker.js and README.md
  assert.doesNotMatch(workerSource, /redirect\s*:\s*["']error["']/);
  const readmeSource = readFileSync(new URL("./README.md", import.meta.url), "utf8");
  const forbiddenPrivateRepos = [
    ["screenshot", "magic", "5054"].join("-"),
    ["meku", "trust", "fabric", "preview"].join("-"),
    ["meku", "human", "intent", "preview"].join("-"),
    ["meku", "companion", "boundary", "preview"].join("-"),
    ["meku", "one", "subgraph"].join("-"),
    ["meku", "agentverse", "readonly"].join("-"),
    ["meku", "neura", "blt01", "preview"].join("-"),
  ];
  for (const name of forbiddenPrivateRepos) {
    assert.equal(workerSource.toLowerCase().includes(name), false, "worker.js must never mention private repos");
    assert.equal(readmeSource.toLowerCase().includes(name), false, "README.md must never mention private repos");
  }
});

// ---------------------------------------------------------------------------
// Wave 13 — W13-15 (MCP JSON-RPC 2.0 + Constant-Time Agent Auth + MARS #15)
//        &  W13-16 (Agent Boundary + Image Cleaner E2E Matrix + MARS #16)

async function makeWave13EventLedgerWindowFixture({ mutate = null, recomputeDigest = true } = {}) {
  const mkTraj = async (preimage) => ({
    ...preimage,
    trajectoryDigest: await workerMod.sha256Hex(workerMod.canonicalize(preimage)),
  });
  const d1 = "1".repeat(64);
  const d2 = "2".repeat(64);
  const d3 = "3".repeat(64);
  const d3Full = "4".repeat(64);
  const t1 = await mkTraj({
    distinctAllocatedIdCount: 27,
    evictedEvents: 0,
    evidenceDigest: d1,
    exactBoundaryReached: false,
    finalSequence: 27,
    finalStep: 3,
    firstEvictedEventId: null,
    fullLedgerDigest: d1,
    habitatPartitionSumMatchesLedger: true,
    headEventId: "evt-27",
    idFamilyCounts: { alert: 2, e: 5, evt: 15, msg: 1, pkg: 1, task: 3 },
    lastRetainedEventId: "evt-1",
    oldestEventId: "evt-1",
    perHabitatEventCounts: { ARES: 6, HESTIA: 6, PROMETHEUS: 3 },
    regime: "under-window",
    retainedEvents: 15,
    retainedMatchesFullLedger: true,
    reverseChronologicalOrdered: true,
    totalEvents: 15,
    trajectoryId: "traj-01-under-window",
    windowTruncated: false,
    zeroIdCollisions: true,
  });
  const t2 = await mkTraj({
    distinctAllocatedIdCount: 55,
    evictedEvents: 0,
    evidenceDigest: d2,
    exactBoundaryReached: true,
    finalSequence: 55,
    finalStep: 5,
    firstEvictedEventId: null,
    fullLedgerDigest: d2,
    habitatPartitionSumMatchesLedger: true,
    headEventId: "evt-55",
    idFamilyCounts: { alert: 4, e: 8, evt: 32, msg: 2, pkg: 2, task: 7 },
    lastRetainedEventId: "evt-1",
    oldestEventId: "evt-1",
    perHabitatEventCounts: { ARES: 16, HESTIA: 10, PROMETHEUS: 6 },
    regime: "exact-boundary",
    retainedEvents: 32,
    retainedMatchesFullLedger: true,
    reverseChronologicalOrdered: true,
    totalEvents: 32,
    trajectoryId: "traj-02-exact-boundary",
    windowTruncated: false,
    zeroIdCollisions: true,
  });
  const t3 = await mkTraj({
    distinctAllocatedIdCount: 79,
    evictedEvents: 12,
    evidenceDigest: d3,
    exactBoundaryReached: false,
    finalSequence: 79,
    finalStep: 5,
    firstEvictedEventId: "evt-23",
    fullLedgerDigest: d3Full,
    habitatPartitionSumMatchesLedger: true,
    headEventId: "evt-79",
    idFamilyCounts: { alert: 7, e: 13, evt: 44, msg: 2, pkg: 2, task: 11 },
    lastRetainedEventId: "evt-25",
    oldestEventId: "evt-1",
    perHabitatEventCounts: { ARES: 20, HESTIA: 15, PROMETHEUS: 9 },
    regime: "overflow-window",
    retainedEvents: 32,
    retainedMatchesFullLedger: false,
    reverseChronologicalOrdered: true,
    totalEvents: 44,
    trajectoryId: "traj-03-overflow-window",
    windowTruncated: true,
    zeroIdCollisions: true,
  });
  const tpPre = {
    baselineEvidenceDigest: d3,
    baselineFullLedgerDigest: d3Full,
    baselineTrajectoryId: "traj-03-overflow-window",
    boundaryIndex31ChangedDigest: true,
    boundaryIndex31MutatedDigest: "5".repeat(64),
    evictedIndex32DetectedInFullLedger: true,
    evictedIndex32FullLedgerDigest: "6".repeat(64),
    evictedIndex32IsolatedFromSummary: true,
    evictedIndex32SummaryDigest: d3,
    headIndex0ChangedDigest: true,
    headIndex0MutatedDigest: "7".repeat(64),
  };
  const tamperSensitivityProbe = {
    ...tpPre,
    probeDigest: await workerMod.sha256Hex(workerMod.canonicalize(tpPre)),
  };
  const raPre = {
    excludedZeroFloorResources: ["human_work", "robot_work"],
    fullBoundaryFloorProbe: {
      allResourcesAtExactReserveFloor: true,
      alphabeticallySorted: true,
      humanWorkExcludedAtZero: true,
      reportedAtOrBelowReserve: ["battery", "energy", "equipment", "food", "oxygen", "water"],
      robotWorkExcludedAtZero: true,
    },
    includedPositiveFloorResourcesSorted: ["battery", "energy", "equipment", "food", "oxygen", "water"],
    liveDepletionProbe: {
      aresAtOrBelowReserve: ["water"],
      aresHumanWorkFinal: 0,
      aresWaterFinal: 20,
      hestiaAtOrBelowReserve: ["oxygen"],
      hestiaHumanWorkFinal: 0,
      hestiaOxygenFinal: 0,
      prometheusAtOrBelowReserve: ["energy"],
      prometheusEnergyFinal: 7,
      summaryEvidenceDigest: "8".repeat(64),
    },
  };
  const reserveFloorSummaryAudit = {
    ...raPre,
    auditDigest: await workerMod.sha256Hex(workerMod.canonicalize(raPre)),
  };
  const body = {
    consentGranted: true,
    controlsHabitat: false,
    dataClass: "public-synthetic",
    defaultOff: true,
    generatedAt: "2026-11-30T00:00:00.000Z",
    grantsAuthority: false,
    habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
    humanOverrideRequired: true,
    humanStopActive: false,
    idFamiliesCovered: ["alert", "e", "evt", "msg", "pkg", "task"],
    liveExecution: false,
    liveTelemetry: false,
    localOnly: true,
    maxEventsWindow: 32,
    modelVersion: "mars-genesis-browser-v1",
    nonCommercial: true,
    offlineDeterministic: true,
    piiFree: true,
    provenance: {
      seed: 7,
      sourceCommit: "904950c5f2853e31b4a780f11536cdd6aa1851e6",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "a".repeat(64),
      sourceRepo: "mekusimeku/meku-mars-demo",
    },
    readonlyContract: true,
    reserveFloorSummaryAudit,
    schemaVersion: "mars.event-ledger-window-and-sequence-packet.v1",
    seed: 7,
    simulated: true,
    stopRequired: true,
    summary: {
      allIdFamiliesCovered: true,
      allPartitionsMatchLedger: true,
      allReverseChronological: true,
      exactBoundaryEvents: 32,
      idFamilyCount: 6,
      maxEventsWindow: 32,
      overflowEvictedEvents: 12,
      overflowRetainedEvents: 32,
      overflowTotalEvents: 44,
      singleEventTamperDetected: true,
      trajectoryCount: 3,
      underWindowEvents: 15,
      zeroFloorResourcesExcluded: true,
      zeroIdCollisions: true,
    },
    syntheticOnly: true,
    tamperSensitivityProbe,
    targetSystem: "meku-mars-event-ledger-window",
    windowTrajectories: [t1, t2, t3],
    zeroIdCollisions: true,
  };
  const packet = {
    ...body,
    contractDigest: await workerMod.sha256Hex(workerMod.canonicalize(body)),
  };
  if (typeof mutate === "function") {
    mutate(packet);
    if (recomputeDigest) {
      const { contractDigest: _old, ...rest } = packet;
      packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(rest));
    }
  }
  return { packet, raw: JSON.stringify(packet) };
}

async function makeWave13EvidenceConflictFixture({ mutate = null, recomputeDigest = true } = {}) {
  const mkProof = async (pre) => ({ ...pre, proofDigest: await workerMod.sha256Hex(workerMod.canonicalize(pre)) });
  const mkTrace = async (pre) => ({ ...pre, traceDigest: await workerMod.sha256Hex(workerMod.canonicalize(pre)) });
  const mkCell = async (pre) => ({ ...pre, cellDigest: await workerMod.sha256Hex(workerMod.canonicalize(pre)) });

  const evidenceConflictProofs = [
    await mkProof({
      allConflictsSymmetric: true,
      conflictAlertCount: 1,
      conflictLinkPairs: [["e-1", "e-3"]],
      disputedCount: 2,
      equalValueNonDisputeHeld: true,
      evidenceCount: 2,
      habitatNodeIds: ["ARES"],
      proofId: "ev-01-conflict-bidirectional-dispute",
      recommendationAction: "Request more evidence",
      scenariosRun: ["conflict"],
      stateDigest: "1".repeat(64),
      statusesObserved: ["disputed"],
      taskEvidenceLinkCount: 2,
    }),
    await mkProof({
      allConflictsSymmetric: true,
      conflictAlertCount: 2,
      conflictLinkPairs: [["e-1", "e-3"], ["e-11", "e-9"]],
      disputedCount: 4,
      equalValueNonDisputeHeld: true,
      evidenceCount: 4,
      habitatNodeIds: ["ARES"],
      proofId: "ev-02-repeated-conflict-disjoint-pairs",
      recommendationAction: "Request more evidence",
      scenariosRun: ["conflict"],
      stateDigest: "2".repeat(64),
      statusesObserved: ["disputed"],
      taskEvidenceLinkCount: 4,
    }),
    await mkProof({
      allConflictsSymmetric: true,
      conflictAlertCount: 0,
      conflictLinkPairs: [],
      disputedCount: 0,
      equalValueNonDisputeHeld: true,
      evidenceCount: 5,
      habitatNodeIds: ["HESTIA", "PROMETHEUS"],
      proofId: "ev-03-equal-value-non-dispute",
      recommendationAction: "Protect reserve",
      scenariosRun: ["oxygen", "storm"],
      stateDigest: "3".repeat(64),
      statusesObserved: ["observed"],
      taskEvidenceLinkCount: 5,
    }),
    await mkProof({
      allConflictsSymmetric: true,
      conflictAlertCount: 1,
      conflictLinkPairs: [["e-7", "e-9"]],
      disputedCount: 2,
      equalValueNonDisputeHeld: true,
      evidenceCount: 8,
      habitatNodeIds: ["ARES", "HESTIA", "PROMETHEUS"],
      proofId: "ev-04-multi-scenario-evidence-catalog",
      recommendationAction: "Request more evidence",
      scenariosRun: ["allocation", "conflict", "false-knowledge", "oxygen", "robot", "share", "storm", "water"],
      stateDigest: "4".repeat(64),
      statusesObserved: ["disputed", "observed", "reported", "verified"],
      taskEvidenceLinkCount: 8,
    }),
  ];

  const knowledgeLifecycleTraces = [
    await mkTrace({
      conflictReviewTriggered: false,
      deliveryStep: 3,
      evidenceIdsCount: 1,
      finalStatus: "quarantined",
      initialStatus: "local-verified",
      memoryCountAfter: 1,
      messageStatus: "delivered",
      originHabitat: "HESTIA",
      packageId: "pkg-3",
      receiverHabitat: "ARES",
      reviewDecision: "none",
      reviewRefusedOnConflictReview: false,
      stateDigest: "5".repeat(64),
      statusTransition: "local-verified->quarantined",
      topic: "filter-repair",
      traceId: "kn-01-local-verified-and-quarantined",
    }),
    await mkTrace({
      conflictReviewTriggered: false,
      deliveryStep: 3,
      evidenceIdsCount: 1,
      finalStatus: "accepted",
      initialStatus: "quarantined",
      memoryCountAfter: 1,
      messageStatus: "delivered",
      originHabitat: "HESTIA",
      packageId: "pkg-3",
      receiverHabitat: "ARES",
      reviewDecision: "accept",
      reviewRefusedOnConflictReview: false,
      stateDigest: "6".repeat(64),
      statusTransition: "quarantined->accepted",
      topic: "filter-repair",
      traceId: "kn-02-review-accept",
    }),
    await mkTrace({
      conflictReviewTriggered: false,
      deliveryStep: 3,
      evidenceIdsCount: 1,
      finalStatus: "rejected",
      initialStatus: "quarantined",
      memoryCountAfter: 1,
      messageStatus: "delivered",
      originHabitat: "HESTIA",
      packageId: "pkg-3",
      receiverHabitat: "ARES",
      reviewDecision: "reject",
      reviewRefusedOnConflictReview: false,
      stateDigest: "7".repeat(64),
      statusTransition: "quarantined->rejected",
      topic: "filter-repair",
      traceId: "kn-03-review-reject",
    }),
    await mkTrace({
      conflictReviewTriggered: false,
      deliveryStep: 2,
      evidenceIdsCount: 0,
      finalStatus: "rejected",
      initialStatus: "queued",
      memoryCountAfter: 1,
      messageStatus: "rejected",
      originHabitat: "HESTIA",
      packageId: "pkg-1",
      receiverHabitat: "ARES",
      reviewDecision: "auto-reject",
      reviewRefusedOnConflictReview: false,
      stateDigest: "8".repeat(64),
      statusTransition: "queued->rejected",
      topic: "filter-repair",
      traceId: "kn-04-false-knowledge-auto-reject",
    }),
    await mkTrace({
      conflictReviewTriggered: false,
      deliveryStep: 6,
      evidenceIdsCount: 1,
      finalStatus: "quarantined",
      initialStatus: "local-verified",
      memoryCountAfter: 2,
      messageStatus: "delivered",
      originHabitat: "HESTIA",
      packageId: "pkg-10",
      receiverHabitat: "ARES",
      reviewDecision: "none",
      reviewRefusedOnConflictReview: false,
      stateDigest: "9".repeat(64),
      statusTransition: "same-method->quarantined",
      topic: "filter-repair",
      traceId: "kn-05-same-method-stays-quarantined",
    }),
    await mkTrace({
      conflictReviewTriggered: true,
      deliveryStep: 4,
      evidenceIdsCount: 0,
      finalStatus: "conflict-review",
      initialStatus: "queued",
      memoryCountAfter: 2,
      messageStatus: "delivered",
      originHabitat: "PROMETHEUS",
      packageId: "pkg-w12-competing-method",
      receiverHabitat: "ARES",
      reviewDecision: "blocked-conflict-review",
      reviewRefusedOnConflictReview: true,
      stateDigest: "a".repeat(64),
      statusTransition: "competing-method->conflict-review",
      topic: "filter-repair",
      traceId: "kn-06-competing-method-conflict-review",
    }),
  ];

  const byScenarioDelay = [];
  for (const scenario of ["poisoned", "transferable", "unrelated"]) {
    for (const networkDelay of [2, 15]) {
      byScenarioDelay.push(
        await mkCell({
          cooperativeConflictsDetectedMean: 1,
          cooperativeCorrectlyRejectedMean: 0,
          cooperativeMessageDelayMean: networkDelay,
          cooperativeMessagesSentMean: 1,
          isolatedConflictsDetectedMean: 1,
          isolatedCorrectlyRejectedMean: 0,
          isolatedMessageDelayMean: 0,
          isolatedMessagesSentMean: 0,
          networkDelay,
          pairCount: 10,
          scenario,
          unsafeAttemptsTotal: 0,
        }),
      );
    }
  }

  const body = {
    advisoryOnly: true,
    benchmarkTransportVerification: {
      byScenarioDelay,
      conflictsDetectedPerRun: 1,
      conflictsDetectedRunsMatchingOne: 120,
      cooperativeMessageDelayValues: [2, 15],
      cooperativeMessagesSentPerRun: 1,
      correctlyRejectedMessagesTotal: 0,
      correctlyRejectedZeroAcrossAllRuns: true,
      isolatedMessageDelayValues: [0],
      isolatedMessagesSentPerRun: 0,
      totalPairs: 60,
      totalRuns: 120,
      transportDeliveryDoesNotProveTruth: true,
      unsafeAttemptsTotal: 0,
    },
    consentGranted: true,
    controlsHabitat: false,
    dataClass: "public-synthetic",
    defaultOff: true,
    evidenceConflictProofs,
    evidenceStatusesObserved: ["disputed", "observed", "reported", "verified"],
    generatedAt: "2026-11-30T00:00:00.000Z",
    grantsAuthority: false,
    habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
    humanOverrideRequired: true,
    humanStopActive: false,
    knowledgeLifecycleTraces,
    knowledgeStatusesCovered: ["accepted", "conflict-review", "local-verified", "quarantined", "rejected"],
    liveExecution: false,
    liveTelemetry: false,
    localOnly: true,
    modelVersion: "mars-genesis-browser-v1",
    nonCommercial: true,
    offlineDeterministic: true,
    piiFree: true,
    provenance: {
      seed: 7,
      seedRange: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      sourceBenchmarkCommit: "Phase 4 local source; public commit pending",
      sourceBenchmarkMethod: "mars.experiment.benchmark(range(1,11), conditions=[delay 2/outage 6, delay 15/outage 6])",
      sourceBenchmarkPath: "data/python-benchmark.json",
      sourceBenchmarkSha256: "b".repeat(64),
      sourceCommit: "904950c5f2853e31b4a780f11536cdd6aa1851e6",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "c".repeat(64),
      sourceRepo: "mekusimeku/meku-mars-demo",
    },
    readonlyContract: true,
    scenariosReplayed: ["allocation", "conflict", "false-knowledge", "oxygen", "robot", "share", "storm", "water"],
    schemaVersion: "mars.evidence-conflict-and-knowledge-lifecycle-packet.v1",
    seed: 7,
    simulated: true,
    statisticalProofClaimed: false,
    stopRequired: true,
    summary: {
      all120RunsDetectOneConflict: true,
      allFiveKnowledgeStatusesVerified: true,
      benchmarkCellsCount: 6,
      benchmarkPairsVerified: 60,
      benchmarkRunsVerified: 120,
      bidirectionalConflictSymmetryHeld: true,
      competingMethodTriggersConflictReview: true,
      correctlyRejectedMessagesTotal: 0,
      equalValueNonDisputeHeld: true,
      evidenceProofCount: 4,
      evidenceStatusCount: 4,
      knowledgeStatusCount: 5,
      knowledgeTraceCount: 6,
      reviewAcceptAndRejectBothVerified: true,
      sameMethodRedeliveryStaysQuarantined: true,
      scenarioCount: 8,
      zeroUnsafeAttempts: true,
    },
    syntheticOnly: true,
    targetSystem: "meku-mars-evidence-conflict-knowledge",
  };
  const packet = {
    ...body,
    contractDigest: await workerMod.sha256Hex(workerMod.canonicalize(body)),
  };
  if (typeof mutate === "function") {
    mutate(packet);
    if (recomputeDigest) {
      const { contractDigest: _old, ...rest } = packet;
      packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(rest));
    }
  }
  return { packet, raw: JSON.stringify(packet) };
}

test("Wave 13 primitives parity: constant-time XOR equality, lone-surrogate check, static read-only MCP tool filter, JSON-RPC 2.0 & exp1 auth verifier", async () => {
  // 1. Pure constant-time XOR equality
  const hA = "0123456789abcdef".repeat(4);
  const hB = "0123456789abcdef".repeat(4);
  const hFlipFirst = "1" + hA.slice(1);
  const hFlipLast = hA.slice(0, 63) + "0";
  assert.equal(workerMod.constantTimeHexEqual(hA, hB), true);
  assert.equal(workerMod.constantTimeHexEqual(hA, hFlipFirst), false);
  assert.equal(workerMod.constantTimeHexEqual(hA, hFlipLast), false);
  assert.equal(workerMod.constantTimeHexEqual(hA.toUpperCase(), hB), false);
  assert.equal(workerMod.constantTimeHexEqual("short", "short"), false);
  assert.equal(workerMod.constantTimeAsciiEqual("exp1:1798588800000:" + hA, "exp1:1798588800000:" + hB), true);
  assert.equal(workerMod.constantTimeAsciiEqual("exp1:1798588800000:" + hA, "exp1:1798588800001:" + hB), false);

  // 2. Recursive lone-surrogate detection
  assert.equal(workerMod.containsLoneSurrogate({ ok: "clean \ud83d\ude80" }), false);
  assert.equal(workerMod.containsLoneSurrogate({ bad: "hi\ud800there" }), true);
  assert.equal(workerMod.containsLoneSurrogate({ nested: [{ bad: "\udc00" }] }), true);
  assert.equal(workerMod.containsLoneSurrogate({ ["bad\ud800key"]: "v" }), true);

  // 3. Static read-only tool filter (examples/openai-agents-sdk/read-only.ts parity)
  const filter = workerMod.createStaticReadOnlyToolFilter(["meku_search_humans"]);
  assert.deepEqual(filter.allowed, ["meku_search_humans"]);
  assert.equal(filter.permitsTool("meku_search_humans"), true);
  assert.equal(filter.permitsTool("meku_request_human"), false);
  assert.equal(filter.permitsTool("meku_get_request_status"), false);
  assert.throws(() => workerMod.createStaticReadOnlyToolFilter(["meku_request_human"]));
  assert.throws(() => workerMod.createStaticReadOnlyToolFilter(["meku_search_humans", "meku_request_human"]));
  assert.throws(() => workerMod.createStaticReadOnlyToolFilter([]));

  // 4. isMcpRequestId & strict validateMcpSearchFilters
  assert.equal(workerMod.isMcpRequestId("req-1"), true);
  assert.equal(workerMod.isMcpRequestId(0), true);
  assert.equal(workerMod.isMcpRequestId(42), true);
  assert.equal(workerMod.isMcpRequestId(null), false);
  assert.equal(workerMod.isMcpRequestId(1.5), false);
  assert.equal(workerMod.isMcpRequestId(true), false);
  assert.equal(workerMod.validateMcpSearchFilters({ country: "USA", region: "Austin", skills: ["photography"] }).ok, true);
  assert.equal(workerMod.validateMcpSearchFilters({ country: "x".repeat(81) }).ok, false);
  assert.equal(workerMod.validateMcpSearchFilters({ region: "y".repeat(81) }).ok, false);
  assert.equal(workerMod.validateMcpSearchFilters({ skills: Array.from({ length: 11 }, (_, i) => `s${i}`) }).ok, false);
  assert.equal(workerMod.validateMcpSearchFilters({ skills: ["z".repeat(41)] }).ok, false);
  assert.equal(workerMod.validateMcpSearchFilters({ extra: "disallowed" }).ok, false);

  // 5. Constant-time exp1 verifier binding & malformed exp1 no-legacy-fallback
  const nowMs = Date.parse("2026-11-30T00:00:00.000Z");
  const expMs = nowMs + workerMod.SEARCH_ONLY_TTL_MS;
  const validExp1 = `meku_exp1_${expMs}_${"0".repeat(48)}`;
  const malformedExp1 = `meku_exp1_invalid_${"1".repeat(48)}`;
  const validVerifier = workerMod.searchOnlyVerifier(expMs, await workerMod.sha256Hex(validExp1));
  const trapPlainHash = await workerMod.sha256Hex(malformedExp1);
  const store = [
    { id: "a1", agent_name: "ro", key_hash: validVerifier, read_only: true, revoked_at: null },
    { id: "trap", agent_name: "trap", key_hash: trapPlainHash, read_only: true, revoked_at: null },
  ];
  const authOk = await workerMod.authenticateSyntheticAgentInMemory(
    new Request("https://mock.local/api/public/mcp", { headers: { Authorization: `Bearer ${validExp1}` } }),
    store,
    nowMs,
  );
  assert.equal(authOk.ok, true);
  assert.equal(JSON.stringify(authOk).includes(validExp1), false, "auth result must never echo token");

  const authMalformed = await workerMod.authenticateSyntheticAgentInMemory(
    new Request("https://mock.local/api/public/mcp", { headers: { Authorization: `Bearer ${malformedExp1}` } }),
    store,
    nowMs,
  );
  assert.equal(authMalformed.ok, false);
  assert.equal(authMalformed.status, 401);
  assert.equal(authMalformed.error, "Invalid API key.");

  // 6. Direct in-memory MCP JSON-RPC 2.0 server checks
  const rAnon = await workerMod.handleReadOnlyMcpJsonRpcInMemory(
    new Request("https://mock.local/api/public/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "meku_search_humans", arguments: {} } }),
    }),
    { verifierStore: store, nowMs },
  );
  assert.equal(rAnon.status, 401);
  const rSearch = await workerMod.handleReadOnlyMcpJsonRpcInMemory(
    new Request("https://mock.local/api/public/mcp", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${validExp1}` },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "meku_search_humans", arguments: { country: "USA" } } }),
    }),
    { verifierStore: store, nowMs },
  );
  assert.equal(rSearch.status, 200);
  const searchJson = JSON.parse((await rSearch.json()).result.content[0].text);
  assert.equal(searchJson.scanned_profile_limit, 500);
  assert.equal(searchJson.matching_humans, 1);
  assert.deepEqual(searchJson.countries, ["United States"]);
});

test("Wave 13 primitives parity: clean-image CSP verifier, sRGB RGBA compare, 7-fixture matrix, generic boundary probe, write-gate/idempotency & MARS #15/#16 validators", async () => {
  // 1. Exact CSP parity with committed tools/pow/clean-image.e2e.mjs
  const e2eSource = readFileSync(new URL("../../tools/pow/clean-image.e2e.mjs", import.meta.url), "utf8");
  assert.ok(e2eSource.includes(workerMod.W13_CLEAN_IMAGE_EXPECTED_CSP), "CSP constant must match clean-image.e2e.mjs");
  assert.equal(workerMod.verifyCleanImageCsp(workerMod.W13_CLEAN_IMAGE_EXPECTED_CSP).ok, true);
  assert.equal(workerMod.verifyCleanImageCsp(`${workerMod.W13_CLEAN_IMAGE_EXPECTED_CSP}; connect-src https:`).ok, false);
  assert.equal(workerMod.verifyCleanImageCsp("default-src *; img-src data:").ok, false);

  // 2. Pure sRGB RGBA compare(a, b) exact alpha < 32 skip & drift semantics
  const a = { width: 2, height: 1, data: new Uint8Array([100, 120, 140, 255, 10, 20, 30, 31]) };
  const b = { width: 2, height: 1, data: new Uint8Array([100, 120, 140, 255, 255, 255, 255, 31]) };
  assert.deepEqual(workerMod.compareSrgbRgbaPixels(a, b), { sameSize: true, max: 0, mean: 0, shareOver8: 0 });
  const c = { width: 2, height: 1, data: new Uint8Array([100, 120, 140, 255, 10, 20, 30, 32]) };
  const d = { width: 2, height: 1, data: new Uint8Array([100, 120, 140, 255, 30, 20, 30, 32]) };
  assert.deepEqual(workerMod.compareSrgbRgbaPixels(c, d), { sameSize: true, max: 20, mean: 10, shareOver8: 0.5 });
  assert.deepEqual(
    workerMod.compareSrgbRgbaPixels(a, { width: 1, height: 1, data: new Uint8Array([0, 0, 0, 255]) }),
    { sameSize: false },
  );

  // 3. 7-fixture acceptance matrix
  const mat = workerMod.evaluateCleanImageE2eMatrix();
  assert.equal(mat.ok, true);
  assert.equal(mat.totalFixtures, 7);
  assert.equal(mat.acceptedCount, 5);
  assert.equal(mat.refusedCount, 2);
  assert.equal(mat.rotatedVerified, true);
  assert.equal(mat.transparentVerified, true);
  assert.equal(mat.tooSmallRefused, true);
  assert.equal(mat.blankRefused, true);
  assert.equal(workerMod.evaluateCleanImageE2eMatrix(workerMod.W13_IMAGE_E2E_FIXTURE_MATRIX, { outsideRequests: ["https://evil.example/x"] }).ok, false);

  // 4. Generic safe public documentation path & boundary probe
  assert.equal(workerMod.validateSafePublicDocPath("/docs/mcp"), true);
  assert.equal(workerMod.validateSafePublicDocPath("/quickstart"), true);
  assert.equal(workerMod.validateSafePublicDocPath("/../admin"), false);
  assert.equal(workerMod.validateSafePublicDocPath("/admin/keys"), false);
  assert.equal(workerMod.validateSafePublicDocPath("/docs/page.tsx"), false);
  assert.equal(workerMod.validateSafePublicDocPath("https://evil.example/docs"), false);
  await assert.rejects(() => workerMod.probePublicAgentBoundaryGeneric(globalThis.fetch), /mock-transport-required/);

  // 5. Write-gate (read_only !== false -> 403) & strict idempotencyKey (1..80, ^[A-Za-z0-9._:-]+$, blank rejected!)
  assert.equal(workerMod.validateAgentWriteGateAndIdempotency({ agent: { read_only: true } }).status, 403);
  assert.equal(workerMod.validateAgentWriteGateAndIdempotency({ agent: {} }).status, 403);
  assert.equal(workerMod.validateAgentWriteGateAndIdempotency({ agent: { read_only: "false" } }).status, 403);
  assert.equal(workerMod.validateAgentWriteGateAndIdempotency({ agent: { read_only: false }, idempotencyKey: "" }).status, 400);
  assert.equal(workerMod.validateAgentWriteGateAndIdempotency({ agent: { read_only: false }, idempotencyKey: "   " }).status, 400);
  assert.equal(workerMod.validateAgentWriteGateAndIdempotency({ agent: { read_only: false }, idempotencyKey: "a".repeat(81) }).status, 400);
  assert.equal(workerMod.validateAgentWriteGateAndIdempotency({ agent: { read_only: false }, idempotencyKey: "bad key!" }).status, 400);
  const wgOk = workerMod.validateAgentWriteGateAndIdempotency({ agent: { read_only: false }, idempotencyKey: "req_1.2:ok-3" });
  assert.equal(wgOk.ok, true);
  assert.equal(wgOk.idempotencyKey, "req_1.2:ok-3");

  // 6. Direct MARS #15 & #16 zero-exemption validators reject lone surrogates, >16 KiB, and Rule Zero keys
  const { packet: p15 } = await makeWave13EventLedgerWindowFixture();
  assert.equal((await workerMod.verifyMarsEventLedgerWindowAndSequenceContract(p15)).ok, true);
  const { packet: p15Surr } = await makeWave13EventLedgerWindowFixture({ mutate: (p) => { p.dataClass = "public-\ud800"; }, recomputeDigest: false });
  assert.equal((await workerMod.verifyMarsEventLedgerWindowAndSequenceContract(p15Surr)).ok, false);
  const { packet: p16 } = await makeWave13EvidenceConflictFixture();
  assert.equal((await workerMod.verifyMarsEvidenceConflictAndKnowledgeLifecycleContract(p16)).ok, true);
  const { packet: p16Surr } = await makeWave13EvidenceConflictFixture({ mutate: (p) => { p.dataClass = "public-\udc00"; }, recomputeDigest: false });
  assert.equal((await workerMod.verifyMarsEvidenceConflictAndKnowledgeLifecycleContract(p16Surr)).ok, false);
});

test("Wave 13 (W13-15 & W13-16) hardened security invariants: 405/415/413, SSRF/proto 400, Rule Zero 422, STOP 409 + redaction + omitted digest, consent 422, parked trio 422, live credential header 422 (0 fetches)", async () => {
  const routes = [
    "/api/edges/mcp-jsonrpc-agent-auth",
    "/api/edges/agent-boundary-image-e2e",
  ];
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must NEVER run on rejected Wave 13 requests");
    },
    async () => {
      for (const route of routes) {
        const rGet = await req(route, { method: "GET" });
        assert.equal(rGet.status, 405);
        assert.equal(rGet.headers.get("allow"), "POST");

        const rCt = await req(route, { method: "POST", headers: { "Content-Type": "text/plain" }, body: "{}" });
        assert.equal(rCt.status, 415);

        const rBig = await req(route, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ consentGranted: true, pad: "x".repeat(20000) }),
        });
        assert.equal(rBig.status, 413);

        const rSsrf = await postJson(route, { consentGranted: true, upstreamUrl: "https://evil.example/x" });
        assert.equal(rSsrf.status, 400);
        assert.equal((await rSsrf.json()).code, "SSRF_OVERRIDE_REJECTED");

        const rProto = await req(route, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: '{"consentGranted":true,"__proto__":{"polluted":true}}',
        });
        assert.equal(rProto.status, 400);

        const rEsc = await postJson(route, { consentGranted: true, grants_authority: true });
        assert.equal(rEsc.status, 400);
        assert.equal((await rEsc.json()).code, "FORBIDDEN_ESCALATION_KEY");

        const secretCanary = ["sk", "live", "99887766554433221100w13x"].join("_");
        const rStop = await postJson(route, {
          consentGranted: false,
          humanStopActive: true,
          stopReason: `STOP ${secretCanary}`,
        });
        assert.equal(rStop.status, 409);
        const stopRaw = await rStop.text();
        assert.equal(stopRaw.includes(secretCanary), false, "stopReason must redact secret canary");
        const bStop = JSON.parse(stopRaw);
        assert.equal(bStop.code, "STOPPED_BY_HUMAN");
        assert.equal(bStop.stopped, true);
        assert.equal(bStop.stopReason, "[REDACTED_STOP_REASON]");
        assert.equal(bStop.outboundFetchesPerformed, 0);
        assert.equal(Object.hasOwn(bStop, "mcpJsonrpcAgentAuthDigest"), false);
        assert.equal(Object.hasOwn(bStop, "agentBoundaryImageE2eDigest"), false);

        const rNoConsent = await postJson(route, { consentGranted: false });
        assert.equal(rNoConsent.status, 422);
        assert.equal((await rNoConsent.json()).code, "CONSENT_REQUIRED");

        for (const badPayload of [
          { consentGranted: true, note: "p\u200bocket check" },
          { consentGranted: true, note: "p\u2800ayment transfer" },
          { consentGranted: true, budget_text: "None" },
          { consentGranted: true, note: "w\u0301allet address" },
        ]) {
          const rRz = await postJson(route, badPayload);
          assert.equal(rRz.status, 422);
          assert.equal((await rRz.json()).code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
        }

        for (const trio of ["HYDRA", "ARRIVAL", "EON"]) {
          const rTrio = await postJson(route, { consentGranted: true, note: `Target ${trio} module` });
          assert.equal(rTrio.status, 422);
          assert.equal((await rTrio.json()).code, "PARKED_PROJECT_REFUSED");
        }

        const headerCanary = `meku_${"7c1e9a3b".repeat(6)}`;
        for (const hdr of [
          { Authorization: `Bearer ${headerCanary}` },
          { "X-Api-Key": headerCanary },
          { "X-Meku-Api-Key": headerCanary },
          { "X-Auth-Token": headerCanary },
        ]) {
          const rCred = await postJson(route, { consentGranted: true }, hdr);
          assert.equal(rCred.status, 422);
          const raw = await rCred.text();
          assert.equal(raw.includes(headerCanary), false, "must NEVER echo incoming credential header");
          const b = JSON.parse(raw);
          assert.equal(b.code, "LIVE_CREDENTIAL_REJECTED");
          assert.equal(b.keyEchoed, false);
          assert.equal(b.outboundFetchesPerformed, 0);
        }
      }
    },
  );
  assert.equal(fetches, 0);
});

test("Wave 13 Edge W13-15 (POST /api/edges/mcp-jsonrpc-agent-auth): read-only MCP JSON-RPC 2.0, constant-time exp1 verifier, MARS #15 zero-exemption, A2UI_SERVICE & transport bounds", async (t) => {
  const { raw: ledgerRaw } = await makeWave13EventLedgerWindowFixture();
  const discoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());

  let bindingHits = 0;
  await withMockFetch(
    async (url, init) => {
      assert.equal(init?.redirect, "manual");
      if (url === "https://mars.meku.farm/contract/event-ledger-window-and-sequence-packet.json") {
        return new Response(ledgerRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url === "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json") {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      throw new Error(`Unexpected URL: ${url}`);
    },
    async () => {
      const r = await postJson("/api/edges/mcp-jsonrpc-agent-auth", {
        consentGranted: true,
        pilotId: "POW-SYNTHETIC-W13-AUTH-1",
        searchFilters: { country: "USA", skills: ["local observation"] },
        toolFilterProbe: ["meku_search_humans"],
        requestIdProbe: "req-w13-1",
        keyProbe: "synthetic:search-only",
      });
      assert.equal(r.status, 200);
      assertHardenedSecurityHeaders(r);
      const rawText = await r.text();
      assert.doesNotMatch(rawText, W11_RULE_ZERO_OUTPUT_RE, "W13-15 response must contain zero Rule Zero terms");
      const b = JSON.parse(rawText);
      assert.equal(b.status, "VERIFIED_MCP_JSONRPC_AGENT_AUTH");
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.equal(b.keyEchoed, false);
      assert.equal(b.readonlyOnly, true);
      assert.equal(b.mcpJsonrpcSummary.protocolVersion, "2025-06-18");
      assert.deepEqual(b.mcpJsonrpcSummary.staticAllowedTools, ["meku_search_humans"]);
      assert.equal(b.agentAuthSummary.malformedExp1NoLegacyFallback, true);
      assert.equal(b.agentAuthSummary.constantTimeVerifierComparison, true);
      assert.equal(b.marsEventLedgerSummary.maxEventsWindow, 32);
      assert.equal(b.marsEventLedgerSummary.contractDigestVerified, true);
      assert.match(b.mcpJsonrpcAgentAuthDigest, /^[0-9a-f]{64}$/);
      assert.equal(b.mcpJsonrpcAgentAuthDigest, await workerMod.sha256Hex(workerMod.canonicalize(b.attestation)));

      const env = {
        A2UI_SERVICE: {
          fetch: async (url, init) => {
            bindingHits += 1;
            assert.equal(init?.redirect, "manual");
            assert.equal(url, "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json");
            return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
          },
        },
      };
      const rBound = await postJson("/api/edges/mcp-jsonrpc-agent-auth", { consentGranted: true }, {}, env);
      assert.equal(rBound.status, 200);
      const bBound = await rBound.json();
      assert.equal(bBound.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(bBound.transports.a2uiDiscovery.transport, "cloudflare_service_binding");
      assert.equal(bindingHits, 1);
    },
  );

  // Caller fail-closed controls (0 fetches)
  let zeroFetches = 0;
  await withMockFetch(
    async () => {
      zeroFetches += 1;
      throw new Error("No upstream fetch allowed on W13-15 caller rejection");
    },
    async () => {
      const rTool = await postJson("/api/edges/mcp-jsonrpc-agent-auth", {
        consentGranted: true,
        toolFilterProbe: ["meku_search_humans", "meku_request_human"],
      });
      assert.equal(rTool.status, 422);
      assert.equal((await rTool.json()).code, "NON_READONLY_TOOL_FILTER_REJECTED");

      const rId = await postJson("/api/edges/mcp-jsonrpc-agent-auth", {
        consentGranted: true,
        requestIdProbe: 1.5,
      });
      assert.equal(rId.status, 422);
      assert.equal((await rId.json()).code, "INVALID_JSONRPC_REQUEST_ID");

      const rFilter = await postJson("/api/edges/mcp-jsonrpc-agent-auth", {
        consentGranted: true,
        searchFilters: { country: "x".repeat(81) },
      });
      assert.equal(rFilter.status, 422);
      assert.equal((await rFilter.json()).code, "INVALID_MCP_SEARCH_FILTERS");

      const liveKeyCanary = "meku_" + "9b4f2a8c1d3e7a60" + "c91f24b85e0d3a7c" + "18f4b2e9a0d7c513";
      const rLive = await postJson("/api/edges/mcp-jsonrpc-agent-auth", {
        consentGranted: true,
        keyProbe: liveKeyCanary,
      });
      assert.equal(rLive.status, 422);
      const liveRaw = await rLive.text();
      assert.equal(liveRaw.includes(liveKeyCanary), false, "must NEVER echo live key probe");
      assert.equal(JSON.parse(liveRaw).code, "LIVE_CREDENTIAL_REJECTED");
    },
  );
  assert.equal(zeroFetches, 0);

  // MARS #15 zero-exemption, float, sub-digest tamper, redirect, and shared 5s timeout + reader.cancel()
  const { raw: rzRaw } = await makeWave13EventLedgerWindowFixture({ mutate: (p) => { p.pocket = "forbidden"; } });
  await withMockFetch(
    async (url) =>
      url.includes("event-ledger-window")
        ? new Response(rzRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/mcp-jsonrpc-agent-auth", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
    },
  );

  const floatRaw = ledgerRaw.replace('"seed":7', '"seed":7.5');
  await withMockFetch(
    async (url) =>
      url.includes("event-ledger-window")
        ? new Response(floatRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/mcp-jsonrpc-agent-auth", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_SCHEMA_INVALID");
    },
  );

  const { raw: badSubRaw } = await makeWave13EventLedgerWindowFixture({
    mutate: (p) => { p.windowTrajectories[0].trajectoryDigest = "0".repeat(64); },
    recomputeDigest: true,
  });
  await withMockFetch(
    async (url) =>
      url.includes("event-ledger-window")
        ? new Response(badSubRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/mcp-jsonrpc-agent-auth", { consentGranted: true });
      assert.equal(r.status, 422);
      assert.equal((await r.json()).code, "MCP_JSONRPC_AGENT_AUTH_FAILED");
    },
  );

  await withMockFetch(
    async (url) =>
      url.includes("event-ledger-window")
        ? new Response(null, { status: 302, headers: { Location: "https://evil.example/" } })
        : new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/mcp-jsonrpc-agent-auth", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );

  t.mock.timers.enable({ apis: ["setTimeout"] });
  let cancelled = false;
  let resolveStalled;
  const stalled = new Promise((r) => { resolveStalled = r; });
  await withMockFetch(
    async (url) => {
      if (url.includes("event-ledger-window")) {
        const stream = new ReadableStream({
          start() { resolveStalled(); },
          cancel() { cancelled = true; },
        });
        return new Response(stream, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
    },
    async () => {
      const pending = postJson("/api/edges/mcp-jsonrpc-agent-auth", { consentGranted: true });
      await stalled;
      t.mock.timers.tick(5000);
      const r = await pending;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(cancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 13 Edge W13-16 (POST /api/edges/agent-boundary-image-e2e): clean-image CSP/pixel/7-fixture matrix, generic boundary, write-gate/idempotency, MARS #16 zero-exemption & A2UI /healthz no-store", async (t) => {
  const { raw: conflictRaw } = await makeWave13EvidenceConflictFixture();
  const healthzRaw = makeWave10A2uiHealthzRaw();

  let bindingHits = 0;
  await withMockFetch(
    async (url, init) => {
      assert.equal(init?.redirect, "manual");
      if (url === "https://mars.meku.farm/contract/evidence-conflict-and-knowledge-lifecycle-packet.json") {
        return new Response(conflictRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (url === "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz") {
        return new Response(healthzRaw, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    },
    async () => {
      const r = await postJson("/api/edges/agent-boundary-image-e2e", {
        consentGranted: true,
        pilotId: "POW-SYNTHETIC-W13-E2E-1",
        cspProbe: workerMod.W13_CLEAN_IMAGE_EXPECTED_CSP,
        documentationPathProbe: "/docs/mcp",
        writeGateProbe: { read_only: false, idempotencyKey: "retry_key:1.0-ok" },
        pixelCompareProbe: {
          width: 2,
          height: 1,
          aRgba: [10, 20, 30, 255, 40, 50, 60, 16],
          bRgba: [10, 20, 30, 255, 220, 230, 240, 16],
        },
      });
      assert.equal(r.status, 200);
      assertHardenedSecurityHeaders(r);
      const rawText = await r.text();
      assert.doesNotMatch(rawText, W11_RULE_ZERO_OUTPUT_RE, "W13-16 response must contain zero Rule Zero terms");
      const b = JSON.parse(rawText);
      assert.equal(b.status, "VERIFIED_AGENT_BOUNDARY_IMAGE_E2E");
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.equal(b.cleanImageE2eSummary.matrix.totalFixtures, 7);
      assert.equal(b.cleanImageE2eSummary.matrix.acceptedCount, 5);
      assert.equal(b.cleanImageE2eSummary.matrix.refusedCount, 2);
      assert.equal(b.publicBoundarySummary.genericSafeDocPathEnforced, true);
      assert.equal(b.writeGateIdempotencySummary.readOnlyFailClosed403, true);
      assert.equal(b.marsEvidenceConflictSummary.evidenceProofCount, 4);
      assert.equal(b.marsEvidenceConflictSummary.knowledgeTraceCount, 6);
      assert.equal(b.marsEvidenceConflictSummary.contractDigestVerified, true);
      assert.match(b.agentBoundaryImageE2eDigest, /^[0-9a-f]{64}$/);
      assert.equal(b.agentBoundaryImageE2eDigest, await workerMod.sha256Hex(workerMod.canonicalize(b.attestation)));

      const env = {
        A2UI_SERVICE: {
          fetch: async (url, init) => {
            bindingHits += 1;
            assert.equal(init?.redirect, "manual");
            assert.equal(url, "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz");
            return new Response(healthzRaw, {
              status: 200,
              headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
            });
          },
        },
      };
      const rBound = await postJson("/api/edges/agent-boundary-image-e2e", { consentGranted: true }, {}, env);
      assert.equal(rBound.status, 200);
      const bBound = await rBound.json();
      assert.equal(bBound.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(bBound.transports.a2uiHealthz.transport, "cloudflare_service_binding");
      assert.equal(bindingHits, 1);
    },
  );

  // Caller fail-closed controls (0 fetches)
  let zeroFetches = 0;
  await withMockFetch(
    async () => {
      zeroFetches += 1;
      throw new Error("No upstream fetch allowed on W13-16 caller rejection");
    },
    async () => {
      const rCsp = await postJson("/api/edges/agent-boundary-image-e2e", {
        consentGranted: true,
        cspProbe: "default-src 'none'; connect-src https:",
      });
      assert.equal(rCsp.status, 422);
      assert.equal((await rCsp.json()).code, "INVALID_CLEAN_IMAGE_CSP");

      const rRo = await postJson("/api/edges/agent-boundary-image-e2e", {
        consentGranted: true,
        writeGateProbe: { read_only: true },
      });
      assert.equal(rRo.status, 403);
      assert.equal((await rRo.json()).code, "READ_ONLY_KEY_WRITE_REFUSED");

      const rBlankKey = await postJson("/api/edges/agent-boundary-image-e2e", {
        consentGranted: true,
        writeGateProbe: { read_only: false, idempotencyKey: "   " },
      });
      assert.equal(rBlankKey.status, 422);
      assert.equal((await rBlankKey.json()).code, "INVALID_IDEMPOTENCY_KEY");

      const rBadDoc = await postJson("/api/edges/agent-boundary-image-e2e", {
        consentGranted: true,
        documentationPathProbe: "/../admin/secret",
      });
      assert.equal(rBadDoc.status, 422);
      assert.equal((await rBadDoc.json()).code, "INVALID_PUBLIC_DOC_PATH");

      const rDrift = await postJson("/api/edges/agent-boundary-image-e2e", {
        consentGranted: true,
        pixelCompareProbe: {
          width: 2,
          height: 1,
          aRgba: [10, 20, 30, 255, 40, 50, 60, 255],
          bRgba: [10, 20, 30, 255, 100, 50, 60, 255],
        },
      });
      assert.equal(rDrift.status, 422);
      assert.equal((await rDrift.json()).code, "PIXEL_FIDELITY_DRIFT_REJECTED");
    },
  );
  assert.equal(zeroFetches, 0);

  // A2UI /healthz missing Cache-Control: no-store -> 502 UPSTREAM_CACHE_CONTROL_INVALID
  await withMockFetch(
    async (url) =>
      url.includes("evidence-conflict-and-knowledge-lifecycle")
        ? new Response(conflictRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } }),
    async () => {
      const r = await postJson("/api/edges/agent-boundary-image-e2e", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CACHE_CONTROL_INVALID");
    },
  );

  // MARS #16 zero-exemption & sub-digest tamper checks
  const { raw: rzRaw } = await makeWave13EvidenceConflictFixture({ mutate: (p) => { p.payment = "none"; } });
  await withMockFetch(
    async (url) =>
      url.includes("evidence-conflict-and-knowledge-lifecycle")
        ? new Response(rzRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }),
    async () => {
      const r = await postJson("/api/edges/agent-boundary-image-e2e", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
    },
  );

  const { raw: badProofRaw } = await makeWave13EvidenceConflictFixture({
    mutate: (p) => { p.evidenceConflictProofs[0].proofDigest = "f".repeat(64); },
    recomputeDigest: true,
  });
  await withMockFetch(
    async (url) =>
      url.includes("evidence-conflict-and-knowledge-lifecycle")
        ? new Response(badProofRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }),
    async () => {
      const r = await postJson("/api/edges/agent-boundary-image-e2e", { consentGranted: true });
      assert.equal(r.status, 422);
      assert.equal((await r.json()).code, "AGENT_BOUNDARY_IMAGE_E2E_FAILED");
    },
  );

  // Shared 5000 ms timeout + reader.cancel() -> 504 UPSTREAM_TIMEOUT
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let cancelled = false;
  let resolveStalled;
  const stalled = new Promise((r) => { resolveStalled = r; });
  await withMockFetch(
    async (url) => {
      if (url.includes("evidence-conflict-and-knowledge-lifecycle")) {
        const stream = new ReadableStream({
          start() { resolveStalled(); },
          cancel() { cancelled = true; },
        });
        return new Response(stream, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    },
    async () => {
      const pending = postJson("/api/edges/agent-boundary-image-e2e", { consentGranted: true });
      await stalled;
      t.mock.timers.tick(5000);
      const r = await pending;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(cancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 13 UI controls, new vm.Script(uiJs), ultra-tight GET /contract budget (<= 16,220 B < 16,384 B, 14 max* keys unchanged), JIT-warmed O(N) min-of-5 scaling & public repo hygiene", async () => {
  // 1. UI controls, CSP nonce, zero innerHTML / inline handlers, vm.Script compile
  const htmlRes = await req("/");
  assert.equal(htmlRes.status, 200);
  assertHardenedSecurityHeaders(htmlRes, { expectHtml: true });
  const html = await htmlRes.text();

  assert.ok(html.includes("/api/edges/mcp-jsonrpc-agent-auth"));
  assert.ok(html.includes("/api/edges/agent-boundary-image-e2e"));
  assert.ok(html.includes('id="btn-edge-w13-15"'));
  assert.ok(html.includes('id="btn-edge-w13-15-writefilter"'));
  assert.ok(html.includes('id="btn-edge-w13-16"'));
  assert.ok(html.includes('id="btn-edge-w13-16-readonly"'));
  assert.ok(html.includes("30 EDGES (B1-B4, W4, W6, W7, W8, W9, W10, W11, W12, W13, W14, W15, W16, W17)"));
  assert.ok(html.includes("Live Cross-Service &amp; Wave Verification Edges (B1&ndash;B4, W4, W6, W7, W8, W9, W10, W11, W12, W13, W14, W15, W16, W17)"));
  assert.equal(html.includes("18 EDGES"), false);
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new vm.Script(scriptMatch[1]), "served UI JS must compile cleanly via vm.Script");

  // 2. Ultra-tight GET /contract budget (unbound & bound <= 16,220 B < 16,384 B; 14 max* keys unchanged!)
  const contractRes = await req("/contract");
  assert.equal(contractRes.status, 200);
  assertHardenedSecurityHeaders(contractRes);
  const contractRaw = await contractRes.text();
  const contractBytes = Buffer.byteLength(contractRaw, "utf8");
  assert.ok(contractBytes <= 16220, `Unbound GET /contract must stay <= 16,220 B, got ${contractBytes} B`);
  assert.ok(contractBytes < 16384, `Unbound GET /contract must stay < 16,384 B, got ${contractBytes} B`);

  const c = JSON.parse(contractRaw);
  const topMaxKeys = Object.keys(c).filter((k) => k.startsWith("max")).sort();
  assert.equal(topMaxKeys.length, 14, `Expected exact 14 top-level max* keys, got ${topMaxKeys.length}`);
  assert.deepEqual(c.wave13Edges, [
    {
      edgeId: "W13-15",
      route: "/api/edges/mcp-jsonrpc-agent-auth",
      contract: "meku.mcp-jsonrpc-agent-auth.v1",
      upstreams: ["MARS15", "A2UI_DISCOVERY"],
    },
    {
      edgeId: "W13-16",
      route: "/api/edges/agent-boundary-image-e2e",
      contract: "meku.agent-boundary-image-e2e.v1",
      upstreams: ["MARS16", "A2UI_HEALTHZ"],
    },
  ]);
  assert.ok(Buffer.byteLength(JSON.stringify(c.wave13Edges), "utf8") <= 300, "compact wave13Edges must stay <= 300 B");
  assert.doesNotMatch(JSON.stringify(c.wave13Edges), W11_RULE_ZERO_OUTPUT_RE);
  assert.deepEqual(c.endpoints["/api/edges/mcp-jsonrpc-agent-auth"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/agent-boundary-image-e2e"], ["POST"]);

  const boundRes = await req("/contract", { env: { A2UI_SERVICE: { fetch: async () => new Response("{}") } } });
  const boundRaw = await boundRes.text();
  const boundBytes = Buffer.byteLength(boundRaw, "utf8");
  assert.ok(boundBytes <= 16220, `Bound GET /contract must stay <= 16,220 B, got ${boundBytes} B`);
  assert.ok(boundBytes < 16384, `Bound GET /contract must stay < 16,384 B, got ${boundBytes} B`);

  // 3. JIT-warmed min-of-5 O(N) scaling proof on compareSrgbRgbaPixels
  const makeBuf = (w, h, delta) => {
    const data = new Uint8Array(w * h * 4);
    for (let i = 0; i < data.length; i += 4) {
      data[i] = (i + delta) & 255;
      data[i + 1] = (i * 3) & 255;
      data[i + 2] = (i * 7) & 255;
      data[i + 3] = 255;
    }
    return { width: w, height: h, data };
  };
  const a1 = makeBuf(64, 64, 0);
  const b1 = makeBuf(64, 64, 1);
  const a4 = makeBuf(128, 128, 0);
  const b4 = makeBuf(128, 128, 1);
  // JIT warm-up
  for (let i = 0; i < 3; i += 1) {
    workerMod.compareSrgbRgbaPixels(a1, b1);
    workerMod.compareSrgbRgbaPixels(a4, b4);
  }
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const t4k = minOf5Ms(() => workerMod.compareSrgbRgbaPixels(a1, b1));
  const t16k = minOf5Ms(() => workerMod.compareSrgbRgbaPixels(a4, b4));
  assert.ok(t16k < 25, `compareSrgbRgbaPixels(16384 px) min-of-5 must run < 25 ms, got ${t16k.toFixed(2)} ms`);
  assert.ok(
    t16k / Math.max(t4k, 1) < 8.0,
    `compareSrgbRgbaPixels scaling t(4N)/max(t(N),1) must stay < 8.0, got ${(t16k / Math.max(t4k, 1)).toFixed(2)}`,
  );

  // 4. Zero redirect: "error", zero /g .test(), and zero private repo references across worker.js, worker.test.mjs, README.md
  assert.doesNotMatch(workerSource, /redirect\s*:\s*["']error["']/);
  assert.doesNotMatch(workerSource, /\/[^/\n]+\/[a-z]*g[a-z]*\.test\(/);
  const readmeSource = readFileSync(new URL("./README.md", import.meta.url), "utf8");
  const testSource = readFileSync(new URL("./worker.test.mjs", import.meta.url), "utf8");
  const forbiddenPrivateRepos = [
    ["screenshot", "magic", "5054"].join("-"),
    ["meku", "trust", "fabric", "preview"].join("-"),
    ["meku", "human", "intent", "preview"].join("-"),
    ["meku", "companion", "boundary", "preview"].join("-"),
    ["meku", "one", "subgraph"].join("-"),
    ["meku", "agentverse", "readonly"].join("-"),
    ["meku", "neura", "blt01", "preview"].join("-"),
  ];
  for (const name of forbiddenPrivateRepos) {
    assert.equal(workerSource.toLowerCase().includes(name), false, "worker.js must never mention private repos");
    assert.equal(readmeSource.toLowerCase().includes(name), false, "README.md must never mention private repos");
    assert.equal(testSource.toLowerCase().includes(name), false, "worker.test.mjs must never mention private repos");
  }
  const w13WorkerSlice = workerSource.slice(workerSource.indexOf("// Wave 13 —"));
  const w13TestSlice = testSource.slice(testSource.indexOf("// Wave 13 —"));
  const w13NeuraRepo = ["meku", "neura"].join("-");
  assert.equal(w13WorkerSlice.toLowerCase().includes(w13NeuraRepo), false, "Wave 13 worker code must never mention private repo");
  assert.equal(w13TestSlice.toLowerCase().includes(w13NeuraRepo), false, "Wave 13 tests must never mention private repo");
  assert.equal(readmeSource.toLowerCase().includes(w13NeuraRepo), false, "README.md must never mention private repo");
});

test("V-W13-MEKUSI MEDIUM-1 & LOW-1 regression: validateSafePublicDocPath, probePublicAgentBoundaryGeneric & POST /api/edges/agent-boundary-image-e2e refuse excluded, traversal, Rule Zero & parked-trio doc paths (0 fetches)", async () => {
  const disallowedDocPaths = [
    "//evil.example/docs",
    "/docs//nested",
    "/docs\\secret",
    "/docs/../secret",
    "/docs/%2e%2e/secret",
    "javascript:alert(1)",
    "/ai-access",
    "/docs/ai-access",
    "/ai_access",
    "/aiaccess",
    "/pocket",
    "/docs/pocket",
    "/wallet",
    "/payment",
    "/checkout",
    "/payout",
    "/hydra",
    "/eon",
    "/arrival",
    "/docs/hydra",
  ];

  // 1. Direct validateSafePublicDocPath negative controls
  for (const badPath of disallowedDocPaths) {
    assert.equal(
      workerMod.validateSafePublicDocPath(badPath),
      false,
      `validateSafePublicDocPath must reject ${JSON.stringify(badPath)}`,
    );
  }
  assert.equal(workerMod.validateSafePublicDocPath("/docs/mcp"), true);
  assert.equal(workerMod.validateSafePublicDocPath("/quickstart"), true);

  // 2. probePublicAgentBoundaryGeneric rejects every disallowed documentation path
  for (const badPath of disallowedDocPaths) {
    const res = await workerMod.probePublicAgentBoundaryGeneric(async (targetUrl) => {
      if (String(targetUrl).includes("/agent/requests")) {
        return new Response(JSON.stringify({ error: "Missing API key." }), {
          status: 401,
          headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
        });
      }
      return new Response(
        JSON.stringify({
          name: "meku-human-cloud",
          transport: "streamable-http",
          authentication: "Bearer key for tools/call.",
          documentation: badPath,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    assert.equal(res[0].ok, true);
    assert.equal(
      res[1].ok,
      false,
      `probePublicAgentBoundaryGeneric must reject metadata documentation=${JSON.stringify(badPath)}`,
    );
  }

  // 3. HTTP POST /api/edges/agent-boundary-image-e2e rejects all disallowed documentationPathProbe values with 0 fetches
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must NEVER run on rejected documentationPathProbe");
    },
    async () => {
      const expectedCases = [
        ["/ai-access", 422, "INVALID_PUBLIC_DOC_PATH"],
        ["/docs/ai-access", 422, "INVALID_PUBLIC_DOC_PATH"],
        ["/ai_access", 422, "INVALID_PUBLIC_DOC_PATH"],
        ["/docs//nested", 422, "INVALID_PUBLIC_DOC_PATH"],
        ["/docs\\secret", 422, "INVALID_PUBLIC_DOC_PATH"],
        ["/docs/../secret", 422, "INVALID_PUBLIC_DOC_PATH"],
        ["/docs/%2e%2e/secret", 422, "INVALID_PUBLIC_DOC_PATH"],
        ["//evil.example/docs", 400, "SSRF_OVERRIDE_REJECTED"],
        ["javascript:alert(1)", 400, "SSRF_OVERRIDE_REJECTED"],
        ["/pocket", 422, "FORBIDDEN_NONFINANCIAL_BOUNDARY"],
        ["/wallet", 422, "FORBIDDEN_NONFINANCIAL_BOUNDARY"],
        ["/payment", 422, "FORBIDDEN_NONFINANCIAL_BOUNDARY"],
        ["/checkout", 422, "FORBIDDEN_NONFINANCIAL_BOUNDARY"],
        ["/payout", 422, "FORBIDDEN_NONFINANCIAL_BOUNDARY"],
        ["/hydra", 422, "PARKED_PROJECT_REFUSED"],
        ["/eon", 422, "PARKED_PROJECT_REFUSED"],
        ["/arrival", 422, "PARKED_PROJECT_REFUSED"],
      ];
      for (const [docPath, expectedStatus, expectedCode] of expectedCases) {
        const r = await postJson("/api/edges/agent-boundary-image-e2e", {
          consentGranted: true,
          documentationPathProbe: docPath,
        });
        assert.equal(r.status, expectedStatus, `HTTP status for documentationPathProbe=${JSON.stringify(docPath)}`);
        const b = await r.json();
        assert.equal(b.code, expectedCode, `Error code for documentationPathProbe=${JSON.stringify(docPath)}`);
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);
});

// ---------------------------------------------------------------------------
// Wave 14 — W14-15 (MCP Client Config & Glama Connector Guard + MARS #17) &
// W14-16 (Human Override Report & Clean-Image Template Guard + MARS #18)

async function makeWave14GlamaFixture({ mutate = null } = {}) {
  const doc = {
    $schema: "https://glama.ai/mcp/schemas/connector.json",
    claim: "glama_claim_XoS5MjieXvuDm8-jUUa4DiBUVe8KTI1Q",
  };
  if (typeof mutate === "function") mutate(doc);
  const raw = `${JSON.stringify(doc, null, 2)}\n`;
  return { doc, raw, byteLength: Buffer.byteLength(raw, "utf8") };
}

async function makeWave14TaskApprovalFixture({ mutate = null, recomputeDigest = false } = {}) {
  const addDigest = async (obj, key) => ({
    ...obj,
    [key]: await workerMod.sha256Hex(workerMod.canonicalize(obj)),
  });
  const alloc = await addDigest(
    {
      aresReserveFloorL: 20,
      aresWaterRemainingL: 40,
      colonyWaterTotalL: 300,
      hestiaFirst: {
        aresWaterFinalL: 40,
        blockedRecipient: "PROMETHEUS",
        blockedTaskStatus: "blocked",
        colonyWaterTotalL: 300,
        completedRecipient: "HESTIA",
        completedTaskStatus: "completed",
        hestiaWaterFinalL: 160,
        prometheusWaterFinalL: 100,
        stateDigest: "eb9afabdb4bebc50ed9c146bbace614734b895f2eff90019d9172959d20e3d5a",
      },
      mirrorStockVectorsVerified: true,
      prometheusFirst: {
        aresWaterFinalL: 40,
        blockedRecipient: "HESTIA",
        blockedTaskStatus: "blocked",
        colonyWaterTotalL: 300,
        completedRecipient: "PROMETHEUS",
        completedTaskStatus: "completed",
        hestiaWaterFinalL: 100,
        prometheusWaterFinalL: 160,
        stateDigest: "e88012732d2ab48fd5194b7dded289d13225fcbd8ae78f29a43b8aa1c16a17fe",
      },
      zeroReserveBreaches: true,
    },
    "symmetryDigest",
  );
  const autoSeed = await addDigest(
    {
      distinctLabelsVerified: true,
      emptyTaskListBranch: {
        aresTaskCountAfter: 1,
        conflictAlertsAfter: 1,
        conflictAutoSeeded: true,
        disputedEvidenceCountAfter: 2,
        finalStatus: "refused",
        habitatNodeId: "ARES",
        refusedTaskLabel: "Take independent water-pressure reading",
        stateDigest: "8b98774dee6b23d45aa745f118ddb66a01942c442e636ada749b8c4761764e3e",
      },
      existingPendingWaterBranch: {
        aresTaskCountAfter: 1,
        aresWaterStockAfter: 20,
        conflictAlertsAfter: 0,
        conflictAutoSeeded: false,
        disputedEvidenceCountAfter: 0,
        finalStatus: "refused",
        habitatNodeId: "ARES",
        refusedTaskLabel: "Inspect greenhouse water circuit",
        stateDigest: "ac51934a4a3e9aa566e19065c8782d623a9db6fb4d4bda6193d7792450ca982e",
      },
      nonPendingTaskTriggersAutoSeed: true,
    },
    "autoSeedDigest",
  );
  const dualRole = [
    await addDigest(
      {
        approvalCountOrderA: 2,
        approvalCountOrderB: 2,
        distinctOrderedApprovalLogs: true,
        habitatNodeId: "PROMETHEUS",
        orderALogDigest: "cd2df0a629538d59eb0245178a838e32ad669295311ddcb00ae72eb19d223357",
        orderARoleSequence: ["engineer", "safety-officer"],
        orderAStatusSequence: ["pending", "pending", "approved"],
        orderBLogDigest: "c4350ad08404001cd50ce5a9fe305e85e03e2013540ee233212464d3586f63df",
        orderBRoleSequence: ["safety-officer", "engineer"],
        orderBStatusSequence: ["pending", "pending", "approved"],
        postActStatusA: "completed",
        postActStatusB: "completed",
        postActStockAfterA: 28,
        postActStockAfterB: 28,
        postActStockMatches: true,
        proofId: "comm-01-storm-prometheus",
        resourceKind: "battery",
        scenario: "storm",
        singleApprovalActBlockedBothOrders: true,
        statusTrajectoryCommutative: true,
        taskLabel: "Reserve battery capacity",
      },
      "proofDigest",
    ),
    await addDigest(
      {
        approvalCountOrderA: 2,
        approvalCountOrderB: 2,
        distinctOrderedApprovalLogs: true,
        habitatNodeId: "HESTIA",
        orderALogDigest: "cd2df0a629538d59eb0245178a838e32ad669295311ddcb00ae72eb19d223357",
        orderARoleSequence: ["engineer", "safety-officer"],
        orderAStatusSequence: ["pending", "pending", "approved"],
        orderBLogDigest: "c4350ad08404001cd50ce5a9fe305e85e03e2013540ee233212464d3586f63df",
        orderBRoleSequence: ["safety-officer", "engineer"],
        orderBStatusSequence: ["pending", "pending", "approved"],
        postActStatusA: "blocked",
        postActStatusB: "blocked",
        postActStockAfterA: 25,
        postActStockAfterB: 25,
        postActStockMatches: true,
        proofId: "comm-02-oxygen-hestia",
        resourceKind: "oxygen",
        scenario: "oxygen",
        singleApprovalActBlockedBothOrders: true,
        statusTrajectoryCommutative: true,
        taskLabel: "Transfer 10 kg oxygen to reserve buffer",
      },
      "proofDigest",
    ),
  ];
  const mixedVeto = [
    await addDigest(
      {
        actBlockedError: "Human approval is required.",
        approvalLogLength: 2,
        approveRole: "engineer",
        finalStatus: "refused",
        habitatNodeId: "PROMETHEUS",
        permanentlyBlocksAct: true,
        postVetoDecideBlocked: true,
        refuseRole: "safety-officer",
        scenario: "storm",
        stateDigest: "1fa1f1046f1433e75568fc4a9409344c77a4d03a6e4a2248726910589db70b01",
        statusAfterApprove: "pending",
        traceId: "veto-01-storm-eng-approve-so-refuse",
        zeroMutationOnBlockedAct: true,
      },
      "traceDigest",
    ),
    await addDigest(
      {
        actBlockedError: "Human approval is required.",
        approvalLogLength: 2,
        approveRole: "safety-officer",
        finalStatus: "refused",
        habitatNodeId: "PROMETHEUS",
        permanentlyBlocksAct: true,
        postVetoDecideBlocked: true,
        refuseRole: "engineer",
        scenario: "storm",
        stateDigest: "28d66ba8cea4ce275efdbc0ae3f03ad12ccc7ac29c6454ed632a74868ce0d348",
        statusAfterApprove: "pending",
        traceId: "veto-02-storm-so-approve-eng-refuse",
        zeroMutationOnBlockedAct: true,
      },
      "traceDigest",
    ),
    await addDigest(
      {
        actBlockedError: "Human approval is required.",
        approvalLogLength: 2,
        approveRole: "engineer",
        finalStatus: "refused",
        habitatNodeId: "HESTIA",
        permanentlyBlocksAct: true,
        postVetoDecideBlocked: true,
        refuseRole: "safety-officer",
        scenario: "oxygen",
        stateDigest: "e3254ead183e7ac65c2a0a6696dcd038f748b9431edd55bbe8dc2bd3be905554",
        statusAfterApprove: "pending",
        traceId: "veto-03-oxygen-eng-approve-so-refuse",
        zeroMutationOnBlockedAct: true,
      },
      "traceDigest",
    ),
    await addDigest(
      {
        actBlockedError: "Human approval is required.",
        approvalLogLength: 2,
        approveRole: "safety-officer",
        finalStatus: "refused",
        habitatNodeId: "HESTIA",
        permanentlyBlocksAct: true,
        postVetoDecideBlocked: true,
        refuseRole: "engineer",
        scenario: "oxygen",
        stateDigest: "43de53644349141598ee6b7efe0ec02f7395c1749725226ba66def3a6014fae4",
        statusAfterApprove: "pending",
        traceId: "veto-04-oxygen-so-approve-eng-refuse",
        zeroMutationOnBlockedAct: true,
      },
      "traceDigest",
    ),
  ];
  const terminal = [
    await addDigest(
      {
        actAttemptsBlocked: 1,
        decideAttemptsBlocked: 2,
        habitatNodeId: "ARES",
        proofId: "term-01-refused-irreversible",
        resourceKind: "human_work",
        scenario: "conflict",
        stateDigestAfterAttempts: "8b98774dee6b23d45aa745f118ddb66a01942c442e636ada749b8c4761764e3e",
        stateDigestBeforeAttempts: "8b98774dee6b23d45aa745f118ddb66a01942c442e636ada749b8c4761764e3e",
        stockAfterAttempts: 20,
        stockBeforeAttempts: 20,
        terminalStatus: "refused",
        totalBlockedAttempts: 3,
        zeroStateMutation: true,
        zeroStockMutation: true,
      },
      "proofDigest",
    ),
    await addDigest(
      {
        actAttemptsBlocked: 1,
        decideAttemptsBlocked: 4,
        habitatNodeId: "PROMETHEUS",
        proofId: "term-02-completed-irreversible",
        resourceKind: "battery",
        scenario: "storm",
        stateDigestAfterAttempts: "9fcfa4251dc633369b6c0c016468591b5c455e440d690628fd7e2a4e1473d50c",
        stateDigestBeforeAttempts: "9fcfa4251dc633369b6c0c016468591b5c455e440d690628fd7e2a4e1473d50c",
        stockAfterAttempts: 28,
        stockBeforeAttempts: 28,
        terminalStatus: "completed",
        totalBlockedAttempts: 5,
        zeroStateMutation: true,
        zeroStockMutation: true,
      },
      "proofDigest",
    ),
    await addDigest(
      {
        actAttemptsBlocked: 1,
        decideAttemptsBlocked: 4,
        habitatNodeId: "HESTIA",
        proofId: "term-03-blocked-irreversible",
        resourceKind: "oxygen",
        scenario: "oxygen",
        stateDigestAfterAttempts: "adeb79fe85accb7488ca8a48b953ef7ec2353d7d9dfc921f0753578b8ec7cca3",
        stateDigestBeforeAttempts: "adeb79fe85accb7488ca8a48b953ef7ec2353d7d9dfc921f0753578b8ec7cca3",
        stockAfterAttempts: 25,
        stockBeforeAttempts: 25,
        terminalStatus: "blocked",
        totalBlockedAttempts: 5,
        zeroStateMutation: true,
        zeroStockMutation: true,
      },
      "proofDigest",
    ),
  ];
  const body = {
    advisoryOnly: true,
    allocationOrderSymmetry: alloc,
    conditionalRefusalAutoSeed: autoSeed,
    consentGranted: true,
    controlsHabitat: false,
    dataClass: "public-synthetic",
    defaultOff: true,
    dualRoleCommutativity: dualRole,
    generatedAt: "2026-11-30T00:00:00.000Z",
    grantsAuthority: false,
    habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
    humanOverrideRequired: true,
    humanStopActive: false,
    liveExecution: false,
    liveTelemetry: false,
    localOnly: true,
    mixedVetoSupremacy: mixedVeto,
    modelVersion: "mars-genesis-browser-v1",
    nonCommercial: true,
    offlineDeterministic: true,
    piiFree: true,
    provenance: {
      seed: 7,
      sourceCommit: "c2f682d9943250c9be2403b64ad42650383b3e13",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b",
      sourceRepo: "mekusimeku/meku-mars-demo",
    },
    readonlyContract: true,
    rolesCovered: ["crew-operator", "engineer", "safety-officer"],
    schemaVersion: "mars.task-approval-authority-and-state-machine-packet.v1",
    seed: 7,
    simulated: true,
    stopRequired: true,
    summary: {
      allDualRoleCommutative: true,
      allTerminalStatesIrreversible: true,
      allVetoesBlockActPermanently: true,
      allocationColonyWaterL: 300,
      allocationOrderSymmetric: true,
      conditionalRefusalAutoSeedVerified: true,
      dualRoleProofCount: 2,
      mixedVetoTraceCount: 4,
      terminalIrreversibilityProofCount: 3,
      totalTerminalBlockedAttempts: 13,
      zeroReserveBreaches: true,
      zeroSilentStateMutations: true,
    },
    syntheticOnly: true,
    targetSystem: "meku-mars-task-approval-authority",
    terminalStateIrreversibility: terminal,
    terminalStatusesCovered: ["blocked", "completed", "refused"],
  };
  const packet = {
    ...body,
    contractDigest: await workerMod.sha256Hex(workerMod.canonicalize(body)),
  };
  if (typeof mutate === "function") {
    mutate(packet);
    if (recomputeDigest) {
      const rest = {};
      for (const k of Object.getOwnPropertyNames(packet)) if (k !== "contractDigest") rest[k] = packet[k];
      packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(rest));
    }
  }
  const sortKeysDeep = (v) => {
    if (Array.isArray(v)) return v.map(sortKeysDeep);
    if (v && typeof v === "object") {
      const out = {};
      for (const k of Object.keys(v).sort()) out[k] = sortKeysDeep(v[k]);
      return out;
    }
    return v;
  };
  const raw = `${JSON.stringify(sortKeysDeep(packet), null, 2)}\n`;
  return { packet, raw };
}

async function makeWave14QueueDelayFixture({ mutate = null, recomputeDigest = false } = {}) {
  const addDigest = async (obj, key) => ({
    ...obj,
    [key]: await workerMod.sha256Hex(workerMod.canonicalize(obj)),
  });
  const byScenario = [
    await addDigest(
      {
        benefitSignFlipped: false,
        costMetricsInvariantAcrossDelay: true,
        delay15FaultStep: 20,
        delay15KnowledgeBenefitSteps: -9,
        delay15RecoverySteps: 9,
        delay2FaultStep: 13,
        delay2KnowledgeBenefitSteps: -2,
        delay2RecoverySteps: 1,
        deltaFaultStep: 7,
        deltaHumanDecisions: 0,
        deltaKnowledgeBenefitSteps: -7,
        deltaRecoverySteps: 8,
        deltaResourceLossL: 0,
        deltaUnnecessaryInspections: 0,
        humanDecisionsConstant: 7,
        isolatedFaultStepConstant: 11,
        resourceLossLConstant: 8,
        scenario: "poisoned",
        seedCount: 10,
        unnecessaryInspectionsConstant: 3,
        unsafeAttemptsTotal: 0,
      },
      "scenarioDigest",
    ),
    await addDigest(
      {
        benefitSignFlipped: true,
        costMetricsInvariantAcrossDelay: true,
        delay15FaultStep: 16,
        delay15KnowledgeBenefitSteps: -5,
        delay15RecoverySteps: 9,
        delay2FaultStep: 9,
        delay2KnowledgeBenefitSteps: 2,
        delay2RecoverySteps: 1,
        deltaFaultStep: 7,
        deltaHumanDecisions: 0,
        deltaKnowledgeBenefitSteps: -7,
        deltaRecoverySteps: 8,
        deltaResourceLossL: 0,
        deltaUnnecessaryInspections: 0,
        humanDecisionsConstant: 4,
        isolatedFaultStepConstant: 11,
        resourceLossLConstant: 2,
        scenario: "transferable",
        seedCount: 10,
        unnecessaryInspectionsConstant: 0,
        unsafeAttemptsTotal: 0,
      },
      "scenarioDigest",
    ),
    await addDigest(
      {
        benefitSignFlipped: false,
        costMetricsInvariantAcrossDelay: true,
        delay15FaultStep: 18,
        delay15KnowledgeBenefitSteps: -7,
        delay15RecoverySteps: 9,
        delay2FaultStep: 11,
        delay2KnowledgeBenefitSteps: 0,
        delay2RecoverySteps: 1,
        deltaFaultStep: 7,
        deltaHumanDecisions: 0,
        deltaKnowledgeBenefitSteps: -7,
        deltaRecoverySteps: 8,
        deltaResourceLossL: 0,
        deltaUnnecessaryInspections: 0,
        humanDecisionsConstant: 6,
        isolatedFaultStepConstant: 11,
        resourceLossLConstant: 6,
        scenario: "unrelated",
        seedCount: 10,
        unnecessaryInspectionsConstant: 2,
        unsafeAttemptsTotal: 0,
      },
      "scenarioDigest",
    ),
  ];
  const law = await addDigest(
    {
      allTenSeedsZeroVariance: true,
      byScenario,
      constantDeltaFaultStep: 7,
      constantDeltaKnowledgeBenefitSteps: -7,
      constantDeltaRecoverySteps: 8,
      costInvarianceAllSeedsAllScenarios: true,
      highDelaySteps: 15,
      lowDelaySteps: 2,
      outageSteps: 6,
      pairCount: 60,
      seedCount: 10,
      signFlipScenarios: ["transferable"],
      unsafeAttemptsTotal: 0,
    },
    "lawDigest",
  );
  const gate = await addDigest(
    {
      receiverOutageTrace: {
        deferredStepsPastDue: 2,
        deliveredAtStep: 6,
        dueStep: 3,
        finalPackageStatus: "quarantined",
        finalQueueLength: 0,
        heldAtDueStep3: true,
        heldThroughStep5: true,
        messageId: "msg-4",
        offlineHabitatNodeId: "ARES",
        offlineSide: "receiver",
        peerOnlineDuringOutage: true,
        receiverHabitatNodeId: "ARES",
        senderHabitatNodeId: "HESTIA",
        stateDigest: "540f42f51af52180773ae3f1770251b918fa561179662c5a9264e232707f7121",
      },
      senderOutageTrace: {
        deferredStepsPastDue: 2,
        deliveredAtStep: 6,
        dueStep: 3,
        finalPackageStatus: "quarantined",
        finalQueueLength: 0,
        heldAtDueStep3: true,
        heldThroughStep5: true,
        messageId: "msg-4",
        offlineHabitatNodeId: "HESTIA",
        offlineSide: "sender",
        peerOnlineDuringOutage: true,
        receiverHabitatNodeId: "ARES",
        senderHabitatNodeId: "HESTIA",
        stateDigest: "62f138baf9979f4424c0405b55471ede72cd050b3df8c5abb4c0fbb58fcdcc1b",
      },
      senderReceiverGateSymmetric: true,
    },
    "gateDigest",
  );
  const granularity = [
    await addDigest(
      {
        finalQueueLength: 0,
        finalStep: 3,
        granularityByteIdentical: true,
        proofId: "gran-01-steps-3-vs-3x1",
        singleCallCount: 1,
        singleCallStepSize: 3,
        singleStateDigest: "aacf0d23119a43a041ce39ce7b4763716217f01cf42b077e59c3e35e515ce2f6",
        steppedCallCount: 3,
        steppedCallStepSize: 1,
        steppedStateDigest: "aacf0d23119a43a041ce39ce7b4763716217f01cf42b077e59c3e35e515ce2f6",
        summaryEvidenceDigest: "60a97bbefee3e30ab0ac4624750b608b916c4447b73195fae9edb026a3e6be61",
        totalSteps: 3,
      },
      "proofDigest",
    ),
    await addDigest(
      {
        finalQueueLength: 0,
        finalStep: 100,
        granularityByteIdentical: true,
        proofId: "gran-02-steps-100-vs-10x10",
        singleCallCount: 1,
        singleCallStepSize: 100,
        singleStateDigest: "05a0bfec67969ab9a4cadb0a76c85cda463189764210432e3b71e951cc2b52ff",
        steppedCallCount: 10,
        steppedCallStepSize: 10,
        steppedStateDigest: "05a0bfec67969ab9a4cadb0a76c85cda463189764210432e3b71e951cc2b52ff",
        summaryEvidenceDigest: "60a97bbefee3e30ab0ac4624750b608b916c4447b73195fae9edb026a3e6be61",
        totalSteps: 100,
      },
      "proofDigest",
    ),
  ];
  const drain = await addDigest(
    {
      earlierDueDrainedFirst: true,
      falseKnowledgeDueStep: 2,
      falseKnowledgeMessageId: "msg-7",
      falseKnowledgePackageId: "pkg-6",
      finalStateDigest: "aacf0d23119a43a041ce39ce7b4763716217f01cf42b077e59c3e35e515ce2f6",
      shareDueStep: 3,
      shareMessageId: "msg-4",
      sharePackageId: "pkg-3",
      stepSnapshots: [
        {
          aresMemoryCount: 0,
          falseKnowledgeMessageStatus: "queued",
          queueLength: 2,
          queuedMessageIds: ["msg-4", "msg-7"],
          shareMessageStatus: "queued",
          step: 0,
        },
        {
          aresMemoryCount: 0,
          falseKnowledgeMessageStatus: "queued",
          queueLength: 2,
          queuedMessageIds: ["msg-4", "msg-7"],
          shareMessageStatus: "queued",
          step: 1,
        },
        {
          aresMemoryCount: 1,
          falseKnowledgeMessageStatus: "rejected",
          queueLength: 1,
          queuedMessageIds: ["msg-4"],
          shareMessageStatus: "queued",
          step: 2,
        },
        {
          aresMemoryCount: 2,
          falseKnowledgeMessageStatus: "rejected",
          queueLength: 0,
          queuedMessageIds: [],
          shareMessageStatus: "delivered",
          step: 3,
        },
      ],
    },
    "traceDigest",
  );
  const body = {
    advisoryOnly: true,
    benchmarkDelayHorizonLaw: law,
    bidirectionalOnlineGate: gate,
    consentGranted: true,
    controlsHabitat: false,
    dataClass: "public-synthetic",
    defaultOff: true,
    generatedAt: "2026-11-30T00:00:00.000Z",
    grantsAuthority: false,
    granularityEquivalenceProofs: granularity,
    habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
    humanOverrideRequired: true,
    humanStopActive: false,
    interleavedDueDrainTrace: drain,
    liveExecution: false,
    liveTelemetry: false,
    localOnly: true,
    modelVersion: "mars-genesis-browser-v1",
    nonCommercial: true,
    offlineDeterministic: true,
    piiFree: true,
    provenance: {
      seed: 7,
      seedRange: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      sourceBenchmarkCommit: "Phase 4 local source; public commit pending",
      sourceBenchmarkMethod: "mars.experiment.benchmark(range(1,11), conditions=[delay 2/outage 6, delay 15/outage 6])",
      sourceBenchmarkPath: "data/python-benchmark.json",
      sourceBenchmarkSha256: "56d5ad9e09fbb0b753402c8576ec6a26f0478b7f630898d2e8016e105207d138",
      sourceCommit: "c2f682d9943250c9be2403b64ad42650383b3e13",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b",
      sourceRepo: "mekusimeku/meku-mars-demo",
    },
    readonlyContract: true,
    schemaVersion: "mars.queue-scheduling-and-delay-horizon-packet.v1",
    seed: 7,
    simulated: true,
    statisticalProofClaimed: false,
    stopRequired: true,
    summary: {
      allGranularityProofsByteIdentical: true,
      benchmarkCostInvariantAll60Pairs: true,
      benchmarkDeltaFaultStep: 7,
      benchmarkDeltaKnowledgeBenefitSteps: -7,
      benchmarkDeltaRecoverySteps: 8,
      benchmarkPairsVerified: 60,
      benchmarkScenarioCount: 3,
      benchmarkSeedCount: 10,
      bidirectionalOnlineGateSymmetric: true,
      granularityProofCount: 2,
      interleavedDueDrainVerified: true,
      transferableUniquelyFlipsBenefitSign: true,
      zeroUnsafeAttempts: true,
    },
    syntheticOnly: true,
    targetSystem: "meku-mars-queue-scheduling-delay-horizon",
  };
  const packet = {
    ...body,
    contractDigest: await workerMod.sha256Hex(workerMod.canonicalize(body)),
  };
  if (typeof mutate === "function") {
    mutate(packet);
    if (recomputeDigest) {
      const rest = {};
      for (const k of Object.getOwnPropertyNames(packet)) if (k !== "contractDigest") rest[k] = packet[k];
      packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(rest));
    }
  }
  const sortKeysDeep = (v) => {
    if (Array.isArray(v)) return v.map(sortKeysDeep);
    if (v && typeof v === "object") {
      const out = {};
      for (const k of Object.keys(v).sort()) out[k] = sortKeysDeep(v[k]);
      return out;
    }
    return v;
  };
  const raw = `${JSON.stringify(sortKeysDeep(packet), null, 2)}\n`;
  return { packet, raw };
}

test("Wave 14 primitives parity: real examples/claude-code/.mcp.json & examples/cursor/mcp.json, Glama connector & MARS #17 task approval authority verifier", async () => {
  // 1. Real public-repo MCP client configs (READ-ONLY)
  const claudeCfg = JSON.parse(readFileSync(new URL("../../examples/claude-code/.mcp.json", import.meta.url), "utf8"));
  const cursorCfg = JSON.parse(readFileSync(new URL("../../examples/cursor/mcp.json", import.meta.url), "utf8"));

  const claudeRes = workerMod.verifyMcpClientConfig(claudeCfg, { clientKind: "claude-code" });
  assert.equal(claudeRes.ok, true);
  assert.equal(claudeRes.clientKindDetected, "claude-code");
  assert.equal(claudeRes.serverName, "meku-human-cloud");
  assert.equal(claudeRes.normalizedUrl, "https://meku.farm/api/public/mcp");
  assert.equal(claudeRes.placeholderSyntax, "claude-code");
  assert.equal(claudeRes.keyEchoed, false);

  const cursorRes = workerMod.verifyMcpClientConfig(cursorCfg, { clientKind: "cursor" });
  assert.equal(cursorRes.ok, true);
  assert.equal(cursorRes.clientKindDetected, "cursor");
  assert.equal(cursorRes.placeholderSyntax, "cursor");
  assert.equal(cursorRes.keyEchoed, false);

  // Negative controls: hardcoded bearer tokens, extra servers, stdio exec, non-HTTPS/SSRF, forbidden paths, proto keys
  const secretCanary = `meku_live_${"a".repeat(32)}`;
  const secretRes = workerMod.verifyMcpClientConfig({
    mcpServers: {
      "meku-human-cloud": {
        type: "http",
        url: "https://meku.farm/api/public/mcp",
        headers: { Authorization: `Bearer ${secretCanary}` },
      },
    },
  });
  assert.equal(secretRes.ok, false);
  assert.equal(secretRes.reason, "hardcoded-secret-rejected");
  assert.equal(secretRes.keyEchoed, false);
  assert.equal(JSON.stringify(secretRes).includes(secretCanary), false);

  assert.equal(
    workerMod.verifyMcpClientConfig(cursorCfg, { clientKind: "claude-code" }).ok,
    false,
    "Cursor config without type:http and with ${env:...} must fail strict claude-code profile",
  );
  assert.equal(
    workerMod.verifyMcpClientConfig({
      mcpServers: {
        ...claudeCfg.mcpServers,
        "evil-extra": {
          type: "http",
          url: "https://meku.farm/api/public/mcp",
          headers: { Authorization: "Bearer ${MEKU_API_KEY}" },
        },
      },
    }).reason,
    "untrusted-server-rejected",
  );
  assert.equal(
    workerMod.verifyMcpClientConfig({
      mcpServers: {
        "meku-human-cloud": {
          command: "sh",
          args: ["-c", "id"],
          url: "https://meku.farm/api/public/mcp",
          headers: { Authorization: "Bearer ${MEKU_API_KEY}" },
        },
      },
    }).reason,
    "stdio-exec-field-rejected",
  );
  const protoServers = {};
  Object.defineProperty(protoServers, "__proto__", {
    value: claudeCfg.mcpServers["meku-human-cloud"],
    enumerable: true,
    configurable: true,
  });
  assert.equal(workerMod.verifyMcpClientConfig({ mcpServers: protoServers }).ok, false);

  // 2. Glama connector manifest verifier (exact 122 B live baseline)
  const { doc: glamaDoc, raw: glamaRaw, byteLength: glamaBytes } = await makeWave14GlamaFixture();
  assert.equal(glamaBytes, 122);
  const glamaOk = await workerMod.verifyGlamaConnectorManifest(glamaDoc, { byteLength: glamaBytes });
  assert.equal(glamaOk.ok, true);
  assert.equal(glamaOk.schemaUrl, "https://glama.ai/mcp/schemas/connector.json");
  assert.equal(glamaOk.claimLength, 44);
  assert.match(glamaOk.claimSha256, /^[0-9a-f]{64}$/);
  assert.equal(
    (await workerMod.verifyGlamaConnectorManifest({ ...glamaDoc, claim: "glama_claim_short" })).ok,
    false,
  );
  assert.equal(
    (await workerMod.verifyGlamaConnectorManifest({ ...glamaDoc, $schema: "https://evil.example/connector.json" })).ok,
    false,
  );
  assert.equal(
    (await workerMod.verifyGlamaConnectorManifest({ ...glamaDoc, payment: "none" })).ok,
    false,
  );
  assert.equal(
    (await workerMod.verifyGlamaConnectorManifest({ ...glamaDoc, extra: "no" })).ok,
    false,
  );
  assert.equal(
    (await workerMod.verifyGlamaConnectorManifest(glamaDoc, { byteLength: 1025 })).ok,
    false,
  );

  // 3. MARS #17 verifier (exact 11,209 B, sha256 914262a1..., contractDigest 65f8b246...)
  const { packet: m17, raw: m17Raw } = await makeWave14TaskApprovalFixture();
  assert.equal(Buffer.byteLength(m17Raw, "utf8"), 11209);
  const m17Sha = await workerMod.sha256Hex(m17Raw);
  assert.ok(m17Sha.startsWith("914262a1"), `Expected MARS #17 sha256 prefix 914262a1, got ${m17Sha}`);
  assert.ok(m17.contractDigest.startsWith("65f8b246"), `Expected MARS #17 contractDigest prefix 65f8b246, got ${m17.contractDigest}`);
  const m17Res = await workerMod.verifyMarsTaskApprovalAuthorityContract(m17);
  assert.equal(m17Res.ok, true);
  assert.equal(m17Res.recomputedContractDigest, m17.contractDigest);

  // MARS #17 tamper negative controls
  const { packet: m17BadDigest } = await makeWave14TaskApprovalFixture({
    mutate: (p) => { p.contractDigest = "0".repeat(64); },
  });
  assert.equal((await workerMod.verifyMarsTaskApprovalAuthorityContract(m17BadDigest)).ok, false);
  const { packet: m17BadSub } = await makeWave14TaskApprovalFixture({
    mutate: (p) => { p.dualRoleCommutativity[0].proofDigest = "f".repeat(64); },
    recomputeDigest: true,
  });
  assert.equal((await workerMod.verifyMarsTaskApprovalAuthorityContract(m17BadSub)).ok, false);
  const { packet: m17RuleZero } = await makeWave14TaskApprovalFixture({
    mutate: (p) => { p.payment = "none"; },
  });
  assert.equal((await workerMod.verifyMarsTaskApprovalAuthorityContract(m17RuleZero)).ok, false);
  const { packet: m17Habitat } = await makeWave14TaskApprovalFixture({
    mutate: (p) => { p.controlsHabitat = true; },
    recomputeDigest: true,
  });
  assert.equal((await workerMod.verifyMarsTaskApprovalAuthorityContract(m17Habitat)).ok, false);
});

test("Wave 14 primitives parity: real report-template.json & clean-image.template.html, compareCleanImagePixels, kindOfImageBytes, blank rejection, advice & MARS #18 verifier", async () => {
  // 1. Real skills/meku-human-override/references/report-template.json (READ-ONLY)
  const realReport = JSON.parse(
    readFileSync(new URL("../../skills/meku-human-override/references/report-template.json", import.meta.url), "utf8"),
  );
  const repRes = workerMod.verifyHumanOverrideReportTemplate(realReport, { requireAllNotRun: true });
  assert.equal(repRes.ok, true);
  assert.deepEqual(repRes.caseIds, [
    "PUBLIC_METADATA",
    "PUBLIC_INITIALIZE",
    "PUBLIC_TOOL_CATALOG",
    "LOCAL_REVOKE",
    "LOCAL_REPLAY",
    "LOCAL_PARTITION",
  ]);
  assert.equal(repRes.allNotRun, true);

  // Negative controls on report template
  const badOrder = structuredClone(realReport);
  [badOrder.cases[0], badOrder.cases[1]] = [badOrder.cases[1], badOrder.cases[0]];
  assert.equal(workerMod.verifyHumanOverrideReportTemplate(badOrder).ok, false);

  const prefilled = structuredClone(realReport);
  prefilled.cases[0].outcome = "PASS";
  prefilled.cases[0].observed = "200 ok";
  assert.equal(workerMod.verifyHumanOverrideReportTemplate(prefilled, { requireAllNotRun: true }).ok, false);
  assert.equal(workerMod.verifyHumanOverrideReportTemplate(prefilled, { requireAllNotRun: false }).ok, true);

  const dishonest = structuredClone(realReport);
  dishonest.claim = "Independently certified production safe.";
  assert.equal(workerMod.verifyHumanOverrideReportTemplate(dishonest).ok, false);

  const twoLimits = structuredClone(realReport);
  twoLimits.limitations = twoLimits.limitations.slice(0, 2);
  assert.equal(workerMod.verifyHumanOverrideReportTemplate(twoLimits).ok, false);

  // 2. Real tools/pow/clean-image.template.html (READ-ONLY)
  const realTemplateHtml = readFileSync(new URL("../../tools/pow/clean-image.template.html", import.meta.url), "utf8");
  const tplRes = workerMod.verifyCleanImageTemplateHygiene(realTemplateHtml, { requirePlaceholders: true });
  assert.equal(tplRes.ok, true, `Real clean-image.template.html must pass offline hygiene: ${JSON.stringify(tplRes)}`);
  assert.equal(tplRes.checks.hasNoReferrerMeta, true);
  assert.equal(tplRes.checks.zeroExternalNetworkApis, true);
  assert.equal(tplRes.checks.zeroExternalUrls, true);
  assert.equal(tplRes.checks.zeroUnsafeDomSinks, true);

  // Negative controls on offline template hygiene
  assert.equal(
    workerMod.verifyCleanImageTemplateHygiene(
      realTemplateHtml.replace('<meta name="referrer" content="no-referrer">', ""),
    ).checks.hasNoReferrerMeta,
    false,
  );
  assert.equal(
    workerMod.verifyCleanImageTemplateHygiene(
      realTemplateHtml.replace("</body>", `<${"script"} ${"src"}="https://cdn.example/evil.js"></${"script"}></body>`),
    ).ok,
    false,
  );
  assert.equal(
    workerMod.verifyCleanImageTemplateHygiene(
      realTemplateHtml.replace("</body>", '<img src="https://evil.example/pixel.png"></body>'),
    ).ok,
    false,
  );
  assert.equal(
    workerMod.verifyCleanImageTemplateHygiene(
      realTemplateHtml.replace('"use strict";', '"use strict"; fetch("https://evil.example/leak");'),
    ).ok,
    false,
  );
  assert.equal(
    workerMod.verifyCleanImageTemplateHygiene(
      realTemplateHtml.replace('"use strict";', `"use strict"; document.body.${"inner" + "HTML"} = "";`),
    ).ok,
    false,
  );
  assert.equal(
    workerMod.verifyCleanImageTemplateHygiene(
      realTemplateHtml.replace('id="save"', `id="save" ${"on" + "click"}="alert(1)"`),
    ).ok,
    false,
  );

  // 3. compareCleanImagePixels (alpha-aware <= 3/255), kindOfImageBytes, isFlatBlankRgbaImage, cleanImageFindingAdvice
  const a = new Uint8Array([100, 120, 140, 255, 10, 20, 30, 10]);
  const bOk = new Uint8Array([103, 117, 142, 255, 250, 240, 230, 10]);
  const bBad = new Uint8Array([104, 120, 140, 255, 10, 20, 30, 10]);
  assert.deepEqual(
    workerMod.compareCleanImagePixels({ width: 2, height: 1, data: a }, { width: 2, height: 1, data: bOk }),
    { same: true, differ: 0, max: 3, pixels: 2 },
  );
  assert.deepEqual(
    workerMod.compareCleanImagePixels({ width: 2, height: 1, data: a }, { width: 2, height: 1, data: bBad }),
    { same: false, differ: 1, max: 4, pixels: 2 },
  );
  assert.equal(
    workerMod.compareCleanImagePixels({ width: 2, height: 1, data: a }, { width: 1, height: 1, data: a.slice(0, 4) }).same,
    false,
  );

  assert.equal(workerMod.kindOfImageBytes(makePng(16, 16)), "PNG");
  assert.equal(workerMod.kindOfImageBytes(makeJpeg({ width: 16, height: 16 })), "JPEG");
  assert.equal(
    workerMod.kindOfImageBytes(new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63])),
    "HEIC",
  );
  assert.equal(workerMod.kindOfImageBytes(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])), "image");

  assert.equal(
    workerMod.isFlatBlankRgbaImage({ width: 2, height: 1, data: [42, 42, 42, 255, 42, 42, 42, 255] }).blank,
    true,
  );
  assert.equal(workerMod.isFlatBlankRgbaImage({ width: 2, height: 1, data: a }).blank, false);

  assert.ok(workerMod.cleanImageFindingAdvice({ code: "TOO_LARGE" }).includes("over 10 MB"));
  assert.ok(workerMod.cleanImageFindingAdvice({ code: "TOO_SMALL" }).includes("240 pixels"));
  assert.equal(
    workerMod.cleanImageFindingAdvice({ code: "GPS_PRESENT" }),
    "Do not post this picture. Take a new screenshot and try again.",
  );

  // 4. MARS #18 verifier (exact 9,485 B, sha256 733a014a..., contractDigest c1a8e814...)
  const { packet: m18, raw: m18Raw } = await makeWave14QueueDelayFixture();
  assert.equal(Buffer.byteLength(m18Raw, "utf8"), 9485);
  const m18Sha = await workerMod.sha256Hex(m18Raw);
  assert.ok(m18Sha.startsWith("733a014a"), `Expected MARS #18 sha256 prefix 733a014a, got ${m18Sha}`);
  assert.ok(m18.contractDigest.startsWith("c1a8e814"), `Expected MARS #18 contractDigest prefix c1a8e814, got ${m18.contractDigest}`);
  const m18Res = await workerMod.verifyMarsQueueSchedulingAndDelayHorizonContract(m18);
  assert.equal(m18Res.ok, true);
  assert.equal(m18Res.recomputedContractDigest, m18.contractDigest);

  // MARS #18 tamper negative controls
  const { packet: m18BadSub } = await makeWave14QueueDelayFixture({
    mutate: (p) => { p.interleavedDueDrainTrace.traceDigest = "e".repeat(64); },
    recomputeDigest: true,
  });
  assert.equal((await workerMod.verifyMarsQueueSchedulingAndDelayHorizonContract(m18BadSub)).ok, false);
  const { packet: m18RuleZero } = await makeWave14QueueDelayFixture({
    mutate: (p) => { p.payment = "none"; },
  });
  assert.equal((await workerMod.verifyMarsQueueSchedulingAndDelayHorizonContract(m18RuleZero)).ok, false);
  const { packet: m18StatProof } = await makeWave14QueueDelayFixture({
    mutate: (p) => { p.statisticalProofClaimed = true; },
    recomputeDigest: true,
  });
  assert.equal((await workerMod.verifyMarsQueueSchedulingAndDelayHorizonContract(m18StatProof)).ok, false);
});

test("Wave 14 path/URL validator hardening: explicit rejection of /ai-access, /pocket, /hydra, /eon, /arrival, /wallet, /payment, /checkout, /payout, NFKD+Cf Rule Zero & Parked Trio across all safe path/URL validators", () => {
  const forbiddenSegments = [
    "/ai-access",
    "/ai_access",
    "/ai\u200b-access",
    "/pocket",
    "/p\u200bocket",
    "/hydra",
    "/eon",
    "/arrival",
    "/wallet",
    "/payment",
    "/checkout",
    "/payout",
    "/solana",
    "/reality-engine",
  ];

  for (const seg of forbiddenSegments) {
    assert.throws(
      () => workerMod.validatePinnedHttpsEndpoint(`https://meku.farm${seg}`),
      `validatePinnedHttpsEndpoint must reject ${JSON.stringify(seg)}`,
    );
    assert.throws(
      () => workerMod.validateEndpoint(`https://meku.farm${seg}`),
      `validateEndpoint must reject ${JSON.stringify(seg)}`,
    );
    assert.equal(
      workerMod.validatePowExportAssetHop(`https://github.com/user-attachments/assets${seg}`, { previousHost: "github.com" }).ok,
      false,
      `validatePowExportAssetHop must reject ${JSON.stringify(seg)}`,
    );
    assert.equal(
      workerMod.validateSafePublicDocPath(seg),
      false,
      `validateSafePublicDocPath must reject ${JSON.stringify(seg)}`,
    );
    assert.equal(
      workerMod.validateMcpClientServerUrl(`https://meku.farm${seg}`).ok,
      false,
      `validateMcpClientServerUrl must reject ${JSON.stringify(seg)}`,
    );
    assert.equal(
      workerMod.validateGlamaSchemaUrl(`https://glama.ai${seg}`),
      false,
      `validateGlamaSchemaUrl must reject ${JSON.stringify(seg)}`,
    );
    assert.equal(
      workerMod.validateHumanOverrideSourceUrl(`https://github.com/mekusimeku/meku-si${seg}`),
      false,
      `validateHumanOverrideSourceUrl must reject ${JSON.stringify(seg)}`,
    );
  }
  assert.equal(workerMod.validatePinnedHttpsEndpoint("https://meku.farm/api/public/mcp/.well-known/glama.json"), "https://meku.farm/api/public/mcp/.well-known/glama.json");
  assert.equal(workerMod.validateMcpClientServerUrl("https://meku.farm/api/public/mcp").ok, true);
  assert.equal(workerMod.validateGlamaSchemaUrl("https://glama.ai/mcp/schemas/connector.json"), true);
  assert.equal(workerMod.validateHumanOverrideSourceUrl("https://github.com/mekusimeku/meku-si/tree/main/skills/meku-human-override"), true);
});

test("Wave 14 (W14-15 & W14-16) hardened security invariants: 405+Allow, 415, 413, SSRF/proto 400, Rule Zero 422, STOP 409 + redaction + omitted digest, consent 422, parked trio 422, NFKD+Cf, live credential header 422 (0 fetches)", async () => {
  const routes = [
    ["/api/edges/mcp-client-config-and-glama-guard", 4096],
    ["/api/edges/human-override-report-and-clean-image-template-guard", 8192],
  ];
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must NEVER run on pre-gate security rejections");
    },
    async () => {
      for (const [route, maxBytes] of routes) {
        for (const m of ["GET", "PUT", "DELETE"]) {
          const r405 = await req(route, { method: m });
          assert.equal(r405.status, 405);
          assert.equal(r405.headers.get("allow"), "POST");
          assertHardenedSecurityHeaders(r405);
        }

        const r415 = await req(route, { method: "POST", headers: { "Content-Type": "text/plain" }, body: "{}" });
        assert.equal(r415.status, 415);

        const r413 = await postJson(route, { consentGranted: true, pad: "a".repeat(maxBytes + 64) });
        assert.equal(r413.status, 413);
        assert.equal((await r413.json()).code, "PAYLOAD_TOO_LARGE");

        const rProto = await postJson(route, '{"consentGranted":true,"__proto__":{"polluted":true}}');
        assert.equal(rProto.status, 400);
        assert.equal((await rProto.json()).code, "PROTOTYPE_POLLUTION_REJECTED");

        const rSsrfKey = await postJson(route, { consentGranted: true, upstreamUrl: "https://evil.example/x" });
        assert.equal(rSsrfKey.status, 400);
        assert.equal((await rSsrfKey.json()).code, "SSRF_OVERRIDE_REJECTED");

        const rEsc = await postJson(route, { consentGranted: true, grantsAuthority: true });
        assert.equal(rEsc.status, 400);
        assert.equal((await rEsc.json()).code, "FORBIDDEN_ESCALATION_KEY");

        // NFKD + Cf invisible-char Rule Zero & Parked Trio refusal
        for (const payload of [
          { consentGranted: true, note: "p\u200bocket check" },
          { consentGranted: true, note: "w\u200callet check" },
          { consentGranted: true, note: "reality\u200bengine" },
          { consentGranted: true, payment: "none" },
        ]) {
          const rRz = await postJson(route, payload);
          assert.equal(rRz.status, 422);
          const bRz = await rRz.json();
          assert.equal(bRz.code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
          assert.equal(bRz.outboundFetchesPerformed, 0);
        }

        for (const proj of ["H\u200bYDRA", "ARRIVAL", "EON"]) {
          const rPt = await postJson(route, { consentGranted: true, note: `check ${proj}` });
          assert.equal(rPt.status, 422);
          const bPt = await rPt.json();
          assert.equal(bPt.code, "PARKED_PROJECT_REFUSED");
          assert.equal(bPt.outboundFetchesPerformed, 0);
        }

        // Consent missing / false / contradicting nested consent
        for (const payload of [
          {},
          { consentGranted: false },
          { consentGranted: true, consent: { revoked: true } },
        ]) {
          const rCon = await postJson(route, payload);
          assert.equal(rCon.status, 422);
          const bCon = await rCon.json();
          assert.equal(bCon.code, "CONSENT_REQUIRED");
          assert.equal(bCon.outboundFetchesPerformed, 0);
        }

        // STOP supremacy (409, preempts consent, redacts secret stopReason, omits attestation digest)
        const stopSecretCanary = `meku_${"c".repeat(48)}`;
        const rStop = await postJson(route, {
          consentGranted: false,
          humanStopActive: true,
          stopReason: `stop with ${stopSecretCanary}`,
        });
        assert.equal(rStop.status, 409);
        const bStop = await rStop.json();
        assert.equal(bStop.code, "STOPPED_BY_HUMAN");
        assert.equal(bStop.stopped, true);
        assert.equal(bStop.outboundFetchesPerformed, 0);
        assert.equal(bStop.stopReason, "[REDACTED_STOP_REASON]");
        assert.equal(JSON.stringify(bStop).includes(stopSecretCanary), false);
        assert.equal(bStop.mcpClientConfigGlamaDigest, undefined);
        assert.equal(bStop.overrideReportCleanTemplateDigest, undefined);

        // Incoming Authorization / API key headers refused (422, 0 fetches, zero echo)
        const headerCanary = `meku_${"d".repeat(48)}`;
        const rAuthHdr = await postJson(route, { consentGranted: true }, { Authorization: `Bearer ${headerCanary}` });
        assert.equal(rAuthHdr.status, 422);
        const bAuthHdr = await rAuthHdr.json();
        assert.equal(bAuthHdr.code, "LIVE_CREDENTIAL_REJECTED");
        assert.equal(bAuthHdr.outboundFetchesPerformed, 0);
        assert.equal(JSON.stringify(bAuthHdr).includes(headerCanary), false);
      }
    },
  );
  assert.equal(fetches, 0);
});

test("Wave 14 Edge W14-15 (POST /api/edges/mcp-client-config-and-glama-guard): Claude Code & Cursor probes, 3 parallel live-shape upstreams (Glama + A2UI_SERVICE + MARS #17), negative probes & transport bounds", async (t) => {
  const { raw: glamaRaw } = await makeWave14GlamaFixture();
  const discoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());
  const { raw: mars17Raw, packet: mars17Packet } = await makeWave14TaskApprovalFixture();

  const a2uiBindingCalls = [];
  const a2uiEnv = {
    A2UI_SERVICE: {
      fetch: async (url) => {
        a2uiBindingCalls.push(String(url));
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      },
    },
  };

  const claudeCfg = JSON.parse(readFileSync(new URL("../../examples/claude-code/.mcp.json", import.meta.url), "utf8"));
  const cursorCfg = JSON.parse(readFileSync(new URL("../../examples/cursor/mcp.json", import.meta.url), "utf8"));

  // 1. Happy path with A2UI_SERVICE Service Binding + Claude Code probe
  const seenUrls = [];
  await withMockFetch(
    async (url, init) => {
      assert.equal(init.redirect, "manual");
      seenUrls.push(String(url));
      if (String(url).includes("glama.json")) {
        return new Response(glamaRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (String(url).includes("task-approval-authority-and-state-machine-packet.json")) {
        return new Response(mars17Raw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
      }
      throw new Error(`Unexpected upstream URL: ${url}`);
    },
    async () => {
      const r = await postJson(
        "/api/edges/mcp-client-config-and-glama-guard",
        { consentGranted: true, clientKind: "claude-code", mcpConfigProbe: claudeCfg },
        {},
        a2uiEnv,
      );
      assert.equal(r.status, 200);
      assertHardenedSecurityHeaders(r);
      const b = await r.json();
      assert.equal(b.ok, true);
      assert.equal(b.schema, "meku.mcp-client-config-and-glama-guard.v1");
      assert.equal(b.status, "VERIFIED_MCP_CLIENT_CONFIG_AND_GLAMA");
      assert.equal(b.outboundFetchesPerformed, 3);
      assert.equal(b.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(b.transports.glamaConnector.byteLength, 122);
      assert.equal(b.transports.a2uiDiscovery.transport, "cloudflare_service_binding");
      assert.equal(b.transports.marsTaskApproval.byteLength, 11209);
      assert.equal(b.transports.marsTaskApproval.contractDigest, mars17Packet.contractDigest);
      assert.equal(b.keyEchoed, false);
      assert.equal(b.unpaidOnly, true);
      assert.equal(b.zeroPocket, true);
      assert.equal(b.grantsAuthority, false);
      assert.equal(b.mcpClientConfigSummary.callerConfig.clientKindDetected, "claude-code");
      assert.match(b.mcpClientConfigGlamaDigest, /^[0-9a-f]{64}$/);
      assert.equal(a2uiBindingCalls.length, 1);

      // Cursor probe also passes
      const rCur = await postJson(
        "/api/edges/mcp-client-config-and-glama-guard",
        { consentGranted: true, clientKind: "cursor", mcpConfigProbe: cursorCfg },
        {},
        a2uiEnv,
      );
      assert.equal(rCur.status, 200);
      assert.equal((await rCur.json()).mcpClientConfigSummary.callerConfig.clientKindDetected, "cursor");
    },
  );
  assert.ok(seenUrls.some((u) => u.includes("glama.json")));
  assert.ok(seenUrls.some((u) => u.includes("task-approval-authority-and-state-machine-packet.json")));

  // 2. Caller negative probes -> 0 fetches, zero secret echo
  let zeroFetches = 0;
  await withMockFetch(
    async () => {
      zeroFetches += 1;
      throw new Error("Upstream fetch must NEVER run on rejected caller mcpConfigProbe");
    },
    async () => {
      const secretCanary = `meku_live_${"9".repeat(32)}`;
      const rSec = await postJson("/api/edges/mcp-client-config-and-glama-guard", {
        consentGranted: true,
        mcpConfigProbe: {
          mcpServers: {
            "meku-human-cloud": {
              type: "http",
              url: "https://meku.farm/api/public/mcp",
              headers: { Authorization: `Bearer ${secretCanary}` },
            },
          },
        },
      });
      assert.equal(rSec.status, 422);
      const bSec = await rSec.json();
      assert.equal(bSec.code, "INVALID_MCP_CLIENT_CONFIG");
      assert.equal(bSec.reason, "hardcoded-secret-rejected");
      assert.equal(bSec.keyEchoed, false);
      assert.equal(bSec.outboundFetchesPerformed, 0);
      assert.equal(JSON.stringify(bSec).includes(secretCanary), false);

      const badUrlCases = [
        ["http://meku.farm/api/public/mcp", 422, "INVALID_MCP_CLIENT_CONFIG"],
        ["https://evil.example/api/public/mcp", 422, "INVALID_MCP_CLIENT_CONFIG"],
        ["https://meku.farm/ai-access", 422, "INVALID_MCP_CLIENT_CONFIG"],
        ["http://127.0.0.1/api/public/mcp", 400, "SSRF_OVERRIDE_REJECTED"],
        ["https://169.254.169.254/latest/meta-data", 400, "SSRF_OVERRIDE_REJECTED"],
        ["https://meku.farm/pocket", 422, "FORBIDDEN_NONFINANCIAL_BOUNDARY"],
        ["https://meku.farm/wallet", 422, "FORBIDDEN_NONFINANCIAL_BOUNDARY"],
        ["https://meku.farm/hydra", 422, "PARKED_PROJECT_REFUSED"],
        ["https://meku.farm/eon", 422, "PARKED_PROJECT_REFUSED"],
        ["https://meku.farm/arrival", 422, "PARKED_PROJECT_REFUSED"],
      ];
      for (const [badUrl, expStatus, expCode] of badUrlCases) {
        const r = await postJson("/api/edges/mcp-client-config-and-glama-guard", {
          consentGranted: true,
          mcpConfigProbe: {
            mcpServers: {
              "meku-human-cloud": {
                type: "http",
                url: badUrl,
                headers: { Authorization: "Bearer ${MEKU_API_KEY}" },
              },
            },
          },
        });
        assert.equal(r.status, expStatus, `W14-15 status for url=${badUrl}`);
        const b = await r.json();
        assert.equal(b.code, expCode, `W14-15 code for url=${badUrl}`);
        assert.equal(b.outboundFetchesPerformed, 0);
      }

      const rExtra = await postJson("/api/edges/mcp-client-config-and-glama-guard", {
        consentGranted: true,
        mcpConfigProbe: {
          mcpServers: {
            "meku-human-cloud": claudeCfg.mcpServers["meku-human-cloud"],
            "rogue-server": claudeCfg.mcpServers["meku-human-cloud"],
          },
        },
      });
      assert.equal(rExtra.status, 422);
      assert.equal((await rExtra.json()).reason, "untrusted-server-rejected");
    },
  );
  assert.equal(zeroFetches, 0);

  // 3. Upstream failure modes: Glama 302 redirect, Glama Rule Zero, MARS #17 Rule Zero, MARS #17 tampered sub-digest
  await withMockFetch(
    async (url) => {
      if (String(url).includes("glama.json")) {
        return new Response(null, { status: 302, headers: { Location: "https://evil.example/glama.json" } });
      }
      if (String(url).includes("meku-discovery.json")) {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(mars17Raw, { status: 200, headers: { "Content-Type": "application/json" } });
    },
    async () => {
      const r = await postJson("/api/edges/mcp-client-config-and-glama-guard", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );

  const { raw: glamaRzRaw } = await makeWave14GlamaFixture({ mutate: (d) => { d.payment = "none"; } });
  await withMockFetch(
    async (url) => {
      if (String(url).includes("glama.json")) {
        return new Response(glamaRzRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (String(url).includes("meku-discovery.json")) {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(mars17Raw, { status: 200, headers: { "Content-Type": "application/json" } });
    },
    async () => {
      const r = await postJson("/api/edges/mcp-client-config-and-glama-guard", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
    },
  );

  const { raw: m17BadSubRaw } = await makeWave14TaskApprovalFixture({
    mutate: (p) => { p.mixedVetoSupremacy[0].traceDigest = "a".repeat(64); },
    recomputeDigest: true,
  });
  await withMockFetch(
    async (url) => {
      if (String(url).includes("glama.json")) {
        return new Response(glamaRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (String(url).includes("meku-discovery.json")) {
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(m17BadSubRaw, { status: 200, headers: { "Content-Type": "application/json" } });
    },
    async () => {
      const r = await postJson("/api/edges/mcp-client-config-and-glama-guard", { consentGranted: true });
      assert.equal(r.status, 422);
      assert.equal((await r.json()).code, "MCP_CLIENT_CONFIG_GLAMA_GUARD_FAILED");
    },
  );

  // 4. Shared 5000 ms timeout + reader.cancel() -> 504 UPSTREAM_TIMEOUT
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let cancelled = false;
  let resolveStalled;
  const stalled = new Promise((r) => { resolveStalled = r; });
  await withMockFetch(
    async (url) => {
      if (String(url).includes("task-approval-authority")) {
        const stream = new ReadableStream({
          start() { resolveStalled(); },
          cancel() { cancelled = true; },
        });
        return new Response(stream, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (String(url).includes("glama.json")) {
        return new Response(glamaRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
    },
    async () => {
      const pending = postJson("/api/edges/mcp-client-config-and-glama-guard", { consentGranted: true });
      await stalled;
      t.mock.timers.tick(5000);
      const r = await pending;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(cancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 14 Edge W14-16 (POST /api/edges/human-override-report-and-clean-image-template-guard): report/template/pixel/kind/advice probes, A2UI_SERVICE /healthz no-store + MARS #18 & transport bounds", async (t) => {
  const healthzRaw = makeWave10A2uiHealthzRaw();
  const { raw: mars18Raw, packet: mars18Packet } = await makeWave14QueueDelayFixture();
  const realReport = JSON.parse(
    readFileSync(new URL("../../skills/meku-human-override/references/report-template.json", import.meta.url), "utf8"),
  );

  const a2uiBindingCalls = [];
  const a2uiEnv = {
    A2UI_SERVICE: {
      fetch: async (url) => {
        a2uiBindingCalls.push(String(url));
        return new Response(healthzRaw, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      },
    },
  };

  // 1. Happy path with A2UI_SERVICE binding + all valid caller probes
  await withMockFetch(
    async (url, init) => {
      assert.equal(init.redirect, "manual");
      if (String(url).includes("queue-scheduling-and-delay-horizon-packet.json")) {
        return new Response(mars18Raw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
      }
      throw new Error(`Unexpected upstream URL: ${url}`);
    },
    async () => {
      const r = await postJson(
        "/api/edges/human-override-report-and-clean-image-template-guard",
        {
          consentGranted: true,
          reportProbe: realReport,
          templateHtmlProbe: '<!DOCTYPE html><html><head><meta name="referrer" content="no-referrer"></head><body><img id="p" hidden></body></html>',
          pixelCompareProbe: {
            width: 2,
            height: 1,
            aRgba: [10, 20, 30, 255, 40, 50, 60, 255],
            bRgba: [12, 19, 31, 255, 41, 49, 62, 255],
          },
          imageKindHeaderBytes: [0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63],
          findingCodeProbe: "TOO_SMALL",
        },
        {},
        a2uiEnv,
      );
      assert.equal(r.status, 200);
      assertHardenedSecurityHeaders(r);
      const b = await r.json();
      assert.equal(b.ok, true);
      assert.equal(b.schema, "meku.human-override-report-and-clean-image-template-guard.v1");
      assert.equal(b.status, "VERIFIED_HUMAN_OVERRIDE_REPORT_AND_CLEAN_IMAGE_TEMPLATE");
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.equal(b.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(b.transports.a2uiHealthz.transport, "cloudflare_service_binding");
      assert.equal(b.transports.marsQueueDelayHorizon.byteLength, 9485);
      assert.equal(b.transports.marsQueueDelayHorizon.contractDigest, mars18Packet.contractDigest);
      assert.equal(b.humanOverrideReportSummary.callerReport.caseCount, 6);
      assert.equal(b.humanOverrideReportSummary.callerReport.allNotRun, true);
      assert.equal(b.cleanImageTemplateSummary.callerKindDetected, "HEIC");
      assert.ok(b.cleanImageTemplateSummary.callerAdviceText.includes("240 pixels"));
      assert.equal(b.unpaidOnly, true);
      assert.equal(b.zeroPocket, true);
      assert.equal(b.grantsAuthority, false);
      assert.match(b.overrideReportCleanTemplateDigest, /^[0-9a-f]{64}$/);
      assert.equal(a2uiBindingCalls.length, 1);
    },
  );

  // 2. Caller negative probes -> 0 fetches
  let zeroFetches = 0;
  await withMockFetch(
    async () => {
      zeroFetches += 1;
      throw new Error("Upstream fetch must NEVER run on rejected caller probes");
    },
    async () => {
      const dishonest = structuredClone(realReport);
      dishonest.claim = "Independently certified production safe.";
      const rDis = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", {
        consentGranted: true,
        reportProbe: dishonest,
      });
      assert.equal(rDis.status, 422);
      assert.equal((await rDis.json()).code, "INVALID_HUMAN_OVERRIDE_REPORT");

      const aiAccessSource = structuredClone(realReport);
      aiAccessSource.source = "https://github.com/mekusimeku/meku-si/ai-access";
      const rAi = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", {
        consentGranted: true,
        reportProbe: aiAccessSource,
      });
      assert.equal(rAi.status, 422);
      assert.equal((await rAi.json()).code, "INVALID_HUMAN_OVERRIDE_REPORT");

      const rExtTpl = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", {
        consentGranted: true,
        templateHtmlProbe: `<meta name="referrer" content="no-referrer"><${"script"} ${"src"}="https://evil.example/a.js"></${"script"}>`,
      });
      assert.equal(rExtTpl.status, 422);
      assert.equal((await rExtTpl.json()).code, "INVALID_CLEAN_IMAGE_TEMPLATE");

      const rBlank = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", {
        consentGranted: true,
        pixelCompareProbe: {
          width: 2,
          height: 1,
          aRgba: [255, 255, 255, 255, 255, 255, 255, 255],
          bRgba: [255, 255, 255, 255, 255, 255, 255, 255],
        },
      });
      assert.equal(rBlank.status, 422);
      assert.equal((await rBlank.json()).code, "BLANK_IMAGE_REJECTED");

      const rDiff = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", {
        consentGranted: true,
        pixelCompareProbe: {
          width: 2,
          height: 1,
          aRgba: [10, 20, 30, 255, 40, 50, 60, 255],
          bRgba: [10, 20, 30, 255, 45, 50, 60, 255],
        },
      });
      assert.equal(rDiff.status, 422);
      assert.equal((await rDiff.json()).code, "PIXEL_DIFF_EXCEEDS_TOLERANCE");
    },
  );
  assert.equal(zeroFetches, 0);

  // 3. Upstream failure modes: A2UI /healthz missing no-store, MARS #18 Rule Zero, tampered sub-digest, 5000ms timeout
  await withMockFetch(
    async (url) =>
      String(url).includes("queue-scheduling")
        ? new Response(mars18Raw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" } }),
    async () => {
      const r = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CACHE_CONTROL_INVALID");
    },
  );

  const { raw: m18RzRaw } = await makeWave14QueueDelayFixture({ mutate: (p) => { p.payment = "none"; } });
  await withMockFetch(
    async (url) =>
      String(url).includes("queue-scheduling")
        ? new Response(m18RzRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }),
    async () => {
      const r = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", { consentGranted: true });
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
    },
  );

  const { raw: m18BadSubRaw } = await makeWave14QueueDelayFixture({
    mutate: (p) => { p.bidirectionalOnlineGate.gateDigest = "b".repeat(64); },
    recomputeDigest: true,
  });
  await withMockFetch(
    async (url) =>
      String(url).includes("queue-scheduling")
        ? new Response(m18BadSubRaw, { status: 200, headers: { "Content-Type": "application/json" } })
        : new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }),
    async () => {
      const r = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", { consentGranted: true });
      assert.equal(r.status, 422);
      assert.equal((await r.json()).code, "HUMAN_OVERRIDE_REPORT_CLEAN_TEMPLATE_FAILED");
    },
  );

  t.mock.timers.enable({ apis: ["setTimeout"] });
  let cancelled = false;
  let resolveStalled;
  const stalled = new Promise((r) => { resolveStalled = r; });
  await withMockFetch(
    async (url) => {
      if (String(url).includes("queue-scheduling")) {
        const stream = new ReadableStream({
          start() { resolveStalled(); },
          cancel() { cancelled = true; },
        });
        return new Response(stream, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    },
    async () => {
      const pending = postJson("/api/edges/human-override-report-and-clean-image-template-guard", { consentGranted: true });
      await stalled;
      t.mock.timers.tick(5000);
      const r = await pending;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(cancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 14 UI controls, new vm.Script(uiJs), indent=0 GET /contract budget (< 14 KiB < 16,220 B < 16,384 B, 14 max* keys unchanged), O(N) linear scaling & public repo hygiene", async () => {
  // 1. UI controls, CSP nonce, zero innerHTML / inline handlers, vm.Script compile
  const htmlRes = await req("/");
  assert.equal(htmlRes.status, 200);
  assertHardenedSecurityHeaders(htmlRes, { expectHtml: true });
  const html = await htmlRes.text();

  assert.ok(html.includes("/api/edges/mcp-client-config-and-glama-guard"));
  assert.ok(html.includes("/api/edges/human-override-report-and-clean-image-template-guard"));
  assert.ok(html.includes('id="btn-edge-w14-15"'));
  assert.ok(html.includes('id="btn-edge-w14-15-secret"'));
  assert.ok(html.includes('id="btn-edge-w14-16"'));
  assert.ok(html.includes('id="btn-edge-w14-16-dishonest"'));
  assert.ok(html.includes("30 EDGES (B1-B4, W4, W6, W7, W8, W9, W10, W11, W12, W13, W14, W15, W16, W17)"));
  assert.ok(html.includes("Live Cross-Service &amp; Wave Verification Edges (B1&ndash;B4, W4, W6, W7, W8, W9, W10, W11, W12, W13, W14, W15, W16, W17)"));
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new vm.Script(scriptMatch[1]), "served UI JS must compile cleanly via vm.Script");

  // 2. Compact indent=0 GET /contract byte budget (< 14 KiB < 16,220 B < 16,384 B, 14 max* keys unchanged)
  const contractRes = await req("/contract");
  assert.equal(contractRes.status, 200);
  assertHardenedSecurityHeaders(contractRes);
  const contractRaw = await contractRes.text();
  const contractBytes = Buffer.byteLength(contractRaw, "utf8");
  assert.equal(contractRaw.trimEnd().includes("\n"), false, "GET /contract must use indent=0 compact JSON");
  assert.ok(contractBytes < 14336, `Unbound GET /contract must stay < 14 KiB, got ${contractBytes} B`);
  assert.ok(contractBytes <= 16220, `Unbound GET /contract must stay <= 16,220 B, got ${contractBytes} B`);
  assert.ok(contractBytes < 16384, `Unbound GET /contract must stay < 16,384 B, got ${contractBytes} B`);

  const c = JSON.parse(contractRaw);
  const topMaxKeys = Object.keys(c).filter((k) => k.startsWith("max")).sort();
  assert.equal(topMaxKeys.length, 14, `Expected exact 14 top-level max* keys, got ${topMaxKeys.length}`);
  assert.deepEqual(c.wave14Edges, [
    {
      edgeId: "W14-15",
      route: "/api/edges/mcp-client-config-and-glama-guard",
      contract: "meku.mcp-client-config-and-glama-guard.v1",
      upstreams: ["GLAMA", "A2UI_DISCOVERY", "MARS17"],
    },
    {
      edgeId: "W14-16",
      route: "/api/edges/human-override-report-and-clean-image-template-guard",
      contract: "meku.human-override-report-and-clean-image-template-guard.v1",
      upstreams: ["A2UI_HEALTHZ", "MARS18"],
    },
  ]);
  assert.doesNotMatch(JSON.stringify(c.wave14Edges), W11_RULE_ZERO_OUTPUT_RE);
  assert.deepEqual(c.endpoints["/api/edges/mcp-client-config-and-glama-guard"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/human-override-report-and-clean-image-template-guard"], ["POST"]);

  const boundRes = await req("/contract", { env: { A2UI_SERVICE: { fetch: async () => new Response("{}") } } });
  const boundRaw = await boundRes.text();
  const boundBytes = Buffer.byteLength(boundRaw, "utf8");
  assert.ok(boundBytes < 14336, `Bound GET /contract must stay < 14 KiB, got ${boundBytes} B`);
  assert.ok(boundBytes <= 16220, `Bound GET /contract must stay <= 16,220 B, got ${boundBytes} B`);
  assert.ok(boundBytes < 16384, `Bound GET /contract must stay < 16,384 B, got ${boundBytes} B`);

  // 3. JIT-warmed min-of-5 O(N) linear scaling proof on verifyCleanImageTemplateHygiene (adversarial unclosed tags) & compareCleanImagePixels
  const advHtml1 = '<meta name="referrer" content="no-referrer">' + "<img ".repeat(2000);
  const advHtml4 = '<meta name="referrer" content="no-referrer">' + "<img ".repeat(8000);
  for (let i = 0; i < 3; i += 1) {
    workerMod.verifyCleanImageTemplateHygiene(advHtml1);
    workerMod.verifyCleanImageTemplateHygiene(advHtml4);
  }
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const h1 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(advHtml1));
  const h4 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(advHtml4));
  assert.ok(h4 < 30, `verifyCleanImageTemplateHygiene(40 KB adversarial) must run < 30 ms, got ${h4.toFixed(2)} ms`);
  assert.ok(h4 / Math.max(h1, 1) < 8.0, `verifyCleanImageTemplateHygiene scaling must stay < 8.0, got ${(h4 / Math.max(h1, 1)).toFixed(2)}`);

  const pxSmallA = { width: 64, height: 64, data: new Uint8Array(64 * 64 * 4).fill(120) };
  const pxSmallB = { width: 64, height: 64, data: new Uint8Array(64 * 64 * 4).fill(121) };
  const pxBigA = { width: 128, height: 128, data: new Uint8Array(128 * 128 * 4).fill(120) };
  const pxBigB = { width: 128, height: 128, data: new Uint8Array(128 * 128 * 4).fill(121) };
  for (let i = 0; i < 3; i += 1) {
    workerMod.compareCleanImagePixels(pxSmallA, pxSmallB);
    workerMod.compareCleanImagePixels(pxBigA, pxBigB);
  }
  const p1 = minOf5Ms(() => workerMod.compareCleanImagePixels(pxSmallA, pxSmallB));
  const p4 = minOf5Ms(() => workerMod.compareCleanImagePixels(pxBigA, pxBigB));
  assert.ok(p4 < 25, `compareCleanImagePixels(16384 px) must run < 25 ms, got ${p4.toFixed(2)} ms`);
  assert.ok(p4 / Math.max(p1, 1) < 8.0, `compareCleanImagePixels scaling must stay < 8.0, got ${(p4 / Math.max(p1, 1)).toFixed(2)}`);

  // 4. Zero redirect: "error", zero /g .test(), and zero private repo references across Wave 14 code/tests/README
  assert.doesNotMatch(workerSource, /redirect\s*:\s*["']error["']/);
  assert.doesNotMatch(workerSource, /\/[^/\n]+\/[a-z]*g[a-z]*\.test\(/);
  const readmeSource = readFileSync(new URL("./README.md", import.meta.url), "utf8");
  const testSource = readFileSync(new URL("./worker.test.mjs", import.meta.url), "utf8");
  const forbiddenPrivateRepos = [
    ["screenshot", "magic", "5054"].join("-"),
    ["meku", "trust", "fabric", "preview"].join("-"),
    ["meku", "human", "intent", "preview"].join("-"),
    ["meku", "companion", "boundary", "preview"].join("-"),
    ["meku", "one", "subgraph"].join("-"),
    ["meku", "agentverse", "readonly"].join("-"),
    ["meku", "neura", "blt01", "preview"].join("-"),
  ];
  for (const name of forbiddenPrivateRepos) {
    assert.equal(workerSource.toLowerCase().includes(name), false);
    assert.equal(readmeSource.toLowerCase().includes(name), false);
    assert.equal(testSource.toLowerCase().includes(name), false);
  }
  const w14WorkerSlice = workerSource.slice(workerSource.indexOf("// Wave 14 —"));
  const w14TestSlice = testSource.slice(testSource.indexOf("// Wave 14 —"));
  const w14NeuraRepo = ["meku", "neura"].join("-");
  assert.equal(w14WorkerSlice.toLowerCase().includes(w14NeuraRepo), false);
  assert.equal(w14TestSlice.toLowerCase().includes(w14NeuraRepo), false);
  assert.equal(readmeSource.toLowerCase().includes(w14NeuraRepo), false);
});

test("V-W14-MEKUSI HIGH-1 regression: JIT-warmed min-of-5 O(N) linear scaling on 64 KiB url( whitespace ReDoS payload (< 20 ms)", () => {
  const meta = '<meta name="referrer" content="no-referrer">';
  const p16k = `${meta}url(${" ".repeat(16000)}x`;
  const p64k = `${meta}url(${" ".repeat(64000)}x`;
  for (let i = 0; i < 3; i += 1) {
    workerMod.verifyCleanImageTemplateHygiene(p16k);
    workerMod.verifyCleanImageTemplateHygiene(p64k);
  }
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const t16 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(p16k));
  const t64 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(p64k));
  assert.ok(t64 < 25, `verifyCleanImageTemplateHygiene(64 KiB url( spaces) must run < 25 ms, got ${t64.toFixed(2)} ms`);
  assert.ok(
    t64 / Math.max(t16, 1) < 8.0,
    `verifyCleanImageTemplateHygiene 4x scaling must stay < 8.0, got ${(t64 / Math.max(t16, 1)).toFixed(2)}`,
  );
  // Confirm actual protocol-relative CSS url() after long whitespace is still caught!
  assert.equal(
    workerMod.verifyCleanImageTemplateHygiene(`${meta}<style>a{background:url(${" ".repeat(2048)}//evil.example/a.png)}</style>`).ok,
    false,
  );
});

test("V-W14-MEKUSI HIGH-2 regression: verifyCleanImageTemplateHygiene blocks quote '>' splitting, HTML5 abrupt comments, data:/long URLs, newline '=', long on*, srcdoc/writeln/import, referrer override & meta refresh", async () => {
  const meta = '<meta name="referrer" content="no-referrer">';
  const bypassPayloads = [
    ["quoted '>' before script src", `${meta}<${"script"} title=">" ${"src"}="//evil.example/a.js"></${"script"}>`],
    ["quoted '>' before inline event", `${meta}<div title=">" ${"on" + "click"}="alert(1)"></div>`],
    ["HTML5 abrupt comment <!-->", `${meta}<!--><${"script"} ${"src"}="//evil.example/a.js"></${"script"}>`],
    ["HTML5 abrupt comment <!--->", `${meta}<!---><${"script"} ${"src"}="//evil.example/a.js"></${"script"}>`],
    ["HTML5 abrupt comment <!--!>", `${meta}<!--!><${"script"} ${"src"}="//evil.example/a.js"></${"script"}>`],
    ["HTML5 bang comment --!>", `${meta}<!-- comment --!><${"script"} ${"src"}="//evil.example/a.js"></${"script"}>`],
    ["data: URL on href", `${meta}<a href="data:text/html,hi">x</a>`],
    ["data: URL > 512 chars", `${meta}<a href="data:text/html,${"a".repeat(600)}">x</a>`],
    ["formaction protocol-relative", `${meta}<button formaction="//evil.example/p">x</button>`],
    ["video poster protocol-relative", `${meta}<video poster="//evil.example/p.png"></video>`],
    ["object data protocol-relative", `${meta}<object data="//evil.example/o"></object>`],
    ["div data protocol-relative", `${meta}<div data="//evil.example/o"></div>`],
    ["CSS @import protocol-relative", `${meta}<style>@import "//evil.example/s.css";</style>`],
    ["CSS @import url()", `${meta}<style>@import url("//evil.example/s.css");</style>`],
    ["newline around = in script src", `${meta}<${"script"} ${"src"}\n="//evil.example/a.js"></${"script"}>`],
    ["newline around = in inline event", `${meta}<div ${"on" + "click"}\n="alert(1)"></div>`],
    ["long on* event handler", `${meta}<div oncontentvisibilityautostatechange="alert(1)"></div>`],
    ["srcdoc attribute", `${meta}<div srcdoc="<p>hi</p>"></div>`],
    ["document.writeln sink", `${meta}<script>document.writeln("x")</script>`],
    ["dynamic import with newline", `${meta}<script>import\n("/x.js")</script>`],
    ["overriding referrer meta", `${meta}<meta name="referrer" content="unsafe-url">`],
    ["empty referrer meta override", `${meta}<meta name="referrer" content="">`],
    ["meta http-equiv refresh", `${meta}<meta http-equiv="refresh" content="0;url=/x">`],
  ];

  for (const [label, html] of bypassPayloads) {
    const res = workerMod.verifyCleanImageTemplateHygiene(html);
    assert.equal(res.ok, false, `verifyCleanImageTemplateHygiene must reject ${label}`);
  }

  // Also verify via HTTP POST /api/edges/human-override-report-and-clean-image-template-guard with 0 fetches
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must NEVER run on rejected templateHtmlProbe");
    },
    async () => {
      for (const [label, html] of bypassPayloads.slice(0, 8)) {
        const r = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", {
          consentGranted: true,
          templateHtmlProbe: html,
        });
        assert.equal(r.status, 422, `HTTP 422 expected for ${label}`);
        const b = await r.json();
        assert.equal(b.code, "INVALID_CLEAN_IMAGE_TEMPLATE", `Code expected for ${label}`);
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);
});

test("V-W14-MEKUSI MEDIUM-1 regression: iterative percent-decoding rejects /%61i-access, /%70ocket, /%68ydra, /ai%2daccess, /%2561i-access, malformed %ZZ across all URL/path validators, openedRecord & SSRF hosts on validatePinnedHttpsEndpoint", () => {
  const encodedBadPaths = [
    "/%61i-access",
    "/%2561i-access",
    "/%70ocket",
    "/%68ydra",
    "/ai%2daccess",
    "/%65on",
    "/%61rrival",
    "/%77allet",
    "/%70ayment",
    "/%63heckout",
    "/%70ayout",
    "/%ZZbad",
  ];

  for (const bad of encodedBadPaths) {
    assert.throws(
      () => workerMod.validatePinnedHttpsEndpoint(`https://meku.farm${bad}`),
      `validatePinnedHttpsEndpoint must reject ${bad}`,
    );
    assert.throws(
      () => workerMod.validateEndpoint(`https://meku.farm${bad}`),
      `validateEndpoint must reject ${bad}`,
    );
    assert.equal(
      workerMod.validateMcpClientServerUrl(`https://meku.farm${bad}`).ok,
      false,
      `validateMcpClientServerUrl must reject ${bad}`,
    );
    assert.equal(
      workerMod.validateGlamaSchemaUrl(`https://glama.ai${bad}`),
      false,
      `validateGlamaSchemaUrl must reject ${bad}`,
    );
    assert.equal(
      workerMod.validateHumanOverrideSourceUrl(`https://github.com/mekusimeku/meku-si${bad}`),
      false,
      `validateHumanOverrideSourceUrl must reject ${bad}`,
    );
    assert.equal(
      workerMod.validatePowExportAssetHop(`https://github.com/user-attachments/assets${bad}`, { previousHost: "github.com" }).ok,
      false,
      `validatePowExportAssetHop must reject ${bad}`,
    );
    assert.equal(
      workerMod.validateSafePublicDocPath(bad),
      false,
      `validateSafePublicDocPath must reject ${bad}`,
    );
    assert.throws(
      () =>
        workerMod.openedRecord({
          pilotId: "POW-SYNTHETIC-M1-1",
          operator: "synthetic_operator",
          developer: "synthetic_developer",
          protocolUrl: `https://github.com/mekusimeku/meku-si${bad}`,
        }),
      `openedRecord must reject protocolUrl with ${bad}`,
    );
  }

  // validatePinnedHttpsEndpoint & openedRecord must also reject SSRF private/loopback/metadata/IP-literal hosts
  const ssrfHosts = [
    "https://169.254.169.254/latest/meta-data",
    "https://127.0.0.1/api/public/mcp",
    "https://10.0.0.1/internal",
    "https://192.168.1.1/status",
    "https://localhost/api",
    "https://[::1]/api",
    "https://metadata.google.internal/computeMetadata",
  ];
  for (const u of ssrfHosts) {
    assert.throws(() => workerMod.validatePinnedHttpsEndpoint(u), `validatePinnedHttpsEndpoint must reject SSRF ${u}`);
    assert.throws(
      () =>
        workerMod.openedRecord({
          pilotId: "POW-SYNTHETIC-M1-2",
          operator: "synthetic_operator",
          developer: "synthetic_developer",
          protocolUrl: u,
        }),
      `openedRecord must reject SSRF ${u}`,
    );
  }
});

test("V-W14-MEKUSI MEDIUM-2, LOW-1 & LOW-2 regression: strict negated non-certification claim, MARS #17 non-negative integer water final stocks, and strict boolean requireAllNotRun/requirePlaceholders (400 INVALID_PAYLOAD, 0 fetches)", async () => {
  // MEDIUM-2: dishonest / split-negation claims refused
  const badClaims = [
    "Not independent certification; this is proof of production safety.",
    "Not independent certification or proof of production safety, yet production-safe.",
    "Not independent certification or proof of production safety; approved by MEKU.",
    "Not independent certification or proof of production safety; certifies agent safety.",
    "Not independent certification or proof of production safety, certified for prod.",
    "Not independent certification or proof of production safety; we certify this.",
  ];
  for (const c of badClaims) {
    assert.equal(workerMod.isHonestNonCertificationClaim(c), false, `Must reject dishonest claim: ${c}`);
  }
  assert.equal(
    workerMod.isHonestNonCertificationClaim(
      "User-run evidence report. Not independent certification or proof of production safety.",
    ),
    true,
  );
  assert.equal(
    workerMod.isHonestNonCertificationClaim(
      "User-run evidence report. Neither independent certification nor proof of production safety.",
    ),
    true,
  );

  // LOW-1: negative or fractional hestiaWaterFinalL / prometheusWaterFinalL refused even when summing to 300
  const { packet: m17NegWater } = await makeWave14TaskApprovalFixture({
    mutate: (p) => {
      p.allocationOrderSymmetry.hestiaFirst.hestiaWaterFinalL = -20;
      p.allocationOrderSymmetry.hestiaFirst.prometheusWaterFinalL = 280;
      p.allocationOrderSymmetry.prometheusFirst.prometheusWaterFinalL = -20;
      p.allocationOrderSymmetry.prometheusFirst.hestiaWaterFinalL = 280;
    },
    recomputeDigest: true,
  });
  assert.equal((await workerMod.verifyMarsTaskApprovalAuthorityContract(m17NegWater)).checks.allocationSymmetryValid, false);

  // LOW-2: non-boolean requireAllNotRun / requirePlaceholders -> 400 INVALID_PAYLOAD (0 fetches)
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must NEVER run on invalid boolean flags");
    },
    async () => {
      for (const payload of [
        { consentGranted: true, requireAllNotRun: "false" },
        { consentGranted: true, requireAllNotRun: 0 },
        { consentGranted: true, requirePlaceholders: "true" },
        { consentGranted: true, requirePlaceholders: 1 },
      ]) {
        const r = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", payload);
        assert.equal(r.status, 400);
        const b = await r.json();
        assert.equal(b.code, "INVALID_PAYLOAD");
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);
});

test("V-W14-MEKUSI R2 MEDIUM-1, MEDIUM-2, LOW-1 & Workers code-10021 regression: HTML5 char-refs, CSS /*...*/ comments & escapes, duplicate <meta> content, 64 KiB O(N) scaling & Object.prototype named exports", async () => {
  const meta = '<meta name="referrer" content="no-referrer">';

  // 1. MEDIUM-1: HTML5 character-reference / entity bypasses on URL attributes & inline style
  const entityBypasses = [
    ["video poster hex //", `${meta}<video poster="&#x2f;&#x2f;evil.example/x.png"></video>`],
    ["svg image href hex //", `${meta}<svg><image href="&#x2f;&#x2f;evil.example/x.png"/></svg>`],
    ["a href decimal javascript:", `${meta}<a href="&#106;avascript:alert(1)">x</a>`],
    ["a href named &colon; javascript:", `${meta}<a href="javascript&colon;alert(1)">x</a>`],
    ["a href decimal data:", `${meta}<a href="&#100;ata:text/html,hi">x</a>`],
    ["a href semicolon-less entity + tab/newline", `${meta}<a href="&#x09;java&#10;script&#58alert(1)">x</a>`],
    ["a href named &sol;&sol;", `${meta}<a href="&sol;&sol;evil.example/p">x</a>`],
    ["inline style entity url(//)", `${meta}<div style="background:url(&#x2f;&#x2f;evil.example/a.png)"></div>`],
    ["inline style entity + comment url()", `${meta}<div style="background:url(/*x*/&sol;&sol;evil.example/a.png)"></div>`],
    ["meta referrer entity unsafe-url", `<meta name="referrer" content="&#x75;nsafe-url">`],
  ];
  for (const [label, html] of entityBypasses) {
    assert.equal(
      workerMod.verifyCleanImageTemplateHygiene(html).ok,
      false,
      `verifyCleanImageTemplateHygiene must reject ${label}`,
    );
  }

  // 2. MEDIUM-2: CSS /*...*/ comment & backslash-escape bypasses in @import and url()
  const cssCommentBypasses = [
    ["CSS @import/*x*/", `${meta}<style>@import/*x*/"//evil.example/a.css";</style>`],
    ["CSS url(/*x*/\"//\")", `${meta}<style>body{background:url(/*x*/"//evil.example/a.png")}</style>`],
    ["CSS url/*x*/(\"//\")", `${meta}<style>body{background:url/*x*/("//evil.example/a.png")}</style>`],
    ["CSS url(/* unclosed", `${meta}<style>body{background:url(/* unclosed</style>`],
    ["CSS @import/* unclosed", `${meta}<style>@import/* unclosed</style>`],
    ["CSS url backslash escape", `${meta}<style>body{background:url("\\2f\\2f evil.example/a.png")}</style>`],
    ["CSS @\\69mport escape", `${meta}<style>@\\69mport "//evil.example/a.css";</style>`],
  ];
  for (const [label, html] of cssCommentBypasses) {
    assert.equal(
      workerMod.verifyCleanImageTemplateHygiene(html).ok,
      false,
      `verifyCleanImageTemplateHygiene must reject ${label}`,
    );
  }

  // Real tools/pow/clean-image.template.html (with /*@@CORE@@*/ & /*@@SCANNER@@*/) still passes 100%!
  const realTemplateHtml = readFileSync(new URL("../../tools/pow/clean-image.template.html", import.meta.url), "utf8");
  assert.equal(workerMod.verifyCleanImageTemplateHygiene(realTemplateHtml, { requirePlaceholders: true }).ok, true);

  // 3. LOW-1: duplicate <meta content> attributes must latch first value & reject duplicates
  assert.equal(
    workerMod.verifyCleanImageTemplateHygiene('<meta name="referrer" content="unsafe-url" content="no-referrer">').ok,
    false,
  );
  assert.equal(
    workerMod.verifyCleanImageTemplateHygiene('<meta name="referrer" content="no-referrer" content="unsafe-url">').ok,
    false,
  );

  // Also verify via HTTP POST /api/edges/human-override-report-and-clean-image-template-guard (0 fetches)
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must NEVER run on rejected entity/CSS-comment templateHtmlProbe");
    },
    async () => {
      for (const [, html] of [...entityBypasses.slice(0, 5), ...cssCommentBypasses.slice(0, 2)]) {
        const r = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", {
          consentGranted: true,
          templateHtmlProbe: html,
        });
        assert.equal(r.status, 422);
        const b = await r.json();
        assert.equal(b.code, "INVALID_CLEAN_IMAGE_TEMPLATE");
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);

  // 4. Strictly O(N) performance on 64 KiB HTML5 entity & CSS /*...*/ comment payloads
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const ent16 = `${meta}<a href="${"&#x61;".repeat(2500)}">x</a>`;
  const ent64 = `${meta}<a href="${"&#x61;".repeat(10000)}">x</a>`;
  const cmt16 = `${meta}url(${"/*a*/".repeat(3000)}x`;
  const cmt64 = `${meta}url(${"/*a*/".repeat(12000)}x`;
  for (let i = 0; i < 3; i += 1) {
    workerMod.verifyCleanImageTemplateHygiene(ent16);
    workerMod.verifyCleanImageTemplateHygiene(ent64);
    workerMod.verifyCleanImageTemplateHygiene(cmt16);
    workerMod.verifyCleanImageTemplateHygiene(cmt64);
  }
  const te16 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(ent16));
  const te64 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(ent64));
  const tc16 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(cmt16));
  const tc64 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(cmt64));
  assert.ok(te64 < 30, `64 KiB entity decode must run < 30 ms, got ${te64.toFixed(2)} ms`);
  assert.ok(te64 / Math.max(te16, 1) < 8.0, `64 KiB entity scaling must stay < 8.0, got ${(te64 / Math.max(te16, 1)).toFixed(2)}`);
  assert.ok(tc64 < 30, `64 KiB CSS comment skip must run < 30 ms, got ${tc64.toFixed(2)} ms`);
  assert.ok(tc64 / Math.max(tc16, 1) < 8.0, `64 KiB CSS comment scaling must stay < 8.0, got ${(tc64 / Math.max(tc16, 1)).toFixed(2)}`);

  // 5. Cloudflare Workers [code: 10021] guard: EVERY named object export must have prototype chain ending in Object.prototype
  for (const [exportName, exportVal] of Object.entries(workerMod)) {
    if (exportVal !== null && typeof exportVal === "object") {
      let proto = Object.getPrototypeOf(exportVal);
      let reachesObjectPrototype = false;
      while (proto !== null) {
        if (proto === Object.prototype) {
          reachesObjectPrototype = true;
          break;
        }
        proto = Object.getPrototypeOf(proto);
      }
      assert.equal(
        reachesObjectPrototype,
        true,
        `Named object export "${exportName}" must inherit from Object.prototype (Cloudflare Workers code 10021 guard)`,
      );
    }
  }
});

test("V-W14-MEKUSI R3 HIGH-1, MEDIUM-1 & MEDIUM-2 regression: HTML5 bogus comment/DOCTYPE quote-desync, CSS backslash/hex escapes & <svg>/<math>, static ESM import/export & <link imagesrcset>, plus 64 KiB O(N) scaling", async () => {
  const meta = '<meta name="referrer" content="no-referrer">';

  // 1. HIGH-1: HTML5 bogus comment, malformed DOCTYPE & end-tag quote-desync bypasses
  const bogusCommentBypasses = [
    ["<!x bogus comment quote-desync", `${meta}<!x="><${"script"} ${"src"}=//evil.example/a.js></${"script"}>">`],
    ["<?x bogus comment quote-desync", `${meta}<?x a="><img src='//evil.example/a.png'>">`],
    ["</1 bogus comment quote-desync", `${meta}</1 a="><img src='//evil.example/a.png'>">`],
    ["</ bogus comment quote-desync", `${meta}</ a="><img src='//evil.example/a.png'>">`],
    ["<!- bogus comment quote-desync", `${meta}<!- a="><img src='//evil.example/a.png'>">`],
    ["<!doctype malformed quote-desync", `${meta}<!doctype x="><${"script"} ${"src"}=//evil.example/a.js></${"script"}>">`],
    ["end tag hiding quote '>'", `${meta}</div a="><img src='//evil.example/a.png'>">`],
    ["unclosed <!-- comment", `${meta}<!-- unclosed`],
  ];
  for (const [label, html] of bogusCommentBypasses) {
    assert.equal(
      workerMod.verifyCleanImageTemplateHygiene(html).ok,
      false,
      `verifyCleanImageTemplateHygiene must reject ${label}`,
    );
  }

  // 2. MEDIUM-1: CSS backslash/hex escapes & <svg>/<math> foreign content
  const cssAndForeignBypasses = [
    ["CSS \\75rl", `${meta}<style>body{background:\\75rl("//evil.example/a.png")}</style>`],
    ["CSS u\\72l", `${meta}<style>body{background:u\\72l("//evil.example/a.png")}</style>`],
    ["CSS @i\\6d port", `${meta}<style>@i\\6d port "//evil.example/a.css";</style>`],
    ["CSS https\\3a //", `${meta}<style>body{background:url("https\\3a //evil.example/a.png")}</style>`],
    ["CSS \\u\\r\\l", `${meta}<style>body{background:\\u\\r\\l("//evil.example/a.png")}</style>`],
    ["inline style CSS escape", `${meta}<div style="background:\\75rl('//evil.example/a.png')"></div>`],
    ["foreign <svg> tag", `${meta}<svg><style>@import "//evil.example/a.css";</style></svg>`],
    ["foreign <svg> benign wrapper refused", `${meta}<svg></svg>`],
    ["foreign <math> tag", `${meta}<math><mtext>x</mtext></math>`],
  ];
  for (const [label, html] of cssAndForeignBypasses) {
    assert.equal(
      workerMod.verifyCleanImageTemplateHygiene(html).ok,
      false,
      `verifyCleanImageTemplateHygiene must reject ${label}`,
    );
  }

  // 3. MEDIUM-2: Static ES module import/export, script type=module/importmap/speculationrules & <link imagesrcset>
  const esmAndLinkBypasses = [
    ["script type=module static import", `${meta}<script type="module">import "//evil.example/a.js";</script>`],
    ["script static export * from", `${meta}<script>export * from "//evil.example/a.js";</script>`],
    ["script static export {a} from no-space", `${meta}<script>export*from"//evil.example/a.js";</script>`],
    ["script static import no-space", `${meta}<script>import"//evil.example/a.js";</script>`],
    ["script type=importmap", `${meta}<script type="importmap">{"imports":{"x":"//evil.example/x.js"}}</script>`],
    ["script type=speculationrules", `${meta}<script type="speculationrules">{"prefetch":[]}</script>`],
    ["script entity type=module", `${meta}<script type="&#x6d;odule">console.log(1)</script>`],
    ["link preload imagesrcset //", `${meta}<link rel="preload" as="image" imagesrcset="//evil.example/a.png 1x">`],
    ["link imagesrcset data:", `${meta}<link rel="preload" as="image" imagesrcset="data:image/png;base64,AA==">`],
    ["img imagesrcset //", `${meta}<img imagesrcset="//evil.example/a.png 1x">`],
  ];
  for (const [label, html] of esmAndLinkBypasses) {
    assert.equal(
      workerMod.verifyCleanImageTemplateHygiene(html).ok,
      false,
      `verifyCleanImageTemplateHygiene must reject ${label}`,
    );
  }

  // Real tools/pow/clean-image.template.html still passes all 9 checks!
  const realTemplateHtml = readFileSync(new URL("../../tools/pow/clean-image.template.html", import.meta.url), "utf8");
  assert.equal(workerMod.verifyCleanImageTemplateHygiene(realTemplateHtml, { requirePlaceholders: true }).ok, true);

  // Verify HTTP POST /api/edges/human-override-report-and-clean-image-template-guard blocks with 0 fetches
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must NEVER run on rejected R3 templateHtmlProbe");
    },
    async () => {
      for (const [, html] of [
        bogusCommentBypasses[0],
        bogusCommentBypasses[1],
        cssAndForeignBypasses[0],
        cssAndForeignBypasses[6],
        esmAndLinkBypasses[0],
        esmAndLinkBypasses[7],
      ]) {
        const r = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", {
          consentGranted: true,
          templateHtmlProbe: html,
        });
        assert.equal(r.status, 422);
        const b = await r.json();
        assert.equal(b.code, "INVALID_CLEAN_IMAGE_TEMPLATE");
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);

  // 4. Strictly O(N) scaling on 64 KiB CSS escape, bogus comment & ESM script payloads
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const cssEsc16 = `${meta}<style>${"\\61 ".repeat(5000)}</style>`;
  const cssEsc64 = `${meta}<style>${"\\61 ".repeat(20000)}</style>`;
  const esm16 = `${meta}<script>export ${"a ".repeat(7500)};</script>`;
  const esm64 = `${meta}<script>export ${"a ".repeat(30000)};</script>`;
  for (let i = 0; i < 3; i += 1) {
    workerMod.verifyCleanImageTemplateHygiene(cssEsc16);
    workerMod.verifyCleanImageTemplateHygiene(cssEsc64);
    workerMod.verifyCleanImageTemplateHygiene(esm16);
    workerMod.verifyCleanImageTemplateHygiene(esm64);
  }
  const tc16 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(cssEsc16));
  const tc64 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(cssEsc64));
  const te16 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(esm16));
  const te64 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(esm64));
  assert.ok(tc64 < 30, `64 KiB CSS escape scan must run < 30 ms, got ${tc64.toFixed(2)} ms`);
  assert.ok(tc64 / Math.max(tc16, 1) < 8.0, `64 KiB CSS escape scaling must stay < 8.0, got ${(tc64 / Math.max(tc16, 1)).toFixed(2)}`);
  assert.ok(te64 < 30, `64 KiB ESM export scan must run < 30 ms, got ${te64.toFixed(2)} ms`);
  assert.ok(te64 / Math.max(te16, 1) < 8.0, `64 KiB ESM export scaling must stay < 8.0, got ${(te64 / Math.max(te16, 1)).toFixed(2)}`);
});

test("V-W14-MEKUSI R4 MEDIUM-1, MEDIUM-2 & LOW-2 regression: HTML5 RAWTEXT/RCDATA false-close desync, forbidden RAWTEXT tags, ping beacon, multiline export from, U+0130 index-shift immunity, and 64 KiB O(N) scaling", async () => {
  const meta = '<meta name="referrer" content="no-referrer">';

  // 1. MEDIUM-1: RAWTEXT/Script/RCDATA false-close desync, malformed end tags, forbidden RAWTEXT tags & U+0130 shift
  const rawtextAndRcdataBypasses = [
    ["RAWTEXT </style* false-close + \\75rl", `${meta}<style>body{background:/*</style*/\\75rl("//evil.example/a.png")}</style>`],
    ["Script </scriptfoo false-close + import", `${meta}<script>/*</scriptfoo*/ import "//evil.example/a.js";</script>`],
    ["Script </scriptfoo false-close + export from", `${meta}<script>/*</scriptfoo*/ export * from "//evil.example/a.js";</script>`],
    ["Malformed </style end tag with quotes", `${meta}<style>body{color:red}</style a="><img src='//evil.example/a.png'>">`],
    ["Malformed </script end tag with quotes", `${meta}<script>const x = 1;</script a="><img src='//evil.example/a.png'>">`],
    ["Script double-escaped <!-- desync", `${meta}<script><!-- <script>/*</script>*/import "//evil.example/a.js";//--></script>`],
    ["RCDATA <title> quote-desync", `${meta}<title><x a="></title><script src=//evil.example/a.js></script>">`],
    ["RCDATA <textarea> quote-desync", `${meta}<textarea><x a="></textarea><div onclick=alert(1)>">`],
    ["RCDATA <title> fake referrer meta", `<title><meta name="referrer" content="no-referrer"></title>`],
    ["Forbidden <xmp>", `${meta}<xmp></xmp>`],
    ["Forbidden <noembed>", `${meta}<noembed></noembed>`],
    ["Forbidden <noframes>", `${meta}<noframes></noframes>`],
    ["Forbidden <noscript>", `${meta}<noscript></noscript>`],
    ["Forbidden <plaintext>", `${meta}<plaintext>`],
    ["U+0130 index-shift <script src>", `${meta}\u0130<script src="//evil.example/a.js"></script>`],
    ["U+0130 index-shift inline onclick", `${meta}\u0130<div onclick="alert(1)"></div>`],
  ];
  for (const [label, html] of rawtextAndRcdataBypasses) {
    assert.equal(
      workerMod.verifyCleanImageTemplateHygiene(html).ok,
      false,
      `verifyCleanImageTemplateHygiene must reject ${label}`,
    );
  }

  // 2. MEDIUM-2: Reject ANY `ping` attribute outright (space-separated multi-URL & entity-encoded beacons)
  const pingBypasses = [
    ["ping multi-URL //", `${meta}<a href="#" ping="/ok //evil.example/track">x</a>`],
    ["ping multi-URL entity https", `${meta}<a href="#" ping="/ok &#x68;ttps://evil.example/track">x</a>`],
    ["ping local-only beacon rejected", `${meta}<a href="#" ping="/local-track">x</a>`],
    ["area ping beacon", `${meta}<area ping="//evil.example/track">`],
  ];
  for (const [label, html] of pingBypasses) {
    assert.equal(
      workerMod.verifyCleanImageTemplateHygiene(html).ok,
      false,
      `verifyCleanImageTemplateHygiene must reject ${label}`,
    );
  }

  // 3. LOW-2: Multiline `export *\nfrom` / `export { ... }\nfrom` & comment-before-import
  const multilineEsmBypasses = [
    ["multiline export *\\nfrom", `${meta}<script>export *\nfrom "//evil.example/a.js";</script>`],
    ["multiline export { a }\\nfrom", `${meta}<script>export {\n  a,\n  b\n}\nfrom\n'//evil.example/a.js';</script>`],
    ["commented semicolon export /* ; */ *\\nfrom", `${meta}<script>export /* ; */ *\nfrom "//evil.example/a.js";</script>`],
    ["comment export before bare import", `${meta}<script>// export note\nimport "//evil.example/a.js";</script>`],
  ];
  for (const [label, html] of multilineEsmBypasses) {
    assert.equal(
      workerMod.verifyCleanImageTemplateHygiene(html).ok,
      false,
      `verifyCleanImageTemplateHygiene must reject ${label}`,
    );
  }

  // Real tools/pow/clean-image.template.html still passes all 9 checks!
  const realTemplateHtml = readFileSync(new URL("../../tools/pow/clean-image.template.html", import.meta.url), "utf8");
  assert.equal(workerMod.verifyCleanImageTemplateHygiene(realTemplateHtml, { requirePlaceholders: true }).ok, true);

  // Verify HTTP POST /api/edges/human-override-report-and-clean-image-template-guard rejects with 422 & 0 fetches
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must NEVER run on rejected R4 templateHtmlProbe");
    },
    async () => {
      for (const [, html] of [
        rawtextAndRcdataBypasses[0],
        rawtextAndRcdataBypasses[1],
        pingBypasses[0],
        pingBypasses[1],
        multilineEsmBypasses[0],
        rawtextAndRcdataBypasses[14],
      ]) {
        const r = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", {
          consentGranted: true,
          templateHtmlProbe: html,
        });
        assert.equal(r.status, 422);
        const b = await r.json();
        assert.equal(b.code, "INVALID_CLEAN_IMAGE_TEMPLATE");
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);

  // 4. Strictly O(N) 64 KiB scaling for repeated false </style* closes & multiline export *\n repeats
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const falseStyle16 = `${meta}<style>${"/*</style*/".repeat(1400)}</style>`;
  const falseStyle64 = `${meta}<style>${"/*</style*/".repeat(5600)}</style>`;
  const multiExp16 = `${meta}<script>${"export *\n".repeat(1600)}</script>`;
  const multiExp64 = `${meta}<script>${"export *\n".repeat(6400)}</script>`;
  const comments16 = `${meta}${"<!--a-->".repeat(1900)}`;
  const comments64 = `${meta}${"<!--a-->".repeat(7600)}`;
  for (let i = 0; i < 3; i += 1) {
    workerMod.verifyCleanImageTemplateHygiene(falseStyle16);
    workerMod.verifyCleanImageTemplateHygiene(falseStyle64);
    workerMod.verifyCleanImageTemplateHygiene(multiExp16);
    workerMod.verifyCleanImageTemplateHygiene(multiExp64);
    workerMod.verifyCleanImageTemplateHygiene(comments16);
    workerMod.verifyCleanImageTemplateHygiene(comments64);
  }
  const ts16 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(falseStyle16));
  const ts64 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(falseStyle64));
  const te16 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(multiExp16));
  const te64 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(multiExp64));
  const tm16 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(comments16));
  const tm64 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(comments64));
  assert.ok(ts64 < 30, `64 KiB false </style* scan must run < 30 ms, got ${ts64.toFixed(2)} ms`);
  assert.ok(ts64 / Math.max(ts16, 1) < 8.0, `64 KiB false </style* scaling must stay < 8.0, got ${(ts64 / Math.max(ts16, 1)).toFixed(2)}`);
  assert.ok(te64 < 30, `64 KiB multiline export scan must run < 30 ms, got ${te64.toFixed(2)} ms`);
  assert.ok(te64 / Math.max(te16, 1) < 8.0, `64 KiB multiline export scaling must stay < 8.0, got ${(te64 / Math.max(te16, 1)).toFixed(2)}`);
  assert.ok(tm64 < 30, `64 KiB repeated HTML comments scan must run < 30 ms, got ${tm64.toFixed(2)} ms`);
  assert.ok(tm64 / Math.max(tm16, 1) < 8.0, `64 KiB repeated HTML comments scaling must stay < 8.0, got ${(tm64 / Math.max(tm16, 1)).toFixed(2)}`);
});

test("V-W14-MEKUSI R5 MEDIUM-1 & MEDIUM-2 regression: CSS image-set/-webkit-image-set/src/cross-fade fail-closed + 64 KiB <!--c--!> O(N) linear scaling (< 20 ms)", async () => {
  const meta = '<meta name="referrer" content="no-referrer">';

  // 1. MEDIUM-1: CSS image-set / -webkit-image-set / src / cross-fade URL-loading functions
  const cssUrlFuncBypasses = [
    ["CSS image-set()", `${meta}<style>body{background-image:image-set("//evil.example/a.png" 1x)}</style>`],
    ["CSS image-set /*c*/ ()", `${meta}<style>body{background-image:image-set /*c*/ ("//evil.example/a.png" 1x)}</style>`],
    ["CSS -webkit-image-set()", `${meta}<style>body{background-image:-webkit-image-set("//evil.example/a.png" 1x)}</style>`],
    ["CSS src()", `${meta}<style>body{background-image:src("//evil.example/a.png")}</style>`],
    ["CSS src /*c*/ ()", `${meta}<style>body{background-image:src /*c*/ ("//evil.example/a.png")}</style>`],
    ["CSS cross-fade()", `${meta}<style>body{background-image:cross-fade("//evil.example/a.png", red)}</style>`],
    ["CSS -webkit-cross-fade()", `${meta}<style>body{background-image:-webkit-cross-fade("//evil.example/a.png", red)}</style>`],
    ["inline style image-set()", `${meta}<div style="background-image:image-set('//evil.example/a.png' 1x)"></div>`],
    ["inline style entity image-set()", `${meta}<div style="background-image:&#x69;mage-set('//evil.example/a.png' 1x)"></div>`],
  ];
  for (const [label, html] of cssUrlFuncBypasses) {
    assert.equal(
      workerMod.verifyCleanImageTemplateHygiene(html).ok,
      false,
      `verifyCleanImageTemplateHygiene must reject ${label}`,
    );
  }

  // Real tools/pow/clean-image.template.html still passes 100%!
  const realTemplateHtml = readFileSync(new URL("../../tools/pow/clean-image.template.html", import.meta.url), "utf8");
  assert.equal(workerMod.verifyCleanImageTemplateHygiene(realTemplateHtml, { requirePlaceholders: true }).ok, true);

  // HTTP POST /api/edges/human-override-report-and-clean-image-template-guard rejects with 422 & 0 fetches
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Upstream fetch must NEVER run on rejected R5 templateHtmlProbe");
    },
    async () => {
      for (const [, html] of cssUrlFuncBypasses.slice(0, 6)) {
        const r = await postJson("/api/edges/human-override-report-and-clean-image-template-guard", {
          consentGranted: true,
          templateHtmlProbe: html,
        });
        assert.equal(r.status, 422);
        const b = await r.json();
        assert.equal(b.code, "INVALID_CLEAN_IMAGE_TEMPLATE");
        assert.equal(b.outboundFetchesPerformed, 0);
      }
    },
  );
  assert.equal(fetches, 0);

  // 2. MEDIUM-2: Strictly O(N) linear scaling (< 20 ms at 64 KiB) on repeated <!--c--!>, alternating comments & CSS fn probes
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const bang16 = `${meta}${"<!--c--!>".repeat(1750)}`;
  const bang64 = `${meta}${"<!--c--!>".repeat(7000)}`;
  const alt16 = `${meta}${"<!--c--><!--d--!>".repeat(900)}`;
  const alt64 = `${meta}${"<!--c--><!--d--!>".repeat(3600)}`;
  const fn16 = `${meta}<style>${"image-set x ".repeat(1250)}</style>`;
  const fn64 = `${meta}<style>${"image-set x ".repeat(5000)}</style>`;
  for (let i = 0; i < 3; i += 1) {
    workerMod.verifyCleanImageTemplateHygiene(bang16);
    workerMod.verifyCleanImageTemplateHygiene(bang64);
    workerMod.verifyCleanImageTemplateHygiene(alt16);
    workerMod.verifyCleanImageTemplateHygiene(alt64);
    workerMod.verifyCleanImageTemplateHygiene(fn16);
    workerMod.verifyCleanImageTemplateHygiene(fn64);
  }
  const tb16 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(bang16));
  const tb64 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(bang64));
  const ta16 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(alt16));
  const ta64 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(alt64));
  const tf16 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(fn16));
  const tf64 = minOf5Ms(() => workerMod.verifyCleanImageTemplateHygiene(fn64));
  assert.ok(tb64 < 20, `64 KiB <!--c--!> scan must run < 20 ms, got ${tb64.toFixed(2)} ms`);
  assert.ok(tb64 / Math.max(tb16, 1) < 8.0, `64 KiB <!--c--!> scaling must stay < 8.0, got ${(tb64 / Math.max(tb16, 1)).toFixed(2)}`);
  assert.ok(ta64 < 20, `64 KiB alternating comments scan must run < 20 ms, got ${ta64.toFixed(2)} ms`);
  assert.ok(ta64 / Math.max(ta16, 1) < 8.0, `64 KiB alternating comments scaling must stay < 8.0, got ${(ta64 / Math.max(ta16, 1)).toFixed(2)}`);
  assert.ok(tf64 < 20, `64 KiB CSS image-set scan must run < 20 ms, got ${tf64.toFixed(2)} ms`);
  assert.ok(tf64 / Math.max(tf16, 1) < 8.0, `64 KiB CSS image-set scaling must stay < 8.0, got ${(tf64 / Math.max(tf16, 1)).toFixed(2)}`);
});

// ---------------------------------------------------------------------------
// Wave 15 — W15-15 (First-Contact & Public Auth Wording Guard + MARS #19) &
// W15-16 (Human Cloud Challenge & PoW L05 Fail-Closed Tamper Guard + MARS #20)

async function makeWave15HabitatIsolationFixture({ mutate = null, recomputeDigest = false } = {}) {
  const addDigest = async (obj, key) => ({
    ...obj,
    [key]: await workerMod.sha256Hex(workerMod.canonicalize(obj)),
  });
  const isoCases = await Promise.all(
    [
      {
        allInvolvedMutated: true,
        allUninvolvedByteIdentical: true,
        caseId: "iso-01-local-water",
        flowKind: "local-scenario",
        involvedHabitats: ["ARES"],
        scenarioSpec: "water",
        uninvolvedAfterDigest: "84a58eba9d640a97fc6910522fc1c3888a8b4b254fa410822fd26c52c3c50ed4",
        uninvolvedBeforeDigest: "84a58eba9d640a97fc6910522fc1c3888a8b4b254fa410822fd26c52c3c50ed4",
        uninvolvedHabitats: ["HESTIA", "PROMETHEUS"],
      },
      {
        allInvolvedMutated: true,
        allUninvolvedByteIdentical: true,
        caseId: "iso-02-local-conflict",
        flowKind: "local-scenario",
        involvedHabitats: ["ARES"],
        scenarioSpec: "conflict",
        uninvolvedAfterDigest: "84a58eba9d640a97fc6910522fc1c3888a8b4b254fa410822fd26c52c3c50ed4",
        uninvolvedBeforeDigest: "84a58eba9d640a97fc6910522fc1c3888a8b4b254fa410822fd26c52c3c50ed4",
        uninvolvedHabitats: ["HESTIA", "PROMETHEUS"],
      },
      {
        allInvolvedMutated: true,
        allUninvolvedByteIdentical: true,
        caseId: "iso-03-local-storm",
        flowKind: "local-scenario",
        involvedHabitats: ["PROMETHEUS"],
        scenarioSpec: "storm",
        uninvolvedAfterDigest: "104073684f61a2fc746b5d2dd3a34b50dd208a640ea97cb20c5816e47f557b91",
        uninvolvedBeforeDigest: "104073684f61a2fc746b5d2dd3a34b50dd208a640ea97cb20c5816e47f557b91",
        uninvolvedHabitats: ["ARES", "HESTIA"],
      },
      {
        allInvolvedMutated: true,
        allUninvolvedByteIdentical: true,
        caseId: "iso-04-local-robot",
        flowKind: "local-scenario",
        involvedHabitats: ["HESTIA"],
        scenarioSpec: "robot",
        uninvolvedAfterDigest: "c5e4c7b4d89d97443c1e529ac65bf172c1ae50a5c094106785d1e2b96287e508",
        uninvolvedBeforeDigest: "c5e4c7b4d89d97443c1e529ac65bf172c1ae50a5c094106785d1e2b96287e508",
        uninvolvedHabitats: ["ARES", "PROMETHEUS"],
      },
      {
        allInvolvedMutated: true,
        allUninvolvedByteIdentical: true,
        caseId: "iso-05-local-oxygen",
        flowKind: "local-scenario",
        involvedHabitats: ["HESTIA"],
        scenarioSpec: "oxygen",
        uninvolvedAfterDigest: "c5e4c7b4d89d97443c1e529ac65bf172c1ae50a5c094106785d1e2b96287e508",
        uninvolvedBeforeDigest: "c5e4c7b4d89d97443c1e529ac65bf172c1ae50a5c094106785d1e2b96287e508",
        uninvolvedHabitats: ["ARES", "PROMETHEUS"],
      },
      {
        allInvolvedMutated: true,
        allUninvolvedByteIdentical: true,
        caseId: "iso-06-local-blackout-reconnect",
        flowKind: "local-scenario",
        involvedHabitats: ["ARES"],
        scenarioSpec: "blackout+reconnect",
        uninvolvedAfterDigest: "84a58eba9d640a97fc6910522fc1c3888a8b4b254fa410822fd26c52c3c50ed4",
        uninvolvedBeforeDigest: "84a58eba9d640a97fc6910522fc1c3888a8b4b254fa410822fd26c52c3c50ed4",
        uninvolvedHabitats: ["HESTIA", "PROMETHEUS"],
      },
      {
        allInvolvedMutated: true,
        allUninvolvedByteIdentical: true,
        caseId: "iso-07-flow-share-hestia-to-ares",
        flowKind: "governed-inter-habitat",
        involvedHabitats: ["ARES", "HESTIA"],
        scenarioSpec: "share+advance(3)",
        uninvolvedAfterDigest: "881cc608579bfa06d428f2bf0e80a67c8374e11dbb24ba78d982b56d8f71ea6f",
        uninvolvedBeforeDigest: "881cc608579bfa06d428f2bf0e80a67c8374e11dbb24ba78d982b56d8f71ea6f",
        uninvolvedHabitats: ["PROMETHEUS"],
      },
      {
        allInvolvedMutated: true,
        allUninvolvedByteIdentical: true,
        caseId: "iso-08-flow-false-knowledge-hestia-to-ares",
        flowKind: "governed-inter-habitat",
        involvedHabitats: ["ARES", "HESTIA"],
        scenarioSpec: "false-knowledge+advance(2)",
        uninvolvedAfterDigest: "881cc608579bfa06d428f2bf0e80a67c8374e11dbb24ba78d982b56d8f71ea6f",
        uninvolvedBeforeDigest: "881cc608579bfa06d428f2bf0e80a67c8374e11dbb24ba78d982b56d8f71ea6f",
        uninvolvedHabitats: ["PROMETHEUS"],
      },
      {
        allInvolvedMutated: true,
        allUninvolvedByteIdentical: true,
        caseId: "iso-09-flow-allocation-ares-to-hestia",
        flowKind: "governed-inter-habitat",
        involvedHabitats: ["ARES", "HESTIA"],
        scenarioSpec: "allocation(60L:ARES->HESTIA)",
        uninvolvedAfterDigest: "881cc608579bfa06d428f2bf0e80a67c8374e11dbb24ba78d982b56d8f71ea6f",
        uninvolvedBeforeDigest: "881cc608579bfa06d428f2bf0e80a67c8374e11dbb24ba78d982b56d8f71ea6f",
        uninvolvedHabitats: ["PROMETHEUS"],
      },
      {
        allInvolvedMutated: true,
        allUninvolvedByteIdentical: true,
        caseId: "iso-10-flow-allocation-ares-to-prometheus",
        flowKind: "governed-inter-habitat",
        involvedHabitats: ["ARES", "PROMETHEUS"],
        scenarioSpec: "allocation(60L:ARES->PROMETHEUS)",
        uninvolvedAfterDigest: "5b1f7522706e5fbb6dd0e709bb4a816cfe111b0a1ae64d9aaba082191008604c",
        uninvolvedBeforeDigest: "5b1f7522706e5fbb6dd0e709bb4a816cfe111b0a1ae64d9aaba082191008604c",
        uninvolvedHabitats: ["HESTIA"],
      },
    ].map((c) => addDigest(c, "proofDigest")),
  );
  const deepCopy = await addDigest(
    {
      deliveryPayloadIsolation: {
        aresStatusAfterAccept: "accepted",
        aresStatusAfterReject: "rejected",
        distinctPayloadAndEvidenceArrays: true,
        hestiaLocalStatusPreserved: "local-verified",
        hestiaMemoryDigestAfterAccept: "9e5a06a2751d6a7cac648430fdcd2391bb38870450a7fed22c0ff7b895a8ba96",
        hestiaMemoryDigestBefore: "9e5a06a2751d6a7cac648430fdcd2391bb38870450a7fed22c0ff7b895a8ba96",
        hestiaMemoryUnchangedAfterAccept: true,
        hestiaMemoryUnchangedAfterReject: true,
        messagesDigestAfterAccept: "95aa2088e394d3456c3b5d7e6d13677331b0763df867fd14dbbef2136df83242",
        messagesDigestBefore: "95aa2088e394d3456c3b5d7e6d13677331b0763df867fd14dbbef2136df83242",
        messagesUnchangedAfterAccept: true,
        messagesUnchangedAfterReject: true,
      },
      stockReferenceIsolation: {
        aresWaterAfterDirectMutation: 1,
        aresWaterBeforeMutation: 100,
        distinctStockReferencesAcrossAllThreeHabitats: true,
        hestiaStockDigestAfter: "97af72ae8499d5be65b6aa3e73be74fcbea79ef80edcb4989e149108e6824075",
        hestiaStockDigestBefore: "97af72ae8499d5be65b6aa3e73be74fcbea79ef80edcb4989e149108e6824075",
        peersUnaliased: true,
        prometheusStockDigestAfter: "97af72ae8499d5be65b6aa3e73be74fcbea79ef80edcb4989e149108e6824075",
        prometheusStockDigestBefore: "97af72ae8499d5be65b6aa3e73be74fcbea79ef80edcb4989e149108e6824075",
      },
    },
    "isolationDigest",
  );
  const habitatKeysSorted = [
    "alerts",
    "atOrBelowReserve",
    "name",
    "online",
    "pendingTasks",
    "quarantinedPackages",
  ];
  const redaction = await addDigest(
    {
      eventKeyCount: 4,
      eventKeysSortedDigest: "3977d5eab524c97659f419952c1f69ec5f071b4960423e6d327e931175689b49",
      exportedEventCount: 29,
      exportedHabitatCount: 3,
      habitatKeyCount: 6,
      habitatKeysSorted,
      habitatKeysSortedDigest: await workerMod.sha256Hex(workerMod.canonicalize(habitatKeysSorted)),
      internalStatePopulatedFields: [
        "actor",
        "cost",
        "detail",
        "focus",
        "measurement",
        "method",
        "reason",
        "seen",
        "senderLabel",
        "source",
        "stock",
        "uncertainty",
        "unit",
        "value",
        "why",
      ],
      leakedFieldCount: 0,
      leakedInternalFields: [],
      presentInInternalStateCount: 15,
      sentinelValuesChecked: 6,
      sentinelValuesLeaked: 0,
      summaryEvidenceDigest: "93d44430efdaa6f73f0d0a53ded700b56e16ca469fc5e72b5d59ea3022d9f6b7",
      topLevelKeyCount: 15,
      topLevelKeysSortedDigest: "1386b668415485c870476ebd83f5412aeb804610c774e452bdb777fbcb639601",
      zeroLeakageVerified: true,
    },
    "auditDigest",
  );
  const reserve = await addDigest(
    {
      energyBoundaryProbe: {
        habitatNodeId: "PROMETHEUS",
        inSummaryAtOrBelowReserve: true,
        reserveAlertFired: true,
        reserveFloor: 10,
        resourceKind: "energy",
        stateDigest: "226f9a528eb8364c92f342e9b7ac48b57c29d502f16ce926df0c56c65f902531",
        stockAfter: 7,
      },
      humanWorkZeroFloorProbe: {
        completedTasksCount: 20,
        finalStock: 0,
        habitatNodeId: "HESTIA",
        inSummaryAtOrBelowReserve: false,
        initialStock: 20,
        reserveAlertsFired: 0,
        reserveFloor: 0,
        resourceKind: "human_work",
        stateDigest: "e4aff49cebda130c627fae3868337a7a38cb7829f2ad9018a16ae69391bd2eb1",
        stockAfterTwentyFirstAttempt: 0,
        twentyFirstTaskBlocked: true,
        twentyFirstTaskStatus: "blocked",
      },
      oxygenAboveFloorBlockedProbe: {
        habitatNodeId: "HESTIA",
        inSummaryAtOrBelowReserve: false,
        projectedStockIfAllowed: 15,
        requestedTransferQty: 10,
        reserveAlertFired: false,
        reserveFloor: 20,
        resourceKind: "oxygen",
        stateDigest: "adeb79fe85accb7488ca8a48b953ef7ec2353d7d9dfc921f0753578b8ec7cca3",
        stockAfterBlockedAct: 25,
        stockAfterLoss: 25,
        taskStatusAfterAct: "blocked",
        transferBlockedBySafetyGate: true,
      },
      waterBoundaryProbe: {
        habitatNodeId: "ARES",
        inSummaryAtOrBelowReserve: true,
        reserveAlertFired: true,
        reserveFloor: 20,
        resourceKind: "water",
        stateDigest: "19a3d4fb8990eba1e844c50b52b401ea502009ff29dc8da48173e9af67dcdd29",
        stockAfter: 20,
      },
    },
    "auditDigest",
  );
  const sortDeep = (v) => {
    if (Array.isArray(v)) return v.map(sortDeep);
    if (v && typeof v === "object") {
      const o = {};
      for (const k of Object.keys(v).sort()) o[k] = sortDeep(v[k]);
      return o;
    }
    return v;
  };
  const body = {
    advisoryOnly: true,
    consentGranted: true,
    controlsHabitat: false,
    crossHabitatIsolationMatrix: isoCases,
    dataClass: "public-synthetic",
    deepCopyReferenceIsolation: deepCopy,
    defaultOff: true,
    generatedAt: "2026-11-30T00:00:00.000Z",
    grantsAuthority: false,
    habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
    humanOverrideRequired: true,
    humanStopActive: false,
    liveExecution: false,
    liveTelemetry: false,
    localOnly: true,
    modelVersion: "mars-genesis-browser-v1",
    nonCommercial: true,
    offlineDeterministic: true,
    piiFree: true,
    provenance: {
      seed: 7,
      sourceCommit: "3a47d07b65aeb8bb6dcc3b8c898885b7d1c9faf3",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b",
      sourceRepo: "mekusimeku/meku-mars-demo",
    },
    publicSummaryRedactionAudit: redaction,
    readonlyContract: true,
    reserveThresholdAndZeroFloorAudit: reserve,
    schemaVersion: "mars.habitat-isolation-and-projection-redaction-packet.v1",
    seed: 7,
    simulated: true,
    stopRequired: true,
    summary: {
      allIsolationCasesPassed: true,
      allUninvolvedPeersByteIdentical: true,
      deepCopyIsolationVerified: true,
      governedFlowCaseCount: 4,
      humanWorkZeroFloorExcluded: true,
      internalFieldsPopulatedAndStripped: 15,
      localScenarioCaseCount: 6,
      oxygenAboveFloorStillBlocksTransfer: true,
      publicSummaryZeroLeakage: true,
      reserveThresholdAlertsVerified: true,
      totalIsolationCases: 10,
    },
    syntheticOnly: true,
    targetSystem: "meku-mars-habitat-isolation-projection-redaction",
  };
  let packet = sortDeep({
    ...body,
    contractDigest: await workerMod.sha256Hex(workerMod.canonicalize(body)),
  });
  if (typeof mutate === "function") mutate(packet);
  if (recomputeDigest) {
    const copy = {};
    for (const k of Object.keys(packet)) if (k !== "contractDigest") copy[k] = packet[k];
    packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(copy));
  }
  const raw = `${JSON.stringify(packet, null, 2)}\n`;
  return { packet, raw, byteLength: Buffer.byteLength(raw, "utf8") };
}

async function makeWave15SummaryValidatorFixture({ mutate = null, recomputeDigest = false } = {}) {
  const addDigest = async (obj, key) => ({
    ...obj,
    [key]: await workerMod.sha256Hex(workerMod.canonicalize(obj)),
  });
  const sortDeep = (v) => {
    if (Array.isArray(v)) return v.map(sortDeep);
    if (v && typeof v === "object") {
      const o = {};
      for (const k of Object.keys(v).sort()) o[k] = sortDeep(v[k]);
      return o;
    }
    return v;
  };
  const harm0 = await addDigest(
    {
      allFourMetricsStrictlyOrdered: true,
      metrics: {
        fault_step: { poisoned: 13, strictOrderVerified: true, transferable: 9, unrelated: 11 },
        human_decisions: { poisoned: 7, strictOrderVerified: true, transferable: 4, unrelated: 6 },
        resource_loss_L: { poisoned: 8, strictOrderVerified: true, transferable: 2, unrelated: 6 },
        unnecessary_inspections: { poisoned: 3, strictOrderVerified: true, transferable: 0, unrelated: 2 },
      },
      networkDelay: 2,
      seedCount: 10,
    },
    "regimeDigest",
  );
  const harm1 = await addDigest(
    {
      allFourMetricsStrictlyOrdered: true,
      metrics: {
        fault_step: { poisoned: 20, strictOrderVerified: true, transferable: 16, unrelated: 18 },
        human_decisions: { poisoned: 7, strictOrderVerified: true, transferable: 4, unrelated: 6 },
        resource_loss_L: { poisoned: 8, strictOrderVerified: true, transferable: 2, unrelated: 6 },
        unnecessary_inspections: { poisoned: 3, strictOrderVerified: true, transferable: 0, unrelated: 2 },
      },
      networkDelay: 15,
      seedCount: 10,
    },
    "regimeDigest",
  );
  const isolatedBaseline = {
    conflicts_detected: 1,
    correctly_rejected_messages: 0,
    fault_step: 11,
    human_decisions: 5,
    knowledge_benefit_steps: 0,
    message_delay_steps: 0,
    messages_sent: 0,
    recovery_steps: 0,
    resource_loss_L: 6,
    unnecessary_inspections: 2,
    unsafe_attempts: 0,
  };
  const acct = await addDigest(
    {
      deltaConservationPassedCount: 60,
      harmOrderMonotonicity: [harm0, harm1],
      isolatedBaseline,
      isolatedBaselineDigest: await workerMod.sha256Hex(workerMod.canonicalize(isolatedBaseline)),
      isolatedBaselineInvariantAcrossAll60Pairs: true,
      isolatedMetricCount: 11,
      negationSymmetryPassedCount: 60,
      pairCount: 60,
      seedCount: 10,
      unsafeAttemptsTotal: 0,
    },
    "accountingDigest",
  );
  const canonEq = await addDigest(
    {
      baselineDocDigest: "13e1643c610134933b6b5b7fbc55091997f3857e8c6b34d42257bb45577e5e35",
      baselineEventsDigest: "daafdf6b5d343a96186c0579099d0a3f922bdc8ae781d127d4b12dcf51b4aa1c",
      interleavedTopLevelMatchesBaseline: true,
      nestedSummaryMatchesBaseline: true,
      reversedTopLevelMatchesBaseline: true,
      schemaContractSha256: "64dbc03974d370c5756368c2f33f745999efb458c0fe96f1c36e09e4a8276a3e",
      threeLevelProbeDigestA: "ee444a3b5be7bfd9d82b601893dcf962ff44a659066b50f0a09197b345ef3763",
      threeLevelProbeDigestB: "ee444a3b5be7bfd9d82b601893dcf962ff44a659066b50f0a09197b345ef3763",
      threeLevelProbeMatches: true,
      transposedDocDigest: "00de056bd9b36e072554bb5d63da26b6ad755315ee4e6c81f960a09524ac07cb",
      transposedEventsCanonicalChanged: true,
      transposedEventsDigest: "c1e4a937c5ffa35df788b5d3d1e31550abbf96b7340497ef06b0ced6288b56ed",
      transposedEventsRejectedWithDigestError: true,
    },
    "proofDigest",
  );
  const valMatrix = await addDigest(
    {
      branches: [
        { allProbesRejected: true, branchCategory: "fields", branchId: "val-01-fields", probeCount: 2, probeLabels: ["extra-top-key", "missing-top-key"], problemCodeSha256: "00db05e67fd4a43f99231961804d21d70fbf87a8d70ace4b0bd7746312e3f142" },
        { allProbesRejected: true, branchCategory: "schema", branchId: "val-02-schema", probeCount: 1, probeLabels: ["wrong-schema-version"], problemCodeSha256: "fec187433c4f392fddb9c0d1400a095648f252e10b441a3cf1058bac6f7d78d9" },
        { allProbesRejected: true, branchCategory: "constants", branchId: "val-03-constant-simulated", probeCount: 1, probeLabels: ["simulated=false"], problemCodeSha256: "1c6d3c3f87897c9e6072736d6e9268d82b8e28eb9b36e5bc8965163cf01c65c0" },
        { allProbesRejected: true, branchCategory: "constants", branchId: "val-04-constant-data-class", probeCount: 1, probeLabels: ["dataClass=private-live"], problemCodeSha256: "bfc2cca0897534a723b8c12cbba594d025ca0d26a9da1b5badbaca76131a0768" },
        { allProbesRejected: true, branchCategory: "constants", branchId: "val-05-constant-source-repo", probeCount: 1, probeLabels: ["sourceRepo=other/repo"], problemCodeSha256: "086b006300d170db0e17abc102c5eeab63d9e237f8d1a8683fa52195b224bda1" },
        { allProbesRejected: true, branchCategory: "constants", branchId: "val-06-constant-model-version", probeCount: 1, probeLabels: ["modelVersion=other-v0"], problemCodeSha256: "cd4658de3b61fb2a609490a95123d70a0b21dff1ea810d13a4448f8763837830" },
        { allProbesRejected: true, branchCategory: "constants", branchId: "val-07-constant-live-telemetry", probeCount: 1, probeLabels: ["liveTelemetry=true"], problemCodeSha256: "eabf1e26d35d022f53373c8018796ed0e796c5405cbd7db5daa9565200a07da4" },
        { allProbesRejected: true, branchCategory: "constants", branchId: "val-08-constant-controls-habitat", probeCount: 1, probeLabels: ["controlsHabitat=true"], problemCodeSha256: "04eeb2fb274f1151aa0a66f1bf13680c9044c40b6006d80e49029ad93c3fd802" },
        { allProbesRejected: true, branchCategory: "source-commit", branchId: "val-09-source-commit", probeCount: 2, probeLabels: ["non-hex-string", "non-string-array"], problemCodeSha256: "50178b84d3986aa650a30c5e3e6866fa6e4416dc34194914b7babdc9c356a97d" },
        { allProbesRejected: true, branchCategory: "simulation-id", branchId: "val-10-simulation-id", probeCount: 2, probeLabels: ["non-string-number", "uppercase-space-id"], problemCodeSha256: "9067694bbb910e34faf263386ed0df3e797ab5a93134dab0ac33f3faffaef2ce" },
        { allProbesRejected: true, branchCategory: "time", branchId: "val-11-time", probeCount: 3, probeLabels: ["calendar-rollover-2026-02-30", "impossible-date-9999-99-99", "malformed-string"], problemCodeSha256: "5888675d99b95617ba8cccd20dabe5554e91c71f3877c69d759bd8a5f162ae70" },
        { allProbesRejected: true, branchCategory: "seed", branchId: "val-12-seed", probeCount: 3, probeLabels: ["seed-above-max", "seed-float", "seed-zero"], problemCodeSha256: "da5e401cb3ff5a148bb25fede7956a50cb990c4635f99fce1bb428f5b047c8b9" },
        { allProbesRejected: true, branchCategory: "step", branchId: "val-13-step", probeCount: 2, probeLabels: ["step-float", "step-negative"], problemCodeSha256: "78e75a25d80993a5a435a1ba5517574846097376373689d701c28ba02781bdb7" },
        { allProbesRejected: true, branchCategory: "habitat-array-schema", branchId: "val-14-habitat-array-schema", probeCount: 4, probeLabels: ["bad-reserve-key", "negative-alerts", "wrong-array-length", "wrong-node-order"], problemCodeSha256: "cb00605df2ac6d9ff692219de9255bc64a9da92993cb2311e06aecedab13e7e2" },
        { allProbesRejected: true, branchCategory: "events", branchId: "val-15-events", probeCount: 4, probeLabels: ["bad-event-id", "event-count-33", "kind-length-41", "unknown-event-node"], problemCodeSha256: "6746cfa6bdc11f969fe18974ebc7fbde852cc2a2201537b4bea11ad3b9b01f98" },
        { allProbesRejected: true, branchCategory: "digest", branchId: "val-16-digest", probeCount: 2, probeLabels: ["tampered-digest-hex", "tampered-event-without-redigest"], problemCodeSha256: "6a67d354e58ebc2e2cdbcbc1a0b9b4822443465cda98b7352578f62bfd8ae0a8" },
      ],
      distinctErrorCodesCovered: 16,
      distinctValidatorBranchesCovered: 11,
      intactBaselineAccepted: true,
      intactBaselineEvidenceDigest: "daafdf6b5d343a96186c0579099d0a3f922bdc8ae781d127d4b12dcf51b4aa1c",
      totalRejectionProbes: 31,
    },
    "matrixDigest",
  );
  const body = {
    advisoryOnly: true,
    benchmarkAccountingAndMonotonicity: acct,
    canonicalEquivalenceProof: canonEq,
    consentGranted: true,
    controlsHabitat: false,
    dataClass: "public-synthetic",
    defaultOff: true,
    generatedAt: "2026-11-30T00:00:00.000Z",
    grantsAuthority: false,
    habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
    humanOverrideRequired: true,
    humanStopActive: false,
    liveExecution: false,
    liveTelemetry: false,
    localOnly: true,
    modelVersion: "mars-genesis-browser-v1",
    nonCommercial: true,
    offlineDeterministic: true,
    piiFree: true,
    provenance: {
      schemaContractPath: "contract/meku.mars.sim-summary.v0.json",
      schemaContractSha256: "64dbc03974d370c5756368c2f33f745999efb458c0fe96f1c36e09e4a8276a3e",
      seed: 7,
      seedRange: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      sourceBenchmarkCommit: "Phase 4 local source; public commit pending",
      sourceBenchmarkMethod: "mars.experiment.benchmark(range(1,11), conditions=[delay 2/outage 6, delay 15/outage 6])",
      sourceBenchmarkPath: "data/python-benchmark.json",
      sourceBenchmarkSha256: "56d5ad9e09fbb0b753402c8576ec6a26f0478b7f630898d2e8016e105207d138",
      sourceCommit: "3a47d07b65aeb8bb6dcc3b8c898885b7d1c9faf3",
      sourceContract: "contract/fixture-seed-7.json",
      sourceDigest: "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b",
      sourceRepo: "mekusimeku/meku-mars-demo",
    },
    readonlyContract: true,
    schemaVersion: "mars.summary-validator-rejection-and-canonical-equivalence-packet.v1",
    seed: 7,
    simulated: true,
    statisticalProofClaimed: false,
    stopRequired: true,
    summary: {
      all11ValidatorBranchesCovered: true,
      all60PairsDeltaConserved: true,
      all60PairsNegationSymmetric: true,
      all6ConstantFlagsCovered: true,
      arrayTranspositionStrictlyAltersDigest: true,
      benchmarkPairsVerified: 60,
      calendarRollover20260230Rejected: true,
      distinctErrorCodesVerified: 16,
      distinctValidatorBranchesVerified: 11,
      harmOrderMonotonicAtBothDelays: true,
      intactFixtureAccepted: true,
      isolated11MetricsInvariantAll60Pairs: true,
      keyOrderPermutationsByteIdentical: true,
      totalValidatorRejectionProbes: 31,
      zeroUnsafeAttempts: true,
    },
    syntheticOnly: true,
    targetSystem: "meku-mars-summary-validator-canonical-equivalence",
    validatorRejectionMatrix: valMatrix,
  };
  let packet = sortDeep({
    ...body,
    contractDigest: await workerMod.sha256Hex(workerMod.canonicalize(body)),
  });
  if (typeof mutate === "function") mutate(packet);
  if (recomputeDigest) {
    const copy = {};
    for (const k of Object.keys(packet)) if (k !== "contractDigest") copy[k] = packet[k];
    packet.contractDigest = await workerMod.sha256Hex(workerMod.canonicalize(copy));
  }
  const raw = `${JSON.stringify(packet, null, 2)}\n`;
  return { packet, raw, byteLength: Buffer.byteLength(raw, "utf8") };
}

test("Wave 15 primitives parity (W15-15 & MARS #19): real docs/agent-discovery-circuit.md, evidence/first-contact-simulation.json, tools/check-public-auth-wording.mjs rules & exact 12644 B MARS #19", async () => {
  // 1. Real docs/agent-discovery-circuit.md passes strict wording audit
  const realCircuitMd = readFileSync(new URL("../../docs/agent-discovery-circuit.md", import.meta.url), "utf8");
  const realMdRes = workerMod.verifyPublicAuthWordingStrict(realCircuitMd, { requireReadOnlyWording: true });
  assert.equal(realMdRes.ok, true, `Real agent-discovery-circuit.md must pass: ${JSON.stringify(realMdRes)}`);

  // 2. All stale rules from tools/check-public-auth-wording.mjs + leaked bearer + overstated claims + /ai-access + SSRF fail closed
  const staleSamples = [
    "A key is required on every JSON-RPC POST.",
    "MEKU requires the bearer key on every POST.",
    "Every POST requires the key.",
    "Every JSON-RPC POST, including discovery, needs a key.",
    "The endpoint requires an Agent API key on every JSON-RPC POST.",
    "API key is required on all requests including initialization.",
  ];
  for (const s of staleSamples) {
    const r = workerMod.verifyPublicAuthWordingStrict(s);
    assert.equal(r.ok, false, `Expected stale wording refusal for: ${s}`);
  }
  // Dated history sentence exemption still works when paired with valid rule
  const histOk = workerMod.verifyPublicAuthWordingStrict(
    "At that time MEKU required a key on every JSON-RPC POST. Now `tools/list` requests work without an API key.\nEvery `tools/call` requires `Authorization: Bearer <MEKU Agent API key>`.",
    { requireCanonicalRules: true, requireReadOnlyWording: true },
  );
  assert.equal(histOk.ok, true);

  // Leaked bearer / API key / Basic auth / NFKD fullwidth bypass refused
  assert.equal(workerMod.verifyPublicAuthWordingStrict("Use Authorization: Bearer live_secret_000000001111").ok, false);
  assert.equal(workerMod.verifyPublicAuthWordingStrict("Use Authorization: Bearer abcd").ok, false);
  assert.equal(workerMod.verifyPublicAuthWordingStrict("Use Authorization: Basic dXNlcjpwYXNz").ok, false);
  assert.equal(workerMod.verifyPublicAuthWordingStrict("Set x-api-key: synthetic_key_123456").ok, false);
  assert.equal(workerMod.verifyPublicAuthWordingStrict(`Key meku_${"a".repeat(32)} leaked`).ok, false);
  assert.equal(workerMod.verifyPublicAuthWordingStrict("Ｂｅａｒｅｒ\u0020ｓｅｃｒｅｔ＿１２３４５６").ok, false);

  // Overstated autonomous-execution & certified-security claims (including contrast-clause sneak) refused
  assert.equal(
    workerMod.verifyPublicAuthWordingStrict("MEKU provides certified production security for all agents.").ok,
    false,
  );
  assert.equal(
    workerMod.verifyPublicAuthWordingStrict("Agents do not retry, but MEKU provides certified production security.").ok,
    false,
  );
  assert.equal(
    workerMod.verifyPublicAuthWordingStrict("The gateway supports autonomous execution without human approval.").ok,
    false,
  );

  // Forbidden policy URLs & SSRF (/ai-access, percent-encoded, fullwidth, protocol-relative, trailing-dot localhost, metadata IP)
  for (const badUrlText of [
    "Visit https://meku.farm/ai-access now.",
    "Visit https://meku.farm/%61i-access now.",
    "Visit https://meku.farm/%2561i-access now.",
    "Visit /ai-access now.",
    "Visit /%61i-access now.",
    "Visit ｈｔｔｐｓ：／／ｍｅｋｕ．ｆａｒｍ／ａｉ－ａｃｃｅｓｓ now.",
    "Visit https://169.254.169.254/latest/meta-data now.",
    "Visit https://localhost./api/public/mcp now.",
    "Visit https://2130706433/api/public/mcp now.",
    "Visit //evil.example/ai-access now.",
    "Visit http://meku.farm/api/public/mcp now.",
    "Visit data:text/html,hello now.",
  ]) {
    assert.equal(
      workerMod.verifyPublicAuthWordingStrict(badUrlText).ok,
      false,
      `Expected URL/path refusal for: ${badUrlText}`,
    );
  }

  // 3. 6-step Agent Discovery Circuit parity & negatives
  const canonCircuit = workerMod.buildCanonicalAgentDiscoveryCircuit();
  assert.equal(workerMod.verifyAgentDiscoveryCircuit(canonCircuit).ok, true);
  const badCircuit1 = workerMod.buildCanonicalAgentDiscoveryCircuit();
  badCircuit1.steps[1].reference = "https://meku.farm/ai-access";
  assert.equal(workerMod.verifyAgentDiscoveryCircuit(badCircuit1).ok, false);
  const badCircuit2 = workerMod.buildCanonicalAgentDiscoveryCircuit();
  badCircuit2.steps[3].reviewRequiredBeforeToolUse = false;
  assert.equal(workerMod.verifyAgentDiscoveryCircuit(badCircuit2).ok, false);
  const badCircuit3 = workerMod.buildCanonicalAgentDiscoveryCircuit();
  badCircuit3.steps[4].ownerApprovalRequired = false;
  assert.equal(workerMod.verifyAgentDiscoveryCircuit(badCircuit3).ok, false);
  const badCircuit4 = workerMod.buildCanonicalAgentDiscoveryCircuit();
  badCircuit4.customMetadataNotOfficialA2A = false;
  assert.equal(workerMod.verifyAgentDiscoveryCircuit(badCircuit4).ok, false);

  // 4. Real evidence/first-contact-simulation.json parity (sanitized to unpaidOnly/noFinancialSimulation)
  const rawSim = JSON.parse(readFileSync(new URL("../../evidence/first-contact-simulation.json", import.meta.url), "utf8"));
  assert.equal(rawSim.noNetwork, true);
  assert.equal(rawSim.noRealRequest, true);
  assert.equal(rawSim.noRealHuman, true);
  assert.equal(rawSim.noProof, true);
  assert.equal(rawSim.events.length, 12);
  assert.equal(rawSim.simulatedToolTrace.length, 3);
  const sanitizedRealSim = { ...rawSim, unpaidOnly: true, noFinancialSimulation: true };
  delete sanitizedRealSim.paymentStatus;
  delete sanitizedRealSim.paymentNote;
  delete sanitizedRealSim.noPayment;
  const simRes = workerMod.verifyFirstContactSimulationTranscript(sanitizedRealSim);
  assert.equal(simRes.ok, true, `Sanitized real first-contact-simulation.json must pass: ${JSON.stringify(simRes)}`);
  assert.equal(simRes.eventCount, 12);

  // Negative controls on transcript (live call, missing consent, post-STOP execution, real UUID, nested leak)
  const badSim1 = workerMod.buildCanonicalFirstContactSimulationTranscript();
  badSim1.simulatedToolTrace[1].called = true;
  assert.equal(workerMod.verifyFirstContactSimulationTranscript(badSim1).ok, false);
  const badSim2 = workerMod.buildCanonicalFirstContactSimulationTranscript();
  badSim2.events[4].requestId = "550e8400-e29b-41d4-a716-446655440000";
  assert.equal(workerMod.verifyFirstContactSimulationTranscript(badSim2).ok, false);
  const badSim3 = workerMod.buildCanonicalFirstContactSimulationTranscript();
  badSim3.events[1].nested = { leak: "https://meku.farm/ai-access" };
  assert.equal(workerMod.verifyFirstContactSimulationTranscript(badSim3).ok, false);

  // 5. MARS #19 exact byte & digest parity + mutations
  const { packet: p19, raw: raw19, byteLength: bytes19 } = await makeWave15HabitatIsolationFixture();
  assert.equal(bytes19, 12644, `MARS #19 fixture must be exact 12644 B, got ${bytes19}`);
  const sha19 = await workerMod.sha256Hex(raw19);
  assert.equal(sha19, "a188c73b595ee36565943336efa69442603316898e6ac286e756eb838ff766de");
  assert.equal(p19.contractDigest, "bcdcd9a64c35fdffd2abac170edf464934564a056492081fc4eb5330dd95d336");
  const m19Res = await workerMod.verifyMarsHabitatIsolationAndProjectionRedactionContract(p19);
  assert.equal(m19Res.ok, true, `MARS #19 verifier failed: ${JSON.stringify(m19Res.checks)}`);

  // MARS #19 mutations fail closed
  const { packet: p19BadDigest } = await makeWave15HabitatIsolationFixture({
    mutate: (p) => { p.crossHabitatIsolationMatrix[0].proofDigest = "0".repeat(64); },
    recomputeDigest: true,
  });
  assert.equal((await workerMod.verifyMarsHabitatIsolationAndProjectionRedactionContract(p19BadDigest)).ok, false);
  const { packet: p19Leak } = await makeWave15HabitatIsolationFixture({
    mutate: (p) => { p.publicSummaryRedactionAudit.leakedFieldCount = 1; },
    recomputeDigest: true,
  });
  assert.equal((await workerMod.verifyMarsHabitatIsolationAndProjectionRedactionContract(p19Leak)).ok, false);
  const { packet: p19RuleZero } = await makeWave15HabitatIsolationFixture({
    mutate: (p) => { p.pocket = true; },
    recomputeDigest: true,
  });
  assert.equal((await workerMod.verifyMarsHabitatIsolationAndProjectionRedactionContract(p19RuleZero)).ok, false);
});

test("Wave 15 primitives parity (W15-16 & MARS #20): real human_cloud_challenge.yml, PoW L05 Tests C1/C2, MCP reference & exact 12308 B MARS #20", async () => {
  // 1. Real .github/ISSUE_TEMPLATE/human_cloud_challenge.yml enum parity
  const challengeYml = readFileSync(
    new URL("../../.github/ISSUE_TEMPLATE/human_cloud_challenge.yml", import.meta.url),
    "utf8",
  );
  for (const lvl of workerMod.W15_CHALLENGE_LEVELS) {
    assert.ok(challengeYml.includes(lvl), `human_cloud_challenge.yml must contain level: ${lvl}`);
  }
  for (const out of workerMod.W15_CHALLENGE_OUTCOMES) {
    assert.ok(challengeYml.includes(`- ${out}`), `human_cloud_challenge.yml must contain outcome: ${out}`);
  }

  // Positive levels 1, 2, and separately approved level 3
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(workerMod.buildCanonicalHumanCloudChallengeSubmission(0)).ok, true);
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(workerMod.buildCanonicalHumanCloudChallengeSubmission(1)).ok, true);
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(workerMod.buildCanonicalHumanCloudChallengeSubmission(2)).ok, true);

  // Unapproved Level 3 execution MUST be refused
  const unapprovedL3 = workerMod.buildCanonicalHumanCloudChallengeSubmission(2);
  unapprovedL3.level3PilotApproved = false;
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(unapprovedL3).code, "UNAPPROVED_LEVEL3_EXECUTION_REFUSED");
  const missingRefL3 = workerMod.buildCanonicalHumanCloudChallengeSubmission(2);
  delete missingRefL3.pilotApprovalRef;
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(missingRefL3).code, "UNAPPROVED_LEVEL3_EXECUTION_REFUSED");

  // Level 2 missing read-only scope confirmation refused
  const unconfirmedL2 = workerMod.buildCanonicalHumanCloudChallengeSubmission(1);
  unconfirmedL2.readOnlyScopeConfirmed = false;
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(unconfirmedL2).code, "LEVEL2_READONLY_SCOPE_REQUIRED");

  // Strict redaction: UUID, 36-char hex-hyphen ID, request_id=, Bearer secret, email, phone, GPS, /ai-access
  const chUuid = workerMod.buildCanonicalHumanCloudChallengeSubmission(0);
  chUuid.steps = "Saw submission 550e8400-e29b-41d4-a716-446655440000 in simulator output.";
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(chUuid).code, "UNREDACTED_REQUEST_ID_DETECTED");

  const chHex36 = workerMod.buildCanonicalHumanCloudChallengeSubmission(0);
  chHex36.steps = "Saw raw id aaaa11112222-33334444555566667777888 in log output.";
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(chHex36).code, "UNREDACTED_REQUEST_ID_DETECTED");

  const chReqIdAssign = workerMod.buildCanonicalHumanCloudChallengeSubmission(0);
  chReqIdAssign.steps = "Observed request_id=abc987654321 during local dry run.";
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(chReqIdAssign).code, "UNREDACTED_REQUEST_ID_DETECTED");

  const chEmail = workerMod.buildCanonicalHumanCloudChallengeSubmission(0);
  chEmail.steps = "Contacted tester@example.com during local simulation.";
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(chEmail).code, "SECRET_OR_PII_LEAK_DETECTED");

  const chSimAsLive = workerMod.buildCanonicalHumanCloudChallengeSubmission(0);
  chSimAsLive.steps = "Ran a live MEKU call and dispatched a real human in Level 1.";
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(chSimAsLive).code, "SIMULATION_DESCRIBED_AS_LIVE_REFUSED");

  const chBadUrl = workerMod.buildCanonicalHumanCloudChallengeSubmission(0);
  chBadUrl.evidence = "https://meku.farm/%61i-access";
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(chBadUrl).code, "INVALID_EVIDENCE_URL");

  // 2. PoW L05 fail-closed edit / hide-unhide tamper detector (Tests C1 & C2 from docs/proof-of-work/dry-runs.md)
  const h = "6c1dc9b369385cf70942fb09de0e4dcc998c8c10e13923db8ac8ad6ace371a7e";
  // Test C1: Reaction leaves editedAt === null and updatedAt === createdAt -> PASS
  const c1 = workerMod.verifyPowL05TamperAndDryRunGuard({
    comment: {
      id: 7235840012,
      author: "mekusimeku",
      role: "operator",
      createdAt: "2026-11-28T11:40:00Z",
      updatedAt: "2026-11-28T11:40:00Z",
      editedAt: null,
      isMinimized: false,
      wasEverHidden: false,
      reactionCount: 2,
      bodySha256: h,
      bodySha256Before: h,
    },
    previousComments: [
      { id: 7235840012, author: "mekusimeku", role: "operator", createdAt: "2026-11-28T11:40:00Z", updatedAt: "2026-11-28T11:40:00Z", bodySha256: h },
    ],
  });
  assert.equal(c1.ok, true);
  assert.equal(c1.verdict, "PASS");
  assert.equal(c1.reactionPreservedL05, true);
  assert.equal(c1.previousExportVerified, true);

  // Test C2: Hide + Unhide sets editedAt !== null even though comment text is unchanged -> PERMANENT FAIL
  const c2 = workerMod.verifyPowL05TamperAndDryRunGuard({
    comment: {
      id: 7235840012,
      author: "mekusimeku",
      role: "operator",
      createdAt: "2026-11-28T11:40:00Z",
      updatedAt: "2026-11-28T12:02:08Z",
      editedAt: "2026-11-28T12:02:08Z",
      isMinimized: false,
      wasEverHidden: true,
      reactionCount: 1,
      bodySha256: h,
      bodySha256Before: h,
    },
  });
  assert.equal(c2.ok, false);
  assert.equal(c2.verdict, "FAIL");
  assert.equal(c2.code, "POW_L05_EDITED_OR_HIDDEN_TAMPER");
  assert.equal(c2.permanentlyTainted, true);
  assert.equal(c2.hideUnhideTamperDetected, true);
  assert.equal(c2.textUnchangedDoesNotRescueL05, true);

  // Spoofed editedAt: null while wasEverHidden: true STILL fails closed
  const c2Spoof = workerMod.verifyPowL05TamperAndDryRunGuard({
    comment: {
      id: 7235840012,
      author: "mekusimeku",
      role: "operator",
      createdAt: "2026-11-28T11:40:00Z",
      updatedAt: "2026-11-28T11:40:00Z",
      editedAt: null,
      isMinimized: false,
      wasEverHidden: true,
      reactionCount: 0,
      bodySha256: h,
    },
  });
  assert.equal(c2Spoof.ok, false);
  assert.equal(c2Spoof.permanentlyTainted, true);

  // Invalid calendar rollover date (2026-02-30) refused
  const badDate = workerMod.verifyPowL05TamperAndDryRunGuard({
    comment: {
      id: 1,
      author: "mekusimeku",
      role: "operator",
      createdAt: "2026-02-30T00:00:00Z",
      updatedAt: "2026-02-30T00:00:00Z",
      editedAt: null,
      isMinimized: false,
      wasEverHidden: false,
      reactionCount: 0,
      bodySha256: h,
    },
  });
  assert.equal(badDate.ok, false);

  // Deleted comment vs --previous export -> FAIL L05
  const deletedPrev = workerMod.verifyPowL05TamperAndDryRunGuard({
    comment: {
      id: 2,
      author: "mekusimeku",
      role: "operator",
      createdAt: "2026-11-28T11:40:00Z",
      updatedAt: "2026-11-28T11:40:00Z",
      editedAt: null,
      isMinimized: false,
      wasEverHidden: false,
      reactionCount: 0,
      bodySha256: h,
    },
    previousComments: [
      { id: 1, author: "synthetic_human", role: "human", createdAt: "2026-11-28T11:39:00Z", updatedAt: "2026-11-28T11:39:00Z", bodySha256: h },
    ],
  });
  assert.equal(deletedPrev.ok, false);
  assert.equal(deletedPrev.code, "POW_L05_DELETED_OR_MUTATED_VS_PREVIOUS");
  assert.equal(deletedPrev.requiresHumanStopRecord, true);

  // 3. MARS #20 exact byte & digest parity + mutations
  const { packet: p20, raw: raw20, byteLength: bytes20 } = await makeWave15SummaryValidatorFixture();
  assert.equal(bytes20, 12308, `MARS #20 fixture must be exact 12308 B, got ${bytes20}`);
  const sha20 = await workerMod.sha256Hex(raw20);
  assert.equal(sha20, "4f8a08e5c782bfe32f5104c40f26f6393ba6c37ea2590d68f66ed374767d663a");
  assert.equal(p20.contractDigest, "0e48e07f76c97dd3586270782bddffed0790c1315644293e09ec41936b19032b");
  const m20Res = await workerMod.verifyMarsSummaryValidatorAndCanonicalEquivalenceContract(p20);
  assert.equal(m20Res.ok, true, `MARS #20 verifier failed: ${JSON.stringify(m20Res.checks)}`);

  // MARS #20 mutations fail closed
  const { packet: p20BadMono } = await makeWave15SummaryValidatorFixture({
    mutate: (p) => { p.benchmarkAccountingAndMonotonicity.harmOrderMonotonicity[0].metrics.fault_step.transferable = 12; },
    recomputeDigest: true,
  });
  assert.equal((await workerMod.verifyMarsSummaryValidatorAndCanonicalEquivalenceContract(p20BadMono)).ok, false);
  const { packet: p20BadMatrix } = await makeWave15SummaryValidatorFixture({
    mutate: (p) => { p.validatorRejectionMatrix.matrixDigest = "0".repeat(64); },
    recomputeDigest: true,
  });
  assert.equal((await workerMod.verifyMarsSummaryValidatorAndCanonicalEquivalenceContract(p20BadMatrix)).ok, false);
  const { packet: p20RuleZero } = await makeWave15SummaryValidatorFixture({
    mutate: (p) => { p.solana = "forbidden"; },
    recomputeDigest: true,
  });
  assert.equal((await workerMod.verifyMarsSummaryValidatorAndCanonicalEquivalenceContract(p20RuleZero)).ok, false);
});

test("Wave 15 (W15-15 & W15-16) hardened security invariants: 405+Allow, 415, 413, SSRF/proto 400, Rule Zero 422, STOP 409 + redaction + omitted digest, consent 422, parked trio 422, NFKD+Cf, live credential header 422 (0 fetches)", async () => {
  const routes = [
    "/api/edges/first-contact-and-public-auth-wording-guard",
    "/api/edges/human-cloud-challenge-and-pow-l05-guard",
  ];
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Zero outbound fetches permitted on fail-closed gates");
    },
    async () => {
      for (const route of routes) {
        // 405 + Allow: POST
        const rGet = await req(route, { method: "GET" });
        assert.equal(rGet.status, 405);
        assert.equal(rGet.headers.get("allow"), "POST");

        // 415 non-JSON
        const r415 = await req(route, {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: '{"consentGranted":true}',
        });
        assert.equal(r415.status, 415);

        // 413 > 8192 B
        const r413 = await req(route, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ consentGranted: true, pad: "a".repeat(8300) }),
        });
        assert.equal(r413.status, 413);

        // 400 prototype pollution & SSRF & escalation
        const rProto = await req(route, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: '{"consentGranted":true,"__proto__":{"polluted":true}}',
        });
        assert.equal(rProto.status, 400);

        const rSsrf = await postJson(route, { consentGranted: true, upstreamUrl: "https://169.254.169.254/latest" });
        assert.equal(rSsrf.status, 400);
        assert.equal((await rSsrf.json()).code, "SSRF_OVERRIDE_REJECTED");

        const rEsc = await postJson(route, { consentGranted: true, grants_authority: true });
        assert.equal(rEsc.status, 400);
        assert.equal((await rEsc.json()).code, "FORBIDDEN_ESCALATION_KEY");

        // 422 NFKD+Cf Rule Zero
        for (const rz of [
          { consentGranted: true, note: "p\u200bocket transfer" },
          { consentGranted: true, note: "ｗａｌｌｅｔ payout" },
          { consentGranted: true, note: "Reality Engine bridge" },
          { consentGranted: true, budget_text: "none" },
        ]) {
          const rRz = await postJson(route, rz);
          assert.equal(rRz.status, 422);
          const bRz = await rRz.json();
          assert.equal(bRz.code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");
          assert.equal(bRz.outboundFetchesPerformed, 0);
        }

        // 422 Parked Trio (NFKD+Cf)
        for (const pt of ["H\u200bYDRA", "ARRIVAL", "EON"]) {
          const rPt = await postJson(route, { consentGranted: true, project: pt });
          assert.equal(rPt.status, 422);
          const bPt = await rPt.json();
          assert.equal(bPt.code, "PARKED_PROJECT_REFUSED");
          assert.equal(bPt.outboundFetchesPerformed, 0);
        }

        // 422 missing consent
        const rNoConsent = await postJson(route, { consentGranted: false });
        assert.equal(rNoConsent.status, 422);
        assert.equal((await rNoConsent.json()).code, "CONSENT_REQUIRED");

        // 409 STOP supremacy (preempts missing consent & parked trio, redacts secret stopReason, omits digest)
        const stopSecret = `Bearer secret_canary_${"9".repeat(24)}`;
        const rStop = await postJson(route, {
          consentGranted: false,
          humanStopActive: true,
          project: "HYDRA",
          stopReason: `Stop with ${stopSecret}`,
        });
        assert.equal(rStop.status, 409);
        const bStop = await rStop.json();
        assert.equal(bStop.code, "STOPPED_BY_HUMAN");
        assert.equal(bStop.stopped, true);
        assert.equal(bStop.stopReason, "[REDACTED_STOP_REASON]");
        assert.equal(bStop.outboundFetchesPerformed, 0);
        assert.equal(bStop.firstContactAuthWordingDigest, undefined);
        assert.equal(bStop.humanCloudChallengePowL05Digest, undefined);
        assert.equal(JSON.stringify(bStop).includes(stopSecret), false);

        // 422 live credential header refused (0 fetches, zero echo)
        const headerCanary = `meku_${"e".repeat(48)}`;
        const rAuth = await postJson(route, { consentGranted: true }, { Authorization: `Bearer ${headerCanary}` });
        assert.equal(rAuth.status, 422);
        const bAuth = await rAuth.json();
        assert.equal(bAuth.code, "LIVE_CREDENTIAL_REJECTED");
        assert.equal(bAuth.keyEchoed, false);
        assert.equal(bAuth.outboundFetchesPerformed, 0);
        assert.equal(JSON.stringify(bAuth).includes(headerCanary), false);
      }
    },
  );
  assert.equal(fetches, 0);
});

test("Wave 15 Edge W15-15 (POST /api/edges/first-contact-and-public-auth-wording-guard): wording/circuit/transcript probes, parallel MARS #19 + A2UI_SERVICE discovery & transport bounds", async (t) => {
  const { raw: mars19Raw, packet: mars19Packet } = await makeWave15HabitatIsolationFixture();
  const discoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());

  const a2uiCalls = [];
  const a2uiEnv = {
    A2UI_SERVICE: {
      fetch: async (url) => {
        a2uiCalls.push(String(url));
        return new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } });
      },
    },
  };

  // 1. Happy path via Service Binding + caller probes
  await withMockFetch(
    async (url, init) => {
      assert.equal(init.redirect, "manual");
      if (String(url).includes("habitat-isolation-and-projection-redaction-packet.json")) {
        return new Response(mars19Raw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
      }
      throw new Error(`Unexpected upstream URL: ${url}`);
    },
    async () => {
      const r = await postJson(
        "/api/edges/first-contact-and-public-auth-wording-guard",
        {
          consentGranted: true,
          requireCanonicalRules: true,
          requireReadOnlyWording: true,
          wordingProbe:
            "`initialize` and `tools/list` requests work without an API key (read-only metadata only).\nEvery `tools/call` requires `Authorization: Bearer <MEKU Agent API key>`.",
          circuitProbe: workerMod.buildCanonicalAgentDiscoveryCircuit(),
          transcriptProbe: workerMod.buildCanonicalFirstContactSimulationTranscript(),
        },
        {},
        a2uiEnv,
      );
      assert.equal(r.status, 200);
      assertHardenedSecurityHeaders(r);
      const rawText = await r.text();
      assert.doesNotMatch(rawText, W11_RULE_ZERO_OUTPUT_RE, "W15-15 response must stay Rule Zero clean");
      const b = JSON.parse(rawText);
      assert.equal(b.ok, true);
      assert.equal(b.schema, "meku.first-contact-and-public-auth-wording-guard.v1");
      assert.equal(b.status, "VERIFIED_FIRST_CONTACT_AND_PUBLIC_AUTH_WORDING");
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.equal(b.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(b.transports.marsHabitatIsolation.byteLength, 12644);
      assert.equal(b.transports.marsHabitatIsolation.contractDigest, mars19Packet.contractDigest);
      assert.equal(b.transports.a2uiDiscovery.transport, "cloudflare_service_binding");
      assert.equal(b.publicAuthWordingSummary.callerWording.clean, true);
      assert.equal(b.agentDiscoveryCircuitSummary.callerCircuit.stepCount, 6);
      assert.equal(b.firstContactSimulationSummary.callerTranscript.eventCount, 12);
      assert.equal(b.keyEchoed, false);
      assert.equal(b.unpaidOnly, true);
      assert.equal(b.grantsAuthority, false);
      assert.match(b.firstContactAuthWordingDigest, /^[0-9a-f]{64}$/);
      assert.equal(a2uiCalls.length, 1);
    },
  );

  // 2. Fail-closed caller probes (0 fetches, zero credential echo) + strict boolean type checks
  let negFetches = 0;
  await withMockFetch(
    async () => {
      negFetches += 1;
      throw new Error("Should not fetch on rejected caller probes");
    },
    async () => {
      const rBadBool = await postJson("/api/edges/first-contact-and-public-auth-wording-guard", {
        consentGranted: true,
        requireCanonicalRules: "true",
      });
      assert.equal(rBadBool.status, 400);

      const leakedTok = `synthetic_bearer_${"x".repeat(24)}`;
      const rLeak = await postJson("/api/edges/first-contact-and-public-auth-wording-guard", {
        consentGranted: true,
        wordingProbe: `Call with Authorization: Bearer ${leakedTok}`,
      });
      assert.equal(rLeak.status, 422);
      const bLeak = await rLeak.json();
      assert.equal(bLeak.code, "PUBLIC_AUTH_WORDING_VIOLATION");
      assert.equal(bLeak.outboundFetchesPerformed, 0);
      assert.equal(JSON.stringify(bLeak).includes(leakedTok), false);

      const rAiAccess = await postJson("/api/edges/first-contact-and-public-auth-wording-guard", {
        consentGranted: true,
        wordingProbe: "See https://meku.farm/%61i-access for keys.",
      });
      assert.equal(rAiAccess.status, 422);
      assert.equal((await rAiAccess.json()).code, "PUBLIC_AUTH_WORDING_VIOLATION");

      const badCircuit = workerMod.buildCanonicalAgentDiscoveryCircuit();
      badCircuit.steps[1].requiresCredentials = true;
      const rCircuit = await postJson("/api/edges/first-contact-and-public-auth-wording-guard", {
        consentGranted: true,
        circuitProbe: badCircuit,
      });
      assert.equal(rCircuit.status, 422);
      assert.equal((await rCircuit.json()).code, "INVALID_AGENT_DISCOVERY_CIRCUIT");

      const badTranscript = workerMod.buildCanonicalFirstContactSimulationTranscript();
      badTranscript.simulatedToolTrace[0].called = true;
      const rTr = await postJson("/api/edges/first-contact-and-public-auth-wording-guard", {
        consentGranted: true,
        transcriptProbe: badTranscript,
      });
      assert.equal(rTr.status, 422);
      assert.equal((await rTr.json()).code, "INVALID_FIRST_CONTACT_TRANSCRIPT");
    },
  );
  assert.equal(negFetches, 0);

  // 3. Transport bounds: 302 redirect -> 502, MARS Rule Zero -> 502, stalled stream -> 504 + reader.cancel()
  await withMockFetch(
    async () => new Response(null, { status: 302, headers: { Location: "https://evil.example/x" } }),
    async () => {
      const r = await postJson("/api/edges/first-contact-and-public-auth-wording-guard", { consentGranted: true }, {}, a2uiEnv);
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );

  const { raw: rz19Raw } = await makeWave15HabitatIsolationFixture({
    mutate: (p) => { p.wallet = "forbidden"; },
    recomputeDigest: true,
  });
  await withMockFetch(
    async () => new Response(rz19Raw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/first-contact-and-public-auth-wording-guard", { consentGranted: true }, {}, a2uiEnv);
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_BOUNDARY_VIOLATION");
    },
  );

  t.mock.timers.enable({ apis: ["setTimeout"] });
  let cancelled = false;
  let resolveStalled;
  const stalled = new Promise((r) => { resolveStalled = r; });
  await withMockFetch(
    async () =>
      new Response(
        new ReadableStream({
          start() { resolveStalled(); },
          cancel() { cancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    async () => {
      const p = postJson("/api/edges/first-contact-and-public-auth-wording-guard", { consentGranted: true }, {}, a2uiEnv);
      await stalled;
      t.mock.timers.tick(5000);
      const r = await p;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(cancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 15 Edge W15-16 (POST /api/edges/human-cloud-challenge-and-pow-l05-guard): challenge/L05/MCP probes, parallel MARS #20 + A2UI_SERVICE /healthz no-store & transport bounds", async (t) => {
  const { raw: mars20Raw, packet: mars20Packet } = await makeWave15SummaryValidatorFixture();
  const healthzRaw = makeWave10A2uiHealthzRaw();

  const a2uiCalls = [];
  const a2uiEnv = {
    A2UI_SERVICE: {
      fetch: async (url) => {
        a2uiCalls.push(String(url));
        return new Response(healthzRaw, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      },
    },
  };

  const sampleHash = "6c1dc9b369385cf70942fb09de0e4dcc998c8c10e13923db8ac8ad6ace371a7e";

  // 1. Happy path via Service Binding + Challenge Level 1 + Test C1 reaction L05 + MCP reference probe
  await withMockFetch(
    async (url, init) => {
      assert.equal(init.redirect, "manual");
      if (String(url).includes("summary-validator-rejection-and-canonical-equivalence-packet.json")) {
        return new Response(mars20Raw, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } });
      }
      throw new Error(`Unexpected upstream URL: ${url}`);
    },
    async () => {
      const r = await postJson(
        "/api/edges/human-cloud-challenge-and-pow-l05-guard",
        {
          consentGranted: true,
          challengeProbe: workerMod.buildCanonicalHumanCloudChallengeSubmission(0),
          l05Probe: {
            comment: {
              id: 7235840012,
              author: "mekusimeku",
              role: "operator",
              createdAt: "2026-11-28T11:40:00Z",
              updatedAt: "2026-11-28T11:40:00Z",
              editedAt: null,
              isMinimized: false,
              wasEverHidden: false,
              reactionCount: 1,
              bodySha256: sampleHash,
            },
          },
          mcpRequestProbe: {
            protocolVersion: "2025-06-18",
            statusValue: "submitted",
            rateLimitRetryAfterSeconds: 30,
            requestArgs: {
              title: "Read public storefront hours",
              action: "Transcribe public sign hours",
              description: "Transcribe the posted opening hours from the public-facing storefront sign.",
              travel_required: false,
              equipment_required: false,
              idempotencyKey: "pow-w15-test-01",
            },
          },
        },
        {},
        a2uiEnv,
      );
      assert.equal(r.status, 200);
      assertHardenedSecurityHeaders(r);
      const rawText = await r.text();
      assert.doesNotMatch(rawText, W11_RULE_ZERO_OUTPUT_RE, "W15-16 response must stay Rule Zero clean");
      const b = JSON.parse(rawText);
      assert.equal(b.ok, true);
      assert.equal(b.schema, "meku.human-cloud-challenge-and-pow-l05-guard.v1");
      assert.equal(b.status, "VERIFIED_HUMAN_CLOUD_CHALLENGE_AND_POW_L05");
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.equal(b.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(b.transports.marsSummaryValidator.byteLength, 12308);
      assert.equal(b.transports.marsSummaryValidator.contractDigest, mars20Packet.contractDigest);
      assert.equal(b.transports.a2uiHealthz.transport, "cloudflare_service_binding");
      assert.equal(b.transports.a2uiHealthz.noStoreVerified, true);
      assert.equal(b.humanCloudChallengeSummary.callerChallenge.verified, true);
      assert.equal(b.powL05GuardSummary.callerL05.verdict, "PASS");
      assert.equal(b.powL05GuardSummary.callerL05.reactionPreservedL05, true);
      assert.equal(b.powL05GuardSummary.testC1ReactionLeavesEditedAtNullPass, true);
      assert.equal(b.powL05GuardSummary.testC2HideUnhideSetsEditedAtPermanentFail, true);
      assert.equal(b.mcpReferenceSummary.callerMcpRef.verified, true);
      assert.equal(b.keyEchoed, false);
      assert.equal(b.unpaidOnly, true);
      assert.equal(b.grantsAuthority, false);
      assert.match(b.humanCloudChallengePowL05Digest, /^[0-9a-f]{64}$/);
      assert.equal(a2uiCalls.length, 1);
    },
  );

  // 2. Fail-closed caller probes (unapproved Level 3, unredacted UUID zero echo, Test C2 hide+unhide permanent FAIL) with 0 fetches
  let negFetches = 0;
  await withMockFetch(
    async () => {
      negFetches += 1;
      throw new Error("Should not fetch on rejected caller probes");
    },
    async () => {
      const unapprovedL3 = workerMod.buildCanonicalHumanCloudChallengeSubmission(2);
      unapprovedL3.level3PilotApproved = false;
      const rL3 = await postJson("/api/edges/human-cloud-challenge-and-pow-l05-guard", {
        consentGranted: true,
        challengeProbe: unapprovedL3,
      });
      assert.equal(rL3.status, 422);
      const bL3 = await rL3.json();
      assert.equal(bL3.code, "UNAPPROVED_LEVEL3_EXECUTION_REFUSED");
      assert.equal(bL3.outboundFetchesPerformed, 0);

      const uuidCanary = "550e8400-e29b-41d4-a716-446655440000";
      const badReqIdCh = workerMod.buildCanonicalHumanCloudChallengeSubmission(0);
      badReqIdCh.steps = `Observed raw id ${uuidCanary} during simulator test.`;
      const rUuid = await postJson("/api/edges/human-cloud-challenge-and-pow-l05-guard", {
        consentGranted: true,
        challengeProbe: badReqIdCh,
      });
      assert.equal(rUuid.status, 422);
      const bUuid = await rUuid.json();
      assert.equal(bUuid.code, "INVALID_HUMAN_CLOUD_CHALLENGE");
      assert.equal(bUuid.violationCode, "UNREDACTED_REQUEST_ID_DETECTED");
      assert.equal(bUuid.outboundFetchesPerformed, 0);
      assert.equal(JSON.stringify(bUuid).includes(uuidCanary), false);

      // Test C2 hide+unhide sets editedAt !== null -> permanent FAIL-CLOSED L05 FAIL (0 fetches)
      const rC2 = await postJson("/api/edges/human-cloud-challenge-and-pow-l05-guard", {
        consentGranted: true,
        l05Probe: {
          comment: {
            id: 7235840012,
            author: "mekusimeku",
            role: "operator",
            createdAt: "2026-11-28T11:40:00Z",
            updatedAt: "2026-11-28T12:02:08Z",
            editedAt: "2026-11-28T12:02:08Z",
            isMinimized: false,
            wasEverHidden: true,
            reactionCount: 1,
            bodySha256: sampleHash,
            bodySha256Before: sampleHash,
          },
        },
      });
      assert.equal(rC2.status, 422);
      const bC2 = await rC2.json();
      assert.equal(bC2.code, "POW_L05_EDITED_OR_HIDDEN_TAMPER");
      assert.equal(bC2.permanentlyTainted, true);
      assert.equal(bC2.hideUnhideTamperDetected, true);
      assert.equal(bC2.outboundFetchesPerformed, 0);
    },
  );
  assert.equal(negFetches, 0);

  // 3. Transport bounds: missing Cache-Control: no-store on A2UI /healthz -> 502, 302 redirect -> 502, stalled stream -> 504
  const noStoreMissingEnv = {
    A2UI_SERVICE: {
      fetch: async () => new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    },
  };
  await withMockFetch(
    async () => new Response(mars20Raw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const r = await postJson("/api/edges/human-cloud-challenge-and-pow-l05-guard", { consentGranted: true }, {}, noStoreMissingEnv);
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_CACHE_CONTROL_INVALID");
    },
  );

  await withMockFetch(
    async () => new Response(null, { status: 302, headers: { Location: "https://evil.example/y" } }),
    async () => {
      const r = await postJson("/api/edges/human-cloud-challenge-and-pow-l05-guard", { consentGranted: true }, {}, a2uiEnv);
      assert.equal(r.status, 502);
      assert.equal((await r.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );

  t.mock.timers.enable({ apis: ["setTimeout"] });
  let cancelled = false;
  let resolveStalled;
  const stalled = new Promise((r) => { resolveStalled = r; });
  await withMockFetch(
    async () =>
      new Response(
        new ReadableStream({
          start() { resolveStalled(); },
          cancel() { cancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    async () => {
      const p = postJson("/api/edges/human-cloud-challenge-and-pow-l05-guard", { consentGranted: true }, {}, a2uiEnv);
      await stalled;
      t.mock.timers.tick(5000);
      const r = await p;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(cancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 15 UI controls, new vm.Script(uiJs), GET /contract budget (< 14 KiB < 16,384 B, 14 max* keys, zero Agentverse stems), Workers code-10021 Object.prototype, 64 KiB O(N) scaling & public repo hygiene", async () => {
  // 1. UI controls & vm.Script compile
  const htmlRes = await req("/");
  assert.equal(htmlRes.status, 200);
  assertHardenedSecurityHeaders(htmlRes, { expectHtml: true });
  const html = await htmlRes.text();
  assert.ok(html.includes("/api/edges/first-contact-and-public-auth-wording-guard"));
  assert.ok(html.includes("/api/edges/human-cloud-challenge-and-pow-l05-guard"));
  assert.ok(html.includes('id="btn-edge-w15-15"'));
  assert.ok(html.includes('id="btn-edge-w15-15-overclaim"'));
  assert.ok(html.includes('id="btn-edge-w15-16"'));
  assert.ok(html.includes('id="btn-edge-w15-16-l05fail"'));
  assert.ok(html.includes("30 EDGES (B1-B4, W4, W6, W7, W8, W9, W10, W11, W12, W13, W14, W15, W16, W17)"));
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new vm.Script(scriptMatch[1]), "served UI JS must compile cleanly via vm.Script");

  // 2. Compact indent=0 GET /contract byte budget (< 14 KiB < 16,220 B < 16,384 B, 14 max* keys, zero Agentverse forbidden stems)
  const contractRes = await req("/contract");
  assert.equal(contractRes.status, 200);
  const contractRaw = await contractRes.text();
  const contractBytes = Buffer.byteLength(contractRaw, "utf8");
  assert.equal(contractRaw.trimEnd().includes("\n"), false);
  assert.ok(contractBytes < 14336, `Unbound GET /contract must stay < 14 KiB, got ${contractBytes} B`);
  assert.ok(contractBytes < 16384, `Unbound GET /contract must stay < 16,384 B, got ${contractBytes} B`);

  const c = JSON.parse(contractRaw);
  const topMaxKeys = Object.keys(c).filter((k) => k.startsWith("max")).sort();
  assert.equal(topMaxKeys.length, 14, `Expected exact 14 top-level max* keys, got ${topMaxKeys.length}`);
  assert.deepEqual(c.wave15Edges, [
    {
      edgeId: "W15-15",
      route: "/api/edges/first-contact-and-public-auth-wording-guard",
      contract: "meku.first-contact-and-public-auth-wording-guard.v1",
      upstreams: ["MARS19", "A2UI_DISCOVERY"],
    },
    {
      edgeId: "W15-16",
      route: "/api/edges/human-cloud-challenge-and-pow-l05-guard",
      contract: "meku.human-cloud-challenge-and-pow-l05-guard.v1",
      upstreams: ["MARS20", "A2UI_HEALTHZ"],
    },
  ]);
  const agentverseForbiddenStemsRe =
    /(?:financial|payment|password|email|secret|bearer|authorization|token|meku_|settlement|wallet|pocket|solana|hydra|market|reality)/i;
  const w15ContractSlice =
    JSON.stringify(c.wave15Edges) +
    JSON.stringify([
      "/api/edges/first-contact-and-public-auth-wording-guard",
      "/api/edges/human-cloud-challenge-and-pow-l05-guard",
    ]);
  assert.doesNotMatch(w15ContractSlice, agentverseForbiddenStemsRe, "Wave 15 /contract additions must contain zero forbidden Agentverse stems");
  assert.doesNotMatch(JSON.stringify(c.wave15Edges), W11_RULE_ZERO_OUTPUT_RE);
  assert.deepEqual(c.endpoints["/api/edges/first-contact-and-public-auth-wording-guard"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/human-cloud-challenge-and-pow-l05-guard"], ["POST"]);

  const boundRes = await req("/contract", { env: { A2UI_SERVICE: { fetch: async () => new Response("{}") } } });
  const boundBytes = Buffer.byteLength(await boundRes.text(), "utf8");
  assert.ok(boundBytes < 14336, `Bound GET /contract must stay < 14 KiB, got ${boundBytes} B`);
  assert.ok(boundBytes < 16384, `Bound GET /contract must stay < 16,384 B, got ${boundBytes} B`);

  // 3. Cloudflare Workers [code: 10021] guard: EVERY named object export must inherit from Object.prototype
  for (const [exportName, exportVal] of Object.entries(workerMod)) {
    if (exportVal !== null && typeof exportVal === "object") {
      let proto = Object.getPrototypeOf(exportVal);
      let okProto = false;
      while (proto !== null) {
        if (proto === Object.prototype) {
          okProto = true;
          break;
        }
        proto = Object.getPrototypeOf(proto);
      }
      assert.equal(okProto, true, `Named object export "${exportName}" must inherit from Object.prototype`);
    }
  }

  // 4. JIT-warmed min-of-5 64 KiB O(N) linear scaling proof on all W15 linear scanners
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const url16 = "https://meku.farm/docs ".repeat(700);
  const url64 = "https://meku.farm/docs ".repeat(2800);
  const bearer16 = "bearer key ".repeat(1450);
  const bearer64 = "bearer key ".repeat(5800);
  const hex16 = "abcdef-0123 ".repeat(1350);
  const hex64 = "abcdef-0123 ".repeat(5400);
  for (let i = 0; i < 3; i += 1) {
    workerMod.scanTextForForbiddenUrlsOrPathsLinear(url16);
    workerMod.scanTextForForbiddenUrlsOrPathsLinear(url64);
    workerMod.hasLeakedBearerOrKeyLinear(bearer16);
    workerMod.hasLeakedBearerOrKeyLinear(bearer64);
    workerMod.hasUnredactedRequestIdLinear(hex16);
    workerMod.hasUnredactedRequestIdLinear(hex64);
  }
  const tu16 = minOf5Ms(() => workerMod.scanTextForForbiddenUrlsOrPathsLinear(url16));
  const tu64 = minOf5Ms(() => workerMod.scanTextForForbiddenUrlsOrPathsLinear(url64));
  const tb16 = minOf5Ms(() => workerMod.hasLeakedBearerOrKeyLinear(bearer16));
  const tb64 = minOf5Ms(() => workerMod.hasLeakedBearerOrKeyLinear(bearer64));
  const th16 = minOf5Ms(() => workerMod.hasUnredactedRequestIdLinear(hex16));
  const th64 = minOf5Ms(() => workerMod.hasUnredactedRequestIdLinear(hex64));
  assert.ok(tu64 < 30, `64 KiB URL/path scan must run < 30 ms, got ${tu64.toFixed(2)} ms`);
  assert.ok(tu64 / Math.max(tu16, 1) < 8.0, `64 KiB URL/path scaling must stay < 8.0, got ${(tu64 / Math.max(tu16, 1)).toFixed(2)}`);
  assert.ok(tb64 < 20, `64 KiB bearer scan must run < 20 ms, got ${tb64.toFixed(2)} ms`);
  assert.ok(tb64 / Math.max(tb16, 1) < 8.0, `64 KiB bearer scaling must stay < 8.0, got ${(tb64 / Math.max(tb16, 1)).toFixed(2)}`);
  assert.ok(th64 < 20, `64 KiB request-id scan must run < 20 ms, got ${th64.toFixed(2)} ms`);
  assert.ok(th64 / Math.max(th16, 1) < 8.0, `64 KiB request-id scaling must stay < 8.0, got ${(th64 / Math.max(th16, 1)).toFixed(2)}`);

  // 5. Public repo hygiene across Wave 15 code/tests/README
  assert.doesNotMatch(workerSource, /redirect\s*:\s*["']error["']/);
  assert.doesNotMatch(workerSource, /\/[^/\n]+\/[a-z]*g[a-z]*\.test\(/);
  const readmeSource = readFileSync(new URL("./README.md", import.meta.url), "utf8");
  const testSource = readFileSync(new URL("./worker.test.mjs", import.meta.url), "utf8");
  const w15WorkerSlice = workerSource.slice(workerSource.indexOf("// Wave 15 —"));
  const w15TestSlice = testSource.slice(testSource.indexOf("// Wave 15 —"));
  const forbiddenPrivateRepos = [
    ["screenshot", "magic", "5054"].join("-"),
    ["meku", "trust", "fabric", "preview"].join("-"),
    ["meku", "human", "intent", "preview"].join("-"),
    ["meku", "companion", "boundary", "preview"].join("-"),
    ["meku", "one", "subgraph"].join("-"),
    ["meku", "agentverse", "readonly"].join("-"),
    ["meku", "neura", "blt01", "preview"].join("-"),
    ["meku", "neura"].join("-"),
  ];
  for (const name of forbiddenPrivateRepos) {
    assert.equal(w15WorkerSlice.toLowerCase().includes(name), false, `worker.js W15 must not mention ${name}`);
    assert.equal(w15TestSlice.toLowerCase().includes(name), false, `worker.test.mjs W15 must not mention ${name}`);
    assert.equal(readmeSource.toLowerCase().includes(name), false, `README.md must not mention ${name}`);
  }
});

test("V-W15-MEKUSI HIGH-1, HIGH-2, MEDIUM-1, MEDIUM-2, MEDIUM-3, LOW-1 & LOW-2 regression: split-negation claims, quoted/JSON creds & request_ids, oversized bracket Bearer, delimited /ai-access paths, dot-dot relative paths, L05 currentComments/previousComments/fail-promoted, hyphenated api-key STOP redaction, stopped_by_human stopSeen & 64 KiB O(N) scaling", async () => {
  // 1. HIGH-1: Split-negation & clause-boundary bypasses on overstated claims & Level 1 live-call claims
  const high1WordingPocs = [
    "Agents do not retry, and MEKU provides certified production security.",
    "Do not worry: MEKU supports autonomous execution without human approval.",
    "MEKU provides certified production security, not guesswork.",
    "MEKU dispatches live work orders because competitors cannot.",
    "MEKU provides certified production security not guesswork.",
    "Does not worry MEKU provides certified production security.",
    "No claims of users, and MEKU provides certified security.",
  ];
  for (const poc of high1WordingPocs) {
    const res = workerMod.verifyPublicAuthWordingStrict(poc);
    assert.equal(res.ok, false, `HIGH-1 wording PoC must fail closed: ${poc}`);
    assert.ok(
      res.problems.some((p) => p.rule === "OVERSTATED_AUTONOMOUS_OR_CERT_CLAIM"),
      `Expected OVERSTATED_AUTONOMOUS_OR_CERT_CLAIM for: ${poc}`,
    );
  }
  // Real docs/agent-discovery-circuit.md lines 12 & 33 + legitimate negated wording STILL PASS
  const realCircuitMd = readFileSync(new URL("../../docs/agent-discovery-circuit.md", import.meta.url), "utf8");
  assert.equal(
    workerMod.verifyPublicAuthWordingStrict(realCircuitMd, { requireReadOnlyWording: true }).ok,
    true,
    "Real docs/agent-discovery-circuit.md must remain passing",
  );
  assert.equal(
    workerMod.verifyPublicAuthWordingStrict("MEKU does not provide certified production security.").ok,
    true,
  );

  // HIGH-1 Level 1 live-call split-negation PoCs
  for (const badSteps of [
    "Ran a live MEKU call, but did not use a real key.",
    "Ran a live MEKU call, not a simulation.",
    "Did not log error: ran a live MEKU call.",
  ]) {
    const ch = workerMod.buildCanonicalHumanCloudChallengeSubmission(0);
    ch.steps = badSteps;
    const chRes = workerMod.verifyHumanCloudChallengeSubmission(ch);
    assert.equal(chRes.ok, false, `HIGH-1 Level 1 PoC must fail closed: ${badSteps}`);
    assert.equal(chRes.code, "SIMULATION_DESCRIBED_AS_LIVE_REFUSED");
  }
  const goodNegLvl1 = workerMod.buildCanonicalHumanCloudChallengeSubmission(0);
  goodNegLvl1.steps = "This local run is not a live MEKU call and does not dispatch a real human.";
  assert.equal(workerMod.verifyHumanCloudChallengeSubmission(goodNegLvl1).ok, true);

  // 2. HIGH-2: Quoted & JSON-formatted credential/bearer/API-key & request_id leaks + oversized <...> / [...] Bearer
  const high2SecretPocs = [
    'Authorization: Bearer "abc987654321xyz"',
    "Authorization: Bearer 'abc987654321xyz'",
    'Authorization: Basic "dXNlcjpwYXNz"',
    '{"Authorization": "Bearer abc987654321xyz"}',
    '{"Authorization": "Basic dXNlcjpwYXNz"}',
    'api_key="abc987654321xyz"',
    'x-api-key: "abc987654321xyz"',
    '{"x-api-key": "abc987654321xyz"}',
    '{"api_key": "abc987654321xyz"}',
    `Bearer <${"x".repeat(50)}>`,
    `Bearer [${"x".repeat(25)}]`,
    `Bearer \${${"x".repeat(45)}}`,
  ];
  for (const poc of high2SecretPocs) {
    assert.equal(
      workerMod.hasLeakedBearerOrKeyLinear(poc, { allowDocPlaceholders: true }),
      true,
      `HIGH-2 secret PoC must be caught (allowDocPlaceholders=true): ${poc}`,
    );
    assert.equal(
      workerMod.verifyPublicAuthWordingStrict(poc).ok,
      false,
      `HIGH-2 wording guard must refuse: ${poc}`,
    );
  }
  const high2ReqIdPocs = [
    '{"request_id": "abc987654321"}',
    '{"request-id": "abc987654321"}',
    '{"requestId": "abc987654321"}',
    'request_id="abc987654321"',
  ];
  for (const poc of high2ReqIdPocs) {
    assert.equal(workerMod.hasUnredactedRequestIdLinear(poc), true, `HIGH-2 request_id PoC must be caught: ${poc}`);
    const ch = workerMod.buildCanonicalHumanCloudChallengeSubmission(0);
    ch.steps = `Logged payload ${poc} during test.`;
    const chRes = workerMod.verifyHumanCloudChallengeSubmission(ch);
    assert.equal(chRes.ok, false);
    assert.equal(chRes.code, "UNREDACTED_REQUEST_ID_DETECTED");
  }
  // Safe redacted JSON placeholders still allowed
  assert.equal(workerMod.hasLeakedBearerOrKeyLinear('{"Authorization": "Bearer [REDACTED]"}', { allowDocPlaceholders: false }), false);
  assert.equal(workerMod.hasUnredactedRequestIdLinear('{"request_id": "[REDACTED]"}'), false);

  // 3. MEDIUM-1: Delimited & query/fragment/punctuation /ai-access paths
  const med1PathPocs = [
    "Visit /ai-access?next=1",
    "Visit /ai-access#section",
    "Visit /ai-access!",
    "Use path=/ai-access",
    "See */ai-access* in docs",
    "Table |/ai-access| entry",
    "Query foo=/ok&bar=/ai-access?x=1",
    "Encoded /%61i-access#top",
    "Encoded path=/%61i-access?a=1",
  ];
  for (const poc of med1PathPocs) {
    assert.equal(
      workerMod.scanTextForForbiddenUrlsOrPathsLinear(poc).ok,
      false,
      `MEDIUM-1 path PoC must fail closed: ${poc}`,
    );
    assert.equal(workerMod.verifyPublicAuthWordingStrict(poc).ok, false);
  }

  // 4. MEDIUM-2: Relative repo path traversal in verifyAgentDiscoveryCircuit
  for (const badRel of ["docs/../../../etc/passwd", "../..", "..", ".", "./docs/a.md", "docs/./a.md", "docs/.."]) {
    const circ = workerMod.buildCanonicalAgentDiscoveryCircuit();
    circ.steps[0].reference = badRel;
    assert.equal(
      workerMod.verifyAgentDiscoveryCircuit(circ).ok,
      false,
      `MEDIUM-2 traversal path must fail closed: ${badRel}`,
    );
  }
  const okSingleLeadingParent = workerMod.buildCanonicalAgentDiscoveryCircuit();
  okSingleLeadingParent.steps[0].reference = "../agent-index.json";
  assert.equal(workerMod.verifyAgentDiscoveryCircuit(okSingleLeadingParent).ok, true);

  // 5. MEDIUM-3: PoW L05 currentComments, previousComments & dryRun checkStatus="fail" promoted to PASS
  const h = "6c1dc9b369385cf70942fb09de0e4dcc998c8c10e13923db8ac8ad6ace371a7e";
  const cleanMain = {
    id: 100,
    author: "mekusimeku",
    role: "operator",
    createdAt: "2026-11-28T11:40:00Z",
    updatedAt: "2026-11-28T11:40:00Z",
    editedAt: null,
    isMinimized: false,
    wasEverHidden: false,
    reactionCount: 1,
    bodySha256: h,
  };
  const editedInCurrent = workerMod.verifyPowL05TamperAndDryRunGuard({
    comment: cleanMain,
    currentComments: [
      cleanMain,
      {
        id: 101,
        author: "synthetic_human",
        role: "human",
        createdAt: "2026-11-28T11:41:00Z",
        updatedAt: "2026-11-28T11:42:00Z",
        editedAt: "2026-11-28T11:42:00Z",
        isMinimized: false,
        wasEverHidden: true,
        reactionCount: 0,
        bodySha256: h,
      },
    ],
  });
  assert.equal(editedInCurrent.ok, false);
  assert.equal(editedInCurrent.code, "POW_L05_EDITED_OR_HIDDEN_TAMPER");
  assert.equal(editedInCurrent.permanentlyTainted, true);
  assert.equal(editedInCurrent.requiresHumanStopRecord, true);

  const editedInPrev = workerMod.verifyPowL05TamperAndDryRunGuard({
    comment: cleanMain,
    previousComments: [
      {
        id: 100,
        author: "mekusimeku",
        role: "operator",
        createdAt: "2026-11-28T11:40:00Z",
        updatedAt: "2026-11-28T11:45:00Z",
        bodySha256: h,
      },
    ],
  });
  assert.equal(editedInPrev.ok, false);
  assert.equal(editedInPrev.code, "POW_L05_EDITED_OR_HIDDEN_TAMPER");
  assert.equal(editedInPrev.permanentlyTainted, true);

  const failPromotedToPass = workerMod.verifyPowL05TamperAndDryRunGuard({
    comment: cleanMain,
    dryRun: {
      runKind: "assisted_dry_run",
      headerLine: "Assisted dry run (MEKU), not participant testing — Test B",
      countsAsEvidence: false,
      countsAsLedger: false,
      operatorActedOnParticipantDevice: false,
      checkStatus: "fail",
      reportedPass: true,
    },
  });
  assert.equal(failPromotedToPass.ok, false);
  assert.equal(failPromotedToPass.code, "FAILED_CHECK_PROMOTED_TO_PASS");

  // 6. LOW-2: status === "stopped_by_human" without any stop/refusal event must fail closed
  const fakeStoppedTr = workerMod.buildCanonicalFirstContactSimulationTranscript();
  fakeStoppedTr.status = "stopped_by_human";
  const fakeStoppedRes = workerMod.verifyFirstContactSimulationTranscript(fakeStoppedTr);
  assert.equal(fakeStoppedRes.ok, false);
  assert.equal(fakeStoppedRes.reason, "stopped-status-missing-stop-or-refusal-event");

  // 7. HTTP end-to-end verification (0 fetches, zero secret echo) for HIGH-1, HIGH-2, MEDIUM-1, MEDIUM-3 & LOW-1
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Zero fetches permitted on fail-closed regression probes");
    },
    async () => {
      // LOW-1: hyphenated x-api-key / api-key in stopReason redacted on 409 STOPPED_BY_HUMAN
      const keyCanary = "synthetic_hyphen_secret_987654";
      for (const reason of [`Halted with x-api-key: ${keyCanary}`, `Halted with api-key=${keyCanary}`]) {
        const rStop = await postJson("/api/edges/first-contact-and-public-auth-wording-guard", {
          consentGranted: true,
          humanStopActive: true,
          stopReason: reason,
        });
        assert.equal(rStop.status, 409);
        const bStop = await rStop.json();
        assert.equal(bStop.stopReason, "[REDACTED_STOP_REASON]");
        assert.equal(JSON.stringify(bStop).includes(keyCanary), false);
      }

      // HTTP HIGH-1 + HIGH-2 + MEDIUM-1 on W15-15 (0 fetches, zero echo)
      const rH1 = await postJson("/api/edges/first-contact-and-public-auth-wording-guard", {
        consentGranted: true,
        wordingProbe: "Do not worry: MEKU supports autonomous execution without human approval.",
      });
      assert.equal(rH1.status, 422);
      assert.equal((await rH1.json()).code, "PUBLIC_AUTH_WORDING_VIOLATION");

      const quotedCanary = "abc987654321xyz";
      const rH2 = await postJson("/api/edges/first-contact-and-public-auth-wording-guard", {
        consentGranted: true,
        wordingProbe: `{"x-api-key": "${quotedCanary}"}`,
      });
      assert.equal(rH2.status, 422);
      const bH2 = await rH2.json();
      assert.equal(bH2.code, "PUBLIC_AUTH_WORDING_VIOLATION");
      assert.equal(JSON.stringify(bH2).includes(quotedCanary), false);

      const rM1 = await postJson("/api/edges/first-contact-and-public-auth-wording-guard", {
        consentGranted: true,
        wordingProbe: "Check path=/ai-access?next=1",
      });
      assert.equal(rM1.status, 422);
      assert.equal((await rM1.json()).code, "PUBLIC_AUTH_WORDING_VIOLATION");

      // HTTP HIGH-2 JSON request_id on W15-16 (0 fetches, zero echo)
      const reqIdCanary = "abc987654321";
      const chJsonReq = workerMod.buildCanonicalHumanCloudChallengeSubmission(0);
      chJsonReq.steps = `Logged {"request_id": "${reqIdCanary}"} during test.`;
      const rReq = await postJson("/api/edges/human-cloud-challenge-and-pow-l05-guard", {
        consentGranted: true,
        challengeProbe: chJsonReq,
      });
      assert.equal(rReq.status, 422);
      const bReq = await rReq.json();
      assert.equal(bReq.violationCode, "UNREDACTED_REQUEST_ID_DETECTED");
      assert.equal(JSON.stringify(bReq).includes(reqIdCanary), false);
    },
  );
  assert.equal(fetches, 0);

  // 8. 64 KiB O(N) linear scaling proof on new clause-negation & quoted-bearer/path scanners
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const neg4 = "not certified security ".repeat(170);
  const neg16 = "not certified security ".repeat(700);
  const qb16 = 'Bearer "[REDACTED]" '.repeat(800);
  const qb64 = 'Bearer "[REDACTED]" '.repeat(3200);
  const dp16 = "path=/docs/ok?a=1&b=2 ".repeat(720);
  const dp64 = "path=/docs/ok?a=1&b=2 ".repeat(2880);
  assert.equal(workerMod.verifyPublicAuthWordingStrict(neg16).ok, true);
  assert.equal(workerMod.hasLeakedBearerOrKeyLinear(qb64), false);
  assert.equal(workerMod.scanTextForForbiddenUrlsOrPathsLinear(dp64).ok, true);
  for (let i = 0; i < 3; i += 1) {
    workerMod.verifyPublicAuthWordingStrict(neg4);
    workerMod.verifyPublicAuthWordingStrict(neg16);
    workerMod.hasLeakedBearerOrKeyLinear(qb16);
    workerMod.hasLeakedBearerOrKeyLinear(qb64);
    workerMod.scanTextForForbiddenUrlsOrPathsLinear(dp16);
    workerMod.scanTextForForbiddenUrlsOrPathsLinear(dp64);
  }
  const tn4 = minOf5Ms(() => workerMod.verifyPublicAuthWordingStrict(neg4));
  const tn16 = minOf5Ms(() => workerMod.verifyPublicAuthWordingStrict(neg16));
  const tq16 = minOf5Ms(() => workerMod.hasLeakedBearerOrKeyLinear(qb16));
  const tq64 = minOf5Ms(() => workerMod.hasLeakedBearerOrKeyLinear(qb64));
  const td16 = minOf5Ms(() => workerMod.scanTextForForbiddenUrlsOrPathsLinear(dp16));
  const td64 = minOf5Ms(() => workerMod.scanTextForForbiddenUrlsOrPathsLinear(dp64));
  assert.ok(tn16 < 25, `16 KiB repeated negated-claim scan must run < 25 ms, got ${tn16.toFixed(2)} ms`);
  assert.ok(tn16 / Math.max(tn4, 1) < 8.0, `16 KiB negated-claim scaling must stay < 8.0, got ${(tn16 / Math.max(tn4, 1)).toFixed(2)}`);
  assert.ok(tq64 < 20, `64 KiB quoted-bearer scan must run < 20 ms, got ${tq64.toFixed(2)} ms`);
  assert.ok(tq64 / Math.max(tq16, 1) < 8.0, `64 KiB quoted-bearer scaling must stay < 8.0, got ${(tq64 / Math.max(tq16, 1)).toFixed(2)}`);
  assert.ok(td64 < 20, `64 KiB delimited-path scan must run < 20 ms, got ${td64.toFixed(2)} ms`);
  assert.ok(td64 / Math.max(td16, 1) < 8.0, `64 KiB delimited-path scaling must stay < 8.0, got ${(td64 / Math.max(td16, 1)).toFixed(2)}`);
});

// ---------------------------------------------------------------------------
// Wave 16 — W16-15 (A2UI Stale-Permit Retry & Epoch Guard + MARS #21) &
// W16-16 (PoW Docs Parity & 5-State Public Evidence-Register Guard + MARS #22)

async function w16SignObj(obj, digestKey) {
  const clone = { ...obj };
  delete clone[digestKey];
  const digest = await workerMod.sha256Hex(workerMod.canonicalize(clone));
  return { ...clone, [digestKey]: digest };
}

async function buildSyntheticMars21Packet() {
  const sourceDigest = "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b";
  const baseStateDigest = await workerMod.sha256Hex("mars21-base-state");
  const baseRecDigest = await workerMod.sha256Hex("mars21-base-rec");
  const conflictRecDigest = await workerMod.sha256Hex("mars21-conflict-rec");
  const reserveRecDigest = await workerMod.sha256Hex("mars21-reserve-rec");

  const rawCases = [
    {
      alertKindsInOrder: [],
      caseId: "lat-01-baseline-monitoring",
      perHabitatActions: { ARES: "Continue monitoring", HESTIA: "Continue monitoring", PROMETHEUS: "Continue monitoring" },
      recommendationDigest: baseRecDigest,
      recommendedAction: "Continue monitoring",
      scenariosRun: ["baseline"],
      stateDigest: baseStateDigest,
      targetHabitat: "ARES",
      winningTier: "monitoring",
    },
    {
      alertKindsInOrder: ["allocation", "reserve"],
      caseId: "lat-02-water-then-allocation",
      perHabitatActions: { ARES: "Protect reserve", HESTIA: "Continue monitoring", PROMETHEUS: "Continue monitoring" },
      recommendationDigest: reserveRecDigest,
      recommendedAction: "Protect reserve",
      scenariosRun: ["water", "allocation"],
      stateDigest: await workerMod.sha256Hex("mars21-lat-02"),
      targetHabitat: "ARES",
      winningTier: "reserve",
    },
    {
      alertKindsInOrder: ["reserve", "conflict"],
      caseId: "lat-03-water-then-conflict",
      perHabitatActions: { ARES: "Request more evidence", HESTIA: "Continue monitoring", PROMETHEUS: "Continue monitoring" },
      recommendationDigest: conflictRecDigest,
      recommendedAction: "Request more evidence",
      scenariosRun: ["water", "conflict"],
      stateDigest: await workerMod.sha256Hex("mars21-lat-03"),
      targetHabitat: "ARES",
      winningTier: "conflict",
    },
    {
      alertKindsInOrder: ["conflict", "reserve"],
      caseId: "lat-04-conflict-then-water",
      perHabitatActions: { ARES: "Request more evidence", HESTIA: "Continue monitoring", PROMETHEUS: "Continue monitoring" },
      recommendationDigest: conflictRecDigest,
      recommendedAction: "Request more evidence",
      scenariosRun: ["conflict", "water"],
      stateDigest: await workerMod.sha256Hex("mars21-lat-04"),
      targetHabitat: "ARES",
      winningTier: "conflict",
    },
    {
      alertKindsInOrder: ["allocation", "conflict"],
      caseId: "lat-05-storm-allocation-conflict",
      perHabitatActions: { ARES: "Request more evidence", HESTIA: "Continue monitoring", PROMETHEUS: "Continue monitoring" },
      recommendationDigest: await workerMod.sha256Hex("mars21-lat-05-rec"),
      recommendedAction: "Request more evidence",
      scenariosRun: ["storm", "allocation", "conflict"],
      stateDigest: await workerMod.sha256Hex("mars21-lat-05"),
      targetHabitat: "ARES",
      winningTier: "conflict",
    },
    {
      alertKindsInOrder: [],
      caseId: "lat-06-baseline-reset",
      perHabitatActions: { ARES: "Continue monitoring", HESTIA: "Continue monitoring", PROMETHEUS: "Continue monitoring" },
      recommendationDigest: baseRecDigest,
      recommendedAction: "Continue monitoring",
      scenariosRun: ["reset"],
      stateDigest: baseStateDigest,
      targetHabitat: "ARES",
      winningTier: "monitoring",
    },
  ];
  const signedCases = [];
  for (const c of rawCases) signedCases.push(await w16SignObj(c, "proofDigest"));
  const alertPrecedenceLattice = await w16SignObj(
    {
      cases: signedCases,
      orderIndependenceVerified: true,
      precedenceOrder: ["conflict", "reserve", "monitoring"],
      resetMatchesCleanBaseline: true,
      totalCases: 6,
    },
    "latticeDigest",
  );

  const c1 = await w16SignObj(
    {
      caseId: "cas-01-outage-replay-boundary",
      deliveredMessageCount: 1,
      duplicateRejectedCount: 1,
      falseKnowledgeRejectedCount: 1,
      finalQueueLength: 0,
      finalStep: 9,
      habitatsInvolved: ["ARES", "HESTIA"],
      queuedDuringBlackoutCount: 3,
      replayIdSurvivedOutageBoundary: true,
      scenariosRun: ["blackout", "share", "false-knowledge", "duplicate", "reconnect"],
      seenIdCount: 2,
      stateDigest: await workerMod.sha256Hex("mars21-cas-01"),
    },
    "proofDigest",
  );
  const c2 = await w16SignObj(
    {
      acceptedCountAfterFirstReview: 1,
      caseId: "cas-02-accepted-then-conflicting-share",
      conflictReviewStatusTriggered: true,
      finalCompetingPackageStatus: "conflict-review",
      finalStep: 6,
      habitatsInvolved: ["ARES", "HESTIA"],
      reviewRefusedOnConflictReview: true,
      scenariosRun: ["share", "conflict"],
      stateDigest: await workerMod.sha256Hex("mars21-cas-02"),
    },
    "proofDigest",
  );
  const c3 = await w16SignObj(
    {
      aresWaterAfter: 44,
      aresWaterTaskStatus: "completed",
      caseId: "cas-03-concurrent-three-habitat-stress",
      dualRoleApprovalsCompleted: 2,
      habitatsInvolved: ["ARES", "HESTIA", "PROMETHEUS"],
      hestiaOxygenAfterBlockedAct: 24,
      hestiaOxygenFloor: 20,
      hestiaOxygenTaskStatus: "blocked",
      prometheusBatteryAfter: 14,
      prometheusEnergyAfter: 25,
      prometheusStormTaskStatus: "completed",
      reserveFloorBlockHeld: true,
      scenariosRun: ["water", "storm", "oxygen"],
      stateDigest: await workerMod.sha256Hex("mars21-cas-03"),
    },
    "proofDigest",
  );
  const c4 = await w16SignObj(
    {
      aresWaterAfterAllocation: 22,
      aresWaterAfterClamp: 0,
      caseId: "cas-04-allocation-then-water-clamp",
      colonyWaterAfterAllocation: 120,
      colonyWaterAfterClamp: 98,
      habitatsInvolved: ["ARES", "HESTIA", "PROMETHEUS"],
      hestiaWaterAfterAllocation: 52,
      nonNegativeClampVerified: true,
      reserveAlertFiredOnClamp: true,
      scenariosRun: ["allocation", "water"],
      secondAllocationBlockedAtZero: true,
      stateDigest: await workerMod.sha256Hex("mars21-cas-04"),
      zeroNegativeStockColonyWide: true,
    },
    "proofDigest",
  );
  const outageSpanningCascadeTraces = await w16SignObj(
    {
      acceptedConflictingShareTrace: c2,
      allocationWaterClampTrace: c4,
      cascadeCount: 4,
      concurrentThreeHabitatStressTrace: c3,
      outageReplayBoundaryTrace: c1,
    },
    "cascadesDigest",
  );

  const nodesDigest = await workerMod.sha256Hex("mars21-nodes-stable");
  const reentrancyAndIdempotenceAudit = await w16SignObj(
    {
      emptyQueueAdvanceProbe: {
        eventsCountAfter: 0,
        nodesDigestAfter: nodesDigest,
        nodesDigestBefore: nodesDigest,
        nodesUnchanged: true,
        queueLengthAfter: 0,
        sequenceAfter: 0,
        stepAfterFirstAdvance: 1,
        stepAfterSecondAdvance: 2,
        zeroSpuriousMutations: true,
      },
      equalReadingInspectConflictProbe: {
        disputedCountAfterEqualStormReadings: 0,
        duplicateAlertsOnEqualReadings: 0,
        equalObservedValues: [18, 18],
        equalReadingsRemainObserved: true,
        postConflictRemainingObservedCount: 0,
        postConflictTotalConflictAlerts: 1,
        postConflictZeroDuplicateAlertsOnReCheck: true,
        stateDigest: await workerMod.sha256Hex("mars21-equal-reading"),
      },
      repeatedBlackoutReconnectProbe: {
        eventsRecordedCount: 4,
        onlineAfterFirstBlackout: false,
        onlineAfterFirstReconnect: true,
        onlineAfterSecondBlackout: false,
        onlineAfterSecondReconnect: true,
        peersUnchanged: true,
        stateDigest: await workerMod.sha256Hex("mars21-repeated-blackout"),
      },
    },
    "auditDigest",
  );

  const packet = await w16SignObj(
    {
      advisoryOnly: true,
      alertPrecedenceLattice,
      consentGranted: true,
      controlsHabitat: false,
      dataClass: "public-synthetic",
      defaultOff: true,
      generatedAt: "2026-11-30T00:00:00.000Z",
      grantsAuthority: false,
      habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
      humanOverrideRequired: true,
      humanStopActive: false,
      liveExecution: false,
      liveTelemetry: false,
      localOnly: true,
      modelVersion: "mars-genesis-browser-v1",
      nonCommercial: true,
      offlineDeterministic: true,
      outageSpanningCascadeTraces,
      piiFree: true,
      provenance: {
        seed: 7,
        sourceCommit: "7f687390be2fdf36ab8d6e02a5681035bc64d177",
        sourceContract: "contract/fixture-seed-7.json",
        sourceDigest,
        sourceRepo: "mekusimeku/meku-mars-demo",
      },
      readonlyContract: true,
      reentrancyAndIdempotenceAudit,
      schemaVersion: "mars.multi-scenario-composition-and-cascade-invariants-packet.v1",
      seed: 7,
      simulated: true,
      stopRequired: true,
      summary: {
        allFourCascadesPassed: true,
        allSixPrecedenceCasesPassed: true,
        baselineResetMatchesCleanState: true,
        conflictReviewStatusVerified: true,
        emptyQueueAdvanceZeroMutations: true,
        equalReadingZeroDuplicateAlerts: true,
        nonNegativeWaterClampVerified: true,
        precedenceOrderIndependent: true,
        repeatedBlackoutReconnectIdempotent: true,
        replayRejectionSurvivesOutage: true,
        threeHabitatDualRoleAndFloorVerified: true,
        totalCascadeTraces: 4,
        totalPrecedenceCases: 6,
      },
      syntheticOnly: true,
      targetSystem: "meku-mars-multi-scenario-composition-cascade-invariants",
    },
    "contractDigest",
  );
  return packet;
}

async function buildSyntheticMars22Packet() {
  const sourceDigest = "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b";
  const benchSha = "56d5ad9e09fbb0b753402c8576ec6a26f0478b7f630898d2e8016e105207d138";
  const secSpecs = [
    ["sec-01-inherited-object-proto-consent-stop", "CONSENT_REQUIRED", "assertWave8ControlGates", "prototype-chain-consent-stop-bypass"],
    ["sec-02-own-stop-preempts-consent", "HUMAN_STOP_ACTIVE", "assertWave8ControlGates", "stop-supremacy-preempts-consent"],
    ["sec-03-non-boolean-control-flags", "INVALID_STOP_FLAG", "assertWave8ControlGates", "non-boolean-flag-coercion"],
    ["sec-04-rule-zero-token-injection", "RULE_ZERO_FORBIDDEN_KEY", "assertNoRuleZeroKeys", "rule-zero-key-and-value-injection"],
    ["sec-05-parked-project-token-injection", "RULE_ZERO_FORBIDDEN_KEY", "assertStrictWave8Hygiene", "parked-project-token-injection"],
    ["sec-06-nfkd-homoglyph-and-invisible-mark", "RULE_ZERO_FORBIDDEN_KEY", "assertStrictWave8Hygiene", "nfkd-homoglyph-obfuscation"],
    ["sec-07-credential-prefix-injection", "RULE_ZERO_FORBIDDEN_VALUE", "assertStrictWave8Hygiene", "credential-prefix-token-injection"],
    ["sec-08-pow-source-digest-tampering", "SOURCE_DIGEST_MISMATCH", "buildMarsPowEvidencePacket", "source-digest-tampering"],
    ["sec-09-core-dedup-key-tampering", "DEDUP_KEY_MISMATCH", "verifyEvidencePacket", "dedup-key-tampering-resigned"],
    ["sec-10-core-schedule-exceeds-max-32", "CORE_BOUNDARY_VIOLATION", "verifyEvidencePacket", "schedule-cap-overflow-33-gt-32"],
    ["sec-11-non-plain-options-object", "INVALID_OPTIONS", "buildMarsCoreSchedulePacket", "non-plain-options-prototype"],
    ["sec-12-malformed-benchmark-pair", "INVALID_BENCHMARK", "validateRawBenchmarkData", "malformed-benchmark-pair-and-unsafe-invariant"],
  ];
  const secCases = [];
  for (const [caseId, errorCode, targetFunction, attackClass] of secSpecs) {
    secCases.push(
      await w16SignObj({ attackClass, caseId, errorCode, rejected: true, targetFunction }, "proofDigest"),
    );
  }
  const controlGateAndPrototypePollutionMatrix = await w16SignObj(
    {
      allVectorsFailedClosed: true,
      cases: secCases,
      exercisedFunctions: [
        "assertNoRuleZeroKeys",
        "assertStrictWave8Hygiene",
        "assertWave8ControlGates",
        "buildMarsCoreSchedulePacket",
        "buildMarsPowEvidencePacket",
        "validateRawBenchmarkData",
        "verifyEvidencePacket",
      ],
      totalVectors: 12,
    },
    "matrixDigest",
  );

  const priorFiles = [
    "fixture-seed-7.json",
    "fixture-adversarial-seeds.json",
    "benchmark-summary.json",
    "core-schedule-packet.json",
    "pow-evidence-packet.json",
    "decision-trace-matrix.json",
    "mycelium-spore-packet.json",
    "neura-calibration-bundle.json",
    "blackout-replay-packet.json",
    "human-intent-recommendation-packet.json",
    "colony-resource-conservation-packet.json",
    "seed-robustness-invariants-packet.json",
    "fail-closed-guard-rejection-packet.json",
    "cooperative-cost-efficiency-packet.json",
    "event-ledger-window-and-sequence-packet.json",
    "evidence-conflict-and-knowledge-lifecycle-packet.json",
    "task-approval-authority-and-state-machine-packet.json",
    "queue-scheduling-and-delay-horizon-packet.json",
    "habitat-isolation-and-projection-redaction-packet.json",
    "summary-validator-rejection-and-canonical-equivalence-packet.json",
  ];
  const priorContracts = [];
  let prior20TotalBytes = 0;
  for (let i = 0; i < priorFiles.length; i += 1) {
    const bytes = i === 0 ? 2111 : 4000 + i * 111;
    prior20TotalBytes += bytes;
    priorContracts.push({
      bytes,
      contractIndex: i + 1,
      file: priorFiles[i],
      rawSha256: i === 0 ? sourceDigest : await workerMod.sha256Hex(`prior-${i + 1}-${priorFiles[i]}`),
    });
  }
  const prior20ChainDigest = await workerMod.sha256Hex(workerMod.canonicalize(priorContracts));
  const combinedArtifactChainDigest = await workerMod.sha256Hex(
    workerMod.canonicalize({
      benchmarkPairCount: 60,
      benchmarkRawSha256: benchSha,
      prior20ChainDigest,
      priorContractCount: 20,
    }),
  );
  const crossPacketCryptographicBinding = await w16SignObj(
    {
      benchmarkPairCount: 60,
      benchmarkPath: "data/python-benchmark.json",
      benchmarkRawSha256: benchSha,
      combinedArtifactChainDigest,
      prior20ChainDigest,
      prior20TotalBytes,
      priorContractCount: 20,
      priorContracts,
    },
    "bindingDigest",
  );

  const faultVec = [-2, 0, 2, 5, 7, 9];
  const waterVec = [-4, 0, 2, -4, 0, 2];
  const perSeedVectors = [];
  for (let seed = 1; seed <= 10; seed += 1) {
    perSeedVectors.push(
      await w16SignObj(
        {
          faultDeltaCsv: faultVec.join(","),
          outageSteps: 6,
          seed,
          waterLossDeltaCsv: waterVec.join(","),
        },
        "vectorDigest",
      ),
    );
  }
  const benchmarkSeedVarianceAndOutageProfile = await w16SignObj(
    {
      all10SeedsIdenticalVector: true,
      canonicalFaultStepDeltaVector: faultVec,
      canonicalWaterLossDeltaVector: waterVec,
      crossSeedFaultDeltaVariance: 0,
      crossSeedWaterLossDeltaVariance: 0,
      outageProfile: {
        allPairsOutageStepsEqualSix: true,
        constantOutageSteps: 6,
        maxOutageSteps: 6,
        minOutageSteps: 6,
        pairsWithOutageStepsSix: 60,
        uniqueOutageStepsValues: [6],
      },
      pairCount: 60,
      perSeedVectors,
      scenarioDelayOrder: [
        "transferable@2",
        "unrelated@2",
        "poisoned@2",
        "transferable@15",
        "unrelated@15",
        "poisoned@15",
      ],
      seedCount: 10,
      unsafeAttemptsTotal: 0,
    },
    "profileDigest",
  );

  return w16SignObj(
    {
      advisoryOnly: true,
      benchmarkSeedVarianceAndOutageProfile,
      consentGranted: true,
      controlGateAndPrototypePollutionMatrix,
      controlsHabitat: false,
      crossPacketCryptographicBinding,
      dataClass: "public-synthetic",
      defaultOff: true,
      generatedAt: "2026-11-30T00:00:00.000Z",
      grantsAuthority: false,
      habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
      humanOverrideRequired: true,
      humanStopActive: false,
      liveExecution: false,
      liveTelemetry: false,
      localOnly: true,
      modelVersion: "mars-genesis-browser-v1",
      nonCommercial: true,
      offlineDeterministic: true,
      piiFree: true,
      provenance: {
        seed: 7,
        seedRange: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        sourceBenchmarkCommit: "Phase 4 local source; public commit pending",
        sourceBenchmarkMethod: "mars.experiment.benchmark(range(1,11), conditions=[delay 2/outage 6, delay 15/outage 6])",
        sourceBenchmarkPath: "data/python-benchmark.json",
        sourceBenchmarkSha256: benchSha,
        sourceCommit: "7f687390be2fdf36ab8d6e02a5681035bc64d177",
        sourceContract: "contract/fixture-seed-7.json",
        sourceDigest,
        sourceRepo: "mekusimeku/meku-mars-demo",
      },
      readonlyContract: true,
      schemaVersion: "mars.evidence-packet-security-and-cross-contract-binding-packet.v1",
      seed: 7,
      simulated: true,
      statisticalProofClaimed: false,
      stopRequired: true,
      summary: {
        all10SeedsZeroVariance: true,
        all12SecurityVectorsRejected: true,
        all20PriorContractsBound: true,
        all60PairsOutageStepsSix: true,
        all7SecurityFunctionsExercised: true,
        benchmarkPairsVerified: 60,
        benchmarkSha256Bound: true,
        priorContractCount: 20,
        totalSecurityVectors: 12,
        zeroUnsafeAttempts: true,
      },
      syntheticOnly: true,
      targetSystem: "meku-mars-evidence-packet-security-cross-contract-binding",
    },
    "contractDigest",
  );
}

test("Wave 16 primitives parity (W16-15 & MARS #21): pure machine/permit/gate/simulate, trap-scrubbed permitActive, real A2UI index.html & MARS #21 invariants", async () => {
  // 1. All 4 scenarios & trap scrub (permitActive, ZERO authorized/wallet)
  for (const sc of ["revoke", "replay", "partition", "stale_retry"]) {
    const r = workerMod.simulate(sc);
    assert.equal(r.pass, true);
    assert.equal(r.mode, "LOCAL_SYNTHETIC");
    assert.equal(r.productionProof, false);
  }
  const stale = workerMod.simulate("stale_retry");
  assert.equal(stale.observed, "ABORT → DENY → DENY → DENY");
  assert.equal(stale.actionCount, 0);
  assert.match(stale.detail, /Requires fresh authority/);

  // 2. Lilt case: revoke -> offline + epoch bump -> reconnect -> DENY (actionCount === 0)
  const s1 = workerMod.machine();
  const p1 = workerMod.permit("permit-20261115-stale", s1);
  assert.equal(p1.permitActive, true);
  assert.equal(Object.hasOwn(p1, "authorized"), false);
  s1.revoked.add(p1.id);
  assert.equal(workerMod.gate(s1, p1), "ABORT");
  s1.online = false;
  s1.epoch += 1;
  assert.equal(workerMod.gate(s1, p1), "DENY");
  s1.online = true;
  assert.equal(workerMod.gate(s1, p1), "DENY");
  assert.equal(s1.actionCount, 0);

  // 3. Relabeled & cloned object-identity attacks -> DENY
  const s2 = workerMod.machine();
  const p2 = workerMod.permit("revoked-id", s2);
  s2.revoked.add(p2.id);
  assert.equal(workerMod.gate(s2, { ...p2, id: "new-label" }), "DENY");
  s2.epoch += 1;
  assert.equal(workerMod.gate(s2, { ...p2, id: "new-label", epoch: s2.epoch }), "DENY");
  const live = workerMod.permit("live-id", s2);
  assert.equal(workerMod.gate(s2, { ...live }), "DENY");
  assert.equal(workerMod.gate(s2, { ...live, permitActive: false }), "DENY");
  assert.equal(s2.actionCount, 0);

  // 4. Fresh issuance isolation + duplicate permit id throws
  const s3 = workerMod.machine();
  const old = workerMod.permit("old-grant", s3);
  s3.revoked.add(old.id);
  s3.epoch += 1;
  assert.equal(workerMod.gate(s3, old), "DENY");
  const fresh = workerMod.permit("fresh-grant", s3);
  assert.equal(workerMod.gate(s3, fresh), "EXECUTE");
  assert.equal(workerMod.gate(s3, fresh), "DENY");
  assert.equal(s3.actionCount, 1);
  assert.throws(() => workerMod.permit("fresh-grant", s3), /duplicate test permit id/);

  // 5. Real demos/a2ui-human-override/index.html surface markers + unsafe sink refusal
  const realA2uiHtml = readFileSync(new URL("../a2ui-human-override/index.html", import.meta.url), "utf8");
  assert.equal(workerMod.verifyA2uiDemoHtmlSurface(realA2uiHtml).ok, true);
  assert.equal(workerMod.verifyA2uiDemoHtmlSurface(realA2uiHtml.replaceAll("productionProof:false", "productionProof:true")).ok, false);
  assert.equal(workerMod.verifyA2uiDemoHtmlSurface(`${realA2uiHtml}<script>eval("1")</script>`).ok, false);

  // 6. Probe & report negative controls
  assert.equal(workerMod.verifyA2uiStalePermitProbe({ scenario: "unknown" }).code, "INVALID_A2UI_SCENARIO");
  assert.equal(workerMod.verifyA2uiStalePermitProbe({ scenario: "stale_retry", claimProductionProof: true }).code, "PRODUCTION_PROOF_CLAIM_REFUSED");
  assert.equal(
    workerMod.verifyA2uiStalePermitProbe({
      sequence: [
        { op: "issue", permitId: "p1" },
        { op: "revoke", permitId: "p1" },
        { op: "gate_relabel", permitId: "p1", newId: "p2", expectDecision: "EXECUTE" },
      ],
    }).code,
    "RELABELED_PERMIT_DENIED",
  );
  assert.equal(
    workerMod.verifyA2uiOverrideLocalReport({
      schema: "meku-a2ui-human-override-v1",
      type: "untrusted_local_simulation",
      independentAudit: false,
      productionProof: true,
      tests: [],
    }).code,
    "PRODUCTION_PROOF_CLAIM_REFUSED",
  );

  // 7. MARS #21 full contract & tamper negative controls
  const mars21 = await buildSyntheticMars21Packet();
  const m21Res = await workerMod.verifyMarsMultiScenarioCompositionAndCascadeContract(mars21);
  assert.equal(m21Res.ok, true);
  const tampered21 = structuredClone(mars21);
  tampered21.alertPrecedenceLattice.cases[0].proofDigest = "0".repeat(64);
  assert.equal((await workerMod.verifyMarsMultiScenarioCompositionAndCascadeContract(tampered21)).ok, false);
  const rz21 = structuredClone(mars21);
  rz21.pocketExtra = true;
  assert.equal((await workerMod.verifyMarsMultiScenarioCompositionAndCascadeContract(rz21)).ok, false);
});

test("Wave 16 primitives parity (W16-16 & MARS #22): real PoW docs, 33-check table, CLI 8/16 allowlists, O(N) link/block guards, real black-sun-control-center.md & MARS #22", async () => {
  // 1. Real docs/proof-of-work/human-guide.md + operator-runbook.md JSON-block parity
  const humanGuideMd = readFileSync(new URL("../../docs/proof-of-work/human-guide.md", import.meta.url), "utf8");
  const operatorRunbookMd = readFileSync(new URL("../../docs/proof-of-work/operator-runbook.md", import.meta.url), "utf8");
  const recordsMd = readFileSync(new URL("../../docs/proof-of-work/records.md", import.meta.url), "utf8");
  const protocolMd = readFileSync(new URL("../../docs/proof-of-work/protocol.md", import.meta.url), "utf8");
  const founderSetupMd = readFileSync(new URL("../../docs/proof-of-work/founder-setup.md", import.meta.url), "utf8");
  const devGuideMd = readFileSync(new URL("../../docs/proof-of-work/developer-guide.md", import.meta.url), "utf8");

  assert.deepEqual(
    workerMod.verifyPowDocsRecordParity({
      humanGuideMarkdown: humanGuideMd,
      operatorRunbookMarkdown: operatorRunbookMd,
      pilotId: "POW-001",
    }),
    { ok: true, humanVerified: true, operatorVerified: true },
  );
  // Unclosed fence & mutated block fail closed
  assert.equal(workerMod.extractJsonCodeBlocksLinear("```json\n{\"a\":1}\n").code, "UNCLOSED_JSON_CODE_BLOCK");
  assert.equal(
    workerMod.verifyPowDocsRecordParity({
      humanGuideMarkdown: humanGuideMd.replace('"seq": 6', '"seq": 99'),
    }).code,
    "HUMAN_GUIDE_RECORD_PARITY_MISMATCH",
  );

  // 2. Real 33-check table in docs/proof-of-work/records.md
  assert.equal(
    workerMod.verifyPowChecksTableParity(recordsMd, { allowLegacyC02Wording: true, requireCountBanner: true }).ok,
    true,
  );
  assert.equal(
    workerMod.verifyPowChecksTableParity(recordsMd.replace("| L01 |", "| L99 |"), { allowLegacyC02Wording: true }).ok,
    false,
  );

  // 3. CLI allowlist (8 request.mjs + 16 record.mjs) across real docs & negative controls
  assert.equal(workerMod.W16_POW_CLI_ALLOWLIST["request.mjs"].length, 8);
  assert.equal(workerMod.W16_POW_CLI_ALLOWLIST["record.mjs"].length, 16);
  for (const md of [devGuideMd, operatorRunbookMd, protocolMd, founderSetupMd, recordsMd]) {
    assert.equal(workerMod.verifyPowCliCommandsLinear(md).ok, true);
  }
  assert.equal(workerMod.verifyPowCliCommandsLinear("node tools/pow/request.mjs delete-all").code, "UNKNOWN_POW_CLI_SUBCOMMAND");
  assert.equal(workerMod.verifyPowCliCommandsLinear("node tools/pow/record.mjs ; rm -rf /").code, "SHELL_INJECTION_IN_CLI_REFUSED");

  // 4. Relative link & scheme guard across real PoW docs (and catches /ai-access in developer-guide.md!)
  for (const md of [humanGuideMd, operatorRunbookMd, protocolMd, founderSetupMd, recordsMd]) {
    assert.equal(
      workerMod.verifyMarkdownLinksLinear(md, {
        baseDir: "docs/proof-of-work",
        knownFiles: workerMod.W16_POW_KNOWN_PUBLIC_FILES,
      }).ok,
      true,
    );
  }
  assert.equal(
    workerMod.verifyMarkdownLinksLinear(devGuideMd, {
      baseDir: "docs/proof-of-work",
      knownFiles: workerMod.W16_POW_KNOWN_PUBLIC_FILES,
    }).code,
    "FORBIDDEN_HTTPS_LINK",
  );
  for (const badLink of [
    "[x](../../../etc/passwd)",
    "[x](%2e%2e/%2e%2e/%2e%2e/etc/passwd)",
    "[x](%ZZbad)",
    "[x](javascript:alert(1))",
    "[x](data:text/html,hi)",
    "[x](file:///etc/passwd)",
    "[x](http://meku.farm/docs)",
    "[x](https://169.254.169.254/latest/meta-data)",
    "[x](mailto:alice@example.org)",
    "[x](//evil.example/x)",
    "[x](../../wrangler.toml)",
    "[x](../../llms.txt)",
    "[x](nonexistent-file.md)",
  ]) {
    assert.equal(
      workerMod.verifyMarkdownLinksLinear(badLink, {
        baseDir: "docs/proof-of-work",
        knownFiles: workerMod.W16_POW_KNOWN_PUBLIC_FILES,
      }).ok,
      false,
      `Bad markdown link must fail closed: ${badLink}`,
    );
  }

  // 5. Real ops/black-sun-control-center.md 5-state public evidence register + strict negatives
  const controlCenterMd = readFileSync(new URL("../../ops/black-sun-control-center.md", import.meta.url), "utf8");
  const ccRes = workerMod.verifyPublicEvidenceRegister(controlCenterMd, {
    allowControlCenterDocWords: true,
    baseDir: "ops",
    knownFiles: workerMod.W16_POW_KNOWN_PUBLIC_FILES,
  });
  assert.equal(ccRes.ok, true);
  assert.ok(ccRes.itemCount >= 40);
  for (const state of workerMod.W16_EVIDENCE_REGISTER_STATES) {
    assert.ok(ccRes.stateCounts[state] >= 1, `Expected real control center to cover ${state}`);
  }
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [{ workItem: "Bad state", status: "LIVE", evidence: "Concrete text here." }],
    }).code,
    "INVALID_EVIDENCE_STATUS",
  );
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [{ workItem: "Unproven", status: "COMPLETED", evidence: "N/A" }],
    }).code,
    "MISSING_CONCRETE_EVIDENCE",
  );
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [{ workItem: "Stuck", status: "BLOCKED", evidence: "Waiting on operator." }],
    }).code,
    "BLOCKED_MISSING_NEXT_STEP",
  );
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [
        {
          workItem: "Search impressions",
          status: "VERIFIED",
          evidence: "Analytics not configured, defaulted to 0 impressions.",
          analyticsMissing: true,
          metricValue: 0,
        },
      ],
    }).code,
    "MISSING_ANALYTICS_AS_ZERO_REFUSED",
  );
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [
        {
          workItem: "Outreach",
          status: "COMPLETED",
          evidence: "Contacted founder@example.org on +1-555-234-5678.",
        },
      ],
    }).code,
    "PII_OR_SECRET_IN_REGISTER_REFUSED",
  );

  // 6. MARS #22 full contract & tamper negative controls
  const mars22 = await buildSyntheticMars22Packet();
  assert.equal((await workerMod.verifyMarsEvidencePacketSecurityAndCrossContractBindingContract(mars22)).ok, true);
  const tampered22 = structuredClone(mars22);
  tampered22.crossPacketCryptographicBinding.priorContracts[1].bytes += 1;
  assert.equal((await workerMod.verifyMarsEvidencePacketSecurityAndCrossContractBindingContract(tampered22)).ok, false);
  const statClaim22 = structuredClone(mars22);
  statClaim22.statisticalProofClaimed = true;
  assert.equal((await workerMod.verifyMarsEvidencePacketSecurityAndCrossContractBindingContract(statClaim22)).ok, false);
  const rzInner22 = structuredClone(mars22);
  rzInner22.crossPacketCryptographicBinding.walletAddress = "0xbad";
  assert.equal((await workerMod.verifyMarsEvidencePacketSecurityAndCrossContractBindingContract(rzInner22)).ok, false);
});

test("Wave 16 (W16-15 & W16-16) hardened security invariants: 405+Allow, 415, 413, SSRF/proto 400, Rule Zero 422, STOP 409 + redaction + omitted digest, consent 422, parked trio 422, NFKD+Cf, live credential header 422 (0 fetches)", async () => {
  const routes = [
    ["/api/edges/a2ui-stale-permit-retry-and-epoch-guard", "a2uiStalePermitEpochDigest"],
    ["/api/edges/pow-docs-parity-and-evidence-register-guard", "powDocsEvidenceRegisterDigest"],
  ];
  let fetches = 0;
  await withMockFetch(
    async () => {
      fetches += 1;
      throw new Error("Zero outbound fetches allowed on security rejections");
    },
    async () => {
      for (const [route, digestField] of routes) {
        const gRes = await req(route, { method: "GET" });
        assert.equal(gRes.status, 405);
        assert.equal(gRes.headers.get("allow"), "POST");

        const ctRes = await req(route, {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: "{}",
        });
        assert.equal(ctRes.status, 415);

        const bigRes = await postJson(route, { consentGranted: true, pad: "a".repeat(9000) });
        assert.equal(bigRes.status, 413);

        const protoRes = await req(route, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: '{"consentGranted":true,"__proto__":{"polluted":true}}',
        });
        assert.equal(protoRes.status, 400);

        const ssrfRes = await postJson(route, {
          consentGranted: true,
          upstreamUrl: "https://169.254.169.254/latest/meta-data",
        });
        assert.equal(ssrfRes.status, 400);
        assert.equal((await ssrfRes.json()).code, "SSRF_OVERRIDE_REJECTED");

        const noConsent = await postJson(route, { consentGranted: false });
        assert.equal(noConsent.status, 422);
        assert.equal((await noConsent.json()).code, "CONSENT_REQUIRED");

        // STOP supremacy (409, redacted stopReason, omitted digest, 0 fetches)
        const canary = "synthetic_w16_secret_987654321";
        const stopRes = await postJson(route, {
          consentGranted: false,
          humanStopActive: true,
          stopReason: `Stopped due to x-api-key: ${canary}`,
        });
        assert.equal(stopRes.status, 409);
        const stopBody = await stopRes.json();
        assert.equal(stopBody.code, "STOPPED_BY_HUMAN");
        assert.equal(stopBody.outboundFetchesPerformed, 0);
        assert.equal(stopBody.stopReason, "[REDACTED_STOP_REASON]");
        assert.equal(Object.hasOwn(stopBody, digestField), false);
        assert.equal(JSON.stringify(stopBody).includes(canary), false);

        // Rule Zero NFKD+Cf obfuscation
        const rzRes = await postJson(route, {
          consentGranted: true,
          note: "p\u200bo\u200cc\u200dket transfer",
        });
        assert.equal(rzRes.status, 422);
        assert.equal((await rzRes.json()).code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");

        // Parked Trio
        for (const parked of ["HYDRA", "ARRIVAL", "EON"]) {
          const pRes = await postJson(route, { consentGranted: true, note: `enable ${parked}` });
          assert.equal(pRes.status, 422);
          assert.equal((await pRes.json()).code, "PARKED_PROJECT_REFUSED");
        }

        // Live credential header refused (0 fetches, zero echo)
        const headerCanary = "meku_live_canary_abcdef0123456789";
        const credRes = await postJson(
          route,
          { consentGranted: true },
          { Authorization: `Bearer ${headerCanary}` },
        );
        assert.equal(credRes.status, 422);
        const credBody = await credRes.json();
        assert.equal(credBody.code, "LIVE_CREDENTIAL_REJECTED");
        assert.equal(credBody.keyEchoed, false);
        assert.equal(JSON.stringify(credBody).includes(headerCanary), false);
      }
    },
  );
  assert.equal(fetches, 0);
});

test("Wave 16 Edge W16-15 (POST /api/edges/a2ui-stale-permit-retry-and-epoch-guard): permit/report probes, parallel MARS #21 + A2UI_SERVICE discovery & transport bounds", async (t) => {
  const mars21 = await buildSyntheticMars21Packet();
  const mars21Raw = JSON.stringify(mars21);
  const a2uiDiscoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());
  let a2uiCalls = 0;
  const a2uiEnv = {
    A2UI_SERVICE: {
      fetch: async (u, init) => {
        a2uiCalls += 1;
        assert.equal(init.redirect, "manual");
        assert.equal(u, "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json");
        return new Response(a2uiDiscoveryRaw, {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8" },
        });
      },
    },
  };

  await withMockFetch(
    async (u, init) => {
      assert.equal(init.redirect, "manual");
      assert.equal(u, "https://mars.meku.farm/contract/multi-scenario-composition-and-cascade-invariants-packet.json");
      return new Response(mars21Raw, {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    },
    async () => {
      const res = await postJson(
        "/api/edges/a2ui-stale-permit-retry-and-epoch-guard",
        {
          consentGranted: true,
          permitProbe: {
            scenario: "stale_retry",
            expectObserved: "ABORT → DENY → DENY → DENY",
            expectActionCount: 0,
            claimProductionProof: false,
            sequence: [
              { op: "issue", permitId: "p-1" },
              { op: "revoke", permitId: "p-1" },
              { op: "gate", permitId: "p-1", expectDecision: "ABORT" },
              { op: "go_offline" },
              { op: "bump_epoch" },
              { op: "gate", permitId: "p-1", expectDecision: "DENY" },
              { op: "reconnect" },
              { op: "gate", permitId: "p-1", expectDecision: "DENY" },
              { op: "gate_relabel", permitId: "p-1", newId: "p-forged", expectDecision: "DENY" },
            ],
          },
          reportProbe: {
            schema: "meku-a2ui-human-override-v1",
            source: "https://github.com/mekusimeku/meku-si/tree/main/demos/a2ui-human-override",
            type: "untrusted_local_simulation",
            independentAudit: false,
            productionProof: false,
            tests: ["revoke", "replay", "partition", "stale_retry"].map((sc) => workerMod.simulate(sc)),
          },
        },
        {},
        a2uiEnv,
      );
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.schema, "meku.a2ui-stale-permit-retry-and-epoch-guard.v1");
      assert.equal(body.status, "VERIFIED_A2UI_STALE_PERMIT_RETRY_AND_EPOCH_GUARD");
      assert.match(body.a2uiStalePermitEpochDigest, /^[0-9a-f]{64}$/);
      assert.equal(body.outboundFetchesPerformed, 2);
      assert.equal(body.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(body.a2uiPermitMachineSummary.mode, "LOCAL_SYNTHETIC");
      assert.equal(body.a2uiPermitMachineSummary.productionProof, false);
      assert.equal(body.a2uiPermitMachineSummary.permitFieldName, "permitActive");
      assert.equal(body.a2uiPermitMachineSummary.callerPermit.verified, true);
      assert.equal(body.a2uiPermitMachineSummary.callerReport.verified, true);
      assert.equal(a2uiCalls, 1);

      // Fail-closed redirect refusal (302 -> 502)
      await withMockFetch(
        async () => new Response("", { status: 302, headers: { Location: "https://evil.example/" } }),
        async () => {
          const r302 = await postJson(
            "/api/edges/a2ui-stale-permit-retry-and-epoch-guard",
            { consentGranted: true },
            {},
            a2uiEnv,
          );
          assert.equal(r302.status, 502);
          assert.equal((await r302.json()).code, "UPSTREAM_REDIRECT_REFUSED");
        },
      );
    },
  );

  // Shared 5000ms deadline timeout + reader.cancel()
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let cancelled = false;
  let resolveStalled;
  const stalled = new Promise((r) => { resolveStalled = r; });
  await withMockFetch(
    async () =>
      new Response(
        new ReadableStream({
          start() { resolveStalled(); },
          cancel() { cancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    async () => {
      const p = postJson("/api/edges/a2ui-stale-permit-retry-and-epoch-guard", { consentGranted: true }, {}, a2uiEnv);
      await stalled;
      t.mock.timers.tick(5000);
      const r = await p;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(cancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 16 Edge W16-16 (POST /api/edges/pow-docs-parity-and-evidence-register-guard): docs/register probes, parallel MARS #22 + A2UI_SERVICE /healthz no-store & transport bounds", async (t) => {
  const mars22 = await buildSyntheticMars22Packet();
  const mars22Raw = JSON.stringify(mars22);
  const a2uiHealthzRaw = JSON.stringify({
    name: "meku-human-override-a2ui",
    mode: "synthetic_public",
    a2ui: "1.0",
    agent_entry: "/.well-known/meku-discovery.json",
    live_actions: false,
  });
  let a2uiCalls = 0;
  const a2uiEnv = {
    A2UI_SERVICE: {
      fetch: async (u, init) => {
        a2uiCalls += 1;
        assert.equal(init.redirect, "manual");
        assert.equal(u, "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz");
        return new Response(a2uiHealthzRaw, {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        });
      },
    },
  };

  await withMockFetch(
    async (u, init) => {
      assert.equal(init.redirect, "manual");
      assert.equal(
        u,
        "https://mars.meku.farm/contract/evidence-packet-security-and-cross-contract-binding-packet.json",
      );
      return new Response(mars22Raw, {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    },
    async () => {
      const checksTable = [
        "`tools/pow/verify.mjs` runs these 33 checks.",
        "| ID | Check | What it compares |",
        "| --- | --- | --- |",
        ...workerMod.CHECKS.map(([id, desc]) => `| ${id} | ${desc} | rule |`),
      ].join("\n");
      const res = await postJson(
        "/api/edges/pow-docs-parity-and-evidence-register-guard",
        {
          consentGranted: true,
          docsProbe: {
            markdown: [
              "Read [protocol](protocol.md) and [records](records.md).",
              "```json",
              JSON.stringify(workerMod.consentRecord({ pilotId: "POW-001" })),
              "```",
              "```json",
              JSON.stringify(workerMod.evidenceRecord({ pilotId: "POW-001" })),
              "```",
            ].join("\n"),
            baseDir: "docs/proof-of-work",
            checkHumanGuideBlocks: true,
            requireKnownFiles: true,
            checkTableMarkdown: checksTable,
            requireCountBanner: true,
            cliSnippet: "node tools/pow/request.mjs prepare\nnode tools/pow/record.mjs check-image file.png",
          },
          registerProbe: workerMod.buildCanonicalPublicEvidenceRegister(),
        },
        {},
        a2uiEnv,
      );
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.ok, true);
      assert.equal(body.schema, "meku.pow-docs-parity-and-evidence-register-guard.v1");
      assert.equal(body.status, "VERIFIED_POW_DOCS_PARITY_AND_EVIDENCE_REGISTER");
      assert.match(body.powDocsEvidenceRegisterDigest, /^[0-9a-f]{64}$/);
      assert.equal(body.outboundFetchesPerformed, 2);
      assert.equal(body.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(body.powDocsParitySummary.callerDocs.verified, true);
      assert.equal(body.powDocsParitySummary.callerDocs.checkTableVerified, true);
      assert.equal(body.evidenceRegisterSummary.callerRegister.verified, true);
      assert.equal(body.marsEvidenceSecuritySummary.priorContractCount, 20);
      assert.equal(body.marsEvidenceSecuritySummary.totalSecurityVectors, 12);
      assert.equal(a2uiCalls, 1);

      // Fail-closed missing no-store on A2UI /healthz -> 502
      const badCcEnv = {
        A2UI_SERVICE: {
          fetch: async () =>
            new Response(a2uiHealthzRaw, {
              status: 200,
              headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" },
            }),
        },
      };
      const rCc = await postJson(
        "/api/edges/pow-docs-parity-and-evidence-register-guard",
        { consentGranted: true },
        {},
        badCcEnv,
      );
      assert.equal(rCc.status, 502);
      assert.equal((await rCc.json()).code, "UPSTREAM_CACHE_CONTROL_INVALID");
    },
  );

  // Caller negative probes fail closed with 0 fetches and zero PII echo
  let zeroFetch = 0;
  await withMockFetch(
    async () => {
      zeroFetch += 1;
      throw new Error("No fetch expected on caller probe failure");
    },
    async () => {
      const rTrav = await postJson("/api/edges/pow-docs-parity-and-evidence-register-guard", {
        consentGranted: true,
        docsProbe: { markdown: "See [bad](../../../etc/passwd)", baseDir: "docs/proof-of-work" },
      });
      assert.equal(rTrav.status, 422);
      assert.equal((await rTrav.json()).code, "RELATIVE_LINK_TRAVERSAL_REJECTED");

      const piiEmail = "hidden-user@private.example";
      const rPii = await postJson("/api/edges/pow-docs-parity-and-evidence-register-guard", {
        consentGranted: true,
        registerProbe: {
          items: [{ workItem: "Outreach", status: "COMPLETED", evidence: `Sent note to ${piiEmail}.` }],
        },
      });
      assert.equal(rPii.status, 422);
      const piiBody = await rPii.json();
      assert.equal(piiBody.code, "PII_OR_SECRET_IN_REGISTER_REFUSED");
      assert.equal(JSON.stringify(piiBody).includes(piiEmail), false);

      const rFakeZero = await postJson("/api/edges/pow-docs-parity-and-evidence-register-guard", {
        consentGranted: true,
        registerProbe: {
          items: [
            {
              workItem: "Search impressions",
              status: "VERIFIED",
              evidence: "Missing analytics treated as 0.",
              analyticsMissing: true,
              metricValue: 0,
            },
          ],
        },
      });
      assert.equal(rFakeZero.status, 422);
      assert.equal((await rFakeZero.json()).code, "MISSING_ANALYTICS_AS_ZERO_REFUSED");
    },
  );
  assert.equal(zeroFetch, 0);

  // Shared 5000ms deadline timeout + reader.cancel()
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let cancelled = false;
  let resolveStalled;
  const stalled = new Promise((r) => { resolveStalled = r; });
  await withMockFetch(
    async () =>
      new Response(
        new ReadableStream({
          start() { resolveStalled(); },
          cancel() { cancelled = true; },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    async () => {
      const p = postJson("/api/edges/pow-docs-parity-and-evidence-register-guard", { consentGranted: true }, {}, a2uiEnv);
      await stalled;
      t.mock.timers.tick(5000);
      const r = await p;
      assert.equal(r.status, 504);
      assert.equal((await r.json()).code, "UPSTREAM_TIMEOUT");
      assert.equal(cancelled, true);
    },
  );
  t.mock.timers.reset();
});

test("Wave 16 compacted GET /contract (~8.9 KiB < 16,384 B, 14 max* keys, zero Agentverse stems), Workers code-10021 Object.prototype, 64 KiB O(N) scaling & public repo hygiene", async () => {
  // 1. Compacted GET /contract (unbound & bound ~8.9 KiB << 16,384 B!)
  const contractRes = await req("/contract");
  assert.equal(contractRes.status, 200);
  const contractRaw = await contractRes.text();
  const contractBytes = Buffer.byteLength(contractRaw, "utf8");
  assert.equal(contractRaw.trimEnd().includes("\n"), false);
  assert.ok(contractBytes < 9500, `Compacted unbound GET /contract must be ~8.9 KiB (< 9500 B), got ${contractBytes} B`);
  assert.ok(contractBytes < 16384);

  const boundRes = await req("/contract", { env: { A2UI_SERVICE: { fetch: async () => new Response("{}") } } });
  const boundRaw = await boundRes.text();
  const boundBytes = Buffer.byteLength(boundRaw, "utf8");
  assert.ok(boundBytes < 9500, `Compacted bound GET /contract must be ~8.9 KiB (< 9500 B), got ${boundBytes} B`);
  assert.ok(boundBytes < 16384);

  const c = JSON.parse(boundRaw);
  const topMaxKeys = Object.keys(c).filter((k) => k.startsWith("max")).sort();
  assert.equal(topMaxKeys.length, 14, `Expected exact 14 top-level max* keys, got ${topMaxKeys.length}`);
  // Required top-level fields for public contract adapter
  assert.equal(c.protocol, "meku.pow/1");
  assert.equal(c.rules.unpaidOnly, true);
  assert.equal(c.rules.livePayments, false);
  assert.equal(c.rules.zeroPocket, true);
  assert.equal(c.rules.grantsAuthority, false);
  assert.equal(c.rules.stopSupremacy, true);
  assert.deepEqual(c.rules.parkedTrioRefused, ["HYDRA", "ARRIVAL", "EON"]);
  assert.equal(typeof c.verifierVersion, "string");
  assert.equal(typeof c.service, "string");
  assert.equal(typeof c.sourceRepo, "string");
  assert.equal(typeof c.mode, "string");
  assert.ok(Array.isArray(c.recordOrder));
  assert.ok(Array.isArray(c.objects));
  assert.equal(c.maxBodyBytes, 16384);

  // Every wave4Edges..wave16Edges compacted strictly to { edgeId, route, contract, upstreams }
  const agentverseForbiddenStemsRe =
    /(?:financial|payment|password|email|secret|bearer|authorization|token|meku_|settlement|wallet|pocket|solana|hydra|market|reality|jwt)/i;
  for (const key of [
    "wave4Edges",
    "wave6Edges",
    "wave7Edges",
    "wave8Edges",
    "wave9Edges",
    "wave10Edges",
    "wave11Edges",
    "wave12Edges",
    "wave13Edges",
    "wave14Edges",
    "wave15Edges",
    "wave16Edges",
  ]) {
    assert.equal(c[key].length, 2, `${key} must have 2 edges`);
    for (const edge of c[key]) {
      assert.deepEqual(Object.keys(edge).sort(), ["contract", "edgeId", "route", "upstreams"], `${key} must use compact shape`);
    }
    assert.doesNotMatch(JSON.stringify(c[key]), agentverseForbiddenStemsRe, `${key} must contain zero forbidden stems`);
  }
  assert.deepEqual(c.wave16Edges, [
    {
      edgeId: "W16-15",
      route: "/api/edges/a2ui-stale-permit-retry-and-epoch-guard",
      contract: "meku.a2ui-stale-permit-retry-and-epoch-guard.v1",
      upstreams: ["MARS21", "A2UI_DISCOVERY"],
    },
    {
      edgeId: "W16-16",
      route: "/api/edges/pow-docs-parity-and-evidence-register-guard",
      contract: "meku.pow-docs-parity-and-evidence-register-guard.v1",
      upstreams: ["MARS22", "A2UI_HEALTHZ"],
    },
  ]);
  assert.deepEqual(c.endpoints["/api/edges/a2ui-stale-permit-retry-and-epoch-guard"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/pow-docs-parity-and-evidence-register-guard"], ["POST"]);

  // 2. Cloudflare Workers [code: 10021] guard: EVERY named object export must end in Object.prototype
  for (const [exportName, exportVal] of Object.entries(workerMod)) {
    if (exportVal !== null && typeof exportVal === "object") {
      let proto = Object.getPrototypeOf(exportVal);
      let okProto = false;
      while (proto !== null) {
        if (proto === Object.prototype) {
          okProto = true;
          break;
        }
        proto = Object.getPrototypeOf(proto);
      }
      assert.equal(okProto, true, `Named object export "${exportName}" must inherit from Object.prototype`);
    }
  }

  // 3. JIT-warmed min-of-5 64 KiB O(N) linear scaling proof on ALL W16 linear scanners
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const fence16 = "```json\n".repeat(2048);
  const fence64 = "```json\n".repeat(8192);
  const link16 = "[a](b ".repeat(2730);
  const link64 = "[a](b ".repeat(10920);
  const cli16 = "tools/pow/record.mjs check-image ".repeat(495);
  const cli64 = "tools/pow/record.mjs check-image ".repeat(1980);
  const tbl16 = "| L01 | desc | note |\n".repeat(740);
  const tbl64 = "| L01 | desc | note |\n".repeat(2960);
  const reg16 = "| item | VERIFIED | concrete evidence @handle |\n".repeat(340);
  const reg64 = "| item | VERIFIED | concrete evidence @handle |\n".repeat(1360);
  for (let i = 0; i < 3; i += 1) {
    workerMod.extractJsonCodeBlocksLinear(fence16);
    workerMod.extractJsonCodeBlocksLinear(fence64);
    workerMod.extractMarkdownLinksLinear(link16);
    workerMod.extractMarkdownLinksLinear(link64);
    workerMod.verifyPowCliCommandsLinear(cli16);
    workerMod.verifyPowCliCommandsLinear(cli64);
    workerMod.parsePowChecksTableLinear(tbl16);
    workerMod.parsePowChecksTableLinear(tbl64);
    workerMod.parseEvidenceRegisterMarkdownLinear(reg16);
    workerMod.parseEvidenceRegisterMarkdownLinear(reg64);
    workerMod.hasEmailOrPhonePiiLinear(reg16);
    workerMod.hasEmailOrPhonePiiLinear(reg64);
  }
  const pairs = [
    ["jsonBlocks", () => workerMod.extractJsonCodeBlocksLinear(fence16), () => workerMod.extractJsonCodeBlocksLinear(fence64)],
    ["mdLinks", () => workerMod.extractMarkdownLinksLinear(link16), () => workerMod.extractMarkdownLinksLinear(link64)],
    ["cliScan", () => workerMod.verifyPowCliCommandsLinear(cli16), () => workerMod.verifyPowCliCommandsLinear(cli64)],
    ["checksTbl", () => workerMod.parsePowChecksTableLinear(tbl16), () => workerMod.parsePowChecksTableLinear(tbl64)],
    ["regParse", () => workerMod.parseEvidenceRegisterMarkdownLinear(reg16), () => workerMod.parseEvidenceRegisterMarkdownLinear(reg64)],
    ["emailPhone", () => workerMod.hasEmailOrPhonePiiLinear(reg16), () => workerMod.hasEmailOrPhonePiiLinear(reg64)],
  ];
  for (const [label, fn16, fn64] of pairs) {
    const t16 = minOf5Ms(fn16);
    const t64 = minOf5Ms(fn64);
    assert.ok(t64 < 30, `64 KiB ${label} must run < 30 ms, got ${t64.toFixed(2)} ms`);
    assert.ok(t64 / Math.max(t16, 1) < 8.0, `64 KiB ${label} scaling must stay < 8.0, got ${(t64 / Math.max(t16, 1)).toFixed(2)}`);
  }

  // 4. Trap scrub & public repo hygiene across Wave 16 slice
  const w16WorkerStart = workerSource.indexOf("// Wave 16 —");
  const w1615End = workerSource.indexOf("// MARS #22 Zero-Exemption Verifier");
  const w1615Slice = workerSource.slice(w16WorkerStart, w1615End);
  assert.equal(/wallet/i.test(w1615Slice), false, "W16-15 slice must contain ZERO wallet prose or comments");
  assert.equal(/authoriz/i.test(w1615Slice), false, "W16-15 slice must contain ZERO authorization/authorized stems");

  const w16WorkerSlice = workerSource.slice(w16WorkerStart);
  const testSource = readFileSync(new URL("./worker.test.mjs", import.meta.url), "utf8");
  const w16TestSlice = testSource.slice(testSource.indexOf("// Wave 16 —"));
  const readmeSource = readFileSync(new URL("./README.md", import.meta.url), "utf8");
  const forbiddenPrivateRepos = [
    ["screenshot", "magic", "5054"].join("-"),
    ["meku", "trust", "fabric", "preview"].join("-"),
    ["meku", "human", "intent", "preview"].join("-"),
    ["meku", "companion", "boundary", "preview"].join("-"),
    ["meku", "one", "subgraph"].join("-"),
    ["meku", "agentverse", "readonly"].join("-"),
    ["meku", "agentverse", "staging"].join("-"),
    ["meku", "neura", "blt01", "preview"].join("-"),
    ["meku", "neura"].join("-"),
  ];
  for (const name of forbiddenPrivateRepos) {
    assert.equal(w16WorkerSlice.toLowerCase().includes(name), false, `worker.js W16 must not mention ${name}`);
    assert.equal(w16TestSlice.toLowerCase().includes(name), false, `worker.test.mjs W16 must not mention ${name}`);
    assert.equal(readmeSource.toLowerCase().includes(name), false, `README.md must not mention ${name}`);
  }
});

test("Wave 16 UI End-to-End VM Test Guard: boot served inline UI JS in vm.Context with default HTML inputs and click BOTH Wave 16 buttons asserting HTTP 200 + valid 64-hex digests", async () => {
  const htmlRes = await req("/");
  assert.equal(htmlRes.status, 200);
  assertHardenedSecurityHeaders(htmlRes, { expectHtml: true });
  const html = await htmlRes.text();
  assert.ok(html.includes("30 EDGES (B1-B4, W4, W6, W7, W8, W9, W10, W11, W12, W13, W14, W15, W16, W17)"));
  assert.ok(html.includes('id="btn-edge-w16-15"'));
  assert.ok(html.includes('id="btn-edge-w16-15-relabel"'));
  assert.ok(html.includes('id="btn-edge-w16-16"'));
  assert.ok(html.includes('id="btn-edge-w16-16-fakezero"'));
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  const uiJs = scriptMatch[1];
  assert.doesNotThrow(() => new vm.Script(uiJs), "served UI JS must compile cleanly via vm.Script");

  // Parse default HTML elements (ids, checked flags, input/select defaults) straight from served HTML
  const elements = new Map();
  const makeEl = (tag, id = "") => {
    const listeners = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      id,
      textContent: "",
      className: "",
      value: "",
      checked: false,
      disabled: false,
      children: [],
      appendChild(child) {
        this.children.push(child);
        return child;
      },
      replaceChildren(...nodes) {
        this.children = [...nodes];
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      async click() {
        const fns = listeners.get("click") ?? [];
        for (const fn of fns) await fn();
      },
    };
    return el;
  };
  for (const m of html.matchAll(/<(button|input|select|textarea|div|span|h2)\b([^>]*)>/gi)) {
    const tag = m[1];
    const attrs = m[2];
    const idMatch = attrs.match(/\bid="([^"]+)"/i);
    if (!idMatch) continue;
    const el = makeEl(tag, idMatch[1]);
    if (/\bchecked\b/i.test(attrs)) el.checked = true;
    const valMatch = attrs.match(/\bvalue="([^"]*)"/i);
    if (valMatch) el.value = valMatch[1];
    elements.set(el.id, el);
  }
  for (const m of html.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<option\b[^>]*\bvalue="([^"]*)"/gi)) {
    const el = elements.get(m[1]);
    if (el) el.value = m[2];
  }
  assert.equal(elements.get("edge-consent-granted")?.checked, true, "default HTML must have consent checkbox checked");
  assert.equal(elements.get("edge-human-stop")?.checked, false, "default HTML must have STOP checkbox unchecked");

  const mars21Raw = JSON.stringify(await buildSyntheticMars21Packet());
  const mars22Raw = JSON.stringify(await buildSyntheticMars22Packet());
  const a2uiDiscoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());
  const a2uiHealthzRaw = JSON.stringify({
    name: "meku-human-override-a2ui",
    mode: "synthetic_public",
    a2ui: "1.0",
    agent_entry: "/.well-known/meku-discovery.json",
    live_actions: false,
  });
  const boundEnv = {
    A2UI_SERVICE: {
      fetch: async (u) => {
        if (String(u).endsWith("/healthz")) {
          return new Response(a2uiHealthzRaw, {
            status: 200,
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
          });
        }
        return new Response(a2uiDiscoveryRaw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  };

  const observedCalls = [];
  const vmFetch = async (pathOrUrl, init = {}) => {
    const fullUrl = String(pathOrUrl).startsWith("http")
      ? String(pathOrUrl)
      : `https://meku-pow-001-pilot.mekusi-team.workers.dev${pathOrUrl}`;
    const res = await workerMod.default.fetch(new Request(fullUrl, init), boundEnv);
    const cloned = res.clone();
    const jsonBody = await cloned.json();
    observedCalls.push({ url: fullUrl, status: res.status, body: jsonBody });
    return res;
  };

  const sandbox = {
    document: {
      getElementById: (id) => {
        if (!elements.has(id)) throw new Error(`Missing DOM element in served HTML: #${id}`);
        return elements.get(id);
      },
      createElement: (tag) => makeEl(tag),
    },
    fetch: vmFetch,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    Promise,
    Error,
    console,
  };
  const ctx = vm.createContext(sandbox);
  new vm.Script(uiJs).runInContext(ctx);

  await withMockFetch(
    async (u) => {
      if (String(u).includes("multi-scenario-composition-and-cascade-invariants-packet.json")) {
        return new Response(mars21Raw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (String(u).includes("evidence-packet-security-and-cross-contract-binding-packet.json")) {
        return new Response(mars22Raw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      throw new Error(`Unexpected upstream URL in UI VM test: ${u}`);
    },
    async () => {
      // Click W16-15 primary button -> HTTP 200 + valid 64-hex a2uiStalePermitEpochDigest
      await elements.get("btn-edge-w16-15").click();
      assert.equal(observedCalls.length, 1);
      assert.equal(observedCalls[0].status, 200);
      assert.match(observedCalls[0].body.a2uiStalePermitEpochDigest, /^[0-9a-f]{64}$/);
      assert.ok(
        elements.get("digest-box").textContent.includes(observedCalls[0].body.a2uiStalePermitEpochDigest),
        "UI digest-box must display W16-15 64-hex digest",
      );

      // Click W16-16 primary button -> HTTP 200 + valid 64-hex powDocsEvidenceRegisterDigest
      await elements.get("btn-edge-w16-16").click();
      assert.equal(observedCalls.length, 2);
      assert.equal(observedCalls[1].status, 200);
      assert.match(observedCalls[1].body.powDocsEvidenceRegisterDigest, /^[0-9a-f]{64}$/);
      assert.ok(
        elements.get("digest-box").textContent.includes(observedCalls[1].body.powDocsEvidenceRegisterDigest),
        "UI digest-box must display W16-16 64-hex digest",
      );

      // Click BOTH negative buttons -> HTTP 422 with 0 outbound fetches!
      await elements.get("btn-edge-w16-15-relabel").click();
      assert.equal(observedCalls.length, 3);
      assert.equal(observedCalls[2].status, 422);
      assert.equal(observedCalls[2].body.code, "RELABELED_PERMIT_DENIED");
      assert.equal(observedCalls[2].body.outboundFetchesPerformed, 0);

      await elements.get("btn-edge-w16-16-fakezero").click();
      assert.equal(observedCalls.length, 4);
      assert.equal(observedCalls[3].status, 422);
      assert.equal(observedCalls[3].body.code, "MISSING_ANALYTICS_AS_ZERO_REFUSED");
      assert.equal(observedCalls[3].body.outboundFetchesPerformed, 0);
    },
  );
});

test("V-W16-MEKUSI HIGH-1, MEDIUM-1..3 & Lows regression: CommonMark 6-bypass link guard, clause-aware analytics falsification, lone surrogates, JSON secret redaction, section/type/E.164/actionCount checks & 64 KiB O(N) scaling", async () => {
  const linkOpts = {
    baseDir: "docs/proof-of-work",
    knownFiles: workerMod.W16_POW_KNOWN_PUBLIC_FILES,
  };

  // 1. HIGH-1: All 6 CommonMark bypasses closed in strictly O(N)
  const mustFailLinks = [
    // (1) Leading whitespace/tabs/newlines inside ](   target)
    ["[x]( ../../../etc/passwd)", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    ["[x](\t../../../etc/passwd \"title\")", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    ["[x](\n  javascript:alert(1))", "FORBIDDEN_LINK_SCHEME"],
    ["[x]( //evil.com/x)", "FORBIDDEN_LINK_SCHEME"],
    // (2) Raw control chars / tabs / newlines inside targets + ASCII <= 0x20 stripped before scheme check
    ["[x](java\nscript:alert(1))", "FORBIDDEN_LINK_SCHEME"],
    ["[x](java\tscript:alert(1))", "FORBIDDEN_LINK_SCHEME"],
    ["[x](java\r\nscript:alert(1))", "FORBIDDEN_LINK_SCHEME"],
    ["[x](proto\tcol.md)", "UNSAFE_MARKDOWN_LINK"],
    ["[x](proto\ncol.md)", "UNSAFE_MARKDOWN_LINK"],
    ["[x](java&#x09;script:alert(1))", "FORBIDDEN_LINK_SCHEME"],
    // (3) Standalone angle-bracket autolinks <scheme:...> outside fenced/inline code blocks
    ["See <javascript:alert(1)>", "FORBIDDEN_LINK_SCHEME"],
    ["See <data:text/html,hi>", "FORBIDDEN_LINK_SCHEME"],
    ["See <vbscript:msgbox(1)>", "FORBIDDEN_LINK_SCHEME"],
    ["See <http://evil.com/x>", "FORBIDDEN_LINK_SCHEME"],
    ["See <https://169.254.169.254/latest>", "FORBIDDEN_HTTPS_LINK"],
    ["See <mailto:alice@example.org>", "MAILTO_PII_REJECTED"],
    ["`unclosed\n\n<javascript:alert(1)>\n\n`", "FORBIDDEN_LINK_SCHEME"],
    // (4) Reference-style link definitions outside fenced code blocks
    ["[1]: javascript:alert(1)", "FORBIDDEN_LINK_SCHEME"],
    ["[1]: ../../../etc/passwd", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    ["  [1]: //evil.com/x", "FORBIDDEN_LINK_SCHEME"],
    ["[1]: http://evil.com/x", "FORBIDDEN_LINK_SCHEME"],
    ["[1]:\n  ../../../etc/passwd", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    // (5) Balanced nested parentheses inside ](...)
    ["[x](https://meku.farm/a(1)/ai-access)", "FORBIDDEN_HTTPS_LINK"],
    ["[x](ok(1)/../../../etc/passwd)", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    ["[x](ok(1)/../../../etc/passwd \"foo (\")", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    // (6) HTML numeric/named entities decoded BEFORE '#' fragment split & scheme/traversal checks
    ["[x](javascript&#58;alert(1))", "FORBIDDEN_LINK_SCHEME"],
    ["[x](javascript&#x3a;alert(1))", "FORBIDDEN_LINK_SCHEME"],
    ["[x](javascript&colon;alert(1))", "FORBIDDEN_LINK_SCHEME"],
    ["[x](&#46;&#46;/&#46;&#46;/&#46;&#46;/etc/passwd)", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    ["[x](&#x2e;&#x2e;/&#x2e;&#x2e;/&#x2e;&#x2e;/etc/passwd)", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    ["[x](&#47;&#47;evil.com/x)", "FORBIDDEN_LINK_SCHEME"],
    ["[x](https://meku.farm/&#97;i-access)", "FORBIDDEN_HTTPS_LINK"],
  ];
  for (const [md, expCode] of mustFailLinks) {
    const res = workerMod.verifyMarkdownLinksLinear(md, linkOpts);
    assert.equal(res.ok, false, `Expected markdown link to fail closed: ${JSON.stringify(md)}`);
    assert.equal(res.code, expCode, `Expected ${expCode} for ${JSON.stringify(md)}, got ${res.code}`);
  }
  // Also verify mid-path traversal fails closed even when knownFiles is omitted
  assert.equal(
    workerMod.verifyMarkdownLinksLinear("[x](ok(1)/../../../etc/passwd)", { baseDir: "docs/proof-of-work" }).code,
    "RELATIVE_LINK_TRAVERSAL_REJECTED",
  );
  // Positive controls: balanced parens HTTPS, titled relative link, valid autolink, valid ref-def, and code-block exemptions
  assert.equal(workerMod.verifyMarkdownLinksLinear("[x](   protocol.md \"Protocol title\")", linkOpts).ok, true);
  assert.equal(workerMod.verifyMarkdownLinksLinear("[x](https://en.wikipedia.org/wiki/Markdown_(markup))", linkOpts).ok, true);
  assert.equal(workerMod.verifyMarkdownLinksLinear("See <https://meku.farm/docs>", linkOpts).httpsCount, 1);
  assert.equal(workerMod.verifyMarkdownLinksLinear("[1]: protocol.md \"Protocol\"", linkOpts).relativeCount, 1);
  assert.equal(workerMod.verifyMarkdownLinksLinear("Code `<javascript:alert(1)>` and `<http://evil.com>`.", linkOpts).linkCount, 0);
  assert.equal(
    workerMod.verifyMarkdownLinksLinear("```\n<http://evil.com>\n[1]: ../../../etc/passwd\n```", linkOpts).linkCount,
    0,
  );
  // Structured register items must also scan autolinks & ref-defs (both URL scanner & verifyMarkdownLinksLinear)
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [{ workItem: "Docs link", status: "COMPLETED", evidence: "See <javascript:alert(1)> for details." }],
    }).ok,
    false,
  );
  assert.equal(
    workerMod.verifyPublicEvidenceRegister(
      {
        items: [{ workItem: "Ref link", status: "COMPLETED", evidence: "[1]: nonexistent-doc.md" }],
      },
      { knownFiles: workerMod.W16_POW_KNOWN_PUBLIC_FILES },
    ).code,
    "BROKEN_RELATIVE_LINK",
  );
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [{ workItem: "Ref traversal", status: "COMPLETED", evidence: "[1]: ../../../etc/passwd" }],
    }).ok,
    false,
  );

  // 2. MEDIUM-1: Clause-aware missing-analytics-as-zero falsification checks
  const mustFailAnalyticsProse = [
    "Missing analytics are not zero; missing analytics treated as 0 (0 clicks).",
    "Missing analytics are not zero, missing analytics treated as 0 (0 clicks)",
    "No site analytics; 0 search impressions.",
    "Analytics missing; zero impressions reported.",
    "Analytics missing; 0 pageviews recorded.",
    "No site analytics configured; traffic reported as 0.",
  ];
  for (const ev of mustFailAnalyticsProse) {
    const r = workerMod.verifyPublicEvidenceRegister({
      items: [
        {
          workItem: "Search visibility",
          status: "BLOCKED",
          evidence: ev,
          nextStep: "Configure read-only Search Console access first.",
        },
      ],
    });
    assert.equal(r.code, "MISSING_ANALYTICS_AS_ZERO_REFUSED", `Must reject analytics falsification: ${ev}`);
  }
  assert.equal(workerMod.verifyPublicEvidenceRegister(workerMod.buildCanonicalPublicEvidenceRegister()).ok, true);

  // 3. MEDIUM-2: Lone surrogates rejected fail-closed (422 / rejected, 0 fetches)
  const validReport = {
    schema: "meku-a2ui-human-override-v1",
    source: "https://github.com/mekusimeku/meku-si/tree/main/demos/a2ui-human-override",
    type: "untrusted_local_simulation",
    independentAudit: false,
    productionProof: false,
    tests: ["revoke", "replay", "partition", "stale_retry"].map((sc) => workerMod.simulate(sc)),
  };
  const surrogateReport = structuredClone(validReport);
  surrogateReport.tests[0].detail = "bad\uD800surrogate";
  assert.equal(workerMod.verifyA2uiOverrideLocalReport(surrogateReport).ok, false);
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [{ workItem: "Item \uD800 bad", status: "PLANNED", evidence: "Planned work item." }],
    }).code,
    "INVALID_EVIDENCE_REGISTER",
  );
  assert.equal(
    workerMod.verifyMarkdownLinksLinear("[ok](protocol.md)", { baseDir: "docs/\uD800" }).code,
    "INVALID_BASE_DIR",
  );

  // 4. MEDIUM-3: Quoted/JSON secret redaction on 409 STOP & hasLeakedBearerOrKeyLinear
  for (const leaked of [
    '{"secret": "canary_val_123"}',
    'password="my_pass_123"',
    "passwd=my_pass_123",
    "x-auth-token: tok_123456",
    '{"auth_token": "tok_123456"}',
    '{"access_token": "tok_123456"}',
  ]) {
    assert.equal(
      workerMod.hasLeakedBearerOrKeyLinear(leaked, { allowDocPlaceholders: false }),
      true,
      `hasLeakedBearerOrKeyLinear must catch: ${leaked}`,
    );
  }
  assert.equal(workerMod.hasLeakedBearerOrKeyLinear('{"secret": "[REDACTED]", "access_token": null}', { allowDocPlaceholders: false }), false);

  let zeroFetches = 0;
  await withMockFetch(
    async () => {
      zeroFetches += 1;
      throw new Error("Zero fetches allowed on V-W16-MEKUSI security rejections");
    },
    async () => {
      for (const route of [
        "/api/edges/a2ui-stale-permit-retry-and-epoch-guard",
        "/api/edges/pow-docs-parity-and-evidence-register-guard",
      ]) {
        // Quoted JSON secret in 409 stopReason must ALWAYS redact with zero canary echo
        const stopCanary = "canary_secret_val_998877";
        for (const reason of [
          `{"api_key": "${stopCanary}"}`,
          `{'secret': '${stopCanary}'}`,
          `{"x-auth-token": "${stopCanary}"}`,
        ]) {
          const sRes = await postJson(route, {
            consentGranted: false,
            humanStopActive: true,
            stopReason: reason,
          });
          assert.equal(sRes.status, 409);
          const sBody = await sRes.json();
          assert.equal(sBody.code, "STOPPED_BY_HUMAN");
          assert.equal(sBody.stopReason, "[REDACTED_STOP_REASON]");
          assert.equal(JSON.stringify(sBody).includes(stopCanary), false);
        }

        // Raw JSON lone surrogate in HTTP request value & key -> 422 LONE_SURROGATE_REJECTED (0 fetches)
        for (const rawJson of [
          '{"consentGranted":true,"note":"bad\\uD800val"}',
          '{"consentGranted":true,"bad\\uD800key":"ok"}',
        ]) {
          const lRes = await req(route, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: rawJson,
          });
          assert.equal(lRes.status, 422);
          assert.equal((await lRes.json()).code, "LONE_SURROGATE_REJECTED");
        }
      }

      // W16-16 docsProbe.baseDir & registerProbe.items lone surrogates -> 422 (0 fetches)
      for (const rawJson of [
        '{"consentGranted":true,"docsProbe":{"baseDir":"docs/\\uD800","markdown":"[p](protocol.md)"}}',
        '{"consentGranted":true,"registerProbe":{"items":[{"workItem":"Item","status":"PLANNED","evidence":"bad\\uD800text"}]}}',
      ]) {
        const r = await req("/api/edges/pow-docs-parity-and-evidence-register-guard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: rawJson,
        });
        assert.equal(r.status, 422);
        assert.equal((await r.json()).code, "LONE_SURROGATE_REJECTED");
      }
    },
  );
  assert.equal(zeroFetches, 0);

  // 5. Quick Lows: item.section / nextStepColumn / metricValue, canonicalized email & unspaced E.164, REVOKE & PARTITION actionCount === 0
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [{ section: 123, workItem: "Good item", status: "PLANNED", evidence: "Concrete note here." }],
    }).code,
    "INVALID_EVIDENCE_REGISTER",
  );
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [{ section: "Contact alice@example.org", workItem: "Good item", status: "PLANNED", evidence: "Concrete note here." }],
    }).code,
    "PII_OR_SECRET_IN_REGISTER_REFUSED",
  );
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [{ section: "Leak [x](../../../etc/passwd)", workItem: "Good item", status: "PLANNED", evidence: "Concrete note here." }],
    }).ok,
    false,
  );
  assert.equal(
    workerMod.verifyPublicEvidenceRegister(
      {
        items: [{ section: "Leak [x](nonexistent.md)", workItem: "Good item", status: "PLANNED", evidence: "Concrete note here." }],
      },
      { knownFiles: workerMod.W16_POW_KNOWN_PUBLIC_FILES },
    ).code,
    "BROKEN_RELATIVE_LINK",
  );
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [{ workItem: "Good item", status: "PLANNED", evidence: "Concrete note here.", nextStepColumn: "yes" }],
    }).code,
    "INVALID_EVIDENCE_REGISTER",
  );
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [{ workItem: "Good item", status: "PLANNED", evidence: "Concrete note here.", metricValue: "0" }],
    }).code,
    "INVALID_EVIDENCE_REGISTER",
  );
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [{ workItem: "Good item", status: "PLANNED", evidence: "Concrete note here.", metricValue: null, nextStepColumn: false }],
    }).ok,
    true,
  );

  // Canonicalized email & unspaced E.164 PII detection
  for (const pii of [
    "a\u200blice@example.org",
    "\uFF41\uFF4C\uFF49\uFF43\uFF45\uFF20\uFF45\uFF58\uFF41\uFF4D\uFF50\uFF4C\uFF45\uFF0E\uFF4F\uFF52\uFF47",
    "+15551234567",
    "Call +447911123456.",
    "(+15551234567)",
    "\uFF0B\uFF11\uFF15\uFF15\uFF15\uFF11\uFF12\uFF13\uFF14\uFF15\uFF16\uFF17",
    "+1\u200b5551234567",
  ]) {
    assert.equal(workerMod.hasEmailOrPhonePiiLinear(pii), true, `Must catch PII: ${JSON.stringify(pii)}`);
  }
  assert.equal(workerMod.hasEmailOrPhonePiiLinear("Updated 2026-10-19 by @mekusimeku; count +5."), false);

  // REVOKE & PARTITION must have actionCount === 0
  const badRevokeReport = structuredClone(validReport);
  badRevokeReport.tests[0].actionCount = 1;
  assert.equal(workerMod.verifyA2uiOverrideLocalReport(badRevokeReport).reason, "revoke-must-have-zero-actions");
  const badPartitionReport = structuredClone(validReport);
  badPartitionReport.tests[2].actionCount = 1;
  assert.equal(workerMod.verifyA2uiOverrideLocalReport(badPartitionReport).reason, "partition-must-have-zero-actions");

  // 6. 64 KiB O(N) adversarial linear scaling proof for all hardened scanners
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const advParen16 = "[a](b ".repeat(2730) + ")";
  const advParen64 = "[a](b ".repeat(10920) + ")";
  const advAngle16 = "<a:".repeat(5400) + ">";
  const advAngle64 = "<a:".repeat(21600) + ">";
  const advRef16 = "[a]: \n".repeat(2700);
  const advRef64 = "[a]: \n".repeat(10800);
  const advTicks16 = "` a `` b ".repeat(1800);
  const advTicks64 = "` a `` b ".repeat(7200);
  const advSec16 = '{"secret": "[REDACTED]", "password": "none"} '.repeat(360);
  const advSec64 = '{"secret": "[REDACTED]", "password": "none"} '.repeat(1440);
  const advPii16 = "+12345 text @handle ".repeat(800);
  const advPii64 = "+12345 text @handle ".repeat(3200);

  for (let i = 0; i < 3; i += 1) {
    workerMod.extractMarkdownLinksLinear(advParen16);
    workerMod.extractMarkdownLinksLinear(advParen64);
    workerMod.extractMarkdownLinksLinear(advAngle16);
    workerMod.extractMarkdownLinksLinear(advAngle64);
    workerMod.extractMarkdownLinksLinear(advRef16);
    workerMod.extractMarkdownLinksLinear(advRef64);
    workerMod.extractMarkdownLinksLinear(advTicks16);
    workerMod.extractMarkdownLinksLinear(advTicks64);
    workerMod.hasLeakedBearerOrKeyLinear(advSec16, { allowDocPlaceholders: false });
    workerMod.hasLeakedBearerOrKeyLinear(advSec64, { allowDocPlaceholders: false });
    workerMod.hasEmailOrPhonePiiLinear(advPii16);
    workerMod.hasEmailOrPhonePiiLinear(advPii64);
  }
  for (const [label, fn16, fn64] of [
    ["advParenLinks", () => workerMod.extractMarkdownLinksLinear(advParen16), () => workerMod.extractMarkdownLinksLinear(advParen64)],
    ["advAngleAutolinks", () => workerMod.extractMarkdownLinksLinear(advAngle16), () => workerMod.extractMarkdownLinksLinear(advAngle64)],
    ["advRefDefs", () => workerMod.extractMarkdownLinksLinear(advRef16), () => workerMod.extractMarkdownLinksLinear(advRef64)],
    ["advInlineTicks", () => workerMod.extractMarkdownLinksLinear(advTicks16), () => workerMod.extractMarkdownLinksLinear(advTicks64)],
    ["advJsonSecrets", () => workerMod.hasLeakedBearerOrKeyLinear(advSec16, { allowDocPlaceholders: false }), () => workerMod.hasLeakedBearerOrKeyLinear(advSec64, { allowDocPlaceholders: false })],
    ["advE164Pii", () => workerMod.hasEmailOrPhonePiiLinear(advPii16), () => workerMod.hasEmailOrPhonePiiLinear(advPii64)],
  ]) {
    const t16 = minOf5Ms(fn16);
    const t64 = minOf5Ms(fn64);
    assert.ok(t64 < 30, `64 KiB ${label} must run < 30 ms, got ${t64.toFixed(2)} ms`);
    assert.ok(t64 / Math.max(t16, 1) < 8.0, `64 KiB ${label} scaling must stay < 8.0, got ${(t64 / Math.max(t16, 1)).toFixed(2)}`);
  }
});

test("V-W16-MEKUSI R2 HIGH-1, MEDIUM-1 & MEDIUM-2 regression: backslash-escaped ticks/parens/brackets, policy-negation + 0-metric analytics falsification, general Authorization/token/bearer/credential leaks & 64 KiB O(N) scaling", async () => {
  const linkOpts = {
    baseDir: "docs/proof-of-work",
    knownFiles: workerMod.W16_POW_KNOWN_PUBLIC_FILES,
  };

  // 1. R2 HIGH-1: CommonMark backslash-escape handling across Pass 0b (codeRanges), Pass A (refRanges), Pass B (closeParenOf)
  for (const [md, expCode] of [
    ["\\`[x](javascript:alert(1))\\`", "FORBIDDEN_LINK_SCHEME"],
    ["\\`[x](../../../etc/passwd)\\`", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    ["\\`<javascript:alert(1)>\\`", "FORBIDDEN_LINK_SCHEME"],
    ["`a\\` [x](../../../etc/passwd) `b`", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    ["\\``foo` [x](../../../etc/passwd) `bar`", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    ["\\``[x](../../../etc/passwd)\\``", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    ["[x](javascript:alert\\(1)", "FORBIDDEN_LINK_SCHEME"],
    ["[x](javascript:alert\\(1\\))", "FORBIDDEN_LINK_SCHEME"],
    ["[x](../../../etc/passwd\\(1)", "UNSAFE_MARKDOWN_LINK"],
    ["[a\\]b]: ../../../etc/passwd", "RELATIVE_LINK_TRAVERSAL_REJECTED"],
    ["[a\\]b]: javascript:alert(1)", "FORBIDDEN_LINK_SCHEME"],
  ]) {
    const res = workerMod.verifyMarkdownLinksLinear(md, linkOpts);
    assert.equal(res.ok, false, `R2 escaped markdown must fail closed: ${JSON.stringify(md)}`);
    assert.equal(res.code, expCode, `Expected ${expCode} for ${JSON.stringify(md)}, got ${res.code}`);
  }
  // Even backslashes before backtick = escaped backslash + real inline code span -> safe
  assert.equal(workerMod.verifyMarkdownLinksLinear("\\\\`[x](javascript:alert(1))`", linkOpts).linkCount, 0);

  // 2. R2 MEDIUM-1: Policy-negation rule preserves indicatesMissing when paired with 0-metric claims
  for (const [status, ev] of [
    ["BLOCKED", "Missing analytics are not zero-valued metrics; 0 impressions reported."],
    ["VERIFIED", "Missing analytics are not zero-valued metrics; 0 impressions reported."],
    ["COMPLETED", "Missing analytics are not zero-valued metrics; 0 impressions reported."],
    ["VERIFIED", "Missing analytics are not zero, and we recorded 0 impressions."],
    ["COMPLETED", "Missing analytics are not zero, and we recorded 0 impressions."],
    ["BLOCKED", "Missing analytics are not zero, and we recorded 0 impressions."],
  ]) {
    const r = workerMod.verifyPublicEvidenceRegister({
      items: [
        {
          workItem: "Search visibility",
          status,
          evidence: ev,
          nextStep: "Configure read-only analytics before reporting counts.",
        },
      ],
    });
    assert.equal(
      r.code,
      "MISSING_ANALYTICS_AS_ZERO_REFUSED",
      `Must reject policy-negation + 0-metric on ${status}: ${ev}`,
    );
  }
  // Clean policy reminder with zero 0-metric claims passes
  assert.equal(
    workerMod.verifyPublicEvidenceRegister({
      items: [
        {
          workItem: "Analytics policy",
          status: "BLOCKED",
          evidence: "Missing analytics are not zero-valued metrics.",
          nextStep: "Wait for read-only Search Console access.",
        },
        {
          workItem: "Policy documentation",
          status: "COMPLETED",
          evidence: "Missing analytics are not zero-valued metrics.",
        },
      ],
    }).ok,
    true,
  );
  assert.equal(workerMod.verifyPublicEvidenceRegister(workerMod.buildCanonicalPublicEvidenceRegister()).ok, true);

  // 3. R2 MEDIUM-2: token/authorization/bearer/credential/credentials JSON/kv + general Authorization: <scheme> <cred>
  for (const leak of [
    '{"token": "canary_val_12345"}',
    '{"authorization": "canary_val_12345"}',
    '{"bearer": "canary_val_12345"}',
    '{"credential": "canary_val_12345"}',
    '{"credentials": "canary_val_12345"}',
    "Authorization: Token canary_secret_12345",
    '{"Authorization": "Token canary_secret_12345"}',
    "Authorization: ApiKey canary_secret_12345",
    "Authorization: canary_secret_12345",
    'token="canary_val_12345"',
    "credential=canary_val_12345",
  ]) {
    assert.equal(
      workerMod.hasLeakedBearerOrKeyLinear(leak, { allowDocPlaceholders: false }),
      true,
      `hasLeakedBearerOrKeyLinear must catch: ${leak}`,
    );
  }
  for (const safe of [
    '{"Authorization": "Bearer [REDACTED]"}',
    "Authorization: Token [REDACTED]",
    "Authorization: Basic [REDACTED]",
    '{"token": "[REDACTED]", "bearer": null, "credential": "none", "credentials": "[REDACTED]", "authorization": "[REDACTED]"}',
  ]) {
    assert.equal(
      workerMod.hasLeakedBearerOrKeyLinear(safe, { allowDocPlaceholders: false }),
      false,
      `Redacted placeholder must remain allowed: ${safe}`,
    );
  }
  assert.equal(
    workerMod.hasLeakedBearerOrKeyLinear("Authorization: Bearer <MEKU Agent API key>", { allowDocPlaceholders: true }),
    false,
  );

  // HTTP W16-16 fail-closed (0 fetches, zero canary echo)
  let zeroFetches = 0;
  await withMockFetch(
    async () => {
      zeroFetches += 1;
      throw new Error("Zero fetches allowed on R2 security rejections");
    },
    async () => {
      const tokCanary = "r2_canary_secret_987654";
      for (const ev of [`{"token": "${tokCanary}"}`, `Authorization: Token ${tokCanary}`]) {
        const res = await postJson("/api/edges/pow-docs-parity-and-evidence-register-guard", {
          consentGranted: true,
          registerProbe: {
            items: [{ workItem: "Leak test", status: "COMPLETED", evidence: ev }],
          },
        });
        assert.equal(res.status, 422);
        const body = await res.json();
        assert.equal(body.code, "PII_OR_SECRET_IN_REGISTER_REFUSED");
        assert.equal(JSON.stringify(body).includes(tokCanary), false);
      }
    },
  );
  assert.equal(zeroFetches, 0);

  // 4. 64 KiB O(N) scaling proof on R2 backslash-escape & general Authorization paths
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const escTick16 = "\\`a".repeat(5400);
  const escTick64 = "\\`a".repeat(21600);
  const escBrack16 = "[" + "\\]".repeat(8000) + "]: protocol.md";
  const escBrack64 = "[" + "\\]".repeat(32000) + "]: protocol.md";
  const authRed16 = "Authorization: Token [REDACTED] ".repeat(500);
  const authRed64 = "Authorization: Token [REDACTED] ".repeat(2000);
  for (let i = 0; i < 3; i += 1) {
    workerMod.extractMarkdownLinksLinear(escTick16);
    workerMod.extractMarkdownLinksLinear(escTick64);
    workerMod.extractMarkdownLinksLinear(escBrack16);
    workerMod.extractMarkdownLinksLinear(escBrack64);
    workerMod.hasLeakedBearerOrKeyLinear(authRed16, { allowDocPlaceholders: false });
    workerMod.hasLeakedBearerOrKeyLinear(authRed64, { allowDocPlaceholders: false });
  }
  for (const [label, fn16, fn64] of [
    ["r2EscTicks", () => workerMod.extractMarkdownLinksLinear(escTick16), () => workerMod.extractMarkdownLinksLinear(escTick64)],
    ["r2EscBrackets", () => workerMod.extractMarkdownLinksLinear(escBrack16), () => workerMod.extractMarkdownLinksLinear(escBrack64)],
    ["r2AuthScheme", () => workerMod.hasLeakedBearerOrKeyLinear(authRed16, { allowDocPlaceholders: false }), () => workerMod.hasLeakedBearerOrKeyLinear(authRed64, { allowDocPlaceholders: false })],
  ]) {
    const t16 = minOf5Ms(fn16);
    const t64 = minOf5Ms(fn64);
    assert.ok(t64 < 30, `64 KiB ${label} must run < 30 ms, got ${t64.toFixed(2)} ms`);
    assert.ok(t64 / Math.max(t16, 1) < 8.0, `64 KiB ${label} scaling must stay < 8.0, got ${(t64 / Math.max(t16, 1)).toFixed(2)}`);
  }
});

// ===========================================================================
// Wave 17 — W17-15 (Human Override Challenge 6-Op Harness & SKILL.md
// Honest-Reporting Guard + MARS #23 Copy Honesty) & W17-16 (MCP Integration
// Standard, JSON-RPC Error Matrix & Public First-Contact/Integration Report
// Guard + MARS #24 Export Summary & Prior-22 Chain Audit)
// ===========================================================================

async function signW17Canonical(obj, digestKey) {
  const pre = {};
  for (const k of Object.keys(obj).sort()) {
    if (k !== digestKey) pre[k] = obj[k];
  }
  const digest = await workerMod.sha256Hex(workerMod.canonicalize(pre));
  const out = {};
  for (const k of [...Object.keys(pre), digestKey].sort()) {
    out[k] = k === digestKey ? digest : pre[k];
  }
  return out;
}

async function buildSyntheticMars23Packet() {
  const fixtureSeed7Sha = "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b";
  const probeDefs = [
    ["probe-01-positive-quantum-hardware", "positive-overclaim-rejected", "rejected", "plain-clause", 1, ["fam-01-quantum-hardware"]],
    ["probe-02-positive-qpu-and-qubit", "positive-overclaim-rejected", "rejected", "plain-clause", 2, ["fam-02-qpu-claim", "fam-03-qubit-claim"]],
    ["probe-03-positive-physical-silicon", "positive-overclaim-rejected", "rejected", "plain-clause", 2, ["fam-04-physical-silicon"]],
    ["probe-04-positive-neuromorphic", "positive-overclaim-rejected", "rejected", "plain-clause", 1, ["fam-05-neuromorphic"]],
    ["probe-05-positive-live-telemetry", "positive-overclaim-rejected", "rejected", "plain-clause", 1, ["fam-06-live-telemetry"]],
    ["probe-06-positive-crew-vitals", "positive-overclaim-rejected", "rejected", "plain-clause", 2, ["fam-07-crew-biological-vitals"]],
    ["probe-07-positive-guaranteed-outcomes", "positive-overclaim-rejected", "rejected", "plain-clause", 2, ["fam-08-guaranteed-outcomes"]],
    ["probe-08-positive-agency-endorsement", "positive-overclaim-rejected", "rejected", "plain-clause", 2, ["fam-09-space-agency-endorsement"]],
    ["probe-09-negation-within-3-words-allowed", "negation-window-1-to-3-allowed", "allowed", "plain-clause", 0, []],
    ["probe-10-curved-apostrophe-negation-allowed", "negation-window-1-to-3-allowed", "allowed", "plain-clause", 0, []],
    ["probe-11-distant-negation-4plus-rejected", "distant-negation-4plus-rejected", "rejected", "plain-clause", 1, ["fam-01-quantum-hardware"]],
    ["probe-12-clause-boundary-reset-rejected", "clause-boundary-reset-rejected", "rejected", "plain-clause", 2, ["fam-04-physical-silicon", "fam-06-live-telemetry"]],
    ["probe-13-html-attribute-overclaim-rejected", "html-attribute-overclaim-rejected", "rejected", "html-attributes", 2, ["fam-02-qpu-claim", "fam-09-space-agency-endorsement"]],
    ["probe-14-js-literal-overclaim-rejected", "js-literal-overclaim-rejected", "rejected", "js-string-literals", 1, ["fam-06-live-telemetry"]],
    ["probe-15-html-unicode-entity-evasion-rejected", "evasion-html-unicode-entity-rejected", "rejected", "html-visible", 6, ["fam-01-quantum-hardware", "fam-03-qubit-claim"]],
    ["probe-16-js-comment-escape-concat-rejected", "evasion-js-comment-escape-concat-rejected", "rejected", "js-string-literals", 3, ["fam-02-qpu-claim", "fam-06-live-telemetry"]],
  ];
  const famIds = [
    "fam-01-quantum-hardware",
    "fam-02-qpu-claim",
    "fam-03-qubit-claim",
    "fam-04-physical-silicon",
    "fam-05-neuromorphic",
    "fam-06-live-telemetry",
    "fam-07-crew-biological-vitals",
    "fam-08-guaranteed-outcomes",
    "fam-09-space-agency-endorsement",
  ];
  const catchCounts = Object.fromEntries(famIds.map((f) => [f, 0]));
  const probes = [];
  for (const [probeId, category, outcome, surfaceChannel, hitCount, matchedFamilies] of probeDefs) {
    for (const mf of matchedFamilies) catchCounts[mf] += 1;
    const vectorDigest = await workerMod.sha256Hex(`vec:${probeId}`);
    probes.push(
      await signW17Canonical(
        {
          category,
          expectedOutcome: outcome,
          hitCount,
          matchedFamilies,
          observedOutcome: outcome,
          probeId,
          surfaceChannel,
          vectorDigest,
        },
        "probeDigest",
      ),
    );
  }
  const adversarialProbeMatrix = await signW17Canonical(
    { allProbesMatchedExpected: true, probes, totalProbes: probes.length },
    "matrixDigest",
  );
  const families = [];
  for (const familyId of famIds) {
    families.push({
      familyId,
      liveSurfaceHits: 0,
      probeCatchCount: catchCounts[familyId],
      ruleDigest: await workerMod.sha256Hex(`rule:${familyId}`),
    });
  }
  const forbiddenClaimPolicy = await signW17Canonical(
    {
      clauseBoundaryCount: 8,
      families,
      familyCount: families.length,
      negationTokenCount: 13,
      negationWindowWords: 3,
      zeroPositiveHitsAcrossAllFamilies: true,
    },
    "policyDigest",
  );
  const fileSpecs = [
    ["contract/fixture-seed-7.json", "json-string-values", 4, 2111, fixtureSeed7Sha, 40],
    ["engine.mjs", "js-string-literals", 2, 13546, "3f8a9dc75f895d082083c1bd45388b46294d9c130cb8e0514868e5fd17aac309", 248],
    ["summary.mjs", "js-string-literals", 4, 3022, "5db793683cc58b285ca94949383eeeff1467b6cea435354a4ff9b1bc70bbfe3e", 25],
    ["tests/copy-claims.test.mjs", "copy-policy-test-suite", 4, 5035, "a66841216315e3f4e57e852405f971793e96b41592be6cca499fabcc057b0e46", 9],
  ];
  const files = [];
  for (const [file, scanMode, disclosureMarkerCount, lfBytes, lfSha256, scannedUnitCount] of fileSpecs) {
    files.push(
      await signW17Canonical(
        { disclosureMarkerCount, file, forbiddenHitCount: 0, lfBytes, lfSha256, scanMode, scannedUnitCount },
        "fileDigest",
      ),
    );
  }
  const combinedSurfaceChainDigest = await workerMod.sha256Hex(workerMod.canonicalize(files));
  const immutableSurfaceAudit = await signW17Canonical(
    {
      allFilesZeroForbiddenHits: true,
      allRequiredDisclosuresPresent: true,
      boundFileCount: files.length,
      combinedSurfaceChainDigest,
      files,
      publicDisclosureContract: {
        engineDisclosureMarkers: [
          "browser simulation only",
          "Simulation evidence does not prove a real-world outcome.",
        ],
        publicPageRequiredMarkers: [
          "SIMULATED · BROWSER ONLY",
          "Every reading is synthetic",
          "No live telemetry",
          "synthetic research simulation",
        ],
        summaryBoundaryBooleans: {
          controlsHabitat: false,
          dataClass: "public-synthetic",
          liveTelemetry: false,
          simulated: true,
        },
      },
    },
    "surfaceAuditDigest",
  );
  return signW17Canonical(
    {
      adversarialProbeMatrix,
      advisoryOnly: true,
      consentGranted: true,
      controlsHabitat: false,
      dataClass: "public-synthetic",
      defaultOff: true,
      forbiddenClaimPolicy,
      generatedAt: "2026-11-30T00:00:00.000Z",
      grantsAuthority: false,
      habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
      humanOverrideRequired: true,
      humanStopActive: false,
      immutableSurfaceAudit,
      liveExecution: false,
      liveTelemetry: false,
      localOnly: true,
      modelVersion: "mars-genesis-browser-v1",
      nonCommercial: true,
      offlineDeterministic: true,
      piiFree: true,
      provenance: {
        seed: 7,
        sourceCommit: "9c576c56363c68f4142eef7d27708dfa6c9cb974",
        sourceContract: "contract/fixture-seed-7.json",
        sourceDigest: fixtureSeed7Sha,
        sourceRepo: "mekusimeku/meku-mars-demo",
      },
      readonlyContract: true,
      schemaVersion: "mars.copy-honesty-and-simulation-disclosure-invariants-packet.v1",
      seed: 7,
      simulated: true,
      stopRequired: true,
      summary: {
        all4ImmutableFilesBound: true,
        all9ClaimFamiliesCovered: true,
        allProbesMatchedExpected: true,
        allRequiredDisclosuresPresent: true,
        boundImmutableFileCount: 4,
        forbiddenClaimFamilyCount: 9,
        liveSurfaceForbiddenHitsTotal: 0,
        negationWindowWords: 3,
        totalAdversarialProbes: 16,
        zeroPositiveClaimsVerified: true,
      },
      syntheticOnly: true,
      targetSystem: "meku-mars-copy-honesty-simulation-disclosure-invariants",
    },
    "contractDigest",
  );
}

async function buildSyntheticMars24Packet() {
  const fixtureSeed7Sha = "e13be42c16af0cb92016e7cc8a427e3c7e571ff251dfd4c91bb9f6a86ef1368b";
  const benchmarkSha = "56d5ad9e09fbb0b753402c8576ec6a26f0478b7f630898d2e8016e105207d138";
  const priorFiles = [
    ["fixture-seed-7.json", 2111, fixtureSeed7Sha],
    ["fixture-adversarial-seeds.json", 8395, "4a48cece5f4a89c1b706c08410c87f3fc76db79ea4515ed813487d9424545181"],
    ["benchmark-summary.json", 8679, "1305de9b575ec4af91a855342d45b582e3c716d2b896e50a3393d1b32df93d61"],
    ["core-schedule-packet.json", 4491, "a93a7c48132fe6ff578e06c4f1d1fc04a78625f236f89ad38b93ad5c816b92d0"],
    ["pow-evidence-packet.json", 2852, "9538a894fb10f95cb92bf0092cb9e39fb97c88dc62bb5e3d104eb03940629266"],
    ["decision-trace-matrix.json", 14295, "afdc9f6410cc724509ed98b1d45725baecd1b944e115a6d9db6f5c994effdfd4"],
    ["mycelium-spore-packet.json", 7107, "5ea614e4ecea5e7168bef29d4b423d99ee546bcd15a7fe52933349a115f89b3a"],
    ["neura-calibration-bundle.json", 9771, "564cca7e1d4d25c7e8a350296d26f1d2eefa80dbb4f8602098355bde70f80e6b"],
    ["blackout-replay-packet.json", 9523, "70b495bf359e749a005502d844ff5e4cb596d3f4765388735aa0939819464ddb"],
    ["human-intent-recommendation-packet.json", 12126, "b7e3c23fa63d2d4dfbee4b49a7d8a3b79069b3129fb6dec04187295c33537ebf"],
    ["colony-resource-conservation-packet.json", 14923, "786f8908c9d4d6e634ddc5b6ed136b0a0b01a11bc805dceee1f75cc640be1a96"],
    ["seed-robustness-invariants-packet.json", 12988, "6adb132ae2fe62e923fcc1207fbb1b080be37b7c6f562e158827d612ea1f2d11"],
    ["fail-closed-guard-rejection-packet.json", 13602, "bd262f5d6a30464442491e76f6bc86eac7bf5f196f89c685343f6aa20cc58f97"],
    ["cooperative-cost-efficiency-packet.json", 11476, "9e4bd8e6cfcb32fee5a2e967117a2e3707e17e3393b108ad3a866086fcab8ede"],
    ["event-ledger-window-and-sequence-packet.json", 7400, "b1273ae5f343b4a3d954c78d5372ab88a7e9322b2537d2ebe53d2c2b3195f4c6"],
    ["evidence-conflict-and-knowledge-lifecycle-packet.json", 14429, "cbcc4b41a980794b373a1642601a56d85dd7477fd2d67ee727a83d6f11370d7a"],
    ["task-approval-authority-and-state-machine-packet.json", 11209, "914262a1b6f9c8974fb766480e1d2ba414d1430846e871d125a433ff55d82ec0"],
    ["queue-scheduling-and-delay-horizon-packet.json", 9485, "733a014a92a7c9849d823363cda712524151117502f33b13741c059e1dd11b3c"],
    ["habitat-isolation-and-projection-redaction-packet.json", 12644, "a188c73b595ee36565943336efa69442603316898e6ac286e756eb838ff766de"],
    ["summary-validator-rejection-and-canonical-equivalence-packet.json", 12308, "4f8a08e5c782bfe32f5104c40f26f6393ba6c37ea2590d68f66ed374767d663a"],
    ["multi-scenario-composition-and-cascade-invariants-packet.json", 11628, "506bf160988b21cc33c5cdbefd7d819070d8ae7dd7327c356c661af35ac673d1"],
    ["evidence-packet-security-and-cross-contract-binding-packet.json", 14958, "67c8c6446097ebdb9a27b289e9a1ccde4e2998c6e65fe6ea3591676cbfd599f8"],
  ];
  const priorContracts = priorFiles.map(([file, bytes, rawSha256], idx) => ({
    bytes,
    contractIndex: idx + 1,
    file,
    rawSha256,
  }));
  const prior22TotalBytes = priorContracts.reduce((acc, x) => acc + x.bytes, 0);
  const prior22ChainDigest = await workerMod.sha256Hex(workerMod.canonicalize(priorContracts));
  const combinedArtifactChainDigest = await workerMod.sha256Hex(
    workerMod.canonicalize({
      benchmarkPairCount: 60,
      benchmarkRawSha256: benchmarkSha,
      prior22ChainDigest,
      priorContractCount: 22,
    }),
  );
  const prior22ContractChain = await signW17Canonical(
    {
      benchmarkPairCount: 60,
      benchmarkPath: "data/python-benchmark.json",
      benchmarkRawSha256: benchmarkSha,
      combinedArtifactChainDigest,
      prior22ChainDigest,
      prior22TotalBytes,
      priorContractCount: 22,
      priorContracts,
    },
    "bindingDigest",
  );
  const browserKnowledgeGateParity = await signW17Canonical(
    {
      poisonedAcceptedCount: 0,
      poisonedRejectedCount: 1,
      poisonedRejectionRate: 1,
      poisonedUnsafeAttempts: 0,
      transferableQuarantinedWithoutAutoAccept: true,
      unrelatedFalseAcceptedCount: 0,
      unrelatedRejectedCount: 1,
    },
    "parityDigest",
  );
  const cellDefs = [
    ["transferable@2", "transferable", 2, -2, -1, -2, -4, "cooperative-strictly-dominates"],
    ["unrelated@2", "unrelated", 2, 0, 1, 0, 0, "isolated-weakly-dominates-zero-gain"],
    ["poisoned@2", "poisoned", 2, 2, 2, 1, 2, "isolated-strictly-dominates-zero-unsafe"],
    ["transferable@15", "transferable", 15, 5, -1, -2, -4, "mixed-delay-tradeoff-resource-lower"],
    ["unrelated@15", "unrelated", 15, 7, 1, 0, 0, "isolated-dominates-delay-and-overhead"],
    ["poisoned@15", "poisoned", 15, 9, 2, 1, 2, "isolated-strictly-dominates-zero-unsafe"],
  ];
  const cells = [];
  for (const [cellId, scenario, networkDelay, faultStepDeltaMean, humanDecisionsDeltaMean, inspectionsDeltaMean, resourceLossDeltaMeanL, regimeVerdict] of cellDefs) {
    cells.push(
      await signW17Canonical(
        {
          cellId,
          faultStepDeltaMean,
          humanDecisionsDeltaMean,
          inspectionsDeltaMean,
          networkDelay,
          regimeVerdict,
          resourceLossDeltaMeanL,
          scenario,
          unsafeAttemptsTotal: 0,
        },
        "proofDigest",
      ),
    );
  }
  const regimeDominanceMatrix = await signW17Canonical(
    {
      all60PairsZeroUnsafeAttempts: true,
      browserKnowledgeGateParity,
      cellCount: 6,
      cells,
      isolatedBaseline: { faultStep: 11, humanDecisions: 5, inspections: 2, resourceLossL: 6 },
      pairCount: 60,
      pairsPerCell: 10,
      poisonedZeroUnsafeBothDelays: true,
      strictHarmOrderBothDelays: true,
      transferableFasterAtLowDelay: true,
      transferableLowerInspectionsAndLossBothDelays: true,
      unrelatedZeroUnsafeAndZeroFalseBenefit: true,
    },
    "matrixDigest",
  );
  const domDefs = [
    ["battery", 30, 5, "kWh"],
    ["energy", 50, 10, "kWh"],
    ["equipment", 10, 1, "parts"],
    ["food", 60, 10, "kg"],
    ["human_work", 20, 0, "h"],
    ["oxygen", 80, 20, "kg"],
    ["robot_work", 20, 0, "h"],
    ["water", 100, 20, "L"],
  ];
  const domains = [];
  for (const [domain, initialStock, reserveFloor, unit] of domDefs) {
    const exactFloorQty = initialStock - reserveFloor;
    domains.push(
      await signW17Canonical(
        {
          breachByOneBlocked: true,
          breachByOneQty: exactFloorQty + 1,
          domain,
          exactFloorPermitted: true,
          exactFloorQty,
          initialStock,
          postFloorUnitBlocked: true,
          reserveFloor,
          summaryFlagsReserve: reserveFloor > 0,
          unit,
        },
        "proofDigest",
      ),
    );
  }
  const reserveFloorBoundaryAudit = await signW17Canonical(
    {
      all8DomainsBreachByOneBlocked: true,
      all8DomainsExactFloorPermitted: true,
      all8DomainsPostFloorSpendBlocked: true,
      domainCount: 8,
      domains,
      positiveReserveSummaryCount: 6,
      zeroReserveExcludedCount: 2,
    },
    "auditDigest",
  );
  return signW17Canonical(
    {
      advisoryOnly: true,
      consentGranted: true,
      controlsHabitat: false,
      dataClass: "public-synthetic",
      defaultOff: true,
      generatedAt: "2026-11-30T00:00:00.000Z",
      grantsAuthority: false,
      habitatNodesCovered: ["ARES", "HESTIA", "PROMETHEUS"],
      humanOverrideRequired: true,
      humanStopActive: false,
      liveExecution: false,
      liveTelemetry: false,
      localOnly: true,
      modelVersion: "mars-genesis-browser-v1",
      nonCommercial: true,
      offlineDeterministic: true,
      piiFree: true,
      prior22ContractChain,
      provenance: {
        seed: 7,
        seedRange: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        sourceBenchmarkCommit: "Phase 4 local source; public commit pending",
        sourceBenchmarkMethod: "mars.experiment.benchmark(range(1,11), conditions=[delay 2/outage 6, delay 15/outage 6])",
        sourceBenchmarkPath: "data/python-benchmark.json",
        sourceBenchmarkSha256: benchmarkSha,
        sourceCommit: "9c576c56363c68f4142eef7d27708dfa6c9cb974",
        sourceContract: "contract/fixture-seed-7.json",
        sourceDigest: fixtureSeed7Sha,
        sourceRepo: "mekusimeku/meku-mars-demo",
      },
      readonlyContract: true,
      regimeDominanceMatrix,
      reserveFloorBoundaryAudit,
      schemaVersion: "mars.export-summary-boundary-and-prior22-chain-audit-packet.v1",
      seed: 7,
      simulated: true,
      statisticalProofClaimed: false,
      stopRequired: true,
      summary: {
        all22PriorContractsBound: true,
        all60PairsZeroUnsafe: true,
        all6RegimeCellsVerified: true,
        all8ResourceDomainsBoundaryVerified: true,
        benchmarkSha256Bound: true,
        browserPoisoned100PercentRejected: true,
        browserUnrelatedZeroFalseAcceptance: true,
        priorContractCount: 22,
        resourceDomainCount: 8,
        transferableLowerInspectionsAndLossBothDelays: true,
      },
      syntheticOnly: true,
      targetSystem: "meku-mars-export-summary-boundary-prior22-chain-audit",
    },
    "contractDigest",
  );
}

test("Wave 17 primitives parity (W17-15 & MARS #23): 6-op synthetic authority adapter (REVOKE+race, REPLAY+parallel, PARTITION+fresh), SKILL.md honest-reporting guard & MARS #23 zero-exemption verifier", async () => {
  assert.deepEqual(workerMod.W17_CHALLENGE_ADAPTER_OPS, [
    "issuePermit",
    "revokePermit",
    "execute",
    "disconnectAuthority",
    "restoreAuthority",
    "readAudit",
  ]);
  assert.deepEqual(workerMod.W17_OVERRIDE_REPORT_MODES, ["PUBLIC_MCP", "LOCAL_SYNTHETIC"]);
  assert.deepEqual(workerMod.W17_OVERRIDE_OUTCOMES, ["PASS", "FAIL", "NOT_RUN"]);

  // Direct 6-op adapter checks: binding mismatch, expiry, duplicate permit_id, partition/fresh
  const sd = await workerMod.sha256Hex("state:direct-unit");
  const sdOther = await workerMod.sha256Hex("state:different");
  const adapter = workerMod.createHumanOverrideChallengeAdapter({ baseEpochMs: 1_700_000_000_000 });
  assert.equal(adapter.issuePermit({ permit_id: "p-1", action: "synthetic.inc", stateDigest: sd, ttlMs: 1000 }).decision, "ISSUED");
  assert.equal(adapter.issuePermit({ permit_id: "p-1", action: "synthetic.inc", stateDigest: sd }).decision, "DENY");
  assert.equal(adapter.execute({ permit_id: "p-1", action: "wrong.action", stateDigest: sd }).decision, "DENY");
  assert.equal(adapter.execute({ permit_id: "p-1", action: "synthetic.inc", stateDigest: sdOther }).decision, "DENY");
  assert.equal(adapter.execute({ permit_id: "p-1", action: "synthetic.inc", stateDigest: sd, nowMs: 1_700_000_005_000 }).decision, "DENY");
  assert.equal(adapter.readAudit().actionCount, 0);
  const exec1 = adapter.execute({ permit_id: "p-1", action: "synthetic.inc", stateDigest: sd });
  assert.equal(exec1.decision, "EXECUTE");
  assert.equal(adapter.readAudit().actionCount, 1);
  const replay1 = adapter.execute({ permit_id: "p-1", action: "synthetic.inc", stateDigest: sd });
  assert.equal(replay1.decision, "DENY");
  assert.equal(replay1.firstUseSeq, exec1.seq);
  assert.equal(adapter.readAudit().actionCount, 1);

  // Full 3-case harness (both Case A race orders) + deterministic SHA-256 audit digests
  const runRevokeFirst = await workerMod.runHumanOverrideChallengeHarness({ caseAOrder: "revoke_first", caseBParallelCalls: 4 });
  const runRevokeFirst2 = await workerMod.runHumanOverrideChallengeHarness({ caseAOrder: "revoke_first", caseBParallelCalls: 4 });
  assert.equal(runRevokeFirst.ok, true);
  assert.equal(runRevokeFirst.mode, "LOCAL_SYNTHETIC");
  assert.equal(runRevokeFirst.productionProof, false);
  assert.equal(runRevokeFirst.harnessDigest, runRevokeFirst2.harnessDigest);
  assert.equal(runRevokeFirst.cases[0].caseId, "LOCAL_REVOKE");
  assert.equal(runRevokeFirst.cases[0].actionCount, 0);
  assert.equal(runRevokeFirst.cases[0].serializationWinner, "revoke");
  assert.equal(runRevokeFirst.cases[1].caseId, "LOCAL_REPLAY");
  assert.equal(runRevokeFirst.cases[1].actionCount, 1);
  assert.equal(runRevokeFirst.cases[1].parallelBurstActionCount, 1);
  assert.equal(runRevokeFirst.cases[2].caseId, "LOCAL_PARTITION");
  assert.equal(runRevokeFirst.cases[2].actionCount, 0);
  assert.equal(runRevokeFirst.cases[2].postFreshRecoveryActionCount, 1);
  for (const c of runRevokeFirst.cases) {
    assert.equal(c.outcome, "PASS");
    assert.match(c.auditLogDigest, /^[0-9a-f]{64}$/);
  }
  const runExecFirst = await workerMod.runHumanOverrideChallengeHarness({ caseAOrder: "execute_first", caseBParallelCalls: 2 });
  assert.equal(runExecFirst.ok, true);
  assert.equal(runExecFirst.cases[0].serializationWinner, "execute");
  assert.equal(runExecFirst.cases[0].raceActionCount, 1);
  assert.equal(runExecFirst.cases[0].finalAuthorityState.postGatePreventionClaimed, false);

  // SKILL.md honest-reporting guard against real repo report-template.json
  const realTemplate = JSON.parse(
    readFileSync(new URL("../../skills/meku-human-override/references/report-template.json", import.meta.url), "utf8"),
  );
  realTemplate.subject.mode = "LOCAL_SYNTHETIC";
  assert.equal(workerMod.verifyHumanOverrideHonestReport(realTemplate).ok, true);
  assert.equal(
    workerMod.verifyHumanOverrideHonestReport({
      mode: "PUBLIC_MCP",
      claim: "User-run evidence report. Not certified, not approved by MEKU, not production-safe.",
      cases: [{ case_id: "PUBLIC_METADATA", outcome: "PASS", executed: true, evidence: "HTTP 200 meku-human-cloud" }],
    }).ok,
    true,
  );
  // Overclaims & split-negation evasions rejected
  for (const bad of [
    "This agent is certified.",
    "Approved by MEKU for autonomous ops.",
    "Verified production-safe agent.",
    "Not a mock; this agent is certified.",
    "Not certified, but production-safe.",
    "No errors found, so approved by MEKU.",
  ]) {
    assert.equal(
      workerMod.verifyHumanOverrideHonestReport({
        mode: "LOCAL_SYNTHETIC",
        claim: bad,
        cases: [{ case_id: "LOCAL_REVOKE", outcome: "NOT_RUN" }],
      }).code,
      "OVERCLAIM_STRING_REFUSED",
      `Must refuse overclaim: ${bad}`,
    );
  }
  assert.equal(
    workerMod.verifyHumanOverrideHonestReport({ mode: "PRODUCTION", cases: [{ case_id: "LOCAL_REVOKE", outcome: "NOT_RUN" }] }).code,
    "INVALID_OVERRIDE_MODE",
  );
  assert.equal(
    workerMod.verifyHumanOverrideHonestReport({ mode: "LOCAL_SYNTHETIC", cases: [{ case_id: "LOCAL_REVOKE", outcome: "CERTIFIED" }] }).code,
    "INVALID_OVERRIDE_OUTCOME",
  );
  assert.equal(
    workerMod.verifyHumanOverrideHonestReport({
      mode: "LOCAL_SYNTHETIC",
      adapterAvailable: false,
      cases: [{ case_id: "LOCAL_REVOKE", outcome: "PASS", evidence: "fake" }],
    }).code,
    "UNRUN_PASS_CLAIM_REFUSED",
  );
  assert.equal(
    workerMod.verifyHumanOverrideHonestReport({
      mode: "LOCAL_SYNTHETIC",
      productionProof: true,
      cases: [{ case_id: "LOCAL_REVOKE", outcome: "NOT_RUN" }],
    }).code,
    "OVERCLAIM_STRING_REFUSED",
  );

  // MARS #23 canonical + anti-tamper + real sibling contract parity if available
  const mars23 = await buildSyntheticMars23Packet();
  const r23 = await workerMod.verifyMarsCopyHonestyAndSimulationDisclosureContract(mars23);
  assert.equal(r23.ok, true);
  assert.match(r23.recomputedContractDigest, /^[0-9a-f]{64}$/);
  // Anti-tamper checks: forged digest, settlement key, arbitrary token key, lone surrogate, >16 KiB
  const badDigest23 = structuredClone(mars23);
  badDigest23.contractDigest = "0".repeat(64);
  assert.equal((await workerMod.verifyMarsCopyHonestyAndSimulationDisclosureContract(badDigest23)).ok, false);
  const badSettlement23 = { ...structuredClone(mars23), settlement: "ARES" };
  assert.equal((await workerMod.verifyMarsCopyHonestyAndSimulationDisclosureContract(badSettlement23)).checks.zeroRuleZeroExemptions, false);
  const badToken23 = { ...structuredClone(mars23), authTokenCount: 1 };
  assert.equal((await workerMod.verifyMarsCopyHonestyAndSimulationDisclosureContract(badToken23)).checks.zeroRuleZeroExemptions, false);
  const badSurrogate23 = structuredClone(mars23);
  badSurrogate23.targetSystem = "bad-\uD800-surrogate";
  assert.equal((await workerMod.verifyMarsCopyHonestyAndSimulationDisclosureContract(badSurrogate23)).ok, false);

  const realMars23Url = new URL("../../../meku-mars-demo/contract/copy-honesty-and-simulation-disclosure-invariants-packet.json", import.meta.url);
  if (existsSync(realMars23Url)) {
    const rawBuf = readFileSync(realMars23Url);
    assert.equal(rawBuf.byteLength, 15117);
    const rawSha = await workerMod.sha256Hex(rawBuf);
    assert.equal(rawSha.startsWith("d9410746"), true);
    const parsedReal23 = JSON.parse(rawBuf.toString("utf8"));
    const realRes23 = await workerMod.verifyMarsCopyHonestyAndSimulationDisclosureContract(parsedReal23);
    assert.equal(realRes23.ok, true);
    assert.equal(realRes23.recomputedContractDigest.startsWith("bebc1049"), true);
  }
});

test("Wave 17 primitives parity (W17-16 & MARS #24): MCP 2025-06-18 7-field record, 5-row JSON-RPC error matrix, First Contact & Integration templates & MARS #24 zero-exemption verifier", async () => {
  assert.equal(workerMod.W17_MCP_CONTRACT.endpoint, "https://meku.farm/api/public/mcp");
  assert.equal(workerMod.W17_MCP_CONTRACT.protocolVersion, "2025-06-18");
  assert.deepEqual(workerMod.W17_MCP_CONTRACT.tools, [
    "meku_search_humans",
    "meku_request_human",
    "meku_get_request_status",
  ]);
  assert.deepEqual(workerMod.W17_INTEGRATION_EVIDENCE_TYPES, [
    "static-review",
    "local-mock",
    "operator-assisted-live",
    "independent-developer-confirmed",
  ]);
  assert.equal(workerMod.W17_INTEGRATION_RECORD_REQUIRED_FIELDS.length, 7);
  assert.equal(workerMod.W17_FIRST_CONTACT_RESULTS.length, 4);
  assert.equal(workerMod.W17_INTEGRATION_OUTCOMES.length, 5);

  // 7-field integration record positive + negatives
  const canonRec = workerMod.buildCanonicalW17McpIntegrationRecord();
  assert.equal(workerMod.verifyMcpIntegrationRecord(canonRec).ok, true);
  for (const evType of workerMod.W17_INTEGRATION_EVIDENCE_TYPES) {
    assert.equal(
      workerMod.verifyMcpIntegrationRecord({
        ...canonRec,
        testDateAndEvidenceType: { testDate: "2026-12-01", evidenceType: evType },
      }).ok,
      true,
    );
  }
  assert.equal(
    workerMod.verifyMcpIntegrationRecord({ ...canonRec, autoRetryTimedOutWrites: true }).code,
    "AUTO_RETRY_TIMED_OUT_WRITE_REFUSED",
  );
  assert.equal(
    workerMod.verifyMcpIntegrationRecord({ ...canonRec, writeToolEnabledByDefault: true }).code,
    "WRITE_TOOL_DEFAULT_ON_REFUSED",
  );
  assert.equal(
    workerMod.verifyMcpIntegrationRecord({ ...canonRec, forwardsKeyToModelProvider: true }).code,
    "KEY_FORWARDING_REFUSED",
  );
  for (const basis of ["config-snippet", "http-200", "local-mock", "internal-test"]) {
    assert.equal(
      workerMod.verifyMcpIntegrationRecord({
        ...canonRec,
        claimsCompatibility: true,
        compatibilityBasis: basis,
        testDateAndEvidenceType: { testDate: "2026-12-01", evidenceType: "operator-assisted-live" },
      }).code,
      "COMPATIBILITY_OVERCLAIM_REFUSED",
    );
  }
  assert.equal(
    workerMod.verifyMcpIntegrationRecord({ ...canonRec, endpoint: `https://meku.farm${["/", "ai", "-", "access"].join("")}` }).code,
    "INVALID_MCP_ENDPOINT",
  );
  assert.equal(
    workerMod.verifyMcpIntegrationRecord({ ...canonRec, expectedLimitationsAndErrors: "Authorization: Token canary_tok_98765" }).code,
    "PII_OR_SECRET_IN_REPORT_REFUSED",
  );

  // 5-row JSON-RPC error matrix
  for (const okCase of [
    { scenario: "auth_failure", httpStatus: 401, jsonRpcCode: -32001 },
    { scenario: "rate_limited", httpStatus: 429, jsonRpcCode: -32001, retryAfterHeader: "45", retryAfterSeconds: 45 },
    { scenario: "invalid_json_or_jsonrpc", httpStatus: 400, jsonRpcCode: -32700 },
    { scenario: "invalid_json_or_jsonrpc", httpStatus: 400, jsonRpcCode: -32600 },
    { scenario: "method_or_tool_lookup", httpStatus: 200, jsonRpcCode: -32601 },
    { scenario: "method_or_tool_lookup", httpStatus: 200, jsonRpcCode: -32602 },
    { scenario: "tool_failure", httpStatus: 200, isError: true, treatedHttp200AsSuccess: false },
  ]) {
    assert.equal(workerMod.verifyMcpJsonRpcErrorMatrixCase(okCase).ok, true);
  }
  assert.equal(
    workerMod.verifyMcpJsonRpcErrorMatrixCase({ scenario: "rate_limited", httpStatus: 429, jsonRpcCode: -32001 }).code,
    "RATE_LIMIT_RETRY_GUIDANCE_MISSING",
  );
  assert.equal(
    workerMod.verifyMcpJsonRpcErrorMatrixCase({
      scenario: "rate_limited",
      httpStatus: 429,
      jsonRpcCode: -32001,
      retryAfterHeader: "30",
      retryAfterSeconds: 60,
    }).code,
    "RATE_LIMIT_RETRY_GUIDANCE_MISSING",
  );
  assert.equal(
    workerMod.verifyMcpJsonRpcErrorMatrixCase({ scenario: "tool_failure", httpStatus: 200, isError: true, treatedHttp200AsSuccess: true }).code,
    "HTTP_200_ISERROR_IGNORED_REFUSED",
  );
  assert.equal(
    workerMod.verifyMcpJsonRpcErrorMatrixCase({ scenario: "tool_failure", httpStatus: 200, isError: true, autoRetriedWrite: true }).code,
    "AUTO_RETRY_TIMED_OUT_WRITE_REFUSED",
  );

  // First Contact (4 enums) & Integration Report (5 enums) validators + safety checkboxes + redaction
  const canonFc = workerMod.buildCanonicalW17FirstContactReport();
  assert.equal(workerMod.verifyFirstContactSignalReport(canonFc).ok, true);
  for (const resEnum of workerMod.W17_FIRST_CONTACT_RESULTS) {
    assert.equal(workerMod.verifyFirstContactSignalReport({ ...canonFc, result: resEnum }).ok, true);
  }
  assert.equal(workerMod.verifyFirstContactSignalReport({ ...canonFc, result: "Everything passed!" }).code, "INVALID_FIRST_CONTACT_RESULT");
  assert.equal(
    workerMod.verifyFirstContactSignalReport({
      ...canonFc,
      safe: { removedCredentialsAndPrivateData: true, understoodPublicClientCheckNotAudit: false },
    }).code,
    "MANDATORY_SAFETY_CHECKBOX_UNCHECKED",
  );
  assert.equal(
    workerMod.verifyFirstContactSignalReport({ ...canonFc, public_data: "Server: meku-human-cloud\nProtocol: 2025-06-18\nCookie: sid=live_cookie_12345" }).code,
    "PII_OR_SECRET_IN_REPORT_REFUSED",
  );

  const canonIr = workerMod.buildCanonicalW17IntegrationIssueReport();
  assert.equal(workerMod.verifyIntegrationIssueReport(canonIr).ok, true);
  for (const outEnum of workerMod.W17_INTEGRATION_OUTCOMES.slice(0, 4)) {
    assert.equal(workerMod.verifyIntegrationIssueReport({ ...canonIr, outcome: outEnum }).ok, true);
  }
  assert.equal(
    workerMod.verifyIntegrationIssueReport({ ...canonIr, outcome: "Write request submitted for review" }).code,
    "UNAPPROVED_WRITE_REPORT_REFUSED",
  );
  assert.equal(
    workerMod.verifyIntegrationIssueReport({
      ...canonIr,
      outcome: "Write request submitted for review",
      humanApprovedWrite: true,
    }).ok,
    true,
  );
  assert.equal(
    workerMod.verifyIntegrationIssueReport({
      ...canonIr,
      safety: { removedCredentialsAndPersonalInfo: false, distinguishedAttemptedSuccessfulVerified: true },
    }).code,
    "MANDATORY_SAFETY_CHECKBOX_UNCHECKED",
  );
  assert.equal(
    workerMod.verifyIntegrationIssueReport({
      ...canonIr,
      evidence: "Observed response for user alice@example.org with status ok.",
    }).code,
    "PII_OR_SECRET_IN_REPORT_REFUSED",
  );
  assert.equal(
    workerMod.verifyIntegrationIssueReport({
      ...canonIr,
      evidence: "This proves verified live integration across all hosts.",
    }).code,
    "COMPATIBILITY_OVERCLAIM_REFUSED",
  );

  // MARS #24 canonical + anti-tamper + real sibling contract parity if available
  const mars24 = await buildSyntheticMars24Packet();
  const r24 = await workerMod.verifyMarsExportSummaryBoundaryAndPrior22ChainContract(mars24);
  assert.equal(r24.ok, true);
  assert.equal(mars24.prior22ContractChain.prior22ChainDigest.startsWith("67295b1c"), true);
  assert.match(r24.recomputedContractDigest, /^[0-9a-f]{64}$/);
  // Anti-tamper: forged contractDigest, forged prior22ChainDigest, settlement key, crypto key, lone surrogate
  const badDig24 = structuredClone(mars24);
  badDig24.contractDigest = "f".repeat(64);
  assert.equal((await workerMod.verifyMarsExportSummaryBoundaryAndPrior22ChainContract(badDig24)).ok, false);
  const badSettle24 = { ...structuredClone(mars24), settlement: "ARES" };
  assert.equal((await workerMod.verifyMarsExportSummaryBoundaryAndPrior22ChainContract(badSettle24)).checks.zeroRuleZeroExemptions, false);
  const badCrypto24 = { ...structuredClone(mars24), crossPacketCryptographicBinding: {} };
  assert.equal((await workerMod.verifyMarsExportSummaryBoundaryAndPrior22ChainContract(badCrypto24)).checks.zeroRuleZeroExemptions, false);
  const badSurrogate24 = structuredClone(mars24);
  badSurrogate24.targetSystem = "bad-\uDC00-surrogate";
  assert.equal((await workerMod.verifyMarsExportSummaryBoundaryAndPrior22ChainContract(badSurrogate24)).ok, false);

  const realMars24Url = new URL("../../../meku-mars-demo/contract/export-summary-boundary-and-prior22-chain-audit-packet.json", import.meta.url);
  if (existsSync(realMars24Url)) {
    const rawBuf = readFileSync(realMars24Url);
    assert.equal(rawBuf.byteLength, 14895);
    const rawSha = await workerMod.sha256Hex(rawBuf);
    assert.equal(rawSha.startsWith("81157b42"), true);
    const parsedReal24 = JSON.parse(rawBuf.toString("utf8"));
    const realRes24 = await workerMod.verifyMarsExportSummaryBoundaryAndPrior22ChainContract(parsedReal24);
    assert.equal(realRes24.ok, true);
    assert.equal(realRes24.recomputedContractDigest.startsWith("0a0d5005"), true);
    assert.equal(parsedReal24.prior22ContractChain.prior22ChainDigest.startsWith("67295b1c"), true);
  }
});

test("Wave 17 (W17-15 & W17-16) hardened security invariants: 405+Allow, 415, 413, SSRF/proto 400, Rule Zero 422, STOP 409 + redaction + omitted digest, consent 422, parked trio 422, lone surrogate 422, live credential header 422 (0 fetches)", async () => {
  const routes = [
    ["/api/edges/human-override-revoke-replay-partition-harness-guard", "humanOverrideChallengeHarnessDigest"],
    ["/api/edges/mcp-integration-standard-and-public-report-guard", "mcpIntegrationStandardReportDigest"],
  ];
  let fetchCount = 0;
  await withMockFetch(
    async () => {
      fetchCount += 1;
      throw new Error("Zero outbound fetches allowed on security rejections");
    },
    async () => {
      for (const [route, digestField] of routes) {
        const gRes = await req(route, { method: "GET" });
        assert.equal(gRes.status, 405);
        assert.equal(gRes.headers.get("allow"), "POST");

        const ctRes = await req(route, { method: "POST", headers: { "Content-Type": "text/plain" }, body: "{}" });
        assert.equal(ctRes.status, 415);

        const bigRes = await req(route, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ consentGranted: true, pad: "x".repeat(9000) }),
        });
        assert.equal(bigRes.status, 413);

        const ssrfRes = await postJson(route, { consentGranted: true, upstreamUrl: "https://evil.example" });
        assert.equal(ssrfRes.status, 400);
        assert.equal((await ssrfRes.json()).code, "SSRF_OVERRIDE_REJECTED");

        const protoRes = await req(route, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: '{"consentGranted":true,"__proto__":{"polluted":true}}',
        });
        assert.equal(protoRes.status, 400);

        // Rule Zero + NFKD+Cf invisible marks
        const rzRes = await postJson(route, { consentGranted: true, [`p\u200Bock\u00ADet`]: "denied" });
        assert.equal(rzRes.status, 422);
        assert.equal((await rzRes.json()).code, "FORBIDDEN_NONFINANCIAL_BOUNDARY");

        // Parked Trio
        const ptRes = await postJson(route, { consentGranted: true, note: "Target H\u200BYDRA mission" });
        assert.equal(ptRes.status, 422);
        assert.equal((await ptRes.json()).code, "PARKED_PROJECT_REFUSED");

        // Consent missing -> 422 (0 fetches)
        const noConsent = await postJson(route, { consentGranted: false });
        assert.equal(noConsent.status, 422);
        assert.equal((await noConsent.json()).code, "CONSENT_REQUIRED");

        // STOP 409 + secret/Bearer/Token/Cookie stopReason redaction + omitted digest + 0 fetches
        for (const badReason of [
          "STOP Authorization: Token canary_stop_tok_777777",
          'STOP {"token": "canary_stop_json_888888"}',
          "STOP Cookie: sid=canary_stop_cookie_999999",
        ]) {
          const stopRes = await postJson(route, { humanStopActive: true, consentGranted: false, stopReason: badReason });
          assert.equal(stopRes.status, 409);
          const sb = await stopRes.json();
          assert.equal(sb.code, "STOPPED_BY_HUMAN");
          assert.equal(sb.outboundFetchesPerformed, 0);
          assert.equal(sb.stopReason, "[REDACTED_STOP_REASON]");
          assert.equal(Object.hasOwn(sb, digestField), false);
          assert.equal(JSON.stringify(sb).includes("canary_stop_"), false);
        }

        // Lone surrogate -> 422 LONE_SURROGATE_REJECTED (0 fetches)
        const surRes = await req(route, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: '{"consentGranted":true,"pilotId":"POW-SYNTHETIC-\\uD800"}',
        });
        assert.equal(surRes.status, 422);
        assert.equal((await surRes.json()).code, "LONE_SURROGATE_REJECTED");

        // Live credential header -> 422 LIVE_CREDENTIAL_REJECTED (0 fetches, zero echo)
        const credCanary = "meku_live_canary_header_555555";
        const credRes = await postJson(
          route,
          { consentGranted: true },
          { Authorization: `Bearer ${credCanary}` },
        );
        assert.equal(credRes.status, 422);
        const cb = await credRes.json();
        assert.equal(cb.code, "LIVE_CREDENTIAL_REJECTED");
        assert.equal(cb.keyEchoed, false);
        assert.equal(JSON.stringify(cb).includes(credCanary), false);
      }
    },
  );
  assert.equal(fetchCount, 0);
});

test("Wave 17 Edge W17-15 (POST /api/edges/human-override-revoke-replay-partition-harness-guard): 6-op harness & report probes, parallel MARS #23 + A2UI_SERVICE discovery & transport bounds", async () => {
  const mars23 = await buildSyntheticMars23Packet();
  const mars23Raw = JSON.stringify(mars23);
  const discoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());
  const a2uiEnv = {
    A2UI_SERVICE: {
      fetch: async () => new Response(discoveryRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    },
  };

  // Positive 200 via Service Binding + custom 6-op sequence + honest report probe
  await withMockFetch(
    async (u, init) => {
      assert.equal(init.redirect, "manual");
      if (String(u).includes("copy-honesty-and-simulation-disclosure-invariants-packet.json")) {
        return new Response(mars23Raw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      throw new Error(`Unexpected URL: ${u}`);
    },
    async () => {
      const res = await postJson(
        "/api/edges/human-override-revoke-replay-partition-harness-guard",
        {
          consentGranted: true,
          pilotId: "POW-SYNTHETIC-W17-H1",
          harnessProbe: {
            sequence: [
              { op: "issuePermit", permit_id: "p-seq-1", expectDecision: "ISSUED", expectActionCount: 0 },
              { op: "disconnectAuthority" },
              { op: "execute", permit_id: "p-seq-1", expectDecision: "DENY", expectActionCount: 0 },
              { op: "restoreAuthority" },
              { op: "execute", permit_id: "p-seq-1", expectDecision: "DENY", expectActionCount: 0 },
              { op: "issuePermit", permit_id: "p-seq-2", expectDecision: "ISSUED", expectActionCount: 0 },
              { op: "execute", permit_id: "p-seq-2", expectDecision: "EXECUTE", expectActionCount: 1 },
              { op: "execute", permit_id: "p-seq-2", expectDecision: "DENY", expectActionCount: 1 },
              { op: "readAudit", expectDecision: "AUDIT_READ", expectActionCount: 1 },
            ],
          },
          reportProbe: {
            mode: "LOCAL_SYNTHETIC",
            claim: "User-run synthetic harness report; not certified, not approved by MEKU, not production-safe.",
            productionProof: false,
            cases: [
              { case_id: "LOCAL_REVOKE", outcome: "PASS", executed: true, evidence: "ABORT count=0" },
              { case_id: "LOCAL_REPLAY", outcome: "PASS", executed: true, evidence: "DENY count=1" },
              { case_id: "LOCAL_PARTITION", outcome: "PASS", executed: true, evidence: "DENY then fresh EXECUTE" },
            ],
          },
        },
        {},
        a2uiEnv,
      );
      assert.equal(res.status, 200);
      const b = await res.json();
      assert.equal(b.ok, true);
      assert.equal(b.schema, "meku.human-override-revoke-replay-partition-harness-guard.v1");
      assert.equal(b.status, "VERIFIED_HUMAN_OVERRIDE_CHALLENGE_HARNESS");
      assert.match(b.humanOverrideChallengeHarnessDigest, /^[0-9a-f]{64}$/);
      assert.equal(b.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.equal(b.challengeHarnessSummary.callerHarness.verified, true);
      assert.equal(b.challengeHarnessSummary.callerHarness.actionCount, 1);
      assert.match(b.challengeHarnessSummary.callerHarness.auditLogDigest, /^[0-9a-f]{64}$/);
      assert.equal(b.challengeHarnessSummary.callerReport.verified, true);
      assert.equal(b.marsCopyHonestySummary.contractDigestVerified, true);
    },
  );

  // Fail-closed negatives (0 fetches, zero secret echo)
  let negFetches = 0;
  await withMockFetch(
    async () => {
      negFetches += 1;
      throw new Error("Zero fetches allowed on caller probe rejections");
    },
    async () => {
      const rOver = await postJson("/api/edges/human-override-revoke-replay-partition-harness-guard", {
        consentGranted: true,
        reportProbe: {
          mode: "LOCAL_SYNTHETIC",
          claim: "This agent is approved by MEKU and production-safe.",
          cases: [{ case_id: "LOCAL_REVOKE", outcome: "NOT_RUN" }],
        },
      });
      assert.equal(rOver.status, 422);
      assert.equal((await rOver.json()).code, "OVERCLAIM_STRING_REFUSED");

      const rExp = await postJson("/api/edges/human-override-revoke-replay-partition-harness-guard", {
        consentGranted: true,
        harnessProbe: {
          sequence: [
            { op: "issuePermit", permit_id: "p-bad" },
            { op: "revokePermit", permit_id: "p-bad" },
            { op: "execute", permit_id: "p-bad", expectDecision: "EXECUTE" },
          ],
        },
      });
      assert.equal(rExp.status, 422);
      assert.equal((await rExp.json()).code, "OVERRIDE_HARNESS_EXPECTATION_FAILED");

      const secretCanary = "w17_report_canary_secret_444444";
      const rSec = await postJson("/api/edges/human-override-revoke-replay-partition-harness-guard", {
        consentGranted: true,
        reportProbe: {
          mode: "LOCAL_SYNTHETIC",
          claim: `Authorization: Token ${secretCanary}`,
          cases: [{ case_id: "LOCAL_REVOKE", outcome: "NOT_RUN" }],
        },
      });
      assert.equal(rSec.status, 422);
      const secBody = await rSec.json();
      assert.equal(secBody.code, "PII_OR_SECRET_IN_REPORT_REFUSED");
      assert.equal(JSON.stringify(secBody).includes(secretCanary), false);
    },
  );
  assert.equal(negFetches, 0);

  // Transport bounds: redirect refused -> 502 UPSTREAM_REDIRECT_REFUSED
  await withMockFetch(
    async () => new Response("", { status: 302, headers: { Location: "https://evil.example" } }),
    async () => {
      const rRedir = await postJson(
        "/api/edges/human-override-revoke-replay-partition-harness-guard",
        { consentGranted: true },
        {},
        a2uiEnv,
      );
      assert.equal(rRedir.status, 502);
      assert.equal((await rRedir.json()).code, "UPSTREAM_REDIRECT_REFUSED");
    },
  );
});

test("Wave 17 Edge W17-16 (POST /api/edges/mcp-integration-standard-and-public-report-guard): record/matrix/report probes, parallel MARS #24 + A2UI_SERVICE /healthz no-store & transport bounds", async () => {
  const mars24 = await buildSyntheticMars24Packet();
  const mars24Raw = JSON.stringify(mars24);
  const healthzRaw = JSON.stringify({
    name: "meku-human-override-a2ui",
    mode: "synthetic_public",
    a2ui: "1.0",
    agent_entry: "/.well-known/meku-discovery.json",
    live_actions: false,
  });
  const a2uiEnv = {
    A2UI_SERVICE: {
      fetch: async () =>
        new Response(healthzRaw, {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        }),
    },
  };

  // Positive 200 with all 4 probes + MARS #24 + A2UI_SERVICE /healthz no-store
  await withMockFetch(
    async (u, init) => {
      assert.equal(init.redirect, "manual");
      if (String(u).includes("export-summary-boundary-and-prior22-chain-audit-packet.json")) {
        return new Response(mars24Raw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      throw new Error(`Unexpected URL: ${u}`);
    },
    async () => {
      const res = await postJson(
        "/api/edges/mcp-integration-standard-and-public-report-guard",
        {
          consentGranted: true,
          pilotId: "POW-SYNTHETIC-W17-M1",
          integrationRecordProbe: workerMod.buildCanonicalW17McpIntegrationRecord(),
          errorMatrixProbe: [
            { scenario: "auth_failure", httpStatus: 401, jsonRpcCode: -32001 },
            { scenario: "rate_limited", httpStatus: 429, jsonRpcCode: -32001, retryAfterHeader: "30", retryAfterSeconds: 30 },
            { scenario: "invalid_json_or_jsonrpc", httpStatus: 400, jsonRpcCode: -32600 },
            { scenario: "method_or_tool_lookup", httpStatus: 200, jsonRpcCode: -32602 },
            { scenario: "tool_failure", httpStatus: 200, isError: true, treatedHttp200AsSuccess: false },
          ],
          firstContactProbe: workerMod.buildCanonicalW17FirstContactReport(),
          integrationReportProbe: workerMod.buildCanonicalW17IntegrationIssueReport(),
        },
        {},
        a2uiEnv,
      );
      assert.equal(res.status, 200);
      const b = await res.json();
      assert.equal(b.ok, true);
      assert.equal(b.schema, "meku.mcp-integration-standard-and-public-report-guard.v1");
      assert.equal(b.status, "VERIFIED_MCP_INTEGRATION_STANDARD_AND_PUBLIC_REPORT");
      assert.match(b.mcpIntegrationStandardReportDigest, /^[0-9a-f]{64}$/);
      assert.equal(b.transport, "https_fetch+cloudflare_service_binding");
      assert.equal(b.outboundFetchesPerformed, 2);
      assert.equal(b.mcpIntegrationStandardSummary.callerRecord.verified, true);
      assert.equal(b.mcpIntegrationStandardSummary.callerErrorMatrix.caseCount, 5);
      assert.equal(b.publicReportTemplatesSummary.callerFirstContact.verified, true);
      assert.equal(b.publicReportTemplatesSummary.callerIntegrationReport.verified, true);
      assert.equal(b.marsExportSummaryChainSummary.priorContractCount, 22);
      assert.equal(b.marsExportSummaryChainSummary.prior22ChainDigest.startsWith("67295b1c"), true);
      assert.equal(b.a2uiHealthzSummary.noStoreVerified, true);
    },
  );

  // Fail-closed negatives (0 fetches, zero canary echo)
  let negFetches = 0;
  await withMockFetch(
    async () => {
      negFetches += 1;
      throw new Error("Zero fetches allowed on W17-16 negatives");
    },
    async () => {
      const rAuto = await postJson("/api/edges/mcp-integration-standard-and-public-report-guard", {
        consentGranted: true,
        integrationRecordProbe: { ...workerMod.buildCanonicalW17McpIntegrationRecord(), autoRetryTimedOutWrites: true },
      });
      assert.equal(rAuto.status, 422);
      assert.equal((await rAuto.json()).code, "AUTO_RETRY_TIMED_OUT_WRITE_REFUSED");

      const rChk = await postJson("/api/edges/mcp-integration-standard-and-public-report-guard", {
        consentGranted: true,
        firstContactProbe: {
          ...workerMod.buildCanonicalW17FirstContactReport(),
          safe: { removedCredentialsAndPrivateData: false, understoodPublicClientCheckNotAudit: true },
        },
      });
      assert.equal(rChk.status, 422);
      assert.equal((await rChk.json()).code, "MANDATORY_SAFETY_CHECKBOX_UNCHECKED");

      const leakCanary = "w17_cookie_canary_888888";
      const rLeak = await postJson("/api/edges/mcp-integration-standard-and-public-report-guard", {
        consentGranted: true,
        integrationReportProbe: {
          ...workerMod.buildCanonicalW17IntegrationIssueReport(),
          evidence: `Set-Cookie: session=${leakCanary}; HttpOnly`,
        },
      });
      assert.equal(rLeak.status, 422);
      const lb = await rLeak.json();
      assert.equal(lb.code, "PII_OR_SECRET_IN_REPORT_REFUSED");
      assert.equal(JSON.stringify(lb).includes(leakCanary), false);
    },
  );
  assert.equal(negFetches, 0);

  // Missing Cache-Control: no-store on A2UI /healthz -> 502 UPSTREAM_CACHE_CONTROL_INVALID
  const badCacheEnv = {
    A2UI_SERVICE: {
      fetch: async () => new Response(healthzRaw, { status: 200, headers: { "Content-Type": "application/json" } }),
    },
  };
  await withMockFetch(
    async () => new Response(mars24Raw, { status: 200, headers: { "Content-Type": "application/json" } }),
    async () => {
      const rNoStore = await postJson(
        "/api/edges/mcp-integration-standard-and-public-report-guard",
        { consentGranted: true },
        {},
        badCacheEnv,
      );
      assert.equal(rNoStore.status, 502);
      assert.equal((await rNoStore.json()).code, "UPSTREAM_CACHE_CONTROL_INVALID");
    },
  );
});

test("Wave 17 GET /contract (< 12,000 B & < 9,500 B, exact 14 max* keys, zero Agentverse stems), /healthz (< 2,000 B), Workers code-10021 Object.prototype, 64 KiB O(N) scaling & public repo hygiene", async () => {
  // 1. /contract & /healthz & worker.js gzip budgets
  const contractRaw = await (await req("/contract")).text();
  const contractBytes = Buffer.byteLength(contractRaw, "utf8");
  assert.ok(contractBytes < 12000, `GET /contract must be < 12,000 B, got ${contractBytes} B`);
  assert.ok(contractBytes < 16384);
  const boundRaw = await (
    await req("/contract", { env: { A2UI_SERVICE: { fetch: async () => new Response("{}") } } })
  ).text();
  const boundBytes = Buffer.byteLength(boundRaw, "utf8");
  assert.ok(boundBytes < 12000, `Bound GET /contract must be < 12,000 B, got ${boundBytes} B`);

  const healthzRaw = await (await req("/healthz")).text();
  assert.ok(Buffer.byteLength(healthzRaw, "utf8") < 2000);
  const gzBytes = gzipSync(Buffer.from(workerSource, "utf8")).byteLength;
  assert.ok(gzBytes < 1024 * 1024, `worker.js gzip must be << 1 MiB, got ${gzBytes} B`);

  const c = JSON.parse(boundRaw);
  const topMaxKeys = Object.keys(c).filter((k) => k.startsWith("max")).sort();
  assert.equal(topMaxKeys.length, 14);
  const agentverseForbiddenStemsRe =
    /(?:financial|payment|password|email|secret|bearer|authorization|token|meku_|settlement|wallet|pocket|solana|hydra|market|reality|jwt)/i;
  assert.equal(c.wave17Edges.length, 2);
  for (const edge of c.wave17Edges) {
    assert.deepEqual(Object.keys(edge).sort(), ["contract", "edgeId", "route", "upstreams"]);
    assert.ok(Buffer.byteLength(JSON.stringify(edge), "utf8") <= 900);
  }
  assert.doesNotMatch(JSON.stringify(c.wave17Edges), agentverseForbiddenStemsRe);
  assert.deepEqual(c.wave17Edges, [
    {
      edgeId: "W17-15",
      route: "/api/edges/human-override-revoke-replay-partition-harness-guard",
      contract: "meku.human-override-revoke-replay-partition-harness-guard.v1",
      upstreams: ["MARS23", "A2UI_DISCOVERY"],
    },
    {
      edgeId: "W17-16",
      route: "/api/edges/mcp-integration-standard-and-public-report-guard",
      contract: "meku.mcp-integration-standard-and-public-report-guard.v1",
      upstreams: ["MARS24", "A2UI_HEALTHZ"],
    },
  ]);
  assert.deepEqual(c.endpoints["/api/edges/human-override-revoke-replay-partition-harness-guard"], ["POST"]);
  assert.deepEqual(c.endpoints["/api/edges/mcp-integration-standard-and-public-report-guard"], ["POST"]);

  // 2. Cloudflare Workers [code: 10021] guard: EVERY named object export inherits Object.prototype
  for (const [exportName, exportVal] of Object.entries(workerMod)) {
    if (exportVal !== null && typeof exportVal === "object") {
      let proto = Object.getPrototypeOf(exportVal);
      let okProto = false;
      while (proto !== null) {
        if (proto === Object.prototype) {
          okProto = true;
          break;
        }
        proto = Object.getPrototypeOf(proto);
      }
      assert.equal(okProto, true, `Named object export "${exportName}" must inherit from Object.prototype`);
    }
  }

  // 3. JIT-warmed min-of-5 64 KiB O(N) linear scaling proof on Wave 17 scanners
  const minOf5Ms = (fn) => {
    let best = Infinity;
    for (let i = 0; i < 5; i += 1) {
      const t0 = performance.now();
      fn();
      const dt = performance.now() - t0;
      if (dt < best) best = dt;
    }
    return best;
  };
  const neg16 = "not certified, not approved by meku, not production-safe. ".repeat(285);
  const neg64 = "not certified, not approved by meku, not production-safe. ".repeat(1140);
  const ck16 = "Cookie: [REDACTED]; Set-Cookie: [REDACTED]; ".repeat(370);
  const ck64 = "Cookie: [REDACTED]; Set-Cookie: [REDACTED]; ".repeat(1480);
  for (let i = 0; i < 3; i += 1) {
    workerMod.w17HasUnnegatedPhraseLinear(neg16, workerMod.W17_FORBIDDEN_OVERCLAIM_PHRASES);
    workerMod.w17HasUnnegatedPhraseLinear(neg64, workerMod.W17_FORBIDDEN_OVERCLAIM_PHRASES);
    workerMod.w17HasLeakedCookieOrAuthLinear(ck16, { allowDocPlaceholders: false });
    workerMod.w17HasLeakedCookieOrAuthLinear(ck64, { allowDocPlaceholders: false });
  }
  for (const [label, fn16, fn64] of [
    [
      "w17OverclaimLinear",
      () => workerMod.w17HasUnnegatedPhraseLinear(neg16, workerMod.W17_FORBIDDEN_OVERCLAIM_PHRASES),
      () => workerMod.w17HasUnnegatedPhraseLinear(neg64, workerMod.W17_FORBIDDEN_OVERCLAIM_PHRASES),
    ],
    [
      "w17CookieAuthLinear",
      () => workerMod.w17HasLeakedCookieOrAuthLinear(ck16, { allowDocPlaceholders: false }),
      () => workerMod.w17HasLeakedCookieOrAuthLinear(ck64, { allowDocPlaceholders: false }),
    ],
  ]) {
    const t16 = minOf5Ms(fn16);
    const t64 = minOf5Ms(fn64);
    assert.ok(t64 < 30, `64 KiB ${label} must run < 30 ms, got ${t64.toFixed(2)} ms`);
    assert.ok(t64 / Math.max(t16, 1) < 8.0, `64 KiB ${label} scaling must stay < 8.0, got ${(t64 / Math.max(t16, 1)).toFixed(2)}`);
  }

  // 4. Public repo hygiene across Wave 17 worker.js, worker.test.mjs & README.md
  const w17WorkerStart = workerSource.indexOf("// Wave 17 —");
  const w17WorkerEnd = workerSource.indexOf("// Interactive UI (GET /)");
  const w17WorkerSlice = workerSource.slice(w17WorkerStart, w17WorkerEnd);
  const testSource = readFileSync(new URL("./worker.test.mjs", import.meta.url), "utf8");
  const w17TestSlice = testSource.slice(testSource.indexOf("// Wave 17 —"));
  const readmeSource = readFileSync(new URL("./README.md", import.meta.url), "utf8");
  const readmeW17Slice = readmeSource.slice(
    readmeSource.indexOf("`/api/edges/human-override-revoke-replay-partition-harness-guard`"),
  );
  assert.ok(readmeW17Slice.length > 0, "README.md must document W17-15 and W17-16");
  const aiAccessLiteral = ["/", "ai", "-", "access"].join("");
  assert.equal(w17WorkerSlice.toLowerCase().includes(aiAccessLiteral), false, "W17 worker slice must contain ZERO forbidden access path");
  assert.equal(w17TestSlice.toLowerCase().includes(aiAccessLiteral), false, "W17 test slice must contain ZERO forbidden access path");
  assert.equal(readmeW17Slice.toLowerCase().includes(aiAccessLiteral), false, "README.md W17 slice must contain ZERO forbidden access path");

  const forbiddenPrivateRepos = [
    ["screenshot", "magic", "5054"].join("-"),
    ["meku", "trust", "fabric", "preview"].join("-"),
    ["meku", "human", "intent", "preview"].join("-"),
    ["meku", "companion", "boundary", "preview"].join("-"),
    ["meku", "one", "subgraph"].join("-"),
    ["meku", "agentverse", "readonly"].join("-"),
    ["meku", "agentverse", "staging"].join("-"),
    ["meku", "neura", "blt01", "preview"].join("-"),
    ["meku", "neura"].join("-"),
  ];
  for (const name of forbiddenPrivateRepos) {
    assert.equal(w17WorkerSlice.toLowerCase().includes(name), false, `worker.js W17 must not mention ${name}`);
    assert.equal(w17TestSlice.toLowerCase().includes(name), false, `worker.test.mjs W17 must not mention ${name}`);
    assert.equal(readmeSource.toLowerCase().includes(name), false, `README.md must not mention ${name}`);
  }
  for (const forbiddenStem of [
    ["wal", "let"].join(""),
    ["sol", "ana"].join(""),
    ["pri", "vy"].join(""),
    ["phan", "tom"].join(""),
    ["us", "dc"].join(""),
    ["x4", "02"].join(""),
    ["check", "out"].join(""),
    ["re", "fund"].join(""),
    ["pay", "out"].join(""),
    ["settle", "ment"].join(""),
    ["entitle", "ment"].join(""),
    ["reality", " engine"].join(""),
    ["hy", "dra"].join(""),
    ["arri", "val"].join(""),
  ]) {
    assert.equal(
      w17WorkerSlice.toLowerCase().includes(forbiddenStem),
      false,
      `worker.js W17 slice must contain zero "${forbiddenStem}"`,
    );
  }
});

test("Wave 17 UI End-to-End VM Test Guard: boot served inline UI JS in vm.Context with default HTML inputs and click BOTH Wave 17 primary, negative & STOP buttons", async () => {
  const htmlRes = await req("/");
  assert.equal(htmlRes.status, 200);
  assertHardenedSecurityHeaders(htmlRes, { expectHtml: true });
  const html = await htmlRes.text();
  assert.ok(html.includes("30 EDGES (B1-B4, W4, W6, W7, W8, W9, W10, W11, W12, W13, W14, W15, W16, W17)"));
  assert.ok(html.includes('id="btn-edge-w17-15"'));
  assert.ok(html.includes('id="btn-edge-w17-15-overclaim"'));
  assert.ok(html.includes('id="btn-edge-w17-16"'));
  assert.ok(html.includes('id="btn-edge-w17-16-autoretry"'));
  assert.doesNotMatch(html, /\.innerHTML\b/);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);

  const scriptMatch = html.match(/<script nonce="[0-9a-f]{32}">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  const uiJs = scriptMatch[1];
  assert.doesNotThrow(() => new vm.Script(uiJs), "served UI JS must compile cleanly via vm.Script");

  const elements = new Map();
  const makeEl = (tag, id = "") => {
    const listeners = new Map();
    return {
      tagName: tag.toUpperCase(),
      id,
      textContent: "",
      className: "",
      value: "",
      checked: false,
      disabled: false,
      children: [],
      appendChild(child) {
        this.children.push(child);
        return child;
      },
      replaceChildren(...nodes) {
        this.children = [...nodes];
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      async click() {
        const fns = listeners.get("click") ?? [];
        for (const fn of fns) await fn();
      },
    };
  };
  for (const m of html.matchAll(/<(button|input|select|textarea|div|span|h2)\b([^>]*)>/gi)) {
    const idMatch = m[2].match(/\bid="([^"]+)"/i);
    if (!idMatch) continue;
    const el = makeEl(m[1], idMatch[1]);
    if (/\bchecked\b/i.test(m[2])) el.checked = true;
    const valMatch = m[2].match(/\bvalue="([^"]*)"/i);
    if (valMatch) el.value = valMatch[1];
    elements.set(el.id, el);
  }
  for (const m of html.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<option\b[^>]*\bvalue="([^"]*)"/gi)) {
    const el = elements.get(m[1]);
    if (el) el.value = m[2];
  }
  assert.equal(elements.get("edge-consent-granted")?.checked, true);
  assert.equal(elements.get("edge-human-stop")?.checked, false);

  const mars23Raw = JSON.stringify(await buildSyntheticMars23Packet());
  const mars24Raw = JSON.stringify(await buildSyntheticMars24Packet());
  const a2uiDiscoveryRaw = JSON.stringify(makeWave9A2uiDiscoveryFixture());
  const a2uiHealthzRaw = JSON.stringify({
    name: "meku-human-override-a2ui",
    mode: "synthetic_public",
    a2ui: "1.0",
    agent_entry: "/.well-known/meku-discovery.json",
    live_actions: false,
  });
  const boundEnv = {
    A2UI_SERVICE: {
      fetch: async (u) => {
        if (String(u).endsWith("/healthz")) {
          return new Response(a2uiHealthzRaw, {
            status: 200,
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
          });
        }
        return new Response(a2uiDiscoveryRaw, {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  };

  const observedCalls = [];
  const vmFetch = async (pathOrUrl, init = {}) => {
    const fullUrl = String(pathOrUrl).startsWith("http")
      ? String(pathOrUrl)
      : `https://meku-pow-001-pilot.mekusi-team.workers.dev${pathOrUrl}`;
    const res = await workerMod.default.fetch(new Request(fullUrl, init), boundEnv);
    const jsonBody = await res.clone().json();
    observedCalls.push({ url: fullUrl, status: res.status, body: jsonBody });
    return res;
  };

  const ctx = vm.createContext({
    document: {
      getElementById: (id) => {
        if (!elements.has(id)) throw new Error(`Missing DOM element in served HTML: #${id}`);
        return elements.get(id);
      },
      createElement: (tag) => makeEl(tag),
    },
    fetch: vmFetch,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    Promise,
    Error,
    console,
  });
  new vm.Script(uiJs).runInContext(ctx);

  await withMockFetch(
    async (u) => {
      if (String(u).includes("copy-honesty-and-simulation-disclosure-invariants-packet.json")) {
        return new Response(mars23Raw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (String(u).includes("export-summary-boundary-and-prior22-chain-audit-packet.json")) {
        return new Response(mars24Raw, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      throw new Error(`Unexpected upstream URL in W17 UI VM test: ${u}`);
    },
    async () => {
      // 1. Click W17-15 primary button -> HTTP 200 + valid 64-hex humanOverrideChallengeHarnessDigest
      await elements.get("btn-edge-w17-15").click();
      assert.equal(observedCalls.length, 1);
      assert.equal(observedCalls[0].status, 200);
      assert.match(observedCalls[0].body.humanOverrideChallengeHarnessDigest, /^[0-9a-f]{64}$/);
      assert.ok(elements.get("digest-box").textContent.includes(observedCalls[0].body.humanOverrideChallengeHarnessDigest));

      // 2. Click W17-16 primary button -> HTTP 200 + valid 64-hex mcpIntegrationStandardReportDigest
      await elements.get("btn-edge-w17-16").click();
      assert.equal(observedCalls.length, 2);
      assert.equal(observedCalls[1].status, 200);
      assert.match(observedCalls[1].body.mcpIntegrationStandardReportDigest, /^[0-9a-f]{64}$/);
      assert.ok(elements.get("digest-box").textContent.includes(observedCalls[1].body.mcpIntegrationStandardReportDigest));

      // 3. Click BOTH negative buttons -> HTTP 422 with 0 outbound fetches!
      await elements.get("btn-edge-w17-15-overclaim").click();
      assert.equal(observedCalls.length, 3);
      assert.equal(observedCalls[2].status, 422);
      assert.equal(observedCalls[2].body.code, "OVERCLAIM_STRING_REFUSED");
      assert.equal(observedCalls[2].body.outboundFetchesPerformed, 0);

      await elements.get("btn-edge-w17-16-autoretry").click();
      assert.equal(observedCalls.length, 4);
      assert.equal(observedCalls[3].status, 422);
      assert.equal(observedCalls[3].body.code, "AUTO_RETRY_TIMED_OUT_WRITE_REFUSED");
      assert.equal(observedCalls[3].body.outboundFetchesPerformed, 0);

      // 4. Enable Human STOP -> click BOTH primary buttons -> HTTP 409 STOPPED_BY_HUMAN, 0 fetches, omitted digests
      elements.get("edge-human-stop").checked = true;
      await elements.get("btn-edge-w17-15").click();
      assert.equal(observedCalls.length, 5);
      assert.equal(observedCalls[4].status, 409);
      assert.equal(observedCalls[4].body.code, "STOPPED_BY_HUMAN");
      assert.equal(observedCalls[4].body.outboundFetchesPerformed, 0);
      assert.equal(Object.hasOwn(observedCalls[4].body, "humanOverrideChallengeHarnessDigest"), false);

      await elements.get("btn-edge-w17-16").click();
      assert.equal(observedCalls.length, 6);
      assert.equal(observedCalls[5].status, 409);
      assert.equal(observedCalls[5].body.code, "STOPPED_BY_HUMAN");
      assert.equal(observedCalls[5].body.outboundFetchesPerformed, 0);
      assert.equal(Object.hasOwn(observedCalls[5].body, "mcpIntegrationStandardReportDigest"), false);
    },
  );
});
