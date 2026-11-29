// Offline test suite for MEKU SI · POW-001 Isolated Zero-POCKET Pilot & Independent Verifier.
// Verifies byte-identical crypto & protocol parity with tools/pow/lib.mjs, tools/pow/synthetic.mjs,
// and tools/pow/verify.mjs, plus full positive, negative, STOP supremacy, idempotency, and header checks.
// Zero network, zero secrets, zero POCKET.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as powLib from "../../tools/pow/lib.mjs";
import { buildSyntheticPilot } from "../../tools/pow/synthetic.mjs";
import { verifyBundle } from "../../tools/pow/verify.mjs";
import worker, * as workerMod from "./worker.js";

const ORIGIN = "https://meku-pow-001-pilot.example.workers.dev";
const workerSource = readFileSync(new URL("./worker.js", import.meta.url), "utf8");

function req(path, { method = "GET", headers = {}, body } = {}) {
  const init = { method, headers };
  if (body !== undefined) init.body = body;
  return worker.fetch(new Request(`${ORIGIN}${path}`, init));
}

function postJson(path, payload, extraHeaders = {}) {
  return req(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...extraHeaders },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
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

test("worker.js is pure ES module with zero Node builtins, zero external CDN links, zero POCKET imports", () => {
  assert.doesNotMatch(workerSource, /\bfrom\s+["']node:/);
  assert.doesNotMatch(workerSource, /\brequire\s*\(/);
  assert.doesNotMatch(workerSource, /\bBuffer\./);
  assert.doesNotMatch(workerSource, /\bprocess\.env\b/);
  assert.doesNotMatch(workerSource, /<script[^>]+src=/i);
  assert.doesNotMatch(workerSource, /<link[^>]+href=/i);
  assert.doesNotMatch(workerSource, /\bonclick\s*=/i);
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
  assert.ok(html.includes(`<style nonce="${nonce}">`));
  assert.ok(html.includes(`<script nonce="${nonce}">`));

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

test("GET /healthz returns exact zero-POCKET nonfinancial health payload", async () => {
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
  });

  const head = await req("/healthz", { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
});

test("GET /contract exposes protocol schema constants and safety rules", async () => {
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
  assert.equal(c.rules.unpaidOnly, true);
  assert.equal(c.rules.stopSupremacy, true);
  assert.equal(c.rules.syntheticRequiresExplicitFlag, true);
  assert.equal(c.rules.grantsAuthority, false);
  assert.equal(c.rules.zeroPocket, true);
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

test("wrangler.toml enforces isolated zero-POCKET zero-binding configuration", () => {
  const toml = readFileSync(new URL("./wrangler.toml", import.meta.url), "utf8");
  assert.match(toml, /^name\s*=\s*"meku-pow-001-pilot"/m);
  assert.match(toml, /^main\s*=\s*"worker\.js"/m);
  assert.match(toml, /^compatibility_date\s*=\s*"2026-11-29"/m);
  assert.match(toml, /^workers_dev\s*=\s*true/m);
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
