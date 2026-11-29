// Offline Wave 4 parity test suite:
//   1. Binary PNG/JPEG inspection parity between demos/pow-001-pilot-worker/worker.js
//      and tools/pow/clean-image-core.mjs + tools/pow/lib.mjs.
//   2. MCP Registry & Human Cloud Simulator parity between worker.js,
//      registry/server.json, and examples/human-cloud-simulator/simulate.mjs.
//   3. Linear-time O(N) canonicalization & audit latency guard.
// Zero external dependencies, zero network calls, zero secrets.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import * as workerMod from "../../demos/pow-001-pilot-worker/worker.js";
import * as cleanImageCore from "../../tools/pow/clean-image-core.mjs";
import { makeIcc, makeJpeg, makePng, pngChunk, tiffWithGps } from "../../tools/pow/synthetic.mjs";
import { runSimulation } from "../human-cloud-simulator/simulate.mjs";

const REGISTRY_PATH = new URL("../../registry/server.json", import.meta.url);

test("W4-15 parity: worker.js crc32, isPng, isJpeg, pngChunkTypes, and describeHiddenData match tools/pow/clean-image-core.mjs", () => {
  const cleanPng = new Uint8Array(makePng(16, 16));
  const dirtyPng = cleanImageCore.withPngChunks(cleanPng, [
    ...cleanImageCore.testPngMetadata(),
    cleanImageCore.makePngChunk("iCCP", Buffer.concat([Buffer.from("sRGB\0\0", "latin1"), makeIcc().subarray(0, 24)])),
    cleanImageCore.makePngChunk("pHYs", new Uint8Array(9)),
    cleanImageCore.makePngChunk("abCd", new Uint8Array([1])),
  ]);
  const trailingPng = Buffer.concat([Buffer.from(dirtyPng), Buffer.from("extra")]);
  const cleanJpeg = new Uint8Array(makeJpeg({ width: 32, height: 24 }));
  const dirtyJpeg = cleanImageCore.withJpegSegments(cleanJpeg, [
    ...cleanImageCore.testJpegMetadata(),
    [0xe2, cleanImageCore.joinBytes([cleanImageCore.asciiBytes("ICC_PROFILE\0\x01\x01"), new Uint8Array(makeIcc().subarray(0, 24))])],
  ]);
  const trailingJpeg = Buffer.concat([Buffer.from(dirtyJpeg), Buffer.from([0xff, 0xd8])]);

  const samples = [
    ["clean PNG", cleanPng],
    ["dirty PNG", dirtyPng],
    ["trailing PNG", new Uint8Array(trailingPng)],
    ["clean JPEG", cleanJpeg],
    ["dirty JPEG", dirtyJpeg],
    ["trailing JPEG", new Uint8Array(trailingJpeg)],
    ["truncated JPEG", cleanJpeg.subarray(0, 12)],
    ["HEIC header", new Uint8Array(Buffer.from("\0\0\0\x18ftypheic", "latin1"))],
    ["GIF header", new Uint8Array(Buffer.from("GIF89a", "latin1"))],
    ["WebP header", new Uint8Array(Buffer.from("RIFF\x00\x00\x00\x00WEBP", "latin1"))],
  ];

  for (const [label, bytes] of samples) {
    assert.equal(workerMod.crc32(bytes), cleanImageCore.crc32(bytes), `${label}: crc32`);
    assert.equal(workerMod.isPng(bytes), cleanImageCore.isPng(bytes), `${label}: isPng`);
    assert.equal(workerMod.isJpeg(bytes), cleanImageCore.isJpeg(bytes), `${label}: isJpeg`);
    assert.deepEqual(
      workerMod.describeHiddenData(bytes),
      cleanImageCore.describeHiddenData(bytes),
      `${label}: describeHiddenData`,
    );
    if (cleanImageCore.isPng(bytes)) {
      assert.deepEqual(
        workerMod.pngChunkTypes(bytes),
        cleanImageCore.pngChunkTypes(bytes),
        `${label}: pngChunkTypes`,
      );
    }
  }

  // Cleaned output of clean-image-core pngEssentialChunks passes workerMod.auditImageBytes cleanly
  const recleaned = cleanImageCore.pngEssentialChunks(dirtyPng);
  const auditClean = workerMod.auditImageBytes(recleaned);
  assert.equal(auditClean.clean, true);
  assert.equal(auditClean.code, "EVIDENCE_IMAGE_CLEAN");
  assert.equal(auditClean.format, "png");

  // GPS IFD tag (0x8825) detected on both PNG eXIf and JPEG APP1 EXIF
  assert.equal(workerMod.tiffHasGps(new Uint8Array(tiffWithGps())), true);
  const pngWithGps = new Uint8Array(makePng(8, 8, [pngChunk("eXIf", tiffWithGps())]));
  const auditGps = workerMod.auditImageBytes(pngWithGps);
  assert.equal(auditGps.clean, false);
  assert.equal(auditGps.gpsDetected, true);
  assert.ok(auditGps.forbiddenMarkers.includes("eXIf:GPS"));
});

test("W4-16 parity: worker.js MCP_REGISTRY_BASELINE matches registry/server.json and examples/human-cloud-simulator/simulate.mjs", () => {
  const registry = JSON.parse(readFileSync(REGISTRY_PATH, "utf8"));
  const sim = runSimulation({ scenario: "storefront_hours" });

  assert.equal(workerMod.MCP_REGISTRY_BASELINE.registryName, registry.name);
  assert.equal(workerMod.MCP_REGISTRY_BASELINE.registryTitle, registry.title);
  assert.equal(workerMod.MCP_REGISTRY_BASELINE.registryVersion, registry.version);
  assert.equal(workerMod.MCP_REGISTRY_BASELINE.websiteUrl, registry.websiteUrl);
  assert.equal(workerMod.MCP_REGISTRY_BASELINE.remoteType, registry.remotes[0].type);
  assert.equal(workerMod.MCP_REGISTRY_BASELINE.remoteUrl, registry.remotes[0].url);
  assert.equal(workerMod.MCP_REGISTRY_BASELINE.remoteUrl, workerMod.MCP_ENDPOINT);

  assert.equal(workerMod.MCP_REGISTRY_BASELINE.paymentStatus, sim.paymentStatus);
  assert.equal(sim.paymentStatus, "not_simulated");
  assert.deepEqual([...workerMod.MCP_REGISTRY_BASELINE.simulatorTools], [...sim.availableMcpTools]);
  assert.ok(sim.availableMcpTools.includes(workerMod.MCP_REGISTRY_BASELINE.requiredReadOnlyTool));
});

test("Wave 4 linear-time O(N) canonicalization & base64 validation resist adversarial inputs without quadratic slowdown", () => {
  const adversarial = `${"R\u200be\u0301a\u3164l\uffa0i\u115ft\u1160y ".repeat(1000)}Engine`;
  const start = performance.now();
  const canon = workerMod.canonicalizeForPolicy(adversarial);
  const elapsedMs = performance.now() - start;
  assert.ok(canon.includes("Reality Engine"));
  assert.ok(elapsedMs < 250, `expected linear-time canonicalization (<250ms), took ${elapsedMs.toFixed(2)}ms`);

  const maxBytes = new Uint8Array(workerMod.MAX_AUDIT_IMAGE_BYTES);
  const maxB64 = Buffer.from(maxBytes).toString("base64");
  const t0 = performance.now();
  const decoded = workerMod.decodeStrictBase64(maxB64, workerMod.MAX_AUDIT_IMAGE_BYTES);
  const decodeMs = performance.now() - t0;
  assert.equal(decoded.ok, true);
  assert.equal(decoded.bytes.byteLength, workerMod.MAX_AUDIT_IMAGE_BYTES);
  assert.ok(decodeMs < 250, `expected linear-time base64 decode (<250ms), took ${decodeMs.toFixed(2)}ms`);
});
