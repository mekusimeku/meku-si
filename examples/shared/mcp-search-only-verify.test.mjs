import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  canonicalize,
  digestCanonicalJson,
  sha256Hex,
  verifySearchOnly,
} from "./mcp-search-only-verify.mjs";

const key = "meku_" + "a".repeat(48);
const exp1Key = "meku_exp1_" + "b".repeat(48);
const endpoint = "http://127.0.0.1:55442/api/public/mcp";
const note =
  "Aggregate availability only. Individual humans are never identified, and every human consents before any mission.";
const aggregate = (extra = {}) => ({
  listed_humans: 2,
  online_humans: 1,
  matching_humans: 1,
  countries: ["Indonesia"],
  matched_skills: [],
  note,
  ...extra,
});
const text = (value, error = false) => ({
  content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value) }],
  ...(error ? { isError: true } : {}),
});
const json = (body, status = 200, headers = {}) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });

function fixture(edit = (body) => body) {
  const calls = [];
  return {
    calls,
    fetchImpl: async (url, options) => {
      const payload = options.body === undefined ? undefined : JSON.parse(options.body);
      const path = new URL(url).pathname;
      calls.push({ path, options, payload });
      if (payload?.method === "notifications/initialized")
        return new Response(null, { status: 202, headers: { "cache-control": "no-store" } });
      if (path.startsWith("/api/public/agent/"))
        return json(
          edit(
            {
              error:
                options.method === "POST"
                  ? "This API key does not permit request submissions."
                  : "This API key does not permit request access.",
            },
            payload,
            path,
          ),
          403,
        );
      let result;
      if (payload.method === "initialize")
        result = {
          protocolVersion: "2025-06-18",
          serverInfo: { name: "meku-human-cloud", version: "1.0.0" },
          capabilities: { tools: {} },
        };
      else if (payload.method === "tools/list")
        result = { tools: [{ name: "meku_search_humans", inputSchema: { type: "object" } }] };
      else
        result =
          payload.params.name === "meku_search_humans"
            ? text(aggregate())
            : text("This API key permits aggregate human search only.", true);
      return json(edit({ jsonrpc: "2.0", id: payload.id, result }, payload, path));
    },
  };
}
const run = (f, extra = {}) =>
  verifySearchOnly({ endpoint, apiKey: key, intervalMs: 0, fetchImpl: f.fetchImpl, ...extra });

test("checks initialization, one-tool discovery, aggregate search, direct and REST denials without returning private values", async () => {
  const f = fixture();
  const report = await run(f);
  assert.equal(report.requests, 10);
  assert.equal(report.checks.length, 10);
  assert.deepEqual(report.aggregateCounts, {
    listed_humans: 2,
    online_humans: 1,
    matching_humans: 1,
  });
  assert.equal(report.independent_adoption_verified, false);
  assert.ok(!JSON.stringify(report).includes(key));
  assert.ok(!JSON.stringify(report).includes("Indonesia"));
  for (const { options } of f.calls) {
    assert.equal(options.headers.Authorization, `Bearer ${key}`);
    assert.equal(options.redirect, "error");
    assert.equal(options.credentials, "omit");
    assert.equal(options.cache, "no-store");
    assert.ok(options.signal instanceof AbortSignal);
  }
  const submission = f.calls.find(({ payload }) => payload?.params?.name === "meku_request_human");
  assert.equal(submission.payload.params.arguments.title, "");
  assert.match(digestCanonicalJson(report), /^[0-9a-f]{64}$/);
});

test("supports meku_exp1_ search-only keys, documented 8-field aggregate responses, and current read-only tool denial wording", async () => {
  const f = fixture((body, request) => {
    if (request?.params?.name === "meku_search_humans") {
      body.result = text(aggregate({ counts_complete: true, scanned_profile_limit: 500 }));
    } else if (request?.method === "tools/call") {
      body.result = text("This read-only key permits only meku_search_humans through MCP.", true);
    }
    return body;
  });
  const report = await run(f, { apiKey: exp1Key });
  assert.equal(report.requests, 10);
  assert.equal(report.checks.length, 10);
  assert.deepEqual(report.aggregateCounts, {
    listed_humans: 2,
    online_humans: 1,
    matching_humans: 1,
  });
  assert.ok(!JSON.stringify(report).includes(exp1Key));
});

for (const phase of ["expired", "revoked"])
  test(`${phase} requires the correct server reason on MCP and all REST routes`, async () => {
    const methods = [];
    const routes = [];
    const report = await run(
      {
        fetchImpl: async (url, options) => {
          if (new URL(url).pathname.startsWith("/api/public/agent/")) {
            routes.push(options.method);
            return json(
              { error: phase === "expired" ? "API key has expired." : "API key has been revoked." },
              401,
            );
          }
          const body = JSON.parse(options.body);
          methods.push(body.method);
          return json(
            {
              jsonrpc: "2.0",
              id: null,
              error: {
                code: -32001,
                message: phase === "expired" ? "API key has expired." : "API key has been revoked.",
              },
            },
            401,
            { "www-authenticate": 'Bearer realm="meku-mcp"' },
          );
        },
      },
      { phase },
    );
    assert.deepEqual(methods, ["initialize", "tools/list", "tools/call"]);
    assert.deepEqual(routes, ["GET", "GET", "POST"]);
    assert.equal(report.requests, 6);
    assert.equal(report.checks.length, 6);
  });

for (const phase of ["expired", "revoked"])
  for (const [label, response] of [
    ["success", () => json({ requests: [] })],
    [
      "scope-only denial",
      () => json({ error: "This API key does not permit request access." }, 403),
    ],
    ["invalid-key denial", () => json({ error: "Invalid API key." }, 401)],
  ])
    test(`${phase} cannot pass with a REST ${label}`, async () => {
      await assert.rejects(
        run(
          {
            fetchImpl: async (url) =>
              new URL(url).pathname.startsWith("/api/public/agent/")
                ? response()
                : json(
                    {
                      jsonrpc: "2.0",
                      id: null,
                      error: {
                        code: -32001,
                        message:
                          phase === "expired"
                            ? "API key has expired."
                            : "API key has been revoked.",
                      },
                    },
                    401,
                    { "www-authenticate": "Bearer" },
                  ),
          },
          { phase },
        ),
        /missing-rest-auth-denial/,
      );
    });

test("a random invalid key is not expiry evidence", async () => {
  await assert.rejects(
    run(
      {
        fetchImpl: async () =>
          json(
            { jsonrpc: "2.0", id: null, error: { code: -32001, message: "Invalid API key." } },
            401,
            { "www-authenticate": "Bearer" },
          ),
      },
      { phase: "expired" },
    ),
    /wrong-auth-denial-reason/,
  );
});

test("rejects spoofed WWW-Authenticate scheme prefix", async () => {
  await assert.rejects(
    run(
      {
        fetchImpl: async () =>
          json(
            { jsonrpc: "2.0", id: null, error: { code: -32001, message: "API key has expired." } },
            401,
            { "www-authenticate": "BearerEvil" },
          ),
      },
      { phase: "expired" },
    ),
    /credential-not-denied/,
  );
});

test("stops before any tool calls if an overprivileged key or extra tool is discovered", async () => {
  const f = fixture((body, request) => {
    if (request?.method === "tools/list") body.result.tools.push({ name: "meku_request_human" });
    return body;
  });
  await assert.rejects(run(f), /credential-not-search-only-stop/);
  assert.equal(f.calls.filter(({ payload }) => payload?.method === "tools/call").length, 0);
});

for (const field of ["email", "region", "human_id", "profiles", "contact", "wallet", "api_key"])
  test(`rejects private or unexpected search field: ${field}`, async () => {
    const f = fixture((body, request) => {
      if (request?.params?.name === "meku_search_humans")
        body.result = text({ ...aggregate(), [field]: "private synthetic value" });
      return body;
    });
    await assert.rejects(run(f), /private-or-unexpected-search-fields/);
    assert.equal(f.calls.length, 4);
  });

for (const patch of [
  { matching_humans: 3 },
  { listed_humans: -1 },
  { online_humans: 501 },
  { counts_complete: "true" },
  { scanned_profile_limit: 0 },
  { scanned_profile_limit: 1 },
  { scanned_profile_limit: 501 },
  { scanned_profile_limit: 1.5 },
  { countries: ["person@example.test"] },
  { countries: ["meku_private"] },
  { countries: ["Indonesia", "Indonesia"] },
  { countries: ["   "] },
  { countries: ["Indo\u202enesia"] },
  { matched_skills: ["private name"] },
  { note: "private name" },
])
  test(`rejects malformed aggregate values: ${Object.keys(patch)[0]} ${JSON.stringify(patch)}`, async () => {
    const f = fixture((body, request) => {
      if (request?.params?.name === "meku_search_humans")
        body.result = text({ ...aggregate(), ...patch });
      return body;
    });
    await assert.rejects(run(f));
  });

test("rejects prototype-pollution keys and excessive JSON nesting depth", async () => {
  await assert.rejects(
    run({
      fetchImpl: async () =>
        json('{"jsonrpc":"2.0","id":1,"result":{"__proto__":{"polluted":true}}}'),
    }),
    /unsafe-json-keys/,
  );

  let deep = '{"a":1}';
  for (let i = 0; i < 20; i += 1) deep = `{"n":${deep}}`;
  await assert.rejects(
    run({
      fetchImpl: async () => json(`{"jsonrpc":"2.0","id":1,"result":${deep}}`),
    }),
    /json-depth-exceeded/,
  );
});

test("a validation error is not proof of authorization denial", async () => {
  const f = fixture((body, request) => {
    if (request?.params?.name === "meku_request_human")
      body.result = text("Title must be at least 4 characters", true);
    return body;
  });
  await assert.rejects(run(f), /missing-tool-permission-denial/);
});

test("a generic REST 403 does not prove the scope restriction", async () => {
  const f = fixture((body, _request, path) =>
    path.includes("/agent/") ? { error: "unrelated forbidden" } : body,
  );
  await assert.rejects(run(f), /missing-rest-permission-denial/);
});

test("rejects a mismatched JSON-RPC ID", async () => {
  const f = fixture((body) => ({ ...body, id: 999 }));
  await assert.rejects(run(f), /invalid-rpc-result/);
});

test("rejects a different protocol", async () => {
  const f = fixture((body, request) => {
    if (request?.method === "initialize") body.result.protocolVersion = "unknown";
    return body;
  });
  await assert.rejects(run(f), /initialization-contract-mismatch/);
});

for (const badEndpoint of [
  undefined,
  "https://user:secret@example.test/api/public/mcp",
  "https://example.test/api/public/mcp?key=secret",
  "https://example.test/api/public/mcp#secret",
  "http://example.test/api/public/mcp",
  "https://example.test/other",
  "https://example.test\\api\\public\\mcp",
])
  test(`rejects missing or unsafe endpoint before network: ${String(badEndpoint)}`, async () => {
    const f = fixture();
    await assert.rejects(run(f, { endpoint: badEndpoint, allowRemote: true }));
    assert.equal(f.calls.length, 0);
  });

test("requires explicit remote approval and a safe interval", async () => {
  const f = fixture();
  await assert.rejects(
    run(f, { endpoint: "https://example.test/api/public/mcp" }),
    /remote-approval-required/,
  );
  await assert.rejects(
    run(f, { endpoint: "https://example.test/api/public/mcp", allowRemote: true }),
    /unsafe-request-interval/,
  );
  assert.equal(f.calls.length, 0);
});

for (const productionEndpoint of [
  "https://meku.farm/api/public/mcp",
  "https://www.meku.farm/api/public/mcp",
  "https://api.meku.farm/api/public/mcp",
  "https://MEKU.FARM:443/api/public/mcp",
  "https://meku.farm./api/public/mcp",
  "https://%6deku.farm/api/public/mcp",
])
  test(`rejects the known production endpoint even with remote approval: ${productionEndpoint}`, async () => {
    let calls = 0;
    await assert.rejects(
      run(
        {
          fetchImpl: async () => {
            calls += 1;
            throw new Error("No request permitted");
          },
        },
        { endpoint: productionEndpoint, allowRemote: true, intervalMs: 13000 },
      ),
      /production-endpoint-denied/,
    );
    assert.equal(calls, 0);
  });

test("rejects a percent-encoded credential in the normalized URL before sending it", async () => {
  let calls = 0;
  const hostname = [...key].map((letter) => "%" + letter.charCodeAt(0).toString(16)).join("");
  await assert.rejects(
    verifySearchOnly({
      endpoint: `https://${hostname}/api/public/mcp`,
      apiKey: key,
      allowRemote: true,
      fetchImpl: async () => {
        calls += 1;
        throw new Error("No request permitted");
      },
    }),
    /unsafe-endpoint/,
  );
  assert.equal(calls, 0);
});

test("never exposes a raw network exception", async () => {
  await assert.rejects(
    run({
      fetchImpl: async () => {
        throw new Error(key);
      },
    }),
    (error) => error.message === "network-or-redirect-failure",
  );
});

test("stops on rate limiting without retries", async () => {
  let calls = 0;
  await assert.rejects(
    run({
      fetchImpl: async () => {
        calls += 1;
        return json({ secret: key }, 429);
      },
    }),
    /rate-limited-stop-no-retry/,
  );
  assert.equal(calls, 1);
});

test("rejects redirects, including a redirected error response", async () => {
  const response = json({ secret: key }, 401);
  Object.defineProperty(response, "redirected", { value: true });
  await assert.rejects(run({ fetchImpl: async () => response }), /redirect-denied/);
});

test("rejects missing or spoofed cache protection", async () => {
  await assert.rejects(
    run({ fetchImpl: async () => json({}, 200, { "cache-control": "public" }) }),
    /cache-protection-missing/,
  );
  await assert.rejects(
    run({ fetchImpl: async () => json({}, 200, { "cache-control": "no-store-fake" }) }),
    /cache-protection-missing/,
  );
  const f = fixture();
  let seen = 0;
  await assert.rejects(
    run({
      fetchImpl: async (url, options) => {
        seen += 1;
        if (seen === 2) {
          return new Response(null, { status: 202, headers: { "cache-control": "no-store-fake" } });
        }
        return f.fetchImpl(url, options);
      },
    }),
    /notification-failed/,
  );
});

test("bounds streamed response bodies and cancels excessive data", async () => {
  let cancelled = false;
  const response = new Response(
    new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(65537));
      },
      cancel() {
        cancelled = true;
      },
    }),
    { headers: { "content-type": "application/json", "cache-control": "no-store" } },
  );
  await assert.rejects(run({ fetchImpl: async () => response }), /response-too-large/);
  assert.equal(cancelled, true);
});

for (const badLength of ["1000000", "-1", "", "12.5", "0x10"])
  test(`bounds responses before reading an invalid or excessive Content-Length: ${JSON.stringify(badLength)}`, async () => {
    await assert.rejects(
      run({ fetchImpl: async () => json({}, 200, { "content-length": badLength }) }),
      /response-too-large/,
    );
  });

test("does not print keys supplied in a malformed URL or CLI argument", () => {
  const scriptPath = fileURLToPath(new URL("./mcp-search-only-verify.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [scriptPath, `--unknown=${key}`], {
    env: { ...process.env, MEKU_API_KEY: key, MEKU_MCP_URL: "https://" + key },
    encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.ok(!result.stdout.includes(key));
  assert.ok(!result.stderr.includes(key));
  assert.match(result.stderr, /invalid-cli-arguments/);
});

test("canonicalize and digestCanonicalJson enforce safe RFC 8785 subset", () => {
  assert.equal(
    canonicalize({ b: 1, a: [true, null, "x"], c: { z: "é", y: -3 } }),
    '{"a":[true,null,"x"],"b":1,"c":{"y":-3,"z":"é"}}',
  );
  assert.equal(
    digestCanonicalJson({ pow: "meku.pow/1", seq: 0 }),
    sha256Hex('{"pow":"meku.pow/1","seq":0}'),
  );
  assert.throws(() => canonicalize({ x: 1.5 }), /safe integers/);
  assert.throws(() => canonicalize("\ud800"), /well-formed/);
  assert.throws(() => canonicalize(new Date(0)), /plain objects/);
});

test("first-contact simulation fixture is strictly non-financial, simulation-only, and hashable", () => {
  const fixturePath = fileURLToPath(
    new URL("../../evidence/first-contact-simulation.json", import.meta.url),
  );
  const raw = readFileSync(fixturePath, "utf8");
  const sim = JSON.parse(raw);

  assert.equal(sim.mode, "SIMULATION ONLY");
  assert.equal(sim.status, "completed_in_simulation");
  assert.equal(sim.paymentStatus, "not_simulated");
  assert.equal(sim.noNetwork, true);
  assert.equal(sim.noRealRequest, true);
  assert.equal(sim.noRealHuman, true);
  assert.equal(sim.noProof, true);
  assert.equal(sim.noPayment, true);
  assert.equal(sim.events.length, 12);
  assert.ok(sim.simulatedToolTrace.every((item) => item.called === false && item.simulated === true));
  assert.ok(sim.events.every((event) => !/payment/i.test(event.step)));
  assert.doesNotMatch(
    raw,
    /transactionSignature|SIMULATED_SUCCESS_NOT_PAID|actualTransfer|simulated_payment_result/i,
  );
  assert.match(digestCanonicalJson(sim), /^[0-9a-f]{64}$/);
});
