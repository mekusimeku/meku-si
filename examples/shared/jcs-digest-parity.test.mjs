// Cross-runtime RFC 8785 JCS + SHA-256 digest parity test suite.
// Verifies byte-identical canonical JSON and SHA-256 digests across:
//   1. examples/shared/mcp-search-only-verify.mjs (Node crypto)
//   2. demos/pow-001-pilot-worker/worker.js (Web Crypto / pure ES module)
//   3. tools/pow/lib.mjs & tools/pow/verify.mjs (Node POW-001 reference)
//   4. Python 3 standard library hashlib + json & tools/pow/digest_reference.py
// Zero external dependencies, zero network calls, zero secrets.

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import * as verifyMod from "./mcp-search-only-verify.mjs";
import worker, * as workerMod from "../../demos/pow-001-pilot-worker/worker.js";
import * as powLib from "../../tools/pow/lib.mjs";
import { buildSyntheticPilot } from "../../tools/pow/synthetic.mjs";
import { verifyBundle } from "../../tools/pow/verify.mjs";

const DIGEST_REFERENCE_PY = fileURLToPath(
  new URL("../../tools/pow/digest_reference.py", import.meta.url),
);
const SIMULATION_FIXTURE_PATH = fileURLToPath(
  new URL("../../evidence/first-contact-simulation.json", import.meta.url),
);

function findPython3() {
  for (const cmd of ["python3", "python"]) {
    const probe = spawnSync(cmd, ["-I", "--version"], { encoding: "utf8", timeout: 5000 });
    if (probe.status === 0 && /^Python 3\./.test((probe.stdout || "").trim())) {
      return cmd;
    }
  }
  return null;
}

function runPython(pythonCmd, script, stdinText = "") {
  const res = spawnSync(pythonCmd, ["-I", "-B", "-c", script], {
    input: Buffer.from(stdinText, "utf8"),
    timeout: 15000,
  });
  const stderr = res.stderr ? res.stderr.toString("utf8") : "";
  assert.equal(res.status, 0, `Python exited ${res.status}: ${stderr}`);
  return res.stdout ? res.stdout.toString("utf8") : "";
}

function makeMockSearchOnlyFetch() {
  const note =
    "Aggregate availability only. Individual humans are never identified, and every human consents before any mission.";
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
  return async (url, options) => {
    const path = new URL(url).pathname;
    const payload = options.body === undefined ? undefined : JSON.parse(options.body);
    if (payload?.method === "notifications/initialized") {
      return new Response(null, { status: 202, headers: { "cache-control": "no-store" } });
    }
    if (path.startsWith("/api/public/agent/")) {
      return json(
        {
          error:
            options.method === "POST"
              ? "This API key does not permit request submissions."
              : "This API key does not permit request access.",
        },
        403,
      );
    }
    if (payload.method === "initialize") {
      return json({
        jsonrpc: "2.0",
        id: payload.id,
        result: {
          protocolVersion: "2025-06-18",
          serverInfo: { name: "meku-human-cloud", version: "1.0.0" },
          capabilities: { tools: {} },
        },
      });
    }
    if (payload.method === "tools/list") {
      return json({
        jsonrpc: "2.0",
        id: payload.id,
        result: { tools: [{ name: "meku_search_humans", inputSchema: { type: "object" } }] },
      });
    }
    const result =
      payload.params.name === "meku_search_humans"
        ? {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  listed_humans: 5,
                  online_humans: 3,
                  matching_humans: 2,
                  counts_complete: true,
                  scanned_profile_limit: 500,
                  countries: ["Indonesia", "Poland"],
                  matched_skills: [],
                  note,
                }),
              },
            ],
          }
        : {
            content: [{ type: "text", text: "This API key permits aggregate human search only." }],
            isError: true,
          };
    return json({ jsonrpc: "2.0", id: payload.id, result });
  };
}

test("canonical JCS and SHA-256 digests match across mcp-search-only-verify, POW-001 worker, tools/pow/lib, and Python hashlib/json", async (t) => {
  const pythonCmd = findPython3();
  if (!pythonCmd) return t.skip("Python 3 not installed");

  const simulationFixture = JSON.parse(readFileSync(SIMULATION_FIXTURE_PATH, "utf8"));
  const verifyReport = await verifyMod.verifySearchOnly({
    endpoint: "http://127.0.0.1:55442/api/public/mcp",
    apiKey: "meku_exp1_" + "c".repeat(48),
    intervalMs: 0,
    fetchImpl: makeMockSearchOnlyFetch(),
  });

  const vectors = [
    null,
    true,
    false,
    0,
    -42,
    Number.MAX_SAFE_INTEGER,
    Number.MIN_SAFE_INTEGER,
    'hello\n"world" \\ \u0007 \u00e9 \u2014 \u{1F6D1}',
    [3, 1, 2, { b: true, a: null }],
    {
      z: 1,
      a: 2,
      "\u00e9": "latin",
      nested: { y: [1, 2, { d: "x", c: "y" }], x: false },
    },
    { pow: "meku.pow/1", seq: 0 },
    verifyReport,
    simulationFixture,
  ];

  const pyScript = [
    "import hashlib, json, sys",
    'vectors = json.loads(sys.stdin.buffer.read().decode("utf-8"))',
    "out = []",
    "for v in vectors:",
    '    canon = json.dumps(v, sort_keys=True, separators=(",", ":"), ensure_ascii=False, allow_nan=False)',
    '    digest = hashlib.sha256(canon.encode("utf-8")).hexdigest()',
    '    out.append({"canon": canon, "digest": digest})',
    'sys.stdout.buffer.write(json.dumps(out, ensure_ascii=False).encode("utf-8"))',
  ].join("\n");

  const pyResults = JSON.parse(runPython(pythonCmd, pyScript, JSON.stringify(vectors)));
  assert.equal(pyResults.length, vectors.length);

  for (let i = 0; i < vectors.length; i += 1) {
    const v = vectors[i];
    const verifyCanon = verifyMod.canonicalize(v);
    const workerCanon = workerMod.canonicalize(v);
    const libCanon = powLib.canonicalize(v);

    assert.equal(verifyCanon, workerCanon, `vector[${i}] canonicalize mismatch (verify vs worker)`);
    assert.equal(verifyCanon, libCanon, `vector[${i}] canonicalize mismatch (verify vs lib)`);
    assert.equal(verifyCanon, pyResults[i].canon, `vector[${i}] canonicalize mismatch (Node vs Python)`);

    const verifyDigest = verifyMod.digestCanonicalJson(v);
    const workerDigest = await workerMod.recordHash(v);
    const libDigest = powLib.recordHash(v);

    assert.match(verifyDigest, /^[0-9a-f]{64}$/);
    assert.equal(verifyDigest, workerDigest, `vector[${i}] SHA-256 mismatch (verify vs worker)`);
    assert.equal(verifyDigest, libDigest, `vector[${i}] SHA-256 mismatch (verify vs lib)`);
    assert.equal(verifyDigest, pyResults[i].digest, `vector[${i}] SHA-256 mismatch (Node vs Python)`);
  }
});

test("RFC 8785 UTF-16 code-unit key order parity holds for supplementary-plane vs high-BMP keys", async (t) => {
  const pythonCmd = findPython3();
  if (!pythonCmd) return t.skip("Python 3 not installed");

  const tricky = {
    "\uFF01": "fullwidth",
    "\u{1F600}": "emoji",
    z: 1,
    a: 2,
  };

  const verifyCanon = verifyMod.canonicalize(tricky);
  const workerCanon = workerMod.canonicalize(tricky);
  const libCanon = powLib.canonicalize(tricky);

  assert.equal(verifyCanon, workerCanon);
  assert.equal(verifyCanon, libCanon);
  assert.ok(
    verifyCanon.indexOf('"\u{1F600}"') < verifyCanon.indexOf('"\uFF01"'),
    "RFC 8785 UTF-16 code-unit sort places U+1F600 (0xD83D) before U+FF01",
  );

  // Independent Python RFC 8785 Section 3.2.3 UTF-16-BE key comparator.
  const pyUtf16Script = [
    "import hashlib, json, sys",
    "def jcs_utf16(v):",
    "    if v is None or isinstance(v, bool):",
    "        return json.dumps(v)",
    "    if isinstance(v, int):",
    "        return str(v)",
    "    if isinstance(v, str):",
    "        return json.dumps(v, ensure_ascii=False)",
    "    if isinstance(v, list):",
    '        return "[" + ",".join(jcs_utf16(x) for x in v) + "]"',
    "    if isinstance(v, dict):",
    '        items = sorted(v.items(), key=lambda kv: kv[0].encode("utf-16-be"))',
    '        return "{" + ",".join(json.dumps(k, ensure_ascii=False) + ":" + jcs_utf16(val) for k, val in items) + "}"',
    '    raise TypeError("unsupported")',
    'obj = json.loads(sys.stdin.buffer.read().decode("utf-8"))',
    "canon = jcs_utf16(obj)",
    'digest = hashlib.sha256(canon.encode("utf-8")).hexdigest()',
    'sys.stdout.buffer.write(json.dumps({"canon": canon, "digest": digest}, ensure_ascii=False).encode("utf-8"))',
  ].join("\n");

  const pyRes = JSON.parse(runPython(pythonCmd, pyUtf16Script, JSON.stringify(tricky)));
  assert.equal(verifyCanon, pyRes.canon);
  assert.equal(verifyMod.digestCanonicalJson(tricky), pyRes.digest);
  assert.equal(await workerMod.recordHash(tricky), pyRes.digest);
});

test("POW-001 12-record synthetic rolling ledgerDigest matches across mcp-search-only-verify, POW-001 worker, tools/pow/lib, and tools/pow/digest_reference.py", async (t) => {
  const pythonCmd = findPython3();
  if (!pythonCmd) return t.skip("Python 3 not installed");

  const { bundle, loadEvidence } = await buildSyntheticPilot();
  const verified = verifyBundle(bundle, { loadEvidence, allowSynthetic: true });
  assert.equal(verified.verdict, "PASS");
  assert.equal(verified.records_in_order.length, 12);

  // 1. tools/pow/lib.mjs rolling digest
  const libDigest = powLib.ledgerDigest(verified.pilot_id, verified.records_in_order);
  assert.equal(libDigest, verified.ledger_digest);

  // 2. demos/pow-001-pilot-worker/worker.js direct helper + HTTP POST /api/verify
  const workerDirectDigest = await workerMod.ledgerDigest(
    verified.pilot_id,
    verified.records_in_order,
  );
  assert.equal(workerDirectDigest, libDigest);

  const verifyRes = await worker.fetch(
    new Request("https://meku-pow-001-pilot.example.workers.dev/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bundle, allowSynthetic: true }),
    }),
  );
  assert.equal(verifyRes.status, 200);
  const workerBody = await verifyRes.json();
  assert.equal(workerBody.verdict, "VERIFIED_SYNTHETIC");
  assert.equal(workerBody.ledgerDigest, libDigest);

  // 3. examples/shared/mcp-search-only-verify.mjs canonicalize + sha256Hex rolling fold
  let searchVerifierRolling = verifyMod.sha256Hex(`${workerMod.PROTOCOL}|${verified.pilot_id}`);
  for (const record of verified.records_in_order) {
    searchVerifierRolling = verifyMod.sha256Hex(
      `${searchVerifierRolling}|${verifyMod.digestCanonicalJson(record)}`,
    );
  }
  assert.equal(searchVerifierRolling, libDigest);

  // 4. Independent Python reference CLI tools/pow/digest_reference.py
  const dir = mkdtempSync(join(tmpdir(), "meku-jcs-parity-"));
  try {
    const bundlePath = join(dir, "bundle.json");
    writeFileSync(bundlePath, JSON.stringify(bundle), "utf8");
    const pyOut = execFileSync(pythonCmd, ["-I", "-B", DIGEST_REFERENCE_PY, bundlePath], {
      encoding: "utf8",
      timeout: 15000,
    }).trim();
    const pyDigest = pyOut.split(" ")[0];
    assert.match(pyDigest, /^[0-9a-f]{64}$/);
    assert.equal(pyDigest, libDigest);
    assert.equal(pyDigest, workerDirectDigest);
    assert.equal(pyDigest, searchVerifierRolling);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("negative parity: floats, unsafe integers, lone surrogates, non-plain objects, and deep nesting fail closed in Node and Python", (t) => {
  const pythonCmd = findPython3();
  if (!pythonCmd) return t.skip("Python 3 not installed");

  // Node implementations (mcp-search-only-verify.mjs & worker.js)
  for (const bad of [1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => verifyMod.canonicalize(bad), /safe integers/);
    assert.throws(() => workerMod.canonicalize(bad), /safe integers/);
  }
  assert.throws(() => verifyMod.canonicalize("\uD800"), /well-formed/);
  assert.throws(() => workerMod.canonicalize("\uD800"), /well-formed/);
  assert.throws(() => verifyMod.canonicalize(new Date(0)), /plain objects/);
  assert.throws(() => workerMod.canonicalize(new Date(0)), /plain objects/);

  let deep = 1;
  for (let i = 0; i < 40; i += 1) deep = { n: deep };
  assert.throws(() => verifyMod.canonicalize(deep), /depth/i);
  assert.throws(() => workerMod.canonicalize(deep), /depth/i);

  // Python tools/pow/digest_reference.py strict parse() rejects floats & unsafe integers
  const pyNegScript = [
    "import importlib.util, json, sys",
    "spec = importlib.util.spec_from_file_location('digest_ref', sys.argv[1])",
    "mod = importlib.util.module_from_spec(spec)",
    "spec.loader.exec_module(mod)",
    "rejected = []",
    "for raw in ['1.5', '1e3', '9007199254740992', 'NaN', 'Infinity']:",
    "    try:",
    "        mod.parse(raw)",
    "        rejected.append(False)",
    "    except ValueError:",
    "        rejected.append(True)",
    "try:",
    "    mod.sha256_hex('\\ud800')",
    "    rejected.append(False)",
    "except UnicodeEncodeError:",
    "    rejected.append(True)",
    "sys.stdout.write(json.dumps(rejected))",
  ].join("\n");

  const res = spawnSync(pythonCmd, ["-I", "-B", "-c", pyNegScript, DIGEST_REFERENCE_PY], {
    encoding: "utf8",
    timeout: 15000,
  });
  assert.equal(res.status, 0, res.stderr);
  assert.deepEqual(JSON.parse(res.stdout), [true, true, true, true, true, true]);
});
