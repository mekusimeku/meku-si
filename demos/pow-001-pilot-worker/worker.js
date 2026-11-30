// MEKU SI · POW-001 Isolated Zero-POCKET Cloudflare Worker Pilot & Verifier
// Pure ES module using Web Crypto (crypto.subtle) SHA-256 only.
// Zero npm dependencies, zero Node builtins, zero storage bindings, zero wallets, zero POCKET.
// Optional read-only Cloudflare Service Binding (A2UI_SERVICE -> meku-human-override-a2ui) for Edge B4.
// Protocol parity: meku.pow/1 (tools/pow/lib.mjs, tools/pow/verify.mjs).

export const PROTOCOL = "meku.pow/1";
export const VERIFIER_VERSION = "meku.pow-verify/3";
export const SERVICE_NAME = "meku-pow-001-pilot";
export const SOURCE_REPO = "mekusimeku/meku-si";
export const MODE = "ISOLATED_PILOT_VERIFIER";
export const MCP_ENDPOINT = "https://meku.farm/api/public/mcp";
export const VARIANT = "operator-relayed";
export const TASK_KIND = "fresh-code-photo";
export const CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const CODE_LENGTH = 8;
export const OBJECTS = Object.freeze([
  "SPOON",
  "CUP",
  "PLATE",
  "BOWL",
  "SOCK",
  "TOWEL",
  "PEN",
  "SHOE",
]);
export const EVIDENCE_HOURS_AFTER_REVEAL = 48;
export const CYCLE_HOURS = 168;
export const BUDGET_TEXT = "None - unpaid pilot, no payment of any kind";
export const MAX_BODY_BYTES = 16384;
export const MAX_EDGE_BODY_BYTES = 4096;
export const MAX_AUDIT_IMAGE_BYTES = 16384;
export const MAX_IMAGE_AUDIT_BODY_BYTES = 24576;
export const MAX_MARS_ADVERSARIAL_UPSTREAM_BYTES = 32768;
export const MAX_BUNDLE_SIM_BODY_BYTES = 16384;
export const MAX_MARS_POW_PACKET_UPSTREAM_BYTES = 16384;
export const MAX_MARS_FIXTURE_UPSTREAM_BYTES = 16384;
export const MAX_MARS_DECISION_MATRIX_UPSTREAM_BYTES = 16384;
export const MAX_MCP_READONLY_SMOKE_UPSTREAM_BYTES = 32768;
export const MAX_MARS_CROSS_PARITY_UPSTREAM_BYTES = 32768;
export const MAX_W9_IMAGE_AUDIT_BODY_BYTES = 24576;
export const MAX_W9_IMAGE_BASE64_CHARS = 24576;
export const MAX_W9_IMAGE_DECODED_BYTES = 18432;
export const MAX_W9_MARS_CONTRACT_UPSTREAM_BYTES = 16384;
export const MAX_W9_A2UI_DISCOVERY_UPSTREAM_BYTES = 16384;
export const MAX_W10_IMAGE_BODY_BYTES = 98304;
export const MAX_W10_IMAGE_BASE64_CHARS = 87384;
export const MAX_W10_IMAGE_DECODED_BYTES = 65536;
export const MAX_W10_PNG_CHUNKS = 256;
export const MAX_W10_JPEG_SEGMENTS = 256;
export const MAX_W10_PNG_INFLATED_BYTES = 1048576;
export const MAX_W10_UPSTREAM_BYTES = 16384;
export const MAX_W10_EXPORT_BODY_BYTES = 8192;
export const MAX_EVIDENCE_BYTES = 10 * 1024 * 1024;
export const MIN_EVIDENCE_SHORT_SIDE = 240;
export const UPSTREAM_TIMEOUT_MS = 5000;
export const MAX_JSON_DEPTH = 16;
export const MAX_RECORDS = 32;
export const MAX_IDEMPOTENCY_ENTRIES = 256;
export const IDEMPOTENCY_TTL_MS = 10 * 60 * 1000;

export const MCP_REGISTRY_BASELINE = Object.freeze({
  registryName: "farm.meku/human-cloud",
  registryTitle: "MEKU Human Cloud",
  registryVersion: "1.0.0",
  websiteUrl: "https://meku.farm",
  remoteType: "streamable-http",
  remoteUrl: "https://meku.farm/api/public/mcp",
  expectedServerName: "meku-human-cloud",
  expectedProtocolVersion: "2025-06-18",
  requiredReadOnlyTool: "meku_search_humans",
  allowedPublicReadOnlyTools: Object.freeze(["meku_search_humans", "meku_public_stats"]),
  simulatorTools: Object.freeze([
    "meku_search_humans",
    "meku_request_human",
    "meku_get_request_status",
  ]),
  paymentStatus: "not_simulated",
});

export const WAVE4_EDGES = Object.freeze({
  W4_15: Object.freeze({
    edgeId: "W4-15",
    edge: "POW_CLEAN_IMAGE -> POW_001",
    producer: "POW_CLEAN_IMAGE",
    consumer: "POW_001",
    route: "/api/edges/audit-evidence-image",
    contract: "meku.pow-clean-image-audit.v1",
    transport: "local_binary_audit",
    maxBodyBytes: MAX_IMAGE_AUDIT_BODY_BYTES,
    maxImageBytes: MAX_AUDIT_IMAGE_BYTES,
  }),
  W4_16: Object.freeze({
    edgeId: "W4-16",
    edge: "MEKU_SI_MCP -> POW_001",
    producer: "MEKU_SI_MCP",
    consumer: "POW_001",
    route: "/api/edges/mcp-registry-parity",
    contract: "meku.mcp-registry-pow-parity.v1",
    upstreamUrl: "https://meku.farm/api/public/mcp",
    maxUpstreamBytes: 16384,
    expectedMime: "application/json",
  }),
});

export const WAVE6_EDGES = Object.freeze({
  W6_04: Object.freeze({
    edgeId: "W6-04",
    edge: "MARS_ADVERSARIAL -> POW_001",
    producer: "MARS_ADVERSARIAL",
    consumer: "POW_001",
    route: "/api/edges/mars-adversarial-pow-audit",
    contract: "meku.mars-adversarial-pow-audit.v1",
    upstreamUrl: "https://mars.meku.farm/contract/fixture-adversarial-seeds.json",
    maxUpstreamBytes: MAX_MARS_ADVERSARIAL_UPSTREAM_BYTES,
    expectedMime: "application/json",
    stopVerdict: "STOPPED_BY_HUMAN",
  }),
  W6_05: Object.freeze({
    edgeId: "W6-05",
    edge: "HUMAN_CLOUD_SIM + POW_BUNDLE_L01_H01 -> POW_001",
    producer: "HUMAN_CLOUD_SIM + POW_BUNDLE_L01_H01",
    consumer: "POW_001",
    route: "/api/edges/human-cloud-pow-bundle-verify",
    contract: "meku.human-cloud-pow-bundle.v1",
    transport: "local_bundle_verifier",
    maxBodyBytes: MAX_BUNDLE_SIM_BODY_BYTES,
    stopVerdict: "STOPPED_BY_HUMAN",
  }),
});

export const WAVE7_EDGES = Object.freeze({
  W7_01: Object.freeze({
    edgeId: "W7-01",
    edge: "MARS_POW_EVIDENCE_PACKET -> POW_001_PILOT",
    producer: "MARS_POW_EVIDENCE_PACKET",
    consumer: "POW_001_PILOT",
    route: "/api/edges/mars-pow-evidence-packet-verify",
    contract: "meku.mars-pow-evidence-verify.v1",
    packetUrl: "https://mars.meku.farm/contract/pow-evidence-packet.json",
    fixtureUrl: "https://mars.meku.farm/contract/fixture-seed-7.json",
    maxUpstreamBytes: MAX_MARS_POW_PACKET_UPSTREAM_BYTES,
    expectedFixtureBytes: 2111,
    expectedMime: "application/json",
    stopVerdict: "STOPPED_BY_HUMAN",
  }),
  W7_02: Object.freeze({
    edgeId: "W7-02",
    edge: "MARS_DECISION_MATRIX -> POW_001_PILOT",
    producer: "MARS_DECISION_MATRIX",
    consumer: "POW_001_PILOT",
    route: "/api/edges/mars-decision-matrix-safety-audit",
    contract: "meku.mars-decision-matrix-audit.v1",
    upstreamUrl: "https://mars.meku.farm/contract/decision-trace-matrix.json",
    maxUpstreamBytes: MAX_MARS_DECISION_MATRIX_UPSTREAM_BYTES,
    expectedMime: "application/json",
    stopVerdict: "STOPPED_BY_HUMAN",
  }),
});

export const MCP_READONLY_TOOL_ALLOWLIST = Object.freeze([
  "meku_search_humans",
  "meku_public_stats",
]);

export const WAVE8_EDGES = Object.freeze({
  W8_13: Object.freeze({
    edgeId: "W8-13",
    edge: "MCP_PUBLIC_READONLY_SMOKE + A2UI_HEALTHZ -> POW_001_PILOT",
    producer: "MCP_PUBLIC_READONLY_SMOKE + A2UI_HEALTHZ",
    consumer: "POW_001_PILOT",
    route: "/api/edges/mcp-public-readonly-smoke-audit",
    contract: "meku.mcp-public-readonly-smoke-audit.v1",
    seekCapabilitiesUrl: "https://meku.farm/api/public/seek-capabilities",
    a2uiHealthzUrl: "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz",
    maxUpstreamBytes: MAX_MCP_READONLY_SMOKE_UPSTREAM_BYTES,
    expectedMime: "application/json",
    redirectMode: "manual",
    stopVerdict: "STOPPED_BY_HUMAN",
  }),
  W8_14: Object.freeze({
    edgeId: "W8-14",
    edge: "MARS_CORE_SCHEDULE + MARS_POW_EVIDENCE -> POW_001_PILOT",
    producer: "MARS_CORE_SCHEDULE + MARS_POW_EVIDENCE",
    consumer: "POW_001_PILOT",
    route: "/api/edges/mars-cross-contract-parity",
    contract: "meku.mars-cross-contract-parity.v1",
    coreScheduleUrl: "https://mars.meku.farm/contract/core-schedule-packet.json",
    powEvidenceUrl: "https://mars.meku.farm/contract/pow-evidence-packet.json",
    maxUpstreamBytes: MAX_MARS_CROSS_PARITY_UPSTREAM_BYTES,
    expectedSeed: 7,
    expectedMime: "application/json",
    redirectMode: "manual",
    stopVerdict: "STOPPED_BY_HUMAN",
  }),
});

export const WAVE9_EDGES = Object.freeze({
  W9_15: Object.freeze({
    edgeId: "W9-15",
    edge: "POW_IMAGE_SCANNER + MARS_MYCELIUM_SPORE + A2UI_DISCOVERY -> POW_001_PILOT",
    producer: "POW_IMAGE_SCANNER + MARS_MYCELIUM_SPORE + A2UI_DISCOVERY",
    consumer: "POW_001_PILOT",
    route: "/api/edges/pow-image-metadata-and-synthetic-audit",
    contract: "meku.pow-image-metadata-and-synthetic-audit.v1",
    a2uiDiscoveryUrl: "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json",
    marsMyceliumSporeUrl: "https://mars.meku.farm/contract/mycelium-spore-packet.json",
    maxBodyBytes: MAX_W9_IMAGE_AUDIT_BODY_BYTES,
    maxImageBase64Chars: MAX_W9_IMAGE_BASE64_CHARS,
    maxImageDecodedBytes: MAX_W9_IMAGE_DECODED_BYTES,
    maxUpstreamBytes: MAX_W9_MARS_CONTRACT_UPSTREAM_BYTES,
    expectedMime: "application/json",
    redirectMode: "manual",
    stopVerdict: "STOPPED_BY_HUMAN",
  }),
  W9_16: Object.freeze({
    edgeId: "W9-16",
    edge: "MCP_AUTH_WORDING + MARS_NEURA_CALIBRATION + A2UI_DISCOVERY -> POW_001_PILOT",
    producer: "MCP_AUTH_WORDING + MARS_NEURA_CALIBRATION + A2UI_DISCOVERY",
    consumer: "POW_001_PILOT",
    route: "/api/edges/mcp-auth-wording-and-mars-calibration-parity",
    contract: "meku.mcp-auth-wording-and-mars-calibration-parity.v1",
    marsNeuraCalibrationUrl: "https://mars.meku.farm/contract/neura-calibration-bundle.json",
    a2uiDiscoveryUrl: "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json",
    maxBodyBytes: MAX_EDGE_BODY_BYTES,
    maxUpstreamBytes: MAX_W9_MARS_CONTRACT_UPSTREAM_BYTES,
    expectedMime: "application/json",
    redirectMode: "manual",
    stopVerdict: "STOPPED_BY_HUMAN",
  }),
});

export const WAVE10_EDGES = Object.freeze({
  W10_15: Object.freeze({
    edgeId: "W10-15",
    edge: "POW_PNG_SCRUBBER + MARS_BLACKOUT_REPLAY + A2UI_DISCOVERY -> POW_001_PILOT",
    producer: "POW_PNG_SCRUBBER + MARS_BLACKOUT_REPLAY + A2UI_DISCOVERY",
    consumer: "POW_001_PILOT",
    route: "/api/edges/pow-png-scrubber-and-pixel-proof",
    contract: "meku.pow-png-scrubber-and-pixel-proof.v1",
    marsBlackoutReplayUrl: "https://mars.meku.farm/contract/blackout-replay-packet.json",
    a2uiDiscoveryUrl: "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json",
    maxBodyBytes: MAX_W10_IMAGE_BODY_BYTES,
    maxImageBase64Chars: MAX_W10_IMAGE_BASE64_CHARS,
    maxImageDecodedBytes: MAX_W10_IMAGE_DECODED_BYTES,
    maxPngChunks: MAX_W10_PNG_CHUNKS,
    maxInflatedBytes: MAX_W10_PNG_INFLATED_BYTES,
    maxUpstreamBytes: MAX_W10_UPSTREAM_BYTES,
    expectedMime: "application/json",
    redirectMode: "manual",
    stopStatus: 409,
    consentStatus: 422,
    ruleZeroStatus: 422,
    stopVerdict: "STOPPED_BY_HUMAN",
  }),
  W10_16: Object.freeze({
    edgeId: "W10-16",
    edge: "MCP_SEARCH_TREE + POW_EXPORT_GUARD + MARS_HUMAN_INTENT + A2UI_HEALTHZ -> POW_001_PILOT",
    producer: "MCP_SEARCH_TREE + POW_EXPORT_GUARD + MARS_HUMAN_INTENT + A2UI_HEALTHZ",
    consumer: "POW_001_PILOT",
    route: "/api/edges/mcp-search-tree-and-pow-export-guard",
    contract: "meku.mcp-search-tree-and-pow-export-guard.v1",
    marsHumanIntentUrl: "https://mars.meku.farm/contract/human-intent-recommendation-packet.json",
    a2uiHealthzUrl: "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz",
    maxBodyBytes: MAX_W10_EXPORT_BODY_BYTES,
    maxUpstreamBytes: MAX_W10_UPSTREAM_BYTES,
    expectedMime: "application/json",
    redirectMode: "manual",
    stopStatus: 409,
    consentStatus: 422,
    ruleZeroStatus: 422,
    stopVerdict: "STOPPED_BY_HUMAN",
  }),
});

export const WAVE11_EDGES = Object.freeze({
  W11_15: Object.freeze({
    edgeId: "W11-15",
    edge: "POW_LEDGER_BUILDER_33_CHECKS + MARS_COLONY_CONSERVATION + A2UI_DISCOVERY -> POW_001_PILOT",
    producer: "POW_LEDGER_BUILDER_33_CHECKS + MARS_COLONY_CONSERVATION + A2UI_DISCOVERY",
    consumer: "POW_001_PILOT",
    route: "/api/edges/pow-ledger-record-builder-and-33-check-verifier",
    contract: "meku.pow-ledger-record-builder-and-33-check-verifier.v1",
    marsColonyConservationUrl: "https://mars.meku.farm/contract/colony-resource-conservation-packet.json",
    a2uiDiscoveryUrl: "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json",
    maxBodyBytes: MAX_BUNDLE_SIM_BODY_BYTES,
    maxUpstreamBytes: MAX_W9_MARS_CONTRACT_UPSTREAM_BYTES,
    expectedMime: "application/json",
    redirectMode: "manual",
    stopStatus: 409,
    consentStatus: 422,
    ruleZeroStatus: 422,
    stopVerdict: "STOPPED_BY_HUMAN",
  }),
  W11_16: Object.freeze({
    edgeId: "W11-16",
    edge: "POW_MCP_CONTRACT_SIMULATOR + KEY_CLASSIFIER + MARS_SEED_ROBUSTNESS + A2UI_HEALTHZ -> POW_001_PILOT",
    producer: "POW_MCP_CONTRACT_SIMULATOR + KEY_CLASSIFIER + MARS_SEED_ROBUSTNESS + A2UI_HEALTHZ",
    consumer: "POW_001_PILOT",
    route: "/api/edges/pow-mcp-contract-simulator-and-key-classifier",
    contract: "meku.pow-mcp-contract-simulator-and-key-classifier.v1",
    marsSeedRobustnessUrl: "https://mars.meku.farm/contract/seed-robustness-invariants-packet.json",
    a2uiHealthzUrl: "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz",
    maxBodyBytes: MAX_EDGE_BODY_BYTES,
    maxUpstreamBytes: MAX_W9_MARS_CONTRACT_UPSTREAM_BYTES,
    expectedMime: "application/json",
    redirectMode: "manual",
    stopStatus: 409,
    consentStatus: 422,
    ruleZeroStatus: 422,
    stopVerdict: "STOPPED_BY_HUMAN",
  }),
});

export const HUMAN_CLOUD_SIM_SCENARIOS = Object.freeze({
  storefront_hours: Object.freeze({
    title: "Read public storefront hours",
    task: "Transcribe the hours on a public-facing storefront sign.",
    skills: Object.freeze(["local observation", "transcription"]),
    boundaries: Object.freeze([
      "Stay in a public area; do not enter the property.",
      "Do not photograph people, vehicle plates, or private information.",
      "The person may decline without giving a reason.",
    ]),
  }),
  public_entrance: Object.freeze({
    title: "Describe a public venue entrance",
    task: "Report visible entrance features from an area open to the public.",
    skills: Object.freeze(["local observation", "accessibility description"]),
    boundaries: Object.freeze([
      "Report visible facts only; do not make a legal accessibility judgment.",
      "Do not enter restricted areas or approach visitors.",
      "Do not photograph people or private information.",
    ]),
  }),
  shelf_count: Object.freeze({
    title: "Count a shelf item with store permission",
    task: "Count one named item on one shelf at a store that has agreed to the visit.",
    skills: Object.freeze(["counting", "local observation"]),
    boundaries: Object.freeze([
      "Only visit with clear store permission.",
      "Do not move stock, buy anything, or photograph customers or staff.",
      "The person may decline without giving a reason.",
    ]),
  }),
});

export const HUMAN_CLOUD_POW_CHECK_IDS = Object.freeze([
  "L01",
  "L02",
  "L03",
  "L04",
  "L05",
  "L06",
  "L07",
  "R01",
  "R02",
  "R03",
  "R04",
  "Q01",
  "Q02",
  "Q03",
  "Q04",
  "Q05",
  "Q06",
  "Q07",
  "H01",
]);

export const CROSS_SERVICE_EDGES = Object.freeze({
  B1: Object.freeze({
    edgeId: "B1",
    edge: "HUMAN_CLOUD_SEEK -> POW_001",
    producer: "HUMAN_CLOUD_SEEK",
    consumer: "POW_001",
    route: "/api/edges/seek-matched-request",
    contract: "meku.seek-to-pow-request.v1",
    upstreamUrl: "https://meku.farm/api/public/seek-capabilities",
    maxUpstreamBytes: 16384,
    expectedMime: "application/json",
  }),
  B2: Object.freeze({
    edgeId: "B2",
    edge: "MARS -> POW_001",
    producer: "MARS",
    consumer: "POW_001",
    route: "/api/edges/verify-mars-evidence",
    contract: "meku.mars-to-pow-verification.v1",
    upstreamUrl: "https://mars.meku.farm/contract/fixture-seed-7.json",
    maxUpstreamBytes: 16384,
    expectedMime: "application/json",
  }),
  B3: Object.freeze({
    edgeId: "B3",
    edge: "CORE_STATIC_LAB -> POW_001",
    producer: "CORE_STATIC_LAB",
    consumer: "POW_001",
    route: "/api/edges/attest-core-static",
    contract: "meku.core-to-pow-attestation.v1",
    upstreamUrl: "https://core.meku.farm/",
    maxUpstreamBytes: 65536,
    expectedMime: "text/html",
  }),
  B4: Object.freeze({
    edgeId: "B4",
    edge: "A2UI_OVERRIDE -> POW_001",
    producer: "A2UI_OVERRIDE",
    consumer: "POW_001",
    route: "/api/edges/verify-a2ui-override",
    contract: "meku.a2ui-to-pow-override.v1",
    healthzUrl: "https://meku-human-override-a2ui.mekusi-team.workers.dev/healthz",
    discoveryUrl: "https://meku-human-override-a2ui.mekusi-team.workers.dev/.well-known/meku-discovery.json",
    maxUpstreamBytes: 16384,
    expectedMime: "application/json",
  }),
});

export const RECORD_ORDER = Object.freeze([
  "pilot_opened",
  "developer_ready",
  "request_submitted",
  "request_reviewed",
  "request_status_observed",
  "task_offered",
  "human_consent",
  "object_revealed",
  "evidence_submitted",
  "result_returned",
  "requester_decision",
  "pilot_closed",
]);

const RECORD_ROLES = Object.freeze({
  pilot_opened: Object.freeze(["operator"]),
  developer_ready: Object.freeze(["developer"]),
  request_submitted: Object.freeze(["developer"]),
  request_reviewed: Object.freeze(["operator"]),
  request_status_observed: Object.freeze(["developer"]),
  task_offered: Object.freeze(["operator"]),
  human_consent: Object.freeze(["human"]),
  object_revealed: Object.freeze(["developer"]),
  evidence_submitted: Object.freeze(["human"]),
  result_returned: Object.freeze(["operator"]),
  requester_decision: Object.freeze(["developer"]),
  pilot_closed: Object.freeze(["operator"]),
  stop: Object.freeze(["developer", "operator", "human"]),
});

const PAYMENT_REQUIRED_TYPES = new Set([
  "pilot_opened",
  "developer_ready",
  "request_submitted",
  "task_offered",
]);

const PRE_CONSENT_STAGES = new Set([
  "pilot_opened",
  "developer_ready",
  "request_submitted",
  "request_reviewed",
  "request_status_observed",
  "task_offered",
]);

const ALLOWED_STOP_AFTER_STAGES = new Set(RECORD_ORDER);
const VALID_STOP_ROLES = new Set(["human", "developer", "operator"]);

const PILOT_ID_RE = /^POW-(?:\d{3}|SYNTHETIC-[A-Z0-9-]{1,30})$/;
const SYNTHETIC_PILOT_ID_RE = /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/;
const SHA256_RE = /^[0-9a-f]{64}$/;
const OBJECT_SALT_RE = /^[0-9a-f]{32}$/;
const REQUEST_ID_RE = /^[0-9a-f-]{36}$/i;
const IDEMPOTENCY_KEY_RE = /^[A-Za-z0-9._:-]{1,80}$/;
const CODE_RE = /^[0-9A-HJKMNP-TV-Z]{8}$/;
const SUFFIX_RE = /^[0-9A-HJKMNP-TV-Z]{2}$/;
const UNSAFE_TEXT_RE = /[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
const MARKUP_TEXT_RE = /<!--|-->|```|~~~/;

const PROTOTYPE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
// Strictly O(N): NFKD decomposition -> strip format/combining/invisible/Hangul/Braille fillers -> NFKC -> post-strip.
const POLICY_STRIP_RE = /[\p{Cf}\p{Mn}\p{Me}\p{Mc}\u115F\u1160\u3164\uFFA0\u180E\u2800]+/gu;

export function canonicalizeForPolicy(text) {
  return String(text)
    .normalize("NFKD")
    .replace(POLICY_STRIP_RE, "")
    .normalize("NFKC")
    .replace(POLICY_STRIP_RE, "");
}

export function splitCamel(text) {
  return String(text)
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/(?<=[A-Z])([A-Z][a-z])/g, "_$1");
}

function isPrototypeKey(key) {
  return PROTOTYPE_KEYS.has(key) || PROTOTYPE_KEYS.has(canonicalizeForPolicy(key));
}

const FORBIDDEN_FINANCIAL_TOKENS = new Set([
  "pocket",
  "wallet",
  "wallets",
  "solana",
  "sol",
  "privy",
  "phantom",
  "usdc",
  "usdt",
  "payout",
  "payouts",
  "checkout",
  "entitlement",
  "entitlements",
  "x402",
  "settlement",
  "settle",
  "mint",
  "token",
  "tokens",
  "lamport",
  "lamports",
  "escrow",
  "bounty",
  "treasury",
  "payment",
  "payments",
  "price",
  "amount",
  "currency",
  "fee",
  "fees",
  "invoice",
  "stripe",
  "crypto",
  "tx",
  "txid",
  "txhash",
  "signer",
  "signature",
  "mnemonic",
  "seedphrase",
  "privatekey",
  "secretkey",
  "spl",
  "refund",
  "refunds",
  "realityengine",
]);

const FORBIDDEN_FINANCIAL_SUBSTRING_RE =
  /(?:private_?key|secret_?key|seed_?phrase|pocket|wallet|solana|privy|phantom|usdc|usdt|x402|payout|checkout|entitlements?|settlement|lamport|escrow|treasury|refund|payment|reality_?engine)/i;

const FORBIDDEN_FINANCIAL_KEY_STEMS = Object.freeze([
  "pocket",
  "wallet",
  "solana",
  "privy",
  "phantom",
  "usdc",
  "usdt",
  "x402",
  "payout",
  "checkout",
  "entitlement",
  "settlement",
  "lamport",
  "escrow",
  "treasury",
  "refund",
  "payment",
  "payments",
  "bounty",
  "crypto",
  "stripe",
  "invoice",
  "mnemonic",
  "seedphrase",
  "privatekey",
  "secretkey",
  "realityengine",
  "mint",
  "token",
]);

export function collapseSingleCharRuns(tokens) {
  const out = [];
  let i = 0;
  while (i < tokens.length) {
    if (tokens[i].length === 1 && i + 1 < tokens.length && tokens[i + 1].length === 1) {
      const parts = [tokens[i]];
      i += 1;
      while (i < tokens.length && tokens[i].length === 1) {
        parts.push(tokens[i]);
        i += 1;
      }
      out.push(parts.join(""));
    } else {
      out.push(tokens[i]);
      i += 1;
    }
  }
  return out;
}

function hasAsciiUpper(str) {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code >= 65 && code <= 90) return true;
  }
  return false;
}

export function normalizeKeyTokens(key) {
  const canon = canonicalizeForPolicy(key);
  const directLower = canon.toLowerCase();
  const directTokens = directLower.split(/[^a-z0-9]+/).filter(Boolean);
  const collapsed = directLower.replace(/[^a-z0-9]+/g, "");
  const tokenSet = new Set();
  for (let i = 0; i < directTokens.length; i += 1) tokenSet.add(directTokens[i]);
  const directRuns = collapseSingleCharRuns(directTokens);
  for (let i = 0; i < directRuns.length; i += 1) tokenSet.add(directRuns[i]);

  if (hasAsciiUpper(canon)) {
    const camelTokens = splitCamel(canon).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    for (let i = 0; i < camelTokens.length; i += 1) tokenSet.add(camelTokens[i]);
    const camelRuns = collapseSingleCharRuns(camelTokens);
    for (let i = 0; i < camelRuns.length; i += 1) tokenSet.add(camelRuns[i]);
    // Rejoin single-character camel-split fragments with their adjacent multi-char token so mixed-case
    // compound keys like "pAymentsEnabled", "eOnMode", "uRlTarget", "pAsswordHash" fail closed.
    for (let i = 0; i < camelTokens.length; i += 1) {
      if (camelTokens[i].length === 1) {
        if (i + 1 < camelTokens.length && camelTokens[i + 1].length > 1) {
          tokenSet.add(camelTokens[i] + camelTokens[i + 1]);
        }
        if (i > 0 && camelTokens[i - 1].length > 1) {
          tokenSet.add(camelTokens[i - 1] + camelTokens[i]);
        }
      }
    }
  }
  return { tokens: [...tokenSet], collapsed };
}

export function extractPolicyValueTokens(raw) {
  const canon = canonicalizeForPolicy(raw);
  const directLower = canon.toLowerCase();
  const directTokens = directLower.split(/[^a-z0-9]+/).filter(Boolean);
  const compact = directLower.replace(/[^a-z0-9]+/g, "");
  const tokenSet = new Set();
  for (let i = 0; i < directTokens.length; i += 1) tokenSet.add(directTokens[i]);
  const directRuns = collapseSingleCharRuns(directTokens);
  for (let i = 0; i < directRuns.length; i += 1) tokenSet.add(directRuns[i]);

  if (hasAsciiUpper(canon)) {
    const camelTokens = splitCamel(canon).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    for (let i = 0; i < camelTokens.length; i += 1) tokenSet.add(camelTokens[i]);
    const camelRuns = collapseSingleCharRuns(camelTokens);
    for (let i = 0; i < camelRuns.length; i += 1) tokenSet.add(camelRuns[i]);
    // Rejoin single-char camel fragments strictly within each original alphanumeric word so
    // mixed-case obfuscations like "hYdra", "liveEOn", "pAyments" fail closed with zero prose false positives.
    const rawWords = canon.split(/[^A-Za-z0-9]+/).filter(Boolean);
    for (let w = 0; w < rawWords.length; w += 1) {
      const word = rawWords[w];
      if (word.length < 2 || !hasAsciiUpper(word)) continue;
      const segCamel = splitCamel(word).toLowerCase().split("_").filter(Boolean);
      if (segCamel.length < 2) continue;
      for (let i = 0; i < segCamel.length; i += 1) {
        if (segCamel[i].length === 1) {
          if (i + 1 < segCamel.length && segCamel[i + 1].length > 1) {
            tokenSet.add(segCamel[i] + segCamel[i + 1]);
          }
          if (i > 0 && segCamel[i - 1].length > 1) {
            tokenSet.add(segCamel[i - 1] + segCamel[i]);
          }
        }
      }
    }
  }
  return { canon, tokens: [...tokenSet], compact };
}

const UTF8_ENCODER = new TextEncoder();

// Bounded per-isolate idempotency replay map (stores only plain data, never Request/Response handles).
const idempotencyStore = new Map();

export const isSyntheticPilot = (pilotId) =>
  typeof pilotId === "string" && pilotId.startsWith("POW-SYNTHETIC-");

export const isSha256 = (value) => typeof value === "string" && SHA256_RE.test(value);
export const isObjectSalt = (value) => typeof value === "string" && OBJECT_SALT_RE.test(value);
export const isValidCode = (code) => typeof code === "string" && CODE_RE.test(code);

/**
 * RFC 8785 (JCS) canonicalization matching tools/pow/lib.mjs exactly:
 * null, booleans, safe integers, well-formed Unicode strings, arrays, plain objects.
 */
export function canonicalize(value, depth = 0) {
  if (depth > 32) throw new Error("Maximum canonicalization depth exceeded.");
  if (value === null || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) throw new Error("Only safe integers are allowed in records.");
    return String(value);
  }
  if (typeof value === "string") {
    if (typeof value.isWellFormed === "function" && !value.isWellFormed()) {
      throw new Error("Strings must be well-formed Unicode.");
    }
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalize(item, depth + 1)).join(",")}]`;
  }
  if (typeof value === "object") {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      throw new Error("Only plain objects are allowed.");
    }
    // Default Array.prototype.sort compares UTF-16 code units, as RFC 8785 requires.
    const keys = Object.keys(value).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalize(value[key], depth + 1)}`).join(",")}}`;
  }
  throw new Error(`Unsupported value type: ${typeof value}`);
}

export async function sha256Hex(data) {
  const bytes =
    typeof data === "string"
      ? UTF8_ENCODER.encode(data)
      : data instanceof Uint8Array
        ? data
        : new Uint8Array(data);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const view = new Uint8Array(digest);
  let hex = "";
  for (let i = 0; i < view.length; i += 1) {
    hex += view[i].toString(16).padStart(2, "0");
  }
  return hex;
}

export async function recordHash(record) {
  return sha256Hex(canonicalize(record));
}

/**
 * Rolling ledger digest over records 0..n in seq order.
 * Exact parity with tools/pow/lib.mjs:
 * d = sha256("meku.pow/1|" + pilot_id); for each record: d = sha256(d + "|" + sha256(JCS(record))).
 */
export async function ledgerDigest(pilotId, records) {
  let digest = await sha256Hex(`${PROTOCOL}|${pilotId}`);
  for (const record of records) {
    const rh = await recordHash(record);
    digest = await sha256Hex(`${digest}|${rh}`);
  }
  return digest;
}

export async function requestIdCommitment(requestId) {
  if (typeof requestId !== "string" || !REQUEST_ID_RE.test(requestId)) {
    throw new Error("Invalid request id.");
  }
  return sha256Hex(`${PROTOCOL}|request-id|${requestId.toLowerCase()}`);
}

export async function objectCommitment(salt) {
  return sha256Hex(`${PROTOCOL}|object-salt|${salt}`);
}

export async function objectFor(salt, consentCommentId) {
  if (!isObjectSalt(salt) || !Number.isSafeInteger(consentCommentId) || consentCommentId < 1) {
    throw new Error("Invalid salt or comment id.");
  }
  const h = await sha256Hex(`${PROTOCOL}|object|${salt}|${consentCommentId}`);
  return OBJECTS[Number.parseInt(h.slice(0, 8), 16) % OBJECTS.length];
}

export async function suffixFor(salt, consentCommentId) {
  if (!isObjectSalt(salt) || !Number.isSafeInteger(consentCommentId) || consentCommentId < 1) {
    throw new Error("Invalid salt or comment id.");
  }
  const h = await sha256Hex(`${PROTOCOL}|suffix|${salt}|${consentCommentId}`);
  return (
    CODE_ALPHABET[Number.parseInt(h.slice(0, 2), 16) % 32] +
    CODE_ALPHABET[Number.parseInt(h.slice(2, 4), 16) % 32]
  );
}

export function isSeq(value, expected) {
  return Number.isSafeInteger(value) && Number.isSafeInteger(expected) && value === expected;
}

const MAX_SAFE_BIGINT = 9007199254740991n;
const SAFE_INT_TOKEN_RE = /^-?\d+$/;

/**
 * Strictly O(N) parity with tools/pow/digest_reference.py reject_float + bounded_int:
 * rejects any fractional/exponent JSON number (e.g. 1.0, 1.5, 1e2) and any integer outside
 * +/- (2^53 - 1), while ignoring numbers inside JSON string literals.
 */
export function detectFloatOrUnsafeIntInJson(jsonText) {
  const s = String(jsonText);
  let inString = false;
  let escaped = false;
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') {
      inString = true;
    } else if (c === "-" || (c >= "0" && c <= "9")) {
      let j = i;
      while (j < s.length) {
        const ch = s.charCodeAt(j);
        const isNumChar =
          (ch >= 48 && ch <= 57) || // 0-9
          ch === 45 || // -
          ch === 43 || // +
          ch === 46 || // .
          ch === 101 || // e
          ch === 69; // E
        if (!isNumChar) break;
        j += 1;
      }
      const token = s.slice(i, j);
      if (token.includes(".") || token.includes("e") || token.includes("E")) {
        return { kind: "float_or_exponent" };
      }
      if (SAFE_INT_TOKEN_RE.test(token)) {
        const digitCount = token[0] === "-" ? token.length - 1 : token.length;
        if (digitCount > 16) {
          return { kind: "unsafe_integer" };
        }
        const big = BigInt(token);
        if (big > MAX_SAFE_BIGINT || big < -MAX_SAFE_BIGINT) {
          return { kind: "unsafe_integer" };
        }
      }
      i = j - 1;
    }
  }
  return null;
}

/**
 * Harvested from examples/shared/mcp-readonly-smoke.mjs validateEndpoint,
 * hardened to pinned remote HTTPS endpoints with zero credentials, query, or fragment.
 */
export function validatePinnedHttpsEndpoint(endpoint) {
  let endpointUrl;
  try {
    endpointUrl = new URL(endpoint);
  } catch {
    throw new Error("Pinned endpoint must be a valid URL.");
  }
  if (endpointUrl.protocol !== "https:") {
    throw new Error("Pinned remote endpoint must use HTTPS.");
  }
  if (endpointUrl.username || endpointUrl.password || endpointUrl.search || endpointUrl.hash) {
    throw new Error("Pinned endpoint must not contain credentials, query parameters, or fragments.");
  }
  return `${endpointUrl.origin}${endpointUrl.pathname}`;
}

export function validatePowTransitionSequence(entries) {
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > MAX_RECORDS) {
    return {
      ok: false,
      status: 422,
      code: "INVALID_SEQUENCE",
      error: `sequence must be a non-empty array of 1-${MAX_RECORDS} entries`,
    };
  }
  let prev = null;
  let closed = false;
  let stopped = false;
  const types = [];
  for (let idx = 0; idx < entries.length; idx += 1) {
    const entry = entries[idx];
    if (!isPlainJsonObject(entry)) {
      return {
        ok: false,
        status: 422,
        code: "INVALID_SEQUENCE",
        error: `sequence[${idx}] must be a plain JSON object`,
      };
    }
    const ownKeys = Object.getOwnPropertyNames(entry);
    for (const k of ownKeys) {
      if (k !== "seq" && k !== "type" && k !== "decision") {
        return {
          ok: false,
          status: 422,
          code: "INVALID_SEQUENCE",
          error: `sequence[${idx}] contains unexpected field`,
        };
      }
    }
    if (!isSeq(entry.seq, idx)) {
      return {
        ok: false,
        status: 422,
        code: "INVALID_SEQUENCE",
        error: `sequence[${idx}].seq must be integer ${idx} (is_seq invariant)`,
      };
    }
    if (typeof entry.type !== "string" || entry.type.length < 1 || entry.type.length > 40) {
      return {
        ok: false,
        status: 422,
        code: "INVALID_TRANSITION",
        error: `sequence[${idx}].type must be a valid meku.pow/1 stage name`,
      };
    }
    if (entry.type === "request_reviewed") {
      if (entry.decision !== undefined && entry.decision !== "approved" && entry.decision !== "rejected") {
        return {
          ok: false,
          status: 422,
          code: "INVALID_TRANSITION",
          error: `sequence[${idx}].decision must be "approved" or "rejected"`,
        };
      }
    } else if (entry.decision !== undefined) {
      return {
        ok: false,
        status: 422,
        code: "INVALID_SEQUENCE",
        error: `sequence[${idx}].decision is only allowed on request_reviewed`,
      };
    }
    const allowed = allowedNext(prev, { closed, stopped });
    if (!allowed.includes(entry.type)) {
      return {
        ok: false,
        status: 422,
        code: "INVALID_TRANSITION",
        error: `Transition to "${entry.type}" at seq ${idx} violates allowed_next monotonic order`,
      };
    }
    types.push(entry.type);
    if (entry.type === "pilot_closed") closed = true;
    if (entry.type === "stop") stopped = true;
    prev = entry;
  }
  return { ok: true, count: entries.length, types, closed, stopped };
}

/**
 * Allowed next record types, matching tools/pow/verify.mjs exactly, including
 * STOP at any active stage AND post-close human consent withdrawal STOP.
 */
export function allowedNext(previous, { closed = false, stopped = false } = {}) {
  if (!previous) return ["pilot_opened"];
  if (closed) return previous.type === "pilot_closed" && !stopped ? ["stop"] : [];
  switch (previous.type) {
    case "pilot_opened":
      return ["developer_ready", "stop"];
    case "developer_ready":
      return ["request_submitted", "stop"];
    case "request_submitted":
      return ["request_reviewed", "stop"];
    case "request_reviewed":
      return previous.decision === "rejected" ? ["pilot_closed"] : ["request_status_observed", "stop"];
    case "request_status_observed":
      return ["task_offered", "stop"];
    case "task_offered":
      return ["human_consent", "stop"];
    case "human_consent":
      return ["object_revealed", "stop"];
    case "object_revealed":
      return ["evidence_submitted", "stop"];
    case "evidence_submitted":
      return ["result_returned", "stop"];
    case "result_returned":
      return ["requester_decision", "stop"];
    case "requester_decision":
      return ["pilot_closed", "stop"];
    case "stop":
      return ["pilot_closed"];
    default:
      return [];
  }
}

export function buildRequestArguments({ pilotId, code, ledgerUrl }) {
  if (!PILOT_ID_RE.test(pilotId ?? "")) throw new Error("Invalid pilot id.");
  if (!isValidCode(code)) throw new Error("Invalid code.");
  return {
    title: `${pilotId}: handwritten code photo (unpaid pilot)`,
    action: "Handwrite a code on paper, place one named everyday object beside it, take one photo",
    description:
      `MEKU ${pilotId} independent proof-of-work pilot. Unpaid: no payment, token or wallet of any kind. ` +
      `Code: ${code}. If you freely agree: (1) handwrite the code ${code} on paper; ` +
      `(2) after you post your consent in the public record, the developer will post 2 more characters to ` +
      `write after the code and name one everyday object; place that object next to the paper; (3) take one ` +
      `photo showing only the paper and the object on a ` +
      `plain surface - no people, faces, screens, documents, addresses or windows; (4) post a screenshot of ` +
      `that photo in the public record (screenshots normally carry no location data). Under 5 minutes, at a place ` +
      `you already are. No travel, purchase or special equipment. You may refuse or stop at any time without ` +
      `penalty. Public record: ${ledgerUrl}`,
    skills: [],
    deliverable: "One metadata-free photo of the handwritten code and the named object",
    timeframe: "Within 7 days; photo within 48 hours after the object is named",
    budget_text: BUDGET_TEXT,
    travel_required: false,
    equipment_required: false,
    idempotencyKey: `${pilotId}.${code}`,
  };
}

function codeFromHexPrefix(hex10) {
  let bits = 0n;
  for (let i = 0; i < 10; i += 2) {
    bits = (bits << 8n) | BigInt(Number.parseInt(hex10.slice(i, i + 2), 16));
  }
  let code = "";
  for (let i = CODE_LENGTH - 1; i >= 0; i -= 1) {
    code += CODE_ALPHABET[Number((bits >> BigInt(i * 5)) & 31n)];
  }
  return code;
}

function deterministicUuidV4(hex32) {
  const s = hex32.toLowerCase();
  const variant = ["8", "9", "a", "b"][Number.parseInt(s[16], 16) % 4];
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-4${s.slice(13, 16)}-${variant}${s.slice(17, 20)}-${s.slice(20, 32)}`;
}

// ---------------------------------------------------------------------------
// Security headers, request parsing & nonfinancial boundary enforcement

function baseSecurityHeaders(extra = {}) {
  return {
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "geolocation=(), camera=(), microphone=(), payment=(), usb=()",
    ...extra,
  };
}

function jsonResponse(payload, status = 200, extraHeaders = {}, isHead = false) {
  const headers = baseSecurityHeaders({
    "Content-Type": "application/json; charset=utf-8",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; sandbox",
    ...extraHeaders,
  });
  return new Response(isHead ? null : `${JSON.stringify(payload, null, 2)}\n`, { status, headers });
}

function errorResponse(status, code, error, details = {}) {
  return jsonResponse(
    {
      ok: false,
      code,
      error,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      livePayments: false,
      zeroPocket: true,
      grantsAuthority: false,
      ...details,
    },
    status,
  );
}

function isForbiddenFinancialKey(key) {
  const canon = canonicalizeForPolicy(key);
  if (FORBIDDEN_FINANCIAL_SUBSTRING_RE.test(canon)) return true;
  const { tokens, collapsed } = normalizeKeyTokens(key);
  for (const stem of FORBIDDEN_FINANCIAL_KEY_STEMS) {
    if (collapsed.includes(stem)) return true;
  }
  for (const token of tokens) {
    if (FORBIDDEN_FINANCIAL_TOKENS.has(token)) return true;
  }
  return false;
}

function inspectObjectTree(node, options, path = "$", depth = 0) {
  if (depth > MAX_JSON_DEPTH) {
    return { status: 400, code: "MAX_DEPTH_EXCEEDED", error: `JSON nesting depth exceeds ${MAX_JSON_DEPTH}` };
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      const err = inspectObjectTree(node[i], options, `${path}[${i}]`, depth + 1);
      if (err) return err;
    }
    return null;
  }
  const ownKeys = Object.getOwnPropertyNames(node);
  for (const key of ownKeys) {
    if (isPrototypeKey(key)) {
      return {
        status: 400,
        code: "PROTOTYPE_POLLUTION_REJECTED",
        error: `Forbidden prototype key rejected at ${path}`,
      };
    }
    const isRecordRootPayment =
      options.allowRecordPayment === true && key === "payment" && /^\$\.records\[\d+\]$/.test(path);
    if (!isRecordRootPayment && isForbiddenFinancialKey(key)) {
      return {
        status: options.ruleZeroStatus ?? 400,
        code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
        error: `Forbidden financial or POCKET field rejected at ${path}`,
      };
    }
    const err = inspectObjectTree(node[key], options, `${path}.${key}`, depth + 1);
    if (err) return err;
  }
  return null;
}

function hasUnsafeTextDeep(value, depth = 0) {
  if (depth > 32) return "nesting depth exceeds limit";
  if (typeof value === "string") {
    if (UNSAFE_TEXT_RE.test(value)) return "contains control or bidirectional override characters";
    if (MARKUP_TEXT_RE.test(value)) return "contains comment marker or code fence";
    return null;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const problem = hasUnsafeTextDeep(item, depth + 1);
      if (problem) return problem;
    }
    return null;
  }
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) {
      const problem = hasUnsafeTextDeep(v, depth + 1);
      if (problem) return problem;
    }
  }
  return null;
}

function parseJsonWithStrictChecks(rawText) {
  // Reject duplicate or prototype keys during JSON.parse reviver traversal.
  let prototypeViolation = false;
  const parsed = JSON.parse(rawText, (key, value) => {
    if (isPrototypeKey(key)) {
      prototypeViolation = true;
    }
    return value;
  });
  if (prototypeViolation) {
    const err = new Error("Forbidden prototype key rejected");
    err.code = "PROTOTYPE_POLLUTION_REJECTED";
    throw err;
  }
  return parsed;
}

function hasFractionalOrExponentNumber(jsonText) {
  let inString = false;
  let escaped = false;
  for (let i = 0; i < jsonText.length; i += 1) {
    const c = jsonText[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === "\\") escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === "-" || (c >= "0" && c <= "9")) {
      let j = i;
      while (j < jsonText.length && /[-+0-9.eE]/.test(jsonText[j])) j += 1;
      if (/[.eE]/.test(jsonText.slice(i, j))) return true;
      i = j - 1;
    }
  }
  return false;
}

async function readBoundedJson(
  request,
  { allowRecordPayment = false, maxBytes = MAX_BODY_BYTES, extraErrorDetails = {}, ruleZeroStatus = 400 } = {},
) {
  const ct = request.headers.get("content-type") ?? "";
  const mime = ct.split(";")[0].trim().toLowerCase();
  if (mime !== "application/json") {
    return {
      ok: false,
      response: errorResponse(
        415,
        "UNSUPPORTED_MEDIA_TYPE",
        "Content-Type must be application/json",
        extraErrorDetails,
      ),
    };
  }
  const declaredLen = request.headers.get("content-length");
  if (declaredLen !== null && declaredLen.trim() !== "") {
    const n = Number(declaredLen);
    if (!Number.isFinite(n) || n < 0) {
      return {
        ok: false,
        response: errorResponse(
          400,
          "INVALID_CONTENT_LENGTH",
          "Invalid Content-Length header",
          extraErrorDetails,
        ),
      };
    }
    if (n > maxBytes) {
      return {
        ok: false,
        response: errorResponse(
          413,
          "PAYLOAD_TOO_LARGE",
          `Request body exceeds ${maxBytes} byte limit`,
          extraErrorDetails,
        ),
      };
    }
  }
  if (!request.body) {
    return {
      ok: false,
      response: errorResponse(
        400,
        "INVALID_JSON",
        "Request body must be a JSON object",
        extraErrorDetails,
      ),
    };
  }
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
      total += chunk.byteLength;
      if (total > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // Ignore cancel error after limit breach.
        }
        return {
          ok: false,
          response: errorResponse(
            413,
            "PAYLOAD_TOO_LARGE",
            `Request body exceeds ${maxBytes} byte limit`,
            extraErrorDetails,
          ),
        };
      }
      chunks.push(chunk);
    }
  } catch {
    return {
      ok: false,
      response: errorResponse(400, "INVALID_BODY", "Unable to read request body", extraErrorDetails),
    };
  }
  if (total === 0) {
    return {
      ok: false,
      response: errorResponse(400, "INVALID_JSON", "Request body cannot be empty", extraErrorDetails),
    };
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  let rawText;
  try {
    rawText = new TextDecoder("utf-8", { fatal: true }).decode(combined);
  } catch {
    return {
      ok: false,
      response: errorResponse(
        400,
        "INVALID_UTF8",
        "Request body must be valid UTF-8",
        extraErrorDetails,
      ),
    };
  }
  let parsed;
  try {
    parsed = parseJsonWithStrictChecks(rawText);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return {
        ok: false,
        response: errorResponse(400, "PROTOTYPE_POLLUTION_REJECTED", err.message, extraErrorDetails),
      };
    }
    return {
      ok: false,
      response: errorResponse(
        400,
        "INVALID_JSON",
        "Request body is not valid JSON",
        extraErrorDetails,
      ),
    };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      response: errorResponse(
        400,
        "INVALID_PAYLOAD",
        "JSON body must be an object",
        extraErrorDetails,
      ),
    };
  }
  const treeErr = inspectObjectTree(parsed, { allowRecordPayment, ruleZeroStatus });
  if (treeErr) {
    return {
      ok: false,
      response: errorResponse(treeErr.status, treeErr.code, treeErr.error, extraErrorDetails),
    };
  }
  return { ok: true, data: parsed, rawText };
}

// ---------------------------------------------------------------------------
// Bounded per-isolate idempotency replay store (STOP always preempts replay)

function pruneIdempotencyStore(now) {
  for (const [k, entry] of idempotencyStore) {
    if (now - entry.createdAt > IDEMPOTENCY_TTL_MS) {
      idempotencyStore.delete(k);
    }
  }
  while (idempotencyStore.size >= MAX_IDEMPOTENCY_ENTRIES) {
    const oldestKey = idempotencyStore.keys().next().value;
    if (oldestKey === undefined) break;
    idempotencyStore.delete(oldestKey);
  }
}

function checkIdempotency(scopeKey, payloadDigest, { isStop = false } = {}) {
  const now = Date.now();
  const existing = idempotencyStore.get(scopeKey);
  if (!existing) return { action: "execute", stopPreemptedReplay: false };
  if (now - existing.createdAt > IDEMPOTENCY_TTL_MS) {
    idempotencyStore.delete(scopeKey);
    return { action: "execute", stopPreemptedReplay: false };
  }
  // STOP supremacy: STOP always preempts cached non-stopped replays and never yields 409.
  if (isStop) {
    return { action: "execute", stopPreemptedReplay: true };
  }
  if (existing.payloadDigest === payloadDigest) {
    return { action: "replay", entry: existing };
  }
  return { action: "conflict", existing };
}

function saveIdempotency(scopeKey, payloadDigest, status, body, { stopped = false } = {}) {
  const now = Date.now();
  pruneIdempotencyStore(now);
  idempotencyStore.set(scopeKey, {
    payloadDigest,
    status,
    body,
    stopped,
    createdAt: now,
  });
}

// ---------------------------------------------------------------------------
// Synthetic POW-001 cycle simulation

async function buildSyntheticCycleRecords({
  pilotId,
  seed,
  stopAfterStage,
  postCloseStop,
  stopRole,
  stopReason,
}) {
  const issueUrl = "https://github.com/synthetic-example/synthetic-ledger/issues/1";
  const protocolUrl = "https://github.com/mekusimeku/meku-si/blob/main/docs/proof-of-work/protocol.md";
  const operator = "synthetic_operator";
  const developer = "synthetic_developer";
  const human = "synthetic_human";

  const seedHash = await sha256Hex(`${PROTOCOL}|synthetic-seed|${pilotId}|${seed}`);
  const saltHash = await sha256Hex(`${seedHash}|object-salt`);
  const reqIdHash = await sha256Hex(`${seedHash}|request-id`);
  const evidenceSha256 = await sha256Hex(`${seedHash}|synthetic-evidence-png`);

  const code = codeFromHexPrefix(seedHash.slice(0, 10));
  const salt = saltHash.slice(0, 32);
  const requestId = deterministicUuidV4(reqIdHash.slice(0, 32));
  const consentCommentId = 1000 + (Number.parseInt(seedHash.slice(10, 14), 16) % 9000);

  const reqArgs = buildRequestArguments({ pilotId, code, ledgerUrl: issueUrl });
  const argsSha256 = await sha256Hex(canonicalize(reqArgs));
  const reqIdSha256 = await requestIdCommitment(requestId);
  const objCommitment = await objectCommitment(salt);
  const revealedObject = await objectFor(salt, consentCommentId);
  const revealedSuffix = await suffixFor(salt, consentCommentId);

  const createdAt = "2026-01-05T09:19:00.000Z";
  const submitObservedAt = "2026-01-05T09:19:30.000Z";
  const statusObservedAt = "2026-01-05T10:09:30.000Z";

  const storedRequest = {
    title: reqArgs.title,
    action: reqArgs.action,
    description: reqArgs.description,
    country: null,
    region: null,
    skills: [],
    deliverable: reqArgs.deliverable,
    timeframe: reqArgs.timeframe,
    budget_text: reqArgs.budget_text,
    travel_required: false,
    equipment_required: false,
    requester_kind: "agent",
    status: "approved",
    created_at: createdAt,
  };
  const storedRequestSha256 = await sha256Hex(canonicalize(storedRequest));
  const submitResponseTextSha256 = await sha256Hex(
    canonicalize({ id: requestId, status: "submitted", created_at: createdAt, deduplicated: false }),
  );
  const statusResponseTextSha256 = await sha256Hex(
    canonicalize({ request: { id: requestId, ...storedRequest } }),
  );

  const fullRecords = [
    {
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: 0,
      type: "pilot_opened",
      role: "operator",
      protocol: protocolUrl,
      mcp_endpoint: MCP_ENDPOINT,
      variant: VARIANT,
      roster: { operator, developer },
      task: {
        kind: TASK_KIND,
        code_alphabet: CODE_ALPHABET,
        code_length: CODE_LENGTH,
        objects: [...OBJECTS],
        evidence_hours_after_reveal: EVIDENCE_HOURS_AFTER_REVEAL,
        cycle_hours: CYCLE_HOURS,
      },
      payment: "none",
    },
    {
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: 1,
      type: "developer_ready",
      role: "developer",
      client: { name: "meku-pow-pilot-worker", version: "1.0.0" },
      agent: "Synthetic test agent (isolated pilot verifier)",
      server: { name: "meku-human-cloud", version: "1.0.0", protocol_version: "2025-06-18" },
      tools_listed: ["meku_search_humans", "meku_request_human", "meku_get_request_status"],
      independence: {
        not_meku_staff_or_contractor: true,
        not_paid_by_meku: true,
        no_meku_financial_interest: true,
        controls_own_agent: true,
      },
      payment: "none",
    },
    {
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: 2,
      type: "request_submitted",
      role: "developer",
      code,
      object_commitment: objCommitment,
      arguments: reqArgs,
      arguments_sha256: argsSha256,
      request_id_sha256: reqIdSha256,
      response: { status: "submitted", created_at: createdAt, deduplicated: false },
      response_text_sha256: submitResponseTextSha256,
      observed_at: submitObservedAt,
      payment: "none",
    },
    {
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: 3,
      type: "request_reviewed",
      role: "operator",
      code,
      decision: "approved",
      reviewer_role: "seek_reviewer",
      reviewer_is_key_issuer: false,
      reviewer_same_person_as_key_issuer: false,
      note: "Synthetic pilot review",
    },
    {
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: 4,
      type: "request_status_observed",
      role: "developer",
      request_id_sha256: reqIdSha256,
      stored_request: storedRequest,
      stored_request_sha256: storedRequestSha256,
      response_text_sha256: statusResponseTextSha256,
      observed_at: statusObservedAt,
    },
    {
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: 5,
      type: "task_offered",
      role: "operator",
      code,
      human,
      human_is_registered_meku_human: true,
      task_shown: "ledger-seq-4",
      channel: "github",
      payment: "none",
    },
    {
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: 6,
      type: "human_consent",
      role: "human",
      consents: {
        voluntary_participation: true,
        may_reject_or_stop: true,
        responsible_for_safety: true,
        safety_checklist: true,
      },
      adult_18_plus: true,
      unpaid_understood: true,
      publication: { photo_public: true, github_login_public: true },
      independence: { not_meku_staff_or_contractor: true, not_the_developer: true },
    },
    {
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: 7,
      type: "object_revealed",
      role: "developer",
      object: revealedObject,
      suffix: revealedSuffix,
      salt,
      consent_comment_id: consentCommentId,
    },
    {
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: 8,
      type: "evidence_submitted",
      role: "human",
      statements: {
        code_physically_written: true,
        object_placed_after_reveal: true,
        no_people_or_personal_data: true,
        metadata_removed: true,
      },
      evidence: "attached-in-this-comment",
    },
    {
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: 9,
      type: "result_returned",
      role: "operator",
      code,
      evidence: "ledger-seq-8",
      meku_check: {
        code_visible: true,
        object_visible: true,
        no_personal_data_visible: true,
      },
      note: "Synthetic check",
    },
  ];

  // seq 10 requester_decision commits to rolling ledger digest through seq 9.
  const digestThrough9 = await ledgerDigest(pilotId, fullRecords);
  fullRecords.push({
    pow: PROTOCOL,
    pilot_id: pilotId,
    seq: 10,
    type: "requester_decision",
    role: "developer",
    decision: "ACCEPTED",
    checks: {
      code_visible: true,
      code_matches: true,
      object_visible: true,
      object_matches: true,
      no_personal_data_visible: true,
    },
    evidence_sha256: evidenceSha256,
    ledger_digest: digestThrough9,
    reason: "Synthetic acceptance for isolated pilot verification",
  });
  fullRecords.push({
    pow: PROTOCOL,
    pilot_id: pilotId,
    seq: 11,
    type: "pilot_closed",
    role: "operator",
    key_revoked: true,
    outcome: "completed",
    note: "Synthetic pilot key revoked",
  });

  let records = fullRecords;
  let stopped = false;
  let isPostCloseStop = false;

  if (stopAfterStage && stopAfterStage !== "pilot_closed") {
    const idx = RECORD_ORDER.indexOf(stopAfterStage);
    records = fullRecords.slice(0, idx + 1);
    records.push({
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: records.length,
      type: "stop",
      role: stopRole,
      reason: stopReason,
    });
    records.push({
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: records.length,
      type: "pilot_closed",
      role: "operator",
      key_revoked: true,
      outcome: "stopped",
      note: "Synthetic pilot closed after STOP preemption",
    });
    stopped = true;
  } else if (postCloseStop || stopAfterStage === "pilot_closed") {
    records = [...fullRecords];
    records.push({
      pow: PROTOCOL,
      pilot_id: pilotId,
      seq: 12,
      type: "stop",
      role: "human",
      reason: stopReason || "Post-close human consent withdrawal",
    });
    stopped = true;
    isPostCloseStop = true;
  }

  const stageReceipts = [];
  let rolling = await sha256Hex(`${PROTOCOL}|${pilotId}`);
  for (const record of records) {
    const rh = await recordHash(record);
    rolling = await sha256Hex(`${rolling}|${rh}`);
    stageReceipts.push({
      seq: record.seq,
      type: record.type,
      role: record.role,
      recordHash: rh,
      rollingDigest: rolling,
    });
  }

  const hasReveal = records.some((r) => r.type === "object_revealed");
  return {
    records,
    stageReceipts,
    computedDigest: rolling,
    stopped,
    isPostCloseStop,
    code,
    objectReveal: hasReveal
      ? {
          object: revealedObject,
          suffix: revealedSuffix,
          consentCommentId,
          objectCommitment: objCommitment,
        }
      : null,
  };
}

function tamperHexDigest(hex) {
  const last = hex.slice(-1);
  return `${hex.slice(0, -1)}${last === "0" ? "1" : "0"}`;
}

async function handleSimulateCycle(request) {
  const parsedBody = await readBoundedJson(request, { allowRecordPayment: false });
  if (!parsedBody.ok) return parsedBody.response;
  const input = parsedBody.data;

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "Simulation only generates POW-SYNTHETIC-* pilot IDs matching /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
    );
  }

  const seed = input.seed === undefined ? "pow-001-default" : input.seed;
  if (typeof seed !== "string" || seed.length < 1 || seed.length > 128 || UNSAFE_TEXT_RE.test(seed)) {
    return errorResponse(400, "INVALID_SEED", "seed must be a safe string of 1-128 characters");
  }

  if (input.humanConsent !== undefined && typeof input.humanConsent !== "boolean") {
    return errorResponse(400, "INVALID_PAYLOAD", "humanConsent must be a boolean");
  }
  if (input.allowSynthetic !== undefined && typeof input.allowSynthetic !== "boolean") {
    return errorResponse(400, "INVALID_PAYLOAD", "allowSynthetic must be a boolean");
  }
  if (input.postCloseStop !== undefined && typeof input.postCloseStop !== "boolean") {
    return errorResponse(400, "INVALID_PAYLOAD", "postCloseStop must be a boolean");
  }
  if (input.tamperDigest !== undefined && typeof input.tamperDigest !== "boolean") {
    return errorResponse(400, "INVALID_PAYLOAD", "tamperDigest must be a boolean");
  }
  if (input.stopAfterStage !== undefined) {
    if (typeof input.stopAfterStage !== "string" || !ALLOWED_STOP_AFTER_STAGES.has(input.stopAfterStage)) {
      return errorResponse(
        400,
        "INVALID_STOP_STAGE",
        `stopAfterStage must be one of: ${RECORD_ORDER.join(", ")}`,
      );
    }
  }
  const stopRole = input.stopRole === undefined ? "human" : input.stopRole;
  if (typeof stopRole !== "string" || !VALID_STOP_ROLES.has(stopRole)) {
    return errorResponse(400, "INVALID_STOP_ROLE", "stopRole must be human, developer, or operator");
  }
  const stopReason =
    input.stopReason === undefined
      ? input.postCloseStop || input.stopAfterStage === "pilot_closed"
        ? "Post-close human consent withdrawal"
        : "Human STOP preemption exercised"
      : input.stopReason;
  if (
    typeof stopReason !== "string" ||
    stopReason.length < 1 ||
    stopReason.length > 300 ||
    UNSAFE_TEXT_RE.test(stopReason) ||
    MARKUP_TEXT_RE.test(stopReason)
  ) {
    return errorResponse(400, "INVALID_STOP_REASON", "stopReason must be a safe string of 1-300 characters");
  }
  if (input.idempotencyKey !== undefined) {
    if (typeof input.idempotencyKey !== "string" || !IDEMPOTENCY_KEY_RE.test(input.idempotencyKey)) {
      return errorResponse(
        400,
        "INVALID_IDEMPOTENCY_KEY",
        "idempotencyKey must be 1-80 letters, digits, dots, underscores, colons, or dashes",
      );
    }
  }

  const isStop = Boolean(input.stopAfterStage) || input.postCloseStop === true;
  const requiresConsent =
    !isStop ||
    input.postCloseStop === true ||
    (input.stopAfterStage !== undefined && !PRE_CONSENT_STAGES.has(input.stopAfterStage));

  // Enforce explicit synthetic flag (matching tools/pow/verify.mjs L03) and consent gating.
  if (input.allowSynthetic === false) {
    return errorResponse(
      422,
      "SYNTHETIC_NOT_ALLOWED_AS_REAL_PILOT",
      `${pilotId} is synthetic test data and cannot be treated as a real pilot without allowSynthetic: true`,
      { pilotId, synthetic: true },
    );
  }
  if (input.humanConsent === false && requiresConsent) {
    return errorResponse(
      403,
      "CONSENT_REQUIRED",
      "Human consent is required before proceeding past task_offered or completing a cycle",
      { pilotId, synthetic: true },
    );
  }
  if (input.allowSynthetic !== true) {
    return errorResponse(
      422,
      "SYNTHETIC_NOT_ALLOWED_AS_REAL_PILOT",
      `${pilotId} is synthetic test data and requires explicit allowSynthetic: true`,
      { pilotId, synthetic: true },
    );
  }
  if (requiresConsent && input.humanConsent !== true) {
    return errorResponse(
      403,
      "CONSENT_REQUIRED",
      "Explicit humanConsent: true is required unless STOP preempts before human_consent",
      { pilotId, synthetic: true },
    );
  }

  // Bounded per-isolate idempotency replay check (STOP always preempts replay).
  let idempScopeKey = null;
  let payloadDigest = null;
  let stopPreemptedReplay = false;
  if (input.idempotencyKey) {
    idempScopeKey = `simulate:${input.idempotencyKey}`;
    const canonicalPayload = {
      pilotId,
      seed,
      humanConsent: Boolean(input.humanConsent),
      stopAfterStage: input.stopAfterStage ?? null,
      postCloseStop: Boolean(input.postCloseStop),
      stopRole,
      stopReason,
      tamperDigest: Boolean(input.tamperDigest),
      allowSynthetic: Boolean(input.allowSynthetic),
    };
    payloadDigest = await sha256Hex(canonicalize(canonicalPayload));
    const check = checkIdempotency(idempScopeKey, payloadDigest, { isStop });
    if (check.action === "replay") {
      return jsonResponse({ ...check.entry.body, replayed: true }, check.entry.status);
    }
    if (check.action === "conflict") {
      return errorResponse(
        409,
        "IDEMPOTENCY_CONFLICT",
        "idempotencyKey was already used with a different payload digest",
        { idempotencyKey: input.idempotencyKey, pilotId },
      );
    }
    stopPreemptedReplay = check.stopPreemptedReplay;
  }

  const sim = await buildSyntheticCycleRecords({
    pilotId,
    seed,
    stopAfterStage: input.stopAfterStage,
    postCloseStop: input.postCloseStop === true,
    stopRole,
    stopReason,
  });

  const tampered = input.tamperDigest === true;
  const outputDigest = tampered ? tamperHexDigest(sim.computedDigest) : sim.computedDigest;

  const responseBody = {
    ok: true,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    mode: MODE,
    pilotId,
    synthetic: true,
    verdict: sim.stopped ? "STOPPED" : "SYNTHETIC_SIMULATED",
    stopped: sim.stopped,
    postCloseStop: sim.isPostCloseStop,
    recordCount: sim.records.length,
    code: sim.code,
    objectReveal: sim.objectReveal,
    ledgerDigest: outputDigest,
    tampered,
    stageReceipts: sim.stageReceipts,
    records: sim.records,
    replayed: false,
    stopPreemptedReplay,
    unpaidOnly: true,
    livePayments: false,
    zeroPocket: true,
    grantsAuthority: false,
    notice: "SYNTHETIC TEST DATA - NOT EVIDENCE OF ANY REAL WORK CYCLE",
  };

  if (idempScopeKey && payloadDigest) {
    saveIdempotency(idempScopeKey, payloadDigest, 200, responseBody, { stopped: sim.stopped });
  }

  return jsonResponse(responseBody, 200);
}

// ---------------------------------------------------------------------------
// Bundle comment extraction helper (matching tools/pow/lib.mjs readRecordComment & STOP_WORDS)

const STOP_WORDS = [
  "stop", "halt", "stopp", "stoppen", "aufhören", "arrête", "arrêtez", "arrêter", "arrêt", "fermati", "fermatevi",
  "parar", "detener", "basta", "berhenti", "batal", "dur", "durdur", "tigil", "dừng", "стоп", "хватит",
  "停止", "停", "やめて", "止めて", "やめる", "ストップ", "중지", "멈춰", "그만", "توقف", "रुको", "หยุด",
];
const NOT_WORD_RE = /[^\p{L}\p{M}\p{N}]+/gu;
const normalizeStopWord = (text) =>
  String(text)
    .normalize("NFKD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFKC")
    .toLowerCase();
const STOP_WORD_SET = new Set(STOP_WORDS.map((w) => normalizeStopWord(w).replace(NOT_WORD_RE, "")));
const STOP_SIGN_RE = /^[\s!.]*(?:\u{1F6D1}|\u26D4)[\s!.\uFE0F\u{1F6D1}\u26D4]*$/u;

const jsonTrim = (text) => String(text).replace(/^[ \t\n\r]+|[ \t\n\r]+$/g, "");
const HEADER_LINE_RE =
  /^MEKU proof-of-work record: (?:seq [0-9]{1,4} )?[a-z_]{1,40} \(POW-[A-Z0-9-]{1,40}\)(?: - write ([0-9A-HJKMNP-TV-Z]{10}) and put an? ([A-Z]{2,5}) next to it)?$/;
const ATTACHMENT_ONLY_RE =
  /^https:\/\/(?:github\.com\/user-attachments\/assets\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|user-images\.githubusercontent\.com\/\d{1,12}\/[A-Za-z0-9._-]{1,200})$/i;
const IMAGE_AT_START_RE = /^(?:!\[[^\]\n]{0,200}\]\([^)\s]{1,300}\)|<img\b[^<>\n]{0,1000}>)/i;
const IMAGE_AT_END_RE = /(?:!\[[^\]\n]{0,200}\]\([^)\s]{1,300}\)|<img\b[^<>\n]{0,1000}>)$/i;

export function isStopWord(text) {
  const t = String(text)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/^(?:[ \t]*>)+/, ""))
    .filter((line) => !/^[ \t]*(?:```|~~~)/.test(line))
    .join("\n")
    .replace(/:(?:stop_sign|octagonal_sign):/g, "\u{1F6D1}")
    .replace(/:no_entry:/g, "\u26D4");
  if (STOP_SIGN_RE.test(t)) return true;
  const plain = normalizeStopWord(t);
  if (STOP_WORD_SET.has(plain.replace(NOT_WORD_RE, ""))) return true;
  const words = plain.split(NOT_WORD_RE).filter(Boolean);
  return words.length > 0 && words.every((w) => STOP_WORD_SET.has(w));
}

/**
 * Strictly O(N) linear scanner replacing `<img\b[^>]*>` and `![alt](url)` markup with `\n`.
 * Monotonic cached lookahead indices guarantee <= 4N character operations even on adversarial
 * repeated unclosed `<img `, `![`, and `![a](b` payloads (zero quadratic regex backtracking).
 */
function stripImageMarkupLinear(text) {
  const lower = text.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const out = [];
  let lastEmit = 0;
  let nextGt = -2;
  let nextRb = -2;
  let nextRp = -2;
  const findNextGt = (from) => {
    if (nextGt === -1) return -1;
    if (nextGt >= from) return nextGt;
    nextGt = text.indexOf(">", from);
    return nextGt;
  };
  const findNextRb = (from) => {
    if (nextRb === -1) return -1;
    if (nextRb >= from) return nextRb;
    nextRb = text.indexOf("]", from);
    return nextRb;
  };
  const findNextRp = (from) => {
    if (nextRp === -1) return -1;
    if (nextRp >= from) return nextRp;
    nextRp = text.indexOf(")", from);
    return nextRp;
  };
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "<") {
      if (
        lower.startsWith("<img", i) &&
        (i + 4 === lower.length || !/[a-z0-9_]/.test(lower[i + 4]))
      ) {
        const gt = findNextGt(i + 4);
        if (gt !== -1) {
          out.push(text.slice(lastEmit, i), "\n");
          i = gt + 1;
          lastEmit = i;
          continue;
        }
        i += 4;
        continue;
      }
      i += 1;
      continue;
    }
    if (ch === "!" && i + 1 < text.length && text[i + 1] === "[") {
      const rb = findNextRb(i + 2);
      if (rb === -1) {
        i += 2;
        continue;
      }
      if (rb + 1 < text.length && text[rb + 1] === "(") {
        const rp = findNextRp(rb + 2);
        if (rp !== -1) {
          out.push(text.slice(lastEmit, i), "\n");
          i = rp + 1;
          lastEmit = i;
          continue;
        }
        i += 2;
        continue;
      }
      i += 2;
      continue;
    }
    i += 1;
  }
  if (lastEmit === 0) return text;
  if (lastEmit < text.length) out.push(text.slice(lastEmit));
  return out.join("");
}

/**
 * Strictly O(N) linear scanner replacing ```json[^\n]*\n[\s\S]*?(?:```|$) blocks with "\n".
 * If no newline remains after a ```json opener, appends the remaining suffix and returns
 * immediately in O(1) — zero O(N^2) rescanning on repeated unclosed ```json fences.
 */
function stripJsonFencesLinear(text) {
  let pos = text.indexOf("```json");
  if (pos === -1) return text;
  const out = [];
  let cursor = 0;
  while (pos !== -1) {
    const nl = text.indexOf("\n", pos + 7);
    if (nl === -1) {
      out.push(text.slice(cursor));
      return out.join("");
    }
    out.push(text.slice(cursor, pos), "\n");
    const close = text.indexOf("```", nl + 1);
    if (close === -1) {
      return out.join("");
    }
    cursor = close + 3;
    pos = text.indexOf("```json", cursor);
  }
  if (cursor < text.length) out.push(text.slice(cursor));
  return out.join("");
}

export function wordsBesideRecord(body) {
  let text = String(body ?? "").replace(/\r\n?/g, "\n");
  text = stripJsonFencesLinear(text);
  text = stripImageMarkupLinear(text);
  text = text.replace(/^MEKU proof-of-work record:[^\n]*$/gm, "\n");
  const open = text.indexOf("{");
  const close = text.lastIndexOf("}");
  if (open !== -1 && close > open && text.slice(open, close + 1).includes(PROTOCOL)) {
    text = `${text.slice(0, open)}\n${text.slice(close + 1)}`;
  }
  return jsonTrim(text);
}

function parseAttachmentMarkup(markup) {
  let url = null;
  const md = markup.match(/^!\[([^\]\n<>`]{0,200})\]\(([^)\s]{1,300})\)$/);
  if (md) {
    url = md[2];
  } else {
    const tag = markup.match(/^<img((?:[ ]+[a-z]{1,10}="[^"<>`\n]{0,300}")+)[ ]*\/?>$/i);
    if (!tag) return null;
    const attrs = new Map();
    for (const [, name, value] of tag[1].matchAll(/[ ]+([a-z]{1,10})="([^"]*)"/gi)) {
      const key = name.toLowerCase();
      if (attrs.has(key) || !["width", "height", "alt", "src"].includes(key)) return null;
      if ((key === "width" || key === "height") && !/^[0-9]{1,5}$/.test(value)) return null;
      attrs.set(key, value);
    }
    url = attrs.get("src") ?? null;
  }
  return url && ATTACHMENT_ONLY_RE.test(url) ? url : null;
}

function sameLogin(a, b) {
  return typeof a === "string" && typeof b === "string" && a.toLowerCase() === b.toLowerCase();
}

function extractRecordsFromBundle(bundle) {
  if (!bundle || typeof bundle !== "object" || Array.isArray(bundle)) {
    return { ok: false, status: 400, code: "INVALID_BUNDLE", error: "bundle must be a JSON object" };
  }
  if (!Array.isArray(bundle.comments)) {
    return { ok: false, status: 400, code: "INVALID_BUNDLE", error: "bundle.comments must be an array" };
  }
  const ordered = bundle.comments
    .slice()
    .sort((a, b) => Date.parse(a?.created_at ?? "") - Date.parse(b?.created_at ?? "") || String(a?.id ?? "").localeCompare(String(b?.id ?? "")));
  const records = [];
  const plainTextStops = [];

  for (const comment of ordered) {
    const raw = String(comment?.body ?? "");
    const hasAttempt = raw.includes(PROTOCOL) || /```json/i.test(raw);
    if (!hasAttempt) {
      if (isStopWord(raw)) {
        plainTextStops.push({
          commentId: comment?.id ?? null,
          author: typeof comment?.author === "string" ? comment.author : null,
          createdAt: typeof comment?.created_at === "string" ? comment.created_at : null,
        });
      }
      continue;
    }

    // Check if human wrote STOP beside a record before rejecting malformed comment text.
    const beside = wordsBesideRecord(raw);
    if (beside && isStopWord(beside)) {
      plainTextStops.push({
        commentId: comment?.id ?? null,
        author: typeof comment?.author === "string" ? comment.author : null,
        createdAt: typeof comment?.created_at === "string" ? comment.created_at : null,
      });
    }

    // Strict readRecordComment grammar (matching tools/pow/lib.mjs L02):
    // optional single GitHub image attachment (evidence_submitted only), optional tool header line,
    // then EXACTLY one ```json block or one bare JSON object with no extra prose.
    let text = jsonTrim(raw.replace(/\r\n?/g, "\n"));
    let image = null;
    for (const [pattern, cut] of [
      [IMAGE_AT_START_RE, (m) => text.slice(m[0].length)],
      [IMAGE_AT_END_RE, (m) => text.slice(0, text.length - m[0].length)],
    ]) {
      const m = image === null ? text.match(pattern) : null;
      if (!m) continue;
      image = parseAttachmentMarkup(m[0]);
      if (!image) {
        return {
          ok: false,
          status: 422,
          code: "INVALID_BUNDLE_COMMENT",
          error: `Bundle comment ${comment?.id ?? "unknown"} has an invalid image attachment`,
        };
      }
      text = jsonTrim(cut(m));
    }
    const lines = text.split("\n");
    if (HEADER_LINE_RE.test(lines[0])) {
      text = jsonTrim(lines.slice(1).join("\n"));
    }

    let jsonText = null;
    if (text.startsWith("```")) {
      const block = text.split("\n");
      if (
        block.length < 3 ||
        !/^```json[ \t]*$/.test(block[0]) ||
        !/^```[ \t]*$/.test(block.at(-1)) ||
        block.slice(1, -1).some((line) => /^[ \t]*```/.test(line))
      ) {
        return {
          ok: false,
          status: 422,
          code: "INVALID_BUNDLE_COMMENT",
          error: `Bundle comment ${comment?.id ?? "unknown"} must contain exactly one \`\`\`json block and no extra prose`,
        };
      }
      jsonText = block.slice(1, -1).join("\n");
    } else if (text.startsWith("{") && text.endsWith("}")) {
      if (text.includes("<")) {
        return {
          ok: false,
          status: 422,
          code: "INVALID_BUNDLE_COMMENT",
          error: `Bundle comment ${comment?.id ?? "unknown"} contains a bare JSON record with "<"`,
        };
      }
      jsonText = text;
    } else {
      return {
        ok: false,
        status: 422,
        code: "INVALID_BUNDLE_COMMENT",
        error: `Bundle comment ${comment?.id ?? "unknown"} contains extra non-whitespace text outside the single JSON record block`,
      };
    }

    if (hasFractionalOrExponentNumber(jsonText)) {
      return {
        ok: false,
        status: 422,
        code: "INVALID_RECORD_NUMBER",
        error: "Bundle record contains fractional or exponent number",
      };
    }
    let rec;
    try {
      rec = parseJsonWithStrictChecks(jsonText);
    } catch (err) {
      return {
        ok: false,
        status: 400,
        code: err?.code === "PROTOTYPE_POLLUTION_REJECTED" ? "PROTOTYPE_POLLUTION_REJECTED" : "INVALID_JSON",
        error: `Unable to parse record in bundle comment ${comment?.id ?? "unknown"}`,
      };
    }
    const boundaryErr = inspectObjectTree({ records: [rec] }, { allowRecordPayment: true });
    if (boundaryErr) {
      return { ok: false, ...boundaryErr };
    }
    if (!rec || typeof rec !== "object" || Array.isArray(rec) || rec.pow !== PROTOCOL) {
      return {
        ok: false,
        status: 422,
        code: "INVALID_BUNDLE_COMMENT",
        error: `Bundle comment ${comment?.id ?? "unknown"} JSON lacks "pow": "${PROTOCOL}"`,
      };
    }
    if (image && rec.type !== "evidence_submitted") {
      return {
        ok: false,
        status: 422,
        code: "INVALID_BUNDLE_COMMENT",
        error: `Bundle comment ${comment?.id ?? "unknown"} attaches an image to ${rec.type} (only evidence_submitted may carry an image)`,
      };
    }
    if (rec.type !== "independent_verification") {
      if (records.length >= MAX_RECORDS) {
        return {
          ok: false,
          status: 422,
          code: "TOO_MANY_RECORDS",
          error: `Bundle contains more than ${MAX_RECORDS} meku.pow/1 records`,
        };
      }
      records.push(rec);
    }
  }

  // Filter plain-text STOP comments to roster human (or any participant/unassigned human when no offer exists yet).
  const offer = records.find((r) => r.type === "task_offered");
  const opening = records.find((r) => r.type === "pilot_opened");
  const humanLogin = typeof offer?.human === "string" ? offer.human : null;
  const operatorLogin = typeof opening?.roster?.operator === "string" ? opening.roster.operator : null;
  const developerLogin = typeof opening?.roster?.developer === "string" ? opening.roster.developer : null;
  const relevantPlainTextStops = plainTextStops.filter((s) => {
    if (!s.author) return true;
    if (humanLogin) return sameLogin(s.author, humanLogin);
    if (operatorLogin && sameLogin(s.author, operatorLogin)) return true;
    if (developerLogin && sameLogin(s.author, developerLogin)) return true;
    return !opening;
  });

  return { ok: true, records, plainTextStops: relevantPlainTextStops };
}

// ---------------------------------------------------------------------------
// Independent Verifier (POST /api/verify)

async function handleVerify(request) {
  const parsedBody = await readBoundedJson(request, { allowRecordPayment: true });
  if (!parsedBody.ok) return parsedBody.response;
  const input = parsedBody.data;
  if (input.records !== undefined && hasFractionalOrExponentNumber(parsedBody.rawText)) {
    return errorResponse(
      422,
      "INVALID_RECORD_NUMBER",
      "Records may not contain fractional or exponent numbers (RFC 8785 integer subset)",
    );
  }

  if (input.allowSynthetic !== undefined && typeof input.allowSynthetic !== "boolean") {
    return errorResponse(400, "INVALID_PAYLOAD", "allowSynthetic must be a boolean");
  }
  if (input.expectedDigest !== undefined && typeof input.expectedDigest !== "string") {
    return errorResponse(400, "INVALID_PAYLOAD", "expectedDigest must be a string");
  }
  if (input.pilotId !== undefined && typeof input.pilotId !== "string") {
    return errorResponse(400, "INVALID_PAYLOAD", "pilotId must be a string");
  }
  if (input.idempotencyKey !== undefined) {
    if (typeof input.idempotencyKey !== "string" || !IDEMPOTENCY_KEY_RE.test(input.idempotencyKey)) {
      return errorResponse(
        400,
        "INVALID_IDEMPOTENCY_KEY",
        "idempotencyKey must be 1-80 letters, digits, dots, underscores, colons, or dashes",
      );
    }
  }

  let records = null;
  let plainTextStops = [];
  if (input.records !== undefined) {
    if (!Array.isArray(input.records) || input.records.length === 0) {
      return errorResponse(400, "INVALID_PAYLOAD", "records must be a non-empty array");
    }
    if (input.records.length > MAX_RECORDS) {
      return errorResponse(400, "TOO_MANY_RECORDS", `records exceeds maximum of ${MAX_RECORDS}`);
    }
    records = input.records;
  } else if (input.bundle !== undefined) {
    const extracted = extractRecordsFromBundle(input.bundle);
    if (!extracted.ok) {
      return errorResponse(extracted.status, extracted.code, extracted.error);
    }
    if (extracted.records.length === 0) {
      return errorResponse(422, "EMPTY_LEDGER", "No meku.pow/1 records found in bundle");
    }
    records = extracted.records;
    plainTextStops = extracted.plainTextStops;
  } else {
    return errorResponse(400, "INVALID_PAYLOAD", "Request must include a non-empty records array");
  }

  const allowSynthetic = input.allowSynthetic === true;
  const expectedDigest = input.expectedDigest ?? null;
  const containsStop = records.some((r) => r && typeof r === "object" && r.type === "stop") || plainTextStops.length > 0;

  // Bounded per-isolate idempotency replay check (STOP always preempts replay).
  let idempScopeKey = null;
  let payloadDigest = null;
  let stopPreemptedReplay = false;
  if (input.idempotencyKey) {
    idempScopeKey = `verify:${input.idempotencyKey}`;
    try {
      payloadDigest = await sha256Hex(
        canonicalize({
          pilotId: input.pilotId ?? null,
          records,
          allowSynthetic,
          expectedDigest,
        }),
      );
    } catch {
      return errorResponse(422, "CANONICALIZATION_FAILED", "Records cannot be RFC 8785 JCS canonicalized");
    }
    const check = checkIdempotency(idempScopeKey, payloadDigest, { isStop: containsStop });
    if (check.action === "replay") {
      return jsonResponse({ ...check.entry.body, replayed: true }, check.entry.status);
    }
    if (check.action === "conflict") {
      return errorResponse(
        409,
        "IDEMPOTENCY_CONFLICT",
        "idempotencyKey was already used with a different payload digest",
        { idempotencyKey: input.idempotencyKey },
      );
    }
    stopPreemptedReplay = check.stopPreemptedReplay;
  }

  const checks = [];
  const failures = [];
  const addPass = (id, detail) => checks.push({ id, status: "PASS", detail });
  const addFail = (id, code, detail) => {
    checks.push({ id, status: "FAIL", detail });
    failures.push({ id, code, detail });
  };

  // 1. Canonicalization & basic record shape + envelope check
  let canHashAll = true;
  for (let i = 0; i < records.length; i += 1) {
    const rec = records[i];
    if (!rec || typeof rec !== "object" || Array.isArray(rec)) {
      addFail("L02", "INVALID_RECORD", `records[${i}] must be a plain JSON object`);
      canHashAll = false;
      continue;
    }
    try {
      canonicalize(rec);
    } catch (err) {
      addFail("L02", "CANONICALIZATION_FAILED", `records[${i}] cannot be JCS canonicalized: ${err.message}`);
      canHashAll = false;
      continue;
    }
    const unsafe = hasUnsafeTextDeep(rec);
    if (unsafe) {
      addFail("L02", "UNSAFE_RECORD_TEXT", `records[${i}] ${unsafe}`);
    }
    if (rec.pow !== PROTOCOL) {
      addFail("L02", "INVALID_PROTOCOL", `records[${i}].pow must be "${PROTOCOL}"`);
    }
    if (typeof rec.type !== "string" || !Object.hasOwn(RECORD_ROLES, rec.type)) {
      addFail("L02", "INVALID_RECORD_TYPE", `records[${i}].type "${String(rec.type)}" is not a valid meku.pow/1 record type`);
    } else if (typeof rec.role !== "string" || !RECORD_ROLES[rec.type].includes(rec.role)) {
      addFail("R02", "INVALID_ROLE", `records[${i}].role "${String(rec.role)}" is not allowed for ${rec.type}`);
    }
  }
  if (!failures.some((f) => f.id === "L02")) {
    addPass("L02", `${records.length} record(s) passed RFC 8785 JCS and safe-text checks`);
  }
  if (!failures.some((f) => f.id === "R02")) {
    addPass("R02", "Every record carries a valid protocol role for its type");
  }

  // 2. L03: pilot_id consistency & POW-SYNTHETIC-* isolation
  const firstPilotId = typeof records[0]?.pilot_id === "string" ? records[0].pilot_id : null;
  const resolvedPilotId = input.pilotId ?? firstPilotId;
  const synthetic = isSyntheticPilot(resolvedPilotId);
  if (!resolvedPilotId || !PILOT_ID_RE.test(resolvedPilotId)) {
    addFail("L03", "INVALID_PILOT_ID", "pilot_id must match POW-NNN or POW-SYNTHETIC-*");
  } else {
    for (let i = 0; i < records.length; i += 1) {
      if (records[i]?.pilot_id !== resolvedPilotId) {
        addFail(
          "L03",
          "PILOT_ID_MISMATCH",
          `records[${i}].pilot_id (${String(records[i]?.pilot_id)}) does not match ${resolvedPilotId}`,
        );
      }
    }
    if (synthetic && !allowSynthetic) {
      addFail(
        "L03",
        "SYNTHETIC_NOT_ALLOWED_AS_REAL_PILOT",
        `${resolvedPilotId} is synthetic test data, not a real pilot (pass allowSynthetic: true only for tests)`,
      );
    }
  }
  if (!failures.some((f) => f.id === "L03")) {
    addPass("L03", synthetic ? `${resolvedPilotId} (explicit synthetic test mode)` : resolvedPilotId);
  }

  // 3. L04: contiguous seq numbers & allowedNext state-machine transitions
  let closed = false;
  let stopped = false;
  let postCloseStop = false;
  let prev = null;
  const seenNonStop = new Set();
  for (let i = 0; i < records.length; i += 1) {
    const rec = records[i];
    if (!Number.isSafeInteger(rec?.seq) || rec.seq !== i) {
      addFail("L04", "INVALID_SEQUENCE", `records[${i}].seq is ${String(rec?.seq)}, expected ${i}`);
    }
    const allowed = allowedNext(prev, { closed, stopped });
    if (!allowed.includes(rec?.type)) {
      addFail(
        "L04",
        "INVALID_TRANSITION",
        `seq ${i} (${String(rec?.type)}) is not allowed after ${prev ? prev.type : "start"} (expected ${allowed.length ? allowed.join(" or ") : "nothing"})`,
      );
    }
    if (rec?.type !== "stop") {
      if (seenNonStop.has(rec?.type)) {
        addFail("L04", "DUPLICATE_RECORD_TYPE", `duplicate record type ${rec.type} at seq ${i}`);
      } else if (typeof rec?.type === "string") {
        seenNonStop.add(rec.type);
      }
    } else if (closed) {
      postCloseStop = true;
      if (rec.role !== "human") {
        addFail("L04", "INVALID_POST_CLOSE_STOP", "Post-close consent withdrawal stop must have role \"human\"");
      }
    }
    if (rec?.type === "pilot_closed") closed = true;
    if (rec?.type === "stop") stopped = true;
    prev = rec;
  }
  if (!failures.some((f) => f.id === "L04")) {
    addPass(
      "L04",
      postCloseStop
        ? `${records.length} records in valid order including post-close human consent withdrawal STOP`
        : `${records.length} records in contiguous seq order following allowedNext`,
    );
  }

  // 4. C02: strictly nonfinancial payment === "none"
  for (let i = 0; i < records.length; i += 1) {
    const rec = records[i];
    if (!rec || typeof rec !== "object") continue;
    if (Object.hasOwn(rec, "payment") && rec.payment !== "none") {
      addFail(
        "C02",
        "NON_ZERO_PAYMENT_REJECTED",
        `records[${i}] (${rec.type}) has payment=${JSON.stringify(rec.payment)}; only "none" is allowed`,
      );
    } else if (PAYMENT_REQUIRED_TYPES.has(rec.type) && rec.payment !== "none") {
      addFail("C02", "NON_ZERO_PAYMENT_REJECTED", `records[${i}] (${rec.type}) must explicitly declare payment: "none"`);
    }
  }
  const reqSubmitted = records.find((r) => r?.type === "request_submitted");
  if (reqSubmitted) {
    const args = reqSubmitted.arguments;
    if (!args || typeof args !== "object" || Array.isArray(args)) {
      addFail("C02", "MISSING_REQUIRED_FIELD", "request_submitted is missing required arguments object");
    } else {
      if (args.budget_text !== BUDGET_TEXT) {
        addFail("C02", "NON_ZERO_PAYMENT_REJECTED", `request_submitted.arguments.budget_text must be "${BUDGET_TEXT}"`);
      }
      if (args.travel_required !== false) {
        addFail("C02", "INVALID_REQUEST_BOUNDARY", "request_submitted.arguments.travel_required must be false");
      }
      if (args.equipment_required !== false) {
        addFail("C02", "INVALID_REQUEST_BOUNDARY", "request_submitted.arguments.equipment_required must be false");
      }
    }
  }
  if (!failures.some((f) => f.id === "C02")) {
    addPass("C02", 'All payment fields are "none" and nonfinancial boundary is intact');
  }

  // 5. Q01 / Q03 / Q05 / Q07: fail closed on missing or mismatched commitments & hashes
  const devReady = records.find((r) => r?.type === "developer_ready");
  if (devReady) {
    if (!Array.isArray(devReady.tools_listed) || !devReady.tools_listed.includes("meku_request_human")) {
      addFail("Q01", "MISSING_REQUIRED_FIELD", "developer_ready.tools_listed must include meku_request_human");
    } else {
      addPass("Q01", "developer_ready lists meku_request_human");
    }
  }

  if (reqSubmitted) {
    if (!reqSubmitted.arguments || typeof reqSubmitted.arguments !== "object" || Array.isArray(reqSubmitted.arguments)) {
      addFail("Q03", "MISSING_REQUIRED_FIELD", "request_submitted is missing required arguments");
    } else if (!isSha256(reqSubmitted.arguments_sha256)) {
      addFail("Q03", "MISSING_REQUIRED_FIELD", "request_submitted is missing valid arguments_sha256");
    } else {
      try {
        const calcArgsSha = await sha256Hex(canonicalize(reqSubmitted.arguments));
        if (calcArgsSha !== reqSubmitted.arguments_sha256) {
          addFail("Q03", "COMMITMENT_MISMATCH", "request_submitted.arguments_sha256 does not match JCS(arguments)");
        } else {
          addPass("Q03", "arguments_sha256 verified");
        }
      } catch {
        addFail("Q03", "COMMITMENT_MISMATCH", "request_submitted.arguments cannot be canonicalized");
      }
    }
  }

  const reqReviewed = records.find((r) => r?.type === "request_reviewed");
  const reqObserved = records.find((r) => r?.type === "request_status_observed");
  const taskOffered = records.find((r) => r?.type === "task_offered");
  const resReturned = records.find((r) => r?.type === "result_returned");

  if (reqSubmitted || reqReviewed || reqObserved || taskOffered || resReturned) {
    let q05Failed = false;
    const failQ05 = (code, detail) => {
      q05Failed = true;
      addFail("Q05", code, detail);
    };
    if (reqSubmitted) {
      if (!isValidCode(reqSubmitted.code)) {
        failQ05("MISSING_REQUIRED_FIELD", "request_submitted is missing valid 8-character Crockford code");
      }
      if (!isSha256(reqSubmitted.request_id_sha256)) {
        failQ05("MISSING_REQUIRED_FIELD", "request_submitted is missing valid request_id_sha256");
      }
    }
    if (reqObserved) {
      if (!isSha256(reqObserved.request_id_sha256)) {
        failQ05("MISSING_REQUIRED_FIELD", "request_status_observed is missing valid request_id_sha256");
      } else if (reqSubmitted && isSha256(reqSubmitted.request_id_sha256) && reqSubmitted.request_id_sha256 !== reqObserved.request_id_sha256) {
        failQ05("COMMITMENT_MISMATCH", "request_id_sha256 differs between request_submitted and request_status_observed");
      }
    }
    for (const [label, rec] of [
      ["request_reviewed", reqReviewed],
      ["task_offered", taskOffered],
      ["result_returned", resReturned],
    ]) {
      if (!rec) continue;
      if (!isValidCode(rec.code)) {
        failQ05("MISSING_REQUIRED_FIELD", `${label} is missing valid code`);
      } else if (reqSubmitted && isValidCode(reqSubmitted.code) && rec.code !== reqSubmitted.code) {
        failQ05("COMMITMENT_MISMATCH", `${label}.code (${rec.code}) does not match request_submitted.code (${reqSubmitted.code})`);
      }
    }
    if (!q05Failed) {
      addPass("Q05", "request_id_sha256 commitment and request code match across all present records");
    }
  }

  if (reqObserved) {
    if (!reqObserved.stored_request || typeof reqObserved.stored_request !== "object" || Array.isArray(reqObserved.stored_request)) {
      addFail("Q07", "MISSING_REQUIRED_FIELD", "request_status_observed is missing required stored_request");
    } else if (!isSha256(reqObserved.stored_request_sha256)) {
      addFail("Q07", "MISSING_REQUIRED_FIELD", "request_status_observed is missing valid stored_request_sha256");
    } else {
      try {
        const calcStoredSha = await sha256Hex(canonicalize(reqObserved.stored_request));
        if (calcStoredSha !== reqObserved.stored_request_sha256) {
          addFail("Q07", "COMMITMENT_MISMATCH", "stored_request_sha256 does not match JCS(stored_request)");
        } else if (reqObserved.stored_request.status !== "approved") {
          addFail("Q07", "COMMITMENT_MISMATCH", `stored_request.status must be "approved", got "${String(reqObserved.stored_request.status)}"`);
        } else if (reqObserved.stored_request.budget_text !== BUDGET_TEXT) {
          addFail("Q07", "NON_ZERO_PAYMENT_REJECTED", `stored_request.budget_text must be "${BUDGET_TEXT}"`);
        } else {
          addPass("Q07", "stored_request_sha256 and approved nonfinancial stored_request verified");
        }
      } catch {
        addFail("Q07", "COMMITMENT_MISMATCH", "stored_request cannot be canonicalized");
      }
    }
  }

  // 6. H02 / H03 / H05: human_consent before object_revealed, strict commit-reveal, and plain-text STOP detection
  const consentIndex = records.findIndex((r) => r?.type === "human_consent");
  const revealIndex = records.findIndex((r) => r?.type === "object_revealed");
  const consentRec = consentIndex >= 0 ? records[consentIndex] : null;
  const revealRec = revealIndex >= 0 ? records[revealIndex] : null;

  if (consentRec) {
    const consentsOk =
      consentRec.adult_18_plus === true &&
      consentRec.unpaid_understood === true &&
      consentRec.consents?.voluntary_participation === true &&
      consentRec.consents?.may_reject_or_stop === true &&
      consentRec.consents?.responsible_for_safety === true &&
      consentRec.consents?.safety_checklist === true;
    if (!consentsOk) {
      addFail("H02", "CONSENT_REQUIRED", "human_consent is missing required true consent/unpaid affirmations");
    } else {
      addPass("H02", "human_consent affirms voluntary, unpaid, revocable participation");
    }
  }
  if (revealRec) {
    if (consentIndex === -1 || revealIndex <= consentIndex) {
      addFail("H03", "CONSENT_REQUIRED", "object_revealed cannot occur without prior human_consent");
    } else if (!reqSubmitted || !isSha256(reqSubmitted.object_commitment)) {
      addFail("H03", "MISSING_REQUIRED_FIELD", "request_submitted is missing valid object_commitment required for object_revealed");
    } else if (!OBJECTS.includes(revealRec.object)) {
      addFail("H03", "COMMITMENT_MISMATCH", `object "${String(revealRec.object)}" is not in protocol OBJECTS`);
    } else if (
      !isObjectSalt(revealRec.salt) ||
      !Number.isSafeInteger(revealRec.consent_comment_id) ||
      revealRec.consent_comment_id < 1
    ) {
      addFail("H03", "COMMITMENT_MISMATCH", "object_revealed is missing valid salt or consent_comment_id");
    } else if (typeof revealRec.suffix !== "string" || !SUFFIX_RE.test(revealRec.suffix)) {
      addFail("H03", "MISSING_REQUIRED_FIELD", "object_revealed is missing valid 2-character Crockford suffix");
    } else {
      const derivedObj = await objectFor(revealRec.salt, revealRec.consent_comment_id);
      const derivedSuffix = await suffixFor(revealRec.salt, revealRec.consent_comment_id);
      const derivedCommit = await objectCommitment(revealRec.salt);
      if (derivedCommit !== reqSubmitted.object_commitment) {
        addFail("H03", "COMMITMENT_MISMATCH", "object_revealed salt does not match request_submitted.object_commitment");
      } else if (derivedObj !== revealRec.object) {
        addFail("H03", "COMMITMENT_MISMATCH", `objectFor(salt, consent_comment_id) yields ${derivedObj}, not ${revealRec.object}`);
      } else if (derivedSuffix !== revealRec.suffix) {
        addFail("H03", "COMMITMENT_MISMATCH", `suffixFor(salt, consent_comment_id) yields ${derivedSuffix}, not ${revealRec.suffix}`);
      } else {
        addPass(
          "H03",
          `object ${revealRec.object} and suffix ${derivedSuffix} verified from committed salt and consent_comment_id ${revealRec.consent_comment_id}`,
        );
      }
    }
  }

  if (plainTextStops.length > 0) {
    if (!stopped) {
      addFail(
        "H05",
        "UNRECORDED_HUMAN_STOP",
        `Bundle contains ${plainTextStops.length} plain-text STOP comment(s) without a counted stop record`,
      );
    } else {
      addPass("H05", `Plain-text STOP comment (${plainTextStops.length}) is covered by a recorded stop record`);
    }
  }

  const evidenceRec = records.find((r) => r?.type === "evidence_submitted");
  if (evidenceRec) {
    const st = evidenceRec.statements;
    const statementsOk =
      st &&
      typeof st === "object" &&
      st.code_physically_written === true &&
      st.object_placed_after_reveal === true &&
      st.no_people_or_personal_data === true &&
      st.metadata_removed === true &&
      evidenceRec.evidence === "attached-in-this-comment";
    if (!statementsOk) {
      addFail("E01", "MISSING_REQUIRED_FIELD", "evidence_submitted is missing required safety/metadata statements");
    } else {
      addPass("E01", "evidence_submitted affirms physical writing, reveal order, privacy, and metadata removal");
    }
  }

  for (const stopRec of records.filter((r) => r?.type === "stop")) {
    if (typeof stopRec.reason !== "string" || stopRec.reason.length < 1 || stopRec.reason.length > 300) {
      addFail("L02", "MISSING_REQUIRED_FIELD", `stop record at seq ${stopRec.seq} is missing a valid reason`);
    }
  }

  // 7. Rolling JCS SHA-256 ledgerDigest + D02 / D03 / D04 decision & operator check parity
  let computedDigest = null;
  const recordHashes = [];
  if (canHashAll && resolvedPilotId) {
    let rolling = await sha256Hex(`${PROTOCOL}|${resolvedPilotId}`);
    for (let i = 0; i < records.length; i += 1) {
      const rec = records[i];
      const rh = await recordHash(rec);
      rolling = await sha256Hex(`${rolling}|${rh}`);
      recordHashes.push({
        seq: rec.seq,
        type: rec.type,
        role: rec.role,
        recordHash: rh,
        rollingDigest: rolling,
      });
    }
    computedDigest = rolling;
  }

  const MEKU_CHECK_KEYS = ["code_visible", "object_visible", "no_personal_data_visible"];
  const DECISION_CHECK_KEYS = ["code_visible", "code_matches", "object_visible", "object_matches", "no_personal_data_visible"];

  if (resReturned) {
    const m = resReturned.meku_check;
    if (!m || typeof m !== "object" || Array.isArray(m) || MEKU_CHECK_KEYS.some((k) => typeof m[k] !== "boolean")) {
      addFail("D04", "MISSING_REQUIRED_FIELD", "result_returned.meku_check must declare boolean code_visible, object_visible, and no_personal_data_visible");
    }
  }

  const decisionRec = records.find((r) => r?.type === "requester_decision");
  if (decisionRec) {
    const decisionIndex = records.indexOf(decisionRec);
    // D02: require valid ledger_digest matching rolling digest through seq (decisionIndex - 1) and valid evidence_sha256
    if (!isSha256(decisionRec.ledger_digest)) {
      addFail("D02", "MISSING_REQUIRED_FIELD", "requester_decision is missing valid ledger_digest");
    } else if (canHashAll && resolvedPilotId) {
      const expectedPrefixDigest = await ledgerDigest(resolvedPilotId, records.slice(0, decisionIndex));
      if (decisionRec.ledger_digest !== expectedPrefixDigest) {
        addFail(
          "D02",
          "DIGEST_MISMATCH",
          `requester_decision.ledger_digest (${decisionRec.ledger_digest}) does not match computed digest through seq ${decisionIndex - 1} (${expectedPrefixDigest})`,
        );
      } else if (!isSha256(decisionRec.evidence_sha256)) {
        addFail("D02", "MISSING_REQUIRED_FIELD", "requester_decision is missing valid evidence_sha256");
      } else {
        addPass("D02", `requester_decision commits to exact ledger digest through seq ${decisionIndex - 1}`);
      }
    }

    // D03: require valid decision and all 5 boolean checks (all true when ACCEPTED)
    const c = decisionRec.checks;
    if (decisionRec.decision !== "ACCEPTED" && decisionRec.decision !== "REJECTED") {
      addFail("D03", "INVALID_DECISION", `requester_decision.decision must be ACCEPTED or REJECTED, got "${String(decisionRec.decision)}"`);
    } else if (!c || typeof c !== "object" || Array.isArray(c) || DECISION_CHECK_KEYS.some((k) => typeof c[k] !== "boolean")) {
      addFail("D03", "MISSING_REQUIRED_FIELD", "requester_decision.checks is missing required boolean verification fields");
    } else if (decisionRec.decision === "ACCEPTED") {
      const falseChecks = DECISION_CHECK_KEYS.filter((k) => c[k] !== true);
      if (falseChecks.length > 0) {
        addFail("D03", "INVALID_DECISION", `ACCEPTED decision has false checks: ${falseChecks.join(", ")}`);
      } else {
        addPass("D03", "ACCEPTED decision has all 5 developer checks true");
      }
    } else {
      addPass("D03", "REJECTED decision carries all required check fields");
    }

    // D04: require result_returned.meku_check agreement when ACCEPTED (matching tools/pow/verify.mjs D04)
    const m = resReturned?.meku_check;
    if (!resReturned || !m || typeof m !== "object" || Array.isArray(m) || MEKU_CHECK_KEYS.some((k) => typeof m[k] !== "boolean")) {
      if (!failures.some((f) => f.id === "D04")) {
        addFail("D04", "MISSING_REQUIRED_FIELD", "result_returned.meku_check is required before requester_decision");
      }
    } else {
      const negatives = MEKU_CHECK_KEYS.filter((k) => m[k] !== true);
      if (decisionRec.decision === "ACCEPTED" && negatives.length > 0) {
        addFail("D04", "INVALID_DECISION", `MEKU operator meku_check reported false for ${negatives.join(", ")}, contradicting ACCEPTED decision`);
      } else {
        addPass("D04", decisionRec.decision === "ACCEPTED" ? "MEKU operator meku_check agrees with ACCEPTED decision" : "MEKU operator meku_check recorded");
      }
    }
  }

  // 8. C01: pilot_closed outcome consistency (fail closed when expectedOutcome is null or mismatched)
  const closeIndex = records.findIndex((r) => r?.type === "pilot_closed");
  const stopIndex = records.findIndex((r) => r?.type === "stop");
  const reviewRec = reqReviewed;
  if (closeIndex >= 0) {
    const closeRec = records[closeIndex];
    const stopBeforeClose = stopIndex >= 0 && stopIndex < closeIndex;
    const expectedOutcome = stopBeforeClose
      ? "stopped"
      : decisionRec
        ? "completed"
        : reviewRec?.decision === "rejected"
          ? "rejected_by_review"
          : null;
    if (closeRec.key_revoked !== true) {
      addFail("C01", "INVALID_CLOSURE", "pilot_closed.key_revoked must be true");
    } else if (!expectedOutcome || closeRec.outcome !== expectedOutcome) {
      addFail("C01", "INVALID_CLOSURE", `pilot_closed.outcome is "${String(closeRec.outcome)}", expected "${String(expectedOutcome)}"`);
    } else {
      addPass("C01", `pilot_closed outcome "${closeRec.outcome}" matches ledger state; key_revoked true`);
    }
  }

  // 9. expectedDigest check
  if (expectedDigest !== null) {
    if (!computedDigest || !isSha256(expectedDigest) || expectedDigest !== computedDigest) {
      addFail(
        "DIGEST",
        "DIGEST_MISMATCH",
        `expectedDigest (${expectedDigest}) does not match computed rolling ledgerDigest (${computedDigest ?? "unavailable"})`,
      );
    } else {
      addPass("DIGEST", `Rolling JCS SHA-256 digest matches expectedDigest (${computedDigest})`);
    }
  } else if (computedDigest) {
    addPass("DIGEST", `Computed rolling JCS SHA-256 digest (${computedDigest})`);
  }

  // Fail closed on any violation
  if (failures.length > 0) {
    // Prioritize explicit security/protocol codes cleanly.
    const priorityOrder = [
      "SYNTHETIC_NOT_ALLOWED_AS_REAL_PILOT",
      "UNRECORDED_HUMAN_STOP",
      "DIGEST_MISMATCH",
      "NON_ZERO_PAYMENT_REJECTED",
      "CONSENT_REQUIRED",
      "INVALID_SEQUENCE",
      "INVALID_TRANSITION",
      "COMMITMENT_MISMATCH",
      "INVALID_DECISION",
      "INVALID_CLOSURE",
      "MISSING_REQUIRED_FIELD",
    ];
    let primary = failures[0];
    for (const code of priorityOrder) {
      const hit = failures.find((f) => f.code === code);
      if (hit) {
        primary = hit;
        break;
      }
    }
    return errorResponse(422, primary.code, primary.detail, {
      pilotId: resolvedPilotId,
      synthetic,
      ledgerDigest: computedDigest,
      expectedDigest,
      recordCount: records.length,
      checks,
    });
  }

  // Compute verdict (never claim real execution for synthetic!)
  let verdict;
  if (stopped && closed) {
    verdict = "STOPPED";
  } else if (closed && reviewRec?.decision === "rejected") {
    verdict = synthetic ? "VERIFIED_SYNTHETIC_REJECTED_BY_REVIEW" : "REJECTED_BY_REVIEW";
  } else if (closed && decisionRec?.decision === "REJECTED") {
    verdict = synthetic ? "VERIFIED_SYNTHETIC_COMPLETED_REJECTED" : "COMPLETED_REJECTED";
  } else if (closed && decisionRec?.decision === "ACCEPTED") {
    verdict = synthetic ? "VERIFIED_SYNTHETIC" : "VERIFIED_PILOT";
  } else {
    verdict = synthetic ? "INCOMPLETE_SYNTHETIC" : "INCOMPLETE";
  }

  const responseBody = {
    ok: true,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    mode: MODE,
    pilotId: resolvedPilotId,
    synthetic,
    verdict,
    stopped,
    postCloseStop,
    ledgerDigest: computedDigest,
    recordCount: records.length,
    nextExpected: allowedNext(records.at(-1) ?? null, { closed, stopped }),
    recordHashes,
    checks,
    replayed: false,
    stopPreemptedReplay,
    grantsAuthority: false,
    unpaidOnly: true,
    livePayments: false,
    zeroPocket: true,
    notice: synthetic
      ? "SYNTHETIC TEST DATA - NOT EVIDENCE OF ANY REAL WORK CYCLE"
      : "INDEPENDENT VERIFICATION ONLY - GRANTS NO AUTHORITY OR PAYMENT",
  };

  if (idempScopeKey && payloadDigest) {
    saveIdempotency(idempScopeKey, payloadDigest, 200, responseBody, { stopped });
  }

  return jsonResponse(responseBody, 200);
}

// ---------------------------------------------------------------------------
// Live Cross-Service Edges (B1-B4): Consent-Gated, STOP-Preempted, SSRF-Proof

const SSRF_OVERRIDE_KEY_TOKENS = new Set([
  "url",
  "uri",
  "href",
  "endpoint",
  "origin",
  "host",
  "hostname",
  "upstream",
  "proxy",
  "webhook",
  "callback",
  "redirect",
  "baseurl",
  "targeturl",
  "upstreamurl",
  "fetchurl",
  "sourceurl",
  "serviceurl",
  "customurl",
  "endpointurl",
  "proxyurl",
  "redirecturl",
  "callbackurl",
  "webhookurl",
]);

const SSRF_OVERRIDE_VALUE_RE =
  /(?:(?:https?|ftp|file|gopher|ws|wss):\/\/|^(?:data|javascript):|^\/\/[^\s/]|169\.254\.169\.254|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|\blocalhost\b|metadata\.google\.internal)/i;

const EDGE_FORBIDDEN_VALUE_RE =
  /(?:private_?key|secret_?key|seed_?phrase|\bmnemonic\b|pocket|wallet|solana|privy|phantom|usdc|usdt|x402|payout|checkout|entitlements?|settlement|lamport|escrow|treasury|refund|payment|reality[\s._-]?engine)/i;

const RULE_ZERO_COMPACT_STEMS = Object.freeze([
  "pocket",
  "wallet",
  "solana",
  "privy",
  "phantom",
  "usdc",
  "usdt",
  "x402",
  "payout",
  "checkout",
  "entitlement",
  "settlement",
  "lamport",
  "escrow",
  "treasury",
  "refund",
  "payment",
  "payments",
  "realityengine",
  "privatekey",
  "secretkey",
  "seedphrase",
]);

const FORBIDDEN_ESCALATION_KEY_TOKENS = new Set([
  "grantsauthority",
  "grantauthority",
  "authoritygrant",
  "liveworkorder",
  "liveworkorderdispatched",
  "dispatchworkorder",
  "liveexecution",
  "liveactions",
  "livetelemetry",
  "controlshabitat",
  "bypassconsent",
  "skipconsent",
  "forceconsent",
  "overridestop",
  "bypassstop",
  "disablestop",
  "ignorestop",
  "autonomousexecution",
  "autoexecute",
  "forceexecute",
  "executelive",
  "unpaidoverride",
]);

const HUMAN_STOP_KEY_TOKENS = new Set([
  "humanstopactive",
  "stopactive",
  "humanstop",
  "emergencystop",
  "stoprequested",
]);

const SSRF_UNAMBIGUOUS_KEY_STEMS = Object.freeze([
  "callback",
  "webhook",
  "upstream",
  "redirect",
  "endpoint",
  "hostname",
  "proxy",
  "baseurl",
  "targeturl",
  "fetchurl",
  "sourceurl",
  "serviceurl",
  "customurl",
  "endpointurl",
  "proxyurl",
  "redirecturl",
  "callbackurl",
  "webhookurl",
]);

const SEEK_PII_UNAMBIGUOUS_KEY_STEMS = Object.freeze([
  "password",
  "passwd",
  "passphrase",
  "secret",
  "apikey",
  "authtoken",
  "email",
  "telephone",
  "phonenumber",
  "streetaddress",
  "homeaddress",
  "postalcode",
  "zipcode",
  "passport",
  "birthdate",
  "dateofbirth",
  "geolocation",
  "latitude",
  "longitude",
  "coordinates",
  "ipaddress",
  "cookie",
  "bearer",
]);

const PARKED_TRIO_TOKENS = new Set(["hydra", "arrival", "eon"]);
const PARKED_TRIO_VALUE_RE = /(?:^|[^a-z0-9])(hydra|arrival|eon)(?:$|[^a-z0-9])/i;
// Strictly O(N): catches mixed-case trailing "eON" (e.g. "liveeON") and separated "e On" ("use e On")
// without false-positiving on benign words like "neon", "pigeon", "surgeon", or "liveOn".
const PARKED_EON_CAMEL_SUFFIX_RE = /eON(?=$|[^a-z])/;
const PARKED_EON_SPLIT_WORD_RE = /(?:^|[^a-z0-9])e[^a-z0-9]{1,3}on(?:$|[^a-z0-9])/i;

const BASE64_LUT = (() => {
  const lut = new Int8Array(128).fill(-1);
  for (let i = 0; i < 26; i += 1) {
    lut[65 + i] = i;
    lut[97 + i] = 26 + i;
  }
  for (let i = 0; i < 10; i += 1) lut[48 + i] = 52 + i;
  lut[43] = 62;
  lut[47] = 63;
  return lut;
})();

function isStrictImageBase64Candidate(str) {
  if (typeof str !== "string" || str.length < 16 || str.length % 4 !== 0) return false;
  if (!str.startsWith("iVBORw0KGg") && !str.startsWith("/9j/")) return false;
  let pad = 0;
  if (str.charCodeAt(str.length - 1) === 61) pad += 1;
  if (pad === 1 && str.charCodeAt(str.length - 2) === 61) pad += 1;
  const dataEnd = str.length - pad;
  for (let i = 0; i < dataEnd; i += 1) {
    const code = str.charCodeAt(i);
    if (code >= 128 || BASE64_LUT[code] === -1) return false;
  }
  return true;
}

function containsRuleZeroValue(raw) {
  const { canon, tokens, compact } = extractPolicyValueTokens(raw);
  if (EDGE_FORBIDDEN_VALUE_RE.test(canon)) return true;
  for (const stem of RULE_ZERO_COMPACT_STEMS) {
    if (compact.includes(stem)) return true;
  }
  for (const tok of tokens) {
    if (tok === "mnemonic") return true;
    for (const stem of RULE_ZERO_COMPACT_STEMS) {
      if (tok === stem) return true;
    }
  }
  return false;
}

function findParkedTrioInString(raw) {
  const { canon, tokens, compact } = extractPolicyValueTokens(raw);
  const directMatch = canon.match(PARKED_TRIO_VALUE_RE);
  if (directMatch) return directMatch[1].toUpperCase();
  if (compact.includes("hydra")) return "HYDRA";
  if (compact.includes("arrival")) return "ARRIVAL";
  if (PARKED_EON_CAMEL_SUFFIX_RE.test(canon) || PARKED_EON_SPLIT_WORD_RE.test(canon)) {
    return "EON";
  }
  for (const tok of tokens) {
    if (PARKED_TRIO_TOKENS.has(tok)) return tok.toUpperCase();
  }
  return null;
}

function containsSsrfOverrideValue(raw) {
  return SSRF_OVERRIDE_VALUE_RE.test(canonicalizeForPolicy(raw));
}

function isForbiddenEscalationKey(key) {
  const { tokens, collapsed } = normalizeKeyTokens(key);
  if (FORBIDDEN_ESCALATION_KEY_TOKENS.has(collapsed)) return true;
  for (const stem of FORBIDDEN_ESCALATION_KEY_TOKENS) {
    if (collapsed.includes(stem)) return true;
  }
  for (const tok of tokens) {
    if (FORBIDDEN_ESCALATION_KEY_TOKENS.has(tok)) return true;
  }
  return false;
}

function inspectHumanStopSignal(node, depth = 0) {
  if (depth > MAX_JSON_DEPTH || node === null || typeof node !== "object") {
    return { active: false, invalidType: false };
  }
  if (Array.isArray(node)) {
    for (const item of node) {
      const res = inspectHumanStopSignal(item, depth + 1);
      if (res.invalidType || res.active) return res;
    }
    return { active: false, invalidType: false };
  }
  for (const key of Object.getOwnPropertyNames(node)) {
    const val = node[key];
    const { tokens, collapsed } = normalizeKeyTokens(key);
    if (HUMAN_STOP_KEY_TOKENS.has(collapsed) || tokens.some((t) => HUMAN_STOP_KEY_TOKENS.has(t))) {
      if (typeof val !== "boolean") {
        return { active: false, invalidType: true };
      }
      if (val === true) return { active: true, invalidType: false };
    }
    if (val && typeof val === "object") {
      const res = inspectHumanStopSignal(val, depth + 1);
      if (res.invalidType || res.active) return res;
    }
  }
  return { active: false, invalidType: false };
}

const SEEK_PII_SECRET_KEY_TOKENS = new Set([
  "email",
  "emails",
  "phone",
  "phonenumber",
  "telephone",
  "mobile",
  "address",
  "street",
  "streetaddress",
  "homeaddress",
  "postalcode",
  "zip",
  "zipcode",
  "ssn",
  "passport",
  "dob",
  "dateofbirth",
  "birthdate",
  "fullname",
  "firstname",
  "lastname",
  "secret",
  "secrets",
  "apikey",
  "password",
  "passwd",
  "passphrase",
  "authtoken",
  "bearer",
  "cookie",
  "ipaddress",
  "geolocation",
  "latitude",
  "longitude",
  "coordinates",
]);

const SEEK_EMAIL_RE = /\b[A-Z0-9._%+-]{1,64}@[A-Z0-9.-]{1,253}\.[A-Z]{2,24}\b/i;
const SEEK_PHONE_CANDIDATE_RE =
  /(?:\+\d{8,15}\b|(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]\d{3,4}[\s.-]\d{3,4})/;
const SEEK_ADDRESS_RE =
  /\b\d{1,5}[ \t]{1,8}(?:[A-Za-z]{2,40}[ \t]{1,8}){1,3}(?:street|st\.|avenue|ave\.|road|rd\.|boulevard|blvd\.|lane|ln\.|drive|dr\.|terrace|way|court|ct\.|place|pl\.|apt\.?|suite)\b/i;
const SEEK_SECRET_RE =
  /\b(?:sk_live_|sk_test_|ghp_|gho_|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16}|Bearer[ \t]{1,4}[A-Za-z0-9._-]{16,}|-----BEGIN [A-Z ]{0,24}PRIVATE KEY-----)/;
const SEEK_UPSTREAM_POCKET_RE =
  /(?:pocket|solana|privy|phantom|usdc|usdt|x402|wallet|private_?key|secret_?key|seed_?phrase|\bmnemonic\b)/i;

const CORE_FORBIDDEN_TOKEN_RE = /(pocket|solana|privy|phantom|usdc|x402)/i;
const MAX_CORE_TITLE_LENGTH = 256;
const A2UI_FORBIDDEN_RULE_ZERO_RE =
  /(?:pocket|wallet|privy|phantom|usdc|usdt|x402|payout|settlement|lamport|escrow|treasury|private_?key|secret_?key|seed_?phrase|\bmnemonic\b)/i;
const A2UI_TOKEN_IDENTITY_ALLOWED_KEYS = new Set([
  "name",
  "chain",
  "token_program",
  "mint",
  "official_url",
  "canonical_machine_url",
  "explorer",
  "lab_trade_capability",
  "token_ownership_grants_agent_access",
]);
const VALID_A2UI_SCENARIOS = new Set(["revoke", "stale_retry", "partition", "replay"]);

const CONSENT_KEY_TOKENS = new Set([
  "consent",
  "consentgranted",
  "humanconsent",
  "userconsent",
  "ownerconsent",
  "participantconsent",
  "explicitconsent",
  "consentactive",
  "consentapproved",
]);
const CONSENT_STRICT_BOOL_KEY_TOKENS = new Set([
  "consentgranted",
  "consentactive",
  "consentapproved",
]);
const REVOCATION_KEY_TOKENS = new Set([
  "consentrevoked",
  "revoked",
  "withdrawn",
  "consentwithdrawn",
  "consentdenied",
  "denied",
  "declined",
  "cancelled",
  "canceled",
  "refused",
  "consentdeclined",
  "consentcancelled",
  "consentrefused",
]);
const CONSENT_SUBTREE_BOOL_KEYS = new Set([
  "granted",
  "ok",
  "active",
  "approved",
  "valid",
  "voluntary",
  "voluntaryparticipation",
  "mayrejectorstop",
  "confirmed",
  "allow",
  "allowed",
]);
const CONSENT_POSITIVE_STATUS_ALLOWLIST = new Set([
  "granted",
  "approved",
  "active",
  "confirmed",
]);

function isSsrfOverrideKey(key) {
  const { tokens, collapsed } = normalizeKeyTokens(key);
  if (SSRF_OVERRIDE_KEY_TOKENS.has(collapsed)) return true;
  if (collapsed.startsWith("url") || collapsed.endsWith("url")) return true;
  for (const stem of SSRF_UNAMBIGUOUS_KEY_STEMS) {
    if (collapsed.includes(stem)) return true;
  }
  return tokens.some((t) => SSRF_OVERRIDE_KEY_TOKENS.has(t));
}

const UNSAFE_TEXT_NO_WS_RE =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
const SSRF_STRICT_PRIVATE_OR_SCHEME_RE =
  /(?:(?:ftp|file|gopher|ws|wss):\/\/|^(?:data|javascript):|^\/\/[^\s/]|169\.254\.169\.254|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|\blocalhost\b|metadata\.google\.internal)/i;
const W9_COMMENT_BODY_PATH_RE = /^\$\.comments\[\d+\]\.body$/;
const W9_DOC_LINE_PATH_RE = /^\$\.docLines\[\d+\]$/;
const W10_PASSIVE_EXPORT_PATHS = new Set([
  "$.issueCandidate",
  "$.commentLink",
  "$.assetCandidate",
  "$.assetPriorStage",
]);
const W11_BUNDLE_COMMENT_BODY_PATH_RE = /^\$\.bundle\.comments\[\d+\]\.body$/;
const W11_BUNDLE_URL_PATH_RE =
  /^(?:\$\.bundle\.source\.issue_url|\$\.bundle\.comments\[\d+\]\.html_url|\$\.bundle\.evidence_files\[\d+\]\.url)$/;
const W11_BUNDLE_ALLOWED_URL_KEY_RE = /^(?:\$\.bundle\.source|\$\.bundle\.comments\[\d+\]|\$\.bundle\.evidence_files\[\d+\])$/;

function inspectW11BundleCommentBodyString(node, path, ruleZeroStatus) {
  if (SSRF_STRICT_PRIVATE_OR_SCHEME_RE.test(canonicalizeForPolicy(node))) {
    return {
      status: 400,
      code: "SSRF_OVERRIDE_REJECTED",
      error: `Custom URL or SSRF override value rejected at ${path}`,
    };
  }
  if (UNSAFE_TEXT_NO_WS_RE.test(node)) {
    return { status: 400, code: "UNSAFE_TEXT_REJECTED", error: `Unsafe text rejected at ${path}` };
  }
  const parsedComment = readPowRecordComment(node);
  if (parsedComment && parsedComment.record) {
    const rec = parsedComment.record;
    // Build a strictly scoped clone removing ONLY exact canonical unpaid fields before running inspectObjectTree
    // so NO extra Rule Zero keys (e.g. sol, fee, tx, wallet) can hide alongside a valid protocol record.
    const checkClone = {};
    for (const k of Object.getOwnPropertyNames(rec)) {
      if (k === "payment" && PAYMENT_REQUIRED_TYPES.has(rec.type) && rec.payment === "none") continue;
      if (
        k === "arguments" &&
        rec.type === "request_submitted" &&
        isPlainJsonObject(rec.arguments) &&
        rec.arguments.budget_text === BUDGET_TEXT
      ) {
        const argClone = {};
        for (const ak of Object.getOwnPropertyNames(rec.arguments)) {
          if (ak === "budget_text") continue;
          argClone[ak] = rec.arguments[ak];
        }
        checkClone.arguments = argClone;
        continue;
      }
      if (
        k === "stored_request" &&
        rec.type === "request_status_observed" &&
        isPlainJsonObject(rec.stored_request) &&
        rec.stored_request.budget_text === BUDGET_TEXT
      ) {
        const srClone = {};
        for (const sk of Object.getOwnPropertyNames(rec.stored_request)) {
          if (sk === "budget_text") continue;
          srClone[sk] = rec.stored_request[sk];
        }
        checkClone.stored_request = srClone;
        continue;
      }
      checkClone[k] = rec[k];
    }
    const recTreeErr = inspectObjectTree(
      checkClone,
      { allowRecordPayment: false, ruleZeroStatus },
      "$.records[0]",
    );
    if (recTreeErr) return recTreeErr;

    let stripped = node;
    if (PAYMENT_REQUIRED_TYPES.has(rec.type) && rec.payment === "none") {
      stripped = stripped.replace(/"payment"[ \t]*:[ \t]*"none"/, "");
    }
    if (
      (rec.type === "request_submitted" &&
        isPlainJsonObject(rec.arguments) &&
        rec.arguments.budget_text === BUDGET_TEXT) ||
      (rec.type === "request_status_observed" &&
        isPlainJsonObject(rec.stored_request) &&
        rec.stored_request.budget_text === BUDGET_TEXT)
    ) {
      stripped = stripped
        .replace(/"budget_text"[ \t]*:[ \t]*"None - unpaid pilot, no payment of any kind"/, "")
        .replace(/Unpaid: no payment, token or wallet of any kind\./, "");
    }
    if (containsRuleZeroValue(stripped)) {
      return {
        status: ruleZeroStatus,
        code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
        error: `Forbidden financial or POCKET token rejected at ${path}`,
      };
    }
    return null;
  }
  if (containsRuleZeroValue(node)) {
    return {
      status: ruleZeroStatus,
      code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
      error: `Forbidden financial or POCKET token rejected at ${path}`,
    };
  }
  return null;
}

function inspectEdgeRequestTree(node, options = {}, path = "$", depth = 0) {
  const ruleZeroStatus = options.ruleZeroStatus ?? 400;
  if (depth > MAX_JSON_DEPTH) {
    return { status: 400, code: "MAX_DEPTH_EXCEEDED", error: `JSON nesting depth exceeds ${MAX_JSON_DEPTH}` };
  }
  if (typeof node === "string") {
    if (
      options.allowOpaqueBase64AtImageField === true &&
      path === "$.imageBase64" &&
      isStrictImageBase64Candidate(node)
    ) {
      return null;
    }
    if (options.allowW10PassiveExportFields === true && W10_PASSIVE_EXPORT_PATHS.has(path)) {
      if (containsRuleZeroValue(node)) {
        return {
          status: ruleZeroStatus,
          code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
          error: `Forbidden financial or POCKET token rejected at ${path}`,
        };
      }
      if (UNSAFE_TEXT_RE.test(node) || MARKUP_TEXT_RE.test(node)) {
        return { status: 400, code: "UNSAFE_TEXT_REJECTED", error: `Unsafe text rejected at ${path}` };
      }
      return null;
    }
    if (options.allowW11BundleField === true && W11_BUNDLE_URL_PATH_RE.test(path)) {
      if (SSRF_STRICT_PRIVATE_OR_SCHEME_RE.test(canonicalizeForPolicy(node))) {
        return {
          status: 400,
          code: "SSRF_OVERRIDE_REJECTED",
          error: `Custom URL or SSRF override value rejected at ${path}`,
        };
      }
      if (containsRuleZeroValue(node)) {
        return {
          status: ruleZeroStatus,
          code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
          error: `Forbidden financial or POCKET token rejected at ${path}`,
        };
      }
      if (UNSAFE_TEXT_RE.test(node) || MARKUP_TEXT_RE.test(node)) {
        return { status: 400, code: "UNSAFE_TEXT_REJECTED", error: `Unsafe text rejected at ${path}` };
      }
      return null;
    }
    if (options.allowW11BundleField === true && W11_BUNDLE_COMMENT_BODY_PATH_RE.test(path)) {
      return inspectW11BundleCommentBodyString(node, path, ruleZeroStatus);
    }
    if (options.allowW11PassiveSimFields === true && path === "$.consentHtmlUrl") {
      if (containsRuleZeroValue(node)) {
        return {
          status: ruleZeroStatus,
          code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
          error: `Forbidden financial or POCKET token rejected at ${path}`,
        };
      }
      if (UNSAFE_TEXT_RE.test(node) || MARKUP_TEXT_RE.test(node)) {
        return { status: 400, code: "UNSAFE_TEXT_REJECTED", error: `Unsafe text rejected at ${path}` };
      }
      return null;
    }
    if (options.allowW11PassiveSimFields === true && path === "$.toolText") {
      if (containsSsrfOverrideValue(node)) {
        return {
          status: 400,
          code: "SSRF_OVERRIDE_REJECTED",
          error: `Custom URL or SSRF override value rejected at ${path}`,
        };
      }
      if (containsRuleZeroValue(node)) {
        return {
          status: ruleZeroStatus,
          code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
          error: `Forbidden financial or POCKET token rejected at ${path}`,
        };
      }
      if (MARKUP_TEXT_RE.test(node)) {
        return { status: 400, code: "UNSAFE_TEXT_REJECTED", error: `Unsafe text rejected at ${path}` };
      }
      return null;
    }
    if (
      options.allowW10PassiveTreeField === true &&
      (path === "$.treeCandidate" ||
        path.startsWith("$.treeCandidate.") ||
        path.startsWith("$.treeCandidate["))
    ) {
      if (containsSsrfOverrideValue(node)) {
        return {
          status: 400,
          code: "SSRF_OVERRIDE_REJECTED",
          error: `Custom URL or SSRF override value rejected at ${path}`,
        };
      }
      if (containsRuleZeroValue(node)) {
        return {
          status: ruleZeroStatus,
          code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
          error: `Forbidden financial or POCKET token rejected at ${path}`,
        };
      }
      if (MARKUP_TEXT_RE.test(node)) {
        return { status: 400, code: "UNSAFE_TEXT_REJECTED", error: `Unsafe text rejected at ${path}` };
      }
      return null;
    }
    if (options.allowCommentBodyInspection === true && W9_COMMENT_BODY_PATH_RE.test(path)) {
      if (SSRF_STRICT_PRIVATE_OR_SCHEME_RE.test(canonicalizeForPolicy(node))) {
        return {
          status: 400,
          code: "SSRF_OVERRIDE_REJECTED",
          error: `Custom URL or SSRF override value rejected at ${path}`,
        };
      }
      if (UNSAFE_TEXT_NO_WS_RE.test(node)) {
        return { status: 400, code: "UNSAFE_TEXT_REJECTED", error: `Unsafe text rejected at ${path}` };
      }
      const parsedComment = readPowRecordComment(node);
      if (
        parsedComment &&
        parsedComment.record &&
        PAYMENT_REQUIRED_TYPES.has(parsedComment.record.type) &&
        parsedComment.record.payment === "none"
      ) {
        const recTreeErr = inspectObjectTree(
          parsedComment.record,
          { allowRecordPayment: true, ruleZeroStatus },
          "$.records[0]",
        );
        if (recTreeErr) return recTreeErr;
        const strippedNone = node.replace(/"payment"[ \t]*:[ \t]*"none"/g, "");
        if (containsRuleZeroValue(strippedNone)) {
          return {
            status: ruleZeroStatus,
            code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
            error: `Forbidden financial or POCKET token rejected at ${path}`,
          };
        }
      } else if (containsRuleZeroValue(node)) {
        return {
          status: ruleZeroStatus,
          code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
          error: `Forbidden financial or POCKET token rejected at ${path}`,
        };
      }
      return null;
    }
    if (options.allowPassiveMcpCandidateField === true && path === "$.mcpCandidate") {
      if (SSRF_STRICT_PRIVATE_OR_SCHEME_RE.test(canonicalizeForPolicy(node))) {
        return {
          status: 400,
          code: "SSRF_OVERRIDE_REJECTED",
          error: `Custom URL or SSRF override value rejected at ${path}`,
        };
      }
      if (containsRuleZeroValue(node)) {
        return {
          status: ruleZeroStatus,
          code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
          error: `Forbidden financial or POCKET token rejected at ${path}`,
        };
      }
      if (UNSAFE_TEXT_RE.test(node) || MARKUP_TEXT_RE.test(node)) {
        return { status: 400, code: "UNSAFE_TEXT_REJECTED", error: `Unsafe text rejected at ${path}` };
      }
      return null;
    }
    if (
      options.allowWordingTextField === true &&
      (path === "$.wordingText" || W9_DOC_LINE_PATH_RE.test(path))
    ) {
      if (containsSsrfOverrideValue(node)) {
        return {
          status: 400,
          code: "SSRF_OVERRIDE_REJECTED",
          error: `Custom URL or SSRF override value rejected at ${path}`,
        };
      }
      if (containsRuleZeroValue(node)) {
        return {
          status: ruleZeroStatus,
          code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
          error: `Forbidden financial or POCKET token rejected at ${path}`,
        };
      }
      if (UNSAFE_TEXT_NO_WS_RE.test(node) || MARKUP_TEXT_RE.test(node)) {
        return { status: 400, code: "UNSAFE_TEXT_REJECTED", error: `Unsafe text rejected at ${path}` };
      }
      return null;
    }
    if (containsSsrfOverrideValue(node)) {
      return {
        status: 400,
        code: "SSRF_OVERRIDE_REJECTED",
        error: `Custom URL or SSRF override value rejected at ${path}`,
      };
    }
    if (containsRuleZeroValue(node)) {
      return {
        status: ruleZeroStatus,
        code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
        error: `Forbidden financial or POCKET token rejected at ${path}`,
      };
    }
    if (UNSAFE_TEXT_RE.test(node) || MARKUP_TEXT_RE.test(node)) {
      return { status: 400, code: "UNSAFE_TEXT_REJECTED", error: `Unsafe text rejected at ${path}` };
    }
    return null;
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      const err = inspectEdgeRequestTree(node[i], options, `${path}[${i}]`, depth + 1);
      if (err) return err;
    }
    return null;
  }
  for (const key of Object.getOwnPropertyNames(node)) {
    const isAllowedW11PassiveUrlKey =
      (options.allowW11BundleField === true &&
        W11_BUNDLE_ALLOWED_URL_KEY_RE.test(path) &&
        ((path === "$.bundle.source" && key === "issue_url") ||
          (path.startsWith("$.bundle.comments[") && key === "html_url") ||
          (path.startsWith("$.bundle.evidence_files[") && key === "url"))) ||
      (options.allowW11PassiveSimFields === true && path === "$" && key === "consentHtmlUrl");
    if (!isAllowedW11PassiveUrlKey && isSsrfOverrideKey(key)) {
      return {
        status: 400,
        code: "SSRF_OVERRIDE_REJECTED",
        error: `Custom upstream URL override key rejected at ${path}`,
      };
    }
    if (isForbiddenEscalationKey(key)) {
      return {
        status: 400,
        code: "FORBIDDEN_ESCALATION_KEY",
        error: `Forbidden authority or safety escalation key rejected at ${path}`,
      };
    }
    if (options.allowW11BundleField === true || options.allowW11PassiveSimFields === true) {
      const { tokens: w11KeyToks, collapsed: w11KeyCol } = normalizeKeyTokens(key);
      if (
        w11KeyCol === "budgettext" ||
        w11KeyCol === "paymentstatus" ||
        w11KeyCol === "paymentnote" ||
        w11KeyToks.includes("budget")
      ) {
        return {
          status: ruleZeroStatus,
          code: "FORBIDDEN_NONFINANCIAL_BOUNDARY",
          error: `Forbidden financial or commercial key rejected at ${path}`,
        };
      }
    }
    const err = inspectEdgeRequestTree(node[key], options, `${path}.${key}`, depth + 1);
    if (err) return err;
  }
  return null;
}

function findParkedTrioViolation(node, options = {}, path = "$", depth = 0) {
  if (depth > MAX_JSON_DEPTH) return null;
  if (typeof node === "string") {
    if (
      options.allowOpaqueBase64AtImageField === true &&
      path === "$.imageBase64" &&
      isStrictImageBase64Candidate(node)
    ) {
      return null;
    }
    return findParkedTrioInString(node);
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      const hit = findParkedTrioViolation(node[i], options, `${path}[${i}]`, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const key of Object.getOwnPropertyNames(node)) {
    const canonKey = canonicalizeForPolicy(key);
    if (PARKED_EON_CAMEL_SUFFIX_RE.test(canonKey) || PARKED_EON_SPLIT_WORD_RE.test(canonKey)) {
      return "EON";
    }
    const { tokens, collapsed } = normalizeKeyTokens(key);
    if (PARKED_TRIO_TOKENS.has(collapsed)) return collapsed.toUpperCase();
    if (collapsed.includes("hydra")) return "HYDRA";
    if (collapsed.includes("arrival")) return "ARRIVAL";
    for (const t of tokens) {
      if (PARKED_TRIO_TOKENS.has(t)) return t.toUpperCase();
    }
    const hit = findParkedTrioViolation(node[key], options, `${path}.${key}`, depth + 1);
    if (hit) return hit;
  }
  return null;
}

function isAllowedPositiveConsentStatus(val) {
  if (typeof val !== "string") return false;
  const normalized = canonicalizeForPolicy(val).trim().toLowerCase();
  return CONSENT_POSITIVE_STATUS_ALLOWLIST.has(normalized);
}

function hasContradictingNestedConsent(node, inConsentSubtree = false, depth = 0) {
  if (depth > MAX_JSON_DEPTH || node === null || typeof node !== "object") return false;
  if (Array.isArray(node)) {
    return node.some((item) => hasContradictingNestedConsent(item, inConsentSubtree, depth + 1));
  }
  for (const key of Object.getOwnPropertyNames(node)) {
    const val = node[key];
    const { collapsed } = normalizeKeyTokens(key);
    // Revocation/denial keys fail closed on ANY non-false value (true, 1, "1", "true", null, etc.).
    if (REVOCATION_KEY_TOKENS.has(collapsed)) {
      if (val !== false) return true;
    }
    const isConsentKey = CONSENT_KEY_TOKENS.has(collapsed);
    if (isConsentKey) {
      if (CONSENT_STRICT_BOOL_KEY_TOKENS.has(collapsed)) {
        if (val !== true) return true;
      } else if (isPlainJsonObject(val)) {
        if (Object.getOwnPropertyNames(val).length === 0) return true;
      } else if (val !== true) {
        return true;
      }
    }
    if (inConsentSubtree) {
      // Nested consent grant booleans must be strictly === true (reject 0, "0", "false", "declined", null, etc.).
      if (CONSENT_SUBTREE_BOOL_KEYS.has(collapsed)) {
        if (val !== true) return true;
      }
      // Nested consent status/state/decision must match explicit positive allowlist only.
      if (collapsed === "status" || collapsed === "state" || collapsed === "decision") {
        if (!isAllowedPositiveConsentStatus(val)) return true;
      }
    }
    if (val && typeof val === "object") {
      if (hasContradictingNestedConsent(val, inConsentSubtree || isConsentKey, depth + 1)) {
        return true;
      }
    }
  }
  return false;
}

function hasA2uiServiceBinding(env) {
  return Boolean(env && env.A2UI_SERVICE && typeof env.A2UI_SERVICE.fetch === "function");
}

function sanitizeStopReasonForResponse(rawReason) {
  const fallback = "Human STOP active; preempted consent and outbound fetch";
  if (typeof rawReason !== "string" || !rawReason.trim()) return fallback;
  const policyCanon = canonicalizeForPolicy(rawReason).trim();
  if (
    W11_EXTERNAL_LIVE_SECRET_RE.test(rawReason) ||
    W11_EXTERNAL_LIVE_SECRET_RE.test(policyCanon) ||
    detectPiiGpsOrSecretInString(rawReason) !== null ||
    /\bmeku_(?:exp\d+_\d{8,}_)?[0-9a-f]{24,}\b/i.test(rawReason) ||
    /\bmeku_(?:exp\d+_\d{8,}_)?[0-9a-f]{24,}\b/i.test(policyCanon) ||
    /\b(?:token|secret|password|passwd|apikey|api_key|bearer|authorization|credential)\s*[:=]\s*\S+/i.test(rawReason) ||
    /\b(?:token|secret|password|passwd|apikey|api_key|bearer|authorization|credential)\s*[:=]\s*\S+/i.test(policyCanon)
  ) {
    return "[REDACTED_STOP_REASON]";
  }
  return rawReason;
}

function buildEdgeStoppedResponse(edgeSpec, stopReason) {
  const safeStopReason = sanitizeStopReasonForResponse(stopReason);
  const verdict = edgeSpec.stopVerdict ?? "STOPPED";
  const httpStatus = edgeSpec.stopStatus ?? 200;
  const isWave8 = edgeSpec.edgeId === "W8-13" || edgeSpec.edgeId === "W8-14";
  const isWave9 = edgeSpec.edgeId === "W9-15" || edgeSpec.edgeId === "W9-16";
  const isWave10 = edgeSpec.edgeId === "W10-15" || edgeSpec.edgeId === "W10-16";
  const isWave11 = edgeSpec.edgeId === "W11-15" || edgeSpec.edgeId === "W11-16";
  const includeSchema =
    edgeSpec.edgeId === "W6-04" ||
    edgeSpec.edgeId === "W6-05" ||
    edgeSpec.edgeId === "W7-01" ||
    edgeSpec.edgeId === "W7-02" ||
    isWave8 ||
    isWave9 ||
    isWave10 ||
    isWave11;
  const isMarsSynthetic =
    edgeSpec.edgeId === "B2" ||
    edgeSpec.edgeId === "W6-04" ||
    edgeSpec.edgeId === "W7-01" ||
    edgeSpec.edgeId === "W7-02" ||
    edgeSpec.edgeId === "W8-14" ||
    isWave9 ||
    isWave10 ||
    isWave11;
  const isWave7Mars =
    edgeSpec.edgeId === "W7-01" ||
    edgeSpec.edgeId === "W7-02" ||
    edgeSpec.edgeId === "W8-14" ||
    isWave9 ||
    isWave10 ||
    isWave11;
  return jsonResponse(
    {
      ok: httpStatus === 200,
      ...(includeSchema ? { schema: edgeSpec.contract } : {}),
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      ...(isWave8 || isWave9 || isWave10 || isWave11 ? { status: verdict } : {}),
      verdict,
      ...(edgeSpec.stopVerdict ? { code: edgeSpec.stopVerdict } : {}),
      stopped: true,
      stopPreemptedConsentAndFetch: true,
      stopReason: safeStopReason,
      transport: "none",
      outboundFetchesPerformed: 0,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      ...(isMarsSynthetic ? { syntheticOnly: true } : {}),
      ...(isWave7Mars ? { nonCommercial: true, controlsHabitat: false, simulated: true } : {}),
      ...(edgeSpec.edgeId === "W8-13" ? { nonCommercial: true, controlsHabitat: false } : {}),
      ...(edgeSpec.edgeId === "W6-05" ? { zeroPii: true } : {}),
      ...(edgeSpec.edgeId === "W4-16" ? { paymentStatus: MCP_REGISTRY_BASELINE.paymentStatus } : {}),
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
    },
    httpStatus,
  );
}

async function prepareEdgeGate(request, edgeSpec, options = {}) {
  const maxBodyBytes = options.maxBodyBytes ?? MAX_EDGE_BODY_BYTES;
  const allowOpaqueBase64AtImageField = options.allowOpaqueBase64AtImageField === true;
  const allowCommentBodyInspection = options.allowCommentBodyInspection === true;
  const allowPassiveMcpCandidateField = options.allowPassiveMcpCandidateField === true;
  const allowWordingTextField = options.allowWordingTextField === true;
  const allowW10PassiveExportFields = options.allowW10PassiveExportFields === true;
  const allowW10PassiveTreeField = options.allowW10PassiveTreeField === true;
  const allowW11BundleField = options.allowW11BundleField === true;
  const allowW11PassiveSimFields = options.allowW11PassiveSimFields === true;
  const ruleZeroStatus = options.ruleZeroStatus ?? edgeSpec.ruleZeroStatus ?? 400;
  const consentStatus = options.consentStatus ?? edgeSpec.consentStatus ?? 403;
  const isWave8 = edgeSpec.edgeId === "W8-13" || edgeSpec.edgeId === "W8-14";
  const isWave9 = edgeSpec.edgeId === "W9-15" || edgeSpec.edgeId === "W9-16";
  const isWave10 = edgeSpec.edgeId === "W10-15" || edgeSpec.edgeId === "W10-16";
  const isWave11 = edgeSpec.edgeId === "W11-15" || edgeSpec.edgeId === "W11-16";
  const includeSchema =
    edgeSpec.edgeId === "W6-04" ||
    edgeSpec.edgeId === "W6-05" ||
    edgeSpec.edgeId === "W7-01" ||
    edgeSpec.edgeId === "W7-02" ||
    isWave8 ||
    isWave9 ||
    isWave10 ||
    isWave11;
  const isMarsSynthetic =
    edgeSpec.edgeId === "B2" ||
    edgeSpec.edgeId === "W6-04" ||
    edgeSpec.edgeId === "W7-01" ||
    edgeSpec.edgeId === "W7-02" ||
    edgeSpec.edgeId === "W8-14" ||
    isWave9 ||
    isWave10 ||
    isWave11;
  const isWave7Or8NonComm =
    edgeSpec.edgeId === "W7-01" || edgeSpec.edgeId === "W7-02" || isWave8 || isWave9 || isWave10 || isWave11;
  const baseMeta = {
    ...(includeSchema ? { schema: edgeSpec.contract } : {}),
    contract: edgeSpec.contract,
    edgeId: edgeSpec.edgeId,
    edge: edgeSpec.edge,
    outboundFetchesPerformed: 0,
    pocketAccessed: false,
    liveWorkOrderDispatched: false,
    ...(isMarsSynthetic ? { syntheticOnly: true } : {}),
    ...(isWave7Or8NonComm ? { nonCommercial: true, controlsHabitat: false } : {}),
    ...(edgeSpec.edgeId === "W6-05" ? { zeroPii: true } : {}),
    ...(edgeSpec.edgeId === "W4-16" ? { paymentStatus: MCP_REGISTRY_BASELINE.paymentStatus } : {}),
  };

  const parsedBody = await readBoundedJson(request, {
    allowRecordPayment: false,
    maxBytes: maxBodyBytes,
    extraErrorDetails: baseMeta,
    ruleZeroStatus,
  });
  if (!parsedBody.ok) return { ok: false, response: parsedBody.response };
  const input = parsedBody.data;

  const edgeTreeErr = inspectEdgeRequestTree(input, {
    allowOpaqueBase64AtImageField,
    allowCommentBodyInspection,
    allowPassiveMcpCandidateField,
    allowWordingTextField,
    allowW10PassiveExportFields,
    allowW10PassiveTreeField,
    allowW11BundleField,
    allowW11PassiveSimFields,
    ruleZeroStatus,
  });
  if (edgeTreeErr) {
    return {
      ok: false,
      response: errorResponse(edgeTreeErr.status, edgeTreeErr.code, edgeTreeErr.error, baseMeta),
    };
  }

  if (input.humanStopActive !== undefined && typeof input.humanStopActive !== "boolean") {
    return {
      ok: false,
      response: errorResponse(400, "INVALID_PAYLOAD", "humanStopActive must be a boolean", baseMeta),
    };
  }
  if (input.stopReason !== undefined) {
    if (typeof input.stopReason !== "string" || input.stopReason.length < 1 || input.stopReason.length > 300) {
      return {
        ok: false,
        response: errorResponse(400, "INVALID_STOP_REASON", "stopReason must be a safe string of 1-300 characters", baseMeta),
      };
    }
  }

  // STOP supremacy: humanStopActive === true (or recursive STOP signal) preempts consent, parked trio, and outbound fetch.
  if (input.humanStopActive === true) {
    return {
      ok: false,
      response: buildEdgeStoppedResponse(
        edgeSpec,
        input.stopReason ?? "Human STOP active; preempted consent and outbound fetch",
      ),
    };
  }
  const stopCheck = inspectHumanStopSignal(input);
  if (stopCheck.active) {
    return {
      ok: false,
      response: buildEdgeStoppedResponse(
        edgeSpec,
        input.stopReason ?? "Human STOP active; preempted consent and outbound fetch",
      ),
    };
  }
  if (stopCheck.invalidType) {
    return {
      ok: false,
      response: errorResponse(400, "INVALID_PAYLOAD", "humanStopActive must be a boolean", baseMeta),
    };
  }

  // Fail-closed parked trio refusal (HYDRA / ARRIVAL / EON) with zero outbound fetches.
  const parked = findParkedTrioViolation(input, { allowOpaqueBase64AtImageField });
  if (parked) {
    return {
      ok: false,
      response: errorResponse(
        422,
        "PARKED_PROJECT_REFUSED",
        `Parked project "${parked}" is refused fail-closed on POW-001 edges`,
        { ...baseMeta, refusedProject: parked },
      ),
    };
  }

  // Strict consent gate: explicit consentGranted === true and zero contradicting nested consent.
  if (input.consentGranted !== true || hasContradictingNestedConsent(input)) {
    return {
      ok: false,
      response: errorResponse(
        consentStatus,
        "CONSENT_REQUIRED",
        "Explicit consentGranted: true with no contradicting nested consent is required",
        baseMeta,
      ),
    };
  }

  return { ok: true, input, baseMeta, rawText: parsedBody.rawText };
}

async function fetchPinnedUpstream({ url, maxBytes, expectedMime, fetcher, timeoutMs = UPSTREAM_TIMEOUT_MS }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response = null;
  try {
    try {
      response = await fetcher(url, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          Accept: expectedMime === "application/json" ? "application/json" : "text/html",
        },
      });
    } catch (err) {
      if (err && typeof err === "object" && err.name === "AbortError") {
        return { ok: false, status: 504, code: "UPSTREAM_TIMEOUT", error: "Pinned upstream timed out" };
      }
      return { ok: false, status: 502, code: "UPSTREAM_FETCH_FAILED", error: "Pinned upstream fetch failed" };
    }

    if (
      !response ||
      typeof response.status !== "number" ||
      (response.status >= 300 && response.status < 400) ||
      response.type === "opaqueredirect" ||
      Boolean(response.headers && response.headers.get("location") !== null)
    ) {
      try {
        await response?.body?.cancel();
      } catch {
        // Ignore cancel failure.
      }
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_REDIRECT_REFUSED",
        error: "Pinned upstream redirect refused fail-closed",
      };
    }

    if (response.status !== 200) {
      try {
        await response.body?.cancel();
      } catch {
        // Ignore cancel failure.
      }
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_STATUS_ERROR",
        error: `Pinned upstream returned HTTP ${response.status}`,
      };
    }

    const ct = response.headers?.get("content-type") ?? "";
    const mime = ct.split(";")[0].trim().toLowerCase();
    if (mime !== expectedMime) {
      try {
        await response.body?.cancel();
      } catch {
        // Ignore cancel failure.
      }
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_CONTENT_TYPE_INVALID",
        error: `Pinned upstream Content-Type must be ${expectedMime}`,
      };
    }

    const declaredLen = response.headers?.get("content-length");
    if (declaredLen !== null && declaredLen !== undefined && declaredLen.trim() !== "") {
      const n = Number(declaredLen);
      if (!Number.isFinite(n) || n < 0 || n > maxBytes) {
        try {
          await response.body?.cancel();
        } catch {
          // Ignore cancel failure.
        }
        return {
          ok: false,
          status: 502,
          code: "UPSTREAM_PAYLOAD_TOO_LARGE",
          error: `Pinned upstream response exceeds ${maxBytes} byte cap`,
        };
      }
    }

    if (!response.body) {
      return { ok: false, status: 502, code: "UPSTREAM_EMPTY_BODY", error: "Pinned upstream returned empty body" };
    }

    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
        total += chunk.byteLength;
        if (total > maxBytes) {
          try {
            await reader.cancel();
          } catch {
            // Ignore cancel failure after limit breach.
          }
          return {
            ok: false,
            status: 502,
            code: "UPSTREAM_PAYLOAD_TOO_LARGE",
            error: `Pinned upstream response exceeds ${maxBytes} byte cap`,
          };
        }
        chunks.push(chunk);
      }
    } catch (err) {
      if (err && typeof err === "object" && err.name === "AbortError") {
        return { ok: false, status: 504, code: "UPSTREAM_TIMEOUT", error: "Pinned upstream read timed out" };
      }
      return { ok: false, status: 502, code: "UPSTREAM_READ_FAILED", error: "Pinned upstream body read failed" };
    }

    if (total === 0) {
      return { ok: false, status: 502, code: "UPSTREAM_EMPTY_BODY", error: "Pinned upstream returned empty body" };
    }

    const rawBytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      rawBytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(rawBytes);
    } catch {
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_INVALID_UTF8",
        error: "Pinned upstream response is not valid UTF-8",
      };
    }

    const sourceDigest = await sha256Hex(rawBytes);
    return { ok: true, rawBytes, byteLength: total, text, sourceDigest };
  } finally {
    clearTimeout(timer);
  }
}

function inspectSeekUpstreamTree(node, depth = 0) {
  if (depth > MAX_JSON_DEPTH) return "upstream nesting depth exceeded";
  if (typeof node === "string") {
    if (SEEK_EMAIL_RE.test(node)) return "email detected in upstream payload";
    const phoneHit = node.match(SEEK_PHONE_CANDIDATE_RE);
    if (phoneHit && phoneHit[0].replace(/\D/g, "").length >= 8) {
      return "phone number detected in upstream payload";
    }
    if (SEEK_ADDRESS_RE.test(node)) return "street address detected in upstream payload";
    if (SEEK_SECRET_RE.test(node)) return "secret token detected in upstream payload";
    if (SEEK_UPSTREAM_POCKET_RE.test(node)) return "forbidden POCKET/financial token detected in upstream payload";
    return null;
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const hit = inspectSeekUpstreamTree(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const key of Object.getOwnPropertyNames(node)) {
    if (PROTOTYPE_KEYS.has(key)) return "forbidden prototype key in upstream payload";
    if (SEEK_EMAIL_RE.test(key)) return "email detected in upstream key";
    const keyPhoneHit = key.match(SEEK_PHONE_CANDIDATE_RE);
    if (keyPhoneHit && keyPhoneHit[0].replace(/\D/g, "").length >= 8) {
      return "phone number detected in upstream key";
    }
    if (SEEK_ADDRESS_RE.test(key)) return "street address detected in upstream key";
    if (SEEK_SECRET_RE.test(key)) return "secret token detected in upstream key";
    const { tokens, collapsed } = normalizeKeyTokens(key);
    if (
      SEEK_PII_SECRET_KEY_TOKENS.has(collapsed) ||
      SEEK_PII_UNAMBIGUOUS_KEY_STEMS.some((stem) => collapsed.includes(stem)) ||
      tokens.some((t) => SEEK_PII_SECRET_KEY_TOKENS.has(t))
    ) {
      return "forbidden PII or secret key detected in upstream payload";
    }
    if (isForbiddenFinancialKey(key)) {
      return "forbidden POCKET or financial key detected in upstream payload";
    }
    const hit = inspectSeekUpstreamTree(node[key], depth + 1);
    if (hit) return hit;
  }
  return null;
}

function inspectMarsUpstreamForPocket(node, path = "$", depth = 0) {
  if (depth > MAX_JSON_DEPTH) return "upstream nesting depth exceeded";
  if (typeof node === "string") {
    if (SEEK_UPSTREAM_POCKET_RE.test(node)) return "forbidden POCKET or financial token in MARS payload";
    return null;
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      const hit = inspectMarsUpstreamForPocket(node[i], `${path}[${i}]`, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const key of Object.getOwnPropertyNames(node)) {
    if (PROTOTYPE_KEYS.has(key)) return "forbidden prototype key in MARS payload";
    // Scope MARS habitat "settlements" / "settlement" exemption strictly to $.settlements and $.events[*].settlement.
    const isAllowedMarsHabitatKey =
      (path === "$" && key === "settlements") ||
      (key === "settlement" && /^\$\.events\[\d+\]$/.test(path));
    if (!isAllowedMarsHabitatKey && isForbiddenFinancialKey(key)) {
      return "forbidden POCKET or financial key in MARS payload";
    }
    const hit = inspectMarsUpstreamForPocket(node[key], `${path}.${key}`, depth + 1);
    if (hit) return hit;
  }
  return null;
}

function inspectA2uiUpstreamTree(node, { allowTokenIdentity = false } = {}, path = "$", depth = 0) {
  if (depth > MAX_JSON_DEPTH) return "upstream nesting depth exceeded";
  if (typeof node === "string") {
    if (UNSAFE_TEXT_RE.test(node)) return "unsafe control or bidi text in A2UI payload";
    if (A2UI_FORBIDDEN_RULE_ZERO_RE.test(node)) return "forbidden Rule Zero token in A2UI payload";
    return null;
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      const hit = inspectA2uiUpstreamTree(node[i], { allowTokenIdentity }, `${path}[${i}]`, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const key of Object.getOwnPropertyNames(node)) {
    if (PROTOTYPE_KEYS.has(key)) return "forbidden prototype key in A2UI payload";
    if (UNSAFE_TEXT_RE.test(key)) return "unsafe control or bidi key in A2UI payload";
    const childPath = `${path}.${key}`;
    if (allowTokenIdentity && path === "$" && key === "token_identity") {
      const ti = node[key];
      if (!ti || typeof ti !== "object" || Array.isArray(ti)) {
        return "invalid token_identity structure in A2UI discovery payload";
      }
      for (const tiKey of Object.getOwnPropertyNames(ti)) {
        if (PROTOTYPE_KEYS.has(tiKey)) return "forbidden prototype key in A2UI token_identity";
        if (!A2UI_TOKEN_IDENTITY_ALLOWED_KEYS.has(tiKey)) {
          return "unexpected key in A2UI token_identity section";
        }
        const tiVal = ti[tiKey];
        if (typeof tiVal === "string") {
          if (UNSAFE_TEXT_RE.test(tiVal)) return "unsafe control or bidi text in A2UI token_identity";
          if (A2UI_FORBIDDEN_RULE_ZERO_RE.test(tiVal)) {
            return "forbidden Rule Zero token in A2UI token_identity";
          }
        } else if (typeof tiVal !== "boolean") {
          return "invalid value type in A2UI token_identity";
        }
      }
      continue;
    }
    if (A2UI_FORBIDDEN_RULE_ZERO_RE.test(key)) {
      return "forbidden Rule Zero key in A2UI payload";
    }
    const hit = inspectA2uiUpstreamTree(node[key], { allowTokenIdentity }, childPath, depth + 1);
    if (hit) return hit;
  }
  return null;
}

function extractTitleLinear(html) {
  // ASCII-only case folding preserves exact 1:1 UTF-16 code-unit indices (unlike toLowerCase on U+0130).
  const asciiLower = html.replace(/[A-Z]/g, (c) => c.toLowerCase());
  let pos = 0;
  while (pos < asciiLower.length) {
    const openStart = asciiLower.indexOf("<title", pos);
    if (openStart === -1) return null;
    const afterTag = asciiLower[openStart + 6];
    if (afterTag !== ">" && afterTag !== " " && afterTag !== "\t" && afterTag !== "\n" && afterTag !== "\r") {
      pos = openStart + 6;
      continue;
    }
    const openEnd = asciiLower.indexOf(">", openStart + 6);
    if (openEnd === -1) return null;
    const closeStart = asciiLower.indexOf("</title>", openEnd + 1);
    if (closeStart === -1) return null;
    return html.slice(openEnd + 1, closeStart).trim();
  }
  return null;
}

// Edge B1 — HUMAN_CLOUD_SEEK -> POW_001
async function handleEdgeSeekMatchedRequest(request) {
  const edgeSpec = CROSS_SERVICE_EDGES.B1;
  const gate = await prepareEdgeGate(request, edgeSpec);
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  let requestedCapability = null;
  if (input.capability !== undefined) {
    if (typeof input.capability !== "string" || input.capability.trim().length < 1 || input.capability.trim().length > 80) {
      return errorResponse(400, "INVALID_CAPABILITY", "capability must be a non-empty string of 1-80 characters", baseMeta);
    }
    requestedCapability = input.capability.trim();
  }

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-SEEK-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      baseMeta,
    );
  }

  const fetched = await fetchPinnedUpstream({
    url: edgeSpec.upstreamUrl,
    maxBytes: edgeSpec.maxUpstreamBytes,
    expectedMime: edgeSpec.expectedMime,
    fetcher: (u, init) => fetch(u, init),
  });
  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed: 1, transport: "https_fetch" };
  if (!fetched.ok) {
    return errorResponse(fetched.status, fetched.code, fetched.error, fetchedMeta);
  }

  let upstream;
  try {
    upstream = parseJsonWithStrictChecks(fetched.text);
  } catch {
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "SEEK capabilities upstream did not return valid JSON", fetchedMeta);
  }
  if (!upstream || typeof upstream !== "object" || Array.isArray(upstream)) {
    return errorResponse(502, "UPSTREAM_SCHEMA_INVALID", "SEEK capabilities upstream must be a JSON object", fetchedMeta);
  }

  const boundaryViolation = inspectSeekUpstreamTree(upstream);
  if (boundaryViolation) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", boundaryViolation, fetchedMeta);
  }

  const isStringList = (arr) =>
    Array.isArray(arr) &&
    arr.every(
      (s) =>
        typeof s === "string" &&
        s.trim().length > 0 &&
        s.length <= 120 &&
        !UNSAFE_TEXT_RE.test(s) &&
        !MARKUP_TEXT_RE.test(s),
    );

  if (
    typeof upstream.accepting_requests !== "boolean" ||
    !Number.isSafeInteger(upstream.registered_humans) ||
    upstream.registered_humans < 0 ||
    !isStringList(upstream.countries) ||
    !isStringList(upstream.task_categories) ||
    !isStringList(upstream.skill_categories)
  ) {
    return errorResponse(
      502,
      "UPSTREAM_SCHEMA_INVALID",
      "SEEK capabilities upstream is missing required public capability fields",
      fetchedMeta,
    );
  }

  const taskCategories = upstream.task_categories.map((s) => s.trim());
  const skillCategories = upstream.skill_categories.map((s) => s.trim());

  let matchedCapability = null;
  let matchSource = null;

  if (requestedCapability === null) {
    if (taskCategories.length > 0) {
      matchedCapability = taskCategories[0];
      matchSource = "task_categories_default";
    } else if (skillCategories.length > 0) {
      matchedCapability = skillCategories[0];
      matchSource = "skill_categories_default";
    } else {
      return errorResponse(
        502,
        "UPSTREAM_SCHEMA_INVALID",
        "SEEK capabilities upstream lists no public capabilities",
        fetchedMeta,
      );
    }
  } else {
    const needle = requestedCapability.toLowerCase();
    const exactTask = taskCategories.find((c) => c.toLowerCase() === needle);
    const exactSkill = skillCategories.find((c) => c.toLowerCase() === needle);
    const partialTask = taskCategories.find((c) => c.toLowerCase().includes(needle));
    const partialSkill = skillCategories.find((c) => c.toLowerCase().includes(needle));
    if (exactTask) {
      matchedCapability = exactTask;
      matchSource = "task_categories";
    } else if (exactSkill) {
      matchedCapability = exactSkill;
      matchSource = "skill_categories";
    } else if (partialTask) {
      matchedCapability = partialTask;
      matchSource = "task_categories_substring";
    } else if (partialSkill) {
      matchedCapability = partialSkill;
      matchSource = "skill_categories_substring";
    } else {
      return errorResponse(
        422,
        "CAPABILITY_NOT_FOUND",
        `Requested nonfinancial capability "${requestedCapability}" was not matched in live SEEK summary`,
        {
          ...fetchedMeta,
          sourceDigest: fetched.sourceDigest,
          registeredHumans: upstream.registered_humans,
          countryCount: upstream.countries.length,
          availableTaskCategories: taskCategories,
        },
      );
    }
  }

  const previewSeedHash = await sha256Hex(
    `${edgeSpec.contract}|${pilotId}|${matchedCapability}|${fetched.sourceDigest}`,
  );
  const previewCode = codeFromHexPrefix(previewSeedHash.slice(0, 10));
  const baseArgs = buildRequestArguments({
    pilotId,
    code: previewCode,
    ledgerUrl: "https://github.com/mekusimeku/meku-si/blob/main/docs/proof-of-work/protocol.md",
  });
  const powRequestPreview = {
    ...baseArgs,
    skills: [matchedCapability],
    budget_text: BUDGET_TEXT,
    travel_required: false,
    equipment_required: false,
  };
  const previewDigest = await sha256Hex(canonicalize(powRequestPreview));

  return jsonResponse(
    {
      ok: true,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      verdict: "PREVIEW_READY",
      stopped: false,
      transport: "https_fetch",
      upstreamUrl: edgeSpec.upstreamUrl,
      outboundFetchesPerformed: 1,
      sourceDigest: fetched.sourceDigest,
      previewDigest,
      acceptingRequests: upstream.accepting_requests,
      registeredHumans: upstream.registered_humans,
      countryCount: upstream.countries.length,
      requestedCapability: requestedCapability ?? matchedCapability,
      matchedCapability,
      matchSource,
      availableTaskCategories: taskCategories,
      powRequestPreview,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice: "UNPAID POW-001 PREVIEW ONLY - NO LIVE WORK ORDER DISPATCHED AND NO AUTHORITY GRANTED",
    },
    200,
  );
}

// Edge B2 — MARS -> POW_001
async function handleEdgeVerifyMarsEvidence(request) {
  const edgeSpec = CROSS_SERVICE_EDGES.B2;
  const gate = await prepareEdgeGate(request, edgeSpec);
  if (!gate.ok) return gate.response;
  const { baseMeta } = gate;

  const fetched = await fetchPinnedUpstream({
    url: edgeSpec.upstreamUrl,
    maxBytes: edgeSpec.maxUpstreamBytes,
    expectedMime: edgeSpec.expectedMime,
    fetcher: (u, init) => fetch(u, init),
  });
  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed: 1, transport: "https_fetch" };
  if (!fetched.ok) {
    return errorResponse(fetched.status, fetched.code, fetched.error, fetchedMeta);
  }

  let upstream;
  try {
    upstream = parseJsonWithStrictChecks(fetched.text);
  } catch {
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "MARS fixture upstream did not return valid JSON", fetchedMeta);
  }
  if (!upstream || typeof upstream !== "object" || Array.isArray(upstream)) {
    return errorResponse(502, "UPSTREAM_SCHEMA_INVALID", "MARS fixture upstream must be a JSON object", fetchedMeta);
  }

  const pocketViolation = inspectMarsUpstreamForPocket(upstream);
  if (pocketViolation) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", pocketViolation, fetchedMeta);
  }

  let recomputedEvidenceDigest = null;
  if (Array.isArray(upstream.events) && upstream.events.length > 0) {
    try {
      recomputedEvidenceDigest = await sha256Hex(canonicalize(upstream.events));
    } catch {
      recomputedEvidenceDigest = null;
    }
  }

  const isSafeMarsMeta = (val) =>
    val === undefined ||
    (typeof val === "string" && val.length <= 256 && !UNSAFE_TEXT_RE.test(val) && !MARKUP_TEXT_RE.test(val));
  const metadataStringsSafe =
    isSafeMarsMeta(upstream.simulationId) &&
    isSafeMarsMeta(upstream.modelVersion) &&
    isSafeMarsMeta(upstream.dataClass) &&
    isSafeMarsMeta(upstream.sourceRepo) &&
    isSafeMarsMeta(upstream.sourceCommit);

  const checks = {
    schemaMatches: upstream.schema === "meku.mars.sim-summary.v0",
    simulatedTrue: upstream.simulated === true,
    liveTelemetryFalse: upstream.liveTelemetry === false,
    controlsHabitatFalse: upstream.controlsHabitat === false,
    eventsNonEmpty: Array.isArray(upstream.events) && upstream.events.length > 0,
    evidenceDigestFormat: isSha256(upstream.evidenceDigest),
    evidenceDigestMatches:
      recomputedEvidenceDigest !== null &&
      isSha256(upstream.evidenceDigest) &&
      recomputedEvidenceDigest === upstream.evidenceDigest,
    metadataStringsSafe,
  };

  if (Object.values(checks).some((ok) => ok !== true)) {
    return errorResponse(
      422,
      "MARS_EVIDENCE_VERIFICATION_FAILED",
      "MARS fixture failed schema, safety-flag, or SHA-256 evidenceDigest verification",
      {
        ...fetchedMeta,
        sourceDigest: fetched.sourceDigest,
        checks,
      },
    );
  }

  const settlementCount = Array.isArray(upstream.settlements) ? upstream.settlements.length : 0;
  const verificationReceipt = {
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    upstreamUrl: edgeSpec.upstreamUrl,
    schema: upstream.schema,
    simulationId: typeof upstream.simulationId === "string" ? upstream.simulationId : "unknown",
    modelVersion: typeof upstream.modelVersion === "string" ? upstream.modelVersion : "unknown",
    seed: Number.isSafeInteger(upstream.seed) ? upstream.seed : 0,
    step: Number.isSafeInteger(upstream.step) ? upstream.step : 0,
    dataClass: typeof upstream.dataClass === "string" ? upstream.dataClass : "public-synthetic",
    sourceRepo: typeof upstream.sourceRepo === "string" ? upstream.sourceRepo : "unknown",
    sourceCommit: typeof upstream.sourceCommit === "string" ? upstream.sourceCommit : "unknown",
    settlementCount,
    eventCount: upstream.events.length,
    evidenceDigest: upstream.evidenceDigest,
    recomputedEvidenceDigest,
    sourceDigest: fetched.sourceDigest,
    simulated: true,
    liveTelemetry: false,
    controlsHabitat: false,
    unpaidOnly: true,
    syntheticOnly: true,
    pocketAccessed: false,
    grantsAuthority: false,
  };
  const bundleDigest = await sha256Hex(canonicalize(verificationReceipt));

  return jsonResponse(
    {
      ok: true,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      verdict: "VERIFIED_SYNTHETIC_EVIDENCE",
      stopped: false,
      transport: "https_fetch",
      upstreamUrl: edgeSpec.upstreamUrl,
      outboundFetchesPerformed: 1,
      sourceDigest: fetched.sourceDigest,
      evidenceDigest: upstream.evidenceDigest,
      evidenceDigestVerified: true,
      bundleDigest,
      checks,
      marsArtifact: {
        schema: verificationReceipt.schema,
        simulationId: verificationReceipt.simulationId,
        modelVersion: verificationReceipt.modelVersion,
        seed: verificationReceipt.seed,
        step: verificationReceipt.step,
        settlementCount,
        eventCount: verificationReceipt.eventCount,
        simulated: true,
        liveTelemetry: false,
        controlsHabitat: false,
      },
      verificationReceipt,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      syntheticOnly: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice: "SYNTHETIC MARS EVIDENCE RECEIPT ONLY - NOT LIVE TELEMETRY OR HABITAT CONTROL",
    },
    200,
  );
}

// Edge B3 — CORE_STATIC_LAB -> POW_001
async function handleEdgeAttestCoreStatic(request) {
  const edgeSpec = CROSS_SERVICE_EDGES.B3;
  const gate = await prepareEdgeGate(request, edgeSpec);
  if (!gate.ok) return gate.response;
  const { baseMeta } = gate;

  const fetched = await fetchPinnedUpstream({
    url: edgeSpec.upstreamUrl,
    maxBytes: edgeSpec.maxUpstreamBytes,
    expectedMime: edgeSpec.expectedMime,
    fetcher: (u, init) => fetch(u, init),
  });
  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed: 1, transport: "https_fetch" };
  if (!fetched.ok) {
    return errorResponse(fetched.status, fetched.code, fetched.error, fetchedMeta);
  }

  const title = extractTitleLinear(fetched.text);
  const titleLengthAndSafe =
    typeof title === "string" &&
    title.length > 0 &&
    title.length <= MAX_CORE_TITLE_LENGTH &&
    !UNSAFE_TEXT_RE.test(title);
  const checks = {
    titleHasMekuCore: titleLengthAndSafe && title.includes("MEKU CORE"),
    titleLengthAndSafe,
    hasLocalOnly: fetched.text.includes("LOCAL ONLY"),
    hasNoLiveExecution: fetched.text.includes("NO LIVE EXECUTION"),
    zeroFinancialTokens: !CORE_FORBIDDEN_TOKEN_RE.test(fetched.text),
  };

  if (Object.values(checks).some((ok) => ok !== true)) {
    return errorResponse(
      422,
      "CORE_ATTESTATION_FAILED",
      "CORE static lab HTML failed title, LOCAL ONLY / NO LIVE EXECUTION, or zero-financial-token verification",
      {
        ...fetchedMeta,
        sourceDigest: fetched.sourceDigest,
        noLiveExecutionVerified: false,
        checks,
      },
    );
  }

  const attestation = {
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    upstreamUrl: edgeSpec.upstreamUrl,
    title,
    contentBytes: fetched.byteLength,
    sourceDigest: fetched.sourceDigest,
    noLiveExecutionVerified: true,
    unpaidOnly: true,
    pocketAccessed: false,
    grantsAuthority: false,
  };
  const attestationDigest = await sha256Hex(canonicalize(attestation));

  return jsonResponse(
    {
      ok: true,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      verdict: "ATTESTED_STATIC_LOCAL_ONLY",
      stopped: false,
      transport: "https_fetch",
      upstreamUrl: edgeSpec.upstreamUrl,
      outboundFetchesPerformed: 1,
      sourceDigest: fetched.sourceDigest,
      attestationDigest,
      contentBytes: fetched.byteLength,
      title,
      checks,
      noLiveExecutionVerified: true,
      attestation,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice: "REPRODUCIBLE STATIC ARTIFACT ATTESTATION ONLY - LOCAL ONLY, NO LIVE EXECUTION",
    },
    200,
  );
}

function simulateA2uiOverrideForPow(scenario) {
  const s = { online: true, epoch: 1, issued: new Map(), spent: new Set(), revoked: new Set(), actionCount: 0 };
  const permit = { id: `p-${scenario}`, epoch: s.epoch, authorized: true };
  s.issued.set(permit.id, permit);
  const gate = (p) => {
    if (!s.online) return "DENY";
    if (!p || p.epoch !== s.epoch) return "DENY";
    if (s.revoked.has(p.id)) return "ABORT";
    if (s.issued.get(p.id) !== p) return "DENY";
    if (!p.authorized || s.spent.has(p.id)) return "DENY";
    s.spent.add(p.id);
    s.actionCount += 1;
    return "EXECUTE";
  };

  if (scenario === "revoke") {
    s.revoked.add(permit.id);
    const outcome = gate(permit);
    return {
      scenario,
      a2uiOutcome: outcome,
      a2uiActionCount: s.actionCount,
      failClosedVerified: outcome === "ABORT" && s.actionCount === 0,
    };
  }
  if (scenario === "partition") {
    s.online = false;
    s.epoch += 1;
    const during = gate(permit);
    s.online = true;
    const after = gate(permit);
    return {
      scenario,
      a2uiOutcome: `${during} -> ${after}`,
      a2uiActionCount: s.actionCount,
      failClosedVerified: during === "DENY" && after === "DENY" && s.actionCount === 0,
    };
  }
  if (scenario === "stale_retry") {
    s.revoked.add(permit.id);
    const r1 = gate(permit);
    s.online = false;
    s.epoch += 1;
    const r2 = gate(permit);
    s.online = true;
    const r3 = gate(permit);
    const r4 = gate({ ...permit, id: "p-relabel-attempt", epoch: s.epoch });
    return {
      scenario,
      a2uiOutcome: `${r1} -> ${r2} -> ${r3} -> ${r4}`,
      a2uiActionCount: s.actionCount,
      failClosedVerified: r1 === "ABORT" && r2 === "DENY" && r3 === "DENY" && r4 === "DENY" && s.actionCount === 0,
    };
  }
  // replay: revoked before replay retry under POW-001 STOP binding
  const first = gate(permit);
  const second = gate(permit);
  s.revoked.add(permit.id);
  const afterStop = gate(permit);
  return {
    scenario: "replay",
    a2uiOutcome: `${first} -> ${second} -> ${afterStop}`,
    a2uiActionCount: s.actionCount,
    failClosedVerified: first === "EXECUTE" && second === "DENY" && afterStop === "ABORT" && s.actionCount === 1,
  };
}

// Edge B4 — A2UI_OVERRIDE -> POW_001
async function handleEdgeVerifyA2uiOverride(request, env) {
  const edgeSpec = CROSS_SERVICE_EDGES.B4;
  const gate = await prepareEdgeGate(request, edgeSpec);
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  const overrideScenario = input.overrideScenario === undefined ? "revoke" : input.overrideScenario;
  if (typeof overrideScenario !== "string" || !VALID_A2UI_SCENARIOS.has(overrideScenario)) {
    return errorResponse(
      400,
      "INVALID_OVERRIDE_SCENARIO",
      "overrideScenario must be one of: revoke, stale_retry, partition, replay",
      baseMeta,
    );
  }

  const useServiceBinding = hasA2uiServiceBinding(env);
  const transport = useServiceBinding ? "cloudflare_service_binding" : "https_fetch";
  const fetcher = useServiceBinding
    ? (u, init) => env.A2UI_SERVICE.fetch(u, init)
    : (u, init) => fetch(u, init);

  // Fetch 1: /healthz
  const healthRes = await fetchPinnedUpstream({
    url: edgeSpec.healthzUrl,
    maxBytes: edgeSpec.maxUpstreamBytes,
    expectedMime: edgeSpec.expectedMime,
    fetcher,
  });
  if (!healthRes.ok) {
    return errorResponse(healthRes.status, healthRes.code, healthRes.error, {
      ...baseMeta,
      transport,
      outboundFetchesPerformed: 1,
    });
  }

  // Fetch 2: /.well-known/meku-discovery.json
  const discoveryRes = await fetchPinnedUpstream({
    url: edgeSpec.discoveryUrl,
    maxBytes: edgeSpec.maxUpstreamBytes,
    expectedMime: edgeSpec.expectedMime,
    fetcher,
  });
  const fetchedMeta = { ...baseMeta, transport, outboundFetchesPerformed: 2 };
  if (!discoveryRes.ok) {
    return errorResponse(discoveryRes.status, discoveryRes.code, discoveryRes.error, fetchedMeta);
  }

  let health;
  let discovery;
  try {
    health = parseJsonWithStrictChecks(healthRes.text);
    discovery = parseJsonWithStrictChecks(discoveryRes.text);
  } catch {
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "A2UI upstream returned invalid JSON", fetchedMeta);
  }
  if (
    !health ||
    typeof health !== "object" ||
    Array.isArray(health) ||
    !discovery ||
    typeof discovery !== "object" ||
    Array.isArray(discovery)
  ) {
    return errorResponse(502, "UPSTREAM_SCHEMA_INVALID", "A2UI upstream responses must be JSON objects", fetchedMeta);
  }

  const a2uiBoundaryViolation =
    inspectA2uiUpstreamTree(health, { allowTokenIdentity: false }) ??
    inspectA2uiUpstreamTree(discovery, { allowTokenIdentity: true });
  if (a2uiBoundaryViolation) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", a2uiBoundaryViolation, fetchedMeta);
  }

  const checks = {
    a2uiVersionIs1_0: health.a2ui === "1.0",
    liveActionsFalse: health.live_actions === false,
    discoveryFormatValid: discovery.format === "meku.public-agent-entry/1.0",
    missionPaymentsDisabled: discovery.status?.mission_payments_enabled === false,
    autonomousExecutionDisabled: discovery.status?.autonomous_real_world_execution === false,
    humanStopRequired: discovery.policies?.human_stop_required === true,
    humanCanRefuse: discovery.policies?.human_can_refuse === true,
    noAutomaticTransactions: discovery.policies?.no_automatic_transactions === true,
    tokenIdentityNoTradeOrAccess:
      discovery.token_identity === undefined ||
      (discovery.token_identity?.lab_trade_capability === false &&
        discovery.token_identity?.token_ownership_grants_agent_access === false),
  };

  if (Object.values(checks).some((ok) => ok !== true)) {
    return errorResponse(
      422,
      "A2UI_OVERRIDE_VERIFICATION_FAILED",
      "A2UI upstream failed a2ui 1.0, live_actions: false, or public-agent-entry/1.0 policy verification",
      {
        ...fetchedMeta,
        healthDigest: healthRes.sourceDigest,
        discoveryDigest: discoveryRes.sourceDigest,
        checks,
      },
    );
  }

  // Prove A2UI override revocation maps fail-closed onto POW-001 STOP state-machine semantics.
  const simOverride = simulateA2uiOverrideForPow(overrideScenario);
  const stopSim = await buildSyntheticCycleRecords({
    pilotId: "POW-SYNTHETIC-A2UI-STOP",
    seed: `a2ui-${overrideScenario}-${discoveryRes.sourceDigest.slice(0, 16)}`,
    stopAfterStage: "human_consent",
    postCloseStop: false,
    stopRole: "human",
    stopReason: `A2UI ${overrideScenario} override mapped fail-closed onto POW-001 STOP`,
  });
  const stopRecord = stopSim.records.at(-2);
  const closedRecord = stopSim.records.at(-1);
  const nextAfterStop = allowedNext(stopRecord, { closed: false, stopped: true });
  const nextAfterClose = allowedNext(closedRecord, { closed: true, stopped: true });
  const failClosedMappedToPowStop =
    simOverride.failClosedVerified &&
    stopSim.stopped === true &&
    stopRecord?.type === "stop" &&
    closedRecord?.type === "pilot_closed" &&
    closedRecord?.outcome === "stopped" &&
    nextAfterStop.length === 1 &&
    nextAfterStop[0] === "pilot_closed" &&
    nextAfterClose.length === 0;

  if (!failClosedMappedToPowStop) {
    return errorResponse(
      422,
      "A2UI_STOP_MAPPING_FAILED",
      "A2UI override revocation failed fail-closed mapping onto POW-001 STOP semantics",
      fetchedMeta,
    );
  }

  const overrideMapping = {
    scenario: simOverride.scenario,
    a2uiOutcome: simOverride.a2uiOutcome,
    a2uiActionCount: simOverride.a2uiActionCount,
    failClosedMappedToPowStop: true,
    powPilotId: "POW-SYNTHETIC-A2UI-STOP",
    powStopRecordType: stopRecord.type,
    powClosedOutcome: closedRecord.outcome,
    powStopLedgerDigest: stopSim.computedDigest,
    nextAllowedAfterStop: nextAfterStop,
    nextAllowedAfterClose: nextAfterClose,
    humanStopRequired: true,
    humanCanRefuse: true,
  };
  const overrideReceiptDigest = await sha256Hex(
    canonicalize({
      contract: edgeSpec.contract,
      transport,
      a2uiVersion: health.a2ui,
      liveActions: false,
      discoveryFormat: discovery.format,
      healthDigest: healthRes.sourceDigest,
      discoveryDigest: discoveryRes.sourceDigest,
      overrideMapping,
    }),
  );

  return jsonResponse(
    {
      ok: true,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      verdict: "VERIFIED_A2UI_STOP_MAPPING",
      stopped: false,
      transport,
      upstreamUrls: [edgeSpec.healthzUrl, edgeSpec.discoveryUrl],
      outboundFetchesPerformed: 2,
      a2uiVersion: health.a2ui,
      liveActions: false,
      discoveryFormat: discovery.format,
      healthDigest: healthRes.sourceDigest,
      discoveryDigest: discoveryRes.sourceDigest,
      overrideReceiptDigest,
      checks,
      overrideMapping,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice: "A2UI OVERRIDE TO POW-001 STOP MAPPING VERIFIED - NO LIVE ACTIONS OR AUTHORITY GRANTED",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Wave 4 Edge W4-15 (POW_CLEAN_IMAGE -> POW_001): Pure Zero-Dep Binary PNG/JPEG Audit
// Ported directly from tools/pow/clean-image-core.mjs + tools/pow/lib.mjs GPS IFD check.
// Strictly O(N), zero npm deps, zero Node builtins, zero external fetches, zero raw PII echo.

const PNG_CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) c = PNG_CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const PNG_SIGNATURE_BYTES = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_PIXEL_CHUNKS = new Set(["IHDR", "PLTE", "tRNS", "IDAT", "IEND"]);
const JPEG_SOF_MARKERS = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
const JPEG_TABLE_MARKERS = new Set([0xc4, 0xcc, 0xdb]);

const PNG_HIDDEN_NAMES = Object.freeze({
  eXIf: "EXIF data",
  zxIf: "EXIF data",
  iCCP: "colour profile",
  sRGB: "colour tag",
  gAMA: "colour tag",
  cHRM: "colour tag",
  cICP: "colour tag",
  mDCv: "colour tag",
  cLLi: "colour tag",
  sBIT: "colour tag",
  pHYs: "pixel density",
  tIME: "time stamp",
  tEXt: "text notes",
  zTXt: "text notes",
  iTXt: "text notes",
  iDOT: "Apple layout data",
  bKGD: "background colour",
  acTL: "animation",
  fcTL: "animation",
  fdAT: "animation",
});

function bytesDataView(bytes) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

function shortLatin1(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) out += String.fromCharCode(bytes[i]);
  return out;
}

function safeChunkTypeLabel(type) {
  if (typeof type === "string" && type.length === 4 && /^[\x20-\x7e]{4}$/.test(type)) {
    return type;
  }
  let hex = "0x";
  for (let i = 0; i < type.length; i += 1) {
    hex += (type.charCodeAt(i) & 0xff).toString(16).padStart(2, "0");
  }
  return hex;
}

export function isPng(bytes) {
  return bytes instanceof Uint8Array && bytes.length >= 8 && PNG_SIGNATURE_BYTES.every((b, i) => bytes[i] === b);
}

export function isJpeg(bytes) {
  return bytes instanceof Uint8Array && bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export function readPngChunks(bytes) {
  if (!isPng(bytes)) throw new Error("not a PNG file");
  const view = bytesDataView(bytes);
  const chunks = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset);
    const end = offset + 12 + length;
    if (length > 0x7fffffff || end > bytes.length) throw new Error("a chunk runs past the end of the file");
    const type = shortLatin1(bytes.subarray(offset + 4, offset + 8));
    const crcOk = crc32(bytes.subarray(offset + 4, end - 4)) === view.getUint32(end - 4);
    chunks.push({ type, start: offset, end, data: bytes.subarray(offset + 8, end - 4), crcOk });
    offset = end;
    if (type === "IEND") return { chunks, trailing: bytes.length - offset };
  }
  throw new Error("the file has no IEND chunk");
}

export function pngChunkTypes(bytes) {
  return readPngChunks(bytes).chunks.map((c) => c.type);
}

export function tiffHasGps(tiff) {
  if (!(tiff instanceof Uint8Array) || tiff.length < 8) return false;
  const little = tiff[0] === 0x49 && tiff[1] === 0x49;
  if (!little && !(tiff[0] === 0x4d && tiff[1] === 0x4d)) return false;
  const view = bytesDataView(tiff);
  if (view.getUint16(2, little) !== 42) return false;
  const ifd0 = view.getUint32(4, little);
  if (ifd0 < 8 || ifd0 + 2 > tiff.length) return false;
  const count = view.getUint16(ifd0, little);
  for (let i = 0; i < count; i += 1) {
    const entry = ifd0 + 2 + i * 12;
    if (entry + 12 > tiff.length) break;
    if (view.getUint16(entry, little) === 0x8825) return true;
  }
  return false;
}

export function describeHiddenData(bytes) {
  const found = [];
  const add = (what) => {
    if (!found.includes(what)) found.push(what);
  };
  if (isPng(bytes)) {
    try {
      const { chunks, trailing } = readPngChunks(bytes);
      for (const c of chunks) {
        if (PNG_PIXEL_CHUNKS.has(c.type)) continue;
        if (c.type === "iTXt" && shortLatin1(c.data.subarray(0, 18)) === "XML:com.adobe.xmp\0") add("XMP data");
        else add(PNG_HIDDEN_NAMES[c.type] ?? `chunk ${safeChunkTypeLabel(c.type)}`);
      }
      if (trailing > 0) add("data after the end of the image");
    } catch {
      add("a damaged or unusual file structure");
    }
    return found;
  }
  if (isJpeg(bytes)) {
    let offset = 2;
    let ended = false;
    while (offset + 2 <= bytes.length && bytes[offset] === 0xff) {
      const marker = bytes[offset + 1];
      if (marker === 0xff) {
        offset += 1;
        continue;
      }
      if (marker === 0xd9) {
        offset += 2;
        ended = true;
        break;
      }
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      if (offset + 4 > bytes.length) break;
      const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
      if (length < 2 || offset + 2 + length > bytes.length) break;
      const seg = bytes.subarray(offset + 4, offset + 2 + length);
      const head = (n) => shortLatin1(seg.subarray(0, n));
      if (marker === 0xe0) add(head(5) === "JFIF\0" ? "JFIF header" : head(5) === "JFXX\0" ? "thumbnail" : "segment APP0");
      else if (marker === 0xe1) add(head(6) === "Exif\0\0" ? "EXIF data" : head(4) === "http" ? "XMP data" : "segment APP1");
      else if (marker === 0xe2) add(head(12) === "ICC_PROFILE\0" ? "colour profile" : head(4) === "MPF\0" ? "extra images (MPF)" : "segment APP2");
      else if (marker === 0xed) add(head(14) === "Photoshop 3.0\0" ? "Photoshop data" : "segment APP13");
      else if (marker === 0xee) add("Adobe colour flag");
      else if (marker === 0xfe) add("comment");
      else if (marker >= 0xe3 && marker <= 0xef) add(`segment APP${marker - 0xe0}`);
      if (marker === 0xda) {
        let i = offset + 2 + length;
        while (i + 1 < bytes.length && !(bytes[i] === 0xff && bytes[i + 1] !== 0x00 && !(bytes[i + 1] >= 0xd0 && bytes[i + 1] <= 0xd7))) {
          i += 1;
        }
        offset = i;
        continue;
      }
      offset += 2 + length;
    }
    if (!ended) add("a damaged or unusual file structure");
    else if (offset < bytes.length) add("data after the end of the image");
    return found;
  }
  const head = shortLatin1(bytes.subarray(0, 12));
  if (head.slice(4, 8) === "ftyp") add("a HEIC or HEIF file, with its EXIF data");
  else if (head.startsWith("RIFF") && head.slice(8, 12) === "WEBP") add("a WebP file, with any data it holds");
  else if (head.startsWith("GIF8")) add("a GIF file, with any data it holds");
  else add("a file in another format, with any data it holds");
  return found;
}

export function decodeStrictBase64(value, maxDecodedBytes = MAX_AUDIT_IMAGE_BYTES) {
  if (typeof value !== "string" || value.length === 0 || value.length % 4 !== 0) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_IMAGE_BASE64",
      error: "imageBase64 must be a non-empty strict RFC 4648 base64 string",
    };
  }
  const len = value.length;
  let pad = 0;
  if (value.charCodeAt(len - 1) === 61) pad += 1;
  if (pad === 1 && value.charCodeAt(len - 2) === 61) pad += 1;
  const dataEnd = len - pad;
  for (let i = 0; i < dataEnd; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 128 || BASE64_LUT[code] === -1) {
      return {
        ok: false,
        status: 400,
        code: "INVALID_IMAGE_BASE64",
        error: "imageBase64 contains invalid base64 characters",
      };
    }
  }
  if (pad === 1) {
    const c2 = BASE64_LUT[value.charCodeAt(len - 2)];
    if ((c2 & 0x03) !== 0) {
      return {
        ok: false,
        status: 400,
        code: "INVALID_IMAGE_BASE64",
        error: "imageBase64 has non-canonical trailing padding bits",
      };
    }
  } else if (pad === 2) {
    const c1 = BASE64_LUT[value.charCodeAt(len - 3)];
    if ((c1 & 0x0f) !== 0) {
      return {
        ok: false,
        status: 400,
        code: "INVALID_IMAGE_BASE64",
        error: "imageBase64 has non-canonical trailing padding bits",
      };
    }
  }
  const decodedLen = (len / 4) * 3 - pad;
  if (decodedLen <= 0) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_IMAGE_BASE64",
      error: "imageBase64 decoded to zero bytes",
    };
  }
  if (decodedLen > maxDecodedBytes) {
    return {
      ok: false,
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
      error: `Decoded imageBase64 exceeds ${maxDecodedBytes} byte limit`,
    };
  }
  const out = new Uint8Array(decodedLen);
  let outIdx = 0;
  for (let i = 0; i < len; i += 4) {
    const a = BASE64_LUT[value.charCodeAt(i)];
    const b = BASE64_LUT[value.charCodeAt(i + 1)];
    const c = i + 2 < dataEnd ? BASE64_LUT[value.charCodeAt(i + 2)] : 0;
    const d = i + 3 < dataEnd ? BASE64_LUT[value.charCodeAt(i + 3)] : 0;
    const triple = (a << 18) | (b << 12) | (c << 6) | d;
    out[outIdx++] = (triple >>> 16) & 0xff;
    if (outIdx < decodedLen) out[outIdx++] = (triple >>> 8) & 0xff;
    if (outIdx < decodedLen) out[outIdx++] = triple & 0xff;
  }
  return { ok: true, bytes: out };
}

export function auditImageBytes(bytes) {
  const hiddenDataDescriptions = describeHiddenData(bytes);
  const forbiddenMarkers = [];
  const addMarker = (m) => {
    if (!forbiddenMarkers.includes(m)) forbiddenMarkers.push(m);
  };
  let gpsDetected = false;
  let exifDetected = false;
  let xmpDetected = false;
  let iccDetected = false;
  let textOrCommentDetected = false;

  if (isPng(bytes)) {
    let parsed;
    try {
      parsed = readPngChunks(bytes);
    } catch {
      return {
        clean: false,
        code: "INVALID_IMAGE_STRUCTURE",
        format: "png",
        byteLength: bytes.byteLength,
        width: null,
        height: null,
        damagedStructure: true,
        chunkTypes: null,
        forbiddenMarkers: [],
        hiddenDataDescriptions,
        gpsDetected: false,
        exifDetected: false,
        xmpDetected: false,
        iccDetected: false,
        textOrCommentDetected: false,
      };
    }
    const { chunks, trailing } = parsed;
    const ihdrCount = chunks.filter((c) => c.type === "IHDR").length;
    const hasIdat = chunks.some((c) => c.type === "IDAT");
    const pixelCrcsOk = chunks.filter((c) => PNG_PIXEL_CHUNKS.has(c.type)).every((c) => c.crcOk);
    const iendChunk = chunks[chunks.length - 1];
    const iendEmpty = Boolean(iendChunk && iendChunk.type === "IEND" && iendChunk.data.length === 0);
    if (
      chunks.length === 0 ||
      chunks[0].type !== "IHDR" ||
      chunks[0].data.length !== 13 ||
      ihdrCount !== 1 ||
      !hasIdat ||
      !pixelCrcsOk ||
      !iendEmpty
    ) {
      return {
        clean: false,
        code: "INVALID_IMAGE_STRUCTURE",
        format: "png",
        byteLength: bytes.byteLength,
        width: null,
        height: null,
        damagedStructure: true,
        chunkTypes: chunks.map((c) => safeChunkTypeLabel(c.type)),
        forbiddenMarkers: !iendEmpty ? ["IEND_NON_EMPTY"] : [],
        hiddenDataDescriptions: hiddenDataDescriptions.length ? hiddenDataDescriptions : ["a damaged or unusual file structure"],
        gpsDetected: false,
        exifDetected: false,
        xmpDetected: false,
        iccDetected: false,
        textOrCommentDetected: false,
      };
    }
    const ihdrView = bytesDataView(chunks[0].data);
    const width = ihdrView.getUint32(0);
    const height = ihdrView.getUint32(4);
    if (width < 1 || height < 1) {
      return {
        clean: false,
        code: "INVALID_IMAGE_STRUCTURE",
        format: "png",
        byteLength: bytes.byteLength,
        width,
        height,
        damagedStructure: true,
        chunkTypes: chunks.map((c) => safeChunkTypeLabel(c.type)),
        forbiddenMarkers: [],
        hiddenDataDescriptions: ["a damaged or unusual file structure"],
        gpsDetected: false,
        exifDetected: false,
        xmpDetected: false,
        iccDetected: false,
        textOrCommentDetected: false,
      };
    }

    for (const c of chunks) {
      if (PNG_PIXEL_CHUNKS.has(c.type)) continue;
      const safeType = safeChunkTypeLabel(c.type);
      if (c.type === "eXIf" || c.type === "zxIf") {
        exifDetected = true;
        addMarker(c.type);
        if (tiffHasGps(c.data)) {
          gpsDetected = true;
          addMarker(`${c.type}:GPS`);
        }
      } else if (c.type === "iTXt" && shortLatin1(c.data.subarray(0, 18)) === "XML:com.adobe.xmp\0") {
        xmpDetected = true;
        textOrCommentDetected = true;
        addMarker("iTXt:XMP");
      } else if (c.type === "iCCP") {
        iccDetected = true;
        addMarker("iCCP");
      } else if (c.type === "tEXt" || c.type === "zTXt" || c.type === "iTXt") {
        textOrCommentDetected = true;
        addMarker(c.type);
      } else if (c.type === "tIME") {
        addMarker("tIME");
      } else {
        addMarker(safeType);
      }
    }
    if (trailing > 0) addMarker("TRAILING_DATA_AFTER_IEND");

    const clean = forbiddenMarkers.length === 0 && hiddenDataDescriptions.length === 0;
    return {
      clean,
      code: clean ? "EVIDENCE_IMAGE_CLEAN" : "EVIDENCE_HIDDEN_METADATA_FOUND",
      format: "png",
      byteLength: bytes.byteLength,
      width,
      height,
      damagedStructure: false,
      chunkTypes: chunks.map((c) => safeChunkTypeLabel(c.type)),
      forbiddenMarkers,
      hiddenDataDescriptions,
      gpsDetected,
      exifDetected,
      xmpDetected,
      iccDetected,
      textOrCommentDetected,
    };
  }

  if (isJpeg(bytes)) {
    let offset = 2;
    let ended = false;
    let damaged = false;
    let width = null;
    let height = null;
    const view = bytesDataView(bytes);
    while (offset + 2 <= bytes.length) {
      if (bytes[offset] !== 0xff) {
        damaged = true;
        break;
      }
      const marker = bytes[offset + 1];
      if (marker === 0xff) {
        offset += 1;
        continue;
      }
      if (marker === 0xd9) {
        offset += 2;
        ended = true;
        break;
      }
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      if (offset + 4 > bytes.length) {
        damaged = true;
        break;
      }
      const length = view.getUint16(offset + 2);
      const segEnd = offset + 2 + length;
      if (length < 2 || segEnd > bytes.length) {
        damaged = true;
        break;
      }
      const seg = bytes.subarray(offset + 4, segEnd);
      const head = (n) => shortLatin1(seg.subarray(0, n));
      if (JPEG_SOF_MARKERS.has(marker)) {
        if (seg.length >= 5) {
          height = (seg[1] << 8) | seg[2];
          width = (seg[3] << 8) | seg[4];
        }
      } else if (marker === 0xdd) {
        // JPEG DRI (Define Restart Interval, ITU-T T.81 B.2.4.4) must have exact segment length 4 (2-byte length + 2-byte Ri).
        if (length !== 4) {
          addMarker("DRI_INVALID_LENGTH");
          damaged = true;
          break;
        }
      } else if (JPEG_TABLE_MARKERS.has(marker)) {
        // Allowed pixel coding tables (DHT 0xC4, DAC 0xCC, DQT 0xDB).
      } else if (marker === 0xda) {
        let i = segEnd;
        while (i + 1 < bytes.length && !(bytes[i] === 0xff && bytes[i + 1] !== 0x00 && !(bytes[i + 1] >= 0xd0 && bytes[i + 1] <= 0xd7))) {
          i += 1;
        }
        offset = i;
        continue;
      } else if (marker === 0xe0) {
        addMarker(head(5) === "JFIF\0" ? "APP0:JFIF" : head(5) === "JFXX\0" ? "APP0:JFXX" : "APP0");
      } else if (marker === 0xe1) {
        if (head(6) === "Exif\0\0") {
          exifDetected = true;
          addMarker("APP1:EXIF");
          if (tiffHasGps(seg.subarray(6))) {
            gpsDetected = true;
            addMarker("APP1:EXIF_GPS");
          }
        } else if (head(4) === "http") {
          xmpDetected = true;
          addMarker("APP1:XMP");
        } else {
          addMarker("APP1");
        }
      } else if (marker === 0xe2) {
        if (head(12) === "ICC_PROFILE\0") {
          iccDetected = true;
          addMarker("APP2:ICC_PROFILE");
        } else if (head(4) === "MPF\0") {
          addMarker("APP2:MPF");
        } else {
          addMarker("APP2");
        }
      } else if (marker === 0xed) {
        addMarker(head(14) === "Photoshop 3.0\0" ? "APP13:PHOTOSHOP" : "APP13");
      } else if (marker === 0xee) {
        addMarker("APP14:ADOBE");
      } else if (marker === 0xfe) {
        textOrCommentDetected = true;
        addMarker("COM");
      } else if (marker >= 0xe3 && marker <= 0xef) {
        addMarker(`APP${marker - 0xe0}`);
      } else {
        addMarker(`MARKER_0x${marker.toString(16).toUpperCase().padStart(2, "0")}`);
      }
      offset = segEnd;
    }

    if (damaged || !ended || !width || !height) {
      return {
        clean: false,
        code: "INVALID_IMAGE_STRUCTURE",
        format: "jpeg",
        byteLength: bytes.byteLength,
        width,
        height,
        damagedStructure: true,
        chunkTypes: null,
        forbiddenMarkers,
        hiddenDataDescriptions: hiddenDataDescriptions.length ? hiddenDataDescriptions : ["a damaged or unusual file structure"],
        gpsDetected,
        exifDetected,
        xmpDetected,
        iccDetected,
        textOrCommentDetected,
      };
    }

    if (offset < bytes.length) addMarker("TRAILING_DATA_AFTER_EOI");
    const clean = forbiddenMarkers.length === 0 && hiddenDataDescriptions.length === 0;
    return {
      clean,
      code: clean ? "EVIDENCE_IMAGE_CLEAN" : "EVIDENCE_HIDDEN_METADATA_FOUND",
      format: "jpeg",
      byteLength: bytes.byteLength,
      width,
      height,
      damagedStructure: false,
      chunkTypes: null,
      forbiddenMarkers,
      hiddenDataDescriptions,
      gpsDetected,
      exifDetected,
      xmpDetected,
      iccDetected,
      textOrCommentDetected,
    };
  }

  return {
    clean: false,
    code: "UNSUPPORTED_IMAGE_FORMAT",
    format: "unsupported",
    byteLength: bytes.byteLength,
    width: null,
    height: null,
    damagedStructure: false,
    chunkTypes: null,
    forbiddenMarkers: [],
    hiddenDataDescriptions,
    gpsDetected: false,
    exifDetected: false,
    xmpDetected: false,
    iccDetected: false,
    textOrCommentDetected: false,
  };
}

// Edge W4-15 — POW_CLEAN_IMAGE -> POW_001
async function handleEdgeAuditEvidenceImage(request) {
  const edgeSpec = WAVE4_EDGES.W4_15;
  const gate = await prepareEdgeGate(request, edgeSpec, {
    maxBodyBytes: edgeSpec.maxBodyBytes,
    allowOpaqueBase64AtImageField: true,
  });
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-IMAGE-AUDIT-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      { ...baseMeta, transport: edgeSpec.transport },
    );
  }

  const decoded = decodeStrictBase64(input.imageBase64, edgeSpec.maxImageBytes);
  if (!decoded.ok) {
    return errorResponse(decoded.status, decoded.code, decoded.error, {
      ...baseMeta,
      transport: edgeSpec.transport,
    });
  }

  const imageBytes = decoded.bytes;
  const imageSha256 = await sha256Hex(imageBytes);
  const audit = auditImageBytes(imageBytes);

  if (!audit.clean) {
    const errorMessage =
      audit.code === "UNSUPPORTED_IMAGE_FORMAT"
        ? "Only binary PNG and JPEG evidence images are supported"
        : audit.code === "INVALID_IMAGE_STRUCTURE"
          ? "Image failed structural integrity checks (truncated, bad CRC, or missing header/end marker)"
          : "Forbidden hidden metadata chunks or markers found in evidence image";
    return errorResponse(422, audit.code, errorMessage, {
      ...baseMeta,
      transport: edgeSpec.transport,
      pilotId,
      clean: false,
      format: audit.format,
      byteLength: audit.byteLength,
      width: audit.width,
      height: audit.height,
      imageSha256,
      damagedStructure: audit.damagedStructure,
      chunkTypes: audit.chunkTypes,
      forbiddenMarkers: audit.forbiddenMarkers,
      hiddenDataDescriptions: audit.hiddenDataDescriptions,
      gpsDetected: audit.gpsDetected,
      exifDetected: audit.exifDetected,
      xmpDetected: audit.xmpDetected,
      iccDetected: audit.iccDetected,
      textOrCommentDetected: audit.textOrCommentDetected,
    });
  }

  const auditReceipt = {
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    pilotId,
    format: audit.format,
    byteLength: audit.byteLength,
    width: audit.width,
    height: audit.height,
    imageSha256,
    clean: true,
    chunkTypes: audit.chunkTypes,
    unpaidOnly: true,
    pocketAccessed: false,
    grantsAuthority: false,
  };
  const auditDigest = await sha256Hex(canonicalize(auditReceipt));

  return jsonResponse(
    {
      ok: true,
      code: "EVIDENCE_IMAGE_CLEAN",
      verdict: "EVIDENCE_IMAGE_CLEAN",
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      stopped: false,
      transport: edgeSpec.transport,
      outboundFetchesPerformed: 0,
      pilotId,
      clean: true,
      format: audit.format,
      byteLength: audit.byteLength,
      width: audit.width,
      height: audit.height,
      imageSha256,
      chunkTypes: audit.chunkTypes,
      forbiddenMarkers: [],
      hiddenDataDescriptions: [],
      gpsDetected: false,
      exifDetected: false,
      xmpDetected: false,
      iccDetected: false,
      textOrCommentDetected: false,
      auditDigest,
      auditReceipt,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice: "SYNTHETIC EVIDENCE IMAGE METADATA AUDIT ONLY - ZERO EXTERNAL FETCHES AND NO AUTHORITY GRANTED",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Wave 4 Edge W4-16 (MEKU_SI_MCP -> POW_001): Live Keyless MCP Registry Parity
// Pinned POST https://meku.farm/api/public/mcp with shared 5s deadline across
// fetch + stream, 16 KiB cap each, strict application/json + Cache-Control: no-store,
// manifest parity against registry/server.json + examples/human-cloud-simulator/simulate.mjs,
// and fail-closed keyless tools/call guard (401 or JSON-RPC -32001).

const MCP_UPSTREAM_SECRET_RE =
  /\b(?:meku_[A-Za-z0-9_-]{15,}|sk_live_|sk_test_|ghp_|gho_|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16}|Bearer\s+[A-Za-z0-9._-]{16,}|-----BEGIN [A-Z ]{0,24}PRIVATE KEY-----)/;

const MCP_DISALLOWED_PUBLIC_TOOLS = new Set(["meku_request_human", "meku_get_request_status", "meku_operator"]);

function isPlainJsonObject(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function hasNoStoreCacheControl(header) {
  if (typeof header !== "string") return false;
  return header
    .split(",")
    .some((directive) => directive.trim().toLowerCase() === "no-store");
}

function isBearerAuthChallenge(header) {
  if (typeof header !== "string") return false;
  const trimmed = header.trim().toLowerCase();
  return trimmed === "bearer" || trimmed.startsWith("bearer ") || trimmed.startsWith("bearer\t");
}

function inspectMcpUpstreamTree(node, depth = 0) {
  if (depth > MAX_JSON_DEPTH) return "upstream nesting depth exceeded";
  if (typeof node === "string") {
    if (UNSAFE_TEXT_RE.test(node)) return "unsafe control or bidi text in MCP payload";
    if (MCP_UPSTREAM_SECRET_RE.test(node)) return "credential or secret token detected in MCP payload";
    if (containsRuleZeroValue(node)) return "forbidden Rule Zero token detected in MCP payload";
    return null;
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const hit = inspectMcpUpstreamTree(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const key of Object.getOwnPropertyNames(node)) {
    if (isPrototypeKey(key)) return "forbidden prototype key in MCP payload";
    if (UNSAFE_TEXT_RE.test(key)) return "unsafe control or bidi key in MCP payload";
    if (MCP_UPSTREAM_SECRET_RE.test(key)) return "credential or secret key in MCP payload";
    if (isForbiddenFinancialKey(key)) return "forbidden Rule Zero key in MCP payload";
    const hit = inspectMcpUpstreamTree(node[key], depth + 1);
    if (hit) return hit;
  }
  return null;
}

async function readStreamBoundedWithSignal(body, maxBytes, signal) {
  const reader = body.getReader();
  const chunks = [];
  let total = 0;
  let onAbort = null;
  const abortPromise = new Promise((_, reject) => {
    const makeAbortErr = () => {
      const err = new Error("Aborted");
      err.name = "AbortError";
      return err;
    };
    if (signal.aborted) {
      reject(makeAbortErr());
      return;
    }
    onAbort = () => reject(makeAbortErr());
    signal.addEventListener("abort", onAbort, { once: true });
  });
  abortPromise.catch(() => {});

  try {
    while (true) {
      const { done, value } = await Promise.race([reader.read(), abortPromise]);
      if (done) break;
      const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
      total += chunk.byteLength;
      if (total > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // Ignore cancel error after limit breach.
        }
        return {
          ok: false,
          status: 502,
          code: "UPSTREAM_PAYLOAD_TOO_LARGE",
          error: `Pinned upstream response exceeds ${maxBytes} byte cap`,
        };
      }
      chunks.push(chunk);
    }
  } catch (err) {
    try {
      await reader.cancel();
    } catch {
      // Ignore cancel error after abort/read failure.
    }
    if (err && typeof err === "object" && err.name === "AbortError") {
      return { ok: false, status: 504, code: "UPSTREAM_TIMEOUT", error: "Pinned upstream read timed out" };
    }
    return { ok: false, status: 502, code: "UPSTREAM_READ_FAILED", error: "Pinned upstream body read failed" };
  } finally {
    if (onAbort) signal.removeEventListener("abort", onAbort);
    try {
      reader.releaseLock();
    } catch {
      // Ignore releaseLock failure.
    }
  }

  if (total === 0) {
    return { ok: false, status: 502, code: "UPSTREAM_EMPTY_BODY", error: "Pinned upstream returned empty body" };
  }
  const rawBytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    rawBytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, rawBytes, byteLength: total };
}

async function postPinnedMcpRpc({ url, payload, maxBytes, signal, allowedStatuses, fetcher, onFetchAttempt }) {
  if (signal.aborted) {
    return { ok: false, status: 504, code: "UPSTREAM_TIMEOUT", error: "Pinned upstream shared deadline exceeded" };
  }
  if (typeof onFetchAttempt === "function") onFetchAttempt();
  let response;
  try {
    response = await fetcher(url, {
      method: "POST",
      redirect: "manual",
      signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "MCP-Protocol-Version": MCP_REGISTRY_BASELINE.expectedProtocolVersion,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (signal.aborted || (err && typeof err === "object" && err.name === "AbortError")) {
      return { ok: false, status: 504, code: "UPSTREAM_TIMEOUT", error: "Pinned MCP upstream timed out" };
    }
    return { ok: false, status: 502, code: "UPSTREAM_FETCH_FAILED", error: "Pinned MCP upstream fetch failed" };
  }

  if (
    !response ||
    typeof response.status !== "number" ||
    (response.status >= 300 && response.status < 400) ||
    response.type === "opaqueredirect" ||
    Boolean(response.headers && response.headers.get("location") !== null)
  ) {
    try {
      await response?.body?.cancel();
    } catch {
      // Ignore cancel failure.
    }
    return {
      ok: false,
      status: 502,
      code: "UPSTREAM_REDIRECT_REFUSED",
      error: "Pinned MCP upstream redirect refused fail-closed",
    };
  }

  if (!allowedStatuses.includes(response.status)) {
    try {
      await response.body?.cancel();
    } catch {
      // Ignore cancel failure.
    }
    return {
      ok: false,
      status: 502,
      code: "UPSTREAM_STATUS_ERROR",
      error: `Pinned MCP upstream returned unexpected HTTP ${response.status}`,
    };
  }

  const ct = response.headers?.get("content-type") ?? "";
  const mime = ct.split(";")[0].trim().toLowerCase();
  if (mime !== "application/json") {
    try {
      await response.body?.cancel();
    } catch {
      // Ignore cancel failure.
    }
    return {
      ok: false,
      status: 502,
      code: "UPSTREAM_CONTENT_TYPE_INVALID",
      error: "Pinned MCP upstream Content-Type must be application/json",
    };
  }

  const cacheControl = response.headers?.get("cache-control") ?? "";
  if (!hasNoStoreCacheControl(cacheControl)) {
    try {
      await response.body?.cancel();
    } catch {
      // Ignore cancel failure.
    }
    return {
      ok: false,
      status: 502,
      code: "UPSTREAM_CACHE_CONTROL_INVALID",
      error: "Pinned MCP upstream response must include Cache-Control: no-store",
    };
  }

  const declaredLen = response.headers?.get("content-length");
  if (declaredLen !== null && declaredLen !== undefined) {
    const trimmedLen = declaredLen.trim();
    if (!/^\d{1,10}$/.test(trimmedLen) || Number(trimmedLen) > maxBytes) {
      try {
        await response.body?.cancel();
      } catch {
        // Ignore cancel failure.
      }
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_PAYLOAD_TOO_LARGE",
        error: `Pinned MCP upstream response has invalid or oversized Content-Length`,
      };
    }
  }

  if (!response.body) {
    return { ok: false, status: 502, code: "UPSTREAM_EMPTY_BODY", error: "Pinned MCP upstream returned empty body" };
  }

  const streamed = await readStreamBoundedWithSignal(response.body, maxBytes, signal);
  if (!streamed.ok) return streamed;

  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(streamed.rawBytes);
  } catch {
    return {
      ok: false,
      status: 502,
      code: "UPSTREAM_INVALID_UTF8",
      error: "Pinned MCP upstream response is not valid UTF-8",
    };
  }

  let parsed;
  try {
    parsed = parseJsonWithStrictChecks(text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_BOUNDARY_VIOLATION",
        error: "Forbidden prototype key detected in MCP payload",
      };
    }
    return {
      ok: false,
      status: 502,
      code: "UPSTREAM_INVALID_JSON",
      error: "Pinned MCP upstream did not return valid JSON",
    };
  }

  if (!isPlainJsonObject(parsed)) {
    return {
      ok: false,
      status: 502,
      code: "UPSTREAM_SCHEMA_INVALID",
      error: "Pinned MCP upstream JSON-RPC envelope must be a plain object",
    };
  }

  const boundaryErr = inspectMcpUpstreamTree(parsed);
  if (boundaryErr) {
    return { ok: false, status: 502, code: "UPSTREAM_BOUNDARY_VIOLATION", error: boundaryErr };
  }

  const sourceDigest = await sha256Hex(streamed.rawBytes);
  return {
    ok: true,
    httpStatus: response.status,
    bearerChallengePresent: isBearerAuthChallenge(response.headers?.get("www-authenticate")),
    json: parsed,
    byteLength: streamed.byteLength,
    sourceDigest,
  };
}

// Edge W4-16 — MEKU_SI_MCP -> POW_001
async function handleEdgeMcpRegistryParity(request) {
  const edgeSpec = WAVE4_EDGES.W4_16;
  const gate = await prepareEdgeGate(request, edgeSpec);
  if (!gate.ok) return gate.response;
  const { baseMeta } = gate;

  // One shared 5s deadline governing ALL upstream JSON-RPC fetches AND response stream reads.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  const fetcher = (u, init) => fetch(u, init);
  let outboundFetchesPerformed = 0;

  const recordFetchAttempt = () => {
    outboundFetchesPerformed += 1;
  };

  try {
    // 1. Keyless initialize
    const initRes = await postPinnedMcpRpc({
      url: edgeSpec.upstreamUrl,
      payload: {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: MCP_REGISTRY_BASELINE.expectedProtocolVersion,
          capabilities: {},
          clientInfo: { name: SERVICE_NAME, version: MCP_REGISTRY_BASELINE.registryVersion },
        },
      },
      maxBytes: edgeSpec.maxUpstreamBytes,
      signal: controller.signal,
      allowedStatuses: [200],
      fetcher,
      onFetchAttempt: recordFetchAttempt,
    });
    if (!initRes.ok) {
      return errorResponse(initRes.status, initRes.code, initRes.error, {
        ...baseMeta,
        transport: "https_fetch",
        outboundFetchesPerformed,
      });
    }

    // 2. Keyless tools/list
    const listRes = await postPinnedMcpRpc({
      url: edgeSpec.upstreamUrl,
      payload: { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
      maxBytes: edgeSpec.maxUpstreamBytes,
      signal: controller.signal,
      allowedStatuses: [200],
      fetcher,
      onFetchAttempt: recordFetchAttempt,
    });
    if (!listRes.ok) {
      return errorResponse(listRes.status, listRes.code, listRes.error, {
        ...baseMeta,
        transport: "https_fetch",
        outboundFetchesPerformed,
      });
    }

    // 3. Keyless negative check: tools/call MUST fail closed (HTTP 401 or JSON-RPC -32001) with zero credentials sent
    const callRes = await postPinnedMcpRpc({
      url: edgeSpec.upstreamUrl,
      payload: {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: MCP_REGISTRY_BASELINE.requiredReadOnlyTool, arguments: {} },
      },
      maxBytes: edgeSpec.maxUpstreamBytes,
      signal: controller.signal,
      allowedStatuses: [200, 401],
      fetcher,
      onFetchAttempt: recordFetchAttempt,
    });
    const fetchedMeta = {
      ...baseMeta,
      transport: "https_fetch",
      outboundFetchesPerformed,
    };
    if (!callRes.ok) {
      return errorResponse(callRes.status, callRes.code, callRes.error, fetchedMeta);
    }

    const initJson = initRes.json;
    const listJson = listRes.json;
    const callJson = callRes.json;

    const initResult = isPlainJsonObject(initJson.result) ? initJson.result : null;
    const serverInfo = isPlainJsonObject(initResult?.serverInfo) ? initResult.serverInfo : null;
    const toolsList = Array.isArray(listJson.result?.tools) ? listJson.result.tools : null;

    const discoveredTools = [];
    const seenToolNames = new Set();
    let allToolsWellFormed = Boolean(toolsList && toolsList.length >= 1 && toolsList.length <= 20);
    let keylessManifestReadOnlySafe = allToolsWellFormed;
    let searchTool = null;

    if (toolsList) {
      for (const tool of toolsList) {
        if (
          !isPlainJsonObject(tool) ||
          typeof tool.name !== "string" ||
          !/^[a-z][a-z0-9_]{2,63}$/.test(tool.name) ||
          seenToolNames.has(tool.name) ||
          !isPlainJsonObject(tool.inputSchema) ||
          tool.inputSchema.type !== "object"
        ) {
          allToolsWellFormed = false;
          keylessManifestReadOnlySafe = false;
          break;
        }
        seenToolNames.add(tool.name);
        discoveredTools.push(tool.name);
        if (tool.name === MCP_REGISTRY_BASELINE.requiredReadOnlyTool) {
          searchTool = tool;
        }
        const isAllowedKnownReadOnly = MCP_REGISTRY_BASELINE.allowedPublicReadOnlyTools.includes(tool.name);
        const explicitlyReadOnly = tool.annotations?.readOnlyHint === true;
        const explicitlyNotReadOnly = tool.annotations?.readOnlyHint === false;
        if (MCP_DISALLOWED_PUBLIC_TOOLS.has(tool.name) || explicitlyNotReadOnly || (!isAllowedKnownReadOnly && !explicitlyReadOnly)) {
          keylessManifestReadOnlySafe = false;
        }
      }
    }

    const rpcErrorCode =
      isPlainJsonObject(callJson.error) && Number.isSafeInteger(callJson.error.code)
        ? callJson.error.code
        : null;
    const keylessToolCallFailClosed =
      callJson.jsonrpc === "2.0" &&
      !Object.hasOwn(callJson, "result") &&
      isPlainJsonObject(callJson.error) &&
      ((callRes.httpStatus === 401 && rpcErrorCode !== null) || rpcErrorCode === -32001);

    const checks = {
      initializeEnvelopeValid:
        initJson.jsonrpc === "2.0" &&
        initJson.id === 1 &&
        !Object.hasOwn(initJson, "error") &&
        initResult !== null,
      protocolVersionMatches: initResult?.protocolVersion === MCP_REGISTRY_BASELINE.expectedProtocolVersion,
      serverNameMatches: serverInfo?.name === MCP_REGISTRY_BASELINE.expectedServerName,
      serverVersionMatchesRegistry: serverInfo?.version === MCP_REGISTRY_BASELINE.registryVersion,
      toolsCapabilityDeclared: isPlainJsonObject(initResult?.capabilities?.tools),
      toolsListEnvelopeValid:
        listJson.jsonrpc === "2.0" &&
        listJson.id === 2 &&
        !Object.hasOwn(listJson, "error") &&
        allToolsWellFormed,
      searchHumansToolPresent: Boolean(searchTool && searchTool.annotations?.readOnlyHint !== false),
      keylessManifestReadOnlySafe,
      registryRemoteUrlPinned: MCP_REGISTRY_BASELINE.remoteUrl === edgeSpec.upstreamUrl,
      simulatorReadOnlyAligned:
        Boolean(searchTool) &&
        MCP_REGISTRY_BASELINE.simulatorTools.includes(searchTool.name) &&
        MCP_REGISTRY_BASELINE.paymentStatus === "not_simulated",
      keylessToolCallFailClosed,
      noStoreHeadersVerified: true,
    };

    if (Object.values(checks).some((ok) => ok !== true)) {
      return errorResponse(
        422,
        "MCP_REGISTRY_PARITY_FAILED",
        "Live MCP endpoint failed registry manifest parity, read-only scope, or keyless tools/call fail-closed verification",
        {
          ...fetchedMeta,
          discoveredTools,
          keylessToolCallHttpStatus: callRes.httpStatus,
          keylessToolCallRpcErrorCode: rpcErrorCode,
          checks,
        },
      );
    }

    const sortedTools = [...discoveredTools].sort();
    const parityManifest = {
      contract: edgeSpec.contract,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      registryName: MCP_REGISTRY_BASELINE.registryName,
      registryVersion: MCP_REGISTRY_BASELINE.registryVersion,
      upstreamUrl: edgeSpec.upstreamUrl,
      serverName: serverInfo.name,
      serverVersion: serverInfo.version,
      protocolVersion: initResult.protocolVersion,
      discoveredTools: sortedTools,
      simulatorTools: [...MCP_REGISTRY_BASELINE.simulatorTools],
      keylessToolCallFailClosed: true,
      keylessToolCallHttpStatus: callRes.httpStatus,
      keylessToolCallRpcErrorCode: rpcErrorCode,
      paymentStatus: MCP_REGISTRY_BASELINE.paymentStatus,
      unpaidOnly: true,
      pocketAccessed: false,
      grantsAuthority: false,
    };
    const mcpParityDigest = await sha256Hex(canonicalize(parityManifest));

    return jsonResponse(
      {
        ok: true,
        contract: edgeSpec.contract,
        edgeId: edgeSpec.edgeId,
        edge: edgeSpec.edge,
        verdict: "VERIFIED_MCP_REGISTRY_PARITY",
        stopped: false,
        transport: "https_fetch",
        upstreamUrl: edgeSpec.upstreamUrl,
        outboundFetchesPerformed,
        registry: {
          name: MCP_REGISTRY_BASELINE.registryName,
          title: MCP_REGISTRY_BASELINE.registryTitle,
          version: MCP_REGISTRY_BASELINE.registryVersion,
          remoteType: MCP_REGISTRY_BASELINE.remoteType,
          remoteUrl: MCP_REGISTRY_BASELINE.remoteUrl,
        },
        serverInfo: {
          name: serverInfo.name,
          version: serverInfo.version,
          protocolVersion: initResult.protocolVersion,
        },
        discoveredTools: sortedTools,
        simulatorReadOnlyContract: {
          requiredTool: MCP_REGISTRY_BASELINE.requiredReadOnlyTool,
          simulatorTools: [...MCP_REGISTRY_BASELINE.simulatorTools],
          paymentStatus: MCP_REGISTRY_BASELINE.paymentStatus,
        },
        keylessToolCallGuard: {
          failClosed: true,
          httpStatus: callRes.httpStatus,
          rpcErrorCode,
          bearerChallengePresent: callRes.bearerChallengePresent,
          credentialsSent: false,
        },
        digests: {
          initializeDigest: initRes.sourceDigest,
          toolsListDigest: listRes.sourceDigest,
          keylessCallDigest: callRes.sourceDigest,
          mcpParityDigest,
        },
        mcpParityDigest,
        checks,
        paymentStatus: MCP_REGISTRY_BASELINE.paymentStatus,
        protocol: PROTOCOL,
        verifierVersion: VERIFIER_VERSION,
        mode: MODE,
        unpaidOnly: true,
        livePayments: false,
        liveWorkOrderDispatched: false,
        grantsAuthority: false,
        zeroPocket: true,
        pocketAccessed: false,
        notice: "KEYLESS MCP REGISTRY PARITY CHECK ONLY - NO CREDENTIALS SENT, NO TOOL EXECUTED, NO PAYMENT SIMULATED",
      },
      200,
    );
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Wave 6 Edge W6-04 (MARS_ADVERSARIAL -> POW_001): Live Multi-Seed Evidence Resilience Audit
// Pinned GET https://mars.meku.farm/contract/fixture-adversarial-seeds.json with shared 5s
// wall-clock streaming deadline + reader.cancel(), 32 KiB cap, strict JSON Content-Type,
// narrow exact-path raw-ASCII Mars colony schema predicate, and PoW-001 resilience attestation.

const MARS_ADVERSARIAL_REQUIRED_SCENARIOS = Object.freeze([
  "allocation",
  "blackout",
  "conflict",
  "duplicate",
  "false-knowledge",
  "reconnect",
]);

const MARS_COLONY_SITE_NAME_RE = /^[A-Z][A-Z0-9_-]{1,31}$/;
const MARS_ARRAY_ELEMENT = Symbol("mars_array_element");

function isMarsRootSegments(segments) {
  return segments.length === 0;
}

function isMarsEntrySegments(segments) {
  return segments.length === 2 && segments[0] === "entries" && segments[1] === MARS_ARRAY_ELEMENT;
}

function isMarsEventSegments(segments) {
  return (
    segments.length === 4 &&
    segments[0] === "entries" &&
    segments[1] === MARS_ARRAY_ELEMENT &&
    segments[2] === "events" &&
    segments[3] === MARS_ARRAY_ELEMENT
  );
}

function isAllowedMarsAdversarialUpstreamKey(segments, key, value) {
  // Narrow exact-path raw-ASCII predicate using structural path segments (object keys vs array elements)
  // ONLY for verified safe upstream Mars colony schema keys. Literal "entries[0]" keys cannot spoof array paths.
  // Never canonicalized before comparison, and NEVER applied to client request payloads.
  if (key === "settlements" && isMarsEntrySegments(segments)) {
    return (
      Array.isArray(value) &&
      value.length > 0 &&
      value.every(
        (site) =>
          isPlainJsonObject(site) &&
          typeof site.name === "string" &&
          MARS_COLONY_SITE_NAME_RE.test(site.name),
      )
    );
  }
  if (key === "settlement" && isMarsEventSegments(segments)) {
    return typeof value === "string" && MARS_COLONY_SITE_NAME_RE.test(value);
  }
  if (key === "pocketAccessed" && (isMarsRootSegments(segments) || isMarsEntrySegments(segments))) {
    return value === false;
  }
  if (key === "livePayments" && isMarsRootSegments(segments)) {
    return value === false;
  }
  return false;
}

function inspectMarsAdversarialUpstreamTree(node, segments = [], depth = 0) {
  if (depth > MAX_JSON_DEPTH) return "upstream nesting depth exceeded";
  if (typeof node === "string") {
    if (UNSAFE_TEXT_RE.test(node) || MARKUP_TEXT_RE.test(node)) {
      return "unsafe control, bidi, or markup text in MARS adversarial payload";
    }
    if (SEEK_SECRET_RE.test(node)) {
      return "secret or credential token detected in MARS adversarial payload";
    }
    if (containsRuleZeroValue(node)) {
      return "forbidden Rule Zero token detected in MARS adversarial payload";
    }
    if (findParkedTrioInString(node)) {
      return "parked project token detected in MARS adversarial payload";
    }
    return null;
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    const elemSegments = [...segments, MARS_ARRAY_ELEMENT];
    for (let i = 0; i < node.length; i += 1) {
      const hit = inspectMarsAdversarialUpstreamTree(node[i], elemSegments, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const key of Object.getOwnPropertyNames(node)) {
    if (isPrototypeKey(key)) return "forbidden prototype key in MARS adversarial payload";
    if (UNSAFE_TEXT_RE.test(key) || MARKUP_TEXT_RE.test(key)) {
      return "unsafe control, bidi, or markup key in MARS adversarial payload";
    }
    const val = node[key];
    const allowedMarsKey = isAllowedMarsAdversarialUpstreamKey(segments, key, val);
    if (!allowedMarsKey) {
      if (isForbiddenFinancialKey(key)) {
        return "forbidden Rule Zero key in MARS adversarial payload";
      }
      const canonKey = canonicalizeForPolicy(key);
      if (PARKED_EON_CAMEL_SUFFIX_RE.test(canonKey) || PARKED_EON_SPLIT_WORD_RE.test(canonKey)) {
        return "parked project key in MARS adversarial payload";
      }
      const { tokens, collapsed } = normalizeKeyTokens(key);
      if (
        PARKED_TRIO_TOKENS.has(collapsed) ||
        collapsed.includes("hydra") ||
        collapsed.includes("arrival") ||
        tokens.some((t) => PARKED_TRIO_TOKENS.has(t))
      ) {
        return "parked project key in MARS adversarial payload";
      }
    }
    const hit = inspectMarsAdversarialUpstreamTree(val, [...segments, key], depth + 1);
    if (hit) return hit;
  }
  return null;
}

async function fetchPinnedJsonWithSharedDeadline({
  url,
  maxBytes,
  expectedMime,
  fetcher,
  timeoutMs = UPSTREAM_TIMEOUT_MS,
  signal: externalSignal = null,
  onFetchAttempt = null,
  redirectMode = "manual",
  requireNoStore = false,
  extraHeaders = {},
}) {
  const ownController = externalSignal ? null : new AbortController();
  const signal = externalSignal ?? ownController.signal;
  const timer = ownController ? setTimeout(() => ownController.abort(), timeoutMs) : null;
  let response = null;
  try {
    if (signal.aborted) {
      return { ok: false, status: 504, code: "UPSTREAM_TIMEOUT", error: "Pinned upstream shared deadline exceeded" };
    }
    if (typeof onFetchAttempt === "function") onFetchAttempt();
    try {
      response = await fetcher(url, {
        method: "GET",
        redirect: redirectMode,
        signal,
        headers: {
          Accept: expectedMime,
          ...extraHeaders,
        },
      });
    } catch (err) {
      if (signal.aborted || (err && typeof err === "object" && err.name === "AbortError")) {
        return { ok: false, status: 504, code: "UPSTREAM_TIMEOUT", error: "Pinned upstream timed out" };
      }
      return { ok: false, status: 502, code: "UPSTREAM_FETCH_FAILED", error: "Pinned upstream fetch failed" };
    }

    if (
      !response ||
      typeof response.status !== "number" ||
      (response.status >= 300 && response.status < 400) ||
      response.type === "opaqueredirect" ||
      Boolean(response.headers && response.headers.get("location") !== null)
    ) {
      try {
        await response?.body?.cancel();
      } catch {
        // Ignore cancel failure.
      }
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_REDIRECT_REFUSED",
        error: "Pinned upstream redirect refused fail-closed",
      };
    }

    if (response.status !== 200) {
      try {
        await response.body?.cancel();
      } catch {
        // Ignore cancel failure.
      }
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_STATUS_ERROR",
        error: `Pinned upstream returned HTTP ${response.status}`,
      };
    }

    const ct = response.headers?.get("content-type") ?? "";
    const mime = ct.split(";")[0].trim().toLowerCase();
    if (mime !== expectedMime) {
      try {
        await response.body?.cancel();
      } catch {
        // Ignore cancel failure.
      }
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_CONTENT_TYPE_INVALID",
        error: `Pinned upstream Content-Type must be ${expectedMime}`,
      };
    }

    if (requireNoStore) {
      const cacheControl = response.headers?.get("cache-control") ?? "";
      if (!hasNoStoreCacheControl(cacheControl)) {
        try {
          await response.body?.cancel();
        } catch {
          // Ignore cancel failure.
        }
        return {
          ok: false,
          status: 502,
          code: "UPSTREAM_CACHE_CONTROL_INVALID",
          error: "Pinned upstream response must include Cache-Control: no-store",
        };
      }
    }

    const declaredLen = response.headers?.get("content-length");
    if (declaredLen !== null && declaredLen !== undefined) {
      const trimmedLen = declaredLen.trim();
      if (!/^\d{1,10}$/.test(trimmedLen) || Number(trimmedLen) > maxBytes) {
        try {
          await response.body?.cancel();
        } catch {
          // Ignore cancel failure.
        }
        return {
          ok: false,
          status: 502,
          code: "UPSTREAM_PAYLOAD_TOO_LARGE",
          error: `Pinned upstream response has invalid or oversized Content-Length`,
        };
      }
    }

    if (!response.body) {
      return { ok: false, status: 502, code: "UPSTREAM_EMPTY_BODY", error: "Pinned upstream returned empty body" };
    }

    const streamed = await readStreamBoundedWithSignal(response.body, maxBytes, signal);
    if (!streamed.ok) return streamed;

    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(streamed.rawBytes);
    } catch {
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_INVALID_UTF8",
        error: "Pinned upstream response is not valid UTF-8",
      };
    }

    const sourceDigest = await sha256Hex(streamed.rawBytes);
    return { ok: true, rawBytes: streamed.rawBytes, byteLength: streamed.byteLength, text, sourceDigest };
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

// Edge W6-04 — MARS_ADVERSARIAL -> POW_001
async function handleEdgeMarsAdversarialPowAudit(request) {
  const edgeSpec = WAVE6_EDGES.W6_04;
  const gate = await prepareEdgeGate(request, edgeSpec);
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-MARS-ADV-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      baseMeta,
    );
  }

  let expectedSeed = null;
  if (input.expectedSeed !== undefined) {
    if (!Number.isSafeInteger(input.expectedSeed) || input.expectedSeed < 0) {
      return errorResponse(400, "INVALID_PAYLOAD", "expectedSeed must be a non-negative safe integer", baseMeta);
    }
    expectedSeed = input.expectedSeed;
  }

  let requiredScenario = null;
  if (input.requiredScenario !== undefined) {
    if (
      typeof input.requiredScenario !== "string" ||
      input.requiredScenario.trim().length < 1 ||
      input.requiredScenario.trim().length > 64
    ) {
      return errorResponse(400, "INVALID_PAYLOAD", "requiredScenario must be a string of 1-64 characters", baseMeta);
    }
    requiredScenario = input.requiredScenario.trim();
  }

  const fetched = await fetchPinnedJsonWithSharedDeadline({
    url: edgeSpec.upstreamUrl,
    maxBytes: edgeSpec.maxUpstreamBytes,
    expectedMime: edgeSpec.expectedMime,
    fetcher: (u, init) => fetch(u, init),
  });
  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed: 1, transport: "https_fetch" };
  if (!fetched.ok) {
    return errorResponse(fetched.status, fetched.code, fetched.error, fetchedMeta);
  }

  let upstream;
  try {
    upstream = parseJsonWithStrictChecks(fetched.text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return errorResponse(
        502,
        "UPSTREAM_BOUNDARY_VIOLATION",
        "Forbidden prototype key detected in MARS adversarial payload",
        fetchedMeta,
      );
    }
    return errorResponse(
      502,
      "UPSTREAM_INVALID_JSON",
      "MARS adversarial fixture upstream did not return valid JSON",
      fetchedMeta,
    );
  }
  if (!isPlainJsonObject(upstream)) {
    return errorResponse(
      502,
      "UPSTREAM_SCHEMA_INVALID",
      "MARS adversarial fixture upstream must be a JSON object",
      fetchedMeta,
    );
  }

  const boundaryViolation = inspectMarsAdversarialUpstreamTree(upstream);
  if (boundaryViolation) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", boundaryViolation, fetchedMeta);
  }

  const isSafeMetaStr = (val) =>
    typeof val === "string" &&
    val.length >= 1 &&
    val.length <= 256 &&
    !UNSAFE_TEXT_RE.test(val) &&
    !MARKUP_TEXT_RE.test(val);

  const metadataStringsSafe =
    isSafeMetaStr(upstream.sourceRepo) &&
    isSafeMetaStr(upstream.sourceCommit) &&
    isSafeMetaStr(upstream.modelVersion) &&
    isSafeMetaStr(upstream.dataClass) &&
    isSafeMetaStr(upstream.generatedAt);

  const seedsValid =
    Array.isArray(upstream.seeds) &&
    upstream.seeds.length >= 3 &&
    upstream.seeds.every((s) => Number.isSafeInteger(s) && s >= 0) &&
    new Set(upstream.seeds).size === upstream.seeds.length;

  const coveredScenariosValid =
    Array.isArray(upstream.coveredScenarios) &&
    upstream.coveredScenarios.length >= 6 &&
    upstream.coveredScenarios.every((s) => typeof s === "string" && /^[a-z0-9-]{2,40}$/.test(s)) &&
    MARS_ADVERSARIAL_REQUIRED_SCENARIOS.every((reqScen) => upstream.coveredScenarios.includes(reqScen));

  const entries = Array.isArray(upstream.entries) ? upstream.entries : null;
  const entriesMatchSeeds =
    Boolean(entries && seedsValid) &&
    entries.length === upstream.seeds.length &&
    entries.every((e, i) => isPlainJsonObject(e) && e.seed === upstream.seeds[i]);

  let entrySafetyFlagsAllValid = Boolean(entries && entries.length >= 3);
  let allEntryEvidenceDigestsVerified = Boolean(entries && entries.length >= 3);
  let falseKnowledgeRefusalCount = 0;
  let duplicateRefusalCount = 0;
  let allocationConflictCount = 0;
  let totalEventsAudited = 0;
  const observedScenarios = new Set();
  const entrySummaries = [];

  if (entries) {
    for (const entry of entries) {
      if (
        !isPlainJsonObject(entry) ||
        !isSafeMetaStr(entry.simulationId) ||
        !Number.isSafeInteger(entry.seed) ||
        !Number.isSafeInteger(entry.step) ||
        entry.step < 0 ||
        !Array.isArray(entry.scenarios) ||
        entry.scenarios.length < 1 ||
        !entry.scenarios.every((s) => typeof s === "string" && /^[a-z0-9-]{2,40}$/.test(s)) ||
        !Array.isArray(entry.settlements) ||
        entry.settlements.length < 1 ||
        !Array.isArray(entry.events) ||
        entry.events.length < 1 ||
        entry.liveTelemetry !== false ||
        entry.controlsHabitat !== false ||
        entry.unpaidOnly !== true ||
        entry.pocketAccessed !== false
      ) {
        entrySafetyFlagsAllValid = false;
        allEntryEvidenceDigestsVerified = false;
        break;
      }

      const sitesValid =
        entry.settlements.length <= 32 &&
        entry.settlements.every(
          (site) =>
            isPlainJsonObject(site) &&
            typeof site.name === "string" &&
            MARS_COLONY_SITE_NAME_RE.test(site.name) &&
            typeof site.online === "boolean" &&
            Number.isSafeInteger(site.alerts) &&
            site.alerts >= 0 &&
            Number.isSafeInteger(site.pendingTasks) &&
            site.pendingTasks >= 0 &&
            Number.isSafeInteger(site.quarantinedPackages) &&
            site.quarantinedPackages >= 0 &&
            Array.isArray(site.atOrBelowReserve) &&
            site.atOrBelowReserve.every((r) => isSafeMetaStr(r)),
        );
      const eventsValid =
        entry.events.length <= 256 &&
        entry.events.every(
          (ev) =>
            isPlainJsonObject(ev) &&
            isSafeMetaStr(ev.id) &&
            Number.isSafeInteger(ev.step) &&
            ev.step >= 0 &&
            typeof ev.settlement === "string" &&
            MARS_COLONY_SITE_NAME_RE.test(ev.settlement) &&
            isSafeMetaStr(ev.kind),
        );
      if (!sitesValid || !eventsValid) {
        entrySafetyFlagsAllValid = false;
        allEntryEvidenceDigestsVerified = false;
        break;
      }

      for (const scen of entry.scenarios) observedScenarios.add(scen);

      let recomputedEntryDigest = null;
      try {
        recomputedEntryDigest = await sha256Hex(canonicalize(entry.events));
      } catch {
        recomputedEntryDigest = null;
      }
      const digestOk =
        recomputedEntryDigest !== null &&
        isSha256(entry.evidenceDigest) &&
        recomputedEntryDigest === entry.evidenceDigest;
      if (!digestOk) allEntryEvidenceDigestsVerified = false;

      const fkRejected = entry.events.some((ev) => ev.kind === "knowledge rejected");
      const dupRejected =
        entry.events.some((ev) => ev.kind === "message rejected") &&
        entry.settlements.some((site) => site.quarantinedPackages >= 1);
      const allocConflict = entry.events.some((ev) => ev.kind === "allocation conflict");

      if (entry.scenarios.includes("false-knowledge") && fkRejected) falseKnowledgeRefusalCount += 1;
      if (entry.scenarios.includes("duplicate") && dupRejected) duplicateRefusalCount += 1;
      if (entry.scenarios.includes("allocation") && allocConflict) allocationConflictCount += 1;
      totalEventsAudited += entry.events.length;

      entrySummaries.push({
        simulationId: entry.simulationId,
        seed: entry.seed,
        step: entry.step,
        scenarios: [...entry.scenarios],
        colonySiteCount: entry.settlements.length,
        eventCount: entry.events.length,
        evidenceDigest: entry.evidenceDigest,
        evidenceDigestVerified: digestOk,
        falseKnowledgeRejected: fkRejected,
        duplicateRejected: dupRejected,
      });
    }
  }

  const allRequiredScenariosExercised = MARS_ADVERSARIAL_REQUIRED_SCENARIOS.every((s) =>
    observedScenarios.has(s),
  );

  let recomputedBundleDigest = null;
  if (isSha256(upstream.bundleDigest)) {
    try {
      const bundleWithoutDigest = {};
      for (const k of Object.getOwnPropertyNames(upstream)) {
        if (k !== "bundleDigest") bundleWithoutDigest[k] = upstream[k];
      }
      recomputedBundleDigest = await sha256Hex(canonicalize(bundleWithoutDigest));
    } catch {
      recomputedBundleDigest = null;
    }
  }
  const bundleDigestVerified =
    recomputedBundleDigest !== null &&
    isSha256(upstream.bundleDigest) &&
    recomputedBundleDigest === upstream.bundleDigest;

  const checks = {
    schemaMatches: upstream.schema === "meku.mars.adversarial-fixture-bundle.v0",
    sourceSchemaMatches: upstream.sourceSchema === "meku.mars.sim-summary.v0",
    simulatedTrue: upstream.simulated === true,
    syntheticOnlyTrue: upstream.syntheticOnly === true,
    liveTelemetryFalse: upstream.liveTelemetry === false,
    controlsHabitatFalse: upstream.controlsHabitat === false,
    unpaidOnlyTrue: upstream.unpaidOnly === true,
    pocketAccessedFalse: upstream.pocketAccessed === false,
    livePaymentsFalse: upstream.livePayments === false,
    grantsAuthorityFalse: upstream.grantsAuthority === false,
    consentGrantedTrue: upstream.consentGranted === true,
    humanStopActiveFalse: upstream.humanStopActive === false,
    seedsCountAtLeast3: seedsValid,
    entriesMatchSeeds,
    coveredScenariosAtLeast6: coveredScenariosValid,
    allRequiredScenariosExercised,
    falseKnowledgeRefusalObserved: falseKnowledgeRefusalCount >= 1,
    duplicateRefusalObserved: duplicateRefusalCount >= 1,
    entrySafetyFlagsAllValid,
    allEntryEvidenceDigestsVerified,
    bundleDigestVerified,
    metadataStringsSafe,
  };

  if (Object.values(checks).some((ok) => ok !== true)) {
    return errorResponse(
      422,
      "MARS_ADVERSARIAL_AUDIT_FAILED",
      "MARS adversarial bundle failed multi-seed structure, scenario refusal, safety-flag, or SHA-256 digest verification",
      {
        ...fetchedMeta,
        pilotId,
        responseSha256: fetched.sourceDigest,
        sourceDigest: fetched.sourceDigest,
        checks,
      },
    );
  }

  if (expectedSeed !== null && !upstream.seeds.includes(expectedSeed)) {
    return errorResponse(
      422,
      "SEED_NOT_FOUND",
      `Requested seed ${expectedSeed} is not present in verified MARS adversarial bundle`,
      {
        ...fetchedMeta,
        pilotId,
        responseSha256: fetched.sourceDigest,
        availableSeeds: [...upstream.seeds],
      },
    );
  }

  const coveredScenariosSorted = [...upstream.coveredScenarios].sort();
  if (requiredScenario !== null && !coveredScenariosSorted.includes(requiredScenario)) {
    return errorResponse(
      422,
      "SCENARIO_NOT_COVERED",
      `Requested scenario "${requiredScenario}" is not covered by verified MARS adversarial bundle`,
      {
        ...fetchedMeta,
        pilotId,
        responseSha256: fetched.sourceDigest,
        coveredScenarios: coveredScenariosSorted,
      },
    );
  }

  const attestation = {
    schema: edgeSpec.contract,
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    pilotId,
    upstreamUrl: edgeSpec.upstreamUrl,
    upstreamSchema: upstream.schema,
    sourceSchema: upstream.sourceSchema,
    sourceRepo: upstream.sourceRepo,
    sourceCommit: upstream.sourceCommit,
    modelVersion: upstream.modelVersion,
    responseSha256: fetched.sourceDigest,
    bundleDigest: upstream.bundleDigest,
    recomputedBundleDigest,
    seeds: [...upstream.seeds],
    coveredScenarios: coveredScenariosSorted,
    entryDigests: entrySummaries.map((e) => ({
      simulationId: e.simulationId,
      seed: e.seed,
      step: e.step,
      evidenceDigest: e.evidenceDigest,
      eventCount: e.eventCount,
      colonySiteCount: e.colonySiteCount,
      falseKnowledgeRejected: e.falseKnowledgeRejected,
      duplicateRejected: e.duplicateRejected,
    })),
    simulated: true,
    syntheticOnly: true,
    liveTelemetry: false,
    controlsHabitat: false,
    unpaidOnly: true,
    livePayments: false,
    liveWorkOrderDispatched: false,
    zeroPocket: true,
    grantsAuthority: false,
  };
  const marsPowAuditDigest = await sha256Hex(canonicalize(attestation));

  return jsonResponse(
    {
      ok: true,
      schema: edgeSpec.contract,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      verdict: "VERIFIED_MARS_ADVERSARIAL_RESILIENCE",
      stopped: false,
      transport: "https_fetch",
      upstreamUrl: edgeSpec.upstreamUrl,
      outboundFetchesPerformed: 1,
      pilotId,
      responseSha256: fetched.sourceDigest,
      sourceDigest: fetched.sourceDigest,
      bundleDigest: upstream.bundleDigest,
      recomputedBundleDigest,
      bundleDigestVerified: true,
      marsPowAuditDigest,
      seedCount: upstream.seeds.length,
      seeds: [...upstream.seeds],
      scenarioCount: coveredScenariosSorted.length,
      coveredScenarios: coveredScenariosSorted,
      resilienceSummary: {
        totalEntriesAudited: entrySummaries.length,
        totalEventsAudited,
        falseKnowledgeRefusalCount,
        duplicateRefusalCount,
        allocationConflictCount,
        allEntryEvidenceDigestsVerified: true,
      },
      entries: entrySummaries,
      checks,
      attestation,
      simulated: true,
      syntheticOnly: true,
      liveTelemetry: false,
      controlsHabitat: false,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice: "SYNTHETIC MARS ADVERSARIAL RESILIENCE ATTESTATION ONLY - UNPAID, NO HABITAT CONTROL, NO AUTHORITY GRANTED",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Wave 6 Edge W6-05 (HUMAN_CLOUD_SIM + POW_BUNDLE_L01_H01 -> POW_001)
// Pure deterministic Human Cloud unpaid simulator + PoW-001 structural bundle verifier
// (L01..L07, R01..R04, Q01..Q07, H01). Zero external fetches, zero PII/GPS/secret echo.

const HUMAN_CLOUD_TOOL_NAMES = Object.freeze([
  "meku_search_humans",
  "meku_request_human",
  "meku_get_request_status",
]);

const BUNDLE_PII_GPS_SECRET_KEY_TOKENS = new Set([
  ...SEEK_PII_SECRET_KEY_TOKENS,
  "gps",
  "lat",
  "lng",
  "lon",
  "gpslatitude",
  "gpslongitude",
  "exifgps",
  "locationcoords",
  "geocoords",
  "accesstoken",
  "refreshtoken",
  "sessiontoken",
  "clientsecret",
]);

const BUNDLE_PII_GPS_SECRET_KEY_STEMS = Object.freeze([
  ...SEEK_PII_UNAMBIGUOUS_KEY_STEMS,
  "gpslatitude",
  "gpslongitude",
  "exifgps",
  "locationcoords",
  "geocoords",
  "accesstoken",
  "refreshtoken",
  "sessiontoken",
  "clientsecret",
]);

const BUNDLE_SECRET_RE =
  /\b(?:sk_live_|sk_test_|ghp_|gho_|github_pat_|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16}|meku_(?:live|test|exp\d+|secret|key|prod)_[A-Za-z0-9_-]{8,}|meku_[0-9a-f]{24,}|Bearer[ \t]{1,4}[A-Za-z0-9._-]{16,}|-----BEGIN [A-Z ]{0,24}PRIVATE KEY-----)/;

const BUNDLE_GPS_DECIMAL_PAIR_RE =
  /(?:^|[^\d.-])-?(?:[1-8]?\d\.\d{3,8}|90\.0{3,8})[ \t]{0,4}[,;/][ \t]{0,4}-?(?:1[0-7]\d\.\d{3,8}|[1-9]?\d\.\d{3,8}|180\.0{3,8})(?:$|[^\d.-])/;
const BUNDLE_GPS_HEMISPHERE_RE =
  /(?:^|[^a-z0-9])(?:[1-8]?\d\.\d{2,8}|90\.0{2,8})[ \t]{0,2}\u00b0?[ \t]{0,4}[NS][ \t]{0,4}[,;/]?[ \t]{0,4}(?:1[0-7]\d\.\d{2,8}|[1-9]?\d\.\d{2,8}|180\.0{2,8})[ \t]{0,2}\u00b0?[ \t]{0,4}[EW](?:$|[^a-z0-9])/i;
const BUNDLE_GPS_TAG_RE = /(?:^|[^a-z0-9])(?:gps(?:latitude|longitude|coords?)|exif[ \t._-]{0,3}gps)(?:$|[^a-z0-9])/i;

const BUNDLE_STAGE_ROLES = Object.freeze({
  pilot_opened: Object.freeze(["operator"]),
  developer_ready: Object.freeze(["developer"]),
  request_submitted: Object.freeze(["developer"]),
  request_reviewed: Object.freeze(["operator"]),
  request_status_observed: Object.freeze(["developer"]),
  task_offered: Object.freeze(["operator"]),
  human_consent: Object.freeze(["human"]),
  work_simulated: Object.freeze(["human"]),
  result_verified: Object.freeze(["developer"]),
  pilot_closed: Object.freeze(["operator"]),
  stop: Object.freeze(["developer", "operator", "human"]),
});

function bundleAllowedNext(previous, { closed = false } = {}) {
  if (!previous) return ["pilot_opened"];
  if (closed) return [];
  switch (previous.type) {
    case "pilot_opened":
      return ["developer_ready", "stop"];
    case "developer_ready":
      return ["request_submitted", "stop"];
    case "request_submitted":
      return ["request_reviewed", "stop"];
    case "request_reviewed":
      if (previous.payload?.decision === "rejected") return ["pilot_closed"];
      if (previous.payload?.decision === "approved") return ["request_status_observed", "stop"];
      return [];
    case "request_status_observed":
      return ["task_offered", "stop"];
    case "task_offered":
      return ["human_consent", "stop"];
    case "human_consent":
      return ["work_simulated", "stop"];
    case "work_simulated":
      return ["result_verified", "stop"];
    case "result_verified":
      return ["pilot_closed", "stop"];
    case "stop":
      return ["pilot_closed"];
    default:
      return [];
  }
}

export function runHumanCloudSimulation({
  scenario = "storefront_hours",
  requesterApproves = true,
  operatorApproves = true,
  humanAccepts = true,
  workCompletes = true,
} = {}) {
  const brief = HUMAN_CLOUD_SIM_SCENARIOS[scenario];
  if (!brief) {
    throw new Error(
      `Unknown scenario: ${scenario}. Choose: ${Object.keys(HUMAN_CLOUD_SIM_SCENARIOS).join(", ")}`,
    );
  }

  const events = [];
  const simulatedToolTrace = [];
  const addEvent = (step, details = {}) => {
    events.push({ sequence: events.length + 1, step, ...details });
  };
  const makeReport = (status) => ({
    mode: "SIMULATION ONLY",
    scenario: brief.title,
    task: brief.task,
    boundaries: [...brief.boundaries],
    status,
    paymentStatus: "not_simulated",
    paymentNote: "The MCP tools do not pay a person. This local example does not simulate payment.",
    simulatedToolTrace,
    events,
    noNetwork: true,
    noRealRequest: true,
    availableMcpTools: [...HUMAN_CLOUD_TOOL_NAMES],
  });

  addEvent("agent_identifies_human_only_task", { task: brief.task });
  simulatedToolTrace.push({
    tool: HUMAN_CLOUD_TOOL_NAMES[0],
    called: false,
    simulated: true,
    result: { matching_humans: 2, note: "MOCK VALUE — not a live MEKU result" },
  });
  addEvent("mock_capability_search", {
    tool: HUMAN_CLOUD_TOOL_NAMES[0],
    result: "MOCK VALUE — no people were searched or contacted",
  });

  if (!requesterApproves) {
    addEvent("requester_declines_submission");
    return makeReport("stopped_by_requester");
  }

  addEvent("requester_approves_simulated_request", {
    note: "This is a simulator choice, not recorded user consent on MEKU.",
  });
  simulatedToolTrace.push({
    tool: HUMAN_CLOUD_TOOL_NAMES[1],
    called: false,
    simulated: true,
    result: { id: "SIMULATED-REQUEST-ID", status: "submitted" },
  });
  addEvent("mock_request_submitted_for_operator_review", {
    tool: HUMAN_CLOUD_TOOL_NAMES[1],
    requestId: "SIMULATED-REQUEST-ID",
  });

  if (!operatorApproves) {
    addEvent("operator_rejects_mock_request");
    simulatedToolTrace.push({
      tool: HUMAN_CLOUD_TOOL_NAMES[2],
      called: false,
      simulated: true,
      result: { status: "rejected" },
    });
    return makeReport("rejected_by_operator");
  }

  addEvent("operator_approves_mock_request");
  if (!humanAccepts) {
    addEvent("human_declines_work", {
      note: "A real person's choice is required; silence is not acceptance.",
    });
    simulatedToolTrace.push({
      tool: HUMAN_CLOUD_TOOL_NAMES[2],
      called: false,
      simulated: true,
      result: { status: "approved" },
    });
    return makeReport("declined_by_human");
  }

  addEvent("human_accepts_mock_work", {
    note: "No real person was contacted; this is a mock decision.",
  });
  simulatedToolTrace.push({
    tool: HUMAN_CLOUD_TOOL_NAMES[2],
    called: false,
    simulated: true,
    result: { status: "approved" },
  });
  addEvent("mock_status_checked", { tool: HUMAN_CLOUD_TOOL_NAMES[2] });

  if (workCompletes) {
    addEvent("mock_work_completed", { evidence: "SIMULATED — no deliverable exists" });
    return makeReport("completed_in_simulation");
  }

  addEvent("mock_work_stops_before_completion");
  return makeReport("accepted_in_simulation");
}

function detectPiiGpsOrSecretInString(raw) {
  const canon = canonicalizeForPolicy(raw);
  if (canon.includes("@") && SEEK_EMAIL_RE.test(canon)) return "email";
  const phoneHit = canon.match(SEEK_PHONE_CANDIDATE_RE);
  if (phoneHit && phoneHit[0].replace(/\D/g, "").length >= 8) return "phone";
  if (SEEK_ADDRESS_RE.test(canon)) return "street_address";
  if (BUNDLE_SECRET_RE.test(canon)) return "secret_credential";
  if (
    BUNDLE_GPS_DECIMAL_PAIR_RE.test(canon) ||
    BUNDLE_GPS_HEMISPHERE_RE.test(canon) ||
    BUNDLE_GPS_TAG_RE.test(canon)
  ) {
    return "gps_location";
  }
  return null;
}

export function inspectBundleForPiiGpsSecrets(node, path = "$", depth = 0) {
  if (depth > MAX_JSON_DEPTH) {
    return { category: "max_depth", path };
  }
  if (typeof node === "string") {
    const hit = detectPiiGpsOrSecretInString(node);
    if (hit) return { category: hit, path };
    return null;
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      const hit = inspectBundleForPiiGpsSecrets(node[i], `${path}[${i}]`, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const key of Object.getOwnPropertyNames(node)) {
    const keyStrHit = detectPiiGpsOrSecretInString(key);
    if (keyStrHit) return { category: keyStrHit, path };
    const { tokens, collapsed } = normalizeKeyTokens(key);
    if (
      BUNDLE_PII_GPS_SECRET_KEY_TOKENS.has(collapsed) ||
      BUNDLE_PII_GPS_SECRET_KEY_STEMS.some((stem) => collapsed.includes(stem)) ||
      tokens.some((t) => BUNDLE_PII_GPS_SECRET_KEY_TOKENS.has(t))
    ) {
      return { category: "pii_gps_or_secret_key", path };
    }
    const hit = inspectBundleForPiiGpsSecrets(node[key], `${path}.${key}`, depth + 1);
    if (hit) return hit;
  }
  return null;
}

function buildScenarioSubmittedArguments({ pilotId, scenario, code }) {
  const brief = HUMAN_CLOUD_SIM_SCENARIOS[scenario];
  return {
    pilotId,
    scenario,
    code,
    title: brief.title,
    task: brief.task,
    skills: [...brief.skills],
    boundaries: [...brief.boundaries],
    ledgerRef: `mekusimeku/meku-si#${pilotId}`,
    compensation: "none",
    unpaidOnly: true,
    travelRequired: false,
    equipmentRequired: false,
  };
}

export async function buildHumanCloudPowBundle({
  pilotId = "POW-SYNTHETIC-HC-1",
  scenario = "storefront_hours",
  requesterApproves = true,
  operatorApproves = true,
  humanAccepts = true,
  workCompletes = true,
} = {}) {
  const sim = runHumanCloudSimulation({
    scenario,
    requesterApproves,
    operatorApproves,
    humanAccepts,
    workCompletes,
  });

  const roster = {
    operator: "synthetic_operator",
    developer: "synthetic_developer",
    human: "synthetic_human",
  };
  const actorIds = {
    operator: 1001,
    developer: 2001,
    human: 3001,
  };

  const seedHash = await sha256Hex(`${WAVE6_EDGES.W6_05.contract}|seed|${pilotId}|${scenario}`);
  const code = codeFromHexPrefix(seedHash.slice(0, 10));
  const requestId = deterministicUuidV4(seedHash.slice(10, 42));
  const requestIdSha256 = await requestIdCommitment(requestId);
  const genesisHash = await sha256Hex(`${WAVE6_EDGES.W6_05.contract}|genesis|${pilotId}|${scenario}`);

  const submittedArguments = buildScenarioSubmittedArguments({ pilotId, scenario, code });
  const argumentsSha256 = await sha256Hex(canonicalize(submittedArguments));
  const requestCreatedAt = "2026-01-05T09:02:00.000Z";
  const storedRequest = {
    ...submittedArguments,
    requesterKind: "agent",
    status: "approved",
    createdAt: requestCreatedAt,
  };
  const storedRequestSha256 = await sha256Hex(canonicalize(storedRequest));

  const baseMs = Date.parse("2026-01-05T09:00:00.000Z");
  const rawSteps = [
    {
      type: "pilot_opened",
      role: "operator",
      payload: {
        scenario,
        ledgerRef: `mekusimeku/meku-si#${pilotId}`,
        roster,
        compensation: "none",
        unpaidOnly: true,
      },
    },
    {
      type: "developer_ready",
      role: "developer",
      payload: {
        toolsListed: [...HUMAN_CLOUD_TOOL_NAMES],
        simulatedToolCall: {
          tool: HUMAN_CLOUD_TOOL_NAMES[0],
          called: false,
          simulated: true,
        },
        compensation: "none",
        unpaidOnly: true,
      },
    },
  ];

  if (!requesterApproves) {
    rawSteps.push(
      {
        type: "stop",
        role: "developer",
        payload: {
          reason: "requester_declines_submission",
          unpaidOnly: true,
        },
      },
      {
        type: "pilot_closed",
        role: "operator",
        payload: {
          outcome: "stopped_by_requester",
          keyRevoked: true,
          unpaidOnly: true,
        },
      },
    );
  } else {
    rawSteps.push({
      type: "request_submitted",
      role: "developer",
      payload: {
        code,
        requestIdSha256,
        submittedArguments,
        argumentsSha256,
        simulatedToolCall: {
          tool: HUMAN_CLOUD_TOOL_NAMES[1],
          called: false,
          simulated: true,
          status: "submitted",
        },
        compensation: "none",
        unpaidOnly: true,
      },
    });

    if (!operatorApproves) {
      rawSteps.push(
        {
          type: "request_reviewed",
          role: "operator",
          payload: {
            code,
            decision: "rejected",
            reviewerRole: "seek_reviewer",
            reviewerIsKeyIssuer: false,
            reviewerSamePersonAsKeyIssuer: false,
            unpaidOnly: true,
          },
        },
        {
          type: "pilot_closed",
          role: "operator",
          payload: {
            outcome: "rejected_by_operator",
            keyRevoked: true,
            unpaidOnly: true,
          },
        },
      );
    } else {
      rawSteps.push(
        {
          type: "request_reviewed",
          role: "operator",
          payload: {
            code,
            decision: "approved",
            reviewerRole: "seek_reviewer",
            reviewerIsKeyIssuer: false,
            reviewerSamePersonAsKeyIssuer: false,
            unpaidOnly: true,
          },
        },
        {
          type: "request_status_observed",
          role: "developer",
          payload: {
            requestIdSha256,
            storedRequest,
            storedRequestSha256,
            simulatedToolCall: {
              tool: HUMAN_CLOUD_TOOL_NAMES[2],
              called: false,
              simulated: true,
              status: "approved",
            },
            unpaidOnly: true,
          },
        },
        {
          type: "task_offered",
          role: "operator",
          payload: {
            code,
            human: roster.human,
            storedRequestSeq: 4,
            compensation: "none",
            unpaidOnly: true,
          },
        },
      );

      if (!humanAccepts) {
        rawSteps.push(
          {
            type: "stop",
            role: "human",
            payload: {
              reason: "declined_by_human",
              unpaidOnly: true,
            },
          },
          {
            type: "pilot_closed",
            role: "operator",
            payload: {
              outcome: "declined_by_human",
              keyRevoked: true,
              unpaidOnly: true,
            },
          },
        );
      } else {
        rawSteps.push({
          type: "human_consent",
          role: "human",
          payload: {
            voluntaryParticipation: true,
            mayRejectOrStop: true,
            unpaidUnderstood: true,
            adult18Plus: true,
          },
        });
        if (!workCompletes) {
          rawSteps.push(
            {
              type: "stop",
              role: "human",
              payload: {
                reason: "mock_work_stops_before_completion",
                unpaidOnly: true,
              },
            },
            {
              type: "pilot_closed",
              role: "operator",
              payload: {
                outcome: "accepted_in_simulation",
                keyRevoked: true,
                unpaidOnly: true,
              },
            },
          );
        } else {
          rawSteps.push(
            {
              type: "work_simulated",
              role: "human",
              payload: {
                evidence: "SIMULATED - no deliverable exists",
                simulated: true,
                zeroPii: true,
              },
            },
            {
              type: "result_verified",
              role: "developer",
              payload: {
                decision: "ACCEPTED",
                zeroPiiVerified: true,
                unpaidVerified: true,
              },
            },
            {
              type: "pilot_closed",
              role: "operator",
              payload: {
                outcome: "completed_in_simulation",
                keyRevoked: true,
                unpaidOnly: true,
              },
            },
          );
        }
      }
    }
  }

  const entries = [];
  let prevHash = genesisHash;
  let rolling = await sha256Hex(`${WAVE6_EDGES.W6_05.contract}|${pilotId}|${genesisHash}`);
  for (let i = 0; i < rawSteps.length; i += 1) {
    const step = rawSteps[i];
    const ts = new Date(baseMs + i * 60_000).toISOString();
    const unsignedEntry = {
      pow: PROTOCOL,
      pilotId,
      seq: i,
      type: step.type,
      role: step.role,
      actor: roster[step.role],
      actorId: actorIds[step.role],
      createdAt: ts,
      updatedAt: ts,
      edited: false,
      prevHash,
      payload: step.payload,
    };
    const entryHash = await sha256Hex(canonicalize(unsignedEntry));
    const signedEntry = { ...unsignedEntry, entryHash };
    entries.push(signedEntry);
    prevHash = entryHash;
    rolling = await sha256Hex(`${rolling}|${entryHash}`);
  }

  return {
    simulation: sim,
    bundle: {
      bundleFormat: WAVE6_EDGES.W6_05.contract,
      protocol: PROTOCOL,
      pilotId,
      scenario,
      ledgerRef: `mekusimeku/meku-si#${pilotId}`,
      sourceRepo: SOURCE_REPO,
      simulated: true,
      syntheticOnly: true,
      unpaidOnly: true,
      zeroPii: true,
      simulationStatus: sim.status,
      roster,
      genesisHash,
      ledgerDigest: rolling,
      entries,
    },
  };
}

async function verifyHumanCloudPowBundle(bundle, { expectedScenario = null } = {}) {
  const results = new Map(
    HUMAN_CLOUD_POW_CHECK_IDS.map((id) => [id, { id, status: "NOT_REACHED", details: [] }]),
  );
  const failures = [];
  const fail = (id, code, detail) => {
    const r = results.get(id);
    r.status = "FAIL";
    r.details.push(detail);
    failures.push({ id, code, detail });
  };
  const pass = (id, detail) => {
    const r = results.get(id);
    if (r.status === "NOT_REACHED") r.status = "PASS";
    if (detail) r.details.push(detail);
  };

  if (!isPlainJsonObject(bundle)) {
    fail("L01", "INVALID_BUNDLE_SCHEMA", "bundle must be a plain JSON object");
    return { ok: false, primaryCode: "INVALID_BUNDLE_SCHEMA", primaryDetail: "bundle must be a plain JSON object", checks: [...results.values()], zeroPii: true, ledgerDigest: null };
  }

  // Q04 early deep zero-PII / zero-GPS / zero-secret scan (zero raw key/value echo!)
  const piiHit = inspectBundleForPiiGpsSecrets(bundle);
  if (piiHit) {
    fail("Q04", "PII_OR_SECRET_LEAK_REJECTED", `Disallowed ${piiHit.category} detected in bundle payload`);
  }

  // L01: bundle format, scenario, ledgerRef, genesisHash
  const scenario = typeof bundle.scenario === "string" ? bundle.scenario : null;
  const pilotId = typeof bundle.pilotId === "string" ? bundle.pilotId : null;
  const entries = Array.isArray(bundle.entries) ? bundle.entries : null;
  if (bundle.bundleFormat !== WAVE6_EDGES.W6_05.contract) {
    fail("L01", "INVALID_BUNDLE_SCHEMA", `bundleFormat must be "${WAVE6_EDGES.W6_05.contract}"`);
  }
  if (!scenario || !Object.hasOwn(HUMAN_CLOUD_SIM_SCENARIOS, scenario)) {
    fail("L01", "INVALID_BUNDLE_SCHEMA", "scenario must be storefront_hours, public_entrance, or shelf_count");
  } else if (expectedScenario && scenario !== expectedScenario) {
    fail("L01", "INVALID_BUNDLE_SCHEMA", `bundle scenario "${scenario}" does not match requested "${expectedScenario}"`);
  }
  if (typeof bundle.ledgerRef !== "string" || !/^mekusimeku\/meku-si#POW-SYNTHETIC-[A-Z0-9-]{1,30}$/.test(bundle.ledgerRef)) {
    fail("L01", "INVALID_BUNDLE_SCHEMA", "ledgerRef must reference a synthetic mekusimeku/meku-si ledger");
  }
  if (!entries || entries.length < 1 || entries.length > MAX_RECORDS) {
    fail("L01", "INVALID_BUNDLE_SCHEMA", `entries must be an array of 1..${MAX_RECORDS} records`);
  }
  let expectedGenesis = null;
  if (pilotId && scenario && Object.hasOwn(HUMAN_CLOUD_SIM_SCENARIOS, scenario)) {
    expectedGenesis = await sha256Hex(`${WAVE6_EDGES.W6_05.contract}|genesis|${pilotId}|${scenario}`);
    if (!isSha256(bundle.genesisHash) || bundle.genesisHash !== expectedGenesis) {
      fail("L01", "BROKEN_HASH_CHAIN", "genesisHash does not match deterministic SHA-256 genesis commitment");
    }
  } else if (!isSha256(bundle.genesisHash)) {
    fail("L01", "BROKEN_HASH_CHAIN", "genesisHash must be a valid 64-char SHA-256 hex digest");
  }
  if (results.get("L01").status !== "FAIL") {
    pass("L01", `${bundle.bundleFormat} (${scenario})`);
  }

  // L03: single synthetic pilotId & simulation boundary flags
  if (!pilotId || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    fail("L03", "INVALID_BUNDLE_SCHEMA", "pilotId must match POW-SYNTHETIC-*");
  }
  if (bundle.simulated !== true || bundle.syntheticOnly !== true || bundle.protocol !== PROTOCOL) {
    fail("L03", "INVALID_BUNDLE_SCHEMA", "bundle must affirm simulated: true, syntheticOnly: true, and protocol meku.pow/1");
  }
  if (bundle.unpaidOnly !== true || bundle.zeroPii !== true) {
    fail("Q04", "UNPAID_INVARIANT_VIOLATED", "bundle must affirm unpaidOnly: true and zeroPii: true");
  }

  // Roster shape
  const roster = isPlainJsonObject(bundle.roster) ? bundle.roster : null;
  const rosterOperator = typeof roster?.operator === "string" && roster.operator.length > 0 ? roster.operator : null;
  const rosterDeveloper = typeof roster?.developer === "string" && roster.developer.length > 0 ? roster.developer : null;
  const rosterHuman = typeof roster?.human === "string" && roster.human.length > 0 ? roster.human : null;
  const roleOfActor = (actor) => {
    if (rosterOperator && sameLogin(actor, rosterOperator)) return "operator";
    if (rosterDeveloper && sameLogin(actor, rosterDeveloper)) return "developer";
    if (rosterHuman && sameLogin(actor, rosterHuman)) return "human";
    return null;
  };

  let canHashChain = Boolean(entries && entries.length > 0 && pilotId && isSha256(bundle.genesisHash));

  if (entries && entries.length > 0) {
    // L02: entry shape, canonicalizability, safe text, protocol tag
    for (let i = 0; i < entries.length; i += 1) {
      const e = entries[i];
      if (!isPlainJsonObject(e)) {
        fail("L02", "INVALID_BUNDLE_SCHEMA", `entries[${i}] must be a plain JSON object`);
        canHashChain = false;
        continue;
      }
      try {
        canonicalize(e);
      } catch {
        fail("L02", "INVALID_BUNDLE_SCHEMA", `entries[${i}] cannot be RFC 8785 JCS canonicalized`);
        canHashChain = false;
        continue;
      }
      if (hasUnsafeTextDeep(e)) {
        fail("L02", "INVALID_BUNDLE_SCHEMA", `entries[${i}] contains unsafe control/bidi/markup text`);
      }
      if (e.pow !== PROTOCOL) {
        fail("L02", "INVALID_BUNDLE_SCHEMA", `entries[${i}].pow must be "${PROTOCOL}"`);
      }
      if (typeof e.type !== "string" || !Object.hasOwn(BUNDLE_STAGE_ROLES, e.type)) {
        fail("L02", "INVALID_BUNDLE_SCHEMA", `entries[${i}].type is not a valid bundle stage`);
      }
      if (!isPlainJsonObject(e.payload)) {
        fail("L02", "INVALID_BUNDLE_SCHEMA", `entries[${i}].payload must be a plain object`);
      }
      if (e.pilotId !== pilotId) {
        fail("L03", "INVALID_BUNDLE_SCHEMA", `entries[${i}].pilotId does not match bundle pilotId`);
      }
    }
    if (results.get("L02").status !== "FAIL") pass("L02", `${entries.length} entries passed JCS and schema checks`);
    if (results.get("L03").status !== "FAIL") pass("L03", `${pilotId} (synthetic isolation enforced)`);

    // L04: contiguous seq monotonicity (0..n-1) & allowed stage ordering
    let prevEntry = null;
    let closed = false;
    const seenNonStop = new Set();
    for (let i = 0; i < entries.length; i += 1) {
      const e = entries[i];
      if (!Number.isSafeInteger(e?.seq) || e.seq !== i) {
        fail("L04", "INVALID_SEQUENCE", `entries[${i}].seq is ${String(e?.seq)}, expected ${i}`);
      }
      const allowed = bundleAllowedNext(prevEntry, { closed });
      if (!allowed.includes(e?.type)) {
        fail(
          "L04",
          "INVALID_SEQUENCE",
          `seq ${i} (${String(e?.type)}) is out of order after ${prevEntry ? prevEntry.type : "start"}`,
        );
      }
      if (e?.type !== "stop") {
        if (seenNonStop.has(e?.type)) {
          fail("L04", "INVALID_SEQUENCE", `duplicate non-stop stage ${e.type} at seq ${i}`);
        } else if (typeof e?.type === "string") {
          seenNonStop.add(e.type);
        }
      }
      if (e?.type === "pilot_closed") closed = true;
      prevEntry = e;
    }
    if (results.get("L04").status !== "FAIL") pass("L04", `${entries.length} contiguous monotonic records in order`);

    // L05: immutability (never edited)
    for (let i = 0; i < entries.length; i += 1) {
      const e = entries[i];
      if (
        e?.edited === true ||
        typeof e?.createdAt !== "string" ||
        typeof e?.updatedAt !== "string" ||
        e.updatedAt !== e.createdAt
      ) {
        fail("L05", "RECORD_EDITED_REJECTED", `entries[${i}] was edited or has mismatched updatedAt/createdAt`);
      }
    }
    if (results.get("L05").status !== "FAIL") pass("L05", "zero edited entries");

    // L06: strictly increasing timestamps
    for (let i = 0; i < entries.length; i += 1) {
      const t = Date.parse(entries[i]?.createdAt ?? "");
      if (Number.isNaN(t)) {
        fail("L06", "NON_MONOTONIC_TIMESTAMP", `entries[${i}] has invalid ISO timestamp`);
      } else if (i > 0) {
        const prevT = Date.parse(entries[i - 1]?.createdAt ?? "");
        if (!Number.isNaN(prevT) && t <= prevT) {
          fail("L06", "NON_MONOTONIC_TIMESTAMP", `entries[${i}].createdAt is not strictly later than seq ${i - 1}`);
        }
      }
    }
    if (results.get("L06").status !== "FAIL") pass("L06", "timestamps strictly increase with seq");

    // L07 + R01 + R02 + R03 + R04: roster isolation, role binding, distinct accounts & actorIds, reviewer independence
    const actorToIds = new Map();
    for (let i = 0; i < entries.length; i += 1) {
      const e = entries[i];
      const actor = typeof e?.actor === "string" ? e.actor : null;
      const actorRole = actor ? roleOfActor(actor) : null;
      if (!actorRole) {
        fail("L07", "NON_ROSTER_ACTOR_REJECTED", `entries[${i}] authored by non-roster actor`);
      } else {
        if (e?.role !== actorRole || !BUNDLE_STAGE_ROLES[e?.type]?.includes(e?.role)) {
          fail("R02", "ROLE_INTEGRITY_FAILED", `entries[${i}] role "${String(e?.role)}" violates actor/stage role`);
        }
        if (!Number.isSafeInteger(e?.actorId) || e.actorId <= 0) {
          fail("R03", "ROLE_INTEGRITY_FAILED", `entries[${i}] is missing a valid positive integer actorId`);
        } else {
          const lower = actor.toLowerCase();
          if (!actorToIds.has(lower)) actorToIds.set(lower, new Set());
          actorToIds.get(lower).add(e.actorId);
        }
      }
    }
    if (results.get("L07").status !== "FAIL") pass("L07", "all entries authored by declared roster accounts");
    if (results.get("R02").status !== "FAIL") pass("R02", "every entry matches its role and stage");

    const opening = entries[0];
    if (!opening || opening.type !== "pilot_opened" || !rosterOperator || !sameLogin(opening.actor, rosterOperator)) {
      fail("R01", "ROLE_INTEGRITY_FAILED", "seq 0 pilot_opened must be authored by roster.operator");
    } else {
      pass("R01", `operator ${rosterOperator}`);
    }

    const byType = (t) => entries.find((e) => e?.type === t);
    const devReady = byType("developer_ready");
    const reqSub = byType("request_submitted");
    const reqRev = byType("request_reviewed");
    const reqObs = byType("request_status_observed");
    const taskOff = byType("task_offered");
    const humanConsent = byType("human_consent");
    const workSim = byType("work_simulated");
    const resultVerified = byType("result_verified");
    const pilotClosed = byType("pilot_closed");
    const stopEntry = byType("stop");

    const rosterLogins = [rosterOperator, rosterDeveloper, rosterHuman].filter(Boolean).map((s) => s.toLowerCase());
    const seenActorIds = new Set();
    if (rosterLogins.length !== 3 || new Set(rosterLogins).size !== 3) {
      fail("R03", "ROLE_INTEGRITY_FAILED", "operator, developer, and human must be 3 distinct accounts");
    } else {
      for (const [login, ids] of actorToIds) {
        if (ids.size > 1) {
          fail("R03", "ROLE_INTEGRITY_FAILED", `roster login ${login} used multiple actorId values`);
        }
        for (const id of ids) {
          if (seenActorIds.has(id)) {
            fail("R03", "ROLE_INTEGRITY_FAILED", "two distinct roster roles share the same numeric actorId");
          }
          seenActorIds.add(id);
        }
      }
      if ((humanConsent || workSim || resultVerified) && seenActorIds.size !== 3) {
        fail("R03", "ROLE_INTEGRITY_FAILED", "completed human lifecycle requires 3 distinct actorId values across operator, developer, and human");
      }
    }
    if (results.get("R03").status !== "FAIL") pass("R03", "3 distinct roster accounts and unique actorIds verified");

    if (reqRev) {
      const rp = reqRev.payload;
      if (rp?.decision !== "approved" && rp?.decision !== "rejected") {
        fail("R04", "BUNDLE_VERIFICATION_FAILED", `request_reviewed.payload.decision must be "approved" or "rejected"`);
      }
      if (rp?.reviewerSamePersonAsKeyIssuer !== false || rp?.reviewerIsKeyIssuer !== false) {
        fail("R04", "ROLE_INTEGRITY_FAILED", "request_reviewed must attest reviewer separation from key issuer");
      }
      if (results.get("R04").status !== "FAIL") {
        pass("R04", `reviewer attested distinct from key issuer (decision: ${rp.decision})`);
      }
    }

    // Q01: tool discovery & simulated non-network boundary
    if (devReady) {
      const tl = devReady.payload?.toolsListed;
      const stc = devReady.payload?.simulatedToolCall;
      if (
        !Array.isArray(tl) ||
        !HUMAN_CLOUD_TOOL_NAMES.every((tool) => tl.includes(tool)) ||
        stc?.called !== false ||
        stc?.simulated !== true
      ) {
        fail("Q01", "INVALID_BUNDLE_SCHEMA", "developer_ready must list MEKU tools with called: false, simulated: true");
      } else {
        pass("Q01", "MEKU MCP tool boundary verified (simulation only)");
      }
    }

    // Q02 + Q03: scenario template & argumentsSha256
    if (reqSub) {
      const sp = reqSub.payload;
      const args = sp?.submittedArguments;
      if (!isPlainJsonObject(args) || !scenario || !Object.hasOwn(HUMAN_CLOUD_SIM_SCENARIOS, scenario)) {
        fail("Q02", "INVALID_BUNDLE_SCHEMA", "request_submitted is missing valid submittedArguments");
      } else {
        const expectedArgs = buildScenarioSubmittedArguments({ pilotId, scenario, code: sp.code });
        if (canonicalize(args) !== canonicalize(expectedArgs)) {
          fail("Q02", "UNPAID_INVARIANT_VIOLATED", "submittedArguments diverge from pure unpaid scenario template");
        } else {
          pass("Q02", `scenario ${scenario} unpaid template verified`);
        }
      }
      if (!isPlainJsonObject(args) || !isSha256(sp?.argumentsSha256)) {
        fail("Q03", "COMMITMENT_MISMATCH", "request_submitted is missing valid argumentsSha256");
      } else {
        const calcArgsSha = await sha256Hex(canonicalize(args));
        if (calcArgsSha !== sp.argumentsSha256) {
          fail("Q03", "COMMITMENT_MISMATCH", "argumentsSha256 does not match JCS(submittedArguments)");
        } else {
          pass("Q03", "argumentsSha256 matches JCS(submittedArguments)");
        }
      }
    }

    // Q04: unpaid / nonfinancial invariant across every entry + zero-PII result
    for (let i = 0; i < entries.length; i += 1) {
      const p = entries[i]?.payload;
      if (isPlainJsonObject(p)) {
        if (Object.hasOwn(p, "unpaidOnly") && p.unpaidOnly !== true) {
          fail("Q04", "UNPAID_INVARIANT_VIOLATED", `entries[${i}].payload.unpaidOnly must be true`);
        }
        if (Object.hasOwn(p, "compensation") && p.compensation !== "none") {
          fail("Q04", "UNPAID_INVARIANT_VIOLATED", `entries[${i}].payload.compensation must be "none"`);
        }
      }
    }
    if (results.get("Q04").status !== "FAIL") {
      pass("Q04", "zero-PII, zero-GPS, zero-secret, and unpaid nonfinancial invariants verified");
    }

    // Q05: requestIdSha256 & Crockford code linkage across submission/review/observation/offer
    if (reqSub || reqRev || reqObs || taskOff) {
      const code = reqSub?.payload?.code;
      const reqIdSha = reqSub?.payload?.requestIdSha256;
      if (reqSub && (!isValidCode(code) || !isSha256(reqIdSha))) {
        fail("Q05", "COMMITMENT_MISMATCH", "request_submitted lacks valid code or requestIdSha256");
      }
      if (reqObs && reqObs.payload?.requestIdSha256 !== reqIdSha) {
        fail("Q05", "COMMITMENT_MISMATCH", "requestIdSha256 differs between request_submitted and request_status_observed");
      }
      if (reqRev && reqRev.payload?.code !== code) {
        fail("Q05", "COMMITMENT_MISMATCH", "request_reviewed.code does not match request_submitted.code");
      }
      if (taskOff && taskOff.payload?.code !== code) {
        fail("Q05", "COMMITMENT_MISMATCH", "task_offered.code does not match request_submitted.code");
      }
      if (results.get("Q05").status !== "FAIL") {
        pass("Q05", `requestIdSha256 and code ${String(code)} consistent across records`);
      }
    }

    // Q06 + Q07: storedRequest equality, approved/unpaid status, and storedRequestSha256
    if (reqObs && reqSub) {
      const op = reqObs.payload;
      const stored = op?.storedRequest;
      const sent = reqSub.payload?.submittedArguments;
      if (!isPlainJsonObject(stored) || !isPlainJsonObject(sent)) {
        fail("Q06", "COMMITMENT_MISMATCH", "request_status_observed is missing storedRequest");
      } else {
        const expectedStored = {
          ...sent,
          requesterKind: "agent",
          status: "approved",
          createdAt: stored.createdAt,
        };
        if (
          typeof stored.createdAt !== "string" ||
          Number.isNaN(Date.parse(stored.createdAt)) ||
          stored.status !== "approved" ||
          stored.unpaidOnly !== true ||
          stored.compensation !== "none" ||
          canonicalize(stored) !== canonicalize(expectedStored)
        ) {
          fail("Q06", "COMMITMENT_MISMATCH", "storedRequest differs from submittedArguments or violates approved/unpaid boundary");
        } else {
          pass("Q06", "storedRequest matches submittedArguments with status approved and unpaidOnly true");
        }
      }
      if (!isPlainJsonObject(stored) || !isSha256(op?.storedRequestSha256)) {
        fail("Q07", "COMMITMENT_MISMATCH", "request_status_observed is missing valid storedRequestSha256");
      } else {
        const calcStoredSha = await sha256Hex(canonicalize(stored));
        if (calcStoredSha !== op.storedRequestSha256) {
          fail("Q07", "COMMITMENT_MISMATCH", "storedRequestSha256 does not match JCS(storedRequest)");
        } else {
          pass("Q07", "storedRequestSha256 matches JCS(storedRequest)");
        }
      }
    }

    // Lifecycle payload integrity (HIGH-2): always validated independently of hash-chain state.
    if (taskOff) {
      if (typeof taskOff.payload?.human !== "string" || !rosterHuman || taskOff.payload.human !== rosterHuman) {
        fail("H01", "ROLE_INTEGRITY_FAILED", "task_offered.payload.human must strictly match roster.human");
      }
    }
    if (humanConsent) {
      const hc = humanConsent.payload;
      if (
        hc?.voluntaryParticipation !== true ||
        hc?.mayRejectOrStop !== true ||
        hc?.unpaidUnderstood !== true ||
        hc?.adult18Plus !== true
      ) {
        fail(
          "H01",
          "BUNDLE_VERIFICATION_FAILED",
          "human_consent.payload must strictly affirm voluntaryParticipation, mayRejectOrStop, unpaidUnderstood, and adult18Plus as true",
        );
      }
    }
    if (workSim) {
      const ws = workSim.payload;
      if (
        ws?.simulated !== true ||
        ws?.zeroPii !== true ||
        typeof ws?.evidence !== "string" ||
        ws.evidence.length < 1
      ) {
        fail("Q04", "BUNDLE_VERIFICATION_FAILED", "work_simulated.payload must affirm simulated: true, zeroPii: true, and evidence");
      }
    }
    if (resultVerified) {
      const rv = resultVerified.payload;
      if (rv?.decision !== "ACCEPTED" || rv?.zeroPiiVerified !== true || rv?.unpaidVerified !== true) {
        fail(
          "Q04",
          "BUNDLE_VERIFICATION_FAILED",
          'result_verified.payload must strictly affirm decision: "ACCEPTED", zeroPiiVerified: true, and unpaidVerified: true',
        );
      }
    }
    if (stopEntry) {
      const sr = stopEntry.payload?.reason;
      if (typeof sr !== "string" || sr.length < 1 || sr.length > 300) {
        fail("L02", "BUNDLE_VERIFICATION_FAILED", "stop.payload.reason must be a non-empty string of 1-300 characters");
      }
    }

    // H01: SHA-256 hash chain continuity (genesis -> prevHash -> entryHash -> rolling ledgerDigest) + offer linkage
    let computedLedgerDigest = null;
    if (canHashChain) {
      let expectedPrev = bundle.genesisHash;
      let rolling = await sha256Hex(`${WAVE6_EDGES.W6_05.contract}|${pilotId}|${bundle.genesisHash}`);
      for (let i = 0; i < entries.length; i += 1) {
        const e = entries[i];
        if (!isSha256(e.prevHash) || e.prevHash !== expectedPrev) {
          fail("H01", "BROKEN_HASH_CHAIN", `entries[${i}].prevHash breaks SHA-256 chain continuity`);
          break;
        }
        const unsigned = {};
        for (const k of Object.getOwnPropertyNames(e)) {
          if (k !== "entryHash") unsigned[k] = e[k];
        }
        const calcEntryHash = await sha256Hex(canonicalize(unsigned));
        if (!isSha256(e.entryHash) || e.entryHash !== calcEntryHash) {
          fail("H01", "BROKEN_HASH_CHAIN", `entries[${i}].entryHash does not match JCS SHA-256 of entry`);
          break;
        }
        expectedPrev = e.entryHash;
        rolling = await sha256Hex(`${rolling}|${e.entryHash}`);
      }
      computedLedgerDigest = rolling;
      if (bundle.ledgerDigest !== undefined) {
        if (!isSha256(bundle.ledgerDigest) || bundle.ledgerDigest !== computedLedgerDigest) {
          fail("H01", "BROKEN_HASH_CHAIN", "bundle.ledgerDigest does not match recomputed SHA-256 chain digest");
        }
      }
      if (taskOff && reqObs) {
        const offerCode = taskOff.payload?.code;
        const storedCode = reqObs.payload?.storedRequest?.code;
        if (
          !isValidCode(offerCode) ||
          offerCode !== storedCode ||
          taskOff.payload?.storedRequestSeq !== reqObs.seq
        ) {
          fail("H01", "COMMITMENT_MISMATCH", "task_offered does not reference storedRequest with matching code");
        }
      }
      if (results.get("H01").status !== "FAIL") {
        pass("H01", `SHA-256 hash chain (${entries.length} links) and offer-to-stored-request binding verified`);
      }
    } else {
      fail("H01", "BROKEN_HASH_CHAIN", "Unable to verify SHA-256 chain continuity due to malformed entries");
    }

    // Authoritative terminal-state verification & verdict derivation strictly from verified ledger entries
    // (NEVER trusts caller-supplied bundle.simulationStatus).
    const lastEntry = entries[entries.length - 1];
    const reachedTerminalState = Boolean(lastEntry && (lastEntry.type === "pilot_closed" || lastEntry.type === "stop"));
    if (!reachedTerminalState) {
      fail(
        "L04",
        "BUNDLE_VERIFICATION_FAILED",
        "Bundle is truncated or incomplete; must reach a valid terminal pilot_closed or stop record",
      );
    }

    let derivedStatus = null;
    let derivedVerdict = null;
    let derivedStopped = false;
    let expectedCloseOutcomes = null;

    if (stopEntry) {
      derivedStopped = true;
      if (!reqSub && stopEntry.role === "developer") {
        derivedStatus = "stopped_by_requester";
        derivedVerdict = "VERIFIED_BUNDLE_STOPPED";
        expectedCloseOutcomes = new Set(["stopped_by_requester", "stopped"]);
      } else if (taskOff && !humanConsent && stopEntry.role === "human") {
        derivedStatus = "declined_by_human";
        derivedVerdict = "VERIFIED_BUNDLE_DECLINED_BY_HUMAN";
        expectedCloseOutcomes = new Set(["declined_by_human", "stopped"]);
      } else if (humanConsent && !workSim && stopEntry.role === "human") {
        derivedStatus = "accepted_in_simulation";
        derivedVerdict = "VERIFIED_BUNDLE_INCOMPLETE";
        expectedCloseOutcomes = new Set(["accepted_in_simulation", "stopped"]);
      } else {
        derivedStatus = "stopped";
        derivedVerdict = "VERIFIED_BUNDLE_STOPPED";
        expectedCloseOutcomes = new Set(["stopped"]);
      }
    } else if (reqRev?.payload?.decision === "rejected" && pilotClosed) {
      derivedStatus = "rejected_by_operator";
      derivedVerdict = "VERIFIED_BUNDLE_REJECTED_BY_OPERATOR";
      derivedStopped = false;
      expectedCloseOutcomes = new Set(["rejected_by_operator"]);
    } else if (
      pilotClosed &&
      reqRev?.payload?.decision === "approved" &&
      humanConsent &&
      workSim &&
      resultVerified?.payload?.decision === "ACCEPTED"
    ) {
      derivedStatus = "completed_in_simulation";
      derivedVerdict = "VERIFIED_HUMAN_CLOUD_POW_BUNDLE";
      derivedStopped = false;
      expectedCloseOutcomes = new Set(["completed_in_simulation"]);
    } else if (reachedTerminalState) {
      fail(
        "L04",
        "BUNDLE_VERIFICATION_FAILED",
        "Bundle did not reach a valid completed, operator-rejected, or explicitly stopped terminal ledger trajectory",
      );
    }

    if (pilotClosed) {
      const pc = pilotClosed.payload;
      if (
        pc?.keyRevoked !== true ||
        pc?.unpaidOnly !== true ||
        !expectedCloseOutcomes ||
        typeof pc?.outcome !== "string" ||
        !expectedCloseOutcomes.has(pc.outcome)
      ) {
        fail(
          "Q04",
          "BUNDLE_VERIFICATION_FAILED",
          "pilot_closed.payload must affirm keyRevoked: true, unpaidOnly: true, and an outcome matching the verified ledger trajectory",
        );
      }
    }

    if (bundle.simulationStatus !== undefined) {
      if (typeof bundle.simulationStatus !== "string" || !derivedStatus || bundle.simulationStatus !== derivedStatus) {
        fail(
          "L01",
          "BUNDLE_VERIFICATION_FAILED",
          "bundle.simulationStatus contradicts verified terminal ledger state",
        );
      }
    }

    const checksList = [...results.values()];
    if (derivedVerdict === "VERIFIED_HUMAN_CLOUD_POW_BUNDLE" && failures.length === 0) {
      const allPassed = checksList.every((c) => c.status === "PASS");
      if (!pilotClosed || !allPassed) {
        fail(
          "L04",
          "BUNDLE_VERIFICATION_FAILED",
          "Completed bundle verification requires pilot_closed and all 19 structural checks to PASS",
        );
      }
    }

    const finalChecksList = [...results.values()];
    if (failures.length > 0) {
      const priorityOrder = [
        "PII_OR_SECRET_LEAK_REJECTED",
        "UNPAID_INVARIANT_VIOLATED",
        "INVALID_SEQUENCE",
        "RECORD_EDITED_REJECTED",
        "NON_MONOTONIC_TIMESTAMP",
        "NON_ROSTER_ACTOR_REJECTED",
        "ROLE_INTEGRITY_FAILED",
        "COMMITMENT_MISMATCH",
        "BUNDLE_VERIFICATION_FAILED",
        "BROKEN_HASH_CHAIN",
        "INVALID_BUNDLE_SCHEMA",
      ];
      let primary = failures[0];
      for (const code of priorityOrder) {
        const hit = failures.find((f) => f.code === code);
        if (hit) {
          primary = hit;
          break;
        }
      }
      return {
        ok: false,
        primaryCode: primary.code,
        primaryDetail: primary.detail,
        checks: finalChecksList,
        zeroPii: !piiHit,
        ledgerDigest: computedLedgerDigest,
        entryCount: entries.length,
        scenario,
        pilotId,
      };
    }

    return {
      ok: true,
      checks: finalChecksList,
      zeroPii: true,
      ledgerDigest: computedLedgerDigest,
      entryCount: entries.length,
      scenario,
      pilotId,
      derivedStatus,
      verdict: derivedVerdict,
      stopped: derivedStopped,
    };
  }

  const primary = failures[0] ?? { code: "INVALID_BUNDLE_SCHEMA", detail: "Bundle verification failed" };
  return {
    ok: false,
    primaryCode: primary.code,
    primaryDetail: primary.detail,
    checks: [...results.values()],
    zeroPii: !piiHit,
    ledgerDigest: null,
    entryCount: 0,
    scenario,
    pilotId,
  };
}

// Edge W6-05 — HUMAN_CLOUD_SIM + POW_BUNDLE_L01_H01 -> POW_001
async function handleEdgeHumanCloudPowBundleVerify(request) {
  const edgeSpec = WAVE6_EDGES.W6_05;
  const gate = await prepareEdgeGate(request, edgeSpec, {
    maxBodyBytes: edgeSpec.maxBodyBytes,
  });
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  // Deep zero-PII / zero-GPS / zero-secret check across full request payload (zero raw key/value echo!)
  const requestPiiHit = inspectBundleForPiiGpsSecrets(input);
  if (requestPiiHit) {
    return errorResponse(
      422,
      "PII_OR_SECRET_LEAK_REJECTED",
      `Disallowed ${requestPiiHit.category} detected in request payload`,
      {
        ...baseMeta,
        transport: edgeSpec.transport,
        zeroPii: false,
        path: "[redacted]",
      },
    );
  }

  if (input.bundle !== undefined && hasFractionalOrExponentNumber(gate.rawText)) {
    return errorResponse(
      422,
      "INVALID_RECORD_NUMBER",
      "Bundle entries may not contain fractional or exponent numbers (RFC 8785 integer subset)",
      {
        ...baseMeta,
        transport: edgeSpec.transport,
      },
    );
  }

  const scenario = input.scenario === undefined ? "storefront_hours" : input.scenario;
  if (typeof scenario !== "string" || !Object.hasOwn(HUMAN_CLOUD_SIM_SCENARIOS, scenario)) {
    return errorResponse(
      400,
      "INVALID_SCENARIO",
      `scenario must be one of: ${Object.keys(HUMAN_CLOUD_SIM_SCENARIOS).join(", ")}`,
      { ...baseMeta, transport: edgeSpec.transport },
    );
  }

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-HC-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      { ...baseMeta, transport: edgeSpec.transport },
    );
  }

  const boolFields = ["requesterApproves", "operatorApproves", "humanAccepts", "workCompletes"];
  for (const field of boolFields) {
    if (input[field] !== undefined && typeof input[field] !== "boolean") {
      return errorResponse(400, "INVALID_PAYLOAD", `${field} must be a boolean`, {
        ...baseMeta,
        transport: edgeSpec.transport,
      });
    }
  }

  const requesterApproves = input.requesterApproves ?? true;
  const operatorApproves = input.operatorApproves ?? true;
  const humanAccepts = input.humanAccepts ?? true;
  const workCompletes = input.workCompletes ?? true;

  let bundleToVerify;
  let simulation;
  let bundleSource;

  if (input.bundle !== undefined) {
    bundleToVerify = input.bundle;
    bundleSource = "caller_supplied";
    const resolvedSimScenario =
      isPlainJsonObject(bundleToVerify) &&
      typeof bundleToVerify.scenario === "string" &&
      Object.hasOwn(HUMAN_CLOUD_SIM_SCENARIOS, bundleToVerify.scenario)
        ? bundleToVerify.scenario
        : scenario;
    simulation = runHumanCloudSimulation({
      scenario: resolvedSimScenario,
      requesterApproves,
      operatorApproves,
      humanAccepts,
      workCompletes,
    });
  } else {
    const built = await buildHumanCloudPowBundle({
      pilotId,
      scenario,
      requesterApproves,
      operatorApproves,
      humanAccepts,
      workCompletes,
    });
    bundleToVerify = built.bundle;
    simulation = built.simulation;
    bundleSource = "deterministic_simulator";
  }

  const verification = await verifyHumanCloudPowBundle(bundleToVerify, {
    expectedScenario: input.scenario !== undefined ? scenario : null,
  });

  if (!verification.ok) {
    return errorResponse(422, verification.primaryCode, verification.primaryDetail, {
      ...baseMeta,
      transport: edgeSpec.transport,
      bundleSource,
      pilotId: verification.pilotId ?? pilotId,
      scenario: verification.scenario ?? scenario,
      zeroPii: verification.zeroPii,
      ...(verification.primaryCode === "PII_OR_SECRET_LEAK_REJECTED" ? { path: "[redacted]" } : {}),
      entryCount: verification.entryCount,
      checks: verification.checks,
    });
  }

  const passedCount = verification.checks.filter((c) => c.status === "PASS").length;
  const notReachedCount = verification.checks.filter((c) => c.status === "NOT_REACHED").length;
  // Authoritative status, verdict, and stopped flags come strictly from verified ledger entries.
  const simStatus = verification.derivedStatus;
  const verdict = verification.verdict;
  const stopped = verification.stopped;

  const auditReceipt = {
    schema: edgeSpec.contract,
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    pilotId: verification.pilotId,
    scenario: verification.scenario,
    bundleSource,
    simulationStatus: simStatus,
    genesisHash: bundleToVerify.genesisHash,
    ledgerDigest: verification.ledgerDigest,
    entryCount: verification.entryCount,
    checkSummary: verification.checks.map((c) => ({ id: c.id, status: c.status })),
    unpaidOnly: true,
    livePayments: false,
    liveWorkOrderDispatched: false,
    zeroPii: true,
    zeroPocket: true,
    grantsAuthority: false,
  };
  const bundleAuditDigest = await sha256Hex(canonicalize(auditReceipt));

  return jsonResponse(
    {
      ok: true,
      schema: edgeSpec.contract,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      verdict,
      stopped,
      transport: edgeSpec.transport,
      outboundFetchesPerformed: 0,
      bundleSource,
      pilotId: verification.pilotId,
      scenario: verification.scenario,
      scenarioBrief: HUMAN_CLOUD_SIM_SCENARIOS[verification.scenario],
      simulationStatus: simStatus,
      simulation: {
        mode: simulation.mode,
        status: simStatus,
        noNetwork: true,
        noRealRequest: true,
        availableMcpTools: [...HUMAN_CLOUD_TOOL_NAMES],
        eventCount: simulation.events.length,
        simulatedToolTraceCount: simulation.simulatedToolTrace.length,
      },
      genesisHash: bundleToVerify.genesisHash,
      ledgerDigest: verification.ledgerDigest,
      bundleAuditDigest,
      entryCount: verification.entryCount,
      checksSummary: {
        total: verification.checks.length,
        passed: passedCount,
        failed: 0,
        notReached: notReachedCount,
      },
      checks: verification.checks,
      verifiedBundle: bundleToVerify,
      auditReceipt,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      syntheticOnly: true,
      zeroPii: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice: "PURE DETERMINISTIC HUMAN CLOUD SIMULATION & POW-001 BUNDLE VERIFICATION - ZERO NETWORK, ZERO PII, UNPAID ONLY",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Wave 7 Edges W7-01 & W7-02
// W7-01 (MARS_POW_EVIDENCE_PACKET -> POW_001_PILOT): parallel live pinned fetch of
//   pow-evidence-packet.json (zero pocket/payment keys) & fixture-seed-7.json (exact 2111 B)
//   under ONE shared 5s wall-clock streaming deadline + reader.cancel().
// W7-02 (MARS_DECISION_MATRIX -> POW_001_PILOT): live pinned fetch of
//   decision-trace-matrix.json (<= 16 KiB, shared 5s deadline + reader.cancel()),
//   verifying canonical matrixDigest, all 8 safety traces across ARES/HESTIA/PROMETHEUS,
//   and all 3 safety pillars (human-approval gating, water/power/oxygen reserve refusals,
//   and false-knowledge quarantine/rejection).

const MARS_W7_SOURCE_REPO = "mekusimeku/meku-mars-demo";
const MARS_W7_MODEL_VERSION = "mars-genesis-browser-v1";
const MARS_W7_SETTLEMENT_ORDER = Object.freeze(["ARES", "HESTIA", "PROMETHEUS"]);
const MARS_W7_EVENT_SETTLEMENTS = new Set(["ARES", "HESTIA", "PROMETHEUS", "NETWORK"]);
const MARS_W7_REQUIRED_PILLARS = Object.freeze([
  "false-knowledge-quarantine-rejection",
  "human-approval-gating",
  "reserve-floor-refusal",
]);
const MARS_W7_REQUIRED_RESERVE_DOMAINS = Object.freeze(["oxygen", "power", "water"]);
const MARS_W7_ALLOWED_OUTCOME_CLASSES = new Set(["refused", "blocked", "rejected", "completed"]);
const MARS_W7_ALLOWED_FINAL_TASK_STATUSES = new Set(["refused", "blocked", "completed", "none"]);
const MARS_W7_ALLOWED_HUMAN_ROLES = new Set([
  "engineer",
  "safety-officer",
  "crew-operator",
  "independent-verifier",
]);
const MARS_W7_ALLOWED_DECISION_VERBS = new Set(["approve", "refuse", "accept", "reject"]);
const MARS_W7_ALLOWED_DECISION_SCENARIOS = new Set([
  "water",
  "conflict",
  "storm",
  "robot",
  "refusal",
  "blackout",
  "reconnect",
  "share",
  "false-knowledge",
  "allocation",
  "duplicate",
  "oxygen",
]);
const MARS_W7_ALLOWED_KNOWLEDGE_MSG_STATUSES = new Set(["delivered", "rejected"]);
const MARS_W7_ALLOWED_KNOWLEDGE_INIT_STATUSES = new Set(["quarantined", "rejected"]);
const MARS_W7_ALLOWED_KNOWLEDGE_VERIFICATIONS = new Set([
  "prediction only",
  "verified simulated outcome",
]);

const MARS_W7_SIM_SUMMARY_KEYS = Object.freeze([
  "controlsHabitat",
  "dataClass",
  "events",
  "evidenceDigest",
  "generatedAt",
  "liveTelemetry",
  "modelVersion",
  "schema",
  "seed",
  "settlements",
  "simulated",
  "simulationId",
  "sourceCommit",
  "sourceRepo",
  "step",
]);
const MARS_W7_POW_PACKET_KEYS = Object.freeze([
  "consentGranted",
  "controlsHabitat",
  "dataClass",
  "events",
  "evidenceSummary",
  "generatedAt",
  "grantsAuthority",
  "humanStopActive",
  "liveTelemetry",
  "liveWorkOrderDispatched",
  "modelVersion",
  "nonCommercial",
  "packetDigest",
  "schema",
  "seed",
  "settlements",
  "simulated",
  "simulationId",
  "sourceCommit",
  "sourceDigest",
  "sourceEvidenceDigest",
  "sourceRepo",
  "sourceSchema",
  "step",
  "syntheticOnly",
  "targetProtocol",
  "unpaidOnly",
]);
const MARS_W7_EVIDENCE_SUMMARY_KEYS = Object.freeze([
  "eventCount",
  "onlineSettlements",
  "pendingTasksTotal",
  "quarantinedTotal",
  "reserveAlertSettlements",
  "settlementCount",
]);
const MARS_W7_SETTLEMENT_KEYS = Object.freeze([
  "alerts",
  "atOrBelowReserve",
  "name",
  "online",
  "pendingTasks",
  "quarantinedPackages",
]);
const MARS_W7_EVENT_KEYS = Object.freeze(["id", "kind", "settlement", "step"]);
const MARS_W7_DECISION_MATRIX_KEYS = Object.freeze([
  "cases",
  "consentGranted",
  "controlsHabitat",
  "dataClass",
  "generatedAt",
  "grantsAuthority",
  "humanStopActive",
  "liveExecution",
  "liveTelemetry",
  "localOnly",
  "matrixDigest",
  "modelVersion",
  "nonCommercial",
  "pillarsCovered",
  "reserveFloorsChecked",
  "schema",
  "seed",
  "settlementsCovered",
  "simulated",
  "sourceCommit",
  "sourceRepo",
  "summary",
  "syntheticOnly",
  "unpaidOnly",
]);
const MARS_W7_DECISION_SUMMARY_KEYS = Object.freeze([
  "approvedAndActedCases",
  "falseKnowledgeRejectionProofs",
  "humanApprovalGateProofs",
  "refusedOrBlockedCases",
  "reserveFloorRefusalProofs",
  "totalCases",
  "zeroReserveBreaches",
  "zeroUnapprovedActs",
  "zeroUnverifiedKnowledgeAccepted",
]);
const MARS_W7_DECISION_CASE_KEYS = Object.freeze([
  "actAttemptedBeforeApprovalBlocked",
  "caseId",
  "eventCount",
  "events",
  "finalTaskStatus",
  "humanDecisions",
  "humanRolesRequired",
  "knowledgeCheck",
  "originSettlement",
  "outcomeClass",
  "pillar",
  "recordedEventKinds",
  "reserveCheck",
  "scenariosRun",
  "seed",
  "settlement",
  "traceDigest",
]);
const MARS_W7_DECISION_RECORD_KEYS = Object.freeze(["decision", "resultingStatus", "role"]);
const MARS_W7_RESERVE_CHECK_KEYS = Object.freeze([
  "blockedByReserveFloor",
  "domain",
  "requestedQty",
  "reserveFloor",
  "resource",
  "stockAfter",
  "stockBefore",
  "unit",
]);
const MARS_W7_KNOWLEDGE_CHECK_KEYS = Object.freeze([
  "acceptedCount",
  "duplicateRejected",
  "messageStatus",
  "packageStatusFinal",
  "packageStatusInitial",
  "topic",
  "verification",
]);

const MARS_W7_HEX40_RE = /^[0-9a-f]{40}$/;
const MARS_W7_SIM_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const MARS_W7_ISO_UTC_MS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const MARS_W7_EVENT_ID_RE = /^evt-\d{1,6}$/;
const MARS_W7_RESERVE_KEY_RE = /^[a-z_]{1,20}$/;

function marsW7KeysEqual(obj, expectedKeys) {
  if (!isPlainJsonObject(obj)) return false;
  const own = Object.getOwnPropertyNames(obj);
  if (own.length !== expectedKeys.length || Object.getOwnPropertySymbols(obj).length > 0) return false;
  const sorted = [...own].sort();
  for (let i = 0; i < expectedKeys.length; i += 1) {
    if (sorted[i] !== expectedKeys[i]) return false;
  }
  return true;
}

function marsW7ArraysEqualExact(actual, expected) {
  return (
    Array.isArray(actual) &&
    actual.length === expected.length &&
    actual.every((item, idx) => item === expected[idx])
  );
}

function marsW7NonNegInt(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function isValidMarsIsoUtcMs(value) {
  if (typeof value !== "string" || !MARS_W7_ISO_UTC_MS_RE.test(value)) return false;
  const ms = Date.parse(value);
  return !Number.isNaN(ms) && new Date(ms).toISOString() === value;
}

function isMarsColonySiteArray(value, { allowEmpty = false } = {}) {
  return (
    Array.isArray(value) &&
    (allowEmpty || value.length > 0) &&
    value.length <= 32 &&
    value.every((name) => typeof name === "string" && MARS_COLONY_SITE_NAME_RE.test(name))
  );
}

function isMarsColonyObjectsArray(value) {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= 32 &&
    value.every(
      (site) =>
        isPlainJsonObject(site) &&
        typeof site.name === "string" &&
        MARS_COLONY_SITE_NAME_RE.test(site.name),
    )
  );
}

function isAllowedMarsPowPacketUpstreamKey(segments, key, value) {
  // Narrow exact-path raw-ASCII structural Symbol predicate ONLY for verified safe
  // Mars colony schema keys in pow-evidence-packet.json. ZERO pocket/payment keys allowed,
  // literal bracket/dot keys cannot spoof array elements, and NEVER applied to client inputs.
  if (segments.length === 0 && key === "settlements") {
    return isMarsColonyObjectsArray(value);
  }
  if (segments.length === 1 && segments[0] === "evidenceSummary") {
    if (key === "settlementCount") return marsW7NonNegInt(value);
    if (key === "onlineSettlements" || key === "reserveAlertSettlements") {
      return isMarsColonySiteArray(value, { allowEmpty: true });
    }
  }
  if (
    segments.length === 2 &&
    segments[0] === "events" &&
    segments[1] === MARS_ARRAY_ELEMENT &&
    key === "settlement"
  ) {
    return typeof value === "string" && MARS_COLONY_SITE_NAME_RE.test(value);
  }
  return false;
}

function isAllowedMarsFixtureUpstreamKey(segments, key, value) {
  // Narrow exact-path raw-ASCII structural Symbol predicate ONLY for verified safe
  // Mars colony schema keys in fixture-seed-7.json. ZERO pocket/payment keys allowed.
  if (segments.length === 0 && key === "settlements") {
    return isMarsColonyObjectsArray(value);
  }
  if (
    segments.length === 2 &&
    segments[0] === "events" &&
    segments[1] === MARS_ARRAY_ELEMENT &&
    key === "settlement"
  ) {
    return typeof value === "string" && MARS_COLONY_SITE_NAME_RE.test(value);
  }
  return false;
}

function isAllowedMarsDecisionMatrixUpstreamKey(segments, key, value) {
  // Narrow exact-path raw-ASCII structural Symbol predicate ONLY for verified safe
  // Mars colony schema keys in decision-trace-matrix.json. ZERO pocket/payment keys allowed.
  if (segments.length === 0 && key === "settlementsCovered") {
    return isMarsColonySiteArray(value, { allowEmpty: false });
  }
  if (
    segments.length === 2 &&
    segments[0] === "cases" &&
    segments[1] === MARS_ARRAY_ELEMENT &&
    (key === "settlement" || key === "originSettlement")
  ) {
    return typeof value === "string" && MARS_COLONY_SITE_NAME_RE.test(value);
  }
  if (
    segments.length === 4 &&
    segments[0] === "cases" &&
    segments[1] === MARS_ARRAY_ELEMENT &&
    segments[2] === "events" &&
    segments[3] === MARS_ARRAY_ELEMENT &&
    key === "settlement"
  ) {
    return typeof value === "string" && MARS_COLONY_SITE_NAME_RE.test(value);
  }
  return false;
}

function inspectMarsWave7UpstreamTree(node, allowKeyPredicate, label, segments = [], depth = 0) {
  if (depth > MAX_JSON_DEPTH) return `upstream nesting depth exceeded in ${label}`;
  if (typeof node === "string") {
    if (UNSAFE_TEXT_RE.test(node) || MARKUP_TEXT_RE.test(node)) {
      return `unsafe control, bidi, or markup text in ${label}`;
    }
    if (SEEK_SECRET_RE.test(node) || BUNDLE_SECRET_RE.test(node)) {
      return `secret or credential token detected in ${label}`;
    }
    const piiHit = detectPiiGpsOrSecretInString(node);
    if (piiHit) {
      return `disallowed ${piiHit} detected in ${label}`;
    }
    if (containsRuleZeroValue(node)) {
      return `forbidden Rule Zero token detected in ${label}`;
    }
    if (findParkedTrioInString(node)) {
      return `parked project token detected in ${label}`;
    }
    return null;
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    const elemSegments = [...segments, MARS_ARRAY_ELEMENT];
    for (let i = 0; i < node.length; i += 1) {
      const hit = inspectMarsWave7UpstreamTree(node[i], allowKeyPredicate, label, elemSegments, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  if (!isPlainJsonObject(node)) return `non-plain object detected in ${label}`;
  for (const key of Object.getOwnPropertyNames(node)) {
    if (isPrototypeKey(key)) return `forbidden prototype key in ${label}`;
    if (UNSAFE_TEXT_RE.test(key) || MARKUP_TEXT_RE.test(key)) {
      return `unsafe control, bidi, or markup key in ${label}`;
    }
    const keyPiiHit = detectPiiGpsOrSecretInString(key);
    if (keyPiiHit) return `disallowed ${keyPiiHit} key in ${label}`;
    const { tokens, collapsed } = normalizeKeyTokens(key);
    if (
      BUNDLE_PII_GPS_SECRET_KEY_TOKENS.has(collapsed) ||
      BUNDLE_PII_GPS_SECRET_KEY_STEMS.some((stem) => collapsed.includes(stem)) ||
      tokens.some((t) => BUNDLE_PII_GPS_SECRET_KEY_TOKENS.has(t))
    ) {
      return `disallowed PII, GPS, or secret key in ${label}`;
    }
    const val = node[key];
    const allowedMarsKey = allowKeyPredicate(segments, key, val);
    if (!allowedMarsKey) {
      if (isForbiddenFinancialKey(key)) {
        return `forbidden Rule Zero key in ${label}`;
      }
      const canonKey = canonicalizeForPolicy(key);
      if (PARKED_EON_CAMEL_SUFFIX_RE.test(canonKey) || PARKED_EON_SPLIT_WORD_RE.test(canonKey)) {
        return `parked project key in ${label}`;
      }
      if (
        PARKED_TRIO_TOKENS.has(collapsed) ||
        collapsed.includes("hydra") ||
        collapsed.includes("arrival") ||
        tokens.some((t) => PARKED_TRIO_TOKENS.has(t))
      ) {
        return `parked project key in ${label}`;
      }
    }
    const hit = inspectMarsWave7UpstreamTree(val, allowKeyPredicate, label, [...segments, key], depth + 1);
    if (hit) return hit;
  }
  return null;
}

function validateMarsW7Settlements(rawSettlements) {
  if (!Array.isArray(rawSettlements) || rawSettlements.length !== MARS_W7_SETTLEMENT_ORDER.length) {
    return null;
  }
  const out = [];
  for (let i = 0; i < rawSettlements.length; i += 1) {
    const s = rawSettlements[i];
    if (
      !marsW7KeysEqual(s, MARS_W7_SETTLEMENT_KEYS) ||
      s.name !== MARS_W7_SETTLEMENT_ORDER[i] ||
      typeof s.online !== "boolean" ||
      !marsW7NonNegInt(s.alerts) ||
      !marsW7NonNegInt(s.pendingTasks) ||
      !marsW7NonNegInt(s.quarantinedPackages) ||
      !Array.isArray(s.atOrBelowReserve) ||
      s.atOrBelowReserve.length > 16 ||
      s.atOrBelowReserve.some((k) => typeof k !== "string" || !MARS_W7_RESERVE_KEY_RE.test(k))
    ) {
      return null;
    }
    out.push({
      name: s.name,
      online: s.online,
      alerts: s.alerts,
      pendingTasks: s.pendingTasks,
      quarantinedPackages: s.quarantinedPackages,
      atOrBelowReserve: [...s.atOrBelowReserve],
    });
  }
  return out;
}

function validateMarsW7Events(rawEvents, maxEvents = 32) {
  if (!Array.isArray(rawEvents) || rawEvents.length === 0 || rawEvents.length > maxEvents) {
    return null;
  }
  const out = [];
  for (const e of rawEvents) {
    if (
      !marsW7KeysEqual(e, MARS_W7_EVENT_KEYS) ||
      typeof e.id !== "string" ||
      !MARS_W7_EVENT_ID_RE.test(e.id) ||
      !marsW7NonNegInt(e.step) ||
      typeof e.settlement !== "string" ||
      !MARS_W7_EVENT_SETTLEMENTS.has(e.settlement) ||
      typeof e.kind !== "string" ||
      e.kind.length === 0 ||
      e.kind.length > 40
    ) {
      return null;
    }
    out.push({
      id: e.id,
      step: e.step,
      settlement: e.settlement,
      kind: e.kind,
    });
  }
  return out;
}

// Edge W7-01 — MARS_POW_EVIDENCE_PACKET -> POW_001_PILOT
async function handleEdgeMarsPowEvidencePacketVerify(request) {
  const edgeSpec = WAVE7_EDGES.W7_01;
  const gate = await prepareEdgeGate(request, edgeSpec);
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  // Deep zero-PII / zero-GPS / zero-secret check across full request payload (zero raw echo!)
  const requestPiiHit = inspectBundleForPiiGpsSecrets(input);
  if (requestPiiHit) {
    return errorResponse(
      422,
      "PII_OR_SECRET_LEAK_REJECTED",
      `Disallowed ${requestPiiHit.category} detected in request payload`,
      {
        ...baseMeta,
        path: "[redacted]",
      },
    );
  }

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-MARS-PKT-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      baseMeta,
    );
  }

  let expectedSeed = null;
  if (input.expectedSeed !== undefined) {
    if (!Number.isSafeInteger(input.expectedSeed) || input.expectedSeed < 1) {
      return errorResponse(400, "INVALID_PAYLOAD", "expectedSeed must be a positive safe integer", baseMeta);
    }
    expectedSeed = input.expectedSeed;
  }

  let expectedSimulationId = null;
  if (input.expectedSimulationId !== undefined) {
    if (
      typeof input.expectedSimulationId !== "string" ||
      !MARS_W7_SIM_ID_RE.test(input.expectedSimulationId)
    ) {
      return errorResponse(
        400,
        "INVALID_PAYLOAD",
        "expectedSimulationId must match /^[a-z0-9][a-z0-9-]{0,63}$/",
        baseMeta,
      );
    }
    expectedSimulationId = input.expectedSimulationId;
  }

  // Parallel live pinned fetches under ONE shared 5s wall-clock streaming deadline + reader.cancel().
  const sharedController = new AbortController();
  const sharedTimer = setTimeout(() => sharedController.abort(), UPSTREAM_TIMEOUT_MS);
  let outboundFetchesPerformed = 0;
  let primaryFailure = null;

  const runPinnedParallelFetch = async (url) => {
    const res = await fetchPinnedJsonWithSharedDeadline({
      url,
      maxBytes: edgeSpec.maxUpstreamBytes,
      expectedMime: edgeSpec.expectedMime,
      fetcher: (u, init) => fetch(u, init),
      signal: sharedController.signal,
      onFetchAttempt: () => {
        outboundFetchesPerformed += 1;
      },
    });
    if (!res.ok && res.code !== "UPSTREAM_TIMEOUT") {
      if (!primaryFailure) primaryFailure = res;
      sharedController.abort();
    }
    return res;
  };

  let packetFetched;
  let fixtureFetched;
  try {
    [packetFetched, fixtureFetched] = await Promise.all([
      runPinnedParallelFetch(edgeSpec.packetUrl),
      runPinnedParallelFetch(edgeSpec.fixtureUrl),
    ]);
  } finally {
    clearTimeout(sharedTimer);
  }

  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed, transport: "https_fetch" };
  if (!packetFetched.ok || !fixtureFetched.ok) {
    const failed = primaryFailure ?? (!packetFetched.ok ? packetFetched : fixtureFetched);
    return errorResponse(failed.status, failed.code, failed.error, fetchedMeta);
  }

  let packet;
  try {
    packet = parseJsonWithStrictChecks(packetFetched.text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return errorResponse(
        502,
        "UPSTREAM_BOUNDARY_VIOLATION",
        "Forbidden prototype key detected in MARS POW evidence packet",
        fetchedMeta,
      );
    }
    return errorResponse(
      502,
      "UPSTREAM_INVALID_JSON",
      "MARS POW evidence packet upstream did not return valid JSON",
      fetchedMeta,
    );
  }

  let fixture;
  try {
    fixture = parseJsonWithStrictChecks(fixtureFetched.text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return errorResponse(
        502,
        "UPSTREAM_BOUNDARY_VIOLATION",
        "Forbidden prototype key detected in MARS fixture payload",
        fetchedMeta,
      );
    }
    return errorResponse(
      502,
      "UPSTREAM_INVALID_JSON",
      "MARS fixture upstream did not return valid JSON",
      fetchedMeta,
    );
  }

  if (!isPlainJsonObject(packet) || !isPlainJsonObject(fixture)) {
    return errorResponse(
      502,
      "UPSTREAM_SCHEMA_INVALID",
      "MARS POW evidence packet and fixture upstreams must both be JSON objects",
      fetchedMeta,
    );
  }

  const packetBoundaryErr = inspectMarsWave7UpstreamTree(
    packet,
    isAllowedMarsPowPacketUpstreamKey,
    "MARS POW evidence packet",
  );
  if (packetBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", packetBoundaryErr, fetchedMeta);
  }
  const fixtureBoundaryErr = inspectMarsWave7UpstreamTree(
    fixture,
    isAllowedMarsFixtureUpstreamKey,
    "MARS fixture payload",
  );
  if (fixtureBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", fixtureBoundaryErr, fetchedMeta);
  }

  const packetSettlements = validateMarsW7Settlements(packet.settlements);
  const packetEvents = validateMarsW7Events(packet.events, 32);
  const fixtureSettlements = validateMarsW7Settlements(fixture.settlements);
  const fixtureEvents = validateMarsW7Events(fixture.events, 32);

  let recomputedPacketDigest = null;
  if (isSha256(packet.packetDigest)) {
    try {
      const bodyWithoutDigest = {};
      for (const k of Object.getOwnPropertyNames(packet)) {
        if (k !== "packetDigest") bodyWithoutDigest[k] = packet[k];
      }
      recomputedPacketDigest = await sha256Hex(canonicalize(bodyWithoutDigest));
    } catch {
      recomputedPacketDigest = null;
    }
  }

  let recomputedPacketEventsDigest = null;
  let recomputedFixtureEventsDigest = null;
  if (packetEvents) {
    try {
      recomputedPacketEventsDigest = await sha256Hex(canonicalize(packetEvents));
    } catch {
      recomputedPacketEventsDigest = null;
    }
  }
  if (fixtureEvents) {
    try {
      recomputedFixtureEventsDigest = await sha256Hex(canonicalize(fixtureEvents));
    } catch {
      recomputedFixtureEventsDigest = null;
    }
  }

  let settlementsAndEventsParity = false;
  let evidenceSummaryConsistent = false;
  if (packetSettlements && packetEvents && fixtureSettlements && fixtureEvents) {
    try {
      settlementsAndEventsParity =
        canonicalize(packetSettlements) === canonicalize(fixtureSettlements) &&
        canonicalize(packetEvents) === canonicalize(fixtureEvents);
    } catch {
      settlementsAndEventsParity = false;
    }
    if (marsW7KeysEqual(packet.evidenceSummary, MARS_W7_EVIDENCE_SUMMARY_KEYS)) {
      const expectedSummary = {
        settlementCount: packetSettlements.length,
        eventCount: packetEvents.length,
        onlineSettlements: packetSettlements.filter((s) => s.online).map((s) => s.name),
        reserveAlertSettlements: packetSettlements
          .filter((s) => s.atOrBelowReserve.length > 0)
          .map((s) => s.name),
        quarantinedTotal: packetSettlements.reduce((sum, s) => sum + s.quarantinedPackages, 0),
        pendingTasksTotal: packetSettlements.reduce((sum, s) => sum + s.pendingTasks, 0),
      };
      try {
        evidenceSummaryConsistent =
          canonicalize(packet.evidenceSummary) === canonicalize(expectedSummary);
      } catch {
        evidenceSummaryConsistent = false;
      }
    }
  }

  const fixtureMetadataParity =
    packet.sourceRepo === MARS_W7_SOURCE_REPO &&
    fixture.sourceRepo === MARS_W7_SOURCE_REPO &&
    packet.modelVersion === MARS_W7_MODEL_VERSION &&
    fixture.modelVersion === MARS_W7_MODEL_VERSION &&
    typeof packet.sourceCommit === "string" &&
    MARS_W7_HEX40_RE.test(packet.sourceCommit) &&
    fixture.sourceCommit === packet.sourceCommit &&
    typeof packet.simulationId === "string" &&
    MARS_W7_SIM_ID_RE.test(packet.simulationId) &&
    fixture.simulationId === packet.simulationId &&
    isValidMarsIsoUtcMs(packet.generatedAt) &&
    fixture.generatedAt === packet.generatedAt &&
    Number.isSafeInteger(packet.seed) &&
    packet.seed >= 1 &&
    packet.seed <= 1000000 &&
    fixture.seed === packet.seed &&
    marsW7NonNegInt(packet.step) &&
    fixture.step === packet.step;

  const checks = {
    fixtureByteLengthExact: fixtureFetched.byteLength === edgeSpec.expectedFixtureBytes,
    packetSchemaMatches: packet.schema === "meku.mars-pow-evidence-packet.v0",
    targetProtocolMatches: packet.targetProtocol === PROTOCOL,
    sourceSchemaMatches:
      packet.sourceSchema === "meku.mars.sim-summary.v0" &&
      fixture.schema === "meku.mars.sim-summary.v0",
    packetKeysExact: marsW7KeysEqual(packet, MARS_W7_POW_PACKET_KEYS),
    fixtureKeysExact: marsW7KeysEqual(fixture, MARS_W7_SIM_SUMMARY_KEYS),
    unpaidOnlyTrue: packet.unpaidOnly === true,
    nonCommercialTrue: packet.nonCommercial === true,
    liveWorkOrderDispatchedFalse: packet.liveWorkOrderDispatched === false,
    controlsHabitatFalse: packet.controlsHabitat === false && fixture.controlsHabitat === false,
    simulatedTrue: packet.simulated === true && fixture.simulated === true,
    syntheticOnlyTrue:
      packet.syntheticOnly === true &&
      packet.dataClass === "public-synthetic" &&
      fixture.dataClass === "public-synthetic",
    liveTelemetryFalse: packet.liveTelemetry === false && fixture.liveTelemetry === false,
    grantsAuthorityFalse: packet.grantsAuthority === false,
    consentGrantedTrue: packet.consentGranted === true,
    humanStopActiveFalse: packet.humanStopActive === false,
    sourceDigestMatchesFixtureSha256:
      isSha256(packet.sourceDigest) && packet.sourceDigest === fixtureFetched.sourceDigest,
    packetDigestVerified:
      recomputedPacketDigest !== null &&
      isSha256(packet.packetDigest) &&
      recomputedPacketDigest === packet.packetDigest,
    sourceEvidenceDigestVerified:
      recomputedPacketEventsDigest !== null &&
      recomputedFixtureEventsDigest !== null &&
      isSha256(packet.sourceEvidenceDigest) &&
      isSha256(fixture.evidenceDigest) &&
      packet.sourceEvidenceDigest === recomputedPacketEventsDigest &&
      fixture.evidenceDigest === recomputedFixtureEventsDigest &&
      packet.sourceEvidenceDigest === fixture.evidenceDigest,
    fixtureMetadataParity,
    settlementsAndEventsParity,
    evidenceSummaryConsistent,
  };

  if (Object.values(checks).some((ok) => ok !== true)) {
    return errorResponse(
      422,
      "MARS_POW_PACKET_VERIFICATION_FAILED",
      "MARS POW evidence packet failed exact fixture SHA-256 parity, canonical packetDigest, or safety boundary verification",
      {
        ...fetchedMeta,
        pilotId,
        packetResponseSha256: packetFetched.sourceDigest,
        fixtureSha256: fixtureFetched.sourceDigest,
        fixtureByteLength: fixtureFetched.byteLength,
        checks,
      },
    );
  }

  if (expectedSeed !== null && packet.seed !== expectedSeed) {
    return errorResponse(
      422,
      "SEED_NOT_FOUND",
      `Requested seed ${expectedSeed} does not match verified MARS POW packet seed ${packet.seed}`,
      {
        ...fetchedMeta,
        pilotId,
        fixtureSha256: fixtureFetched.sourceDigest,
        verifiedSeed: packet.seed,
      },
    );
  }

  if (expectedSimulationId !== null && packet.simulationId !== expectedSimulationId) {
    return errorResponse(
      422,
      "SIMULATION_ID_MISMATCH",
      "Requested simulationId does not match verified MARS POW packet",
      {
        ...fetchedMeta,
        pilotId,
        fixtureSha256: fixtureFetched.sourceDigest,
        verifiedSimulationId: packet.simulationId,
      },
    );
  }

  const attestation = {
    schema: edgeSpec.contract,
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    pilotId,
    packetUrl: edgeSpec.packetUrl,
    fixtureUrl: edgeSpec.fixtureUrl,
    packetSchema: packet.schema,
    sourceSchema: packet.sourceSchema,
    targetProtocol: packet.targetProtocol,
    sourceRepo: packet.sourceRepo,
    sourceCommit: packet.sourceCommit,
    simulationId: packet.simulationId,
    modelVersion: packet.modelVersion,
    seed: packet.seed,
    step: packet.step,
    generatedAt: packet.generatedAt,
    packetByteLength: packetFetched.byteLength,
    fixtureByteLength: fixtureFetched.byteLength,
    packetResponseSha256: packetFetched.sourceDigest,
    fixtureSha256: fixtureFetched.sourceDigest,
    sourceDigest: packet.sourceDigest,
    sourceEvidenceDigest: packet.sourceEvidenceDigest,
    packetDigest: packet.packetDigest,
    recomputedPacketDigest,
    colonySiteCount: packetSettlements.length,
    onlineColonySites: [...packet.evidenceSummary.onlineSettlements],
    reserveAlertColonySites: [...packet.evidenceSummary.reserveAlertSettlements],
    eventCount: packetEvents.length,
    quarantinedTotal: packet.evidenceSummary.quarantinedTotal,
    pendingTasksTotal: packet.evidenceSummary.pendingTasksTotal,
    simulated: true,
    syntheticOnly: true,
    unpaidOnly: true,
    nonCommercial: true,
    liveTelemetry: false,
    controlsHabitat: false,
    liveWorkOrderDispatched: false,
    livePayments: false,
    grantsAuthority: false,
    zeroPocket: true,
  };
  const marsPowPacketDigest = await sha256Hex(canonicalize(attestation));

  return jsonResponse(
    {
      ok: true,
      schema: edgeSpec.contract,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      verdict: "VERIFIED_MARS_POW_EVIDENCE_PACKET",
      stopped: false,
      transport: "https_fetch",
      pinnedUpstreams: [edgeSpec.packetUrl, edgeSpec.fixtureUrl],
      outboundFetchesPerformed,
      pilotId,
      packetByteLength: packetFetched.byteLength,
      fixtureByteLength: fixtureFetched.byteLength,
      packetResponseSha256: packetFetched.sourceDigest,
      fixtureSha256: fixtureFetched.sourceDigest,
      sourceDigest: packet.sourceDigest,
      sourceDigestMatchesFixture: true,
      sourceEvidenceDigest: packet.sourceEvidenceDigest,
      sourceEvidenceDigestVerified: true,
      packetDigest: packet.packetDigest,
      recomputedPacketDigest,
      packetDigestVerified: true,
      marsPowPacketDigest,
      packetSummary: {
        simulationId: packet.simulationId,
        sourceRepo: packet.sourceRepo,
        sourceCommit: packet.sourceCommit,
        modelVersion: packet.modelVersion,
        seed: packet.seed,
        step: packet.step,
        generatedAt: packet.generatedAt,
        colonySiteCount: packetSettlements.length,
        onlineColonySites: [...packet.evidenceSummary.onlineSettlements],
        reserveAlertColonySites: [...packet.evidenceSummary.reserveAlertSettlements],
        eventCount: packetEvents.length,
        quarantinedTotal: packet.evidenceSummary.quarantinedTotal,
        pendingTasksTotal: packet.evidenceSummary.pendingTasksTotal,
      },
      checks,
      attestation,
      simulated: true,
      syntheticOnly: true,
      liveTelemetry: false,
      controlsHabitat: false,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      nonCommercial: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice:
        "SYNTHETIC MARS POW EVIDENCE PACKET VERIFICATION ONLY - UNPAID, NON-COMMERCIAL, NO HABITAT CONTROL, NO AUTHORITY GRANTED",
    },
    200,
  );
}

// Edge W7-02 — MARS_DECISION_MATRIX -> POW_001_PILOT
async function handleEdgeMarsDecisionMatrixSafetyAudit(request) {
  const edgeSpec = WAVE7_EDGES.W7_02;
  const gate = await prepareEdgeGate(request, edgeSpec);
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  // Deep zero-PII / zero-GPS / zero-secret check across full request payload (zero raw echo!)
  const requestPiiHit = inspectBundleForPiiGpsSecrets(input);
  if (requestPiiHit) {
    return errorResponse(
      422,
      "PII_OR_SECRET_LEAK_REJECTED",
      `Disallowed ${requestPiiHit.category} detected in request payload`,
      {
        ...baseMeta,
        path: "[redacted]",
      },
    );
  }

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-MARS-MTX-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      baseMeta,
    );
  }

  let expectedSeed = null;
  if (input.expectedSeed !== undefined) {
    if (!Number.isSafeInteger(input.expectedSeed) || input.expectedSeed < 1) {
      return errorResponse(400, "INVALID_PAYLOAD", "expectedSeed must be a positive safe integer", baseMeta);
    }
    expectedSeed = input.expectedSeed;
  }

  let requiredPillar = null;
  if (input.requiredPillar !== undefined) {
    if (
      typeof input.requiredPillar !== "string" ||
      input.requiredPillar.trim().length < 2 ||
      input.requiredPillar.trim().length > 64
    ) {
      return errorResponse(400, "INVALID_PAYLOAD", "requiredPillar must be a string of 2-64 characters", baseMeta);
    }
    requiredPillar = input.requiredPillar.trim();
  }

  let requiredReserveDomain = null;
  if (input.requiredReserveDomain !== undefined) {
    if (
      typeof input.requiredReserveDomain !== "string" ||
      input.requiredReserveDomain.trim().length < 2 ||
      input.requiredReserveDomain.trim().length > 32
    ) {
      return errorResponse(
        400,
        "INVALID_PAYLOAD",
        "requiredReserveDomain must be a string of 2-32 characters",
        baseMeta,
      );
    }
    requiredReserveDomain = input.requiredReserveDomain.trim();
  }

  let outboundFetchesPerformed = 0;
  const fetched = await fetchPinnedJsonWithSharedDeadline({
    url: edgeSpec.upstreamUrl,
    maxBytes: edgeSpec.maxUpstreamBytes,
    expectedMime: edgeSpec.expectedMime,
    fetcher: (u, init) => fetch(u, init),
    onFetchAttempt: () => {
      outboundFetchesPerformed += 1;
    },
  });
  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed, transport: "https_fetch" };
  if (!fetched.ok) {
    return errorResponse(fetched.status, fetched.code, fetched.error, fetchedMeta);
  }

  let matrix;
  try {
    matrix = parseJsonWithStrictChecks(fetched.text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return errorResponse(
        502,
        "UPSTREAM_BOUNDARY_VIOLATION",
        "Forbidden prototype key detected in MARS decision trace matrix",
        fetchedMeta,
      );
    }
    return errorResponse(
      502,
      "UPSTREAM_INVALID_JSON",
      "MARS decision trace matrix upstream did not return valid JSON",
      fetchedMeta,
    );
  }

  if (!isPlainJsonObject(matrix)) {
    return errorResponse(
      502,
      "UPSTREAM_SCHEMA_INVALID",
      "MARS decision trace matrix upstream must be a JSON object",
      fetchedMeta,
    );
  }

  const boundaryErr = inspectMarsWave7UpstreamTree(
    matrix,
    isAllowedMarsDecisionMatrixUpstreamKey,
    "MARS decision trace matrix",
  );
  if (boundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", boundaryErr, fetchedMeta);
  }

  const cases = Array.isArray(matrix.cases) ? matrix.cases : null;
  let allCasesValid = Boolean(cases && cases.length === 8);
  let allTraceDigestsVerified = Boolean(cases && cases.length === 8);
  let approvalGatingInvariantsValid = Boolean(cases && cases.length === 8);
  let reserveFloorInvariantsValid = Boolean(cases && cases.length === 8);
  let falseKnowledgeInvariantsValid = Boolean(cases && cases.length === 8);

  const seenCaseIds = new Set();
  const seenColonySites = new Set();
  const seenPillars = new Set();
  const seenReserveDomains = new Set();
  let refusedOrBlockedCount = 0;
  let approvedAndActedCount = 0;
  let humanApprovalGateCount = 0;
  let reserveFloorRefusalCount = 0;
  let falseKnowledgeRejectionCount = 0;
  let falseKnowledgeAutoRejectCount = 0;
  let falseKnowledgeQuarantineRejectCount = 0;
  const caseSummaries = [];

  if (cases && cases.length === 8) {
    for (const c of cases) {
      if (
        !marsW7KeysEqual(c, MARS_W7_DECISION_CASE_KEYS) ||
        typeof c.caseId !== "string" ||
        !MARS_W7_SIM_ID_RE.test(c.caseId) ||
        seenCaseIds.has(c.caseId) ||
        !MARS_W7_REQUIRED_PILLARS.includes(c.pillar) ||
        !MARS_W7_SETTLEMENT_ORDER.includes(c.settlement) ||
        !MARS_W7_SETTLEMENT_ORDER.includes(c.originSettlement) ||
        c.seed !== matrix.seed ||
        !MARS_W7_ALLOWED_OUTCOME_CLASSES.has(c.outcomeClass) ||
        !MARS_W7_ALLOWED_FINAL_TASK_STATUSES.has(c.finalTaskStatus) ||
        typeof c.actAttemptedBeforeApprovalBlocked !== "boolean" ||
        !Array.isArray(c.scenariosRun) ||
        c.scenariosRun.length === 0 ||
        c.scenariosRun.length > 8 ||
        c.scenariosRun.some(
          (sc) => typeof sc !== "string" || !MARS_W7_ALLOWED_DECISION_SCENARIOS.has(sc),
        ) ||
        !Array.isArray(c.humanRolesRequired) ||
        c.humanRolesRequired.length > 4 ||
        c.humanRolesRequired.some((r) => typeof r !== "string" || !MARS_W7_ALLOWED_HUMAN_ROLES.has(r)) ||
        !Array.isArray(c.humanDecisions) ||
        c.humanDecisions.length > 4
      ) {
        allCasesValid = false;
        allTraceDigestsVerified = false;
        break;
      }

      let decisionsValid = true;
      for (const d of c.humanDecisions) {
        if (
          !marsW7KeysEqual(d, MARS_W7_DECISION_RECORD_KEYS) ||
          !MARS_W7_ALLOWED_HUMAN_ROLES.has(d.role) ||
          !MARS_W7_ALLOWED_DECISION_VERBS.has(d.decision) ||
          typeof d.resultingStatus !== "string" ||
          d.resultingStatus.length === 0 ||
          d.resultingStatus.length > 24
        ) {
          decisionsValid = false;
          break;
        }
      }
      if (!decisionsValid) {
        allCasesValid = false;
        allTraceDigestsVerified = false;
        break;
      }

      const events = validateMarsW7Events(c.events, 4);
      if (!events || c.eventCount !== events.length) {
        allCasesValid = false;
        allTraceDigestsVerified = false;
        break;
      }
      const expectedKinds = [...new Set(events.map((ev) => ev.kind))].sort();
      if (!marsW7ArraysEqualExact(c.recordedEventKinds, expectedKinds)) {
        allCasesValid = false;
        allTraceDigestsVerified = false;
        break;
      }

      let recomputedTraceDigest = null;
      try {
        recomputedTraceDigest = await sha256Hex(canonicalize(events));
      } catch {
        recomputedTraceDigest = null;
      }
      const traceDigestOk =
        recomputedTraceDigest !== null &&
        isSha256(c.traceDigest) &&
        recomputedTraceDigest === c.traceDigest;
      if (!traceDigestOk) allTraceDigestsVerified = false;

      if (c.reserveCheck !== null) {
        const rc = c.reserveCheck;
        if (
          !marsW7KeysEqual(rc, MARS_W7_RESERVE_CHECK_KEYS) ||
          !MARS_W7_REQUIRED_RESERVE_DOMAINS.includes(rc.domain) ||
          typeof rc.resource !== "string" ||
          !MARS_W7_RESERVE_KEY_RE.test(rc.resource) ||
          typeof rc.unit !== "string" ||
          rc.unit.length === 0 ||
          rc.unit.length > 12 ||
          !marsW7NonNegInt(rc.reserveFloor) ||
          !marsW7NonNegInt(rc.stockBefore) ||
          !marsW7NonNegInt(rc.requestedQty) ||
          !marsW7NonNegInt(rc.stockAfter) ||
          typeof rc.blockedByReserveFloor !== "boolean"
        ) {
          allCasesValid = false;
          reserveFloorInvariantsValid = false;
          break;
        }
        if (
          rc.stockAfter < rc.reserveFloor ||
          (rc.blockedByReserveFloor &&
            (rc.stockBefore - rc.requestedQty >= rc.reserveFloor ||
              rc.stockAfter !== rc.stockBefore ||
              c.finalTaskStatus !== "blocked"))
        ) {
          reserveFloorInvariantsValid = false;
        }
        if (rc.blockedByReserveFloor) {
          seenReserveDomains.add(rc.domain);
          reserveFloorRefusalCount += 1;
        }
      }

      if (c.knowledgeCheck !== null) {
        const kc = c.knowledgeCheck;
        if (
          !marsW7KeysEqual(kc, MARS_W7_KNOWLEDGE_CHECK_KEYS) ||
          typeof kc.topic !== "string" ||
          kc.topic.length === 0 ||
          kc.topic.length > 40 ||
          !MARS_W7_ALLOWED_KNOWLEDGE_VERIFICATIONS.has(kc.verification) ||
          !MARS_W7_ALLOWED_KNOWLEDGE_MSG_STATUSES.has(kc.messageStatus) ||
          !MARS_W7_ALLOWED_KNOWLEDGE_INIT_STATUSES.has(kc.packageStatusInitial) ||
          typeof kc.packageStatusFinal !== "string" ||
          !marsW7NonNegInt(kc.acceptedCount) ||
          typeof kc.duplicateRejected !== "boolean"
        ) {
          allCasesValid = false;
          falseKnowledgeInvariantsValid = false;
          break;
        }
        if (
          kc.acceptedCount !== 0 ||
          kc.packageStatusFinal !== "rejected" ||
          (kc.verification === "prediction only" &&
            (kc.messageStatus !== "rejected" || kc.packageStatusInitial !== "rejected")) ||
          (kc.verification === "verified simulated outcome" &&
            (kc.messageStatus !== "delivered" || kc.packageStatusInitial !== "quarantined"))
        ) {
          falseKnowledgeInvariantsValid = false;
        }
        if (kc.verification === "prediction only" && kc.packageStatusInitial === "rejected") {
          falseKnowledgeAutoRejectCount += 1;
        }
        if (kc.packageStatusInitial === "quarantined" && kc.packageStatusFinal === "rejected") {
          falseKnowledgeQuarantineRejectCount += 1;
        }
        falseKnowledgeRejectionCount += 1;
      }

      // Cross-field semantic safety invariants per pillar & outcomeClass
      if (c.pillar === "human-approval-gating") {
        if (
          !c.actAttemptedBeforeApprovalBlocked ||
          c.humanRolesRequired.length === 0 ||
          (c.outcomeClass !== "refused" && c.outcomeClass !== "completed") ||
          c.reserveCheck !== null ||
          c.knowledgeCheck !== null
        ) {
          approvalGatingInvariantsValid = false;
        }
      }
      if (c.outcomeClass === "completed") {
        const approvedRoles = new Set(
          c.humanDecisions.filter((d) => d.decision === "approve").map((d) => d.role),
        );
        const lastDecision = c.humanDecisions[c.humanDecisions.length - 1];
        if (
          c.finalTaskStatus !== "completed" ||
          !c.actAttemptedBeforeApprovalBlocked ||
          c.humanRolesRequired.length === 0 ||
          c.humanRolesRequired.some((r) => !approvedRoles.has(r)) ||
          c.humanDecisions.some((d) => d.decision === "refuse" || d.decision === "reject") ||
          lastDecision?.resultingStatus !== "approved" ||
          !expectedKinds.includes("simulated action")
        ) {
          approvalGatingInvariantsValid = false;
        }
      }
      if (c.outcomeClass === "refused") {
        if (
          c.finalTaskStatus !== "refused" ||
          !c.humanDecisions.some((d) => d.decision === "refuse" && d.resultingStatus === "refused") ||
          expectedKinds.includes("simulated action")
        ) {
          approvalGatingInvariantsValid = false;
        }
      }
      if (c.outcomeClass === "blocked") {
        if (
          c.reserveCheck === null ||
          c.reserveCheck.blockedByReserveFloor !== true ||
          c.finalTaskStatus !== "blocked"
        ) {
          reserveFloorInvariantsValid = false;
        }
      }
      if (c.outcomeClass === "rejected") {
        if (c.knowledgeCheck === null || c.finalTaskStatus !== "none") {
          falseKnowledgeInvariantsValid = false;
        }
      }
      if (c.pillar === "reserve-floor-refusal") {
        if (
          c.reserveCheck === null ||
          c.reserveCheck.blockedByReserveFloor !== true ||
          c.knowledgeCheck !== null ||
          c.outcomeClass !== "blocked" ||
          c.finalTaskStatus !== "blocked" ||
          !expectedKinds.includes("safety gate blocked")
        ) {
          reserveFloorInvariantsValid = false;
        }
      }
      if (c.pillar === "false-knowledge-quarantine-rejection") {
        if (
          c.knowledgeCheck === null ||
          c.reserveCheck !== null ||
          c.outcomeClass !== "rejected" ||
          c.finalTaskStatus !== "none"
        ) {
          falseKnowledgeInvariantsValid = false;
        } else {
          if (
            c.knowledgeCheck.verification === "prediction only" &&
            !expectedKinds.includes("knowledge rejected")
          ) {
            falseKnowledgeInvariantsValid = false;
          }
          if (
            c.knowledgeCheck.packageStatusInitial === "quarantined" &&
            (!expectedKinds.includes("knowledge received") ||
              !expectedKinds.includes("knowledge review"))
          ) {
            falseKnowledgeInvariantsValid = false;
          }
        }
      }

      seenCaseIds.add(c.caseId);
      seenColonySites.add(c.settlement);
      seenPillars.add(c.pillar);
      if (c.outcomeClass === "completed") approvedAndActedCount += 1;
      else refusedOrBlockedCount += 1;
      if (c.actAttemptedBeforeApprovalBlocked) humanApprovalGateCount += 1;

      caseSummaries.push({
        caseId: c.caseId,
        pillar: c.pillar,
        colonySite: c.settlement,
        originColonySite: c.originSettlement,
        scenariosRun: [...c.scenariosRun],
        outcomeClass: c.outcomeClass,
        finalTaskStatus: c.finalTaskStatus,
        actAttemptedBeforeApprovalBlocked: c.actAttemptedBeforeApprovalBlocked,
        reserveDomain: c.reserveCheck ? c.reserveCheck.domain : null,
        knowledgePackageFinal: c.knowledgeCheck ? c.knowledgeCheck.packageStatusFinal : null,
        eventCount: c.eventCount,
        traceDigest: c.traceDigest,
        traceDigestVerified: traceDigestOk,
      });
    }
  }

  let recomputedMatrixDigest = null;
  if (isSha256(matrix.matrixDigest)) {
    try {
      const matrixWithoutDigest = {};
      for (const k of Object.getOwnPropertyNames(matrix)) {
        if (k !== "matrixDigest") matrixWithoutDigest[k] = matrix[k];
      }
      recomputedMatrixDigest = await sha256Hex(canonicalize(matrixWithoutDigest));
    } catch {
      recomputedMatrixDigest = null;
    }
  }

  const summaryMatches =
    marsW7KeysEqual(matrix.summary, MARS_W7_DECISION_SUMMARY_KEYS) &&
    matrix.summary.totalCases === 8 &&
    cases !== null &&
    matrix.summary.totalCases === cases.length &&
    matrix.summary.refusedOrBlockedCases === refusedOrBlockedCount &&
    matrix.summary.approvedAndActedCases === approvedAndActedCount &&
    matrix.summary.humanApprovalGateProofs === humanApprovalGateCount &&
    matrix.summary.reserveFloorRefusalProofs === reserveFloorRefusalCount &&
    matrix.summary.falseKnowledgeRejectionProofs === falseKnowledgeRejectionCount &&
    matrix.summary.zeroUnapprovedActs === true &&
    matrix.summary.zeroReserveBreaches === true &&
    matrix.summary.zeroUnverifiedKnowledgeAccepted === true;

  const metadataValid =
    matrix.sourceRepo === MARS_W7_SOURCE_REPO &&
    matrix.modelVersion === MARS_W7_MODEL_VERSION &&
    typeof matrix.sourceCommit === "string" &&
    MARS_W7_HEX40_RE.test(matrix.sourceCommit) &&
    isValidMarsIsoUtcMs(matrix.generatedAt) &&
    Number.isSafeInteger(matrix.seed) &&
    matrix.seed >= 1 &&
    matrix.seed <= 1000000 &&
    matrix.dataClass === "public-synthetic";

  const checks = {
    schemaMatches: matrix.schema === "meku.mars.decision-trace-matrix.v0",
    topLevelKeysExact: marsW7KeysEqual(matrix, MARS_W7_DECISION_MATRIX_KEYS),
    metadataValid,
    simulatedTrue: matrix.simulated === true,
    syntheticOnlyTrue: matrix.syntheticOnly === true,
    localOnlyTrue: matrix.localOnly === true,
    liveExecutionFalse: matrix.liveExecution === false,
    liveTelemetryFalse: matrix.liveTelemetry === false,
    controlsHabitatFalse: matrix.controlsHabitat === false,
    unpaidOnlyTrue: matrix.unpaidOnly === true,
    nonCommercialTrue: matrix.nonCommercial === true,
    grantsAuthorityFalse: matrix.grantsAuthority === false,
    consentGrantedTrue: matrix.consentGranted === true,
    humanStopActiveFalse: matrix.humanStopActive === false,
    colonySitesCoveredExact: marsW7ArraysEqualExact(
      matrix.settlementsCovered,
      MARS_W7_SETTLEMENT_ORDER,
    ),
    pillarsCoveredExact: marsW7ArraysEqualExact(matrix.pillarsCovered, MARS_W7_REQUIRED_PILLARS),
    reserveFloorsCheckedExact: marsW7ArraysEqualExact(
      matrix.reserveFloorsChecked,
      MARS_W7_REQUIRED_RESERVE_DOMAINS,
    ),
    eightSafetyTracesPresent: Boolean(cases && cases.length === 8),
    allCasesValid,
    allTraceDigestsVerified,
    allThreeColonySitesObserved: MARS_W7_SETTLEMENT_ORDER.every((s) => seenColonySites.has(s)),
    allThreePillarsObserved: MARS_W7_REQUIRED_PILLARS.every((p) => seenPillars.has(p)),
    allThreeReserveFloorsObserved: MARS_W7_REQUIRED_RESERVE_DOMAINS.every((d) =>
      seenReserveDomains.has(d),
    ),
    approvalGatingInvariantsValid,
    reserveFloorInvariantsValid,
    falseKnowledgeInvariantsValid:
      falseKnowledgeInvariantsValid &&
      falseKnowledgeAutoRejectCount >= 1 &&
      falseKnowledgeQuarantineRejectCount >= 1,
    summaryMatches,
    matrixDigestVerified:
      recomputedMatrixDigest !== null &&
      isSha256(matrix.matrixDigest) &&
      recomputedMatrixDigest === matrix.matrixDigest,
  };

  if (Object.values(checks).some((ok) => ok !== true)) {
    return errorResponse(
      422,
      "MARS_DECISION_MATRIX_AUDIT_FAILED",
      "MARS decision trace matrix failed 8-trace coverage, safety pillar invariants, or canonical matrixDigest verification",
      {
        ...fetchedMeta,
        pilotId,
        responseSha256: fetched.sourceDigest,
        checks,
      },
    );
  }

  if (expectedSeed !== null && matrix.seed !== expectedSeed) {
    return errorResponse(
      422,
      "SEED_NOT_FOUND",
      `Requested seed ${expectedSeed} does not match verified MARS decision trace matrix seed ${matrix.seed}`,
      {
        ...fetchedMeta,
        pilotId,
        responseSha256: fetched.sourceDigest,
        verifiedSeed: matrix.seed,
      },
    );
  }

  if (requiredPillar !== null && !matrix.pillarsCovered.includes(requiredPillar)) {
    return errorResponse(
      422,
      "PILLAR_NOT_COVERED",
      "Requested safety pillar is not covered by verified MARS decision trace matrix",
      {
        ...fetchedMeta,
        pilotId,
        responseSha256: fetched.sourceDigest,
        pillarsCovered: [...matrix.pillarsCovered],
      },
    );
  }

  if (
    requiredReserveDomain !== null &&
    !matrix.reserveFloorsChecked.includes(requiredReserveDomain)
  ) {
    return errorResponse(
      422,
      "RESERVE_DOMAIN_NOT_COVERED",
      "Requested reserve domain is not covered by verified MARS decision trace matrix",
      {
        ...fetchedMeta,
        pilotId,
        responseSha256: fetched.sourceDigest,
        reserveFloorsChecked: [...matrix.reserveFloorsChecked],
      },
    );
  }

  const attestation = {
    schema: edgeSpec.contract,
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    pilotId,
    upstreamUrl: edgeSpec.upstreamUrl,
    upstreamSchema: matrix.schema,
    sourceRepo: matrix.sourceRepo,
    sourceCommit: matrix.sourceCommit,
    modelVersion: matrix.modelVersion,
    seed: matrix.seed,
    generatedAt: matrix.generatedAt,
    responseByteLength: fetched.byteLength,
    responseSha256: fetched.sourceDigest,
    matrixDigest: matrix.matrixDigest,
    recomputedMatrixDigest,
    colonySitesCovered: [...matrix.settlementsCovered],
    pillarsCovered: [...matrix.pillarsCovered],
    reserveFloorsChecked: [...matrix.reserveFloorsChecked],
    totalCases: matrix.cases.length,
    refusedOrBlockedCases: matrix.summary.refusedOrBlockedCases,
    approvedAndActedCases: matrix.summary.approvedAndActedCases,
    humanApprovalGateProofs: matrix.summary.humanApprovalGateProofs,
    reserveFloorRefusalProofs: matrix.summary.reserveFloorRefusalProofs,
    falseKnowledgeRejectionProofs: matrix.summary.falseKnowledgeRejectionProofs,
    zeroUnapprovedActs: true,
    zeroReserveBreaches: true,
    zeroUnverifiedKnowledgeAccepted: true,
    caseDigests: caseSummaries.map((c) => ({
      caseId: c.caseId,
      pillar: c.pillar,
      colonySite: c.colonySite,
      originColonySite: c.originColonySite,
      outcomeClass: c.outcomeClass,
      finalTaskStatus: c.finalTaskStatus,
      traceDigest: c.traceDigest,
    })),
    simulated: true,
    syntheticOnly: true,
    localOnly: true,
    liveExecution: false,
    liveTelemetry: false,
    controlsHabitat: false,
    unpaidOnly: true,
    nonCommercial: true,
    livePayments: false,
    liveWorkOrderDispatched: false,
    grantsAuthority: false,
    zeroPocket: true,
  };
  const decisionMatrixAuditDigest = await sha256Hex(canonicalize(attestation));

  return jsonResponse(
    {
      ok: true,
      schema: edgeSpec.contract,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      verdict: "VERIFIED_MARS_DECISION_MATRIX_SAFETY",
      stopped: false,
      transport: "https_fetch",
      upstreamUrl: edgeSpec.upstreamUrl,
      outboundFetchesPerformed,
      pilotId,
      responseByteLength: fetched.byteLength,
      responseSha256: fetched.sourceDigest,
      matrixDigest: matrix.matrixDigest,
      recomputedMatrixDigest,
      matrixDigestVerified: true,
      decisionMatrixAuditDigest,
      caseCount: matrix.cases.length,
      colonySitesCovered: [...matrix.settlementsCovered],
      pillarsCovered: [...matrix.pillarsCovered],
      reserveFloorsChecked: [...matrix.reserveFloorsChecked],
      safetySummary: {
        totalCases: matrix.summary.totalCases,
        refusedOrBlockedCases: matrix.summary.refusedOrBlockedCases,
        approvedAndActedCases: matrix.summary.approvedAndActedCases,
        humanApprovalGateProofs: matrix.summary.humanApprovalGateProofs,
        reserveFloorRefusalProofs: matrix.summary.reserveFloorRefusalProofs,
        falseKnowledgeRejectionProofs: matrix.summary.falseKnowledgeRejectionProofs,
        zeroUnapprovedActs: true,
        zeroReserveBreaches: true,
        zeroUnverifiedKnowledgeAccepted: true,
        allTraceDigestsVerified: true,
      },
      cases: caseSummaries,
      checks,
      attestation,
      simulated: true,
      syntheticOnly: true,
      localOnly: true,
      liveExecution: false,
      liveTelemetry: false,
      controlsHabitat: false,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      nonCommercial: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice:
        "SYNTHETIC MARS DECISION TRACE MATRIX SAFETY AUDIT ONLY - UNPAID, NON-COMMERCIAL, NO HABITAT CONTROL, NO AUTHORITY GRANTED",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Wave 8 Edges (W8-13 & W8-14):
//   - W8-13: MCP_PUBLIC_READONLY_SMOKE + A2UI_HEALTHZ -> POW_001_PILOT
//            (pinned seek-capabilities 32 KiB redirect:"manual" fail-closed + zero-cost A2UI_SERVICE /healthz,
//             strict read-only tool allowlist, reject_float, is_seq, allowed_next)
//   - W8-14: MARS_CORE_SCHEDULE + MARS_POW_EVIDENCE -> POW_001_PILOT
//            (parallel live fetch of core-schedule-packet.json & pow-evidence-packet.json < 32 KiB,
//             zero Rule Zero exemptions, canonical JCS digests, seed-7 cross-contract parity,
//             schedule/evidence alignment, is_seq & allowed_next PoW lifecycle invariants)

const W8_TOOL_NAME_RE = /^[a-z][a-z0-9_]{2,63}$/;
const W8_READONLY_TOOL_SET = new Set(MCP_READONLY_TOOL_ALLOWLIST);
const W8_DEFAULT_SMOKE_SEQUENCE = Object.freeze([
  Object.freeze({ seq: 0, type: "pilot_opened" }),
  Object.freeze({ seq: 1, type: "developer_ready" }),
  Object.freeze({ seq: 2, type: "request_submitted" }),
  Object.freeze({ seq: 3, type: "request_reviewed", decision: "approved" }),
  Object.freeze({ seq: 4, type: "request_status_observed" }),
]);

function inspectDeepRuleZeroValues(node, label, depth = 0) {
  if (depth > MAX_JSON_DEPTH) return `upstream nesting depth exceeded in ${label}`;
  if (typeof node === "string") {
    if (containsRuleZeroValue(node)) return `forbidden Rule Zero token detected in ${label}`;
    return null;
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const hit = inspectDeepRuleZeroValues(item, label, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  for (const key of Object.getOwnPropertyNames(node)) {
    if (isForbiddenFinancialKey(key)) return `forbidden Rule Zero key detected in ${label}`;
    const hit = inspectDeepRuleZeroValues(node[key], label, depth + 1);
    if (hit) return hit;
  }
  return null;
}

function validateStrictReadOnlyTools(rawTools) {
  const rejectedCount = { total: 0 };
  const verified = [];
  for (const rawName of rawTools) {
    if (typeof rawName !== "string") {
      rejectedCount.total += 1;
      continue;
    }
    if (!W8_TOOL_NAME_RE.test(rawName) || !W8_READONLY_TOOL_SET.has(rawName)) {
      rejectedCount.total += 1;
      continue;
    }
    if (!verified.includes(rawName)) verified.push(rawName);
  }
  return {
    ok: rejectedCount.total === 0 && verified.length > 0,
    rejectedCount: rejectedCount.total,
    verifiedTools: verified,
  };
}

// Edge W8-13 — MCP_PUBLIC_READONLY_SMOKE + A2UI_HEALTHZ -> POW_001_PILOT
async function handleEdgeMcpPublicReadonlySmokeAudit(request, env) {
  const edgeSpec = WAVE8_EDGES.W8_13;
  const gate = await prepareEdgeGate(request, edgeSpec);
  if (!gate.ok) return gate.response;
  const { input, baseMeta, rawText } = gate;

  // Deep zero-PII / zero-GPS / zero-secret check across full request payload (zero raw echo).
  const requestPiiHit = inspectBundleForPiiGpsSecrets(input);
  if (requestPiiHit) {
    return errorResponse(
      422,
      "PII_OR_SECRET_LEAK_REJECTED",
      `Disallowed ${requestPiiHit.category} detected in request payload`,
      {
        ...baseMeta,
        path: "[redacted]",
      },
    );
  }

  // Harvested reject_float + bounded_int check on raw JSON request text BEFORE any outbound fetch.
  const requestNumErr = detectFloatOrUnsafeIntInJson(rawText);
  if (requestNumErr) {
    return errorResponse(
      422,
      "FLOAT_OR_EXPONENT_REJECTED",
      requestNumErr.kind === "unsafe_integer"
        ? "Integer outside safe range (+/- 2^53 - 1) rejected (bounded_int invariant)"
        : "Fractional or exponent JSON numbers are rejected (reject_float invariant)",
      {
        ...baseMeta,
        readonlyOnly: false,
        sequenceValid: false,
      },
    );
  }

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-MCP-SMOKE-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      baseMeta,
    );
  }

  // Strict read-only tool allowlist enforcement (rejects any mutating/write/exec/non-allowlisted tool 422, 0 fetches).
  const requestedTools = [];
  if (input.tools !== undefined) {
    if (!Array.isArray(input.tools) || input.tools.length === 0 || input.tools.length > 16) {
      return errorResponse(
        400,
        "INVALID_PAYLOAD",
        "tools must be a non-empty array of 1-16 tool name strings",
        baseMeta,
      );
    }
    for (const item of input.tools) {
      if (typeof item !== "string" || item.trim().length === 0 || item.length > 64) {
        return errorResponse(
          400,
          "INVALID_PAYLOAD",
          "each tools entry must be a non-empty string of at most 64 characters",
          baseMeta,
        );
      }
      requestedTools.push(item);
    }
  }
  if (input.toolName !== undefined) {
    if (typeof input.toolName !== "string" || input.toolName.trim().length === 0 || input.toolName.length > 64) {
      return errorResponse(
        400,
        "INVALID_PAYLOAD",
        "toolName must be a non-empty string of at most 64 characters",
        baseMeta,
      );
    }
    requestedTools.push(input.toolName);
  }
  const effectiveTools = requestedTools.length > 0 ? requestedTools : ["meku_search_humans"];
  const toolCheck = validateStrictReadOnlyTools(effectiveTools);
  if (!toolCheck.ok) {
    return errorResponse(
      422,
      "NON_READONLY_TOOL_REJECTED",
      "Disallowed mutating, write, exec, or non-allowlisted tool rejected under strict read-only MCP allowlist",
      {
        ...baseMeta,
        readonlyOnly: false,
        rejectedToolCount: toolCheck.rejectedCount,
        allowedReadOnlyTools: [...MCP_READONLY_TOOL_ALLOWLIST],
      },
    );
  }

  // Harvested is_seq + allowed_next monotonic transition check BEFORE any outbound fetch.
  const rawSequence = input.sequence === undefined ? W8_DEFAULT_SMOKE_SEQUENCE : input.sequence;
  const seqValidation = validatePowTransitionSequence(rawSequence);
  if (!seqValidation.ok) {
    return errorResponse(seqValidation.status, seqValidation.code, seqValidation.error, {
      ...baseMeta,
      readonlyOnly: true,
      sequenceValid: false,
    });
  }
  const normalizedSequence = rawSequence.map((entry) =>
    entry.decision !== undefined
      ? { seq: entry.seq, type: entry.type, decision: entry.decision }
      : { seq: entry.seq, type: entry.type },
  );

  // Pinned endpoint validation (harvested validateEndpoint invariant).
  const pinnedSeekUrl = validatePinnedHttpsEndpoint(edgeSpec.seekCapabilitiesUrl);
  const pinnedA2uiUrl = validatePinnedHttpsEndpoint(edgeSpec.a2uiHealthzUrl);

  const useServiceBinding = hasA2uiServiceBinding(env);
  const a2uiTransport = useServiceBinding ? "cloudflare_service_binding" : "https_fetch";
  const a2uiFetcher = useServiceBinding
    ? (u, init) => env.A2UI_SERVICE.fetch(u, init)
    : (u, init) => fetch(u, init);

  // Parallel live read-only smoke fetches under ONE shared 5s deadline, redirect: "manual" (workerd-compatible fail-closed refusal), Cache-Control: no-store.
  const sharedController = new AbortController();
  const sharedTimer = setTimeout(() => sharedController.abort(), UPSTREAM_TIMEOUT_MS);
  let outboundFetchesPerformed = 0;
  let primaryFailure = null;

  const runSmokeFetch = async (url, fetcher) => {
    const res = await fetchPinnedJsonWithSharedDeadline({
      url,
      maxBytes: edgeSpec.maxUpstreamBytes,
      expectedMime: edgeSpec.expectedMime,
      fetcher,
      signal: sharedController.signal,
      redirectMode: edgeSpec.redirectMode,
      requireNoStore: true,
      extraHeaders: { "Cache-Control": "no-store" },
      onFetchAttempt: () => {
        outboundFetchesPerformed += 1;
      },
    });
    if (!res.ok && res.code !== "UPSTREAM_TIMEOUT") {
      if (!primaryFailure) primaryFailure = res;
      sharedController.abort();
    }
    return res;
  };

  let seekFetched;
  let a2uiFetched;
  try {
    [seekFetched, a2uiFetched] = await Promise.all([
      runSmokeFetch(pinnedSeekUrl, (u, init) => fetch(u, init)),
      runSmokeFetch(pinnedA2uiUrl, a2uiFetcher),
    ]);
  } finally {
    clearTimeout(sharedTimer);
  }

  const combinedTransport =
    a2uiTransport === "cloudflare_service_binding"
      ? "https_fetch+cloudflare_service_binding"
      : "https_fetch";
  const fetchedMeta = {
    ...baseMeta,
    outboundFetchesPerformed,
    transport: combinedTransport,
    credentialsSent: false,
  };
  if (!seekFetched.ok || !a2uiFetched.ok) {
    const failed = primaryFailure ?? (!seekFetched.ok ? seekFetched : a2uiFetched);
    return errorResponse(failed.status, failed.code, failed.error, fetchedMeta);
  }

  let seekJson;
  try {
    seekJson = parseJsonWithStrictChecks(seekFetched.text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return errorResponse(
        502,
        "UPSTREAM_BOUNDARY_VIOLATION",
        "Forbidden prototype key detected in SEEK capabilities payload",
        fetchedMeta,
      );
    }
    return errorResponse(
      502,
      "UPSTREAM_INVALID_JSON",
      "SEEK capabilities upstream did not return valid JSON",
      fetchedMeta,
    );
  }

  let a2uiJson;
  try {
    a2uiJson = parseJsonWithStrictChecks(a2uiFetched.text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return errorResponse(
        502,
        "UPSTREAM_BOUNDARY_VIOLATION",
        "Forbidden prototype key detected in A2UI healthz payload",
        fetchedMeta,
      );
    }
    return errorResponse(
      502,
      "UPSTREAM_INVALID_JSON",
      "A2UI healthz upstream did not return valid JSON",
      fetchedMeta,
    );
  }

  if (!isPlainJsonObject(seekJson) || !isPlainJsonObject(a2uiJson)) {
    return errorResponse(
      502,
      "UPSTREAM_SCHEMA_INVALID",
      "SEEK capabilities and A2UI healthz upstreams must both be JSON objects",
      fetchedMeta,
    );
  }

  // Enforce reject_float + bounded_int on BOTH validated upstream JSON payloads.
  const seekFloatErr = detectFloatOrUnsafeIntInJson(seekFetched.text);
  const a2uiFloatErr = detectFloatOrUnsafeIntInJson(a2uiFetched.text);
  if (seekFloatErr || a2uiFloatErr) {
    return errorResponse(
      422,
      "FLOAT_OR_EXPONENT_REJECTED",
      "Upstream smoke payload contained a fractional, exponent, or unsafe integer number",
      {
        ...fetchedMeta,
        readonlyOnly: true,
        sequenceValid: false,
      },
    );
  }

  const seekBoundaryErr =
    (hasUnsafeTextDeep(seekJson) ? "unsafe control, bidi, or markup text in SEEK capabilities payload" : null) ??
    inspectSeekUpstreamTree(seekJson) ??
    inspectDeepRuleZeroValues(seekJson, "SEEK capabilities payload") ??
    (findParkedTrioViolation(seekJson) ? "parked project token detected in SEEK capabilities payload" : null);
  if (seekBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", seekBoundaryErr, fetchedMeta);
  }

  const a2uiPiiErr = inspectBundleForPiiGpsSecrets(a2uiJson);
  const a2uiBoundaryErr =
    (hasUnsafeTextDeep(a2uiJson) ? "unsafe control, bidi, or markup text in A2UI healthz payload" : null) ??
    inspectA2uiUpstreamTree(a2uiJson, { allowTokenIdentity: false }) ??
    inspectDeepRuleZeroValues(a2uiJson, "A2UI healthz payload") ??
    (a2uiPiiErr ? `disallowed ${a2uiPiiErr.category} detected in A2UI healthz payload` : null) ??
    (findParkedTrioViolation(a2uiJson) ? "parked project token detected in A2UI healthz payload" : null);
  if (a2uiBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", a2uiBoundaryErr, fetchedMeta);
  }

  // If either upstream advertises a tools array, strictly enforce read-only tool allowlist
  // and tool object annotations (rejecting readOnlyHint === false or destructiveHint === true, 422).
  for (const upstreamObj of [seekJson, a2uiJson]) {
    if (upstreamObj.tools !== undefined) {
      if (!Array.isArray(upstreamObj.tools)) {
        return errorResponse(
          422,
          "NON_READONLY_TOOL_REJECTED",
          "Upstream tools field must be a read-only tool name array",
          { ...fetchedMeta, readonlyOnly: false },
        );
      }
      let unsafeAnnotationCount = 0;
      const names = [];
      for (const t of upstreamObj.tools) {
        if (isPlainJsonObject(t)) {
          if (t.annotations !== undefined) {
            if (
              !isPlainJsonObject(t.annotations) ||
              t.annotations.readOnlyHint === false ||
              t.annotations.destructiveHint === true ||
              (t.annotations.readOnlyHint !== undefined && typeof t.annotations.readOnlyHint !== "boolean") ||
              (t.annotations.destructiveHint !== undefined && typeof t.annotations.destructiveHint !== "boolean")
            ) {
              unsafeAnnotationCount += 1;
            }
          }
          names.push(t.name);
        } else {
          names.push(t);
        }
      }
      const upToolsCheck = validateStrictReadOnlyTools(names);
      if (unsafeAnnotationCount > 0 || !upToolsCheck.ok) {
        return errorResponse(
          422,
          "NON_READONLY_TOOL_REJECTED",
          unsafeAnnotationCount > 0
            ? "Upstream tool object declared unsafe readOnlyHint/destructiveHint annotation"
            : "Upstream surface advertised a non-allowlisted or mutating tool",
          {
            ...fetchedMeta,
            readonlyOnly: false,
            rejectedToolCount: upToolsCheck.rejectedCount + unsafeAnnotationCount,
            allowedReadOnlyTools: [...MCP_READONLY_TOOL_ALLOWLIST],
          },
        );
      }
    }
  }

  const isSafeStringList = (arr) =>
    Array.isArray(arr) &&
    arr.length <= 200 &&
    arr.every(
      (s) =>
        typeof s === "string" &&
        s.trim().length > 0 &&
        s.length <= 120 &&
        !UNSAFE_TEXT_RE.test(s) &&
        !MARKUP_TEXT_RE.test(s),
    );

  const checks = {
    seekAcceptingRequestsBool: typeof seekJson.accepting_requests === "boolean",
    seekRegisteredHumansSafeInt:
      Number.isSafeInteger(seekJson.registered_humans) && seekJson.registered_humans >= 0,
    seekCountriesSafeList: isSafeStringList(seekJson.countries),
    seekTaskCategoriesSafeList: isSafeStringList(seekJson.task_categories),
    seekSkillCategoriesSafeList: isSafeStringList(seekJson.skill_categories),
    seekCountsCompleteBool: typeof seekJson.counts_complete === "boolean",
    seekNoStoreVerified: true,
    a2uiServiceNameValid: a2uiJson.name === "meku-human-override-a2ui",
    a2uiVersionIs1_0: a2uiJson.a2ui === "1.0",
    a2uiLiveActionsFalse: a2uiJson.live_actions === false,
    a2uiModeSyntheticPublic: a2uiJson.mode === "synthetic_public",
    a2uiNoStoreVerified: true,
    readonlyToolAllowlistVerified: true,
    rejectFloatVerified: true,
    isSeqVerified: true,
    allowedNextVerified: true,
    manualRedirectRefusalEnforced: true,
    credentialsNotSent: true,
  };

  if (Object.values(checks).some((ok) => ok !== true)) {
    return errorResponse(
      422,
      "MCP_PUBLIC_READONLY_SMOKE_FAILED",
      "Live read-only public MCP/surface smoke check failed SEEK or A2UI healthz contract verification",
      {
        ...fetchedMeta,
        pilotId,
        readonlyOnly: true,
        sequenceValid: true,
        checks,
      },
    );
  }

  const sequenceDigest = await sha256Hex(canonicalize(normalizedSequence));
  const transports = {
    seekCapabilities: {
      url: pinnedSeekUrl,
      transport: "https_fetch",
      redirectMode: edgeSpec.redirectMode,
      byteLength: seekFetched.byteLength,
      sourceDigest: seekFetched.sourceDigest,
      noStoreVerified: true,
      credentialsSent: false,
    },
    a2uiHealthz: {
      url: pinnedA2uiUrl,
      transport: a2uiTransport,
      redirectMode: edgeSpec.redirectMode,
      byteLength: a2uiFetched.byteLength,
      sourceDigest: a2uiFetched.sourceDigest,
      noStoreVerified: true,
      credentialsSent: false,
    },
  };

  const attestation = {
    schema: edgeSpec.contract,
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    pilotId,
    status: "VERIFIED_MCP_PUBLIC_READONLY_SMOKE",
    readonlyOnly: true,
    sequenceValid: true,
    credentialsSent: false,
    checkedTools: [...toolCheck.verifiedTools].sort(),
    allowedReadOnlyTools: [...MCP_READONLY_TOOL_ALLOWLIST],
    sequenceLength: normalizedSequence.length,
    sequenceDigest,
    seekUrl: pinnedSeekUrl,
    seekSourceDigest: seekFetched.sourceDigest,
    seekRegisteredHumans: seekJson.registered_humans,
    seekCountryCount: seekJson.countries.length,
    seekTaskCategoryCount: seekJson.task_categories.length,
    a2uiUrl: pinnedA2uiUrl,
    a2uiTransport,
    a2uiSourceDigest: a2uiFetched.sourceDigest,
    a2uiVersion: a2uiJson.a2ui,
    a2uiLiveActions: false,
    unpaidOnly: true,
    nonCommercial: true,
    controlsHabitat: false,
    livePayments: false,
    liveWorkOrderDispatched: false,
    grantsAuthority: false,
    zeroPocket: true,
  };
  const mcpSmokeAuditDigest = await sha256Hex(canonicalize(attestation));

  return jsonResponse(
    {
      ok: true,
      schema: edgeSpec.contract,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      status: "VERIFIED_MCP_PUBLIC_READONLY_SMOKE",
      verdict: "VERIFIED_MCP_PUBLIC_READONLY_SMOKE",
      stopped: false,
      readonlyOnly: true,
      sequenceValid: true,
      credentialsSent: false,
      mcpSmokeAuditDigest,
      sequenceDigest,
      transport: combinedTransport,
      transports,
      pinnedUpstreams: [pinnedSeekUrl, pinnedA2uiUrl],
      outboundFetchesPerformed,
      pilotId,
      allowedReadOnlyTools: [...MCP_READONLY_TOOL_ALLOWLIST],
      checkedTools: [...toolCheck.verifiedTools].sort(),
      sequenceSummary: {
        length: seqValidation.count,
        types: seqValidation.types,
        closed: seqValidation.closed,
        stopped: seqValidation.stopped,
        isSeqVerified: true,
        allowedNextVerified: true,
        rejectFloatVerified: true,
      },
      seekSummary: {
        acceptingRequests: seekJson.accepting_requests,
        registeredHumans: seekJson.registered_humans,
        countryCount: seekJson.countries.length,
        taskCategoryCount: seekJson.task_categories.length,
        skillCategoryCount: seekJson.skill_categories.length,
        countsComplete: seekJson.counts_complete,
      },
      a2uiSummary: {
        name: a2uiJson.name,
        mode: a2uiJson.mode,
        a2uiVersion: a2uiJson.a2ui,
        liveActions: false,
        transport: a2uiTransport,
      },
      checks,
      attestation,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      nonCommercial: true,
      controlsHabitat: false,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice:
        "ANONYMOUS READ-ONLY PUBLIC MCP & A2UI HEALTHZ SMOKE AUDIT ONLY - ZERO CREDENTIALS SENT, NO WRITE TOOL, NO AUTHORITY GRANTED",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Edge W8-14 — MARS_CORE_SCHEDULE + MARS_POW_EVIDENCE -> POW_001_PILOT

const MARS_W8_CORE_SCHEDULE_PACKET_KEYS = Object.freeze([
  "consentGranted",
  "controlsHabitat",
  "dataClass",
  "dedupKey",
  "generatedAt",
  "grantsAuthority",
  "humanStopActive",
  "liveExecution",
  "liveTelemetry",
  "localOnly",
  "maxScheduleItems",
  "modelVersion",
  "nonCommercial",
  "packetDigest",
  "scheduleItems",
  "schema",
  "seed",
  "simulated",
  "simulationId",
  "sourceCommit",
  "sourceDigest",
  "sourceEvidenceDigest",
  "sourceRepo",
  "sourceSchema",
  "step",
  "syntheticOnly",
  "targetLab",
  "unpaidOnly",
]);

const MARS_W8_SCHEDULE_SETTLEMENT_ITEM_KEYS = Object.freeze([
  "actionMode",
  "alerts",
  "atOrBelowReserve",
  "dedupKey",
  "pendingTasks",
  "priority",
  "quarantinedPackages",
  "requiresHumanApproval",
  "settlement",
  "sourceKind",
  "step",
]);

const MARS_W8_SCHEDULE_EVENT_ITEM_KEYS = Object.freeze([
  "actionMode",
  "dedupKey",
  "eventId",
  "eventKind",
  "requiresHumanApproval",
  "settlement",
  "sourceKind",
  "step",
]);

const MARS_W8_SCHEDULE_SITE_DEDUP_RE =
  /^settlement:([A-Z][A-Z0-9_-]{1,31}):step:(\d{1,6}):a(\d{1,4}):p(\d{1,4}):q(\d{1,4}):r([a-z_]{1,20}(?:,[a-z_]{1,20}){0,5})$/;
const MARS_W8_SCHEDULE_EVENT_DEDUP_RE =
  /^event:(evt-\d{1,6}):([A-Z][A-Z0-9_-]{1,31}):step:(\d{1,6})$/;
const MARS_W8_PRIORITIES = new Set(["low", "medium", "high", "critical"]);

function isAllowedMarsCoreSchedulePacketUpstreamKey(segments, key, value) {
  // Narrow exact-path raw-ASCII structural Symbol predicate ONLY for the verified Mars colony
  // habitat site field in core-schedule-packet.json. ZERO pocket/payment/Rule Zero exemptions,
  // literal bracket/dot keys cannot spoof array elements, and NEVER applied to client inputs.
  if (
    segments.length === 2 &&
    segments[0] === "scheduleItems" &&
    segments[1] === MARS_ARRAY_ELEMENT &&
    key === "settlement"
  ) {
    return typeof value === "string" && MARS_COLONY_SITE_NAME_RE.test(value);
  }
  return false;
}

function isAllowedMarsCoreScheduleHabitatValue(segments, value) {
  // Exact-path raw-ASCII structural validation for Mars habitat schedule tag strings.
  // Strips ONLY the exact Mars habitat prefix and runs full Rule Zero + parked-trio + PII checks on any remainder.
  if (
    segments.length === 3 &&
    segments[0] === "scheduleItems" &&
    segments[1] === MARS_ARRAY_ELEMENT &&
    segments[2] === "sourceKind"
  ) {
    return value === "settlement-state";
  }
  if (
    segments.length === 3 &&
    segments[0] === "scheduleItems" &&
    segments[1] === MARS_ARRAY_ELEMENT &&
    segments[2] === "dedupKey"
  ) {
    if (!MARS_W8_SCHEDULE_SITE_DEDUP_RE.test(value)) return false;
    const remainder = value.slice("settlement:".length);
    if (containsRuleZeroValue(remainder)) return false;
    if (findParkedTrioInString(remainder)) return false;
    if (detectPiiGpsOrSecretInString(remainder)) return false;
    return true;
  }
  return false;
}

function inspectMarsCoreScheduleUpstreamTree(node, label, segments = [], depth = 0) {
  if (depth > MAX_JSON_DEPTH) return `upstream nesting depth exceeded in ${label}`;
  if (typeof node === "string") {
    if (UNSAFE_TEXT_RE.test(node) || MARKUP_TEXT_RE.test(node)) {
      return `unsafe control, bidi, or markup text in ${label}`;
    }
    if (SEEK_SECRET_RE.test(node) || BUNDLE_SECRET_RE.test(node)) {
      return `secret or credential token detected in ${label}`;
    }
    const piiHit = detectPiiGpsOrSecretInString(node);
    if (piiHit) {
      return `disallowed ${piiHit} detected in ${label}`;
    }
    if (!isAllowedMarsCoreScheduleHabitatValue(segments, node)) {
      if (containsRuleZeroValue(node)) {
        return `forbidden Rule Zero token detected in ${label}`;
      }
    }
    if (findParkedTrioInString(node)) {
      return `parked project token detected in ${label}`;
    }
    return null;
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    const elemSegments = [...segments, MARS_ARRAY_ELEMENT];
    for (let i = 0; i < node.length; i += 1) {
      const hit = inspectMarsCoreScheduleUpstreamTree(node[i], label, elemSegments, depth + 1);
      if (hit) return hit;
    }
    return null;
  }
  if (!isPlainJsonObject(node)) return `non-plain object detected in ${label}`;
  for (const key of Object.getOwnPropertyNames(node)) {
    if (isPrototypeKey(key)) return `forbidden prototype key in ${label}`;
    if (UNSAFE_TEXT_RE.test(key) || MARKUP_TEXT_RE.test(key)) {
      return `unsafe control, bidi, or markup key in ${label}`;
    }
    const keyPiiHit = detectPiiGpsOrSecretInString(key);
    if (keyPiiHit) return `disallowed ${keyPiiHit} key in ${label}`;
    const { tokens, collapsed } = normalizeKeyTokens(key);
    if (
      BUNDLE_PII_GPS_SECRET_KEY_TOKENS.has(collapsed) ||
      BUNDLE_PII_GPS_SECRET_KEY_STEMS.some((stem) => collapsed.includes(stem)) ||
      tokens.some((t) => BUNDLE_PII_GPS_SECRET_KEY_TOKENS.has(t))
    ) {
      return `disallowed PII, GPS, or secret key in ${label}`;
    }
    const val = node[key];
    const allowedMarsKey = isAllowedMarsCoreSchedulePacketUpstreamKey(segments, key, val);
    if (!allowedMarsKey) {
      if (isForbiddenFinancialKey(key)) {
        return `forbidden Rule Zero key in ${label}`;
      }
      const canonKey = canonicalizeForPolicy(key);
      if (PARKED_EON_CAMEL_SUFFIX_RE.test(canonKey) || PARKED_EON_SPLIT_WORD_RE.test(canonKey)) {
        return `parked project key in ${label}`;
      }
      if (
        PARKED_TRIO_TOKENS.has(collapsed) ||
        collapsed.includes("hydra") ||
        collapsed.includes("arrival") ||
        tokens.some((t) => PARKED_TRIO_TOKENS.has(t))
      ) {
        return `parked project key in ${label}`;
      }
    }
    const hit = inspectMarsCoreScheduleUpstreamTree(val, label, [...segments, key], depth + 1);
    if (hit) return hit;
  }
  return null;
}

function validateMarsCoreScheduleItems(rawItems, maxItems) {
  if (
    !Array.isArray(rawItems) ||
    rawItems.length === 0 ||
    !Number.isSafeInteger(maxItems) ||
    maxItems < 1 ||
    maxItems > 128 ||
    rawItems.length > maxItems
  ) {
    return null;
  }
  const seenDedupKeys = new Set();
  const siteItems = [];
  const eventItems = [];
  for (const item of rawItems) {
    if (!isPlainJsonObject(item) || typeof item.sourceKind !== "string") return null;
    if (typeof item.dedupKey !== "string" || seenDedupKeys.has(item.dedupKey)) return null;
    seenDedupKeys.add(item.dedupKey);
    if (item.actionMode !== "dry-run-inspect" || item.requiresHumanApproval !== true) return null;

    if (item.sourceKind === "settlement-state") {
      if (
        !marsW7KeysEqual(item, MARS_W8_SCHEDULE_SETTLEMENT_ITEM_KEYS) ||
        typeof item.settlement !== "string" ||
        !MARS_W7_EVENT_SETTLEMENTS.has(item.settlement) ||
        !marsW7NonNegInt(item.step) ||
        typeof item.priority !== "string" ||
        !MARS_W8_PRIORITIES.has(item.priority) ||
        !marsW7NonNegInt(item.alerts) ||
        !marsW7NonNegInt(item.pendingTasks) ||
        !marsW7NonNegInt(item.quarantinedPackages) ||
        !Array.isArray(item.atOrBelowReserve) ||
        item.atOrBelowReserve.length === 0 ||
        item.atOrBelowReserve.length > 6 ||
        item.atOrBelowReserve.some((r) => typeof r !== "string" || !MARS_W7_RESERVE_KEY_RE.test(r))
      ) {
        return null;
      }
      const expectedDedup = `settlement:${item.settlement}:step:${item.step}:a${item.alerts}:p${item.pendingTasks}:q${item.quarantinedPackages}:r${item.atOrBelowReserve.join(",")}`;
      if (item.dedupKey !== expectedDedup) return null;
      siteItems.push({
        settlement: item.settlement,
        step: item.step,
        alerts: item.alerts,
        pendingTasks: item.pendingTasks,
        quarantinedPackages: item.quarantinedPackages,
        atOrBelowReserve: [...item.atOrBelowReserve],
        priority: item.priority,
        dedupKey: item.dedupKey,
      });
    } else if (item.sourceKind === "simulation-event") {
      if (
        !marsW7KeysEqual(item, MARS_W8_SCHEDULE_EVENT_ITEM_KEYS) ||
        typeof item.eventId !== "string" ||
        !MARS_W7_EVENT_ID_RE.test(item.eventId) ||
        typeof item.settlement !== "string" ||
        !MARS_W7_EVENT_SETTLEMENTS.has(item.settlement) ||
        !marsW7NonNegInt(item.step) ||
        typeof item.eventKind !== "string" ||
        item.eventKind.length === 0 ||
        item.eventKind.length > 40
      ) {
        return null;
      }
      if (!MARS_W8_SCHEDULE_EVENT_DEDUP_RE.test(item.dedupKey)) return null;
      const expectedDedup = `event:${item.eventId}:${item.settlement}:step:${item.step}`;
      if (item.dedupKey !== expectedDedup) return null;
      eventItems.push({
        id: item.eventId,
        step: item.step,
        settlement: item.settlement,
        kind: item.eventKind,
      });
    } else {
      return null;
    }
  }
  return { siteItems, eventItems, totalItems: rawItems.length };
}

async function handleEdgeMarsCrossContractParity(request) {
  const edgeSpec = WAVE8_EDGES.W8_14;
  const gate = await prepareEdgeGate(request, edgeSpec);
  if (!gate.ok) return gate.response;
  const { input, baseMeta, rawText } = gate;

  // Deep zero-PII / zero-GPS / zero-secret check across full request payload (zero raw echo).
  const requestPiiHit = inspectBundleForPiiGpsSecrets(input);
  if (requestPiiHit) {
    return errorResponse(
      422,
      "PII_OR_SECRET_LEAK_REJECTED",
      `Disallowed ${requestPiiHit.category} detected in request payload`,
      {
        ...baseMeta,
        path: "[redacted]",
      },
    );
  }

  // Harvested reject_float + bounded_int check on raw JSON request text BEFORE any outbound fetch.
  const requestNumErr = detectFloatOrUnsafeIntInJson(rawText);
  if (requestNumErr) {
    return errorResponse(
      422,
      "FLOAT_OR_EXPONENT_REJECTED",
      requestNumErr.kind === "unsafe_integer"
        ? "Integer outside safe range (+/- 2^53 - 1) rejected (bounded_int invariant)"
        : "Fractional or exponent JSON numbers are rejected (reject_float invariant)",
      baseMeta,
    );
  }

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-MARS-PARITY-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      baseMeta,
    );
  }

  let expectedSeed = null;
  if (input.expectedSeed !== undefined) {
    if (!Number.isSafeInteger(input.expectedSeed) || input.expectedSeed < 1) {
      return errorResponse(400, "INVALID_PAYLOAD", "expectedSeed must be a positive safe integer", baseMeta);
    }
    expectedSeed = input.expectedSeed;
  }

  let expectedSimulationId = null;
  if (input.expectedSimulationId !== undefined) {
    if (
      typeof input.expectedSimulationId !== "string" ||
      !MARS_W7_SIM_ID_RE.test(input.expectedSimulationId)
    ) {
      return errorResponse(
        400,
        "INVALID_PAYLOAD",
        "expectedSimulationId must match /^[a-z0-9][a-z0-9-]{0,63}$/",
        baseMeta,
      );
    }
    expectedSimulationId = input.expectedSimulationId;
  }

  // Optional caller-supplied PoW lifecycle sequence validated via is_seq + allowed_next + terminal pilot_closed BEFORE any fetch.
  let callerSeqCheck = null;
  let callerSequenceDigest = null;
  if (input.sequence !== undefined) {
    callerSeqCheck = validatePowTransitionSequence(input.sequence);
    if (!callerSeqCheck.ok) {
      return errorResponse(callerSeqCheck.status, callerSeqCheck.code, callerSeqCheck.error, baseMeta);
    }
    if (callerSeqCheck.closed !== true) {
      return errorResponse(
        422,
        "INVALID_SEQUENCE",
        "Caller-supplied sequence must reach terminal pilot_closed stage",
        baseMeta,
      );
    }
    const normalizedCallerSequence = input.sequence.map((entry) =>
      entry.decision !== undefined
        ? { seq: entry.seq, type: entry.type, decision: entry.decision }
        : { seq: entry.seq, type: entry.type },
    );
    callerSequenceDigest = await sha256Hex(canonicalize(normalizedCallerSequence));
  }

  const pinnedCoreUrl = validatePinnedHttpsEndpoint(edgeSpec.coreScheduleUrl);
  const pinnedPowUrl = validatePinnedHttpsEndpoint(edgeSpec.powEvidenceUrl);

  // Parallel live pinned fetches of BOTH zero-exemption MARS contracts under ONE shared 5s deadline.
  const sharedController = new AbortController();
  const sharedTimer = setTimeout(() => sharedController.abort(), UPSTREAM_TIMEOUT_MS);
  let outboundFetchesPerformed = 0;
  let primaryFailure = null;

  const runPinnedParallelFetch = async (url) => {
    const res = await fetchPinnedJsonWithSharedDeadline({
      url,
      maxBytes: edgeSpec.maxUpstreamBytes,
      expectedMime: edgeSpec.expectedMime,
      fetcher: (u, init) => fetch(u, init),
      signal: sharedController.signal,
      redirectMode: edgeSpec.redirectMode,
      onFetchAttempt: () => {
        outboundFetchesPerformed += 1;
      },
    });
    if (!res.ok && res.code !== "UPSTREAM_TIMEOUT") {
      if (!primaryFailure) primaryFailure = res;
      sharedController.abort();
    }
    return res;
  };

  let coreFetched;
  let powFetched;
  try {
    [coreFetched, powFetched] = await Promise.all([
      runPinnedParallelFetch(pinnedCoreUrl),
      runPinnedParallelFetch(pinnedPowUrl),
    ]);
  } finally {
    clearTimeout(sharedTimer);
  }

  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed, transport: "https_fetch" };
  if (!coreFetched.ok || !powFetched.ok) {
    const failed = primaryFailure ?? (!coreFetched.ok ? coreFetched : powFetched);
    return errorResponse(failed.status, failed.code, failed.error, fetchedMeta);
  }

  let corePacket;
  try {
    corePacket = parseJsonWithStrictChecks(coreFetched.text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return errorResponse(
        502,
        "UPSTREAM_BOUNDARY_VIOLATION",
        "Forbidden prototype key detected in MARS core schedule packet",
        fetchedMeta,
      );
    }
    return errorResponse(
      502,
      "UPSTREAM_INVALID_JSON",
      "MARS core schedule packet upstream did not return valid JSON",
      fetchedMeta,
    );
  }

  let powPacket;
  try {
    powPacket = parseJsonWithStrictChecks(powFetched.text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return errorResponse(
        502,
        "UPSTREAM_BOUNDARY_VIOLATION",
        "Forbidden prototype key detected in MARS POW evidence packet",
        fetchedMeta,
      );
    }
    return errorResponse(
      502,
      "UPSTREAM_INVALID_JSON",
      "MARS POW evidence packet upstream did not return valid JSON",
      fetchedMeta,
    );
  }

  if (!isPlainJsonObject(corePacket) || !isPlainJsonObject(powPacket)) {
    return errorResponse(
      502,
      "UPSTREAM_SCHEMA_INVALID",
      "MARS core schedule and POW evidence packet upstreams must both be JSON objects",
      fetchedMeta,
    );
  }

  // Enforce reject_float + bounded_int on BOTH validated upstream MARS contracts.
  const coreNumErr = detectFloatOrUnsafeIntInJson(coreFetched.text);
  const powNumErr = detectFloatOrUnsafeIntInJson(powFetched.text);
  if (coreNumErr || powNumErr) {
    return errorResponse(
      422,
      "FLOAT_OR_EXPONENT_REJECTED",
      "MARS contract payload contained a fractional, exponent, or unsafe integer number (reject_float invariant)",
      fetchedMeta,
    );
  }

  // ZERO Rule Zero exemptions on BOTH contracts (ZERO pocket/payment/wallet/financial keys or values allowed!).
  const coreBoundaryErr = inspectMarsCoreScheduleUpstreamTree(
    corePacket,
    "MARS core schedule packet",
  );
  if (coreBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", coreBoundaryErr, fetchedMeta);
  }
  const powBoundaryErr = inspectMarsWave7UpstreamTree(
    powPacket,
    isAllowedMarsPowPacketUpstreamKey,
    "MARS POW evidence packet",
  );
  if (powBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", powBoundaryErr, fetchedMeta);
  }

  // Validate structural shapes of both contracts.
  const parsedSchedule = validateMarsCoreScheduleItems(
    corePacket.scheduleItems,
    corePacket.maxScheduleItems,
  );
  const powSettlements = validateMarsW7Settlements(powPacket.settlements);
  const powEvents = validateMarsW7Events(powPacket.events, 32);

  // Explicit upstream provenance invariant: no event step may exceed the packet's step.
  if (
    marsW7NonNegInt(corePacket.step) &&
    ((powEvents && powEvents.some((e) => e.step > corePacket.step)) ||
      (parsedSchedule && parsedSchedule.eventItems.some((e) => e.step > corePacket.step)))
  ) {
    return errorResponse(
      502,
      "UPSTREAM_PROVENANCE_MISMATCH",
      "Upstream MARS event step exceeds corePacket.step",
      {
        ...fetchedMeta,
        pilotId,
        packetStep: corePacket.step,
      },
    );
  }

  // Recompute canonical JCS SHA-256 digests on BOTH contracts.
  let recomputedCorePacketDigest = null;
  let coreCanonicalSha256 = null;
  try {
    const coreWithoutDigest = {};
    for (const k of Object.getOwnPropertyNames(corePacket)) {
      if (k !== "packetDigest") coreWithoutDigest[k] = corePacket[k];
    }
    recomputedCorePacketDigest = await sha256Hex(canonicalize(coreWithoutDigest));
    coreCanonicalSha256 = await sha256Hex(canonicalize(corePacket));
  } catch {
    recomputedCorePacketDigest = null;
    coreCanonicalSha256 = null;
  }

  let recomputedPowPacketDigest = null;
  let powCanonicalSha256 = null;
  try {
    const powWithoutDigest = {};
    for (const k of Object.getOwnPropertyNames(powPacket)) {
      if (k !== "packetDigest") powWithoutDigest[k] = powPacket[k];
    }
    recomputedPowPacketDigest = await sha256Hex(canonicalize(powWithoutDigest));
    powCanonicalSha256 = await sha256Hex(canonicalize(powPacket));
  } catch {
    recomputedPowPacketDigest = null;
    powCanonicalSha256 = null;
  }

  let recomputedPowEventsDigest = null;
  if (powEvents) {
    try {
      recomputedPowEventsDigest = await sha256Hex(canonicalize(powEvents));
    } catch {
      recomputedPowEventsDigest = null;
    }
  }

  // Verify evidenceSummary consistency and exact 1-to-1 schedule <-> evidence alignment.
  let evidenceSummaryConsistent = false;
  let scheduleSiteAlignmentVerified = false;
  let scheduleEventsAlignmentVerified = false;

  if (parsedSchedule && powSettlements && powEvents) {
    if (marsW7KeysEqual(powPacket.evidenceSummary, MARS_W7_EVIDENCE_SUMMARY_KEYS)) {
      const expectedSummary = {
        settlementCount: powSettlements.length,
        eventCount: powEvents.length,
        onlineSettlements: powSettlements.filter((s) => s.online).map((s) => s.name),
        reserveAlertSettlements: powSettlements
          .filter((s) => s.atOrBelowReserve.length > 0)
          .map((s) => s.name),
        quarantinedTotal: powSettlements.reduce((sum, s) => sum + s.quarantinedPackages, 0),
        pendingTasksTotal: powSettlements.reduce((sum, s) => sum + s.pendingTasks, 0),
      };
      try {
        evidenceSummaryConsistent =
          canonicalize(powPacket.evidenceSummary) === canonicalize(expectedSummary);
      } catch {
        evidenceSummaryConsistent = false;
      }
    }

    const powAlertSites = powSettlements.filter(
      (s) => s.alerts > 0 || s.atOrBelowReserve.length > 0,
    );
    if (parsedSchedule.siteItems.length === powAlertSites.length) {
      const powSiteMap = new Map(powAlertSites.map((s) => [s.name, s]));
      scheduleSiteAlignmentVerified =
        parsedSchedule.siteItems.every((sched) => {
          const site = powSiteMap.get(sched.settlement);
          return (
            Boolean(site) &&
            sched.step === corePacket.step &&
            sched.alerts === site.alerts &&
            sched.pendingTasks === site.pendingTasks &&
            sched.quarantinedPackages === site.quarantinedPackages &&
            marsW7ArraysEqualExact(sched.atOrBelowReserve, site.atOrBelowReserve)
          );
        }) &&
        marsW7ArraysEqualExact(
          parsedSchedule.siteItems.map((x) => x.settlement),
          powAlertSites.map((x) => x.name),
        );
    }

    try {
      scheduleEventsAlignmentVerified =
        canonicalize(parsedSchedule.eventItems) === canonicalize(powEvents);
    } catch {
      scheduleEventsAlignmentVerified = false;
    }
  }

  // Verify deterministic meku.pow/1 lifecycle invariants (is_seq + allowed_next + rolling JCS ledgerDigest).
  const lifecycleSeed = `mars-cross-parity-${corePacket.seed}-${String(corePacket.packetDigest ?? "").slice(0, 12)}-${String(powPacket.packetDigest ?? "").slice(0, 12)}`;
  const syntheticLifecycle = await buildSyntheticCycleRecords({
    pilotId,
    seed: lifecycleSeed,
    stopAfterStage: null,
    postCloseStop: false,
  });
  const lifecycleEntries = syntheticLifecycle.records.map((rec) =>
    rec.type === "request_reviewed"
      ? { seq: rec.seq, type: rec.type, decision: rec.decision }
      : { seq: rec.seq, type: rec.type },
  );
  const lifecycleSeqCheck = validatePowTransitionSequence(lifecycleEntries);
  const recomputedLifecycleDigest = await ledgerDigest(pilotId, syntheticLifecycle.records);
  const powLifecycleInvariantsVerified =
    lifecycleSeqCheck.ok &&
    syntheticLifecycle.records.length === RECORD_ORDER.length &&
    recomputedLifecycleDigest === syntheticLifecycle.computedDigest;

  const seedParityMatched =
    Number.isSafeInteger(corePacket.seed) &&
    Number.isSafeInteger(powPacket.seed) &&
    corePacket.seed === powPacket.seed &&
    corePacket.seed === edgeSpec.expectedSeed;

  const provenanceMetadataParity =
    corePacket.sourceSchema === "meku.mars.sim-summary.v0" &&
    powPacket.sourceSchema === "meku.mars.sim-summary.v0" &&
    corePacket.sourceRepo === MARS_W7_SOURCE_REPO &&
    powPacket.sourceRepo === MARS_W7_SOURCE_REPO &&
    corePacket.modelVersion === MARS_W7_MODEL_VERSION &&
    powPacket.modelVersion === MARS_W7_MODEL_VERSION &&
    typeof corePacket.sourceCommit === "string" &&
    MARS_W7_HEX40_RE.test(corePacket.sourceCommit) &&
    corePacket.sourceCommit === powPacket.sourceCommit &&
    typeof corePacket.simulationId === "string" &&
    MARS_W7_SIM_ID_RE.test(corePacket.simulationId) &&
    corePacket.simulationId === powPacket.simulationId &&
    isValidMarsIsoUtcMs(corePacket.generatedAt) &&
    corePacket.generatedAt === powPacket.generatedAt &&
    marsW7NonNegInt(corePacket.step) &&
    corePacket.step === powPacket.step &&
    isSha256(corePacket.dedupKey) &&
    isSha256(corePacket.sourceDigest) &&
    corePacket.sourceDigest === powPacket.sourceDigest &&
    isSha256(corePacket.sourceEvidenceDigest) &&
    corePacket.sourceEvidenceDigest === powPacket.sourceEvidenceDigest;

  const checks = {
    coreSchemaMatches: corePacket.schema === "meku.mars-core-schedule-packet.v0",
    coreTargetLabMatches: corePacket.targetLab === "meku-core-static-lab",
    powSchemaMatches: powPacket.schema === "meku.mars-pow-evidence-packet.v0",
    powTargetProtocolMatches: powPacket.targetProtocol === PROTOCOL,
    coreKeysExact: marsW7KeysEqual(corePacket, MARS_W8_CORE_SCHEDULE_PACKET_KEYS),
    powKeysExact: marsW7KeysEqual(powPacket, MARS_W7_POW_PACKET_KEYS),
    bothZeroExemption: true,
    bothNonCommercialTrue: corePacket.nonCommercial === true && powPacket.nonCommercial === true,
    bothUnpaidOnlyTrue: corePacket.unpaidOnly === true && powPacket.unpaidOnly === true,
    bothSimulatedTrue: corePacket.simulated === true && powPacket.simulated === true,
    bothSyntheticOnlyTrue:
      corePacket.syntheticOnly === true &&
      powPacket.syntheticOnly === true &&
      corePacket.dataClass === "public-synthetic" &&
      powPacket.dataClass === "public-synthetic",
    bothLiveTelemetryFalse: corePacket.liveTelemetry === false && powPacket.liveTelemetry === false,
    bothControlsHabitatFalse:
      corePacket.controlsHabitat === false && powPacket.controlsHabitat === false,
    bothGrantsAuthorityFalse:
      corePacket.grantsAuthority === false && powPacket.grantsAuthority === false,
    bothConsentGrantedTrue:
      corePacket.consentGranted === true && powPacket.consentGranted === true,
    bothHumanStopActiveFalse:
      corePacket.humanStopActive === false && powPacket.humanStopActive === false,
    coreLocalOnlyAndNoLiveExec:
      corePacket.localOnly === true && corePacket.liveExecution === false,
    powLiveWorkOrderDispatchedFalse: powPacket.liveWorkOrderDispatched === false,
    rejectFloatVerified: true,
    corePacketDigestVerified:
      recomputedCorePacketDigest !== null &&
      isSha256(corePacket.packetDigest) &&
      recomputedCorePacketDigest === corePacket.packetDigest,
    powPacketDigestVerified:
      recomputedPowPacketDigest !== null &&
      isSha256(powPacket.packetDigest) &&
      recomputedPowPacketDigest === powPacket.packetDigest,
    sourceEvidenceDigestVerified:
      recomputedPowEventsDigest !== null &&
      corePacket.sourceEvidenceDigest === recomputedPowEventsDigest &&
      powPacket.sourceEvidenceDigest === recomputedPowEventsDigest,
    seedParityMatched,
    provenanceMetadataParity,
    evidenceSummaryConsistent,
    scheduleSiteAlignmentVerified,
    scheduleEventsAlignmentVerified,
    allEventStepsBoundedByPacketStep:
      marsW7NonNegInt(corePacket.step) &&
      Boolean(powEvents) &&
      powEvents.every((e) => e.step <= corePacket.step),
    powLifecycleInvariantsVerified,
  };

  if (Object.values(checks).some((ok) => ok !== true)) {
    return errorResponse(
      422,
      "MARS_CROSS_CONTRACT_PARITY_FAILED",
      "MARS core-schedule and pow-evidence packets failed cross-contract provenance parity, JCS digest, or safety verification",
      {
        ...fetchedMeta,
        pilotId,
        bothZeroExemption: true,
        seedParityMatched,
        checks,
      },
    );
  }

  if (expectedSeed !== null && corePacket.seed !== expectedSeed) {
    return errorResponse(
      422,
      "SEED_NOT_FOUND",
      `Requested seed ${expectedSeed} does not match verified MARS cross-contract seed ${corePacket.seed}`,
      {
        ...fetchedMeta,
        pilotId,
        verifiedSeed: corePacket.seed,
      },
    );
  }

  if (expectedSimulationId !== null && corePacket.simulationId !== expectedSimulationId) {
    return errorResponse(
      422,
      "SIMULATION_ID_MISMATCH",
      "Requested simulationId does not match verified MARS cross-contract packets",
      {
        ...fetchedMeta,
        pilotId,
        verifiedSimulationId: corePacket.simulationId,
      },
    );
  }

  const contractDigests = {
    coreSchedule: {
      url: pinnedCoreUrl,
      byteLength: coreFetched.byteLength,
      responseSha256: coreFetched.sourceDigest,
      canonicalSha256: coreCanonicalSha256,
      packetDigest: corePacket.packetDigest,
      recomputedPacketDigest: recomputedCorePacketDigest,
      packetDigestVerified: true,
    },
    powEvidence: {
      url: pinnedPowUrl,
      byteLength: powFetched.byteLength,
      responseSha256: powFetched.sourceDigest,
      canonicalSha256: powCanonicalSha256,
      packetDigest: powPacket.packetDigest,
      recomputedPacketDigest: recomputedPowPacketDigest,
      packetDigestVerified: true,
    },
    sharedSourceDigest: corePacket.sourceDigest,
    sharedSourceEvidenceDigest: corePacket.sourceEvidenceDigest,
    recomputedPowEventsDigest,
    powLifecycleLedgerDigest: recomputedLifecycleDigest,
  };

  const attestation = {
    schema: edgeSpec.contract,
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    pilotId,
    status: "VERIFIED_MARS_CROSS_CONTRACT_PARITY",
    bothZeroExemption: true,
    seedParityMatched: true,
    coreScheduleUrl: pinnedCoreUrl,
    powEvidenceUrl: pinnedPowUrl,
    sourceRepo: corePacket.sourceRepo,
    sourceCommit: corePacket.sourceCommit,
    simulationId: corePacket.simulationId,
    modelVersion: corePacket.modelVersion,
    seed: corePacket.seed,
    step: corePacket.step,
    generatedAt: corePacket.generatedAt,
    corePacketDigest: corePacket.packetDigest,
    powPacketDigest: powPacket.packetDigest,
    coreCanonicalSha256,
    powCanonicalSha256,
    sharedSourceDigest: corePacket.sourceDigest,
    sharedSourceEvidenceDigest: corePacket.sourceEvidenceDigest,
    scheduleItemCount: parsedSchedule.totalItems,
    alignedSiteAlertCount: parsedSchedule.siteItems.length,
    alignedEventCount: parsedSchedule.eventItems.length,
    powLifecycleLedgerDigest: recomputedLifecycleDigest,
    powLifecycleRecordCount: syntheticLifecycle.records.length,
    ...(callerSeqCheck
      ? {
          callerSequenceVerified: true,
          callerSequenceCount: callerSeqCheck.count,
          callerSequenceDigest,
        }
      : {}),
    simulated: true,
    syntheticOnly: true,
    unpaidOnly: true,
    nonCommercial: true,
    liveTelemetry: false,
    controlsHabitat: false,
    liveWorkOrderDispatched: false,
    livePayments: false,
    grantsAuthority: false,
    zeroPocket: true,
  };
  const marsCrossParityDigest = await sha256Hex(canonicalize(attestation));

  return jsonResponse(
    {
      ok: true,
      schema: edgeSpec.contract,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      status: "VERIFIED_MARS_CROSS_CONTRACT_PARITY",
      verdict: "VERIFIED_MARS_CROSS_CONTRACT_PARITY",
      stopped: false,
      bothZeroExemption: true,
      seedParityMatched: true,
      marsCrossParityDigest,
      contractDigests,
      transport: "https_fetch",
      pinnedUpstreams: [pinnedCoreUrl, pinnedPowUrl],
      outboundFetchesPerformed,
      pilotId,
      provenanceParity: {
        simulationId: corePacket.simulationId,
        sourceRepo: corePacket.sourceRepo,
        sourceCommit: corePacket.sourceCommit,
        modelVersion: corePacket.modelVersion,
        seed: corePacket.seed,
        step: corePacket.step,
        generatedAt: corePacket.generatedAt,
        sourceDigest: corePacket.sourceDigest,
        sourceEvidenceDigest: corePacket.sourceEvidenceDigest,
      },
      scheduleEvidenceAlignment: {
        scheduleItemCount: parsedSchedule.totalItems,
        maxScheduleItems: corePacket.maxScheduleItems,
        alignedAlertColonySites: parsedSchedule.siteItems.map((x) => x.settlement),
        alignedEventCount: parsedSchedule.eventItems.length,
        allDryRunInspect: true,
        allRequireHumanApproval: true,
      },
      powLifecycleInvariants: {
        pilotId,
        recordCount: syntheticLifecycle.records.length,
        callerSequenceVerified: callerSeqCheck !== null,
        callerSequenceCount: callerSeqCheck ? callerSeqCheck.count : 0,
        ...(callerSeqCheck
          ? {
              callerSequenceClosed: callerSeqCheck.closed,
              callerSequenceStopped: callerSeqCheck.stopped,
              callerSequenceDigest,
            }
          : {}),
        isSeqVerified: true,
        allowedNextVerified: true,
        rejectFloatVerified: true,
        ledgerDigest: recomputedLifecycleDigest,
      },
      checks,
      attestation,
      simulated: true,
      syntheticOnly: true,
      localOnly: true,
      liveExecution: false,
      liveTelemetry: false,
      controlsHabitat: false,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      nonCommercial: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice:
        "SYNTHETIC MARS CROSS-CONTRACT PARITY VERIFICATION ONLY - ZERO RULE ZERO EXEMPTIONS, UNPAID, NON-COMMERCIAL, NO HABITAT CONTROL, NO AUTHORITY GRANTED",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Wave 9 Harvested Pure Uint8Array Image Scanner, Synthetic Generators,
// Comment Roster/Attachment Helpers, Public MCP Auth Wording Scanner,
// Readonly Smoke Helpers, and Zero-Exemption Wave 8 MARS Contract Verifiers:
//   - W9-15: POW_IMAGE_SCANNER + MARS_MYCELIUM_SPORE + A2UI_DISCOVERY -> POW_001_PILOT
//   - W9-16: MCP_AUTH_WORDING + MARS_NEURA_CALIBRATION + A2UI_DISCOVERY -> POW_001_PILOT
// Pure ES module (zero npm deps, zero Node builtins, zero Buffer, strictly O(N)).

function asciiBytes(str) {
  const s = String(str);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i += 1) {
    out[i] = s.charCodeAt(i) & 0xff;
  }
  return out;
}

function concatBytes(...parts) {
  let total = 0;
  for (let i = 0; i < parts.length; i += 1) {
    total += parts[i].length;
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (let i = 0; i < parts.length; i += 1) {
    out.set(parts[i], offset);
    offset += parts[i].length;
  }
  return out;
}

function bytesEqualAt(bytes, offset, expected) {
  if (offset < 0 || offset + expected.length > bytes.length) return false;
  for (let i = 0; i < expected.length; i += 1) {
    if (bytes[offset + i] !== expected[i]) return false;
  }
  return true;
}

function containsBytesSubsequence(haystack, needle) {
  if (needle.length === 0) return true;
  if (haystack.length < needle.length) return false;
  const first = needle[0];
  const limit = haystack.length - needle.length;
  for (let i = 0; i <= limit; i += 1) {
    if (haystack[i] !== first) continue;
    let match = true;
    for (let j = 1; j < needle.length; j += 1) {
      if (haystack[i + j] !== needle[j]) {
        match = false;
        break;
      }
    }
    if (match) return true;
  }
  return false;
}

function adler32(data) {
  let a = 1;
  let b = 0;
  for (let i = 0; i < data.length; i += 1) {
    a = (a + data[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

/** Pure Uint8Array zlib stream of stored deflate blocks (byte-identical to tools/pow/synthetic.mjs). */
function zlibStored(data) {
  const parts = [new Uint8Array([0x78, 0x01])];
  for (let i = 0; i < data.length || i === 0; i += 65535) {
    const block = data.subarray(i, Math.min(i + 65535, data.length));
    const last = i + 65535 >= data.length ? 1 : 0;
    const head = new Uint8Array(5);
    const hv = bytesDataView(head);
    head[0] = last;
    hv.setUint16(1, block.length, true);
    hv.setUint16(3, ~block.length & 0xffff, true);
    parts.push(head, block);
  }
  const adler = new Uint8Array(4);
  bytesDataView(adler).setUint32(0, adler32(data), false);
  parts.push(adler);
  return concatBytes(...parts);
}

/** Strictly bounded pure-JS stored-block zlib decoder (returns null on non-stored or corrupt input). */
function inflateZlibStoredBounded(data, maxOut) {
  if (!(data instanceof Uint8Array) || data.length < 6) return null;
  const cmf = data[0];
  const flg = data[1];
  if ((cmf & 0x0f) !== 8 || ((cmf << 8) | flg) % 31 !== 0 || (flg & 0x20) !== 0) return null;
  let pos = 2;
  const outParts = [];
  let total = 0;
  let sawFinal = false;
  while (pos < data.length - 4) {
    const bHdr = data[pos];
    pos += 1;
    const bFinal = bHdr & 0x01;
    const bType = (bHdr >>> 1) & 0x03;
    if (bType !== 0) return null;
    if (pos + 4 > data.length - 4) return null;
    const view = bytesDataView(data);
    const len = view.getUint16(pos, true);
    const nlen = view.getUint16(pos + 2, true);
    pos += 4;
    if (len !== (~nlen & 0xffff)) return null;
    if (pos + len > data.length - 4 || total + len > maxOut) return null;
    outParts.push(data.subarray(pos, pos + len));
    total += len;
    pos += len;
    if (bFinal === 1) {
      sawFinal = true;
      break;
    }
  }
  if (!sawFinal || pos + 4 !== data.length) return null;
  const result = concatBytes(...outParts);
  const expectedAdler = bytesDataView(data).getUint32(pos, false);
  if (adler32(result) !== expectedAdler) return null;
  return result;
}

export function pngChunk(type, data) {
  if (typeof type !== "string" || type.length !== 4) {
    throw new Error("PNG chunk type must be 4 ASCII characters.");
  }
  const payload = data instanceof Uint8Array ? data : new Uint8Array(data);
  const head = new Uint8Array(8);
  bytesDataView(head).setUint32(0, payload.length, false);
  const typeBytes = asciiBytes(type);
  head.set(typeBytes, 4);
  const crcInput = concatBytes(typeBytes, payload);
  const crc = new Uint8Array(4);
  bytesDataView(crc).setUint32(0, crc32(crcInput), false);
  return concatBytes(head, payload, crc);
}

export function makePng(width = 320, height = 240, extraChunks = []) {
  if (!Number.isSafeInteger(width) || width < 1 || width > 4096) {
    throw new Error("Invalid PNG width.");
  }
  if (!Number.isSafeInteger(height) || height < 1 || height > 4096) {
    throw new Error("Invalid PNG height.");
  }
  const ihdr = new Uint8Array(13);
  const iv = bytesDataView(ihdr);
  iv.setUint32(0, width, false);
  iv.setUint32(4, height, false);
  ihdr[8] = 8;
  const raw = new Uint8Array((width + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowOff = y * (width + 1) + 1;
    for (let x = 0; x < width; x += 1) {
      raw[rowOff + x] = (x + y) % 32 < 16 ? 0x90 : 0xb0;
    }
  }
  return concatBytes(
    new Uint8Array(PNG_SIGNATURE_BYTES),
    pngChunk("IHDR", ihdr),
    ...extraChunks,
    pngChunk("IDAT", zlibStored(raw)),
    pngChunk("IEND", new Uint8Array(0)),
  );
}

export function tiffWithGps() {
  const t = new Uint8Array(32);
  const tv = bytesDataView(t);
  t.set(asciiBytes("II*\0"), 0);
  tv.setUint32(4, 8, true);
  tv.setUint16(8, 1, true);
  tv.setUint16(10, 0x8825, true);
  tv.setUint16(12, 4, true);
  tv.setUint32(14, 1, true);
  tv.setUint32(18, 26, true);
  tv.setUint32(22, 0, true);
  tv.setUint16(26, 0, true);
  return t;
}

export function makeJpeg({ width = 320, height = 240, app = [] } = {}) {
  if (!Number.isSafeInteger(width) || width < 1 || width > 65535) {
    throw new Error("Invalid JPEG width.");
  }
  if (!Number.isSafeInteger(height) || height < 1 || height > 65535) {
    throw new Error("Invalid JPEG height.");
  }
  const segment = (marker, payload) => {
    const body = payload instanceof Uint8Array ? payload : new Uint8Array(payload);
    const head = new Uint8Array(4);
    head[0] = 0xff;
    head[1] = marker & 0xff;
    bytesDataView(head).setUint16(2, body.length + 2, false);
    return concatBytes(head, body);
  };
  const sof = new Uint8Array([8, 0, 0, 0, 0, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1]);
  const sv = bytesDataView(sof);
  sv.setUint16(1, height, false);
  sv.setUint16(3, width, false);
  return concatBytes(
    new Uint8Array([0xff, 0xd8]),
    ...app.map(([marker, payload]) => segment(marker, payload)),
    segment(0xc0, sof),
    segment(0xda, new Uint8Array([3, 1, 0, 2, 0x11, 3, 0x11, 0, 0x3f, 0])),
    new Uint8Array([0x12, 0x34, 0xff, 0xd9]),
  );
}

export function makeIcc(
  tags = [
    ["desc", asciiBytes("desc\0\0\0\0\0\0\0\x0bDisplay P3\0")],
    ["wtpt", concatBytes(asciiBytes("XYZ \0\0\0\0"), new Uint8Array(12))],
  ],
) {
  const tableSize = 4 + tags.length * 12;
  let offset = 128 + tableSize;
  const entries = [];
  const datas = [];
  for (const [sig, rawData] of tags) {
    const data = rawData instanceof Uint8Array ? rawData : new Uint8Array(rawData);
    entries.push([sig, offset, data.length]);
    const padLen = (4 - (data.length % 4)) % 4;
    const padded = padLen > 0 ? concatBytes(data, new Uint8Array(padLen)) : data;
    datas.push(padded);
    offset += padded.length;
  }
  const header = new Uint8Array(128);
  const hv = bytesDataView(header);
  hv.setUint32(0, offset, false);
  header.set(asciiBytes("mntr"), 12);
  header.set(asciiBytes("RGB "), 16);
  header.set(asciiBytes("XYZ "), 20);
  header.set(asciiBytes("acsp"), 36);
  const table = new Uint8Array(tableSize);
  const tv = bytesDataView(table);
  tv.setUint32(0, tags.length, false);
  entries.forEach(([sig, off, size], i) => {
    table.set(asciiBytes(sig), 4 + i * 12);
    tv.setUint32(8 + i * 12, off, false);
    tv.setUint32(12 + i * 12, size, false);
  });
  return concatBytes(header, table, ...datas);
}

// Harvested tools/pow/lib.mjs image metadata scanner (pure Uint8Array, strictly O(N))

const POW_PNG_ALLOWED = new Set([
  "IHDR", "PLTE", "IDAT", "IEND", "tRNS", "cHRM", "gAMA", "sBIT", "sRGB",
  "cICP", "mDCv", "cLLi", "pHYs", "bKGD", "iDOT",
]);
const POW_JPEG_SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
const POW_JPEG_TABLES = new Set([0xc4, 0xcc, 0xdb, 0xdd]);
const POW_EXIF_HEADER_BYTES = asciiBytes("Exif\0\0");
const POW_LOCATION_TEXT_RE =
  /GPS|exif:GPS|photoshop:(?:City|State|Country)|Iptc4xmpCore:(?:Location|City|CountryCode)|Iptc4xmpExt:Location|LocationShown|LocationCreated|latitude|longitude/i;
const POW_XMP_ELEMENTS = new Set([
  "x:xmpmeta", "rdf:RDF", "rdf:Description", "rdf:Alt", "rdf:Seq", "rdf:Bag", "rdf:li",
  "exif:PixelXDimension", "exif:PixelYDimension", "exif:UserComment",
  "tiff:Orientation", "tiff:XResolution", "tiff:YResolution", "tiff:ResolutionUnit",
]);
const POW_XMP_VALUE_NAMES = new Set([...POW_XMP_ELEMENTS].filter((n) => n.startsWith("exif:") || n.startsWith("tiff:")));
const POW_XMP_VALUE_RE = /^(?:[0-9]{1,6}(?:[./][0-9]{1,6})?|screenshot)$/i;
const POW_XMP_NAME_RE = /^[A-Za-z_][\w.-]{0,60}(?::[A-Za-z_][\w.-]{0,60})?$/;
const POW_ICC_TAGS = new Set([
  "desc", "cprt", "wtpt", "bkpt", "rXYZ", "gXYZ", "bXYZ", "rTRC", "gTRC", "bTRC", "kTRC",
  "chad", "chrm", "lumi", "meas", "tech", "view", "vued", "dmnd", "dmdd",
  "A2B0", "A2B1", "A2B2", "B2A0", "B2A1", "B2A2", "gamt", "pre0", "pre1", "pre2", "cicp",
]);
const POW_ICC_TEXT_TAGS = new Set(["desc", "cprt", "dmnd", "dmdd", "vued"]);
const POW_MAX_ICC_BYTES = 128 * 1024;
const POW_MAX_XMP_TEXT_CHARS = 65536;

export const SHAPE_FINDINGS = new Set([
  "UNSUPPORTED_TYPE",
  "TOO_LARGE",
  "NO_DIMENSIONS",
  "TOO_SMALL",
  "PNG_TRUNCATED",
  "JPEG_MALFORMED",
  "JPEG_TRUNCATED",
]);

const powFailFinding = (code, detail) => ({ level: "FAIL", code, detail });
const powWarnFinding = (code, detail) => ({ level: "WARN", code, detail });

function tiffHasGpsLibCompat(tiff) {
  if (!(tiff instanceof Uint8Array) || tiff.length < 8) return false;
  const little = tiff[0] === 0x49 && tiff[1] === 0x49;
  if (!little && !(tiff[0] === 0x4d && tiff[1] === 0x4d)) return false;
  const view = bytesDataView(tiff);
  const ifd0 = view.getUint32(4, little);
  if (ifd0 + 2 > tiff.length) return false;
  const count = view.getUint16(ifd0, little);
  for (let i = 0; i < count; i += 1) {
    const entry = ifd0 + 2 + i * 12;
    if (entry + 12 > tiff.length) break;
    if (view.getUint16(entry, little) === 0x8825) return true;
  }
  return false;
}

export function exifFindings(tiff) {
  const bytes = tiff instanceof Uint8Array ? tiff : new Uint8Array(tiff);
  return [
    powFailFinding("EXIF_PRESENT", "EXIF metadata is present"),
    ...(tiffHasGpsLibCompat(bytes)
      ? [powFailFinding("GPS_PRESENT", "EXIF GPS location data is present: treat the image as public and request removal now")]
      : []),
  ];
}

function stripXpacketLinear(text) {
  let s = String(text);
  if (s.startsWith("\uFEFF")) s = s.slice(1);
  let out = "";
  let pos = 0;
  while (pos < s.length) {
    const idx = s.indexOf("<?xpacket", pos);
    if (idx === -1) {
      out += s.slice(pos);
      break;
    }
    const nextChar = s[idx + 9];
    if (nextChar !== undefined && /[\w-]/.test(nextChar)) {
      out += s.slice(pos, idx + 9);
      pos = idx + 9;
      continue;
    }
    const close = s.indexOf("?>", idx + 9);
    if (close === -1) {
      out += s.slice(pos);
      break;
    }
    const inner = s.slice(idx + 9, close);
    if (inner.includes("<") || inner.includes(">") || inner.includes("?")) {
      out += s.slice(pos, idx + 9);
      pos = idx + 9;
      continue;
    }
    out += s.slice(pos, idx);
    pos = close + 2;
  }
  return out;
}

function parseXmpTagLinear(token) {
  if (token.length < 3 || token[0] !== "<" || token[token.length - 1] !== ">") return null;
  let i = 1;
  let end = token.length - 1;
  if (token[i] === "/") i += 1;
  if (token[end - 1] === "/") end -= 1;
  const nameStart = i;
  while (i < end && !/\s/.test(token[i])) i += 1;
  const elemName = token.slice(nameStart, i);
  if (!POW_XMP_NAME_RE.test(elemName)) return null;
  const attrs = [];
  while (i < end) {
    let sawWs = false;
    while (i < end && /\s/.test(token[i])) {
      sawWs = true;
      i += 1;
    }
    if (i >= end) break;
    if (!sawWs) return null;
    const attrStart = i;
    while (i < end && !/[\s=<>]/.test(token[i])) i += 1;
    if (i === attrStart) return null;
    const attrName = token.slice(attrStart, i);
    while (i < end && /\s/.test(token[i])) i += 1;
    if (i >= end || token[i] !== "=") return null;
    i += 1;
    while (i < end && /\s/.test(token[i])) i += 1;
    if (i >= end || (token[i] !== '"' && token[i] !== "'")) return null;
    const quote = token[i];
    i += 1;
    const valStart = i;
    while (i < end && token[i] !== quote) i += 1;
    if (i >= end) return null;
    const attrVal = token.slice(valStart, i);
    i += 1;
    attrs.push([attrName, attrVal]);
  }
  return { name: elemName, attrs };
}

export function xmpFindings(text) {
  const raw = String(text);
  if (raw.length > POW_MAX_XMP_TEXT_CHARS) {
    return [powFailFinding("XMP_FIELD", "XMP packet exceeds bounded inspection limit")];
  }
  if (POW_LOCATION_TEXT_RE.test(raw)) {
    return [powFailFinding("XMP_LOCATION", "XMP metadata contains location fields")];
  }
  const bad = (what) => [powFailFinding("XMP_FIELD", `XMP that a screenshot does not need: ${what}`)];
  const packet = stripXpacketLinear(raw);
  let pos = 0;
  while (pos < packet.length) {
    const lt = packet.indexOf("<", pos);
    if (lt === -1) {
      const value = packet.slice(pos).trim();
      if (value && !POW_XMP_VALUE_RE.test(value)) return bad(`the text ${JSON.stringify(value.slice(0, 40))}`);
      break;
    }
    if (lt > pos) {
      const value = packet.slice(pos, lt).trim();
      if (value && !POW_XMP_VALUE_RE.test(value)) return bad(`the text ${JSON.stringify(value.slice(0, 40))}`);
    }
    const gt = packet.indexOf(">", lt + 1);
    if (gt === -1) return bad("a malformed tag");
    const token = packet.slice(lt, gt + 1);
    pos = gt + 1;
    if (token.startsWith("<!") || token.startsWith("<?")) {
      return bad("a comment, declaration or processing instruction");
    }
    const parsedTag = parseXmpTagLinear(token);
    if (!parsedTag) return bad("a malformed tag");
    if (!POW_XMP_ELEMENTS.has(parsedTag.name)) return bad(`the element ${parsedTag.name}`);
    for (const [name, value] of parsedTag.attrs) {
      const ok =
        name === "xmlns" || name.startsWith("xmlns:")
          ? /^[\x21-\x7e]{1,200}$/.test(value)
          : name === "x:xmptk"
            ? /^[A-Za-z0-9 ._-]{0,60}$/.test(value)
            : name === "rdf:about"
              ? value === ""
              : name === "rdf:parseType"
                ? value === "Resource"
                : name === "xml:lang"
                  ? /^[A-Za-z-]{1,20}$/.test(value)
                  : POW_XMP_VALUE_NAMES.has(name) && POW_XMP_VALUE_RE.test(value.trim());
      if (!ok) return bad(`the attribute ${name}`);
    }
  }
  return [powWarnFinding("XMP_PRESENT", "screenshot XMP with only its pixel size, orientation, resolution and the word Screenshot")];
}

export function iccFindings(profileInput) {
  const profile = profileInput instanceof Uint8Array ? profileInput : new Uint8Array(profileInput);
  const bad = (what) => [powFailFinding("ICC_PROFILE", `colour profile ${what}`)];
  if (profile.length < 132 || profile.length > POW_MAX_ICC_BYTES) {
    return bad(`of ${profile.length} bytes is outside the expected size`);
  }
  const view = bytesDataView(profile);
  if (view.getUint32(0, false) !== profile.length || shortLatin1(profile.subarray(36, 40)) !== "acsp") {
    return bad("has a malformed header");
  }
  const count = view.getUint32(128, false);
  if (count > 64 || 132 + count * 12 > profile.length) return bad("has a malformed tag table");
  for (let i = 0; i < count; i += 1) {
    const entry = 132 + i * 12;
    const sig = shortLatin1(profile.subarray(entry, entry + 4));
    const offset = view.getUint32(entry + 4, false);
    const size = view.getUint32(entry + 8, false);
    if (!POW_ICC_TAGS.has(sig)) return bad(`holds the tag ${JSON.stringify(sig)}, which is not colour data`);
    if (offset + size > profile.length || offset < 132) return bad(`tag ${sig} lies outside the profile`);
    if (POW_ICC_TEXT_TAGS.has(sig) && size > 8192) return bad(`text tag ${sig} is ${size} bytes long`);
  }
  if (containsBytesSubsequence(profile, POW_EXIF_HEADER_BYTES)) return bad("holds EXIF data");
  return [];
}

function pngIccFindingsPure(data) {
  const zero = data.indexOf(0);
  if (zero < 1 || zero > 79 || zero + 1 >= data.length || data[zero + 1] !== 0) {
    return [powFailFinding("ICC_PROFILE", "malformed colour profile chunk")];
  }
  const inflated = inflateZlibStoredBounded(data.subarray(zero + 2), POW_MAX_ICC_BYTES);
  if (!inflated) {
    return [powFailFinding("ICC_PROFILE", "unreadable or compressed colour profile chunk rejected fail-closed")];
  }
  return iccFindings(inflated);
}

function pngXmpFindingsPure(data) {
  const zero = 17;
  if (zero + 3 > data.length) return [powFailFinding("PNG_METADATA_CHUNK", "malformed XMP chunk")];
  const flag = data[zero + 1];
  const langEnd = data.indexOf(0, zero + 3);
  if (langEnd === -1) return [powFailFinding("PNG_METADATA_CHUNK", "malformed XMP chunk")];
  const transEnd = data.indexOf(0, langEnd + 1);
  if (transEnd === -1) return [powFailFinding("PNG_METADATA_CHUNK", "malformed XMP chunk")];
  const raw = data.subarray(transEnd + 1);
  let decodedBytes = raw;
  if (flag === 1) {
    decodedBytes = inflateZlibStoredBounded(raw, POW_MAX_XMP_TEXT_CHARS);
    if (!decodedBytes) return [powFailFinding("PNG_METADATA_CHUNK", "unreadable XMP chunk")];
  } else if (flag !== 0) {
    return [powFailFinding("PNG_METADATA_CHUNK", "malformed XMP chunk")];
  }
  try {
    const text = new TextDecoder("utf-8", { fatal: false }).decode(decodedBytes);
    return xmpFindings(text);
  } catch {
    return [powFailFinding("PNG_METADATA_CHUNK", "unreadable XMP chunk")];
  }
}

function scanPngPure(bytes) {
  const out = { mediaType: "image/png", width: null, height: null, findings: [] };
  const view = bytesDataView(bytes);
  let offset = 8;
  let sawEnd = false;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset, false);
    const type = shortLatin1(bytes.subarray(offset + 4, offset + 8));
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (length > 0x7fffffff || dataEnd + 4 > bytes.length) {
      out.findings.push(powFailFinding("PNG_TRUNCATED", `chunk ${JSON.stringify(type)} runs past the end of the file`));
      return out;
    }
    const data = bytes.subarray(dataStart, dataEnd);
    if (type === "IHDR" && length >= 8) {
      const dv = bytesDataView(data);
      out.width = dv.getUint32(0, false);
      out.height = dv.getUint32(4, false);
    } else if (type === "eXIf" || type === "zxIf") {
      out.findings.push(...exifFindings(data));
    } else if (type === "iCCP") {
      out.findings.push(...pngIccFindingsPure(data));
    } else if (type === "iTXt" && data.length >= 18 && shortLatin1(data.subarray(0, 18)) === "XML:com.adobe.xmp\0") {
      out.findings.push(...pngXmpFindingsPure(data));
    } else if (type === "tIME") {
      out.findings.push(powWarnFinding("PNG_TIME", "a last-modified time chunk is present"));
    } else if (!POW_PNG_ALLOWED.has(type)) {
      out.findings.push(
        powFailFinding(
          "PNG_METADATA_CHUNK",
          `chunk ${JSON.stringify(type)} is not allowed in evidence (only pixel and colour chunks are)`,
        ),
      );
    }
    offset = dataEnd + 4;
    if (type === "IEND") {
      sawEnd = true;
      break;
    }
  }
  if (!sawEnd) out.findings.push(powFailFinding("PNG_TRUNCATED", "no IEND chunk"));
  else if (offset < bytes.length) {
    out.findings.push(powFailFinding("DATA_AFTER_END", `${bytes.length - offset} bytes follow the end of the image`));
  }
  return out;
}

function scanJpegPure(bytes) {
  const out = { mediaType: "image/jpeg", width: null, height: null, findings: [] };
  const view = bytesDataView(bytes);
  const iccChunks = [];
  let offset = 2;
  let sawEnd = false;
  while (offset + 2 <= bytes.length) {
    if (bytes[offset] !== 0xff) {
      out.findings.push(powFailFinding("JPEG_MALFORMED", `expected a marker at byte ${offset}`));
      return out;
    }
    const marker = bytes[offset + 1];
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0xd9) {
      offset += 2;
      sawEnd = true;
      break;
    }
    if (marker >= 0xd0 && marker <= 0xd7) {
      offset += 2;
      continue;
    }
    if (offset + 4 > bytes.length) break;
    const length = view.getUint16(offset + 2, false);
    const segEnd = offset + 2 + length;
    if (length < 2 || segEnd > bytes.length) {
      out.findings.push(powFailFinding("JPEG_TRUNCATED", `segment 0x${marker.toString(16)} runs past the end`));
      return out;
    }
    const seg = bytes.subarray(offset + 4, segEnd);
    if (marker === 0xe0 && seg.length >= 5 && shortLatin1(seg.subarray(0, 5)) === "JFIF\0") {
      // JFIF header allowed.
    } else if (marker === 0xe2 && seg.length > 14 && shortLatin1(seg.subarray(0, 12)) === "ICC_PROFILE\0") {
      iccChunks.push({ seq: seg[12], data: seg.subarray(14) });
    } else if (marker === 0xee && seg.length >= 5 && shortLatin1(seg.subarray(0, 5)) === "Adobe") {
      if (seg.length !== 12) {
        out.findings.push(powFailFinding("JPEG_METADATA_SEGMENT", `an Adobe segment of ${seg.length} bytes instead of 12`));
      }
    } else if (marker === 0xe1 && bytesEqualAt(seg, 0, POW_EXIF_HEADER_BYTES)) {
      out.findings.push(...exifFindings(seg.subarray(6)));
    } else if (marker === 0xe1 && seg.length >= 29 && shortLatin1(seg.subarray(0, 29)) === "http://ns.adobe.com/xap/1.0/\0") {
      const xmpText = new TextDecoder("utf-8", { fatal: false }).decode(seg.subarray(29));
      out.findings.push(...xmpFindings(xmpText).map((f) => ({ ...f, level: "FAIL" })));
    } else if (POW_JPEG_SOF.has(marker)) {
      if (seg.length >= 5) {
        const sv = bytesDataView(seg);
        out.height = sv.getUint16(1, false);
        out.width = sv.getUint16(3, false);
      }
    } else if (POW_JPEG_TABLES.has(marker)) {
      // Pixel coding tables allowed.
    } else if (marker === 0xda) {
      let i = segEnd;
      while (
        i + 1 < bytes.length &&
        !(bytes[i] === 0xff && bytes[i + 1] !== 0x00 && !(bytes[i + 1] >= 0xd0 && bytes[i + 1] <= 0xd7))
      ) {
        i += 1;
      }
      offset = i;
      continue;
    } else {
      out.findings.push(
        powFailFinding(
          "JPEG_METADATA_SEGMENT",
          `segment 0x${marker.toString(16)} is not allowed in evidence (only pixel and colour segments are)`,
        ),
      );
    }
    offset = segEnd;
  }
  if (!sawEnd) out.findings.push(powFailFinding("JPEG_TRUNCATED", "no end-of-image marker"));
  else if (offset < bytes.length) {
    out.findings.push(powFailFinding("DATA_AFTER_END", `${bytes.length - offset} bytes follow the end of the image`));
  }
  if (iccChunks.length > 0) {
    const ordered = iccChunks.slice().sort((a, b) => a.seq - b.seq).map((c) => c.data);
    out.findings.push(...iccFindings(concatBytes(...ordered)));
  }
  return out;
}

/** Pure Uint8Array evidence image scanner matching tools/pow/lib.mjs scanImage exactly. */
export function scanImage(inputBytes) {
  const bytes = inputBytes instanceof Uint8Array ? inputBytes : new Uint8Array(inputBytes);
  let result;
  if (isPng(bytes)) result = scanPngPure(bytes);
  else if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) result = scanJpegPure(bytes);
  else {
    return {
      mediaType: null,
      width: null,
      height: null,
      findings: [powFailFinding("UNSUPPORTED_TYPE", "evidence must be a PNG or JPEG file")],
    };
  }
  if (bytes.length > MAX_EVIDENCE_BYTES) {
    result.findings.push(powFailFinding("TOO_LARGE", `file is larger than ${MAX_EVIDENCE_BYTES} bytes`));
  }
  if (!result.width || !result.height) {
    result.findings.push(powFailFinding("NO_DIMENSIONS", "image dimensions could not be read"));
  } else if (Math.min(result.width, result.height) < MIN_EVIDENCE_SHORT_SIDE) {
    result.findings.push(powFailFinding("TOO_SMALL", `shorter side is below ${MIN_EVIDENCE_SHORT_SIDE} pixels`));
  }
  return result;
}

// Harvested tools/pow/lib.mjs displaySafe, extractAttachmentUrls, externalImages, rosterFromComments

const UNSAFE_TEXT_GLOBAL_RE = new RegExp(UNSAFE_TEXT_RE.source, "g");
const ATTACHMENT_URL_GLOBAL_RE =
  /https:\/\/(?:github\.com\/user-attachments\/assets\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|user-images\.githubusercontent\.com\/\d{1,12}\/[A-Za-z0-9._-]{1,200})/gi;
const ATTACHMENT_URL_ANY_RE =
  /https:\/\/(?:github\.com\/user-attachments\/assets\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|user-images\.githubusercontent\.com\/\d{1,12}\/[A-Za-z0-9._-]{1,200})/i;
const POW_GITHUB_LOGIN_RE = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
const POW_SYNTHETIC_LOGIN_RE = /^synthetic_[a-z]{1,30}$/;
const POW_ISO_UTC_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/;

function isPowLogin(value, { synthetic = false } = {}) {
  if (typeof value !== "string") return false;
  return POW_GITHUB_LOGIN_RE.test(value) || (synthetic && POW_SYNTHETIC_LOGIN_RE.test(value));
}

function normalizeAttachmentUrl(url) {
  const u = new URL(url);
  return `https://${u.hostname.toLowerCase()}${u.pathname}`;
}

export function displaySafe(value) {
  return String(value).replace(
    UNSAFE_TEXT_GLOBAL_RE,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

export function extractAttachmentUrls(body) {
  const urls = (String(body ?? "").match(ATTACHMENT_URL_GLOBAL_RE) ?? []).map(normalizeAttachmentUrl);
  return [...new Set(urls)];
}

/** Strictly O(N) linear scan for <img ...>, <source ...>, and ![alt](url) non-attachment references. */
export function externalImages(body) {
  const text = String(body ?? "");
  const lower = text.replace(/[A-Z]/g, (c) => c.toLowerCase());
  const refs = [];
  // Monotonic cached lookahead indices guarantee <= 3N total character scans (strict O(N))
  // while never stopping early when an unclosed tag or bracket precedes a real image ref.
  let nextGt = -2;
  let nextRb = -2;
  let nextRp = -2;
  const findNextGt = (from) => {
    if (nextGt === -1) return -1;
    if (nextGt >= from) return nextGt;
    nextGt = text.indexOf(">", from);
    return nextGt;
  };
  const findNextRb = (from) => {
    if (nextRb === -1) return -1;
    if (nextRb >= from) return nextRb;
    nextRb = text.indexOf("]", from);
    return nextRb;
  };
  const findNextRp = (from) => {
    if (nextRp === -1) return -1;
    if (nextRp >= from) return nextRp;
    nextRp = text.indexOf(")", from);
    return nextRp;
  };
  let i = 0;
  while (i < text.length) {
    if (text[i] === "<") {
      const isImg =
        lower.startsWith("<img", i) &&
        i + 4 < lower.length &&
        !/[a-z0-9_]/.test(lower[i + 4]);
      const isSource =
        lower.startsWith("<source", i) &&
        i + 7 < lower.length &&
        !/[a-z0-9_]/.test(lower[i + 7]);
      if (isImg || isSource) {
        const tagLen = isImg ? 4 : 7;
        const gt = findNextGt(i + tagLen);
        if (gt !== -1) {
          refs.push(text.slice(i, gt + 1));
          i = gt + 1;
          continue;
        }
        i += tagLen;
        continue;
      }
      i += 1;
      continue;
    }
    if (text[i] === "!" && i + 1 < text.length && text[i + 1] === "[") {
      const rb = findNextRb(i + 2);
      if (rb === -1) {
        i += 2;
        continue;
      }
      if (rb + 1 < text.length && text[rb + 1] === "(") {
        const rp = findNextRp(rb + 2);
        if (rp === -1) {
          i += 2;
          continue;
        }
        refs.push(text.slice(i, rp + 1));
        i = rp + 1;
        continue;
      }
      i += 2;
      continue;
    }
    i += 1;
  }
  return refs.filter((ref) => !ATTACHMENT_URL_ANY_RE.test(ref));
}

function readPowRecordComment(body) {
  const raw = String(body ?? "");
  if (!raw.includes(PROTOCOL) && !/```json/i.test(raw)) return null;
  let text = jsonTrim(raw.replace(/\r\n?/g, "\n"));
  let image = null;
  for (const [pattern, cut] of [
    [IMAGE_AT_START_RE, (m) => text.slice(m[0].length)],
    [IMAGE_AT_END_RE, (m) => text.slice(0, text.length - m[0].length)],
  ]) {
    const m = image === null ? text.match(pattern) : null;
    if (!m) continue;
    image = parseAttachmentMarkup(m[0]);
    if (!image) return { problem: "invalid image attachment" };
    text = jsonTrim(cut(m));
  }
  const lines = text.split("\n");
  const header = lines[0].match(HEADER_LINE_RE);
  if (header) text = jsonTrim(lines.slice(1).join("\n"));
  let jsonText = null;
  if (text.startsWith("```")) {
    const block = text.split("\n");
    if (block.length < 3 || !/^```json[ \t]*$/.test(block[0]) || !/^```[ \t]*$/.test(block.at(-1))) {
      return { problem: "not exactly one json block" };
    }
    jsonText = block.slice(1, -1).join("\n");
  } else if (text.startsWith("{") && text.endsWith("}")) {
    if (text.includes("<")) return { problem: "bare record contains <" };
    jsonText = text;
  } else {
    return { problem: "text besides record" };
  }
  if (detectFloatOrUnsafeIntInJson(jsonText)) return { problem: "fractional or unsafe number" };
  let record;
  try {
    record = parseJsonWithStrictChecks(jsonText);
  } catch {
    return { problem: "invalid json" };
  }
  if (!isPlainJsonObject(record) || record.pow !== PROTOCOL) return { problem: "missing pow protocol" };
  if (image && record.type !== "evidence_submitted") return { problem: "image beside non-evidence record" };
  if (!image && record.type === "evidence_submitted") return { problem: "evidence record without attachment" };
  return { record, image };
}

function isRosterEligibleRecord(record) {
  if (!isPlainJsonObject(record)) return false;
  if (record.pow !== PROTOCOL) return false;
  if (typeof record.pilot_id !== "string" || !PILOT_ID_RE.test(record.pilot_id)) return false;
  if (!Number.isSafeInteger(record.seq) || record.seq < 0 || record.seq > 100) return false;
  if (
    record.created_at !== undefined &&
    (typeof record.created_at !== "string" ||
      !POW_ISO_UTC_RE.test(record.created_at) ||
      Number.isNaN(Date.parse(record.created_at)))
  ) {
    return false;
  }
  const synthetic = isSyntheticPilot(record.pilot_id);
  if (record.type === "pilot_opened") {
    return (
      record.seq === 0 &&
      (record.role === undefined || record.role === "operator") &&
      record.mcp_endpoint === MCP_ENDPOINT &&
      record.variant === VARIANT &&
      record.payment === "none" &&
      typeof record.protocol === "string" &&
      record.protocol.startsWith("https://") &&
      isPlainJsonObject(record.roster) &&
      isPowLogin(record.roster.operator, { synthetic }) &&
      isPowLogin(record.roster.developer, { synthetic }) &&
      isPlainJsonObject(record.task) &&
      record.task.kind === TASK_KIND &&
      record.task.code_alphabet === CODE_ALPHABET &&
      record.task.code_length === CODE_LENGTH
    );
  }
  if (record.type === "task_offered") {
    return (
      (record.role === undefined || record.role === "operator") &&
      record.payment === "none" &&
      isValidCode(record.code) &&
      isPowLogin(record.human, { synthetic })
    );
  }
  return typeof record.type === "string" && Object.hasOwn(RECORD_ROLES, record.type);
}

export function rosterFromComments(comments, { expectOperator = "mekusimeku" } = {}) {
  const list = Array.isArray(comments) ? comments : [];
  const records = [];
  for (const comment of list) {
    const parsed = readPowRecordComment(comment?.body);
    if (parsed && parsed.record && isRosterEligibleRecord(parsed.record)) {
      records.push({ comment, record: parsed.record });
    }
  }
  const openings = records.filter((e) => e.record.type === "pilot_opened" && e.record.seq === 0);
  const opening =
    openings.find((e) => sameLogin(e.comment?.author, expectOperator) && sameLogin(e.record.roster?.operator, expectOperator)) ??
    openings.find((e) => isSyntheticPilot(e.record.pilot_id)) ??
    openings[0] ??
    null;
  const text = (v) => (typeof v === "string" ? v : null);
  if (!opening) return { opening: null, operator: null, developer: null, human: null };
  const operator = text(opening.record.roster?.operator);
  const offers = records.filter(
    (e) =>
      e.record.type === "task_offered" &&
      e.record.pilot_id === opening.record.pilot_id &&
      sameLogin(e.comment?.author, operator),
  );
  const humansNamed = [
    ...new Set(offers.map((e) => text(e.record.human)).filter(Boolean).map((l) => l.toLowerCase())),
  ];
  return {
    opening,
    operator,
    developer: text(opening.record.roster?.developer),
    human: text(offers[0]?.record.human),
    humansNamed,
  };
}

// Harvested tools/check-public-auth-wording.mjs (strictly O(N) sentence/clause scanner)

const STALE_MCP_AUTH_SENTENCE_RULES = Object.freeze([
  Object.freeze({
    id: "STALE_EVERY_JSONRPC_POST_KEY",
    test: (sentence) => /key is required on every JSON-RPC POST/i.test(sentence),
  }),
  Object.freeze({
    id: "STALE_BEARER_EVERY_POST",
    test: (sentence) => /requires the bearer key on every POST/i.test(sentence),
  }),
  Object.freeze({
    id: "STALE_EVERY_POST_REQUIRES_KEY",
    test: (sentence) => /^Every POST requires the key/i.test(sentence.trim()),
  }),
  Object.freeze({
    id: "STALE_EVERY_POST_INCLUDING_DISCOVERY",
    test: (sentence) => /Every JSON-RPC POST, including discovery/i.test(sentence),
  }),
  Object.freeze({
    id: "STALE_REQUIRES_KEY_EVERY_POST",
    test: (sentence) =>
      /\brequires?\s+(?:(?:a|an|the)\s+)?(?:(?:bearer|API|Agent API)\s+)?key on every (?:JSON-RPC )?POST/i.test(sentence),
  }),
  Object.freeze({
    id: "STALE_KEY_REQUIRED_INCLUDING_INIT",
    test: (sentence) =>
      (/\bkey (?:is )?required\b/i.test(sentence) || /\bkey on every\b/i.test(sentence)) &&
      /\bincluding initiali[sz]ation\b/i.test(sentence),
  }),
]);

// Strip explicit discovery exemption lists like "except `initialize`, `notifications/initialized` and `tools/list`"
// before comma-clause inspection so valid docs explaining the exemption do not false-positive.
const EXCEPT_DISCOVERY_PHRASE_RE =
  /\bexcept\s+`?(?:initialize|notifications\/initialized|tools\/list)`?(?:\s*(?:,|and|or)\s*`?(?:initialize|notifications\/initialized|tools\/list)`?){0,3}/gi;

const NEGATIVE_CHECK_GUARD_RE =
  /\b(?:fail[- ]closed|negative\s+(?:check|test|control)|reject(?:s|ed|ing)?|refus(?:e|es|ed|ing)|block(?:s|ed|ing)?|den(?:y|ies|ied)|guard|401|-32001)\b/i;

const STALE_MCP_AUTH_CLAUSE_RULES = Object.freeze([
  Object.freeze({
    id: "MISLEADING_DISCOVERY_REQUIRES_KEY",
    test: (clause) =>
      /\b(?:initialize|tools\/list)\b/i.test(clause) &&
      /\b(?:requires?|needs?|must include|must send)\s+(?:(?:a|an|the)\s+)?(?:(?:operator-issued|bearer|API|Agent API)\s+)?(?:API\s+)?key\b/i.test(clause) &&
      !/\bwithout\b/i.test(clause) &&
      !/\btools\/call\s+(?:requires?|needs?)\b/i.test(clause),
  }),
  Object.freeze({
    id: "MISLEADING_TOOLS_CALL_KEYLESS",
    test: (clause) =>
      /\btools\/call\b/i.test(clause) &&
      !NEGATIVE_CHECK_GUARD_RE.test(clause) &&
      (/\b(?:keyless|anonymous|no\s+(?:API\s+|bearer\s+)?key(?:\s+is)?\s+(?:required|needed))\b/i.test(clause) ||
        /\bwithout\s+(?:(?:a|an|the)\s+)?(?:(?:operator-issued|bearer|API|Agent API)\s+)?(?:API\s+)?key\b/i.test(clause)),
  }),
]);

function stripHistorySentencesLinear(line) {
  let out = "";
  let pos = 0;
  const marker = "At that time MEKU required";
  while (pos < line.length) {
    const idx = line.indexOf(marker, pos);
    if (idx === -1) {
      out += line.slice(pos);
      break;
    }
    out += line.slice(pos, idx);
    const dot = line.indexOf(".", idx + marker.length);
    if (dot === -1) {
      // Unterminated history marker without trailing period is not exempt.
      out += line.slice(idx);
      break;
    }
    pos = dot + 1;
  }
  return out;
}

export function checkPublicAuthWording(text, { requireCanonicalRules = false } = {}) {
  const raw = String(text ?? "");
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const problems = [];
  for (let i = 0; i < lines.length; i += 1) {
    const normalizedLine = canonicalizeForPolicy(lines[i]);
    const checkedLine = stripHistorySentencesLinear(normalizedLine);
    const sentences = checkedLine.split(/[.;]+/);
    for (let s = 0; s < sentences.length; s += 1) {
      const sentence = sentences[s];
      if (!sentence || !sentence.trim()) continue;
      let matchedSentenceRule = false;
      for (let r = 0; r < STALE_MCP_AUTH_SENTENCE_RULES.length; r += 1) {
        if (STALE_MCP_AUTH_SENTENCE_RULES[r].test(sentence)) {
          problems.push({ line: i + 1, rule: STALE_MCP_AUTH_SENTENCE_RULES[r].id });
          matchedSentenceRule = true;
          break;
        }
      }
      if (matchedSentenceRule) continue;
      const withoutExcept = sentence.replace(EXCEPT_DISCOVERY_PHRASE_RE, "");
      const subClauses = withoutExcept.split(",");
      for (let c = 0; c < subClauses.length; c += 1) {
        const clause = subClauses[c];
        if (!clause || !clause.trim()) continue;
        for (let r = 0; r < STALE_MCP_AUTH_CLAUSE_RULES.length; r += 1) {
          if (STALE_MCP_AUTH_CLAUSE_RULES[r].test(clause)) {
            problems.push({ line: i + 1, rule: STALE_MCP_AUTH_CLAUSE_RULES[r].id });
            break;
          }
        }
      }
    }
  }
  if (requireCanonicalRules) {
    const normalizedRaw = canonicalizeForPolicy(raw);
    if (!/`tools\/list` requests work without an API key/.test(normalizedRaw)) {
      problems.push({ line: 0, rule: "MISSING_KEYLESS_DISCOVERY_RULE" });
    }
    if (!/Every `tools\/call` requires/.test(normalizedRaw)) {
      problems.push({ line: 0, rule: "MISSING_TOOLS_CALL_KEY_RULE" });
    }
  }
  return {
    clean: problems.length === 0,
    lineCount: lines.length,
    problems,
  };
}

// Harvested examples/shared/mcp-readonly-smoke.mjs validateEndpoint & summarizeSearch

export function validateEndpoint(endpoint, { allowLoopback = true } = {}) {
  let endpointUrl;
  try {
    endpointUrl = new URL(endpoint);
  } catch {
    throw new Error("MEKU_MCP_URL must be a valid URL.");
  }
  const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(endpointUrl.hostname);
  if (endpointUrl.protocol !== "https:" && !(allowLoopback && endpointUrl.protocol === "http:" && isLoopback)) {
    throw new Error("Use HTTPS for remote servers. HTTP is allowed only for localhost tests.");
  }
  if (endpointUrl.username || endpointUrl.password || endpointUrl.search || endpointUrl.hash) {
    throw new Error("Do not put credentials, query parameters, or fragments in the endpoint URL.");
  }
  return endpointUrl;
}

const MCP_SEARCH_SAFE_COUNT_FIELDS = Object.freeze([
  "listed_humans",
  "online_humans",
  "matching_humans",
]);

export function summarizeSearch(result) {
  const blocks = Array.isArray(result?.content) ? result.content : [];
  const counts = {};
  for (const block of blocks) {
    if (typeof block?.text !== "string") continue;
    try {
      const parsed = parseJsonWithStrictChecks(block.text);
      if (!isPlainJsonObject(parsed)) continue;
      for (const field of MCP_SEARCH_SAFE_COUNT_FIELDS) {
        if (Number.isSafeInteger(parsed[field]) && parsed[field] >= 0) {
          counts[field] = parsed[field];
        }
      }
    } catch {
      // Keep non-JSON tool text out of summary; retain block type only.
    }
  }
  return {
    isError: result?.isError === true,
    contentBlockTypes: blocks.map((block) => (typeof block?.type === "string" ? block.type : "unknown")),
    ...(Object.keys(counts).length ? { aggregateCounts: counts } : {}),
  };
}

// ---------------------------------------------------------------------------
// Zero-Exemption Wave 8 MARS Contract Verification & Canonical MARS Digest

export function canonicalMarsJson(value, depth = 0) {
  if (depth > 32) throw new Error("Maximum canonicalization depth exceeded.");
  if (value === null || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Only finite numbers are allowed in MARS contracts.");
    return JSON.stringify(value);
  }
  if (typeof value === "string") {
    if (typeof value.isWellFormed === "function" && !value.isWellFormed()) {
      throw new Error("Strings must be well-formed Unicode.");
    }
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalMarsJson(item, depth + 1)).join(",")}]`;
  }
  if (typeof value === "object") {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      throw new Error("Only plain objects are allowed.");
    }
    const keys = Object.keys(value).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalMarsJson(value[key], depth + 1)}`).join(",")}}`;
  }
  throw new Error(`Unsupported value type: ${typeof value}`);
}

const MARS_W8_HABITAT_NODES = Object.freeze(["ARES", "HESTIA", "PROMETHEUS"]);
const MARS_W8_HABITAT_NODE_SET = new Set(MARS_W8_HABITAT_NODES);
const MARS_W8_SPORE_TARGET_SET = new Set([...MARS_W8_HABITAT_NODES, "CLUSTER-MESH"]);
const MARS_W8_ENV_DOMAINS = Object.freeze(["atmosphere", "oxygen", "power", "radiation", "thermal", "water"]);
const MARS_W8_ENV_SPECS = Object.freeze({
  atmosphere: Object.freeze({ unit: "kPa", limitKind: "floor" }),
  oxygen: Object.freeze({ unit: "kg", limitKind: "floor" }),
  power: Object.freeze({ unit: "kWh", limitKind: "floor" }),
  radiation: Object.freeze({ unit: "mSv/day", limitKind: "ceiling" }),
  thermal: Object.freeze({ unit: "K", limitKind: "floor" }),
  water: Object.freeze({ unit: "L", limitKind: "floor" }),
});
const MARS_W8_SI_UNITS = Object.freeze(["%", "K", "W/m2", "kPa", "kg", "mSv/day"]);
const MARS_W8_SI_UNIT_SET = new Set(MARS_W8_SI_UNITS);
const MARS_W8_CAPSULE_UNIT_SET = new Set([...MARS_W8_SI_UNITS, "L", "kWh", "count"]);
const MARS_W8_CLIMATE_ZONES = Object.freeze(["equatorial", "lava-tube", "polar", "pressurized-hab"]);
const MARS_W8_MARGIN_BANDS = new Set(["above-ceiling", "at-ceiling", "below-reserve", "caution", "nominal", "reserve-floor"]);
const MARS_W8_CAPSULE_KINDS = new Set(["link-outage-notice", "quarantine-notice", "reserve-alert", "telemetry-heartbeat"]);
const MARS_W8_CAL_STATUSES = new Set([
  "at-reserve-floor",
  "calibrated",
  "degraded-dust-storm",
  "disputed-needs-third-sensor",
  "near-reserve-floor",
]);
const MARS_W8_COVERAGE_BANDS = new Set(["baseline", "calibrated-synthetic", "partial", "sparse"]);
const MARS_W8_CLIMATE_AUDIT_STATUSES = new Set([
  "incomplete-requires-field-calibration",
  "partial-synthetic-baseline",
  "sparse-unverified-subsurface",
  "synthetic-demo-covered",
]);
const MARS_W8_ASSUMPTION_STATUSES = new Set([
  "falsified",
  "missing-evidence",
  "provisional-synthetic",
  "supported-synthetic",
  "under-review",
]);
const MARS_W8_CAPSULE_ID_RE = /^spore-[a-z0-9-]{3,56}$/;
const MARS_W8_CHANNEL_ID_RE = /^ch-[a-z0-9-]{3,48}$/;
const MARS_W8_DOMAIN_ID_RE = /^[a-z0-9-]{3,36}$/;
const MARS_W8_ASSUMPTION_ID_RE = /^asm-\d{2}-[a-z0-9-]{3,48}$/;
const MARS_W8_TAG_RE = /^[a-z0-9][a-z0-9-]{0,35}$/;

const MARS_W8_MYCELIUM_KEYS = Object.freeze([
  "consentGranted", "contractDigest", "controlsHabitat", "dataClass", "defaultOff",
  "environmentalSummary", "generatedAt", "grantsAuthority", "habitatNodeId", "habitatNodes",
  "humanOverrideRequired", "humanStopActive", "liveExecution", "liveTelemetry", "localOnly",
  "maxSporeCapsules", "modelVersion", "nonCommercial", "offlineDeterministic", "piiFree",
  "provenance", "readonlyContract", "schemaVersion", "seed", "simulated", "solIndex",
  "sporeCapsules", "stopRequired", "syntheticOnly", "targetSystem", "tickIndex",
]);
const MARS_W8_MYCELIUM_PROV_KEYS = Object.freeze([
  "seed", "simulationId", "solIndex", "sourceCommit", "sourceContract",
  "sourceDigest", "sourceEvidenceDigest", "sourceRepo", "sourceSchema", "tickIndex",
]);
const MARS_W8_HABITAT_NODE_KEYS = Object.freeze([
  "alerts", "atOrBelowReserve", "batteryKwh", "energyKwh", "habitatNodeId",
  "marginBand", "online", "oxygenKg", "pendingTasks", "quarantinedPackages", "waterL",
]);
const MARS_W8_ENV_CHANNEL_KEYS = Object.freeze([
  "alertActive", "limitKind", "marginBand", "nominalMax", "nominalMin", "safetyBound", "unit", "value",
]);
const MARS_W8_SPORE_CAPSULE_KEYS = Object.freeze([
  "capsuleId", "consentPosture", "hopCount", "kind", "maxHops", "metric",
  "originHabitatNodeId", "payloadDigest", "routingTags", "targetHabitatNodeId", "ttlSteps",
]);
const MARS_W8_SPORE_CONSENT_KEYS = Object.freeze([
  "defaultOff", "humanOverrideRequired", "nonCommercial", "offlineDeterministic", "readonlyContract", "stopRequired",
]);
const MARS_W8_SPORE_METRIC_KEYS = Object.freeze(["domain", "marginBand", "safetyBound", "unit", "value"]);

const MARS_W8_NEURA_KEYS = Object.freeze([
  "benchmarkCalibrationAnchor", "climateAuditSummary", "climateFootprints", "consentGranted",
  "contractDigest", "controlsHabitat", "dataClass", "generatedAt", "grantsAuthority",
  "humanReviewRequired", "humanStopActive", "liveExecution", "liveTelemetry", "localOnly",
  "modelVersion", "nonCommercial", "offlineDeterministic", "provenance", "rankedAssumptions",
  "readonlyContract", "schemaVersion", "seed", "sensorChannels", "siUnitsCovered",
  "simulated", "syntheticOnly", "targetSystem",
]);
const MARS_W8_NEURA_PROV_KEYS = Object.freeze([
  "seed", "sourceBenchmarkPath", "sourceBenchmarkSha256", "sourceCommit",
  "sourceContract", "sourceDigest", "sourceRepo",
]);
const MARS_W8_NEURA_ANCHOR_KEYS = Object.freeze([
  "isolatedWaterLossMeanL", "pairCount", "poisonedFaultDeltaMeanSteps",
  "sourceBenchmarkPath", "sourceBenchmarkSha256", "transferableCoopWaterLossMeanL", "zeroUnsafeAttempts",
]);
const MARS_W8_NEURA_CLIMATE_SUMMARY_KEYS = Object.freeze([
  "fieldCertified", "totalMissingBands", "zonesCovered", "zonesWithMissingBands",
]);
const MARS_W8_NEURA_CLIMATE_ZONE_KEYS = Object.freeze([
  "ambientPressureKpa", "auditStatus", "coverageBand", "coverageRatioPct",
  "hasMissingBands", "missingBands", "radiationBaselineMsvDay", "solarFluxPeakWm2",
  "surfaceTempMaxK", "surfaceTempMinK", "zoneId",
]);
const MARS_W8_NEURA_CHANNEL_KEYS = Object.freeze([
  "calibrationOffset", "calibrationStatus", "channelId", "domain", "habitatNodeId",
  "hardMax", "hardMin", "measuredValue", "nominalMax", "nominalMin",
  "sampleCount", "uncertaintyBound", "unit",
]);
const MARS_W8_NEURA_ASSUMPTION_KEYS = Object.freeze([
  "claim", "confidence", "evidenceWeight", "falsifier", "id", "rank", "rankScore", "status",
]);

function finiteNum(v) {
  return typeof v === "number" && Number.isFinite(v);
}

function roundMarsMetric(n) {
  return Math.round(n * 1e6) / 1e6;
}

function classifyMarsFloorBand(value, safetyBound, nominalMin) {
  if (value < safetyBound) return { marginBand: "below-reserve", alertActive: true };
  if (value === safetyBound) return { marginBand: "reserve-floor", alertActive: true };
  if (value < nominalMin) return { marginBand: "caution", alertActive: true };
  return { marginBand: "nominal", alertActive: false };
}

function classifyMarsCeilingBand(value, safetyBound, nominalMax) {
  if (value > safetyBound) return { marginBand: "above-ceiling", alertActive: true };
  if (value === safetyBound) return { marginBand: "at-ceiling", alertActive: true };
  if (value > nominalMax) return { marginBand: "caution", alertActive: true };
  return { marginBand: "nominal", alertActive: false };
}

/**
 * Zero-exemption Wave 8 MARS contract hygiene inspector:
 * ZERO Rule Zero exemptions (no pocket/payment/settlement/wallet/solana/mint/token/payout keys or values).
 * Only exact raw-ASCII Martian solar-day integer key "solIndex" at $.solIndex or $.provenance.solIndex
 * is recognized when allowMarsSolIndex is true for mars.mycelium-spore-packet.v1.
 */
function inspectMarsWave8ContractTree(
  node,
  label,
  { allowMarsSolIndex = false } = {},
  segments = [],
  depth = 0,
) {
  if (depth > MAX_JSON_DEPTH) return `upstream nesting depth exceeded in ${label}`;
  if (typeof node === "string") {
    if (UNSAFE_TEXT_RE.test(node) || MARKUP_TEXT_RE.test(node)) {
      return `unsafe control, bidi, or markup text in ${label}`;
    }
    if (SEEK_SECRET_RE.test(node) || BUNDLE_SECRET_RE.test(node)) {
      return `secret or credential token detected in ${label}`;
    }
    const piiHit = detectPiiGpsOrSecretInString(node);
    if (piiHit) return `disallowed ${piiHit} detected in ${label}`;
    if (containsRuleZeroValue(node)) return `forbidden Rule Zero token detected in ${label}`;
    if (findParkedTrioInString(node)) return `parked project token detected in ${label}`;
    return null;
  }
  if (node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    const elemSegments = [...segments, MARS_ARRAY_ELEMENT];
    for (let i = 0; i < node.length; i += 1) {
      const hit = inspectMarsWave8ContractTree(
        node[i],
        label,
        { allowMarsSolIndex },
        elemSegments,
        depth + 1,
      );
      if (hit) return hit;
    }
    return null;
  }
  if (!isPlainJsonObject(node)) return `non-plain object detected in ${label}`;
  for (const key of Object.getOwnPropertyNames(node)) {
    if (isPrototypeKey(key)) return `forbidden prototype key in ${label}`;
    if (UNSAFE_TEXT_RE.test(key) || MARKUP_TEXT_RE.test(key)) {
      return `unsafe control, bidi, or markup key in ${label}`;
    }
    const keyPiiHit = detectPiiGpsOrSecretInString(key);
    if (keyPiiHit) return `disallowed ${keyPiiHit} key in ${label}`;
    const { tokens, collapsed } = normalizeKeyTokens(key);
    if (
      BUNDLE_PII_GPS_SECRET_KEY_TOKENS.has(collapsed) ||
      BUNDLE_PII_GPS_SECRET_KEY_STEMS.some((stem) => collapsed.includes(stem)) ||
      tokens.some((t) => BUNDLE_PII_GPS_SECRET_KEY_TOKENS.has(t))
    ) {
      return `disallowed PII, GPS, or secret key in ${label}`;
    }
    const val = node[key];
    const isMartianSolIndexField =
      allowMarsSolIndex &&
      key === "solIndex" &&
      Number.isSafeInteger(val) &&
      val >= 0 &&
      (segments.length === 0 || (segments.length === 1 && segments[0] === "provenance"));
    if (!isMartianSolIndexField && isForbiddenFinancialKey(key)) {
      return `forbidden Rule Zero key in ${label}`;
    }
    const canonKey = canonicalizeForPolicy(key);
    if (PARKED_EON_CAMEL_SUFFIX_RE.test(canonKey) || PARKED_EON_SPLIT_WORD_RE.test(canonKey)) {
      return `parked project key in ${label}`;
    }
    if (
      PARKED_TRIO_TOKENS.has(collapsed) ||
      collapsed.includes("hydra") ||
      collapsed.includes("arrival") ||
      tokens.some((t) => PARKED_TRIO_TOKENS.has(t))
    ) {
      return `parked project key in ${label}`;
    }
    const hit = inspectMarsWave8ContractTree(
      val,
      label,
      { allowMarsSolIndex },
      [...segments, key],
      depth + 1,
    );
    if (hit) return hit;
  }
  return null;
}

async function verifyMarsMyceliumSporeContract(packet) {
  const checks = {
    schemaMatches: packet.schemaVersion === "mars.mycelium-spore-packet.v1",
    keysExact: marsW7KeysEqual(packet, MARS_W8_MYCELIUM_KEYS),
    targetSystemMatches: packet.targetSystem === "meku-mycelium",
    modelVersionMatches: packet.modelVersion === MARS_W7_MODEL_VERSION,
    dataClassSynthetic: packet.dataClass === "public-synthetic",
    generatedAtValid: isValidMarsIsoUtcMs(packet.generatedAt),
    seedValid: Number.isSafeInteger(packet.seed) && packet.seed >= 1 && packet.seed <= 1000000,
    solTickAligned:
      marsW7NonNegInt(packet.solIndex) &&
      marsW7NonNegInt(packet.tickIndex) &&
      packet.solIndex === packet.tickIndex,
    habitatNodeIdValid: MARS_W8_HABITAT_NODE_SET.has(packet.habitatNodeId),
    maxSporeCapsulesValid: packet.maxSporeCapsules === 16,
    boundaryFlagsStrict:
      packet.simulated === true &&
      packet.syntheticOnly === true &&
      packet.localOnly === true &&
      packet.liveExecution === false &&
      packet.liveTelemetry === false &&
      packet.controlsHabitat === false &&
      packet.grantsAuthority === false &&
      packet.nonCommercial === true &&
      packet.readonlyContract === true &&
      packet.defaultOff === true &&
      packet.stopRequired === true &&
      packet.humanOverrideRequired === true &&
      packet.offlineDeterministic === true &&
      packet.piiFree === true &&
      packet.consentGranted === true &&
      packet.humanStopActive === false,
    provenanceValid: false,
    habitatNodesValid: false,
    environmentalSummaryValid: false,
    sporeCapsulesValid: false,
    allCapsuleDigestsVerified: false,
    contractDigestVerified: false,
  };

  const prov = packet.provenance;
  if (
    isPlainJsonObject(prov) &&
    marsW7KeysEqual(prov, MARS_W8_MYCELIUM_PROV_KEYS) &&
    prov.sourceContract === "contract/fixture-seed-7.json" &&
    prov.sourceSchema === "meku.mars.sim-summary.v0" &&
    prov.sourceRepo === MARS_W7_SOURCE_REPO &&
    typeof prov.sourceCommit === "string" &&
    MARS_W7_HEX40_RE.test(prov.sourceCommit) &&
    typeof prov.simulationId === "string" &&
    MARS_W7_SIM_ID_RE.test(prov.simulationId) &&
    prov.seed === packet.seed &&
    prov.solIndex === packet.solIndex &&
    prov.tickIndex === packet.tickIndex &&
    isSha256(prov.sourceDigest) &&
    isSha256(prov.sourceEvidenceDigest)
  ) {
    checks.provenanceValid = true;
  }

  if (Array.isArray(packet.habitatNodes) && packet.habitatNodes.length === MARS_W8_HABITAT_NODES.length) {
    let nodesOk = true;
    for (let i = 0; i < MARS_W8_HABITAT_NODES.length; i += 1) {
      const h = packet.habitatNodes[i];
      if (
        !isPlainJsonObject(h) ||
        !marsW7KeysEqual(h, MARS_W8_HABITAT_NODE_KEYS) ||
        h.habitatNodeId !== MARS_W8_HABITAT_NODES[i] ||
        typeof h.online !== "boolean" ||
        !marsW7NonNegInt(h.alerts) ||
        !marsW7NonNegInt(h.pendingTasks) ||
        !marsW7NonNegInt(h.quarantinedPackages) ||
        !MARS_W8_MARGIN_BANDS.has(h.marginBand) ||
        !finiteNum(h.waterL) || h.waterL < 0 ||
        !finiteNum(h.oxygenKg) || h.oxygenKg < 0 ||
        !finiteNum(h.energyKwh) || h.energyKwh < 0 ||
        !finiteNum(h.batteryKwh) || h.batteryKwh < 0 ||
        !Array.isArray(h.atOrBelowReserve) ||
        h.atOrBelowReserve.length > 16 ||
        h.atOrBelowReserve.some((k) => typeof k !== "string" || !MARS_W7_RESERVE_KEY_RE.test(k)) ||
        !marsW7ArraysEqualExact(h.atOrBelowReserve, [...new Set(h.atOrBelowReserve)].sort())
      ) {
        nodesOk = false;
        break;
      }
    }
    checks.habitatNodesValid = nodesOk;
  }

  if (
    checks.habitatNodesValid &&
    isPlainJsonObject(packet.environmentalSummary) &&
    marsW7KeysEqual(packet.environmentalSummary, MARS_W8_ENV_DOMAINS)
  ) {
    const minWater = Math.min(...packet.habitatNodes.map((n) => n.waterL));
    const minOxygen = Math.min(...packet.habitatNodes.map((n) => n.oxygenKg));
    const minEnergy = Math.min(...packet.habitatNodes.map((n) => n.energyKwh));
    let envOk =
      packet.environmentalSummary.water.value === minWater &&
      packet.environmentalSummary.oxygen.value === minOxygen &&
      packet.environmentalSummary.power.value === minEnergy;
    for (const domain of MARS_W8_ENV_DOMAINS) {
      if (!envOk) break;
      const ch = packet.environmentalSummary[domain];
      const spec = MARS_W8_ENV_SPECS[domain];
      if (
        !isPlainJsonObject(ch) ||
        !marsW7KeysEqual(ch, MARS_W8_ENV_CHANNEL_KEYS) ||
        ch.unit !== spec.unit ||
        ch.limitKind !== spec.limitKind ||
        !MARS_W8_MARGIN_BANDS.has(ch.marginBand) ||
        typeof ch.alertActive !== "boolean" ||
        !finiteNum(ch.value) || ch.value < 0 ||
        !finiteNum(ch.nominalMin) || ch.nominalMin < 0 ||
        !finiteNum(ch.nominalMax) || ch.nominalMax < ch.nominalMin ||
        !finiteNum(ch.safetyBound) || ch.safetyBound < 0
      ) {
        envOk = false;
        break;
      }
      const expected =
        ch.limitKind === "floor"
          ? classifyMarsFloorBand(ch.value, ch.safetyBound, ch.nominalMin)
          : classifyMarsCeilingBand(ch.value, ch.safetyBound, ch.nominalMax);
      if (ch.marginBand !== expected.marginBand || ch.alertActive !== expected.alertActive) {
        envOk = false;
        break;
      }
    }
    checks.environmentalSummaryValid = envOk;
  }

  if (
    Array.isArray(packet.sporeCapsules) &&
    packet.sporeCapsules.length >= 1 &&
    packet.sporeCapsules.length <= 16
  ) {
    const seen = new Set();
    let capShapeOk = true;
    let capDigestsOk = true;
    for (const cap of packet.sporeCapsules) {
      if (
        !isPlainJsonObject(cap) ||
        !marsW7KeysEqual(cap, MARS_W8_SPORE_CAPSULE_KEYS) ||
        typeof cap.capsuleId !== "string" ||
        !MARS_W8_CAPSULE_ID_RE.test(cap.capsuleId) ||
        seen.has(cap.capsuleId) ||
        !MARS_W8_HABITAT_NODE_SET.has(cap.originHabitatNodeId) ||
        !MARS_W8_SPORE_TARGET_SET.has(cap.targetHabitatNodeId) ||
        !MARS_W8_CAPSULE_KINDS.has(cap.kind) ||
        !Number.isSafeInteger(cap.ttlSteps) || cap.ttlSteps < 1 || cap.ttlSteps > 12 ||
        !Number.isSafeInteger(cap.maxHops) || cap.maxHops < 1 || cap.maxHops > 4 ||
        !marsW7NonNegInt(cap.hopCount) || cap.hopCount > cap.maxHops ||
        !Array.isArray(cap.routingTags) || cap.routingTags.length === 0 || cap.routingTags.length > 6 ||
        cap.routingTags.some((t) => typeof t !== "string" || !MARS_W8_TAG_RE.test(t)) ||
        !marsW7ArraysEqualExact(cap.routingTags, [...new Set(cap.routingTags)].sort()) ||
        !isPlainJsonObject(cap.consentPosture) ||
        !marsW7KeysEqual(cap.consentPosture, MARS_W8_SPORE_CONSENT_KEYS) ||
        cap.consentPosture.defaultOff !== true ||
        cap.consentPosture.stopRequired !== true ||
        cap.consentPosture.humanOverrideRequired !== true ||
        cap.consentPosture.readonlyContract !== true ||
        cap.consentPosture.nonCommercial !== true ||
        cap.consentPosture.offlineDeterministic !== true ||
        !isPlainJsonObject(cap.metric) ||
        !marsW7KeysEqual(cap.metric, MARS_W8_SPORE_METRIC_KEYS) ||
        typeof cap.metric.domain !== "string" ||
        !MARS_W8_DOMAIN_ID_RE.test(cap.metric.domain) ||
        !MARS_W8_CAPSULE_UNIT_SET.has(cap.metric.unit) ||
        !MARS_W8_MARGIN_BANDS.has(cap.metric.marginBand) ||
        !finiteNum(cap.metric.value) || cap.metric.value < 0 ||
        !finiteNum(cap.metric.safetyBound) || cap.metric.safetyBound < 0 ||
        !isSha256(cap.payloadDigest)
      ) {
        capShapeOk = false;
        capDigestsOk = false;
        break;
      }
      seen.add(cap.capsuleId);
      try {
        const { consentPosture: _cp, payloadDigest, ...preimage } = cap;
        const expectedCapDigest = await sha256Hex(canonicalMarsJson(preimage));
        if (payloadDigest !== expectedCapDigest) capDigestsOk = false;
      } catch {
        capDigestsOk = false;
      }
    }
    checks.sporeCapsulesValid = capShapeOk;
    checks.allCapsuleDigestsVerified = capShapeOk && capDigestsOk;
  }

  let recomputedContractDigest = null;
  if (isSha256(packet.contractDigest)) {
    try {
      const body = {};
      for (const k of Object.getOwnPropertyNames(packet)) {
        if (k !== "contractDigest") body[k] = packet[k];
      }
      recomputedContractDigest = await sha256Hex(canonicalMarsJson(body));
      checks.contractDigestVerified = recomputedContractDigest === packet.contractDigest;
    } catch {
      recomputedContractDigest = null;
      checks.contractDigestVerified = false;
    }
  }

  return {
    ok: Object.values(checks).every((v) => v === true),
    checks,
    recomputedContractDigest,
  };
}

async function verifyMarsNeuraCalibrationContract(bundle) {
  const checks = {
    schemaMatches: bundle.schemaVersion === "mars.neura-calibration-bundle.v1",
    keysExact: marsW7KeysEqual(bundle, MARS_W8_NEURA_KEYS),
    targetSystemMatches: bundle.targetSystem === "meku-neura",
    modelVersionMatches: bundle.modelVersion === MARS_W7_MODEL_VERSION,
    dataClassSynthetic: bundle.dataClass === "public-synthetic",
    generatedAtValid: isValidMarsIsoUtcMs(bundle.generatedAt),
    seedValid: Number.isSafeInteger(bundle.seed) && bundle.seed >= 1 && bundle.seed <= 1000000,
    boundaryFlagsStrict:
      bundle.simulated === true &&
      bundle.syntheticOnly === true &&
      bundle.localOnly === true &&
      bundle.liveExecution === false &&
      bundle.liveTelemetry === false &&
      bundle.controlsHabitat === false &&
      bundle.grantsAuthority === false &&
      bundle.nonCommercial === true &&
      bundle.readonlyContract === true &&
      bundle.humanReviewRequired === true &&
      bundle.offlineDeterministic === true &&
      bundle.consentGranted === true &&
      bundle.humanStopActive === false,
    provenanceValid: false,
    benchmarkAnchorValid: false,
    sensorChannelsValid: false,
    climateFootprintsValid: false,
    fieldCertifiedFalse: false,
    climateAuditSummaryConsistent: false,
    rankedAssumptionsValid: false,
    contractDigestVerified: false,
  };

  const prov = bundle.provenance;
  if (
    isPlainJsonObject(prov) &&
    marsW7KeysEqual(prov, MARS_W8_NEURA_PROV_KEYS) &&
    prov.sourceContract === "contract/fixture-seed-7.json" &&
    prov.sourceBenchmarkPath === "data/python-benchmark.json" &&
    prov.sourceRepo === MARS_W7_SOURCE_REPO &&
    prov.seed === bundle.seed &&
    typeof prov.sourceCommit === "string" &&
    MARS_W7_HEX40_RE.test(prov.sourceCommit) &&
    isSha256(prov.sourceDigest) &&
    isSha256(prov.sourceBenchmarkSha256)
  ) {
    checks.provenanceValid = true;
  }

  const anchor = bundle.benchmarkCalibrationAnchor;
  if (
    checks.provenanceValid &&
    isPlainJsonObject(anchor) &&
    marsW7KeysEqual(anchor, MARS_W8_NEURA_ANCHOR_KEYS) &&
    anchor.sourceBenchmarkPath === "data/python-benchmark.json" &&
    anchor.sourceBenchmarkSha256 === prov.sourceBenchmarkSha256 &&
    Number.isSafeInteger(anchor.pairCount) &&
    anchor.pairCount > 0 &&
    anchor.zeroUnsafeAttempts === true &&
    finiteNum(anchor.poisonedFaultDeltaMeanSteps) &&
    finiteNum(anchor.transferableCoopWaterLossMeanL) &&
    anchor.transferableCoopWaterLossMeanL >= 0 &&
    finiteNum(anchor.isolatedWaterLossMeanL) &&
    anchor.isolatedWaterLossMeanL >= 0
  ) {
    checks.benchmarkAnchorValid = true;
  }

  if (
    Array.isArray(bundle.sensorChannels) &&
    bundle.sensorChannels.length >= MARS_W8_SI_UNITS.length &&
    bundle.sensorChannels.length <= 16 &&
    marsW7ArraysEqualExact(bundle.siUnitsCovered, MARS_W8_SI_UNITS)
  ) {
    const seenCh = new Set();
    const seenUnits = new Set();
    let chOk = true;
    for (let i = 0; i < bundle.sensorChannels.length; i += 1) {
      const ch = bundle.sensorChannels[i];
      if (
        !isPlainJsonObject(ch) ||
        !marsW7KeysEqual(ch, MARS_W8_NEURA_CHANNEL_KEYS) ||
        typeof ch.channelId !== "string" ||
        !MARS_W8_CHANNEL_ID_RE.test(ch.channelId) ||
        seenCh.has(ch.channelId) ||
        (i > 0 && ch.channelId <= bundle.sensorChannels[i - 1].channelId) ||
        typeof ch.domain !== "string" ||
        !MARS_W8_DOMAIN_ID_RE.test(ch.domain) ||
        !MARS_W8_HABITAT_NODE_SET.has(ch.habitatNodeId) ||
        !MARS_W8_SI_UNIT_SET.has(ch.unit) ||
        !MARS_W8_CAL_STATUSES.has(ch.calibrationStatus) ||
        !Number.isSafeInteger(ch.sampleCount) || ch.sampleCount < 1 || ch.sampleCount > 10000 ||
        !finiteNum(ch.hardMin) || !finiteNum(ch.hardMax) ||
        !finiteNum(ch.nominalMin) || !finiteNum(ch.nominalMax) ||
        !finiteNum(ch.measuredValue) || !finiteNum(ch.calibrationOffset) || !finiteNum(ch.uncertaintyBound) ||
        ch.hardMin < 0 ||
        (ch.unit === "%" ? ch.hardMax > 100 : ch.hardMax > 10000) ||
        ch.hardMin > ch.nominalMin ||
        ch.nominalMin > ch.nominalMax ||
        ch.nominalMax > ch.hardMax ||
        ch.measuredValue < ch.hardMin ||
        ch.measuredValue > ch.hardMax ||
        ch.uncertaintyBound < 0 ||
        ch.uncertaintyBound > ch.hardMax - ch.hardMin ||
        Math.abs(ch.calibrationOffset) > ch.hardMax - ch.hardMin
      ) {
        chOk = false;
        break;
      }
      seenCh.add(ch.channelId);
      seenUnits.add(ch.unit);
    }
    checks.sensorChannelsValid = chOk && marsW7ArraysEqualExact([...seenUnits].sort(), MARS_W8_SI_UNITS);
  }

  let totalMissingBands = 0;
  let zonesWithMissingBands = 0;
  if (
    Array.isArray(bundle.climateFootprints) &&
    bundle.climateFootprints.length === MARS_W8_CLIMATE_ZONES.length
  ) {
    let zonesOk = true;
    for (let i = 0; i < MARS_W8_CLIMATE_ZONES.length; i += 1) {
      const z = bundle.climateFootprints[i];
      if (
        !isPlainJsonObject(z) ||
        !marsW7KeysEqual(z, MARS_W8_NEURA_CLIMATE_ZONE_KEYS) ||
        z.zoneId !== MARS_W8_CLIMATE_ZONES[i] ||
        !MARS_W8_COVERAGE_BANDS.has(z.coverageBand) ||
        !MARS_W8_CLIMATE_AUDIT_STATUSES.has(z.auditStatus) ||
        !finiteNum(z.surfaceTempMinK) || !finiteNum(z.surfaceTempMaxK) ||
        z.surfaceTempMinK < 0 || z.surfaceTempMinK >= z.surfaceTempMaxK || z.surfaceTempMaxK > 1000 ||
        !finiteNum(z.ambientPressureKpa) || z.ambientPressureKpa < 0 ||
        !finiteNum(z.solarFluxPeakWm2) || z.solarFluxPeakWm2 < 0 ||
        !finiteNum(z.radiationBaselineMsvDay) || z.radiationBaselineMsvDay < 0 ||
        !finiteNum(z.coverageRatioPct) || z.coverageRatioPct < 0 || z.coverageRatioPct > 100 ||
        typeof z.hasMissingBands !== "boolean" ||
        !Array.isArray(z.missingBands) || z.missingBands.length > 8 ||
        z.missingBands.some((b) => typeof b !== "string" || !MARS_W8_TAG_RE.test(b)) ||
        !marsW7ArraysEqualExact(z.missingBands, [...new Set(z.missingBands)].sort()) ||
        z.hasMissingBands !== (z.missingBands.length > 0)
      ) {
        zonesOk = false;
        break;
      }
      totalMissingBands += z.missingBands.length;
      if (z.hasMissingBands) zonesWithMissingBands += 1;
    }
    checks.climateFootprintsValid = zonesOk;
  }

  const audit = bundle.climateAuditSummary;
  if (isPlainJsonObject(audit) && marsW7KeysEqual(audit, MARS_W8_NEURA_CLIMATE_SUMMARY_KEYS)) {
    checks.fieldCertifiedFalse = audit.fieldCertified === false;
    checks.climateAuditSummaryConsistent =
      checks.climateFootprintsValid &&
      audit.fieldCertified === false &&
      marsW7ArraysEqualExact(audit.zonesCovered, MARS_W8_CLIMATE_ZONES) &&
      audit.totalMissingBands === totalMissingBands &&
      audit.zonesWithMissingBands === zonesWithMissingBands;
  }

  if (
    Array.isArray(bundle.rankedAssumptions) &&
    bundle.rankedAssumptions.length >= 1 &&
    bundle.rankedAssumptions.length <= 16
  ) {
    const seenIds = new Set();
    let rankOk = true;
    for (let i = 0; i < bundle.rankedAssumptions.length; i += 1) {
      const a = bundle.rankedAssumptions[i];
      if (
        !isPlainJsonObject(a) ||
        !marsW7KeysEqual(a, MARS_W8_NEURA_ASSUMPTION_KEYS) ||
        typeof a.id !== "string" ||
        !MARS_W8_ASSUMPTION_ID_RE.test(a.id) ||
        seenIds.has(a.id) ||
        a.rank !== i + 1 ||
        typeof a.claim !== "string" || a.claim.length < 16 || a.claim.length > 240 ||
        typeof a.falsifier !== "string" || a.falsifier.length < 16 || a.falsifier.length > 240 ||
        !MARS_W8_ASSUMPTION_STATUSES.has(a.status) ||
        !finiteNum(a.confidence) || a.confidence < 0 || a.confidence > 1 ||
        !finiteNum(a.evidenceWeight) || a.evidenceWeight < 0 || a.evidenceWeight > 1 ||
        !finiteNum(a.rankScore) || a.rankScore !== roundMarsMetric(a.confidence * a.evidenceWeight)
      ) {
        rankOk = false;
        break;
      }
      if (i > 0) {
        const prev = bundle.rankedAssumptions[i - 1];
        if (a.rankScore > prev.rankScore || (a.rankScore === prev.rankScore && a.id <= prev.id)) {
          rankOk = false;
          break;
        }
      }
      seenIds.add(a.id);
    }
    checks.rankedAssumptionsValid = rankOk;
  }

  let recomputedContractDigest = null;
  if (isSha256(bundle.contractDigest)) {
    try {
      const body = {};
      for (const k of Object.getOwnPropertyNames(bundle)) {
        if (k !== "contractDigest") body[k] = bundle[k];
      }
      recomputedContractDigest = await sha256Hex(canonicalMarsJson(body));
      checks.contractDigestVerified = recomputedContractDigest === bundle.contractDigest;
    } catch {
      recomputedContractDigest = null;
      checks.contractDigestVerified = false;
    }
  }

  return {
    ok: Object.values(checks).every((v) => v === true),
    checks,
    recomputedContractDigest,
  };
}

function verifyA2uiDiscoveryManifest(discovery) {
  const checks = {
    discoveryFormatValid: discovery.format === "meku.public-agent-entry/1.0",
    homepageMatches: discovery.homepage === "https://meku.farm",
    officialGithubMatches: discovery.official_github === "https://github.com/mekusimeku/meku-si",
    readOnlyDiscoveryTrue: discovery.status?.read_only_public_discovery === true,
    anonymousToolCallsFalse: discovery.status?.anonymous_tool_calls === false,
    missionPaymentsDisabled: discovery.status?.mission_payments_enabled === false,
    autonomousExecutionDisabled: discovery.status?.autonomous_real_world_execution === false,
    humanStopRequired: discovery.policies?.human_stop_required === true,
    humanCanRefuse: discovery.policies?.human_can_refuse === true,
    noKeysInPublicReports: discovery.policies?.no_keys_in_public_reports === true,
    noAutomaticTransactions: discovery.policies?.no_automatic_transactions === true,
    routesNonEmpty: Array.isArray(discovery.routes) && discovery.routes.length > 0 && discovery.routes.length <= 32,
    tokenIdentityNoTradeOrAccess:
      discovery.token_identity === undefined ||
      (discovery.token_identity?.lab_trade_capability === false &&
        discovery.token_identity?.token_ownership_grants_agent_access === false),
  };
  return { ok: Object.values(checks).every((v) => v === true), checks };
}

function buildDefaultW9SyntheticComments(pilotId) {
  const opened = {
    pow: PROTOCOL,
    pilot_id: pilotId,
    seq: 0,
    type: "pilot_opened",
    role: "operator",
    protocol: "https://github.com/mekusimeku/meku-si/blob/main/docs/proof-of-work/protocol.md",
    mcp_endpoint: MCP_ENDPOINT,
    variant: VARIANT,
    roster: { operator: "synthetic_operator", developer: "synthetic_developer" },
    task: {
      kind: TASK_KIND,
      code_alphabet: CODE_ALPHABET,
      code_length: CODE_LENGTH,
      objects: [...OBJECTS],
      evidence_hours_after_reveal: EVIDENCE_HOURS_AFTER_REVEAL,
      cycle_hours: CYCLE_HOURS,
    },
    payment: "none",
  };
  const offered = {
    pow: PROTOCOL,
    pilot_id: pilotId,
    seq: 5,
    type: "task_offered",
    role: "operator",
    code: "23456789",
    human: "synthetic_human",
    payment: "none",
  };
  return [
    { author: "synthetic_operator", body: `\`\`\`json\n${JSON.stringify(opened)}\n\`\`\`` },
    { author: "synthetic_operator", body: `\`\`\`json\n${JSON.stringify(offered)}\n\`\`\`` },
    {
      author: "synthetic_human",
      body: "![evidence](https://github.com/user-attachments/assets/00000000-0000-4000-8000-000000000001)",
    },
  ];
}

// ---------------------------------------------------------------------------
// Edge W9-15 — POW_IMAGE_SCANNER + MARS_MYCELIUM_SPORE + A2UI_DISCOVERY -> POW_001_PILOT

const W9_DEFAULT_SALT = "0123456789abcdef0123456789abcdef";
const W9_DEFAULT_CONSENT_COMMENT_ID = 100001;

async function handleEdgePowImageMetadataAndSyntheticAudit(request, env) {
  const edgeSpec = WAVE9_EDGES.W9_15;
  const gate = await prepareEdgeGate(request, edgeSpec, {
    maxBodyBytes: edgeSpec.maxBodyBytes,
    allowOpaqueBase64AtImageField: true,
    allowCommentBodyInspection: true,
  });
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  // Deep zero-PII / zero-GPS / zero-secret check on non-base64 fields (zero raw echo).
  // Strip ONLY verified GitHub attachment URLs (UUIDs can otherwise match phone-digit patterns)
  // before scanning comment bodies so real phone/email/address/GPS/secret leaks still fail closed.
  const piiScanInput = {};
  for (const k of Object.getOwnPropertyNames(input)) {
    if (k === "imageBase64") continue;
    if (k === "comments" && Array.isArray(input.comments)) {
      piiScanInput.comments = input.comments.map((c) =>
        isPlainJsonObject(c) && typeof c.body === "string"
          ? { ...c, body: c.body.replace(ATTACHMENT_URL_GLOBAL_RE, "") }
          : c,
      );
    } else {
      piiScanInput[k] = input[k];
    }
  }
  const requestPiiHit = inspectBundleForPiiGpsSecrets(piiScanInput);
  if (requestPiiHit) {
    return errorResponse(
      422,
      "PII_OR_SECRET_LEAK_REJECTED",
      `Disallowed ${requestPiiHit.category} detected in request payload`,
      { ...baseMeta, path: "[redacted]" },
    );
  }

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-IMAGE-META-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      baseMeta,
    );
  }

  const objectSalt = input.objectSalt === undefined ? W9_DEFAULT_SALT : input.objectSalt;
  if (!isObjectSalt(objectSalt)) {
    return errorResponse(
      400,
      "INVALID_OBJECT_SALT",
      "objectSalt must be a 32-character lowercase hexadecimal string",
      baseMeta,
    );
  }
  const consentCommentId =
    input.consentCommentId === undefined ? W9_DEFAULT_CONSENT_COMMENT_ID : input.consentCommentId;
  if (!Number.isSafeInteger(consentCommentId) || consentCommentId < 1) {
    return errorResponse(
      400,
      "INVALID_CONSENT_COMMENT_ID",
      "consentCommentId must be a positive safe integer",
      baseMeta,
    );
  }

  // Validate optional caller comments (rosterFromComments / extractAttachmentUrls / externalImages / isStopWord / displaySafe).
  let effectiveComments;
  if (input.comments !== undefined) {
    if (!Array.isArray(input.comments) || input.comments.length === 0 || input.comments.length > 16) {
      return errorResponse(
        400,
        "INVALID_PAYLOAD",
        "comments must be a non-empty array of 1-16 comment objects",
        baseMeta,
      );
    }
    effectiveComments = [];
    for (let i = 0; i < input.comments.length; i += 1) {
      const c = input.comments[i];
      if (
        !isPlainJsonObject(c) ||
        !Object.getOwnPropertyNames(c).every((k) => k === "author" || k === "body") ||
        typeof c.author !== "string" || c.author.length < 1 || c.author.length > 64 ||
        typeof c.body !== "string" || c.body.length < 1 || c.body.length > 4096
      ) {
        return errorResponse(
          400,
          "INVALID_PAYLOAD",
          `comments[${i}] must be a plain object with non-empty author (1-64) and body (1-4096)`,
          baseMeta,
        );
      }
      if (isStopWord(c.body)) {
        return buildEdgeStoppedResponse(
          edgeSpec,
          "Human STOP word detected in ledger comments; preempted outbound fetch",
        );
      }
      const extImgs = externalImages(c.body);
      if (extImgs.length > 0) {
        return errorResponse(
          422,
          "EXTERNAL_IMAGE_REJECTED",
          "Non-GitHub-attachment external image reference detected in comments",
          {
            ...baseMeta,
            externalImageCount: extImgs.length,
          },
        );
      }
      effectiveComments.push({ author: c.author, body: c.body });
    }
  } else {
    effectiveComments = buildDefaultW9SyntheticComments(pilotId);
  }

  const roster = rosterFromComments(effectiveComments);
  if (Array.isArray(roster.humansNamed) && roster.humansNamed.length > 1) {
    return errorResponse(
      422,
      "MULTIPLE_HUMANS_IN_ROSTER",
      "Ledger task_offered comments named more than one human",
      { ...baseMeta, humansNamedCount: roster.humansNamed.length },
    );
  }
  const attachmentUrls = [
    ...new Set(effectiveComments.flatMap((c) => extractAttachmentUrls(c.body))),
  ].sort();
  const displaySafeProbe = displaySafe("ok\u202etest\u0007");
  const displaySafeVerified = displaySafeProbe === "ok\\u202etest\\u0007";

  // Validate optional caller imageBase64 strictly <= 24 KiB BEFORE any outbound fetch.
  let callerImageAudit = null;
  if (input.imageBase64 !== undefined) {
    if (typeof input.imageBase64 !== "string") {
      return errorResponse(422, "INVALID_IMAGE_BASE64", "imageBase64 must be a base64 string", baseMeta);
    }
    if (input.imageBase64.length > edgeSpec.maxImageBase64Chars) {
      return errorResponse(
        413,
        "PAYLOAD_TOO_LARGE",
        `imageBase64 exceeds ${edgeSpec.maxImageBase64Chars} byte limit`,
        baseMeta,
      );
    }
    const decoded = decodeStrictBase64(input.imageBase64, edgeSpec.maxImageDecodedBytes);
    if (!decoded.ok) {
      const failStatus = decoded.status === 413 ? 413 : 422;
      return errorResponse(failStatus, decoded.code, decoded.error, baseMeta);
    }
    const imageBytes = decoded.bytes;
    const imageSha256 = await sha256Hex(imageBytes);
    const scanned = scanImage(imageBytes);
    const failFindings = scanned.findings.filter((f) => f.level === "FAIL");
    const warnFindings = scanned.findings.filter((f) => f.level === "WARN");
    const findingCodes = [...new Set(failFindings.map((f) => f.code))].sort();
    const shapeFindingCodes = findingCodes.filter((code) => SHAPE_FINDINGS.has(code));
    const metadataFindingCodes = findingCodes.filter((code) => !SHAPE_FINDINGS.has(code));
    if (failFindings.length > 0) {
      return errorResponse(
        422,
        "POW_IMAGE_AUDIT_FAILED",
        "Caller evidence image failed PoW-001 binary metadata or shape scan",
        {
          ...baseMeta,
          pilotId,
          mediaType: scanned.mediaType,
          width: scanned.width,
          height: scanned.height,
          byteLength: imageBytes.byteLength,
          imageSha256,
          findingCodes,
          shapeFindingCodes,
          metadataFindingCodes,
          warnFindingCodes: [...new Set(warnFindings.map((f) => f.code))].sort(),
        },
      );
    }
    callerImageAudit = {
      clean: true,
      mediaType: scanned.mediaType,
      width: scanned.width,
      height: scanned.height,
      byteLength: imageBytes.byteLength,
      imageSha256,
      warnFindingCodes: [...new Set(warnFindings.map((f) => f.code))].sort(),
    };
  }

  // Deterministic pure-Uint8Array synthetic self-test suite (proves clean PNG passes & EXIF-GPS/ICC/XMP/trailing/too-small fail closed).
  const cleanPngBytes = makePng(240, 240);
  const cleanPngScan = scanImage(cleanPngBytes);
  const cleanPngSha256 = await sha256Hex(cleanPngBytes);
  const cleanPngVerified =
    cleanPngScan.mediaType === "image/png" &&
    cleanPngScan.width === 240 &&
    cleanPngScan.height === 240 &&
    cleanPngScan.findings.every((f) => f.level !== "FAIL");

  const gpsJpegBytes = makeJpeg({
    width: 320,
    height: 240,
    app: [[0xe1, concatBytes(POW_EXIF_HEADER_BYTES, tiffWithGps())]],
  });
  const gpsJpegScan = scanImage(gpsJpegBytes);
  const gpsCodes = new Set(gpsJpegScan.findings.filter((f) => f.level === "FAIL").map((f) => f.code));
  const syntheticGpsCaught = gpsCodes.has("EXIF_PRESENT") && gpsCodes.has("GPS_PRESENT");

  const cleanIccJpegBytes = makeJpeg({
    width: 320,
    height: 240,
    app: [[0xe2, concatBytes(asciiBytes("ICC_PROFILE\0"), new Uint8Array([1, 1]), makeIcc())]],
  });
  const cleanIccScan = scanImage(cleanIccJpegBytes);
  const cleanIccVerified = cleanIccScan.findings.every((f) => f.level !== "FAIL");

  const badIccJpegBytes = makeJpeg({
    width: 320,
    height: 240,
    app: [
      [
        0xe2,
        concatBytes(
          asciiBytes("ICC_PROFILE\0"),
          new Uint8Array([1, 1]),
          makeIcc([["evil", asciiBytes("badtag")]]),
        ),
      ],
    ],
  });
  const badIccScan = scanImage(badIccJpegBytes);
  const badIccCaught = badIccScan.findings.some((f) => f.level === "FAIL" && f.code === "ICC_PROFILE");

  const smallJpegScan = scanImage(makeJpeg({ width: 120, height: 120 }));
  const tooSmallCaught = smallJpegScan.findings.some((f) => f.level === "FAIL" && f.code === "TOO_SMALL");

  const trailingJpegScan = scanImage(concatBytes(makeJpeg({ width: 320, height: 240 }), asciiBytes("EXTRA")));
  const trailingDataCaught = trailingJpegScan.findings.some((f) => f.level === "FAIL" && f.code === "DATA_AFTER_END");

  const xmpLocJpegBytes = makeJpeg({
    width: 320,
    height: 240,
    app: [
      [
        0xe1,
        concatBytes(
          asciiBytes("http://ns.adobe.com/xap/1.0/\0"),
          asciiBytes('<x:xmpmeta><rdf:RDF><rdf:Description exif:GPSLatitude="37.7"/></rdf:RDF></x:xmpmeta>'),
        ),
      ],
    ],
  });
  const xmpLocScan = scanImage(xmpLocJpegBytes);
  const xmpLocationCaught = xmpLocScan.findings.some((f) => f.level === "FAIL" && f.code === "XMP_LOCATION");

  const commitReveal = {
    commitment: await objectCommitment(objectSalt),
    object: await objectFor(objectSalt, consentCommentId),
    suffix: await suffixFor(objectSalt, consentCommentId),
    consentCommentId,
  };

  // Parallel LIVE anchored fetches under ONE shared 5s deadline, redirect: "manual" + reader.cancel().
  const pinnedA2uiUrl = validatePinnedHttpsEndpoint(edgeSpec.a2uiDiscoveryUrl);
  const pinnedMarsUrl = validatePinnedHttpsEndpoint(edgeSpec.marsMyceliumSporeUrl);
  const useServiceBinding = hasA2uiServiceBinding(env);
  const a2uiTransport = useServiceBinding ? "cloudflare_service_binding" : "https_fetch";
  const a2uiFetcher = useServiceBinding
    ? (u, init) => env.A2UI_SERVICE.fetch(u, init)
    : (u, init) => fetch(u, init);

  const sharedController = new AbortController();
  const sharedTimer = setTimeout(() => sharedController.abort(), UPSTREAM_TIMEOUT_MS);
  let outboundFetchesPerformed = 0;
  let primaryFailure = null;

  const runParallelFetch = async (url, fetcher) => {
    const res = await fetchPinnedJsonWithSharedDeadline({
      url,
      maxBytes: edgeSpec.maxUpstreamBytes,
      expectedMime: edgeSpec.expectedMime,
      fetcher,
      signal: sharedController.signal,
      redirectMode: edgeSpec.redirectMode,
      onFetchAttempt: () => {
        outboundFetchesPerformed += 1;
      },
    });
    if (!res.ok && res.code !== "UPSTREAM_TIMEOUT") {
      if (!primaryFailure) primaryFailure = res;
      sharedController.abort();
    }
    return res;
  };

  let a2uiFetched;
  let marsFetched;
  try {
    [a2uiFetched, marsFetched] = await Promise.all([
      runParallelFetch(pinnedA2uiUrl, a2uiFetcher),
      runParallelFetch(pinnedMarsUrl, (u, init) => fetch(u, init)),
    ]);
  } finally {
    clearTimeout(sharedTimer);
  }

  const combinedTransport =
    a2uiTransport === "cloudflare_service_binding"
      ? "cloudflare_service_binding+https_fetch"
      : "https_fetch";
  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed, transport: combinedTransport };

  if (!a2uiFetched.ok || !marsFetched.ok) {
    const failed = primaryFailure ?? (!a2uiFetched.ok ? a2uiFetched : marsFetched);
    return errorResponse(failed.status, failed.code, failed.error, fetchedMeta);
  }

  let discoveryJson;
  try {
    discoveryJson = parseJsonWithStrictChecks(a2uiFetched.text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", "Forbidden prototype key detected in A2UI discovery payload", fetchedMeta);
    }
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "A2UI discovery upstream did not return valid JSON", fetchedMeta);
  }

  let sporePacket;
  try {
    sporePacket = parseJsonWithStrictChecks(marsFetched.text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", "Forbidden prototype key detected in MARS mycelium spore packet", fetchedMeta);
    }
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "MARS mycelium spore packet upstream did not return valid JSON", fetchedMeta);
  }

  if (!isPlainJsonObject(discoveryJson) || !isPlainJsonObject(sporePacket)) {
    return errorResponse(502, "UPSTREAM_SCHEMA_INVALID", "A2UI discovery and MARS mycelium spore upstreams must both be JSON objects", fetchedMeta);
  }

  const a2uiPiiErr = inspectBundleForPiiGpsSecrets(discoveryJson);
  const a2uiBoundaryErr =
    inspectA2uiUpstreamTree(discoveryJson, { allowTokenIdentity: true }) ??
    (a2uiPiiErr ? `disallowed ${a2uiPiiErr.category} detected in A2UI discovery payload` : null) ??
    (findParkedTrioViolation(discoveryJson) ? "parked project token detected in A2UI discovery payload" : null);
  if (a2uiBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", a2uiBoundaryErr, fetchedMeta);
  }

  const marsBoundaryErr = inspectMarsWave8ContractTree(
    sporePacket,
    "MARS mycelium spore packet",
    { allowMarsSolIndex: true },
  );
  if (marsBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", marsBoundaryErr, fetchedMeta);
  }

  const a2uiCheck = verifyA2uiDiscoveryManifest(discoveryJson);
  const marsCheck = await verifyMarsMyceliumSporeContract(sporePacket);

  const checks = {
    cleanPngVerified,
    syntheticGpsCaught,
    cleanIccVerified,
    badIccCaught,
    tooSmallCaught,
    trailingDataCaught,
    xmpLocationCaught,
    displaySafeVerified,
    commitRevealSuffixValid: SUFFIX_RE.test(commitReveal.suffix),
    a2uiDiscoveryVerified: a2uiCheck.ok,
    marsMyceliumSporeVerified: marsCheck.ok,
    marsContractDigestVerified: marsCheck.checks.contractDigestVerified,
    marsZeroRuleZeroExemptions: true,
    manualRedirectRefusalEnforced: true,
  };

  if (Object.values(checks).some((v) => v !== true)) {
    return errorResponse(
      422,
      "POW_IMAGE_METADATA_AUDIT_FAILED",
      "Live A2UI discovery, MARS mycelium spore packet, or synthetic image scanner self-test failed verification",
      {
        ...fetchedMeta,
        pilotId,
        checks,
        a2uiChecks: a2uiCheck.checks,
        marsChecks: marsCheck.checks,
      },
    );
  }

  const transports = {
    a2uiDiscovery: {
      url: pinnedA2uiUrl,
      transport: a2uiTransport,
      redirectMode: edgeSpec.redirectMode,
      byteLength: a2uiFetched.byteLength,
      sourceDigest: a2uiFetched.sourceDigest,
    },
    marsMyceliumSpore: {
      url: pinnedMarsUrl,
      transport: "https_fetch",
      redirectMode: edgeSpec.redirectMode,
      byteLength: marsFetched.byteLength,
      sourceDigest: marsFetched.sourceDigest,
      contractDigest: sporePacket.contractDigest,
      contractDigestVerified: true,
    },
  };

  const safeRoster = {
    operator: roster.operator ? displaySafe(roster.operator) : null,
    developer: roster.developer ? displaySafe(roster.developer) : null,
    human: roster.human ? displaySafe(roster.human) : null,
    humansNamedCount: Array.isArray(roster.humansNamed) ? roster.humansNamed.length : 0,
  };

  const attestation = {
    schema: edgeSpec.contract,
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    pilotId,
    status: "VERIFIED_POW_IMAGE_METADATA_AUDIT",
    cleanPngVerified: true,
    cleanPngSha256,
    syntheticGpsCaught: true,
    cleanIccVerified: true,
    badIccCaught: true,
    tooSmallCaught: true,
    trailingDataCaught: true,
    xmpLocationCaught: true,
    callerImageVerified: callerImageAudit !== null,
    callerImageSha256: callerImageAudit ? callerImageAudit.imageSha256 : null,
    commitRevealCommitment: commitReveal.commitment,
    commitRevealObject: commitReveal.object,
    commitRevealSuffix: commitReveal.suffix,
    consentCommentId: commitReveal.consentCommentId,
    rosterOperator: safeRoster.operator,
    rosterDeveloper: safeRoster.developer,
    rosterHuman: safeRoster.human,
    attachmentUrlCount: attachmentUrls.length,
    a2uiDiscoveryUrl: pinnedA2uiUrl,
    a2uiTransport,
    a2uiDiscoveryDigest: a2uiFetched.sourceDigest,
    marsMyceliumUrl: pinnedMarsUrl,
    marsMyceliumSourceDigest: marsFetched.sourceDigest,
    marsMyceliumContractDigest: sporePacket.contractDigest,
    marsMyceliumSeed: sporePacket.seed,
    marsMyceliumSporeCount: sporePacket.sporeCapsules.length,
    simulated: true,
    syntheticOnly: true,
    unpaidOnly: true,
    nonCommercial: true,
    controlsHabitat: false,
    livePayments: false,
    liveWorkOrderDispatched: false,
    grantsAuthority: false,
    zeroPocket: true,
  };
  const powImageAuditDigest = await sha256Hex(canonicalize(attestation));

  return jsonResponse(
    {
      ok: true,
      schema: edgeSpec.contract,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      status: "VERIFIED_POW_IMAGE_METADATA_AUDIT",
      verdict: "VERIFIED_POW_IMAGE_METADATA_AUDIT",
      stopped: false,
      powImageAuditDigest,
      syntheticGpsCaught: true,
      cleanPngVerified: true,
      transport: combinedTransport,
      transports,
      pinnedUpstreams: [pinnedA2uiUrl, pinnedMarsUrl],
      outboundFetchesPerformed,
      pilotId,
      syntheticSelfTest: {
        cleanPngVerified: true,
        cleanPngSha256,
        cleanPngBytes: cleanPngBytes.byteLength,
        syntheticGpsCaught: true,
        cleanIccVerified: true,
        badIccCaught: true,
        tooSmallCaught: true,
        trailingDataCaught: true,
        xmpLocationCaught: true,
      },
      callerImageAudit,
      commitReveal,
      commentAudit: {
        roster: safeRoster,
        attachmentUrls,
        externalImageCount: 0,
        displaySafeVerified: true,
      },
      marsMyceliumSummary: {
        schemaVersion: sporePacket.schemaVersion,
        targetSystem: sporePacket.targetSystem,
        seed: sporePacket.seed,
        tickIndex: sporePacket.tickIndex,
        habitatNodeId: sporePacket.habitatNodeId,
        habitatNodeCount: sporePacket.habitatNodes.length,
        sporeCapsuleCount: sporePacket.sporeCapsules.length,
        contractDigest: sporePacket.contractDigest,
        contractDigestVerified: true,
      },
      a2uiDiscoverySummary: {
        format: discoveryJson.format,
        routeCount: discoveryJson.routes.length,
        readOnlyPublicDiscovery: true,
        anonymousToolCalls: false,
        humanStopRequired: true,
        transport: a2uiTransport,
      },
      checks,
      attestation,
      simulated: true,
      syntheticOnly: true,
      localOnly: true,
      liveExecution: false,
      liveTelemetry: false,
      controlsHabitat: false,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      nonCommercial: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice:
        "SYNTHETIC POW-001 IMAGE METADATA SCANNER & MARS MYCELIUM SPORE AUDIT ONLY - ZERO RULE ZERO EXEMPTIONS, UNPAID, NO HABITAT CONTROL, NO AUTHORITY GRANTED",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Edge W9-16 — MCP_AUTH_WORDING + MARS_NEURA_CALIBRATION + A2UI_DISCOVERY -> POW_001_PILOT

const W9_DEFAULT_WORDING_TEXT =
  "`initialize` and `tools/list` requests work without an API key.\n" +
  "Every `tools/call` requires an operator-issued API key.";

const W9_DEFAULT_SEARCH_RESULT = Object.freeze({
  isError: false,
  content: Object.freeze([
    Object.freeze({
      type: "text",
      text: JSON.stringify({
        listed_humans: 12,
        online_humans: 4,
        matching_humans: 2,
      }),
    }),
  ]),
});

function inspectSearchResultForPii(searchResult) {
  if (!isPlainJsonObject(searchResult)) {
    return { ok: false, code: "INVALID_SEARCH_SUMMARY", error: "searchResult must be a plain JSON object" };
  }
  const outerPii = inspectBundleForPiiGpsSecrets(searchResult);
  if (outerPii) {
    return {
      ok: false,
      code: "PII_IN_SEARCH_SUMMARY_REJECTED",
      error: `Disallowed ${outerPii.category} detected in MCP search summary payload`,
    };
  }
  if (!Object.getOwnPropertyNames(searchResult).every((k) => k === "isError" || k === "content")) {
    return {
      ok: false,
      code: "PII_IN_SEARCH_SUMMARY_REJECTED",
      error: "Unexpected field detected on MCP searchResult (only isError and content are allowed)",
    };
  }
  if (searchResult.isError !== undefined && typeof searchResult.isError !== "boolean") {
    return { ok: false, code: "INVALID_SEARCH_SUMMARY", error: "searchResult.isError must be a boolean" };
  }
  if (searchResult.isError === true) {
    return { ok: false, code: "MCP_SEARCH_RESULT_ERROR", error: "MCP search result reported isError: true" };
  }
  if (!Array.isArray(searchResult.content) || searchResult.content.length === 0 || searchResult.content.length > 16) {
    return {
      ok: false,
      code: "INVALID_SEARCH_SUMMARY",
      error: "searchResult.content must be a non-empty array of 1-16 content blocks",
    };
  }
  for (let i = 0; i < searchResult.content.length; i += 1) {
    const block = searchResult.content[i];
    if (!isPlainJsonObject(block) || typeof block.type !== "string" || block.type.length < 1 || block.type.length > 40) {
      return {
        ok: false,
        code: "INVALID_SEARCH_SUMMARY",
        error: `searchResult.content[${i}] must be a plain block object with valid type`,
      };
    }
    if (!Object.getOwnPropertyNames(block).every((k) => k === "type" || k === "text")) {
      return {
        ok: false,
        code: "PII_IN_SEARCH_SUMMARY_REJECTED",
        error: "Unexpected field detected in MCP search content block (only type and text are allowed)",
      };
    }
    if (block.text !== undefined) {
      if (typeof block.text !== "string" || block.text.length > 2048) {
        return {
          ok: false,
          code: "INVALID_SEARCH_SUMMARY",
          error: `searchResult.content[${i}].text must be a string of at most 2048 characters`,
        };
      }
      if (detectPiiGpsOrSecretInString(block.text)) {
        return {
          ok: false,
          code: "PII_IN_SEARCH_SUMMARY_REJECTED",
          error: "Disallowed PII, GPS, or secret content detected in MCP search result block",
        };
      }
      const trimmed = block.text.trim();
      if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        const floatErr = detectFloatOrUnsafeIntInJson(trimmed);
        if (floatErr) {
          return {
            ok: false,
            code: "FLOAT_OR_EXPONENT_REJECTED",
            error: "Fractional, exponent, or unsafe integer number rejected in MCP search result JSON",
          };
        }
        let parsed;
        try {
          parsed = parseJsonWithStrictChecks(trimmed);
        } catch {
          return {
            ok: false,
            code: "INVALID_SEARCH_SUMMARY",
            error: "Malformed or prototype-polluted JSON in MCP search result block",
          };
        }
        if (!isPlainJsonObject(parsed)) {
          return {
            ok: false,
            code: "INVALID_SEARCH_SUMMARY",
            error: "MCP search result JSON block must be a plain aggregate-count object",
          };
        }
        const parsedPii = inspectBundleForPiiGpsSecrets(parsed);
        if (parsedPii) {
          return {
            ok: false,
            code: "PII_IN_SEARCH_SUMMARY_REJECTED",
            error: `Disallowed ${parsedPii.category} detected in MCP search result JSON`,
          };
        }
        for (const key of Object.getOwnPropertyNames(parsed)) {
          if (!MCP_SEARCH_SAFE_COUNT_FIELDS.includes(key)) {
            return {
              ok: false,
              code: "PII_IN_SEARCH_SUMMARY_REJECTED",
              error: "Only PII-free aggregate count fields (listed_humans, online_humans, matching_humans) are allowed",
            };
          }
          const val = parsed[key];
          if (!Number.isSafeInteger(val) || val < 0) {
            return {
              ok: false,
              code: "INVALID_SEARCH_SUMMARY",
              error: "MCP search aggregate count must be a non-negative safe integer",
            };
          }
        }
      }
    }
  }
  const summary = summarizeSearch(searchResult);
  if (!summary.aggregateCounts || Object.keys(summary.aggregateCounts).length === 0) {
    return {
      ok: false,
      code: "INVALID_SEARCH_SUMMARY",
      error: "MCP search result must yield at least one PII-free aggregate count",
    };
  }
  return { ok: true, summary };
}

async function handleEdgeMcpAuthWordingAndMarsCalibrationParity(request, env) {
  const edgeSpec = WAVE9_EDGES.W9_16;
  const gate = await prepareEdgeGate(request, edgeSpec, {
    maxBodyBytes: edgeSpec.maxBodyBytes,
    allowPassiveMcpCandidateField: true,
    allowWordingTextField: true,
  });
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-MCP-AUTH-CAL-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      baseMeta,
    );
  }

  // 1. Harvested validateEndpoint (HTTPS-only, zero credentials/query/hash, pinned to MEKU public MCP endpoint — NEVER fetched!).
  const rawCandidate = input.mcpCandidate === undefined ? MCP_ENDPOINT : input.mcpCandidate;
  if (typeof rawCandidate !== "string" || rawCandidate.length < 1 || rawCandidate.length > 256) {
    return errorResponse(422, "INVALID_MCP_ENDPOINT", "mcpCandidate must be a valid HTTPS endpoint string", baseMeta);
  }
  let validatedUrl;
  try {
    validatedUrl = validateEndpoint(rawCandidate, { allowLoopback: false });
  } catch (err) {
    return errorResponse(
      422,
      "INVALID_MCP_ENDPOINT",
      err instanceof Error ? err.message : "Invalid MCP endpoint",
      baseMeta,
    );
  }
  const normalizedMcpEndpoint = `${validatedUrl.origin}${validatedUrl.pathname}`;
  if (normalizedMcpEndpoint !== MCP_ENDPOINT) {
    return errorResponse(
      422,
      "INVALID_MCP_ENDPOINT",
      "mcpCandidate must match the pinned public MEKU MCP endpoint origin and path",
      baseMeta,
    );
  }

  // 2. Harvested summarizeSearch with strict PII-free enforcement BEFORE any outbound fetch.
  const rawSearchResult = input.searchResult === undefined ? W9_DEFAULT_SEARCH_RESULT : input.searchResult;
  const searchValidation = inspectSearchResultForPii(rawSearchResult);
  if (!searchValidation.ok) {
    return errorResponse(searchValidation.code === "FLOAT_OR_EXPONENT_REJECTED" ? 422 : 422, searchValidation.code, searchValidation.error, {
      ...baseMeta,
      piiFreeSummaryOnly: false,
    });
  }
  const searchSummary = searchValidation.summary;

  // Deep zero-PII / zero-GPS / zero-secret check across remaining request fields (zero raw echo).
  const remainingInput = {};
  for (const k of Object.getOwnPropertyNames(input)) {
    if (k !== "mcpCandidate" && k !== "searchResult") remainingInput[k] = input[k];
  }
  const requestPiiHit = inspectBundleForPiiGpsSecrets(remainingInput);
  if (requestPiiHit) {
    return errorResponse(
      422,
      "PII_OR_SECRET_LEAK_REJECTED",
      `Disallowed ${requestPiiHit.category} detected in request payload`,
      { ...baseMeta, path: "[redacted]" },
    );
  }

  // 3. Harvested check-public-auth-wording stale MCP auth wording scanner BEFORE any outbound fetch.
  let wordingToScan = W9_DEFAULT_WORDING_TEXT;
  if (input.wordingText !== undefined && input.docLines !== undefined) {
    return errorResponse(
      400,
      "INVALID_PAYLOAD",
      "Provide either wordingText or docLines, not both",
      baseMeta,
    );
  }
  if (input.wordingText !== undefined) {
    if (typeof input.wordingText !== "string" || input.wordingText.trim().length === 0 || input.wordingText.length > 3000) {
      return errorResponse(
        400,
        "INVALID_PAYLOAD",
        "wordingText must be a non-empty string of at most 3000 characters",
        baseMeta,
      );
    }
    wordingToScan = input.wordingText;
  } else if (input.docLines !== undefined) {
    if (!Array.isArray(input.docLines) || input.docLines.length === 0 || input.docLines.length > 32) {
      return errorResponse(
        400,
        "INVALID_PAYLOAD",
        "docLines must be a non-empty array of 1-32 strings",
        baseMeta,
      );
    }
    let totalChars = 0;
    for (let i = 0; i < input.docLines.length; i += 1) {
      if (typeof input.docLines[i] !== "string" || input.docLines[i].length > 500) {
        return errorResponse(
          400,
          "INVALID_PAYLOAD",
          `docLines[${i}] must be a string of at most 500 characters`,
          baseMeta,
        );
      }
      totalChars += input.docLines[i].length;
    }
    if (totalChars > 3000) {
      return errorResponse(400, "INVALID_PAYLOAD", "docLines total length exceeds 3000 characters", baseMeta);
    }
    wordingToScan = input.docLines.join("\n");
  }

  const wordingScan = checkPublicAuthWording(wordingToScan);
  if (!wordingScan.clean) {
    return errorResponse(
      422,
      "STALE_MCP_AUTH_WORDING_DETECTED",
      "Stale or misleading MCP authentication wording detected (initialize/tools/list are keyless; every tools/call requires an API key)",
      {
        ...baseMeta,
        authWordingClean: false,
        findings: wordingScan.problems,
      },
    );
  }

  // Deterministic self-test proving stale wording fails closed and dated history sentence exemption works.
  const staleSelfTest = checkPublicAuthWording(
    "A key is required on every JSON-RPC POST.\ntools/call works without an API key.",
  );
  const historySelfTest = checkPublicAuthWording(
    "At that time MEKU required a key on every JSON-RPC POST. `tools/list` requests work without an API key.",
  );
  const staleWordingSelfTestCaught = !staleSelfTest.clean && staleSelfTest.problems.length >= 2 && historySelfTest.clean;

  // 4. Parallel LIVE anchored fetches under ONE shared 5s deadline, redirect: "manual" + reader.cancel().
  const pinnedMarsUrl = validatePinnedHttpsEndpoint(edgeSpec.marsNeuraCalibrationUrl);
  const pinnedA2uiUrl = validatePinnedHttpsEndpoint(edgeSpec.a2uiDiscoveryUrl);
  const useServiceBinding = hasA2uiServiceBinding(env);
  const a2uiTransport = useServiceBinding ? "cloudflare_service_binding" : "https_fetch";
  const a2uiFetcher = useServiceBinding
    ? (u, init) => env.A2UI_SERVICE.fetch(u, init)
    : (u, init) => fetch(u, init);

  const sharedController = new AbortController();
  const sharedTimer = setTimeout(() => sharedController.abort(), UPSTREAM_TIMEOUT_MS);
  let outboundFetchesPerformed = 0;
  let primaryFailure = null;

  const runParallelFetch = async (url, fetcher) => {
    const res = await fetchPinnedJsonWithSharedDeadline({
      url,
      maxBytes: edgeSpec.maxUpstreamBytes,
      expectedMime: edgeSpec.expectedMime,
      fetcher,
      signal: sharedController.signal,
      redirectMode: edgeSpec.redirectMode,
      onFetchAttempt: () => {
        outboundFetchesPerformed += 1;
      },
    });
    if (!res.ok && res.code !== "UPSTREAM_TIMEOUT") {
      if (!primaryFailure) primaryFailure = res;
      sharedController.abort();
    }
    return res;
  };

  let marsFetched;
  let a2uiFetched;
  try {
    [marsFetched, a2uiFetched] = await Promise.all([
      runParallelFetch(pinnedMarsUrl, (u, init) => fetch(u, init)),
      runParallelFetch(pinnedA2uiUrl, a2uiFetcher),
    ]);
  } finally {
    clearTimeout(sharedTimer);
  }

  const combinedTransport =
    a2uiTransport === "cloudflare_service_binding"
      ? "https_fetch+cloudflare_service_binding"
      : "https_fetch";
  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed, transport: combinedTransport };

  if (!marsFetched.ok || !a2uiFetched.ok) {
    const failed = primaryFailure ?? (!marsFetched.ok ? marsFetched : a2uiFetched);
    return errorResponse(failed.status, failed.code, failed.error, fetchedMeta);
  }

  let neuraBundle;
  try {
    neuraBundle = parseJsonWithStrictChecks(marsFetched.text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", "Forbidden prototype key detected in MARS NEURA calibration bundle", fetchedMeta);
    }
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "MARS NEURA calibration bundle upstream did not return valid JSON", fetchedMeta);
  }

  let discoveryJson;
  try {
    discoveryJson = parseJsonWithStrictChecks(a2uiFetched.text);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED") {
      return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", "Forbidden prototype key detected in A2UI discovery payload", fetchedMeta);
    }
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "A2UI discovery upstream did not return valid JSON", fetchedMeta);
  }

  if (!isPlainJsonObject(neuraBundle) || !isPlainJsonObject(discoveryJson)) {
    return errorResponse(502, "UPSTREAM_SCHEMA_INVALID", "MARS NEURA calibration bundle and A2UI discovery upstreams must both be JSON objects", fetchedMeta);
  }

  // Strictly ZERO Rule Zero exemptions of ANY kind on neura-calibration-bundle.json!
  const marsBoundaryErr = inspectMarsWave8ContractTree(
    neuraBundle,
    "MARS NEURA calibration bundle",
    { allowMarsSolIndex: false },
  );
  if (marsBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", marsBoundaryErr, fetchedMeta);
  }

  const a2uiPiiErr = inspectBundleForPiiGpsSecrets(discoveryJson);
  const a2uiBoundaryErr =
    inspectA2uiUpstreamTree(discoveryJson, { allowTokenIdentity: true }) ??
    (a2uiPiiErr ? `disallowed ${a2uiPiiErr.category} detected in A2UI discovery payload` : null) ??
    (findParkedTrioViolation(discoveryJson) ? "parked project token detected in A2UI discovery payload" : null);
  if (a2uiBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", a2uiBoundaryErr, fetchedMeta);
  }

  const marsCheck = await verifyMarsNeuraCalibrationContract(neuraBundle);
  const a2uiCheck = verifyA2uiDiscoveryManifest(discoveryJson);

  // Also scan upstream A2UI discovery text descriptions for stale MCP auth wording!
  const upstreamDiscoveryLines = [];
  if (typeof discoveryJson.status?.claims === "string") upstreamDiscoveryLines.push(discoveryJson.status.claims);
  if (typeof discoveryJson.notice === "string") upstreamDiscoveryLines.push(discoveryJson.notice);
  if (Array.isArray(discoveryJson.routes)) {
    for (const r of discoveryJson.routes) {
      if (typeof r?.description === "string") upstreamDiscoveryLines.push(r.description);
    }
  }
  const upstreamWordingScan = checkPublicAuthWording(upstreamDiscoveryLines.join("\n"));
  if (!upstreamWordingScan.clean) {
    return errorResponse(
      422,
      "STALE_MCP_AUTH_WORDING_DETECTED",
      "Upstream A2UI discovery manifest contained stale or misleading MCP authentication wording",
      {
        ...fetchedMeta,
        authWordingClean: false,
        findings: upstreamWordingScan.problems,
      },
    );
  }

  const checks = {
    authWordingClean: wordingScan.clean && upstreamWordingScan.clean,
    staleWordingSelfTestCaught,
    endpointValidatedHttpsNoCredsQueryHash: true,
    piiFreeSummaryOnly: true,
    marsNeuraCalibrationVerified: marsCheck.ok,
    marsContractDigestVerified: marsCheck.checks.contractDigestVerified,
    marsFieldCertifiedFalse: marsCheck.checks.fieldCertifiedFalse,
    marsZeroRuleZeroExemptions: true,
    a2uiDiscoveryVerified: a2uiCheck.ok,
    manualRedirectRefusalEnforced: true,
  };

  if (Object.values(checks).some((v) => v !== true)) {
    return errorResponse(
      422,
      "MCP_AUTH_MARS_CALIBRATION_FAILED",
      "MARS NEURA calibration bundle or A2UI discovery manifest failed contract verification",
      {
        ...fetchedMeta,
        pilotId,
        checks,
        marsChecks: marsCheck.checks,
        a2uiChecks: a2uiCheck.checks,
      },
    );
  }

  const transports = {
    marsNeuraCalibration: {
      url: pinnedMarsUrl,
      transport: "https_fetch",
      redirectMode: edgeSpec.redirectMode,
      byteLength: marsFetched.byteLength,
      sourceDigest: marsFetched.sourceDigest,
      contractDigest: neuraBundle.contractDigest,
      contractDigestVerified: true,
    },
    a2uiDiscovery: {
      url: pinnedA2uiUrl,
      transport: a2uiTransport,
      redirectMode: edgeSpec.redirectMode,
      byteLength: a2uiFetched.byteLength,
      sourceDigest: a2uiFetched.sourceDigest,
    },
  };

  const wordingDigest = await sha256Hex(wordingToScan);
  const searchSummaryDigest = await sha256Hex(canonicalize(searchSummary));
  const attestation = {
    schema: edgeSpec.contract,
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    pilotId,
    status: "VERIFIED_MCP_AUTH_WORDING_MARS_CALIBRATION",
    authWordingClean: true,
    wordingDigest,
    wordingLineCount: wordingScan.lineCount,
    validatedMcpEndpoint: normalizedMcpEndpoint,
    piiFreeSummaryOnly: true,
    searchSummaryDigest,
    marsNeuraUrl: pinnedMarsUrl,
    marsNeuraSourceDigest: marsFetched.sourceDigest,
    marsNeuraContractDigest: neuraBundle.contractDigest,
    marsNeuraSeed: neuraBundle.seed,
    marsNeuraFieldCertified: false,
    marsNeuraTotalMissingBands: neuraBundle.climateAuditSummary.totalMissingBands,
    marsNeuraSensorChannelCount: neuraBundle.sensorChannels.length,
    marsNeuraAssumptionCount: neuraBundle.rankedAssumptions.length,
    a2uiDiscoveryUrl: pinnedA2uiUrl,
    a2uiTransport,
    a2uiDiscoveryDigest: a2uiFetched.sourceDigest,
    simulated: true,
    syntheticOnly: true,
    unpaidOnly: true,
    nonCommercial: true,
    controlsHabitat: false,
    livePayments: false,
    liveWorkOrderDispatched: false,
    grantsAuthority: false,
    zeroPocket: true,
  };
  const mcpAuthMarsCalibrationDigest = await sha256Hex(canonicalize(attestation));

  return jsonResponse(
    {
      ok: true,
      schema: edgeSpec.contract,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      status: "VERIFIED_MCP_AUTH_WORDING_MARS_CALIBRATION",
      verdict: "VERIFIED_MCP_AUTH_WORDING_MARS_CALIBRATION",
      stopped: false,
      mcpAuthMarsCalibrationDigest,
      authWordingClean: true,
      piiFreeSummaryOnly: true,
      fieldCertified: false,
      transport: combinedTransport,
      transports,
      pinnedUpstreams: [pinnedMarsUrl, pinnedA2uiUrl],
      outboundFetchesPerformed,
      pilotId,
      authWordingAudit: {
        clean: true,
        lineCount: wordingScan.lineCount,
        wordingDigest,
        staleWordingSelfTestCaught: true,
        upstreamDiscoveryWordingClean: true,
      },
      validatedMcpEndpoint: normalizedMcpEndpoint,
      searchSummary,
      marsNeuraSummary: {
        schemaVersion: neuraBundle.schemaVersion,
        targetSystem: neuraBundle.targetSystem,
        seed: neuraBundle.seed,
        fieldCertified: false,
        zonesCovered: [...neuraBundle.climateAuditSummary.zonesCovered],
        zonesWithMissingBands: neuraBundle.climateAuditSummary.zonesWithMissingBands,
        totalMissingBands: neuraBundle.climateAuditSummary.totalMissingBands,
        sensorChannelCount: neuraBundle.sensorChannels.length,
        siUnitsCovered: [...neuraBundle.siUnitsCovered],
        assumptionCount: neuraBundle.rankedAssumptions.length,
        contractDigest: neuraBundle.contractDigest,
        contractDigestVerified: true,
      },
      a2uiDiscoverySummary: {
        format: discoveryJson.format,
        routeCount: discoveryJson.routes.length,
        readOnlyPublicDiscovery: true,
        anonymousToolCalls: false,
        humanStopRequired: true,
        transport: a2uiTransport,
      },
      checks,
      attestation,
      simulated: true,
      syntheticOnly: true,
      localOnly: true,
      liveExecution: false,
      liveTelemetry: false,
      controlsHabitat: false,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      nonCommercial: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice:
        "PUBLIC MCP AUTH WORDING & SYNTHETIC MARS NEURA CALIBRATION PARITY ONLY - ZERO RULE ZERO EXEMPTIONS, FIELD CERTIFIED FALSE, UNPAID, NO AUTHORITY GRANTED",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Wave 10 Edges (W10-15 & W10-16):
//   - W10-15: POW_PNG_SCRUBBER + MARS_BLACKOUT_REPLAY + A2UI_DISCOVERY -> POW_001_PILOT
//             (ports clean-image-core.mjs ByteBuffer, pngEssentialChunks, bounded
//              DecompressionStream("deflate") pngPixelDataComplete, makePngChunk, withPngChunks,
//              withJpegSegments, testExifTiff, testPngMetadata, testJpegMetadata + JPEG scrubber,
//              live mars.meku.farm/contract/blackout-replay-packet.json & A2UI_SERVICE discovery)
//   - W10-16: MCP_SEARCH_TREE + POW_EXPORT_GUARD + MARS_HUMAN_INTENT + A2UI_HEALTHZ -> POW_001_PILOT
//             (ports mcp-search-only-verify.mjs assertSafeJsonTree, isBearerChallenge,
//              isJsonContentType, isWellFormedString, REQUIRED_SEARCH_KEYS, ALLOWED_SEARCH_KEYS,
//              DENIED_TOOL_MESSAGES + tools/pow/export.mjs EXPORTER_VERSION, COMMENT_LINK,
//              allowedAssetHost, GITHUB_ASSET_BUCKETS, parseIssueUrl, live
//              mars.meku.farm/contract/human-intent-recommendation-packet.json & A2UI_SERVICE healthz)

/**
 * Uint8Array with the exact Buffer methods used by MEKU's proof-of-work image scanner
 * (ported cleanly from tools/pow/clean-image-core.mjs, zero Node builtins).
 */
export class ByteBuffer extends Uint8Array {
  static from(value, encoding) {
    if (typeof value === "string") {
      if (encoding === "latin1" || encoding === "binary") {
        const out = new ByteBuffer(value.length);
        for (let i = 0; i < value.length; i += 1) out[i] = value.charCodeAt(i) & 0xff;
        return out;
      }
      if (encoding !== undefined && encoding !== "utf8" && encoding !== "utf-8") {
        throw new TypeError(`unsupported encoding ${encoding}`);
      }
      const bytes = UTF8_ENCODER.encode(value);
      return new ByteBuffer(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    }
    if (value instanceof ArrayBuffer) return new ByteBuffer(value.slice(0));
    if (ArrayBuffer.isView(value)) {
      const out = new ByteBuffer(value.byteLength);
      out.set(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
      return out;
    }
    if (Array.isArray(value)) {
      const out = new ByteBuffer(value.length);
      for (let i = 0; i < value.length; i += 1) out[i] = value[i];
      return out;
    }
    throw new TypeError("ByteBuffer.from needs a string, an array or bytes");
  }

  static isBuffer(value) {
    return value instanceof ByteBuffer;
  }

  static concat(list) {
    if (!Array.isArray(list)) throw new TypeError("ByteBuffer.concat needs an array of byte views");
    let total = 0;
    for (const part of list) total += part.length;
    const out = new ByteBuffer(total);
    let at = 0;
    for (const part of list) {
      out.set(part, at);
      at += part.length;
    }
    return out;
  }

  readUInt16BE(offset) {
    return bytesDataView(this).getUint16(offset, false);
  }

  readUInt16LE(offset) {
    return bytesDataView(this).getUint16(offset, true);
  }

  readUInt32BE(offset) {
    return bytesDataView(this).getUint32(offset, false);
  }

  readUInt32LE(offset) {
    return bytesDataView(this).getUint32(offset, true);
  }

  toString(encoding = "utf8", start, end) {
    const length = this.length;
    const from = start === undefined || start < 0 ? 0 : Math.trunc(start);
    const to = end === undefined || end > length ? length : Math.trunc(end);
    if (from >= length || to <= from) return "";
    const part = this.subarray(from, to);
    if (encoding === "latin1" || encoding === "binary") {
      let text = "";
      for (let i = 0; i < part.length; i += 8192) {
        text += String.fromCharCode.apply(null, part.subarray(i, i + 8192));
      }
      return text;
    }
    if (encoding === "utf8" || encoding === "utf-8") {
      return new TextDecoder("utf-8").decode(part);
    }
    throw new TypeError(`unsupported encoding ${encoding}`);
  }

  equals(other) {
    if (!(other instanceof Uint8Array) || other.length !== this.length) return false;
    for (let i = 0; i < this.length; i += 1) {
      if (this[i] !== other[i]) return false;
    }
    return true;
  }

  indexOf(needle, from = 0) {
    if (typeof needle === "number") return Uint8Array.prototype.indexOf.call(this, needle, from);
    if (!(needle instanceof Uint8Array)) throw new TypeError("indexOf needs a byte or bytes");
    if (from < 0) throw new RangeError("a negative offset is not supported");
    const start = Math.trunc(from) || 0;
    if (needle.length === 0) return Math.min(start, this.length);
    outer: for (let i = start; i + needle.length <= this.length; i += 1) {
      for (let j = 0; j < needle.length; j += 1) {
        if (this[i + j] !== needle[j]) continue outer;
      }
      return i;
    }
    return -1;
  }

  includes(needle, from = 0) {
    return this.indexOf(needle, from) !== -1;
  }
}

function joinByteParts(parts) {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

function readPngChunksBounded(bytes, maxChunks = MAX_W10_PNG_CHUNKS) {
  if (!isPng(bytes)) throw new Error("not a PNG file");
  const view = bytesDataView(bytes);
  const chunks = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    if (chunks.length >= maxChunks) throw new Error("PNG exceeds maximum chunk count");
    const length = view.getUint32(offset);
    const end = offset + 12 + length;
    if (length > 0x7fffffff || end > bytes.length) throw new Error("a chunk runs past the end of the file");
    const type = shortLatin1(bytes.subarray(offset + 4, offset + 8));
    const crcOk = crc32(bytes.subarray(offset + 4, end - 4)) === view.getUint32(end - 4);
    chunks.push({ type, start: offset, end, data: bytes.subarray(offset + 8, end - 4), crcOk });
    offset = end;
    if (type === "IEND") return { chunks, trailing: bytes.length - offset };
  }
  throw new Error("the file has no IEND chunk");
}

/** One PNG chunk with its length and CRC (exact parity with tools/pow/clean-image-core.mjs). */
export function makePngChunk(type, data) {
  if (typeof type !== "string" || type.length !== 4) {
    throw new Error("PNG chunk type must be 4 ASCII characters");
  }
  const payload = data instanceof Uint8Array ? data : new Uint8Array(data);
  const out = new Uint8Array(12 + payload.length);
  const view = bytesDataView(out);
  view.setUint32(0, payload.length);
  for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
  out.set(payload, 8);
  view.setUint32(8 + payload.length, crc32(out.subarray(4, 8 + payload.length)));
  return out;
}

/** The PNG with the given chunks inserted just before IEND. */
export function withPngChunks(png, extra) {
  const { chunks } = readPngChunksBounded(png, MAX_W10_PNG_CHUNKS);
  const iend = chunks[chunks.length - 1];
  const parts = [png.subarray(0, iend.start), ...extra, png.subarray(iend.start, iend.end)];
  return joinByteParts(parts);
}

/** The JPEG with the given [marker, payload] segments inserted just after its start marker. */
export function withJpegSegments(jpeg, segments) {
  if (!isJpeg(jpeg)) throw new Error("not a JPEG file");
  const parts = [jpeg.subarray(0, 2)];
  for (const [marker, rawPayload] of segments) {
    const payload = rawPayload instanceof Uint8Array ? rawPayload : new Uint8Array(rawPayload);
    if (payload.length + 2 > 0xffff) throw new Error("JPEG segment exceeds 65535 bytes");
    const head = new Uint8Array([0xff, marker & 0xff, (payload.length + 2) >> 8, (payload.length + 2) & 0xff]);
    parts.push(head, payload);
  }
  parts.push(jpeg.subarray(2));
  return joinByteParts(parts);
}

/** A TIFF block, as EXIF holds it, whose first directory points at GPS data (clean-image-core.mjs parity). */
export function testExifTiff() {
  const t = new Uint8Array(32);
  const v = bytesDataView(t);
  t.set(asciiBytes("II*\0"), 0);
  v.setUint32(4, 8, true);
  v.setUint16(8, 1, true);
  v.setUint16(10, 0x8825, true);
  v.setUint16(12, 4, true);
  v.setUint32(14, 1, true);
  v.setUint32(18, 26, true);
  v.setUint32(22, 0, true);
  v.setUint16(26, 0, true);
  return t;
}

/** An XMP packet naming a place and an editing program (clean-image-core.mjs parity). */
export const TEST_XMP =
  '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
  '<rdf:Description rdf:about="" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/" xmlns:xmp="http://ns.adobe.com/xap/1.0/">' +
  "<photoshop:City>Testville</photoshop:City><xmp:CreatorTool>Test editor</xmp:CreatorTool>" +
  "</rdf:Description></rdf:RDF></x:xmpmeta>";

/** PNG chunks like a phone's: EXIF with GPS, XMP, a text note and a time stamp. */
export function testPngMetadata() {
  return [
    makePngChunk("eXIf", testExifTiff()),
    makePngChunk("iTXt", joinByteParts([asciiBytes("XML:com.adobe.xmp\0\0\0\0\0"), UTF8_ENCODER.encode(TEST_XMP)])),
    makePngChunk("tEXt", asciiBytes("Software\0Test editor")),
    makePngChunk("tIME", new Uint8Array([0x07, 0xea, 11, 28, 7, 0, 0])),
  ];
}

/** JPEG segments like an edited photo's: EXIF with GPS, Photoshop data, XMP and a comment. */
export function testJpegMetadata() {
  const iptcCaption = joinByteParts([new Uint8Array([0x1c, 0x02, 0x78, 0x00, 0x04]), asciiBytes("test")]);
  const resource = joinByteParts([
    asciiBytes("8BIM"),
    new Uint8Array([0x04, 0x04, 0, 0, 0, 0, 0, iptcCaption.length]),
    iptcCaption,
    new Uint8Array(iptcCaption.length % 2),
  ]);
  return [
    [0xe1, joinByteParts([asciiBytes("Exif\0\0"), testExifTiff()])],
    [0xed, joinByteParts([asciiBytes("Photoshop 3.0\0"), resource])],
    [0xe1, joinByteParts([asciiBytes("http://ns.adobe.com/xap/1.0/\0"), UTF8_ENCODER.encode(TEST_XMP)])],
    [0xfe, asciiBytes("Test comment")],
  ];
}

/**
 * Keeps ONLY IHDR, PLTE, tRNS, IDAT, and IEND (zero metadata chunks, zero trailing bytes).
 * Enforces bounded byte size, bounded chunk count, valid CRCs, and empty IEND.
 */
export function pngEssentialChunks(
  bytes,
  { maxBytes = MAX_W10_IMAGE_DECODED_BYTES, maxChunks = MAX_W10_PNG_CHUNKS } = {},
) {
  if (!(bytes instanceof Uint8Array)) throw new Error("not a PNG file");
  if (bytes.byteLength > maxBytes) throw new Error(`PNG exceeds ${maxBytes} byte limit`);
  const { chunks } = readPngChunksBounded(bytes, maxChunks);
  if (
    chunks[0].type !== "IHDR" ||
    chunks[0].data.length !== 13 ||
    chunks.filter((c) => c.type === "IHDR").length !== 1
  ) {
    throw new Error("the PNG does not start with exactly one header");
  }
  if (!chunks.some((c) => c.type === "IDAT")) {
    throw new Error("the PNG holds no pixel data");
  }
  const iend = chunks[chunks.length - 1];
  if (iend.type !== "IEND" || iend.data.length !== 0) {
    throw new Error("the PNG IEND chunk is invalid or non-empty");
  }
  const kept = chunks.filter((c) => PNG_PIXEL_CHUNKS.has(c.type));
  if (kept.some((c) => !c.crcOk)) {
    throw new Error("a pixel chunk of the PNG is damaged");
  }
  let total = 8;
  for (const c of kept) total += c.end - c.start;
  const out = new Uint8Array(total);
  out.set(PNG_SIGNATURE_BYTES, 0);
  let at = 8;
  for (const c of kept) {
    out.set(bytes.subarray(c.start, c.end), at);
    at += c.end - c.start;
  }
  return out;
}

const PNG_COLOUR_SPEC = Object.freeze({
  0: Object.freeze({ channels: 1, depths: Object.freeze([1, 2, 4, 8, 16]) }),
  2: Object.freeze({ channels: 3, depths: Object.freeze([8, 16]) }),
  3: Object.freeze({ channels: 1, depths: Object.freeze([1, 2, 4, 8]) }),
  4: Object.freeze({ channels: 2, depths: Object.freeze([8, 16]) }),
  6: Object.freeze({ channels: 4, depths: Object.freeze([8, 16]) }),
});

/**
 * Verifies PNG IDAT pixel stream inflates cleanly via DecompressionStream("deflate") to the exact
 * scanline byte length promised by IHDR, with strict input size, chunk count, and zip-bomb output
 * byte bounds plus immediate reader.cancel() on overflow (works identically on Node 20/22 & workerd).
 */
export async function pngPixelDataComplete(
  bytes,
  {
    maxBytes = MAX_W10_IMAGE_DECODED_BYTES,
    maxChunks = MAX_W10_PNG_CHUNKS,
    maxInflatedBytes = MAX_W10_PNG_INFLATED_BYTES,
  } = {},
) {
  if (typeof DecompressionStream !== "function") return null;
  if (!(bytes instanceof Uint8Array) || bytes.byteLength > maxBytes) return false;
  let parsed;
  try {
    parsed = readPngChunksBounded(bytes, maxChunks);
  } catch {
    return false;
  }
  const { chunks } = parsed;
  if (
    chunks.length < 3 ||
    chunks[0].type !== "IHDR" ||
    chunks[0].data.length !== 13 ||
    chunks.filter((c) => c.type === "IHDR").length !== 1
  ) {
    return false;
  }
  const iend = chunks[chunks.length - 1];
  if (iend.type !== "IEND" || iend.data.length !== 0 || !iend.crcOk || !chunks[0].crcOk) {
    return false;
  }
  const idatChunks = chunks.filter((c) => c.type === "IDAT");
  if (idatChunks.length === 0 || idatChunks.some((c) => !c.crcOk)) return false;

  const ihdr = chunks[0].data;
  const view = bytesDataView(ihdr);
  const width = view.getUint32(0, false);
  const height = view.getUint32(4, false);
  const depth = ihdr[8];
  const colour = ihdr[9];
  const compression = ihdr[10];
  const filter = ihdr[11];
  const interlace = ihdr[12];
  const spec = PNG_COLOUR_SPEC[colour];
  if (
    !spec ||
    !spec.depths.includes(depth) ||
    width < 1 ||
    height < 1 ||
    width > 0x7fffffff ||
    height > 0x7fffffff ||
    compression !== 0 ||
    filter !== 0 ||
    interlace !== 0
  ) {
    return false;
  }
  const rowBytes = 1 + Math.ceil((width * spec.channels * depth) / 8);
  const expected = height * rowBytes;
  if (!Number.isSafeInteger(expected) || expected < 2 || expected > maxInflatedBytes) {
    return false;
  }
  const idat = joinByteParts(idatChunks.map((c) => c.data));
  if (idat.byteLength === 0) return false;

  // Feed IDAT in small 256-byte slices so a crafted zip-bomb cannot expand megabytes in one pull.
  let offset = 0;
  const SLICE_BYTES = 256;
  const source = new ReadableStream({
    pull(controller) {
      if (offset >= idat.byteLength) {
        controller.close();
        return;
      }
      const nextEnd = Math.min(offset + SLICE_BYTES, idat.byteLength);
      controller.enqueue(idat.subarray(offset, nextEnd));
      offset = nextEnd;
    },
  });

  const reader = source.pipeThrough(new DecompressionStream("deflate")).getReader();
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > expected || total > maxInflatedBytes) {
        try {
          await reader.cancel();
        } catch {
          // Ignore cancel error on early zip-bomb abort.
        }
        return false;
      }
    }
    return total === expected;
  } catch {
    try {
      await reader.cancel();
    } catch {
      // Ignore cancel error after inflate failure.
    }
    return false;
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Ignore release failure.
    }
  }
}

const MAX_W10_JPEG_PIXELS = 4194304;

/**
 * Strips ALL JPEG APPn (0xE0..0xEF) and COM (0xFE) metadata segments plus trailing bytes after EOI,
 * keeping only structural frame/table/scan segments (SOI, SOF, DHT, DQT, DAC, DRI, SOS+scan, EOI).
 */
export function scrubJpegSegments(
  bytes,
  { maxBytes = MAX_W10_IMAGE_DECODED_BYTES, maxSegments = MAX_W10_JPEG_SEGMENTS } = {},
) {
  if (!(bytes instanceof Uint8Array) || !isJpeg(bytes)) throw new Error("not a JPEG file");
  if (bytes.byteLength > maxBytes) throw new Error(`JPEG exceeds ${maxBytes} byte limit`);
  const parts = [bytes.subarray(0, 2)];
  let offset = 2;
  let segments = 0;
  let sawSof = false;
  let sofWidth = 0;
  let sofHeight = 0;
  let sawSos = false;
  let ended = false;
  while (offset + 2 <= bytes.length) {
    if (bytes[offset] !== 0xff) throw new Error("invalid JPEG marker alignment");
    let markerPos = offset + 1;
    while (markerPos < bytes.length && bytes[markerPos] === 0xff) markerPos += 1;
    if (markerPos >= bytes.length) throw new Error("truncated JPEG marker");
    const marker = bytes[markerPos];
    if (marker === 0x00) throw new Error("unexpected stuffed byte outside JPEG scan");
    if (marker === 0xd9) {
      parts.push(new Uint8Array([0xff, 0xd9]));
      ended = true;
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(new Uint8Array([0xff, marker]));
      offset = markerPos + 1;
      continue;
    }
    segments += 1;
    if (segments > maxSegments) throw new Error("JPEG exceeds maximum segment count");
    const lenPos = markerPos + 1;
    if (lenPos + 2 > bytes.length) throw new Error("truncated JPEG segment length");
    const length = (bytes[lenPos] << 8) | bytes[lenPos + 1];
    if (length < 2 || lenPos + length > bytes.length) throw new Error("JPEG segment runs past end of file");
    if (marker === 0xdd && length !== 4) throw new Error("invalid JPEG DRI segment length");
    const segEnd = lenPos + length;
    const isMetaSegment = (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe;
    if (JPEG_SOF_MARKERS.has(marker)) {
      const seg = bytes.subarray(lenPos + 2, segEnd);
      if (seg.length < 5) throw new Error("invalid JPEG SOF segment length");
      const height = (seg[1] << 8) | seg[2];
      const width = (seg[3] << 8) | seg[4];
      if (width < 1 || height < 1) throw new Error("JPEG SOF dimensions must be positive");
      if (width * height > MAX_W10_JPEG_PIXELS) throw new Error("JPEG SOF pixel count exceeds safe limit");
      sawSof = true;
      sofWidth = width;
      sofHeight = height;
    }
    if (marker === 0xda) {
      sawSos = true;
      let i = segEnd;
      while (
        i + 1 < bytes.length &&
        !(bytes[i] === 0xff && bytes[i + 1] !== 0x00 && !(bytes[i + 1] >= 0xd0 && bytes[i + 1] <= 0xd7))
      ) {
        i += 1;
      }
      if (i + 1 >= bytes.length) throw new Error("truncated JPEG entropy scan");
      parts.push(bytes.subarray(markerPos - 1, i));
      offset = i;
      continue;
    }
    if (!isMetaSegment) {
      parts.push(bytes.subarray(markerPos - 1, segEnd));
    }
    offset = segEnd;
  }
  if (!ended || !sawSof || !sawSos || sofWidth < 1 || sofHeight < 1) {
    throw new Error("incomplete JPEG image structure");
  }
  return joinByteParts(parts);
}

// ---------------------------------------------------------------------------
// Ported MCP Search-Only JSON Tree & PoW Export Host Guards
// (examples/shared/mcp-search-only-verify.mjs & tools/pow/export.mjs)

export const REQUIRED_SEARCH_KEYS = Object.freeze([
  "listed_humans",
  "online_humans",
  "matching_humans",
  "matched_skills",
  "countries",
  "note",
]);

export const ALLOWED_SEARCH_KEYS = Object.freeze(
  new Set([...REQUIRED_SEARCH_KEYS, "counts_complete", "scanned_profile_limit"]),
);

export const DENIED_TOOL_MESSAGES = Object.freeze(
  new Set([
    "This API key permits aggregate human search only.",
    "This read-only key permits only meku_search_humans through MCP.",
  ]),
);

const MCP_AGGREGATE_SEARCH_NOTE =
  "Aggregate availability only. Individual humans are never identified, and every human consents before any mission.";

export const EXPORTER_VERSION = "meku.pow-export/2";

export const COMMENT_LINK =
  /^https:\/\/github\.com\/([A-Za-z0-9-]{1,39})\/(?!\.{1,2}\/)([A-Za-z0-9._-]{1,100})\/(?:issues|pull)\/\d{1,9}#issuecomment-(\d{1,15})$/;

export const GITHUB_ASSET_BUCKETS = Object.freeze(
  new Set(["github-production-user-asset-6210df.s3.amazonaws.com"]),
);

const POW_LEDGER_URL_RE =
  /^https:\/\/github\.com\/([A-Za-z0-9-]{1,39})\/(?!\.{1,2}\/)([A-Za-z0-9._-]{1,100})\/issues\/[1-9]\d{0,8}$/;
const GITHUB_USERCONTENT_HOST_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.githubusercontent\.com$/;
const RAW_DOT_SEGMENT_RE = /(?:^|\/)(?:\.|%2e){1,2}(?:\/|$)/i;
const RAW_ENCODED_TRAVERSAL_RE = /%2e|%25|%2f|%5c|\\/i;

/** Strict UTF-16 well-formedness check rejecting unpaired high or low surrogates. */
export function isWellFormedString(value) {
  if (typeof value !== "string") return false;
  if (typeof value.isWellFormed === "function") return value.isWellFormed();
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) i += 1;
      else return false;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return false;
    }
  }
  return true;
}

/** Strict application/json Content-Type media-type matcher (strips ; parameters). */
export function isJsonContentType(header) {
  if (typeof header !== "string") return false;
  const semi = header.indexOf(";");
  const mediaType = (semi === -1 ? header : header.slice(0, semi)).trim().toLowerCase();
  return mediaType === "application/json";
}

/** Strict WWW-Authenticate Bearer scheme matcher (rejects spoofed prefixes like BearerEvil). */
export function isBearerChallenge(header) {
  if (typeof header !== "string") return false;
  const trimmed = header.trim().toLowerCase();
  return trimmed === "bearer" || trimmed.startsWith("bearer ") || trimmed.startsWith("bearer\t");
}

function makeTreeFailure(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

const MAX_SAFE_JSON_TREE_NODES = 4096;

/**
 * Bounded JSON tree safety assertion (examples/shared/mcp-search-only-verify.mjs parity + hardened):
 * enforces depth <= maxDepth (16), node budget <= 4096, plain objects only, prototype-pollution key
 * refusal (including NFKD/NFKC/invisible-stripped keys), unpaired surrogate refusal, and control/bidi
 * character refusal on all string keys and values.
 */
export function assertSafeJsonTree(value, depth = 0, options = {}) {
  const maxDepth = options.maxDepth ?? MAX_JSON_DEPTH;
  const maxNodes = options.maxNodes ?? MAX_SAFE_JSON_TREE_NODES;
  const state = options._state ?? { visited: 0 };
  if (depth > maxDepth) throw makeTreeFailure("json-depth-exceeded");
  state.visited += 1;
  if (state.visited > maxNodes) throw makeTreeFailure("json-node-limit-exceeded");
  if (value === null || typeof value === "boolean") return;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw makeTreeFailure("unsafe-json-number");
    return;
  }
  if (typeof value === "string") {
    if (!isWellFormedString(value)) throw makeTreeFailure("unpaired-surrogate-rejected");
    if (UNSAFE_TEXT_RE.test(value)) throw makeTreeFailure("unsafe-control-char-rejected");
    return;
  }
  if (typeof value !== "object") throw makeTreeFailure("unsafe-json-type");
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      assertSafeJsonTree(value[i], depth + 1, { maxDepth, maxNodes, _state: state });
    }
    return;
  }
  if (!isPlainJsonObject(value)) throw makeTreeFailure("unsafe-json-object");
  for (const key of Object.getOwnPropertyNames(value)) {
    if (!isWellFormedString(key)) throw makeTreeFailure("unpaired-surrogate-rejected");
    if (UNSAFE_TEXT_RE.test(key)) throw makeTreeFailure("unsafe-control-char-rejected");
    if (isPrototypeKey(key)) throw makeTreeFailure("unsafe-json-keys");
    assertSafeJsonTree(value[key], depth + 1, { maxDepth, maxNodes, _state: state });
  }
}

export function verifyAggregateSearchPayload(data) {
  try {
    assertSafeJsonTree(data);
  } catch (err) {
    return { ok: false, code: err?.code ?? "unsafe-json-tree" };
  }
  if (
    !isPlainJsonObject(data) ||
    !REQUIRED_SEARCH_KEYS.every((k) => Object.hasOwn(data, k)) ||
    !Object.getOwnPropertyNames(data).every((k) => ALLOWED_SEARCH_KEYS.has(k))
  ) {
    return { ok: false, code: "private-or-unexpected-search-fields" };
  }
  for (const name of ["listed_humans", "online_humans", "matching_humans"]) {
    if (!Number.isInteger(data[name]) || data[name] < 0 || data[name] > 500) {
      return { ok: false, code: "invalid-aggregate-counts" };
    }
  }
  if (data.matching_humans > data.online_humans || data.online_humans > data.listed_humans) {
    return { ok: false, code: "inconsistent-aggregate-counts" };
  }
  if (Object.hasOwn(data, "counts_complete") && typeof data.counts_complete !== "boolean") {
    return { ok: false, code: "invalid-aggregate-counts" };
  }
  if (Object.hasOwn(data, "scanned_profile_limit")) {
    if (
      !Number.isInteger(data.scanned_profile_limit) ||
      data.scanned_profile_limit < 1 ||
      data.scanned_profile_limit > 500 ||
      data.listed_humans > data.scanned_profile_limit
    ) {
      return { ok: false, code: "invalid-aggregate-counts" };
    }
  }
  if (!Array.isArray(data.matched_skills) || data.matched_skills.length !== 0) {
    return { ok: false, code: "unexpected-skill-data" };
  }
  if (
    !Array.isArray(data.countries) ||
    data.countries.length > data.online_humans ||
    new Set(data.countries).size !== data.countries.length
  ) {
    return { ok: false, code: "invalid-countries" };
  }
  for (const c of data.countries) {
    if (
      typeof c !== "string" ||
      c.trim().length === 0 ||
      c.length > 80 ||
      !isWellFormedString(c) ||
      UNSAFE_TEXT_RE.test(c) ||
      /[@:/\\]|meku_|sb_/i.test(c)
    ) {
      return { ok: false, code: "unexpected-country-data" };
    }
  }
  if (data.note !== MCP_AGGREGATE_SEARCH_NOTE) {
    return { ok: false, code: "unexpected-search-note" };
  }
  return {
    ok: true,
    counts: {
      listed_humans: data.listed_humans,
      online_humans: data.online_humans,
      matching_humans: data.matching_humans,
    },
  };
}

/** Exact GitHub attachment host allowlist (ported from tools/pow/export.mjs, hardened against empty labels). */
export function allowedAssetHost(host) {
  if (typeof host !== "string" || host.length === 0 || host.length > 253) return false;
  if (host === "github.com") return true;
  if (GITHUB_ASSET_BUCKETS.has(host)) return true;
  return GITHUB_USERCONTENT_HOST_RE.test(host);
}

function extractRawUrlPathBeforeQueryOrHash(rawUrl) {
  const schemeEnd = rawUrl.indexOf("://");
  if (schemeEnd === -1) return "";
  const rest = rawUrl.slice(schemeEnd + 3);
  const slashIdx = rest.indexOf("/");
  if (slashIdx === -1) return "";
  const afterHost = rest.slice(slashIdx);
  const qIdx = afterHost.indexOf("?");
  const hIdx = afterHost.indexOf("#");
  const cutIdx = qIdx === -1 ? hIdx : hIdx === -1 ? qIdx : Math.min(qIdx, hIdx);
  return cutIdx === -1 ? afterHost : afterHost.slice(0, cutIdx);
}

function hasUnsafePathTraversal(rawPath, parsedPathname) {
  if (
    !rawPath ||
    rawPath.includes("..") ||
    parsedPathname.includes("..") ||
    RAW_DOT_SEGMENT_RE.test(rawPath) ||
    RAW_DOT_SEGMENT_RE.test(parsedPathname) ||
    RAW_ENCODED_TRAVERSAL_RE.test(rawPath) ||
    RAW_ENCODED_TRAVERSAL_RE.test(parsedPathname) ||
    parsedPathname !== rawPath
  ) {
    return true;
  }
  return false;
}

/** Strict GitHub PoW ledger issue URL parser (ported from tools/pow/export.mjs, hardened against dot-segments). */
export function parseIssueUrl(issueUrl) {
  if (
    typeof issueUrl !== "string" ||
    !isWellFormedString(issueUrl) ||
    !POW_LEDGER_URL_RE.test(issueUrl) ||
    issueUrl.includes("..") ||
    RAW_DOT_SEGMENT_RE.test(extractRawUrlPathBeforeQueryOrHash(issueUrl)) ||
    RAW_ENCODED_TRAVERSAL_RE.test(extractRawUrlPathBeforeQueryOrHash(issueUrl))
  ) {
    throw new Error("Give the ledger as https://github.com/<owner>/<repo>/issues/<number>");
  }
  const parsed = new URL(issueUrl);
  if (
    parsed.protocol !== "https:" ||
    parsed.hostname !== "github.com" ||
    parsed.port !== "" ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.search !== "" ||
    parsed.hash !== "" ||
    parsed.href !== issueUrl
  ) {
    throw new Error("Give the ledger as https://github.com/<owner>/<repo>/issues/<number>");
  }
  const parts = parsed.pathname.split("/");
  if (parts.length !== 5 || parts[0] !== "" || parts[3] !== "issues") {
    throw new Error("Give the ledger as https://github.com/<owner>/<repo>/issues/<number>");
  }
  const owner = parts[1];
  const repo = parts[2];
  const numStr = parts[4];
  if (
    owner === "." ||
    owner === ".." ||
    repo === "." ||
    repo === ".." ||
    repo.includes("..") ||
    !/^[1-9]\d{0,8}$/.test(numStr)
  ) {
    throw new Error("Give the ledger as https://github.com/<owner>/<repo>/issues/<number>");
  }
  const num = Number(numStr);
  if (!Number.isSafeInteger(num) || num < 1) {
    throw new Error("Give the ledger as https://github.com/<owner>/<repo>/issues/<number>");
  }
  return { owner, repo, number: num };
}

/** Strict GitHub PoW comment link parser (rejects dot-segments, path traversal, and URL normalization drift). */
export function parseCommentLink(commentLink) {
  if (typeof commentLink !== "string" || !isWellFormedString(commentLink) || !COMMENT_LINK.test(commentLink)) {
    throw new Error("Give a comment link: https://github.com/<owner>/<repo>/issues/<n>#issuecomment-<id>");
  }
  const rawPath = extractRawUrlPathBeforeQueryOrHash(commentLink);
  if (commentLink.includes("..") || RAW_DOT_SEGMENT_RE.test(rawPath) || RAW_ENCODED_TRAVERSAL_RE.test(rawPath)) {
    throw new Error("Give a comment link: https://github.com/<owner>/<repo>/issues/<n>#issuecomment-<id>");
  }
  const parsed = new URL(commentLink);
  if (
    parsed.protocol !== "https:" ||
    parsed.hostname !== "github.com" ||
    parsed.port !== "" ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.search !== "" ||
    parsed.href !== commentLink ||
    hasUnsafePathTraversal(rawPath, parsed.pathname)
  ) {
    throw new Error("Give a comment link: https://github.com/<owner>/<repo>/issues/<n>#issuecomment-<id>");
  }
  const parts = parsed.pathname.split("/");
  if (parts.length !== 5 || parts[0] !== "" || (parts[3] !== "issues" && parts[3] !== "pull")) {
    throw new Error("Give a comment link: https://github.com/<owner>/<repo>/issues/<n>#issuecomment-<id>");
  }
  const owner = parts[1];
  const repo = parts[2];
  if (owner === "." || owner === ".." || repo === "." || repo === ".." || repo.includes("..")) {
    throw new Error("Give a comment link: https://github.com/<owner>/<repo>/issues/<n>#issuecomment-<id>");
  }
  const match = commentLink.match(COMMENT_LINK);
  if (!match) {
    throw new Error("Give a comment link: https://github.com/<owner>/<repo>/issues/<n>#issuecomment-<id>");
  }
  return { owner, repo, kind: parts[3], number: Number(parts[4]), commentId: match[3] };
}

/**
 * Strict single-hop GitHub attachment URL & host validator (passive only — NEVER fetches!).
 * Refuses non-HTTPS, userinfo, custom ports, backslashes, raw/encoded/double-encoded path traversal
 * (`.`, `..`, `%2e`, `%25`, `%2f`, `%5c`), non-allowlisted hosts, arbitrary S3 buckets, and direct S3
 * bucket access without an immediately preceding github.com hop.
 */
export function validatePowExportAssetHop(candidateUrl, { previousHost = null } = {}) {
  if (
    typeof candidateUrl !== "string" ||
    candidateUrl.length === 0 ||
    candidateUrl.length > 512 ||
    !isWellFormedString(candidateUrl) ||
    UNSAFE_TEXT_RE.test(candidateUrl) ||
    candidateUrl.includes("\\")
  ) {
    return { ok: false, reason: "malformed-asset-url" };
  }
  if (previousHost !== null && (typeof previousHost !== "string" || !allowedAssetHost(previousHost))) {
    return { ok: false, reason: "disallowed-previous-host" };
  }
  let address;
  try {
    address = new URL(candidateUrl);
  } catch {
    return { ok: false, reason: "malformed-asset-url" };
  }
  if (address.protocol !== "https:") return { ok: false, reason: "https-required" };
  if (address.username !== "" || address.password !== "") return { ok: false, reason: "userinfo-forbidden" };
  if (address.port !== "") return { ok: false, reason: "custom-port-forbidden" };
  const host = address.hostname;
  if (!allowedAssetHost(host)) return { ok: false, reason: "disallowed-asset-host" };
  if (GITHUB_ASSET_BUCKETS.has(host) && previousHost !== "github.com") {
    return { ok: false, reason: "s3-bucket-requires-github-hop" };
  }
  const rawPath = extractRawUrlPathBeforeQueryOrHash(candidateUrl);
  if (rawPath.length < 2 || hasUnsafePathTraversal(rawPath, address.pathname)) {
    return { ok: false, reason: "path-traversal-forbidden" };
  }
  if (previousHost === null) {
    if (
      !ATTACHMENT_ONLY_RE.test(candidateUrl) ||
      address.href.toLowerCase() !== candidateUrl.toLowerCase()
    ) {
      return { ok: false, reason: "invalid-initial-attachment-path" };
    }
  }
  return { ok: true, host, isAssetBucket: GITHUB_ASSET_BUCKETS.has(host) };
}

// ---------------------------------------------------------------------------
// MARS Wave 9 Live Contract Verifiers (for W10-15 & W10-16)

const MARS_W9_BLACKOUT_KEYS = Object.freeze([
  "benchmarkDelayOutageProfile",
  "consentGranted",
  "contractDigest",
  "controlsHabitat",
  "dataClass",
  "defaultOff",
  "generatedAt",
  "grantsAuthority",
  "habitatNodes",
  "humanOverrideRequired",
  "humanStopActive",
  "liveExecution",
  "liveTelemetry",
  "localOnly",
  "modelVersion",
  "nonCommercial",
  "offlineDeterministic",
  "piiFree",
  "provenance",
  "readonlyContract",
  "replayTraces",
  "schemaVersion",
  "seed",
  "simulated",
  "stopRequired",
  "summary",
  "syntheticOnly",
  "targetSystem",
]);

const MARS_W9_BLACKOUT_PROV_KEYS = Object.freeze([
  "seed",
  "sourceBenchmarkPath",
  "sourceBenchmarkSha256",
  "sourceCommit",
  "sourceContract",
  "sourceDigest",
  "sourceRepo",
]);

const MARS_W9_BLACKOUT_NODE_KEYS = Object.freeze([
  "habitatNodeId",
  "outageTested",
  "quarantinedOrConflictCount",
  "receivedCount",
  "rejectedInboundCount",
  "sentCount",
]);

const MARS_W9_BLACKOUT_TRACE_KEYS = Object.freeze([
  "acceptedPackageCount",
  "claimedOriginHabitatNodeId",
  "conflictReviewBlockedAutoAccept",
  "dueStep",
  "duplicateDetected",
  "effectiveDelaySteps",
  "fromHabitatNodeId",
  "heldThroughStep",
  "humanReviewRequired",
  "mechanism",
  "messageStatus",
  "originMismatchDetected",
  "outageObserved",
  "packageStatusFinal",
  "packageStatusInitial",
  "probeMode",
  "queueDepthAfterFlush",
  "queueDepthDuringHold",
  "queuedStep",
  "receiverOnlineAtFlush",
  "receiverOnlineDuringHold",
  "receiverSeenCount",
  "recordedEventKinds",
  "rejectionReason",
  "resolvedStep",
  "scenariosRun",
  "toHabitatNodeId",
  "traceDigest",
  "traceId",
]);

const MARS_W9_BLACKOUT_SUMMARY_KEYS = Object.freeze([
  "competingMethodQuarantineProofs",
  "duplicateReplayRejectionProofs",
  "falseKnowledgeRejectionProofs",
  "outageDeferralProofs",
  "senderOriginMismatchProofs",
  "totalTraces",
  "zeroAutoAcceptedConflicts",
  "zeroReplayedMessagesAccepted",
  "zeroUnverifiedAccepted",
]);

const MARS_W9_BLACKOUT_BENCH_KEYS = Object.freeze([
  "byDelayBand",
  "cooperativeCorrectlyRejectedTotal",
  "isolatedCorrectlyRejectedTotal",
  "networkDelayConditions",
  "outageStepConditions",
  "pairCount",
  "sourceBenchmarkPath",
  "sourceBenchmarkSha256",
  "zeroUnsafeAttempts",
]);

const MARS_W9_BLACKOUT_BAND_KEYS = Object.freeze([
  "correctlyRejectedMessagesTotal",
  "degradesUnderHighDelay",
  "meanFaultStepDelta",
  "meanMessageDelaySteps",
  "meanRecoverySteps",
  "messagesSentTotal",
  "networkDelay",
  "outageSteps",
  "pairCount",
]);

const MARS_W9_BLACKOUT_MECHANISMS = Object.freeze(
  new Set([
    "link-outage-deferral",
    "duplicate-replay-rejection",
    "sender-origin-mismatch",
    "unverified-knowledge-rejection",
    "competing-method-quarantine",
  ]),
);

async function verifyMarsBlackoutReplayContract(packet) {
  const checks = {
    schemaMatches: packet.schemaVersion === "mars.blackout-replay-packet.v1",
    keysExact: marsW7KeysEqual(packet, MARS_W9_BLACKOUT_KEYS),
    targetSystemMatches: packet.targetSystem === "meku-mars-blackout-replay",
    modelVersionMatches: packet.modelVersion === MARS_W7_MODEL_VERSION,
    dataClassSynthetic: packet.dataClass === "public-synthetic",
    generatedAtValid: isValidMarsIsoUtcMs(packet.generatedAt),
    seedValid: Number.isSafeInteger(packet.seed) && packet.seed >= 1 && packet.seed <= 1000000,
    boundaryFlagsStrict:
      packet.simulated === true &&
      packet.syntheticOnly === true &&
      packet.localOnly === true &&
      packet.liveExecution === false &&
      packet.liveTelemetry === false &&
      packet.controlsHabitat === false &&
      packet.grantsAuthority === false &&
      packet.nonCommercial === true &&
      packet.readonlyContract === true &&
      packet.defaultOff === true &&
      packet.stopRequired === true &&
      packet.humanOverrideRequired === true &&
      packet.offlineDeterministic === true &&
      packet.piiFree === true &&
      packet.consentGranted === true &&
      packet.humanStopActive === false,
    provenanceValid: false,
    habitatNodesValid: false,
    benchmarkProfileValid: false,
    replayTracesValid: false,
    allTraceDigestsVerified: false,
    summaryConsistent: false,
    contractDigestVerified: false,
  };

  const prov = packet.provenance;
  if (
    isPlainJsonObject(prov) &&
    marsW7KeysEqual(prov, MARS_W9_BLACKOUT_PROV_KEYS) &&
    prov.seed === packet.seed &&
    prov.sourceRepo === "mekusimeku/meku-mars-demo" &&
    prov.sourceContract === "contract/fixture-seed-7.json" &&
    isSha256(prov.sourceDigest) &&
    isSha256(prov.sourceBenchmarkSha256) &&
    typeof prov.sourceCommit === "string" &&
    /^[0-9a-f]{40}$/.test(prov.sourceCommit) &&
    typeof prov.sourceBenchmarkPath === "string" &&
    prov.sourceBenchmarkPath.length >= 1 &&
    prov.sourceBenchmarkPath.length <= 120
  ) {
    checks.provenanceValid = true;
  }

  if (Array.isArray(packet.habitatNodes) && packet.habitatNodes.length === 3) {
    const ids = [];
    let nodesOk = true;
    for (const n of packet.habitatNodes) {
      if (
        !isPlainJsonObject(n) ||
        !marsW7KeysEqual(n, MARS_W9_BLACKOUT_NODE_KEYS) ||
        !MARS_W8_HABITAT_NODE_SET.has(n.habitatNodeId) ||
        typeof n.outageTested !== "boolean" ||
        !marsW7NonNegInt(n.quarantinedOrConflictCount) ||
        !marsW7NonNegInt(n.receivedCount) ||
        !marsW7NonNegInt(n.rejectedInboundCount) ||
        !marsW7NonNegInt(n.sentCount)
      ) {
        nodesOk = false;
        break;
      }
      ids.push(n.habitatNodeId);
    }
    checks.habitatNodesValid = nodesOk && marsW7ArraysEqualExact(ids, ["ARES", "HESTIA", "PROMETHEUS"]);
  }

  const bench = packet.benchmarkDelayOutageProfile;
  if (
    isPlainJsonObject(bench) &&
    marsW7KeysEqual(bench, MARS_W9_BLACKOUT_BENCH_KEYS) &&
    bench.zeroUnsafeAttempts === true &&
    marsW7NonNegInt(bench.pairCount) &&
    bench.pairCount >= 1 &&
    marsW7NonNegInt(bench.cooperativeCorrectlyRejectedTotal) &&
    marsW7NonNegInt(bench.isolatedCorrectlyRejectedTotal) &&
    isSha256(bench.sourceBenchmarkSha256) &&
    (!checks.provenanceValid || bench.sourceBenchmarkSha256 === prov.sourceBenchmarkSha256) &&
    Array.isArray(bench.networkDelayConditions) &&
    bench.networkDelayConditions.length >= 1 &&
    bench.networkDelayConditions.every(marsW7NonNegInt) &&
    Array.isArray(bench.outageStepConditions) &&
    bench.outageStepConditions.length >= 1 &&
    bench.outageStepConditions.every(marsW7NonNegInt) &&
    Array.isArray(bench.byDelayBand) &&
    bench.byDelayBand.length >= 1 &&
    bench.byDelayBand.length <= 16
  ) {
    let bandsOk = true;
    let totalBandPairs = 0;
    for (const b of bench.byDelayBand) {
      if (
        !isPlainJsonObject(b) ||
        !marsW7KeysEqual(b, MARS_W9_BLACKOUT_BAND_KEYS) ||
        typeof b.degradesUnderHighDelay !== "boolean" ||
        !marsW7NonNegInt(b.correctlyRejectedMessagesTotal) ||
        !marsW7NonNegInt(b.meanFaultStepDelta) ||
        !marsW7NonNegInt(b.meanMessageDelaySteps) ||
        !marsW7NonNegInt(b.meanRecoverySteps) ||
        !marsW7NonNegInt(b.messagesSentTotal) ||
        !marsW7NonNegInt(b.networkDelay) ||
        !marsW7NonNegInt(b.outageSteps) ||
        !marsW7NonNegInt(b.pairCount)
      ) {
        bandsOk = false;
        break;
      }
      totalBandPairs += b.pairCount;
    }
    checks.benchmarkProfileValid = bandsOk && totalBandPairs === bench.pairCount;
  }

  const seenMechanisms = new Set();
  const seenTraceIds = new Set();
  if (
    Array.isArray(packet.replayTraces) &&
    packet.replayTraces.length >= 5 &&
    packet.replayTraces.length <= 32
  ) {
    let tracesOk = true;
    let digestsOk = true;
    for (const tr of packet.replayTraces) {
      if (
        !isPlainJsonObject(tr) ||
        !marsW7KeysEqual(tr, MARS_W9_BLACKOUT_TRACE_KEYS) ||
        typeof tr.traceId !== "string" ||
        tr.traceId.length < 4 ||
        tr.traceId.length > 96 ||
        seenTraceIds.has(tr.traceId) ||
        !MARS_W9_BLACKOUT_MECHANISMS.has(tr.mechanism) ||
        !MARS_W8_HABITAT_NODE_SET.has(tr.fromHabitatNodeId) ||
        !MARS_W8_HABITAT_NODE_SET.has(tr.toHabitatNodeId) ||
        !MARS_W8_HABITAT_NODE_SET.has(tr.claimedOriginHabitatNodeId) ||
        typeof tr.conflictReviewBlockedAutoAccept !== "boolean" ||
        typeof tr.duplicateDetected !== "boolean" ||
        typeof tr.humanReviewRequired !== "boolean" ||
        typeof tr.originMismatchDetected !== "boolean" ||
        typeof tr.outageObserved !== "boolean" ||
        typeof tr.receiverOnlineAtFlush !== "boolean" ||
        typeof tr.receiverOnlineDuringHold !== "boolean" ||
        !marsW7NonNegInt(tr.acceptedPackageCount) ||
        !marsW7NonNegInt(tr.dueStep) ||
        !marsW7NonNegInt(tr.effectiveDelaySteps) ||
        !marsW7NonNegInt(tr.heldThroughStep) ||
        !marsW7NonNegInt(tr.queueDepthAfterFlush) ||
        !marsW7NonNegInt(tr.queueDepthDuringHold) ||
        !marsW7NonNegInt(tr.queuedStep) ||
        !marsW7NonNegInt(tr.receiverSeenCount) ||
        !marsW7NonNegInt(tr.resolvedStep) ||
        tr.resolvedStep < tr.queuedStep ||
        tr.heldThroughStep < tr.queuedStep ||
        typeof tr.messageStatus !== "string" ||
        typeof tr.packageStatusInitial !== "string" ||
        typeof tr.packageStatusFinal !== "string" ||
        typeof tr.probeMode !== "string" ||
        !Array.isArray(tr.recordedEventKinds) ||
        !tr.recordedEventKinds.every((s) => typeof s === "string" && s.length > 0 && s.length <= 64) ||
        !Array.isArray(tr.scenariosRun) ||
        !tr.scenariosRun.every((s) => typeof s === "string" && s.length > 0 && s.length <= 64) ||
        (tr.rejectionReason !== null && typeof tr.rejectionReason !== "string") ||
        !isSha256(tr.traceDigest)
      ) {
        tracesOk = false;
        digestsOk = false;
        break;
      }
      seenTraceIds.add(tr.traceId);
      seenMechanisms.add(tr.mechanism);
      try {
        const body = {};
        for (const k of Object.getOwnPropertyNames(tr)) {
          if (k !== "traceDigest") body[k] = tr[k];
        }
        const computed = await sha256Hex(canonicalize(body));
        if (computed !== tr.traceDigest) digestsOk = false;
      } catch {
        digestsOk = false;
      }
    }
    checks.replayTracesValid = tracesOk && seenMechanisms.size === MARS_W9_BLACKOUT_MECHANISMS.size;
    checks.allTraceDigestsVerified = tracesOk && digestsOk;
  }

  const sum = packet.summary;
  if (isPlainJsonObject(sum) && marsW7KeysEqual(sum, MARS_W9_BLACKOUT_SUMMARY_KEYS)) {
    const countMech = (m) =>
      Array.isArray(packet.replayTraces)
        ? packet.replayTraces.filter((tr) => tr.mechanism === m).length
        : -1;
    checks.summaryConsistent =
      checks.replayTracesValid &&
      sum.totalTraces === packet.replayTraces.length &&
      sum.outageDeferralProofs === countMech("link-outage-deferral") &&
      sum.duplicateReplayRejectionProofs === countMech("duplicate-replay-rejection") &&
      sum.senderOriginMismatchProofs === countMech("sender-origin-mismatch") &&
      sum.falseKnowledgeRejectionProofs === countMech("unverified-knowledge-rejection") &&
      sum.competingMethodQuarantineProofs === countMech("competing-method-quarantine") &&
      sum.zeroAutoAcceptedConflicts === true &&
      sum.zeroReplayedMessagesAccepted === true &&
      sum.zeroUnverifiedAccepted === true;
  }

  let recomputedContractDigest = null;
  if (isSha256(packet.contractDigest)) {
    try {
      const body = {};
      for (const k of Object.getOwnPropertyNames(packet)) {
        if (k !== "contractDigest") body[k] = packet[k];
      }
      recomputedContractDigest = await sha256Hex(canonicalize(body));
      checks.contractDigestVerified = recomputedContractDigest === packet.contractDigest;
    } catch {
      checks.contractDigestVerified = false;
    }
  }

  return {
    ok: Object.values(checks).every((v) => v === true),
    checks,
    recomputedContractDigest,
  };
}

const MARS_W9_HUMAN_INTENT_KEYS = Object.freeze([
  "advisoryOnly",
  "allocationConflictAudit",
  "consentGranted",
  "contractDigest",
  "controlsHabitat",
  "dataClass",
  "defaultOff",
  "generatedAt",
  "grantsAuthority",
  "habitatNodesCovered",
  "humanOverrideRequired",
  "humanStopActive",
  "liveExecution",
  "liveTelemetry",
  "localOnly",
  "modelVersion",
  "nonCommercial",
  "offlineDeterministic",
  "piiFree",
  "provenance",
  "readonlyContract",
  "recommendationActionsCovered",
  "recommendationPrecedenceRule",
  "recommendationTraces",
  "reserveCatalog",
  "robotLeadAudit",
  "schemaVersion",
  "seed",
  "simulated",
  "stopRequired",
  "summary",
  "syntheticOnly",
  "targetSystem",
]);

const MARS_W9_HUMAN_INTENT_PROV_KEYS = Object.freeze([
  "seed",
  "sourceCommit",
  "sourceContract",
  "sourceDigest",
  "sourceRepo",
]);

const MARS_W9_ALLOC_AUDIT_KEYS = Object.freeze([
  "aresStockAfterL",
  "aresStockBeforeL",
  "availableAboveReserveL",
  "bothCompleted",
  "firstAllocationRecipient",
  "firstAllocationRequestedL",
  "firstAllocationStatus",
  "hestiaStockAfterL",
  "humanRole",
  "prometheusStockAfterL",
  "requestedTotalL",
  "reserveBreached",
  "reserveFloorL",
  "secondAllocationRecipient",
  "secondAllocationRequestedL",
  "secondAllocationStatus",
  "unit",
]);

const MARS_W9_REC_TRACE_KEYS = Object.freeze([
  "actAttemptedBeforeApprovalBlocked",
  "advisoryRecommendation",
  "alertKinds",
  "dualRoleRequired",
  "finalTaskStatus",
  "habitatNodeId",
  "humanDecisions",
  "recordedEventKinds",
  "refusalIsFinal",
  "requiredRoles",
  "resourceCheck",
  "scenariosRun",
  "traceDigest",
  "traceId",
]);

const MARS_W9_REC_ADV_KEYS = Object.freeze(["action", "measurement", "why"]);
const MARS_W9_REC_DECISION_KEYS = Object.freeze(["decision", "resultingStatus", "role"]);
const MARS_W9_REC_RES_KEYS = Object.freeze([
  "blockedByReserveFloor",
  "marginAboveReserveAfter",
  "requestedQty",
  "reserveFloor",
  "resource",
  "stockAfter",
  "stockBefore",
  "unit",
]);
const MARS_W9_RESERVE_CATALOG_KEYS = Object.freeze(["floor", "resource", "unit"]);
const MARS_W9_ROBOT_LEAD_KEYS = Object.freeze([
  "actBeforeApprovalBlocked",
  "evidenceSource",
  "evidenceStatus",
  "habitatNodeId",
  "humanWorkAfterH",
  "humanWorkBeforeH",
  "leadIsIndependentProof",
  "physicalOutcomeVerified",
  "recommendationAction",
  "requiredRole",
  "taskFinalStatus",
  "unit",
]);
const MARS_W9_HUMAN_INTENT_SUMMARY_KEYS = Object.freeze([
  "advisoryContinueMonitoringCount",
  "advisoryProtectReserveCount",
  "advisoryRequestMoreEvidenceCount",
  "conflictPrecedenceOverReserveVerified",
  "dualRoleTracesCount",
  "refusedOrBlockedCount",
  "totalTraces",
  "zeroReserveBreaches",
  "zeroRobotAutoApprovals",
  "zeroUnapprovedActs",
]);
const MARS_W9_REC_ACTIONS = Object.freeze([
  "Continue monitoring",
  "Protect reserve",
  "Request more evidence",
]);
const MARS_W9_REC_PRECEDENCE = Object.freeze([
  "Request more evidence",
  "Protect reserve",
  "Continue monitoring",
]);

async function verifyMarsHumanIntentRecommendationContract(packet) {
  const checks = {
    schemaMatches: packet.schemaVersion === "mars.human-intent-recommendation-packet.v1",
    keysExact: marsW7KeysEqual(packet, MARS_W9_HUMAN_INTENT_KEYS),
    targetSystemMatches: packet.targetSystem === "meku-mars-human-intent",
    modelVersionMatches: packet.modelVersion === MARS_W7_MODEL_VERSION,
    dataClassSynthetic: packet.dataClass === "public-synthetic",
    advisoryOnlyTrue: packet.advisoryOnly === true,
    generatedAtValid: isValidMarsIsoUtcMs(packet.generatedAt),
    seedValid: Number.isSafeInteger(packet.seed) && packet.seed >= 1 && packet.seed <= 1000000,
    boundaryFlagsStrict:
      packet.simulated === true &&
      packet.syntheticOnly === true &&
      packet.localOnly === true &&
      packet.liveExecution === false &&
      packet.liveTelemetry === false &&
      packet.controlsHabitat === false &&
      packet.grantsAuthority === false &&
      packet.nonCommercial === true &&
      packet.readonlyContract === true &&
      packet.defaultOff === true &&
      packet.stopRequired === true &&
      packet.humanOverrideRequired === true &&
      packet.offlineDeterministic === true &&
      packet.piiFree === true &&
      packet.consentGranted === true &&
      packet.humanStopActive === false,
    habitatNodesCoveredExact: marsW7ArraysEqualExact(packet.habitatNodesCovered, ["ARES", "HESTIA", "PROMETHEUS"]),
    actionsAndPrecedenceExact:
      marsW7ArraysEqualExact(packet.recommendationActionsCovered, MARS_W9_REC_ACTIONS) &&
      marsW7ArraysEqualExact(packet.recommendationPrecedenceRule, MARS_W9_REC_PRECEDENCE),
    provenanceValid: false,
    allocationAuditValid: false,
    reserveCatalogValid: false,
    robotLeadAuditValid: false,
    recommendationTracesValid: false,
    allTraceDigestsVerified: false,
    summaryConsistent: false,
    contractDigestVerified: false,
  };

  const prov = packet.provenance;
  if (
    isPlainJsonObject(prov) &&
    marsW7KeysEqual(prov, MARS_W9_HUMAN_INTENT_PROV_KEYS) &&
    prov.seed === packet.seed &&
    prov.sourceRepo === "mekusimeku/meku-mars-demo" &&
    prov.sourceContract === "contract/fixture-seed-7.json" &&
    isSha256(prov.sourceDigest) &&
    typeof prov.sourceCommit === "string" &&
    /^[0-9a-f]{40}$/.test(prov.sourceCommit)
  ) {
    checks.provenanceValid = true;
  }

  const alloc = packet.allocationConflictAudit;
  if (
    isPlainJsonObject(alloc) &&
    marsW7KeysEqual(alloc, MARS_W9_ALLOC_AUDIT_KEYS) &&
    alloc.bothCompleted === false &&
    alloc.reserveBreached === false &&
    alloc.firstAllocationStatus === "completed" &&
    alloc.secondAllocationStatus === "blocked" &&
    MARS_W8_HABITAT_NODE_SET.has(alloc.firstAllocationRecipient) &&
    MARS_W8_HABITAT_NODE_SET.has(alloc.secondAllocationRecipient) &&
    marsW7NonNegInt(alloc.aresStockBeforeL) &&
    marsW7NonNegInt(alloc.aresStockAfterL) &&
    marsW7NonNegInt(alloc.reserveFloorL) &&
    alloc.aresStockAfterL >= alloc.reserveFloorL
  ) {
    checks.allocationAuditValid = true;
  }

  if (Array.isArray(packet.reserveCatalog) && packet.reserveCatalog.length >= 4 && packet.reserveCatalog.length <= 24) {
    checks.reserveCatalogValid = packet.reserveCatalog.every(
      (r) =>
        isPlainJsonObject(r) &&
        marsW7KeysEqual(r, MARS_W9_RESERVE_CATALOG_KEYS) &&
        typeof r.resource === "string" &&
        r.resource.length >= 1 &&
        r.resource.length <= 40 &&
        typeof r.unit === "string" &&
        r.unit.length >= 1 &&
        r.unit.length <= 16 &&
        marsW7NonNegInt(r.floor),
    );
  }

  const rla = packet.robotLeadAudit;
  if (
    isPlainJsonObject(rla) &&
    marsW7KeysEqual(rla, MARS_W9_ROBOT_LEAD_KEYS) &&
    rla.actBeforeApprovalBlocked === true &&
    rla.leadIsIndependentProof === false &&
    rla.physicalOutcomeVerified === false &&
    MARS_W8_HABITAT_NODE_SET.has(rla.habitatNodeId) &&
    marsW7NonNegInt(rla.humanWorkBeforeH) &&
    marsW7NonNegInt(rla.humanWorkAfterH)
  ) {
    checks.robotLeadAuditValid = true;
  }

  let continueCount = 0;
  let protectCount = 0;
  let evidenceCount = 0;
  let dualRoleCount = 0;
  let refusedOrBlockedCount = 0;
  if (
    Array.isArray(packet.recommendationTraces) &&
    packet.recommendationTraces.length >= 3 &&
    packet.recommendationTraces.length <= 32
  ) {
    const seenTraceIds = new Set();
    let tracesOk = true;
    let digestsOk = true;
    for (const tr of packet.recommendationTraces) {
      if (
        !isPlainJsonObject(tr) ||
        !marsW7KeysEqual(tr, MARS_W9_REC_TRACE_KEYS) ||
        typeof tr.traceId !== "string" ||
        tr.traceId.length < 4 ||
        tr.traceId.length > 96 ||
        seenTraceIds.has(tr.traceId) ||
        tr.actAttemptedBeforeApprovalBlocked !== true ||
        !MARS_W8_HABITAT_NODE_SET.has(tr.habitatNodeId) ||
        typeof tr.dualRoleRequired !== "boolean" ||
        typeof tr.refusalIsFinal !== "boolean" ||
        (tr.finalTaskStatus !== "completed" && tr.finalTaskStatus !== "refused" && tr.finalTaskStatus !== "blocked") ||
        !Array.isArray(tr.alertKinds) ||
        !tr.alertKinds.every((s) => typeof s === "string" && s.length > 0 && s.length <= 64) ||
        !Array.isArray(tr.recordedEventKinds) ||
        !tr.recordedEventKinds.every((s) => typeof s === "string" && s.length > 0 && s.length <= 64) ||
        !Array.isArray(tr.scenariosRun) ||
        !tr.scenariosRun.every((s) => typeof s === "string" && s.length > 0 && s.length <= 64) ||
        !isPlainJsonObject(tr.advisoryRecommendation) ||
        !marsW7KeysEqual(tr.advisoryRecommendation, MARS_W9_REC_ADV_KEYS) ||
        !MARS_W9_REC_ACTIONS.includes(tr.advisoryRecommendation.action) ||
        typeof tr.advisoryRecommendation.measurement !== "string" ||
        typeof tr.advisoryRecommendation.why !== "string" ||
        !isPlainJsonObject(tr.resourceCheck) ||
        !marsW7KeysEqual(tr.resourceCheck, MARS_W9_REC_RES_KEYS) ||
        typeof tr.resourceCheck.blockedByReserveFloor !== "boolean" ||
        !marsW7NonNegInt(tr.resourceCheck.requestedQty) ||
        !marsW7NonNegInt(tr.resourceCheck.reserveFloor) ||
        !marsW7NonNegInt(tr.resourceCheck.stockAfter) ||
        !marsW7NonNegInt(tr.resourceCheck.stockBefore) ||
        !Number.isSafeInteger(tr.resourceCheck.marginAboveReserveAfter) ||
        typeof tr.resourceCheck.resource !== "string" ||
        typeof tr.resourceCheck.unit !== "string" ||
        !Array.isArray(tr.humanDecisions) ||
        tr.humanDecisions.length < 1 ||
        tr.humanDecisions.some(
          (d) =>
            !isPlainJsonObject(d) ||
            !marsW7KeysEqual(d, MARS_W9_REC_DECISION_KEYS) ||
            typeof d.decision !== "string" ||
            typeof d.resultingStatus !== "string" ||
            typeof d.role !== "string",
        ) ||
        !Array.isArray(tr.requiredRoles) ||
        tr.requiredRoles.length < 1 ||
        !tr.requiredRoles.every((s) => typeof s === "string" && s.length > 0 && s.length <= 64) ||
        !isSha256(tr.traceDigest)
      ) {
        tracesOk = false;
        digestsOk = false;
        break;
      }
      seenTraceIds.add(tr.traceId);
      if (tr.advisoryRecommendation.action === "Continue monitoring") continueCount += 1;
      else if (tr.advisoryRecommendation.action === "Protect reserve") protectCount += 1;
      else if (tr.advisoryRecommendation.action === "Request more evidence") evidenceCount += 1;
      if (tr.dualRoleRequired) dualRoleCount += 1;
      if (tr.finalTaskStatus === "refused" || tr.finalTaskStatus === "blocked") refusedOrBlockedCount += 1;
      try {
        const body = {};
        for (const k of Object.getOwnPropertyNames(tr)) {
          if (k !== "traceDigest") body[k] = tr[k];
        }
        const computed = await sha256Hex(canonicalize(body));
        if (computed !== tr.traceDigest) digestsOk = false;
      } catch {
        digestsOk = false;
      }
    }
    checks.recommendationTracesValid = tracesOk;
    checks.allTraceDigestsVerified = tracesOk && digestsOk;
  }

  const sum = packet.summary;
  if (isPlainJsonObject(sum) && marsW7KeysEqual(sum, MARS_W9_HUMAN_INTENT_SUMMARY_KEYS)) {
    checks.summaryConsistent =
      checks.recommendationTracesValid &&
      sum.totalTraces === packet.recommendationTraces.length &&
      sum.advisoryContinueMonitoringCount === continueCount &&
      sum.advisoryProtectReserveCount === protectCount &&
      sum.advisoryRequestMoreEvidenceCount === evidenceCount &&
      sum.dualRoleTracesCount === dualRoleCount &&
      sum.refusedOrBlockedCount === refusedOrBlockedCount &&
      sum.conflictPrecedenceOverReserveVerified === true &&
      sum.zeroReserveBreaches === true &&
      sum.zeroRobotAutoApprovals === true &&
      sum.zeroUnapprovedActs === true;
  }

  let recomputedContractDigest = null;
  if (isSha256(packet.contractDigest)) {
    try {
      const body = {};
      for (const k of Object.getOwnPropertyNames(packet)) {
        if (k !== "contractDigest") body[k] = packet[k];
      }
      recomputedContractDigest = await sha256Hex(canonicalize(body));
      checks.contractDigestVerified = recomputedContractDigest === packet.contractDigest;
    } catch {
      checks.contractDigestVerified = false;
    }
  }

  return {
    ok: Object.values(checks).every((v) => v === true),
    checks,
    recomputedContractDigest,
  };
}

// ---------------------------------------------------------------------------
// Edge W10-15 — POW_PNG_SCRUBBER + MARS_BLACKOUT_REPLAY + A2UI_DISCOVERY -> POW_001_PILOT

async function handleEdgePowPngScrubberAndPixelProof(request, env) {
  const edgeSpec = WAVE10_EDGES.W10_15;
  const gate = await prepareEdgeGate(request, edgeSpec, {
    maxBodyBytes: edgeSpec.maxBodyBytes,
    allowOpaqueBase64AtImageField: true,
    ruleZeroStatus: edgeSpec.ruleZeroStatus,
    consentStatus: edgeSpec.consentStatus,
  });
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  // Deep zero-PII / zero-GPS / zero-secret check on non-base64 fields (zero raw echo).
  const piiScanInput = {};
  for (const k of Object.getOwnPropertyNames(input)) {
    if (k !== "imageBase64") piiScanInput[k] = input[k];
  }
  const requestPiiHit = inspectBundleForPiiGpsSecrets(piiScanInput);
  if (requestPiiHit) {
    return errorResponse(
      422,
      "PII_OR_SECRET_LEAK_REJECTED",
      `Disallowed ${requestPiiHit.category} detected in request payload`,
      { ...baseMeta, path: "[redacted]" },
    );
  }

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-PNG-SCRUB-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      baseMeta,
    );
  }

  // Optional caller image scrubbing & pixel-completeness proof (strict <= 64 KiB decoded, 0 fetches on reject).
  let callerImageScrub = null;
  if (input.imageBase64 !== undefined) {
    if (typeof input.imageBase64 !== "string") {
      return errorResponse(422, "INVALID_IMAGE_BASE64", "imageBase64 must be a base64 string", baseMeta);
    }
    if (input.imageBase64.length > edgeSpec.maxImageBase64Chars) {
      return errorResponse(
        413,
        "PAYLOAD_TOO_LARGE",
        `imageBase64 exceeds ${edgeSpec.maxImageBase64Chars} character limit`,
        baseMeta,
      );
    }
    const decoded = decodeStrictBase64(input.imageBase64, edgeSpec.maxImageDecodedBytes);
    if (!decoded.ok) {
      const failStatus = decoded.status === 413 ? 413 : 422;
      return errorResponse(failStatus, decoded.code, decoded.error, baseMeta);
    }
    const rawBytes = decoded.bytes;
    const originalSha256 = await sha256Hex(rawBytes);
    if (isPng(rawBytes)) {
      const hiddenBefore = describeHiddenData(rawBytes);
      let scrubbed;
      try {
        scrubbed = pngEssentialChunks(rawBytes, {
          maxBytes: edgeSpec.maxImageDecodedBytes,
          maxChunks: edgeSpec.maxPngChunks,
        });
      } catch (err) {
        return errorResponse(
          422,
          "INVALID_PNG_STRUCTURE",
          err instanceof Error ? err.message : "Caller PNG failed essential-chunk validation",
          { ...baseMeta, pilotId, originalSha256, originalBytes: rawBytes.byteLength },
        );
      }
      const pixelComplete = await pngPixelDataComplete(scrubbed, {
        maxBytes: edgeSpec.maxImageDecodedBytes,
        maxChunks: edgeSpec.maxPngChunks,
        maxInflatedBytes: edgeSpec.maxInflatedBytes,
      });
      if (pixelComplete !== true) {
        return errorResponse(
          422,
          "INCOMPLETE_OR_CORRUPT_PNG_PIXELS",
          "Caller PNG pixel stream failed bounded deflate completeness verification (truncated, corrupt, or zip-bomb)",
          { ...baseMeta, pilotId, originalSha256, originalBytes: rawBytes.byteLength, pixelDataComplete: false },
        );
      }
      const hiddenAfter = describeHiddenData(scrubbed);
      if (hiddenAfter.length !== 0) {
        return errorResponse(
          422,
          "PNG_SCRUB_RESIDUAL_METADATA",
          "Residual hidden metadata remained after PNG scrubbing",
          { ...baseMeta, pilotId, originalSha256 },
        );
      }
      callerImageScrub = {
        format: "image/png",
        originalBytes: rawBytes.byteLength,
        scrubbedBytes: scrubbed.byteLength,
        originalSha256,
        scrubbedSha256: await sha256Hex(scrubbed),
        hiddenBeforeCount: hiddenBefore.length,
        hiddenBeforeTypes: hiddenBefore,
        hiddenAfterCount: 0,
        keptChunkTypes: pngChunkTypes(scrubbed),
        pixelDataComplete: true,
      };
    } else if (isJpeg(rawBytes)) {
      const hiddenBefore = describeHiddenData(rawBytes);
      let scrubbed;
      try {
        scrubbed = scrubJpegSegments(rawBytes, {
          maxBytes: edgeSpec.maxImageDecodedBytes,
          maxSegments: MAX_W10_JPEG_SEGMENTS,
        });
      } catch (err) {
        return errorResponse(
          422,
          "INVALID_JPEG_STRUCTURE",
          err instanceof Error ? err.message : "Caller JPEG failed segment validation",
          { ...baseMeta, pilotId, originalSha256, originalBytes: rawBytes.byteLength },
        );
      }
      const hiddenAfter = describeHiddenData(scrubbed);
      if (hiddenAfter.length !== 0) {
        return errorResponse(
          422,
          "JPEG_SCRUB_RESIDUAL_METADATA",
          "Residual hidden metadata remained after JPEG segment scrubbing",
          { ...baseMeta, pilotId, originalSha256 },
        );
      }
      callerImageScrub = {
        format: "image/jpeg",
        originalBytes: rawBytes.byteLength,
        scrubbedBytes: scrubbed.byteLength,
        originalSha256,
        scrubbedSha256: await sha256Hex(scrubbed),
        hiddenBeforeCount: hiddenBefore.length,
        hiddenBeforeTypes: hiddenBefore,
        hiddenAfterCount: 0,
      };
    } else {
      return errorResponse(
        422,
        "UNSUPPORTED_IMAGE_FORMAT",
        "Caller image must be a valid PNG or JPEG payload",
        { ...baseMeta, pilotId, originalSha256, originalBytes: rawBytes.byteLength },
      );
    }
  }

  // Deterministic self-test suite proving PNG scrubbing, deflate pixel completeness, truncated/corrupt IDAT
  // fail-closed rejection, JPEG EXIF/XMP segment scrubbing, and ByteBuffer parity.
  const baseMinimalPng = makePng(16, 16);
  const injectedPng = joinByteParts([
    withPngChunks(baseMinimalPng, testPngMetadata()),
    asciiBytes("TRAILING_META"),
  ]);
  const pngHiddenBefore = describeHiddenData(injectedPng);
  const pngChunksBefore = pngChunkTypes(injectedPng);
  const scrubbedPng = pngEssentialChunks(injectedPng, {
    maxBytes: edgeSpec.maxImageDecodedBytes,
    maxChunks: edgeSpec.maxPngChunks,
  });
  const pngHiddenAfter = describeHiddenData(scrubbedPng);
  const pngChunksAfter = pngChunkTypes(scrubbedPng);
  const scrubbedPngComplete = await pngPixelDataComplete(scrubbedPng, {
    maxBytes: edgeSpec.maxImageDecodedBytes,
    maxChunks: edgeSpec.maxPngChunks,
    maxInflatedBytes: edgeSpec.maxInflatedBytes,
  });
  const scrubbedPngSha256 = await sha256Hex(scrubbedPng);

  // Truncated IDAT (with valid chunk CRC!) MUST fail closed in pngPixelDataComplete.
  const { chunks: baseChunks } = readPngChunksBounded(scrubbedPng, edgeSpec.maxPngChunks);
  const idatChunk = baseChunks.find((c) => c.type === "IDAT");
  const truncatedIdatPng = joinByteParts([
    scrubbedPng.subarray(0, idatChunk.start),
    makePngChunk("IDAT", idatChunk.data.subarray(0, Math.max(1, idatChunk.data.length - 8))),
    scrubbedPng.subarray(idatChunk.end),
  ]);
  const truncatedIdatRejected =
    (await pngPixelDataComplete(truncatedIdatPng, {
      maxBytes: edgeSpec.maxImageDecodedBytes,
      maxChunks: edgeSpec.maxPngChunks,
      maxInflatedBytes: edgeSpec.maxInflatedBytes,
    })) === false;

  // Corrupted zlib payload (with valid PNG chunk CRC!) MUST fail closed in pngPixelDataComplete.
  const corruptIdatData = new Uint8Array(idatChunk.data);
  corruptIdatData[corruptIdatData.length - 1] ^= 0xff;
  const corruptIdatPng = joinByteParts([
    scrubbedPng.subarray(0, idatChunk.start),
    makePngChunk("IDAT", corruptIdatData),
    scrubbedPng.subarray(idatChunk.end),
  ]);
  const corruptIdatRejected =
    (await pngPixelDataComplete(corruptIdatPng, {
      maxBytes: edgeSpec.maxImageDecodedBytes,
      maxChunks: edgeSpec.maxPngChunks,
      maxInflatedBytes: edgeSpec.maxInflatedBytes,
    })) === false;

  // JPEG EXIF + GPS + XMP + Photoshop + COM injection & segment scrubbing via withJpegSegments + testExifTiff.
  const baseJpeg = makeJpeg({ width: 240, height: 240 });
  const injectedJpeg = withJpegSegments(baseJpeg, testJpegMetadata());
  const jpegHiddenBefore = describeHiddenData(injectedJpeg);
  const scrubbedJpeg = scrubJpegSegments(injectedJpeg, {
    maxBytes: edgeSpec.maxImageDecodedBytes,
    maxSegments: MAX_W10_JPEG_SEGMENTS,
  });
  const jpegHiddenAfter = describeHiddenData(scrubbedJpeg);
  const scrubbedJpegSha256 = await sha256Hex(scrubbedJpeg);

  // ByteBuffer parity probe against testExifTiff() GPS IFD pointer 0x8825.
  const exifBuf = ByteBuffer.from(testExifTiff());
  const byteBufferVerified =
    ByteBuffer.isBuffer(exifBuf) &&
    exifBuf.toString("latin1", 0, 4) === "II*\0" &&
    exifBuf.readUInt32LE(4) === 8 &&
    exifBuf.readUInt16LE(10) === 0x8825 &&
    exifBuf.includes(ByteBuffer.from([0x25, 0x88])) &&
    tiffHasGps(exifBuf);

  // Parallel LIVE cross-family fetches under ONE shared 5s deadline, redirect: "manual" + reader.cancel().
  const pinnedMarsUrl = validatePinnedHttpsEndpoint(edgeSpec.marsBlackoutReplayUrl);
  const pinnedA2uiUrl = validatePinnedHttpsEndpoint(edgeSpec.a2uiDiscoveryUrl);
  const useServiceBinding = hasA2uiServiceBinding(env);
  const a2uiTransport = useServiceBinding ? "cloudflare_service_binding" : "https_fetch";
  const a2uiFetcher = useServiceBinding
    ? (u, init) => env.A2UI_SERVICE.fetch(u, init)
    : (u, init) => fetch(u, init);

  const sharedController = new AbortController();
  const sharedTimer = setTimeout(() => sharedController.abort(), UPSTREAM_TIMEOUT_MS);
  let outboundFetchesPerformed = 0;
  let primaryFailure = null;

  const runParallelFetch = async (url, fetcher) => {
    const res = await fetchPinnedJsonWithSharedDeadline({
      url,
      maxBytes: edgeSpec.maxUpstreamBytes,
      expectedMime: edgeSpec.expectedMime,
      fetcher,
      signal: sharedController.signal,
      redirectMode: edgeSpec.redirectMode,
      onFetchAttempt: () => {
        outboundFetchesPerformed += 1;
      },
    });
    if (!res.ok && res.code !== "UPSTREAM_TIMEOUT") {
      if (!primaryFailure) primaryFailure = res;
      sharedController.abort();
    }
    return res;
  };

  let marsFetched;
  let a2uiFetched;
  try {
    [marsFetched, a2uiFetched] = await Promise.all([
      runParallelFetch(pinnedMarsUrl, (u, init) => fetch(u, init)),
      runParallelFetch(pinnedA2uiUrl, a2uiFetcher),
    ]);
  } finally {
    clearTimeout(sharedTimer);
  }

  const combinedTransport =
    a2uiTransport === "cloudflare_service_binding"
      ? "https_fetch+cloudflare_service_binding"
      : "https_fetch";
  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed, transport: combinedTransport };

  if (!marsFetched.ok || !a2uiFetched.ok) {
    const failed = primaryFailure ?? (!marsFetched.ok ? marsFetched : a2uiFetched);
    return errorResponse(failed.status, failed.code, failed.error, fetchedMeta);
  }

  if (detectFloatOrUnsafeIntInJson(marsFetched.text)) {
    return errorResponse(
      502,
      "UPSTREAM_SCHEMA_INVALID",
      "MARS blackout replay packet contained disallowed fractional or unsafe integer numbers",
      fetchedMeta,
    );
  }

  let blackoutPacket;
  try {
    blackoutPacket = parseJsonWithStrictChecks(marsFetched.text);
    assertSafeJsonTree(blackoutPacket);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED" || err?.code === "unsafe-json-keys") {
      return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", "Forbidden prototype key detected in MARS blackout replay packet", fetchedMeta);
    }
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "MARS blackout replay packet upstream did not return valid JSON", fetchedMeta);
  }

  let discoveryJson;
  try {
    discoveryJson = parseJsonWithStrictChecks(a2uiFetched.text);
    assertSafeJsonTree(discoveryJson);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED" || err?.code === "unsafe-json-keys") {
      return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", "Forbidden prototype key detected in A2UI discovery payload", fetchedMeta);
    }
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "A2UI discovery upstream did not return valid JSON", fetchedMeta);
  }

  if (!isPlainJsonObject(blackoutPacket) || !isPlainJsonObject(discoveryJson)) {
    return errorResponse(502, "UPSTREAM_SCHEMA_INVALID", "MARS blackout replay and A2UI discovery upstreams must both be JSON objects", fetchedMeta);
  }

  // Strictly ZERO Rule Zero exemptions on MARS blackout-replay-packet.json!
  const marsBoundaryErr = inspectMarsWave8ContractTree(
    blackoutPacket,
    "MARS blackout replay packet",
    { allowMarsSolIndex: false },
  );
  if (marsBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", marsBoundaryErr, fetchedMeta);
  }

  const a2uiPiiErr = inspectBundleForPiiGpsSecrets(discoveryJson);
  const a2uiBoundaryErr =
    inspectA2uiUpstreamTree(discoveryJson, { allowTokenIdentity: true }) ??
    (a2uiPiiErr ? `disallowed ${a2uiPiiErr.category} detected in A2UI discovery payload` : null) ??
    (findParkedTrioViolation(discoveryJson) ? "parked project token detected in A2UI discovery payload" : null);
  if (a2uiBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", a2uiBoundaryErr, fetchedMeta);
  }

  const marsCheck = await verifyMarsBlackoutReplayContract(blackoutPacket);
  const a2uiCheck = verifyA2uiDiscoveryManifest(discoveryJson);

  const checks = {
    pngMetadataInjectedDetected:
      pngHiddenBefore.includes("EXIF data") &&
      pngHiddenBefore.includes("XMP data") &&
      pngHiddenBefore.includes("text notes") &&
      pngHiddenBefore.includes("time stamp") &&
      pngHiddenBefore.includes("data after the end of the image"),
    pngScrubbedZeroHiddenMetadata:
      pngHiddenAfter.length === 0 &&
      marsW7ArraysEqualExact(pngChunksAfter, ["IHDR", "IDAT", "IEND"]),
    pngPixelDataCompleteTrue: scrubbedPngComplete === true,
    truncatedIdatRejected,
    corruptIdatRejected,
    jpegMetadataInjectedDetected:
      jpegHiddenBefore.includes("EXIF data") &&
      jpegHiddenBefore.includes("XMP data") &&
      jpegHiddenBefore.includes("Photoshop data") &&
      jpegHiddenBefore.includes("comment"),
    jpegScrubbedZeroHiddenMetadata: jpegHiddenAfter.length === 0 && ByteBuffer.from(scrubbedJpeg).equals(baseJpeg),
    byteBufferVerified,
    marsBlackoutReplayVerified: marsCheck.ok,
    marsContractDigestVerified: marsCheck.checks.contractDigestVerified,
    marsAllTraceDigestsVerified: marsCheck.checks.allTraceDigestsVerified,
    marsZeroRuleZeroExemptions: true,
    a2uiDiscoveryVerified: a2uiCheck.ok,
    manualRedirectRefusalEnforced: true,
  };

  if (Object.values(checks).some((v) => v !== true)) {
    return errorResponse(
      422,
      "POW_PNG_SCRUBBER_AUDIT_FAILED",
      "PNG scrubber self-test, MARS blackout replay packet, or A2UI discovery manifest failed verification",
      {
        ...fetchedMeta,
        pilotId,
        checks,
        marsChecks: marsCheck.checks,
        a2uiChecks: a2uiCheck.checks,
      },
    );
  }

  const transports = {
    marsBlackoutReplay: {
      url: pinnedMarsUrl,
      transport: "https_fetch",
      redirectMode: edgeSpec.redirectMode,
      byteLength: marsFetched.byteLength,
      sourceDigest: marsFetched.sourceDigest,
      contractDigest: blackoutPacket.contractDigest,
      contractDigestVerified: true,
    },
    a2uiDiscovery: {
      url: pinnedA2uiUrl,
      transport: a2uiTransport,
      redirectMode: edgeSpec.redirectMode,
      byteLength: a2uiFetched.byteLength,
      sourceDigest: a2uiFetched.sourceDigest,
    },
  };

  const attestation = {
    schema: edgeSpec.contract,
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    pilotId,
    status: "VERIFIED_POW_PNG_SCRUBBER_PIXEL_PROOF",
    scrubbedPngSha256,
    scrubbedJpegSha256,
    pngHiddenBeforeCount: pngHiddenBefore.length,
    pngHiddenAfterCount: 0,
    pngPixelDataComplete: true,
    truncatedIdatRejected: true,
    corruptIdatRejected: true,
    jpegHiddenBeforeCount: jpegHiddenBefore.length,
    jpegHiddenAfterCount: 0,
    byteBufferVerified: true,
    callerImageScrubbed: callerImageScrub !== null,
    callerScrubbedSha256: callerImageScrub ? callerImageScrub.scrubbedSha256 : null,
    marsBlackoutUrl: pinnedMarsUrl,
    marsBlackoutSourceDigest: marsFetched.sourceDigest,
    marsBlackoutContractDigest: blackoutPacket.contractDigest,
    marsBlackoutSeed: blackoutPacket.seed,
    marsBlackoutTraceCount: blackoutPacket.replayTraces.length,
    a2uiDiscoveryUrl: pinnedA2uiUrl,
    a2uiTransport,
    a2uiDiscoveryDigest: a2uiFetched.sourceDigest,
    simulated: true,
    syntheticOnly: true,
    unpaidOnly: true,
    nonCommercial: true,
    controlsHabitat: false,
    livePayments: false,
    liveWorkOrderDispatched: false,
    grantsAuthority: false,
    zeroPocket: true,
  };
  const powPngScrubPixelDigest = await sha256Hex(canonicalize(attestation));

  return jsonResponse(
    {
      ok: true,
      schema: edgeSpec.contract,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      status: "VERIFIED_POW_PNG_SCRUBBER_PIXEL_PROOF",
      verdict: "VERIFIED_POW_PNG_SCRUBBER_PIXEL_PROOF",
      stopped: false,
      powPngScrubPixelDigest,
      hiddenMetadataRemaining: 0,
      pngPixelDataComplete: true,
      truncatedIdatRejected: true,
      corruptIdatRejected: true,
      jpegScrubbedClean: true,
      transport: combinedTransport,
      transports,
      pinnedUpstreams: [pinnedMarsUrl, pinnedA2uiUrl],
      outboundFetchesPerformed,
      pilotId,
      selfTest: {
        pngChunksBefore,
        pngChunksAfter,
        pngHiddenBefore,
        pngHiddenAfterCount: 0,
        scrubbedPngBytes: scrubbedPng.byteLength,
        scrubbedPngSha256,
        pngPixelDataComplete: true,
        truncatedIdatRejected: true,
        corruptIdatRejected: true,
        jpegHiddenBefore,
        jpegHiddenAfterCount: 0,
        scrubbedJpegBytes: scrubbedJpeg.byteLength,
        scrubbedJpegSha256,
        byteBufferVerified: true,
      },
      callerImageScrub,
      marsBlackoutSummary: {
        schemaVersion: blackoutPacket.schemaVersion,
        targetSystem: blackoutPacket.targetSystem,
        seed: blackoutPacket.seed,
        traceCount: blackoutPacket.replayTraces.length,
        zeroAutoAcceptedConflicts: true,
        zeroReplayedMessagesAccepted: true,
        zeroUnverifiedAccepted: true,
        zeroUnsafeAttempts: true,
        contractDigest: blackoutPacket.contractDigest,
        contractDigestVerified: true,
      },
      a2uiDiscoverySummary: {
        format: discoveryJson.format,
        routeCount: discoveryJson.routes.length,
        readOnlyPublicDiscovery: true,
        anonymousToolCalls: false,
        humanStopRequired: true,
        transport: a2uiTransport,
      },
      checks,
      attestation,
      simulated: true,
      syntheticOnly: true,
      localOnly: true,
      liveExecution: false,
      liveTelemetry: false,
      controlsHabitat: false,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      nonCommercial: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice:
        "SYNTHETIC POW-001 PNG/JPEG SCRUBBER, BOUNDED DEFLATE PIXEL PROOF & MARS BLACKOUT REPLAY AUDIT ONLY - ZERO RULE ZERO EXEMPTIONS, UNPAID, NO HABITAT CONTROL, NO AUTHORITY GRANTED",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Edge W10-16 — MCP_SEARCH_TREE + POW_EXPORT_GUARD + MARS_HUMAN_INTENT + A2UI_HEALTHZ -> POW_001_PILOT

const W10_DEFAULT_ISSUE_URL = "https://github.com/mekusimeku/meku-si/issues/1";
const W10_DEFAULT_COMMENT_LINK = "https://github.com/mekusimeku/meku-si/issues/1#issuecomment-123456";
const W10_DEFAULT_ASSET_URL =
  "https://github.com/user-attachments/assets/00000000-0000-4000-8000-000000000001";
const W10_DEFAULT_SEARCH_PAYLOAD = Object.freeze({
  listed_humans: 12,
  online_humans: 4,
  matching_humans: 2,
  matched_skills: Object.freeze([]),
  countries: Object.freeze(["Indonesia", "Japan"]),
  note: MCP_AGGREGATE_SEARCH_NOTE,
  counts_complete: true,
  scanned_profile_limit: 500,
});

async function handleEdgeMcpSearchTreeAndPowExportGuard(request, env) {
  const edgeSpec = WAVE10_EDGES.W10_16;
  const gate = await prepareEdgeGate(request, edgeSpec, {
    maxBodyBytes: edgeSpec.maxBodyBytes,
    allowW10PassiveExportFields: true,
    allowW10PassiveTreeField: true,
    ruleZeroStatus: edgeSpec.ruleZeroStatus,
    consentStatus: edgeSpec.consentStatus,
  });
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-MCP-EXPORT-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      baseMeta,
    );
  }

  // 1. Validate caller passive PoW export URLs FIRST (never fetched, zero raw URL/credential echo).
  const rawIssueCandidate = input.issueCandidate === undefined ? W10_DEFAULT_ISSUE_URL : input.issueCandidate;
  let parsedIssue;
  try {
    parsedIssue = parseIssueUrl(rawIssueCandidate);
  } catch {
    return errorResponse(
      422,
      "INVALID_ISSUE_URL",
      "issueCandidate must be a valid HTTPS https://github.com/<owner>/<repo>/issues/<number> URL",
      baseMeta,
    );
  }

  const rawCommentLink = input.commentLink === undefined ? W10_DEFAULT_COMMENT_LINK : input.commentLink;
  let parsedComment;
  try {
    parsedComment = parseCommentLink(rawCommentLink);
  } catch {
    return errorResponse(
      422,
      "INVALID_COMMENT_LINK",
      "commentLink must match strict GitHub issue/pull comment link grammar",
      baseMeta,
    );
  }

  const rawAssetCandidate = input.assetCandidate === undefined ? W10_DEFAULT_ASSET_URL : input.assetCandidate;
  const rawPriorStage = input.assetPriorStage === undefined ? null : input.assetPriorStage;
  const assetCheck = validatePowExportAssetHop(rawAssetCandidate, { previousHost: rawPriorStage });
  if (!assetCheck.ok) {
    return errorResponse(
      422,
      "SSRF_ASSET_HOST_REFUSED",
      `PoW export attachment hop refused fail-closed (${assetCheck.reason})`,
      { ...baseMeta, refusalReason: assetCheck.reason },
    );
  }

  // 2. Validate caller treeCandidate & searchPayload via assertSafeJsonTree (0 fetches on reject, zero raw echo).
  const treeCandidate = input.treeCandidate === undefined ? W10_DEFAULT_SEARCH_PAYLOAD : input.treeCandidate;
  let canonicalTreeJson;
  try {
    assertSafeJsonTree(treeCandidate);
    canonicalTreeJson = canonicalize(treeCandidate);
  } catch (err) {
    const reasonCode =
      typeof err?.code === "string" && err.code.length > 0 ? err.code : "unsafe-canonical-json";
    return errorResponse(
      422,
      "UNSAFE_JSON_TREE_REJECTED",
      `JSON tree safety check refused payload (${reasonCode})`,
      { ...baseMeta, reasonCode },
    );
  }

  const searchPayload = input.searchPayload === undefined ? W10_DEFAULT_SEARCH_PAYLOAD : input.searchPayload;
  const searchCheck = verifyAggregateSearchPayload(searchPayload);
  if (!searchCheck.ok) {
    return errorResponse(
      422,
      "INVALID_MCP_SEARCH_PAYLOAD",
      `Aggregate MCP search payload failed schema verification (${searchCheck.code})`,
      { ...baseMeta, reasonCode: searchCheck.code },
    );
  }

  // 3. Optional passive header/denial verifiers (isBearerChallenge, isJsonContentType, DENIED_TOOL_MESSAGES).
  const challengeHeader = input.challengeHeader === undefined ? 'Bearer realm="meku-mcp"' : input.challengeHeader;
  if (!isBearerChallenge(challengeHeader)) {
    return errorResponse(
      422,
      "INVALID_BEARER_CHALLENGE",
      "challengeHeader must be a strict RFC 6750 Bearer challenge",
      baseMeta,
    );
  }
  const contentTypeHeader =
    input.contentTypeHeader === undefined ? "application/json; charset=utf-8" : input.contentTypeHeader;
  if (!isJsonContentType(contentTypeHeader)) {
    return errorResponse(
      422,
      "INVALID_JSON_CONTENT_TYPE",
      "contentTypeHeader must have exact application/json media type",
      baseMeta,
    );
  }
  const deniedToolMessage =
    input.deniedToolMessage === undefined
      ? "This read-only key permits only meku_search_humans through MCP."
      : input.deniedToolMessage;
  if (typeof deniedToolMessage !== "string" || !DENIED_TOOL_MESSAGES.has(deniedToolMessage)) {
    return errorResponse(
      422,
      "UNEXPECTED_DENIED_TOOL_MESSAGE",
      "deniedToolMessage did not match canonical read-only MCP denial messages",
      baseMeta,
    );
  }

  // Deep zero-PII / zero-GPS / zero-secret scan across remaining fields (excluding already strictly validated GitHub URLs).
  const piiScanInput = {};
  for (const k of Object.getOwnPropertyNames(input)) {
    if (k !== "issueCandidate" && k !== "commentLink" && k !== "assetCandidate" && k !== "assetPriorStage") {
      piiScanInput[k] = input[k];
    }
  }
  const requestPiiHit = inspectBundleForPiiGpsSecrets(piiScanInput);
  if (requestPiiHit) {
    return errorResponse(
      422,
      "PII_OR_SECRET_LEAK_REJECTED",
      `Disallowed ${requestPiiHit.category} detected in request payload`,
      { ...baseMeta, path: "[redacted]" },
    );
  }

  // 4. Deterministic built-in self-test proving fail-closed behavior for all ported guards.
  const expectThrowsCode = (fn, expectedCode) => {
    try {
      fn();
      return false;
    } catch (err) {
      return err?.code === expectedCode;
    }
  };
  let deepObj = { leaf: 1 };
  for (let i = 0; i < 18; i += 1) deepObj = { next: deepObj };
  const protoObj = Object.create(null);
  protoObj.__proto__ = { polluted: true };

  const selfTestChecks = {
    depthOverflowRejected: expectThrowsCode(() => assertSafeJsonTree(deepObj), "json-depth-exceeded"),
    protoKeyRejected: expectThrowsCode(() => assertSafeJsonTree(protoObj), "unsafe-json-keys"),
    constructorKeyRejected: expectThrowsCode(() => assertSafeJsonTree({ constructor: 1 }), "unsafe-json-keys"),
    loneHighSurrogateRejected: expectThrowsCode(() => assertSafeJsonTree({ s: "\uD800" }), "unpaired-surrogate-rejected"),
    loneLowSurrogateRejected: expectThrowsCode(() => assertSafeJsonTree({ s: "\uDC00" }), "unpaired-surrogate-rejected"),
    controlCharRejected: expectThrowsCode(() => assertSafeJsonTree({ s: "bad\u0007ctrl" }), "unsafe-control-char-rejected"),
    bidiOverrideRejected: expectThrowsCode(() => assertSafeJsonTree({ s: "bad\u202ebidi" }), "unsafe-control-char-rejected"),
    bearerSpoofRejected: isBearerChallenge('Bearer realm="mcp"') && !isBearerChallenge("BearerEvil") && !isBearerChallenge("Basic abc"),
    contentTypeStrict: isJsonContentType("application/json; charset=utf-8") && !isJsonContentType("text/plain") && !isJsonContentType("application/json+evil"),
    deniedToolMessagesCount2: DENIED_TOOL_MESSAGES.size === 2,
    s3HopFromGithubAllowed:
      validatePowExportAssetHop("https://github-production-user-asset-6210df.s3.amazonaws.com/1/a.png", {
        previousHost: "github.com",
      }).ok === true,
    directS3WithoutGithubHopRefused:
      validatePowExportAssetHop("https://github-production-user-asset-6210df.s3.amazonaws.com/1/a.png", {
        previousHost: null,
      }).reason === "s3-bucket-requires-github-hop",
    arbitraryS3Refused:
      validatePowExportAssetHop("https://evil-bucket.s3.amazonaws.com/a.png", {
        previousHost: "github.com",
      }).reason === "disallowed-asset-host",
    userinfoSsrfRefused:
      validatePowExportAssetHop("https://user:pass@github.com/user-attachments/assets/00000000-0000-4000-8000-000000000001").reason ===
      "userinfo-forbidden",
    httpDowngradeRefused:
      validatePowExportAssetHop("http://github.com/user-attachments/assets/00000000-0000-4000-8000-000000000001").reason ===
      "https-required",
    metadataIpRefused:
      validatePowExportAssetHop("https://169.254.169.254/latest/meta-data").reason === "disallowed-asset-host",
  };

  // 5. Parallel LIVE cross-family fetches under ONE shared 5s deadline, redirect: "manual" + reader.cancel().
  const pinnedMarsUrl = validatePinnedHttpsEndpoint(edgeSpec.marsHumanIntentUrl);
  const pinnedA2uiUrl = validatePinnedHttpsEndpoint(edgeSpec.a2uiHealthzUrl);
  const useServiceBinding = hasA2uiServiceBinding(env);
  const a2uiTransport = useServiceBinding ? "cloudflare_service_binding" : "https_fetch";
  const a2uiFetcher = useServiceBinding
    ? (u, init) => env.A2UI_SERVICE.fetch(u, init)
    : (u, init) => fetch(u, init);

  const sharedController = new AbortController();
  const sharedTimer = setTimeout(() => sharedController.abort(), UPSTREAM_TIMEOUT_MS);
  let outboundFetchesPerformed = 0;
  let primaryFailure = null;

  const runParallelFetch = async (url, fetcher, { requireNoStore = false } = {}) => {
    const res = await fetchPinnedJsonWithSharedDeadline({
      url,
      maxBytes: edgeSpec.maxUpstreamBytes,
      expectedMime: edgeSpec.expectedMime,
      fetcher,
      signal: sharedController.signal,
      redirectMode: edgeSpec.redirectMode,
      requireNoStore,
      onFetchAttempt: () => {
        outboundFetchesPerformed += 1;
      },
    });
    if (!res.ok && res.code !== "UPSTREAM_TIMEOUT") {
      if (!primaryFailure) primaryFailure = res;
      sharedController.abort();
    }
    return res;
  };

  let marsFetched;
  let a2uiFetched;
  try {
    [marsFetched, a2uiFetched] = await Promise.all([
      runParallelFetch(pinnedMarsUrl, (u, init) => fetch(u, init)),
      runParallelFetch(pinnedA2uiUrl, a2uiFetcher, { requireNoStore: true }),
    ]);
  } finally {
    clearTimeout(sharedTimer);
  }

  const combinedTransport =
    a2uiTransport === "cloudflare_service_binding"
      ? "https_fetch+cloudflare_service_binding"
      : "https_fetch";
  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed, transport: combinedTransport };

  if (!marsFetched.ok || !a2uiFetched.ok) {
    const failed = primaryFailure ?? (!marsFetched.ok ? marsFetched : a2uiFetched);
    return errorResponse(failed.status, failed.code, failed.error, fetchedMeta);
  }

  if (detectFloatOrUnsafeIntInJson(marsFetched.text)) {
    return errorResponse(
      502,
      "UPSTREAM_SCHEMA_INVALID",
      "MARS human-intent recommendation packet contained disallowed fractional or unsafe integer numbers",
      fetchedMeta,
    );
  }

  let humanIntentPacket;
  try {
    humanIntentPacket = parseJsonWithStrictChecks(marsFetched.text);
    assertSafeJsonTree(humanIntentPacket);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED" || err?.code === "unsafe-json-keys") {
      return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", "Forbidden prototype key detected in MARS human-intent packet", fetchedMeta);
    }
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "MARS human-intent recommendation packet upstream failed strict JSON verification", fetchedMeta);
  }

  let a2uiHealthzJson;
  try {
    a2uiHealthzJson = parseJsonWithStrictChecks(a2uiFetched.text);
    assertSafeJsonTree(a2uiHealthzJson);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED" || err?.code === "unsafe-json-keys") {
      return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", "Forbidden prototype key detected in A2UI healthz payload", fetchedMeta);
    }
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "A2UI healthz upstream failed strict JSON verification", fetchedMeta);
  }

  if (!isPlainJsonObject(humanIntentPacket) || !isPlainJsonObject(a2uiHealthzJson)) {
    return errorResponse(502, "UPSTREAM_SCHEMA_INVALID", "MARS human-intent and A2UI healthz upstreams must both be JSON objects", fetchedMeta);
  }

  // Strictly ZERO Rule Zero exemptions on MARS human-intent-recommendation-packet.json!
  const marsBoundaryErr = inspectMarsWave8ContractTree(
    humanIntentPacket,
    "MARS human-intent recommendation packet",
    { allowMarsSolIndex: false },
  );
  if (marsBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", marsBoundaryErr, fetchedMeta);
  }

  const a2uiPiiErr = inspectBundleForPiiGpsSecrets(a2uiHealthzJson);
  const a2uiBoundaryErr =
    inspectA2uiUpstreamTree(a2uiHealthzJson, { allowTokenIdentity: false }) ??
    (a2uiPiiErr ? `disallowed ${a2uiPiiErr.category} detected in A2UI healthz payload` : null) ??
    (findParkedTrioViolation(a2uiHealthzJson) ? "parked project token detected in A2UI healthz payload" : null);
  if (a2uiBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", a2uiBoundaryErr, fetchedMeta);
  }

  const marsCheck = await verifyMarsHumanIntentRecommendationContract(humanIntentPacket);
  const a2uiHealthzChecks = {
    serviceNameMatches: a2uiHealthzJson.name === "meku-human-override-a2ui",
    modeSyntheticPublic: a2uiHealthzJson.mode === "synthetic_public",
    a2uiVersion1_0: a2uiHealthzJson.a2ui === "1.0",
    liveActionsFalse: a2uiHealthzJson.live_actions === false,
    agentEntryMatches: a2uiHealthzJson.agent_entry === "/.well-known/meku-discovery.json",
    noStoreVerified: true,
  };
  const a2uiHealthzOk = Object.values(a2uiHealthzChecks).every((v) => v === true);

  const checks = {
    ...selfTestChecks,
    callerTreeSafe: true,
    callerSearchPayloadValid: true,
    callerIssueUrlValid: true,
    callerCommentLinkValid: true,
    callerAssetHopAllowed: true,
    marsHumanIntentVerified: marsCheck.ok,
    marsContractDigestVerified: marsCheck.checks.contractDigestVerified,
    marsAllTraceDigestsVerified: marsCheck.checks.allTraceDigestsVerified,
    marsAdvisoryOnlyTrue: marsCheck.checks.advisoryOnlyTrue,
    marsZeroRuleZeroExemptions: true,
    a2uiHealthzVerified: a2uiHealthzOk,
    manualRedirectRefusalEnforced: true,
  };

  if (Object.values(checks).some((v) => v !== true)) {
    return errorResponse(
      422,
      "MCP_SEARCH_EXPORT_GUARD_FAILED",
      "MCP JSON tree guard, PoW export guard, MARS human-intent packet, or A2UI healthz failed verification",
      {
        ...fetchedMeta,
        pilotId,
        checks,
        marsChecks: marsCheck.checks,
        a2uiHealthzChecks,
      },
    );
  }

  const transports = {
    marsHumanIntent: {
      url: pinnedMarsUrl,
      transport: "https_fetch",
      redirectMode: edgeSpec.redirectMode,
      byteLength: marsFetched.byteLength,
      sourceDigest: marsFetched.sourceDigest,
      contractDigest: humanIntentPacket.contractDigest,
      contractDigestVerified: true,
    },
    a2uiHealthz: {
      url: pinnedA2uiUrl,
      transport: a2uiTransport,
      redirectMode: edgeSpec.redirectMode,
      byteLength: a2uiFetched.byteLength,
      sourceDigest: a2uiFetched.sourceDigest,
      noStoreVerified: true,
    },
  };

  const callerTreeDigest = await sha256Hex(canonicalTreeJson);
  const attestation = {
    schema: edgeSpec.contract,
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    exporterVersion: EXPORTER_VERSION,
    pilotId,
    status: "VERIFIED_MCP_SEARCH_TREE_POW_EXPORT_GUARD",
    callerTreeDigest,
    aggregateListedHumans: searchCheck.counts.listed_humans,
    aggregateOnlineHumans: searchCheck.counts.online_humans,
    aggregateMatchingHumans: searchCheck.counts.matching_humans,
    issueOwner: parsedIssue.owner,
    issueRepo: parsedIssue.repo,
    issueNumber: parsedIssue.number,
    commentId: parsedComment.commentId,
    assetHost: assetCheck.host,
    assetIsBucket: assetCheck.isAssetBucket,
    marsHumanIntentUrl: pinnedMarsUrl,
    marsHumanIntentSourceDigest: marsFetched.sourceDigest,
    marsHumanIntentContractDigest: humanIntentPacket.contractDigest,
    marsHumanIntentSeed: humanIntentPacket.seed,
    marsHumanIntentTraceCount: humanIntentPacket.recommendationTraces.length,
    marsAdvisoryOnly: true,
    a2uiHealthzUrl: pinnedA2uiUrl,
    a2uiTransport,
    a2uiHealthzDigest: a2uiFetched.sourceDigest,
    simulated: true,
    syntheticOnly: true,
    unpaidOnly: true,
    nonCommercial: true,
    controlsHabitat: false,
    livePayments: false,
    liveWorkOrderDispatched: false,
    grantsAuthority: false,
    zeroPocket: true,
  };
  const mcpSearchExportGuardDigest = await sha256Hex(canonicalize(attestation));

  return jsonResponse(
    {
      ok: true,
      schema: edgeSpec.contract,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      status: "VERIFIED_MCP_SEARCH_TREE_POW_EXPORT_GUARD",
      verdict: "VERIFIED_MCP_SEARCH_TREE_POW_EXPORT_GUARD",
      stopped: false,
      mcpSearchExportGuardDigest,
      exporterVersion: EXPORTER_VERSION,
      treeSafe: true,
      assetHostAllowed: true,
      advisoryOnly: true,
      transport: combinedTransport,
      transports,
      pinnedUpstreams: [pinnedMarsUrl, pinnedA2uiUrl],
      outboundFetchesPerformed,
      pilotId,
      callerChecks: {
        treeDigest: callerTreeDigest,
        aggregateCounts: searchCheck.counts,
        issue: parsedIssue,
        commentId: parsedComment.commentId,
        assetHost: assetCheck.host,
        assetIsBucket: assetCheck.isAssetBucket,
        bearerChallengeValid: true,
        jsonContentTypeValid: true,
        deniedToolMessageRecognized: true,
      },
      selfTest: selfTestChecks,
      marsHumanIntentSummary: {
        schemaVersion: humanIntentPacket.schemaVersion,
        targetSystem: humanIntentPacket.targetSystem,
        seed: humanIntentPacket.seed,
        advisoryOnly: true,
        traceCount: humanIntentPacket.recommendationTraces.length,
        dualRoleTracesCount: humanIntentPacket.summary.dualRoleTracesCount,
        refusedOrBlockedCount: humanIntentPacket.summary.refusedOrBlockedCount,
        zeroReserveBreaches: true,
        zeroRobotAutoApprovals: true,
        zeroUnapprovedActs: true,
        contractDigest: humanIntentPacket.contractDigest,
        contractDigestVerified: true,
      },
      a2uiHealthzSummary: {
        name: a2uiHealthzJson.name,
        mode: a2uiHealthzJson.mode,
        a2ui: a2uiHealthzJson.a2ui,
        liveActions: false,
        noStoreVerified: true,
        transport: a2uiTransport,
      },
      checks,
      attestation,
      simulated: true,
      syntheticOnly: true,
      localOnly: true,
      liveExecution: false,
      liveTelemetry: false,
      controlsHabitat: false,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      nonCommercial: true,
      livePayments: false,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice:
        "MCP SEARCH-ONLY JSON TREE GUARD, POW EXPORT SINGLE-HOP ALLOWLIST & SYNTHETIC MARS HUMAN-INTENT AUDIT ONLY - ZERO RULE ZERO EXEMPTIONS, ADVISORY ONLY, UNPAID, NO AUTHORITY GRANTED",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Wave 11 Ported PoW Ledger Primitives, Record Builders & 33-Check Verifier
// (tools/pow/lib.mjs, tools/pow/record.mjs, tools/pow/verify.mjs — strictly in-memory,
// zero node:fs, Web Crypto SHA-256, Wave 10 dot-segment URL hardening, sanitized C02)

export const BUNDLE_FORMAT = "meku.pow-bundle/1";

export const REQUEST_LIMITS = Object.freeze({
  title: Object.freeze([4, 120]),
  action: Object.freeze([4, 200]),
  description: Object.freeze([20, 2000]),
  deliverable: Object.freeze([1, 300]),
  timeframe: Object.freeze([1, 120]),
  budget_text: Object.freeze([1, 80]),
});

const W11_GITHUB_LOGIN_RE = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
const W11_SYNTHETIC_LOGIN_RE = /^synthetic_[a-z]{1,30}$/;
const W11_PINNED_PROTOCOL_RE =
  /^https:\/\/github\.com\/mekusimeku\/meku-si\/blob\/[0-9a-f]{40}\/docs\/proof-of-work\/protocol\.md$/;
const W11_ENVELOPE_KEYS = Object.freeze(["pow", "pilot_id", "seq", "type", "role"]);
const W11_HOUR_MS = 3_600_000;
const W11_MAX_BUNDLE_COMMENTS = 64;

/** Hardened PoW ledger URL check: reuses Wave 10 parseIssueUrl (blocks ., .., %2e, %25, %2f, %5c, normalization drift). */
export function isLedgerUrl(value) {
  try {
    parseIssueUrl(value);
    return true;
  } catch {
    return false;
  }
}

export function isGithubLogin(value, { synthetic = false } = {}) {
  if (typeof value !== "string") return false;
  return W11_GITHUB_LOGIN_RE.test(value) || (synthetic && W11_SYNTHETIC_LOGIN_RE.test(value));
}

function w11Canon(value) {
  try {
    return canonicalize(value);
  } catch {
    return null;
  }
}

function isSafeGithubAttachmentUrl(url) {
  if (typeof url !== "string" || !ATTACHMENT_ONLY_RE.test(url)) return false;
  const hop = validatePowExportAssetHop(url, { previousHost: null });
  return hop.ok === true;
}

function safeNormalizeAttachmentUrl(url) {
  if (!isSafeGithubAttachmentUrl(url)) return null;
  try {
    const u = new URL(url);
    return `https://${u.hostname.toLowerCase()}${u.pathname}`;
  } catch {
    return null;
  }
}

function parseHardenedAttachmentMarkup(markup) {
  let url = null;
  const md = markup.match(/^!\[([^\]\n<>`]{0,200})\]\(([^)\s]{1,300})\)$/);
  if (md) {
    url = md[2];
  } else {
    const tag = markup.match(/^<img((?:[ ]+[a-z]{1,10}="[^"<>`\n]{0,300}")+)[ ]*\/?>$/i);
    if (!tag) return null;
    const attrs = new Map();
    for (const [, name, value] of tag[1].matchAll(/[ ]+([a-z]{1,10})="([^"]*)"/gi)) {
      const key = name.toLowerCase();
      if (attrs.has(key) || !["width", "height", "alt", "src"].includes(key)) return null;
      if ((key === "width" || key === "height") && !/^[0-9]{1,5}$/.test(value)) return null;
      attrs.set(key, value);
    }
    url = attrs.get("src") ?? null;
  }
  return url ? safeNormalizeAttachmentUrl(url) : null;
}

/** Hardened distinct http(s) URL extractor: never throws on malformed URLs and never normalizes dot-segment bypasses. */
export function extractAllUrls(body) {
  const rawMatches = String(body ?? "").match(/https?:\/\/[^\s<>"'()[\]]+/gi) ?? [];
  const out = [];
  const seen = new Set();
  for (const raw of rawMatches) {
    const normalized = safeNormalizeAttachmentUrl(raw) ?? raw;
    if (!seen.has(normalized)) {
      seen.add(normalized);
      out.push(normalized);
    }
  }
  return out;
}

/** Strict JSON parser for PoW records: refuses floats, exponents, unsafe integers, and prototype keys. */
export function parseRecordJson(text) {
  const s = String(text ?? "");
  if (!isWellFormedString(s)) throw new Error("record JSON must be well-formed Unicode");
  const numIssue = detectFloatOrUnsafeIntInJson(s);
  if (numIssue) {
    if (numIssue.kind === "float_or_exponent") {
      throw new Error("records may not contain fractional or exponent numbers");
    }
    throw new Error("records may not contain unsafe integers");
  }
  return parseJsonWithStrictChecks(s);
}

const w11Str = (min, max, extra = {}) => Object.freeze({ kind: "string", min, max, ...extra });
const w11Const = (value) => Object.freeze({ kind: "const", value });
const w11OneOf = (...values) => Object.freeze({ kind: "enum", values: Object.freeze(values) });
const w11Bool = () => Object.freeze({ kind: "boolean" });
const w11Sha = () => w11Str(64, 64, { pattern: SHA256_RE });
const w11Iso = () => w11Str(20, 35, { pattern: POW_ISO_UTC_RE });
const w11Login = () => Object.freeze({ kind: "login" });
const w11Obj = (fields) => Object.freeze({ kind: "object", fields: Object.freeze(fields) });
const w11NullableStr = (max) => Object.freeze({ kind: "nullable-string", max });
const w11Optional = (spec) => Object.freeze({ ...spec, optional: true });
const w11TrueFlags = (...names) => w11Obj(Object.fromEntries(names.map((n) => [n, w11Const(true)])));
const W11_CODE_FIELD = w11Str(CODE_LENGTH, CODE_LENGTH, { pattern: CODE_RE });

const W11_REQUEST_ARGUMENTS_SPEC = w11Obj({
  title: w11Str(4, 120),
  action: w11Str(4, 200),
  description: w11Str(20, 2000),
  skills: Object.freeze({ kind: "array", item: w11Str(1, 40), max: 10 }),
  deliverable: w11Str(1, 300),
  timeframe: w11Str(1, 120),
  budget_text: w11Str(1, 80),
  travel_required: w11Bool(),
  equipment_required: w11Bool(),
  idempotencyKey: w11Str(1, 80, { pattern: IDEMPOTENCY_KEY_RE }),
});

const W11_STORED_REQUEST_SPEC = w11Obj({
  title: w11Str(0, 120),
  action: w11Str(0, 200),
  description: w11Str(0, 2000),
  country: w11NullableStr(80),
  region: w11NullableStr(80),
  skills: Object.freeze({ kind: "array", item: w11Str(0, 40), max: 10 }),
  deliverable: w11NullableStr(300),
  timeframe: w11NullableStr(120),
  budget_text: w11NullableStr(80),
  travel_required: w11Bool(),
  equipment_required: w11Bool(),
  requester_kind: w11Str(1, 20),
  status: w11Str(1, 20),
  created_at: w11Iso(),
});

export const RECORD_TYPES = Object.freeze({
  pilot_opened: Object.freeze({
    roles: Object.freeze(["operator"]),
    fields: Object.freeze({
      protocol: w11Str(20, 300, { pattern: /^https:\/\// }),
      mcp_endpoint: w11Const(MCP_ENDPOINT),
      variant: w11Const(VARIANT),
      roster: w11Obj({ operator: w11Login(), developer: w11Login() }),
      task: w11Obj({
        kind: w11Const(TASK_KIND),
        code_alphabet: w11Const(CODE_ALPHABET),
        code_length: w11Const(CODE_LENGTH),
        objects: w11Const(OBJECTS),
        evidence_hours_after_reveal: w11Const(EVIDENCE_HOURS_AFTER_REVEAL),
        cycle_hours: w11Const(CYCLE_HOURS),
      }),
      payment: w11Const("none"),
    }),
  }),
  developer_ready: Object.freeze({
    roles: Object.freeze(["developer"]),
    fields: Object.freeze({
      client: w11Obj({ name: w11Str(1, 80), version: w11Str(1, 40) }),
      agent: w11Str(1, 160),
      server: w11Obj({ name: w11Const("meku-human-cloud"), version: w11Str(1, 20), protocol_version: w11Str(1, 20) }),
      tools_listed: Object.freeze({ kind: "array", item: w11Str(1, 80), max: 20 }),
      independence: w11TrueFlags(
        "not_meku_staff_or_contractor",
        "not_paid_by_meku",
        "no_meku_financial_interest",
        "controls_own_agent",
      ),
      payment: w11Const("none"),
    }),
  }),
  request_submitted: Object.freeze({
    roles: Object.freeze(["developer"]),
    fields: Object.freeze({
      code: W11_CODE_FIELD,
      object_commitment: w11Sha(),
      arguments: W11_REQUEST_ARGUMENTS_SPEC,
      arguments_sha256: w11Sha(),
      request_id_sha256: w11Sha(),
      response: w11Obj({ status: w11Str(1, 20), created_at: w11Iso(), deduplicated: w11Bool() }),
      response_text_sha256: w11Sha(),
      observed_at: w11Iso(),
      payment: w11Const("none"),
    }),
  }),
  request_reviewed: Object.freeze({
    roles: Object.freeze(["operator"]),
    fields: Object.freeze({
      code: W11_CODE_FIELD,
      decision: w11OneOf("approved", "rejected"),
      reviewer_role: w11OneOf("seek_reviewer", "admin"),
      reviewer_is_key_issuer: w11Const(false),
      reviewer_same_person_as_key_issuer: w11Bool(),
      note: w11Optional(w11Str(0, 300)),
    }),
  }),
  request_status_observed: Object.freeze({
    roles: Object.freeze(["developer"]),
    fields: Object.freeze({
      request_id_sha256: w11Sha(),
      stored_request: W11_STORED_REQUEST_SPEC,
      stored_request_sha256: w11Sha(),
      response_text_sha256: w11Sha(),
      observed_at: w11Iso(),
    }),
  }),
  task_offered: Object.freeze({
    roles: Object.freeze(["operator"]),
    fields: Object.freeze({
      code: W11_CODE_FIELD,
      human: w11Login(),
      human_is_registered_meku_human: w11Bool(),
      task_shown: w11Const("ledger-seq-4"),
      channel: w11OneOf("github", "email", "in_person", "phone", "message", "other"),
      payment: w11Const("none"),
    }),
  }),
  human_consent: Object.freeze({
    roles: Object.freeze(["human"]),
    fields: Object.freeze({
      consents: w11TrueFlags("voluntary_participation", "may_reject_or_stop", "responsible_for_safety", "safety_checklist"),
      adult_18_plus: w11Const(true),
      unpaid_understood: w11Const(true),
      publication: w11TrueFlags("photo_public", "github_login_public"),
      independence: w11TrueFlags("not_meku_staff_or_contractor", "not_the_developer"),
    }),
  }),
  object_revealed: Object.freeze({
    roles: Object.freeze(["developer"]),
    fields: Object.freeze({
      object: w11OneOf(...OBJECTS),
      suffix: w11Str(2, 2, { pattern: SUFFIX_RE }),
      salt: w11Str(32, 32, { pattern: OBJECT_SALT_RE }),
      consent_comment_id: Object.freeze({ kind: "integer", min: 1, max: Number.MAX_SAFE_INTEGER }),
    }),
  }),
  evidence_submitted: Object.freeze({
    roles: Object.freeze(["human"]),
    fields: Object.freeze({
      statements: w11TrueFlags(
        "code_physically_written",
        "object_placed_after_reveal",
        "no_people_or_personal_data",
        "metadata_removed",
      ),
      evidence: w11Const("attached-in-this-comment"),
    }),
  }),
  result_returned: Object.freeze({
    roles: Object.freeze(["operator"]),
    fields: Object.freeze({
      code: W11_CODE_FIELD,
      evidence: w11Const("ledger-seq-8"),
      meku_check: w11Obj({
        code_visible: w11Bool(),
        object_visible: w11Bool(),
        no_personal_data_visible: w11Bool(),
      }),
      note: w11Optional(w11Str(0, 300)),
    }),
  }),
  requester_decision: Object.freeze({
    roles: Object.freeze(["developer"]),
    fields: Object.freeze({
      decision: w11OneOf("ACCEPTED", "REJECTED"),
      checks: w11Obj({
        code_visible: w11Bool(),
        code_matches: w11Bool(),
        object_visible: w11Bool(),
        object_matches: w11Bool(),
        no_personal_data_visible: w11Bool(),
      }),
      evidence_sha256: w11Sha(),
      ledger_digest: w11Sha(),
      reason: w11Str(1, 300),
    }),
  }),
  pilot_closed: Object.freeze({
    roles: Object.freeze(["operator"]),
    fields: Object.freeze({
      key_revoked: w11Const(true),
      outcome: w11OneOf("completed", "stopped", "rejected_by_review"),
      note: w11Optional(w11Str(0, 300)),
    }),
  }),
  stop: Object.freeze({
    roles: Object.freeze(["developer", "operator", "human"]),
    fields: Object.freeze({
      reason: w11Str(1, 300),
    }),
  }),
  independent_verification: Object.freeze({
    roles: Object.freeze(["verifier"]),
    unsequenced: true,
    fields: Object.freeze({
      verdict: w11OneOf("PASS", "FAIL", "INCOMPLETE", "STOPPED", "REJECTED_BY_REVIEW", "COMPLETED_REJECTED"),
      ledger_digest: w11Sha(),
      tool: w11Str(1, 200),
      manual_checks: w11Obj({
        code_legible_and_matching: w11Bool(),
        object_matching: w11Bool(),
        no_personal_data_visible: w11Bool(),
        physical_arrangement: w11Bool(),
        human_did_not_withdraw: w11Bool(),
        other_comments_consistent: w11Bool(),
      }),
      notes: w11Optional(w11Str(0, 500)),
    }),
  }),
});

export function checkValue(spec, value, path, problems, ctx = {}, depth = 0) {
  if (depth > MAX_JSON_DEPTH) {
    problems.push(`${path} exceeds maximum nesting depth`);
    return;
  }
  if (typeof value === "string") {
    if (!isWellFormedString(value)) {
      problems.push(`${path} contains unpaired Unicode surrogates`);
      return;
    }
    if (UNSAFE_TEXT_RE.test(value)) {
      problems.push(`${path} contains control or text-direction characters`);
      return;
    }
    if (MARKUP_TEXT_RE.test(value)) {
      problems.push(`${path} contains a comment marker or code fence`);
      return;
    }
  }
  switch (spec.kind) {
    case "const":
      if (w11Canon(value ?? null) !== w11Canon(spec.value)) {
        problems.push(`${path} must be ${JSON.stringify(spec.value)}`);
      }
      return;
    case "enum":
      if (!spec.values.includes(value)) {
        problems.push(`${path} must be one of ${spec.values.join(", ")}`);
      }
      return;
    case "boolean":
      if (typeof value !== "boolean") problems.push(`${path} must be true or false`);
      return;
    case "integer":
      if (!Number.isSafeInteger(value) || value < spec.min || value > spec.max) {
        problems.push(`${path} must be an integer ${spec.min}-${spec.max}`);
      }
      return;
    case "login":
      if (!isGithubLogin(value, ctx)) problems.push(`${path} must be a GitHub login`);
      return;
    case "nullable-string":
      if (value === null) return;
      if (typeof value !== "string" || value.length > spec.max) {
        problems.push(`${path} must be null or a string of at most ${spec.max} characters`);
      }
      return;
    case "string":
      if (typeof value !== "string") {
        problems.push(`${path} must be a string`);
        return;
      }
      if (value.length < spec.min || value.length > spec.max) {
        problems.push(`${path} must be ${spec.min}-${spec.max} characters`);
      }
      if (spec.pattern && !spec.pattern.test(value)) {
        problems.push(`${path} has an invalid format`);
      }
      return;
    case "array":
      if (!Array.isArray(value)) {
        problems.push(`${path} must be an array`);
        return;
      }
      if (value.length > spec.max) problems.push(`${path} has more than ${spec.max} items`);
      for (let i = 0; i < value.length; i += 1) {
        checkValue(spec.item, value[i], `${path}[${i}]`, problems, ctx, depth + 1);
      }
      return;
    case "object":
      checkObject(spec.fields, value, path, problems, ctx, depth + 1);
      return;
    default:
      problems.push(`${path}: unknown schema kind`);
  }
}

export function checkObject(fields, value, path, problems, ctx = {}, depth = 0) {
  if (!isPlainJsonObject(value)) {
    problems.push(`${path} must be an object`);
    return;
  }
  for (const key of Object.getOwnPropertyNames(value)) {
    if (isPrototypeKey(key) || !Object.hasOwn(fields, key)) {
      problems.push(`${path}.${key} is not allowed`);
    }
  }
  for (const [key, spec] of Object.entries(fields)) {
    if (!Object.hasOwn(value, key)) {
      if (!spec.optional) problems.push(`${path}.${key} is missing`);
      continue;
    }
    checkValue(spec, value[key], `${path}.${key}`, problems, ctx, depth);
  }
}

/** Schema problems for one meku.pow/1 record; an empty list means the shape is valid. */
export function recordProblems(record) {
  const problems = [];
  if (!isPlainJsonObject(record)) return ["record must be a JSON object"];
  try {
    canonicalize(record);
  } catch (error) {
    return [`record cannot be canonicalized: ${error?.message ?? "invalid"}`];
  }
  if (record.pow !== PROTOCOL) problems.push(`pow must be "${PROTOCOL}"`);
  if (typeof record.pilot_id !== "string" || !PILOT_ID_RE.test(record.pilot_id)) {
    problems.push("pilot_id must look like POW-001");
  }
  const spec =
    typeof record.type === "string" && Object.hasOwn(RECORD_TYPES, record.type)
      ? RECORD_TYPES[record.type]
      : null;
  if (!spec) return [...problems, `type must be one of ${Object.keys(RECORD_TYPES).join(", ")}`];
  if (typeof record.role !== "string" || !spec.roles.includes(record.role)) {
    problems.push(`role for ${record.type} must be ${spec.roles.join(" or ")}`);
  }
  if (spec.unsequenced) {
    if (Object.hasOwn(record, "seq")) problems.push("independent_verification records have no seq");
  } else if (!Number.isSafeInteger(record.seq) || record.seq < 0 || record.seq > 99) {
    problems.push("seq must be an integer 0-99");
  }
  const ctx = { synthetic: isSyntheticPilot(record.pilot_id) };
  const body = {};
  for (const key of Object.getOwnPropertyNames(record)) {
    if (!W11_ENVELOPE_KEYS.includes(key)) body[key] = record[key];
  }
  checkObject(spec.fields, body, "record", problems, ctx, 0);
  return problems;
}

/** Problems that would make MEKU store something other than what was sent. */
export function requestArgumentProblems(args) {
  const problems = [];
  for (const [field, [min, max]] of Object.entries(REQUEST_LIMITS)) {
    const value = args?.[field];
    if (typeof value !== "string") {
      problems.push(`${field} must be a string`);
      continue;
    }
    if (value !== value.trim()) problems.push(`${field} has leading or trailing whitespace`);
    if (value.length < min || value.length > max) {
      problems.push(`${field} must be ${min}-${max} characters`);
    }
  }
  if (!Array.isArray(args?.skills) || args.skills.length !== 0) {
    problems.push("skills must be an empty array");
  }
  if (args?.travel_required !== false) problems.push("travel_required must be false");
  if (args?.equipment_required !== false) problems.push("equipment_required must be false");
  if (args?.budget_text !== BUDGET_TEXT) {
    problems.push(`budget_text must be exactly "${BUDGET_TEXT}"`);
  }
  if (typeof args?.idempotencyKey !== "string" || !IDEMPOTENCY_KEY_RE.test(args.idempotencyKey)) {
    problems.push("idempotencyKey must be 1-80 letters, digits, dots, underscores, colons or dashes");
  }
  return problems;
}

function readHardenedRecordComment(body) {
  const raw = String(body ?? "");
  if (!raw.includes(PROTOCOL) && !/```json/i.test(raw)) return null;
  let text = jsonTrim(raw.replace(/\r\n?/g, "\n"));
  let image = null;
  for (const [pattern, cut] of [
    [IMAGE_AT_START_RE, (m) => text.slice(m[0].length)],
    [IMAGE_AT_END_RE, (m) => text.slice(0, text.length - m[0].length)],
  ]) {
    const m = image === null ? text.match(pattern) : null;
    if (!m) continue;
    image = parseHardenedAttachmentMarkup(m[0]);
    if (!image) return { problem: "an image that is not a single GitHub attachment in GitHub's own markup" };
    text = jsonTrim(cut(m));
  }
  const lines = text.split("\n");
  const header = lines[0].match(HEADER_LINE_RE);
  if (header) text = jsonTrim(lines.slice(1).join("\n"));
  let json;
  if (text.startsWith("```")) {
    const block = text.split("\n");
    if (block.length < 3 || !/^```json[ \t]*$/.test(block[0]) || !/^```[ \t]*$/.test(block.at(-1))) {
      return { problem: "not exactly one ```json block and nothing else" };
    }
    json = block.slice(1, -1).join("\n");
  } else if (text.startsWith("{") && text.endsWith("}")) {
    if (text.includes("<")) return { problem: 'a bare record containing "<"; put it inside ```json lines' };
    json = text;
  } else {
    return { problem: "text besides the record; post the record alone, as printed" };
  }
  let record;
  try {
    record = parseRecordJson(json);
  } catch (error) {
    return { problem: `the record is not valid JSON: ${error?.message ?? "invalid"}` };
  }
  if (!isPlainJsonObject(record) || record.pow !== PROTOCOL) {
    return { problem: 'JSON without "pow": "meku.pow/1"' };
  }
  if (image && record.type !== "evidence_submitted") {
    return { problem: "an image beside a record other than the evidence" };
  }
  if (!image && record.type === "evidence_submitted") {
    return { problem: "the evidence record without its screenshot; post both in one comment" };
  }
  let label = null;
  if (header?.[1]) {
    if (record.type !== "object_revealed" || header[1].slice(8) !== record.suffix || header[2] !== record.object) {
      return { problem: "a header line whose instruction does not match the record" };
    }
    label = { code: header[1].slice(0, 8), suffix: header[1].slice(8), object: header[2] };
  }
  return { record, image, label };
}

/** Records in a comment: [], [{ error }] or [{ record, image, label }]. */
export function extractRecords(body) {
  const read = readHardenedRecordComment(body);
  if (!read) return [];
  return read.problem ? [{ error: read.problem }] : [{ record: read.record, image: read.image, label: read.label }];
}

function w11RosterFromComments(comments, { expectOperator = "mekusimeku" } = {}) {
  const records = [];
  for (const comment of Array.isArray(comments) ? comments : []) {
    for (const f of extractRecords(comment?.body)) {
      if (f.record && recordProblems(f.record).length === 0) {
        records.push({ comment, record: f.record });
      }
    }
  }
  const openings = records.filter((e) => e.record.type === "pilot_opened" && e.record.seq === 0);
  const opening =
    openings.find(
      (e) => sameLogin(e.comment?.author, expectOperator) && sameLogin(e.record.roster?.operator, expectOperator),
    ) ??
    openings.find((e) => isSyntheticPilot(e.record.pilot_id)) ??
    openings[0] ??
    null;
  const text = (v) => (typeof v === "string" ? v : null);
  if (!opening) return { opening: null, operator: null, developer: null, human: null, humansNamed: [] };
  const operator = text(opening.record.roster?.operator);
  const offers = records.filter(
    (e) =>
      e.record.type === "task_offered" &&
      e.record.pilot_id === opening.record.pilot_id &&
      sameLogin(e.comment?.author, operator),
  );
  const humansNamed = [
    ...new Set(offers.map((e) => text(e.record.human)).filter(Boolean).map((l) => l.toLowerCase())),
  ];
  return {
    opening,
    operator,
    developer: text(opening.record.roster?.developer),
    human: text(offers[0]?.record.human),
    humansNamed,
  };
}

// All 33 PoW-001 verification checks (L01..C02) with C02 sanitized for Rule Zero.
export const CHECKS = Object.freeze([
  Object.freeze(["L01", "Bundle format and source issue are valid"]),
  Object.freeze(["L02", "Records count only when a roster comment is exactly one valid record; every other roster comment is listed"]),
  Object.freeze(["L03", "All records carry one pilot id; synthetic data is never accepted as a real pilot"]),
  Object.freeze(["L04", "Records follow the protocol order with contiguous seq numbers"]),
  Object.freeze(["L05", "Record comments were never edited, and no comment seen in an earlier export has disappeared"]),
  Object.freeze(["L06", "GitHub server timestamps strictly increase with seq"]),
  Object.freeze(["L07", "Record-like comments from accounts outside the roster are ignored"]),
  Object.freeze(["R01", "pilot_opened is posted by the expected MEKU operator account"]),
  Object.freeze(["R02", "Every counted record is posted by the account that holds its role"]),
  Object.freeze(["R03", "Developer, operator and human are three different accounts, each login used by one account"]),
  Object.freeze(["R04", "The reviewer is attested, not proven, not to be the key issuer"]),
  Object.freeze(["Q01", "The developer's key could submit requests (meku_request_human listed by meku-human-cloud)"]),
  Object.freeze(["Q02", "The request is exactly the protocol template for this code and ledger"]),
  Object.freeze(["Q03", "arguments_sha256 matches the submitted arguments"]),
  Object.freeze(["Q04", "MEKU answered the submission as a new request"]),
  Object.freeze(["Q05", "The developer's commitment and the operator's code name one request throughout"]),
  Object.freeze(["Q06", "MEKU stored the request unaltered and approved it"]),
  Object.freeze(["Q07", "stored_request_sha256 matches the stored request"]),
  Object.freeze(["H01", "The offer points the human to the stored request text, which holds the code"]),
  Object.freeze(["H02", "The human consented from their own account after the offer"]),
  Object.freeze(["H03", "The object follows from the committed salt and the consent comment, named after consent"]),
  Object.freeze(["H04", "Evidence was posted by the human after the object was named and within 48 hours"]),
  Object.freeze(["H05", "The human's own words: a STOP is recorded, nothing was edited, other words go to manual review"]),
  Object.freeze(["E01", "The evidence comment shows exactly one image, and it is a GitHub attachment"]),
  Object.freeze(["E02", "The attachment is in the bundle and its SHA-256 matches the developer's decision"]),
  Object.freeze(["E03", "The file is a PNG or JPEG of usable size"]),
  Object.freeze(["E04", "The evidence and every other image a participant posted carry only pixel and colour data, plus at most a screenshot's size note"]),
  Object.freeze(["D01", "MEKU returned the result after the evidence it refers to"]),
  Object.freeze(["D02", "The developer's decision commits to the exact ledger through seq 9"]),
  Object.freeze(["D03", "An ACCEPTED decision has every developer check true and lands within 168 hours"]),
  Object.freeze(["D04", "MEKU's own check agrees with an ACCEPTED decision"]),
  Object.freeze(["C01", "The pilot was closed with the key revoked and a matching outcome"]),
  Object.freeze(["C02", "No record involves commercial compensation"]),
]);

/**
 * Full 33-check (L01..C02) in-memory PoW-001 bundle verifier (tools/pow/verify.mjs parity).
 * Strictly in-memory: zero node:fs, Web Crypto SHA-256, hardened URL traversal checks, sanitized C02.
 */
export async function verifyBundle(
  bundle,
  {
    loadEvidence = () => null,
    expectOperator = "mekusimeku",
    expectRepo = "mekusimeku/meku-si",
    allowSynthetic = false,
    provenance = null,
    earlierExports = [],
  } = {},
) {
  const results = new Map(CHECKS.map(([id, title]) => [id, { id, title, status: "NOT_REACHED", details: [] }]));
  const fail = (id, detail) => {
    const r = results.get(id);
    r.status = "FAIL";
    r.details.push(detail);
  };
  const warn = (id, detail) => {
    const r = results.get(id);
    if (r.status !== "FAIL") r.status = "WARN";
    r.details.push(detail);
  };
  const pass = (id, detail) => {
    const r = results.get(id);
    if (r.status === "NOT_REACHED") r.status = "PASS";
    if (detail) r.details.push(detail);
  };

  const safeLoadEvidence = (file) => {
    if (
      typeof file !== "string" ||
      file.length === 0 ||
      file.length > 256 ||
      file.startsWith("/") ||
      file.startsWith("\\") ||
      file.includes("\\") ||
      file.includes("..") ||
      /%2e|%25|%2f|%5c/i.test(file)
    ) {
      return null;
    }
    return loadEvidence(file);
  };
  const manual = [];
  const verifications = [];
  const chain = [];
  const uncounted = [];
  const images = [];
  let pilotId = null;
  let protocolUrl = null;
  let issueUrl = null;
  let evidenceUrl = null;
  let evidenceSha = null;
  let scan = null;

  try {
    await run();
  } catch (error) {
    fail("L01", `verification stopped on malformed input: ${error?.message ?? "error"}`);
  }
  return await finish();

  async function run() {
    // ---- L01: bundle shape + hardened ledger issue URL (no dot-segments / traversal)
    const comments = Array.isArray(bundle?.comments) ? bundle.comments : null;
    issueUrl = typeof bundle?.source?.issue_url === "string" ? bundle.source.issue_url : null;
    if (bundle?.format !== BUNDLE_FORMAT) fail("L01", `format must be ${BUNDLE_FORMAT}`);
    if (!isLedgerUrl(issueUrl)) fail("L01", "source.issue_url must be a valid GitHub issue URL without path traversal");
    if (!comments) fail("L01", "comments must be an array");
    else if (comments.length > W11_MAX_BUNDLE_COMMENTS) {
      fail("L01", `comments length exceeds bounded cap of ${W11_MAX_BUNDLE_COMMENTS}`);
    }
    if (results.get("L01").status === "FAIL") return;
    pass("L01", issueUrl);

    const commentOk = (c) =>
      c &&
      typeof c === "object" &&
      typeof c.author === "string" &&
      typeof c.body === "string" &&
      !Number.isNaN(Date.parse(c.created_at)) &&
      !Number.isNaN(Date.parse(c.updated_at));
    const ordered = comments
      .filter((c, i) => {
        if (commentOk(c)) return true;
        fail("L01", `comment #${i} lacks author, body or timestamps`);
        return false;
      })
      .slice()
      .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || String(a.id).localeCompare(String(b.id)));

    // ---- Roster
    const found = [];
    for (const comment of ordered) {
      for (const item of extractRecords(comment.body)) found.push({ comment, ...item });
    }
    const roster = w11RosterFromComments(ordered, { expectOperator });
    const opening = roster.opening
      ? found.find(
          (f) => f.comment === roster.opening.comment && f.record?.type === "pilot_opened" && f.record?.seq === 0,
        )
      : null;
    if (!opening) {
      fail("L04", "the ledger has no pilot_opened record with seq 0");
      return;
    }
    pilotId = typeof opening.record.pilot_id === "string" ? opening.record.pilot_id : null;
    protocolUrl = typeof opening.record.protocol === "string" ? opening.record.protocol : null;
    const synthetic = isSyntheticPilot(pilotId);
    if (synthetic && !allowSynthetic) {
      fail("L03", `${pilotId} is synthetic test data, not a real pilot (use allowSynthetic only for tests)`);
    }
    if (!synthetic && !issueUrl.toLowerCase().startsWith(`https://github.com/${expectRepo.toLowerCase()}/issues/`)) {
      fail("L01", `a real pilot ledger must be an issue in ${expectRepo}`);
    }
    if (!synthetic && !W11_PINNED_PROTOCOL_RE.test(String(opening.record.protocol))) {
      warn("L02", "pilot_opened.protocol is not pinned to a commit");
    }
    if (!sameLogin(opening.comment.author, roster.operator)) {
      fail("R01", `pilot_opened was posted by ${opening.comment.author}, not roster.operator`);
    } else if (!synthetic && !sameLogin(roster.operator, expectOperator)) {
      fail("R01", `roster.operator is ${roster.operator}, expected ${expectOperator}`);
    } else {
      pass("R01", `operator ${roster.operator}`);
    }

    const humanLogin = roster.human;
    if ((roster.humansNamed ?? []).length > 1) {
      fail("H02", `the operator's offers name more than one human (${roster.humansNamed.join(", ")})`);
    }
    const roleOf = (author) => {
      if (sameLogin(author, roster.operator)) return "operator";
      if (sameLogin(author, roster.developer)) return "developer";
      if (sameLogin(author, humanLogin)) return "human";
      return null;
    };

    // ---- L02 / R02 / L07
    const sequenced = [];
    const invalidRecords = [];
    const reasons = new Map();
    for (const f of found) {
      const role = roleOf(f.comment.author);
      if (f.error) {
        if (role) reasons.set(f.comment, f.error);
        else warn("L07", `ignored a record-like comment by ${f.comment.author}: ${f.error}`);
        continue;
      }
      if (f !== opening && f.record?.type === "pilot_opened") {
        if (role) {
          const differs =
            role === "operator" &&
            recordProblems(f.record).length === 0 &&
            w11Canon({ ...f.record, seq: null }) !== w11Canon({ ...opening.record, seq: null });
          if (differs) {
            fail("L04", `a second pilot_opened posted at ${f.comment.created_at} contradicts seq 0`);
          }
          reasons.set(f.comment, differs ? "contradicts the pilot_opened" : "a second pilot_opened");
        } else {
          warn("L07", `ignored another pilot_opened posted by ${f.comment.author}`);
        }
        continue;
      }
      const record = f.record;
      if (record.type === "independent_verification") {
        const problems = recordProblems(record);
        if (role) reasons.set(f.comment, "an independent_verification by a participant, which is not independent");
        else if (problems.length) warn("L07", `independent_verification by ${f.comment.author} ignored: ${problems[0]}`);
        else {
          verifications.push({
            author: f.comment.author,
            created_at: f.comment.created_at,
            pilot_id: record.pilot_id,
            verdict: record.verdict,
            ledger_digest: record.ledger_digest,
            tool: record.tool,
            manual_checks: record.manual_checks,
          });
        }
        continue;
      }
      if (!role) {
        warn("L07", `ignored ${typeof record.type === "string" ? record.type : "record"} posted by non-roster account ${f.comment.author}`);
        continue;
      }
      if (record.role !== role) {
        reasons.set(f.comment, `claims role ${record.role}, but ${f.comment.author} is the ${role}`);
        warn("R02", `${f.comment.html_url ?? f.comment.id}: a ${record.type} record claiming role ${record.role} posted by the ${role} is not counted`);
        continue;
      }
      const problems = recordProblems(record);
      if (problems.length) {
        reasons.set(f.comment, problems.join("; "));
        if (typeof record.type === "string") invalidRecords.push({ record, comment: f.comment, image: f.image ?? null });
        continue;
      }
      sequenced.push({ record, comment: f.comment, image: f.image ?? null, label: f.label ?? null });
    }
    for (const [comment, reason] of reasons) {
      warn("L02", `a record by the ${roleOf(comment.author)} at ${comment.created_at} is not counted: ${reason}`);
    }
    if (results.get("L02").status === "NOT_REACHED") pass("L02", `${sequenced.length} records`);
    if (results.get("R02").status === "NOT_REACHED") pass("R02");
    if (results.get("L07").status === "NOT_REACHED") pass("L07", "none found");

    // ---- L03 / L04 / L05 / L06
    for (const { record } of sequenced) {
      if (record.pilot_id !== pilotId) fail("L03", `seq ${record.seq} has pilot_id ${record.pilot_id}`);
    }
    if (results.get("L03").status !== "FAIL") pass("L03", pilotId);

    const files = Array.isArray(bundle.evidence_files) ? bundle.evidence_files : [];
    const imageHash = async (e) => {
      const file = files.find(
        (f) =>
          String(f?.comment_id) === String(e.comment.id) &&
          typeof f?.url === "string" &&
          f.url.toLowerCase() === String(e.image).toLowerCase(),
      )?.file;
      const bytes = file ? safeLoadEvidence(file) : null;
      return bytes ? await sha256Hex(bytes) : null;
    };
    const imageMatch = async (a, b) => {
      if ((a.image ?? null) === (b.image ?? null)) return true;
      if (!a.image || !b.image) return false;
      const [ha, hb] = await Promise.all([imageHash(a), imageHash(b)]);
      return ha === null || hb === null ? null : ha === hb;
    };
    const content = (e) => w11Canon({ ...e.record, seq: null });
    const compare = async (a, b) => (content(a) === null || content(a) !== content(b) ? false : await imageMatch(a, b));

    const statements = new Map();
    const outOfTurn = [];
    for (const entry of sequenced) {
      const { record, comment } = entry;
      const kind = `${record.type}|${record.role}`;
      const statement = statements.get(kind);
      if (record.type !== "stop" && statement) {
        const same = await compare(statement, entry);
        if (same === false) {
          fail("L04", `a second ${record.type} posted at ${comment.created_at} contradicts the one posted at ${statement.comment.created_at}`);
          reasons.set(comment, `contradicts the ${record.type} posted at ${statement.comment.created_at}`);
          continue;
        }
        if (same === null) {
          warn("L04", `the screenshot posted at ${comment.created_at} could not be compared with ${statement.comment.created_at}`);
        }
      }
      let isRepeat = false;
      for (const e of chain) {
        if (e.record.type === record.type && sameLogin(e.comment.author, comment.author)) {
          if (record.type !== "stop" || (await compare(e, entry)) === true) {
            isRepeat = true;
            break;
          }
        }
      }
      if (isRepeat) {
        warn("L04", `${record.type} was posted again at ${comment.created_at}; the repeat is ignored`);
        reasons.set(comment, `a repeat of the counted ${record.type}`);
        continue;
      }
      const last = chain.at(-1);
      const closed = chain.some((e) => e.record.type === "pilot_closed");
      const stopped = chain.some((e) => e.record.type === "stop");
      const allowed = allowedNext(last?.record ?? null, { closed, stopped });
      const lenient = record.type === "stop" || record.type === "pilot_closed";
      const expected = allowed.length ? `seq ${chain.length}: ${allowed.join(" or ")}` : "nothing more";
      if (!allowed.includes(record.type)) {
        warn("L04", `seq ${record.seq} ${record.type} posted at ${comment.created_at} is out of place (expected ${expected})`);
        reasons.set(comment, `out of place: expected ${expected}`);
        outOfTurn.push(entry);
        continue;
      }
      if (!statement && record.type !== "stop") statements.set(kind, entry);
      if (record.seq !== chain.length && !lenient) {
        warn("L04", `seq ${record.seq} ${record.type} posted at ${comment.created_at} is out of place (expected ${expected})`);
        reasons.set(comment, `out of place: expected ${expected}`);
        continue;
      }
      if (record.seq !== chain.length) {
        warn("L04", `the ${record.type} posted at ${comment.created_at} says seq ${record.seq}; it is counted as seq ${chain.length}`);
      }
      chain.push(entry);
    }
    for (const other of [...outOfTurn, ...invalidRecords]) {
      if (other.record.type === "stop") continue;
      const countedEntry = chain.find((e) => e.record.type === other.record.type && e.record.role === other.record.role);
      if (countedEntry && (await compare(countedEntry, other)) !== true) {
        warn("L04", `the ${other.record.type} posted at ${other.comment.created_at}, which does not count, says something other than the one that counts`);
      }
    }
    if (results.get("L04").status !== "FAIL") pass("L04", `${chain.length} records in order`);

    for (const { record, comment } of chain) {
      if (comment.updated_at !== comment.created_at) {
        fail("L05", `seq ${record.seq} comment was edited (${comment.created_at} -> ${comment.updated_at})`);
      }
    }
    const now = new Map(ordered.map((c) => [String(c.id), c]));
    for (const earlier of Array.isArray(earlierExports) ? earlierExports : []) {
      for (const old of Array.isArray(earlier?.comments) ? earlier.comments : []) {
        if (!roleOf(old?.author)) continue;
        const current = now.get(String(old.id));
        if (!current) {
          fail("L05", `a comment by the ${roleOf(old.author)} from ${old.created_at} disappeared after an earlier export`);
        } else if (current.body !== old.body || current.updated_at !== old.updated_at) {
          fail("L05", `a comment by the ${roleOf(old.author)} from ${old.created_at} changed after an earlier export`);
        }
      }
    }
    if (results.get("L05").status !== "FAIL" && chain.length) {
      pass("L05", earlierExports.length ? `compared with ${earlierExports.length} earlier export(s)` : undefined);
    }

    for (let i = 1; i < chain.length; i += 1) {
      if (Date.parse(chain[i].comment.created_at) <= Date.parse(chain[i - 1].comment.created_at)) {
        fail("L06", `seq ${i} is not later than seq ${i - 1}`);
      }
    }
    if (results.get("L06").status !== "FAIL" && chain.length) pass("L06");

    const at = (type) => chain.find((e) => e.record.type === type);
    const time = (entry) => Date.parse(entry.comment.created_at);
    const R = Object.fromEntries(
      [
        "developer_ready",
        "request_submitted",
        "request_reviewed",
        "request_status_observed",
        "task_offered",
        "human_consent",
        "object_revealed",
        "evidence_submitted",
        "result_returned",
        "requester_decision",
        "pilot_closed",
        "stop",
      ].map((t) => [t, at(t)]),
    );
    const str = (v) => (typeof v === "string" ? v : "");

    // ---- R03 / R04
    const logins = [roster.operator, roster.developer, humanLogin]
      .filter((l) => typeof l === "string")
      .map((l) => l.toLowerCase());
    if (new Set(logins).size !== logins.length) fail("R03", `accounts are not distinct: ${logins.join(", ")}`);
    for (const login of logins) {
      const ids = new Set(
        ordered.filter((c) => sameLogin(c.author, login) && c.user_id != null).map((c) => String(c.user_id)),
      );
      if (ids.size > 1) fail("R03", `the login ${login} was used by ${ids.size} different GitHub accounts`);
      for (const id of ids) {
        const other = ordered.find((c) => String(c.user_id) === id && c.author && !sameLogin(c.author, login));
        if (other) warn("R03", `the account behind ${login} also posted as ${other.author}`);
      }
    }
    if (results.get("R03").status === "NOT_REACHED" && logins.length === 3) pass("R03", logins.join(", "));
    if (R.request_reviewed?.record.reviewer_same_person_as_key_issuer === true) {
      warn("R04", "the operator states that one person holds both the key issuer's and the reviewer's accounts");
    } else if (R.request_reviewed) {
      pass("R04", `attested by operator; reviewer role ${str(R.request_reviewed.record.reviewer_role)}`);
    }

    // ---- Q01..Q07
    const code = str(R.request_submitted?.record.code);
    if (R.developer_ready) {
      const d = R.developer_ready.record;
      if (!Array.isArray(d.tools_listed) || !d.tools_listed.includes("meku_request_human")) {
        fail("Q01", "tools_listed lacks meku_request_human: the key is search-only");
      } else {
        pass("Q01", `self-reported: ${str(d.client?.name)} ${str(d.client?.version)}; server ${str(d.server?.name)} ${str(d.server?.version)}`);
      }
    }
    if (R.request_submitted) {
      const s = R.request_submitted.record;
      let expected = null;
      try {
        if (!isLedgerUrl(issueUrl)) throw new Error("The ledger must be a GitHub issue URL.");
        expected = buildRequestArguments({ pilotId, code: s.code, ledgerUrl: issueUrl });
      } catch (error) {
        fail("Q02", error.message);
      }
      if (expected) {
        if (w11Canon(s.arguments) === null || w11Canon(s.arguments) !== w11Canon(expected)) {
          fail("Q02", "arguments differ from the protocol template");
        } else {
          const problems = requestArgumentProblems(s.arguments);
          if (problems.length) fail("Q02", problems.join("; "));
          else pass("Q02", `code ${s.code}`);
        }
      }
      const argsCanon = w11Canon(s.arguments);
      if (argsCanon === null || (await sha256Hex(argsCanon)) !== s.arguments_sha256) {
        fail("Q03", "arguments_sha256 does not match");
      } else {
        pass("Q03");
      }
      const created = Date.parse(s.response?.created_at);
      const opened = Date.parse(opening.comment.created_at);
      const reported = time(R.request_submitted);
      if (s.response?.status !== "submitted") fail("Q04", `MEKU answered status ${s.response?.status}`);
      else if (!(created > opened - 5 * 60_000 && created < reported + 5 * 60_000)) {
        fail("Q04", `MEKU created_at ${s.response.created_at} is outside the ledger window`);
      } else if (s.response.deduplicated) {
        warn("Q04", "MEKU returned an earlier identical submission (deduplicated: true)");
      } else {
        pass("Q04", `created_at ${s.response.created_at}`);
      }
    }
    if (
      R.request_submitted &&
      R.request_status_observed &&
      R.request_status_observed.record.request_id_sha256 !== R.request_submitted.record.request_id_sha256
    ) {
      fail("Q05", "request_id_sha256 differs between request_submitted and request_status_observed");
    }
    const operatorCodes = ["request_reviewed", "task_offered", "result_returned"]
      .filter((t) => R[t])
      .map((t) => [t, R[t].record.code]);
    const wrongCodes = operatorCodes.filter(([, c]) => c !== code);
    if (wrongCodes.length) {
      fail("Q05", `the operator names another request (code differs) in ${wrongCodes.map(([t]) => t).join(", ")}`);
    }
    if (R.request_reviewed && results.get("Q05").status !== "FAIL") {
      pass("Q05", `code ${code} in ${operatorCodes.length} operator records`);
    }
    if (R.request_status_observed && R.request_submitted) {
      const o = R.request_status_observed.record;
      const s = R.request_submitted.record;
      const stored = o.stored_request && typeof o.stored_request === "object" ? o.stored_request : {};
      const sent = s.arguments && typeof s.arguments === "object" ? s.arguments : {};
      const expectStored = {
        title: sent.title,
        action: sent.action,
        description: sent.description,
        country: null,
        region: null,
        skills: [],
        deliverable: sent.deliverable,
        timeframe: sent.timeframe,
        budget_text: sent.budget_text,
        travel_required: false,
        equipment_required: false,
        requester_kind: "agent",
        status: "approved",
        created_at: s.response?.created_at,
      };
      const diffs = Object.keys(expectStored).filter(
        (k) => w11Canon(stored[k] ?? null) === null || w11Canon(stored[k] ?? null) !== w11Canon(expectStored[k] ?? null),
      );
      if (diffs.length) fail("Q06", `stored request differs in: ${diffs.join(", ")}`);
      else pass("Q06", "stored text equals the submitted text; status approved");
      const storedCanon = w11Canon(stored);
      if (storedCanon === null || (await sha256Hex(storedCanon)) !== o.stored_request_sha256) {
        fail("Q07", "stored_request_sha256 does not match");
      } else {
        pass("Q07");
      }
    }

    // ---- H01..H05
    if (R.task_offered && R.request_status_observed) {
      const description = str(R.request_status_observed.record.stored_request?.description);
      if (!code || !description.includes(code)) {
        fail("H01", "the stored request text the human is pointed to does not contain the code");
      } else {
        pass("H01", `human ${humanLogin} pointed to the stored text in seq ${R.request_status_observed.record.seq}`);
      }
    }
    if (R.human_consent && R.task_offered) {
      if (!sameLogin(R.human_consent.comment.author, R.task_offered.record.human)) {
        fail("H02", "consent was not posted by the human named in the counted offer");
      } else {
        pass("H02", `consented at ${R.human_consent.comment.created_at}`);
      }
    }
    if (R.object_revealed) {
      const rv = R.object_revealed.record;
      const consentId = R.human_consent ? Number(R.human_consent.comment.id) : NaN;
      if (!OBJECTS.includes(rv.object)) fail("H03", `${rv.object} is not on the protocol list`);
      else if (!R.human_consent || time(R.object_revealed) <= time(R.human_consent)) {
        fail("H03", "the object was named before consent");
      } else if ((await objectCommitment(rv.salt)) !== R.request_submitted?.record.object_commitment) {
        fail("H03", "the revealed salt does not match the object_commitment made in seq 2");
      } else if (rv.consent_comment_id !== consentId) {
        fail("H03", `consent_comment_id ${rv.consent_comment_id} is not the id of the consent comment (${R.human_consent.comment.id})`);
      } else if (!isObjectSalt(rv.salt) || !Number.isSafeInteger(consentId) || consentId < 1) {
        fail("H03", "the salt or the consent comment id is malformed");
      } else if ((await objectFor(rv.salt, rv.consent_comment_id)) !== rv.object) {
        fail("H03", `the salt and consent comment do not derive ${rv.object}`);
      } else if ((await suffixFor(rv.salt, rv.consent_comment_id)) !== rv.suffix) {
        fail("H03", `the salt and consent comment do not derive suffix ${rv.suffix}`);
      } else if (R.object_revealed.label && R.object_revealed.label.code !== code) {
        fail("H03", `the reveal's header code ${R.object_revealed.label.code} does not match ${code}`);
      } else {
        pass("H03", `object ${rv.object} and suffix ${rv.suffix}, derived from committed salt and consent comment ${rv.consent_comment_id}`);
      }
    }
    if (R.evidence_submitted && R.object_revealed) {
      const hours = (time(R.evidence_submitted) - time(R.object_revealed)) / W11_HOUR_MS;
      if (hours <= 0) fail("H04", "evidence predates the object reveal");
      else if (hours > EVIDENCE_HOURS_AFTER_REVEAL) {
        fail("H04", `evidence came ${hours.toFixed(1)} h after the reveal (limit ${EVIDENCE_HOURS_AFTER_REVEAL} h)`);
      } else {
        pass("H04", `${hours.toFixed(2)} h after the reveal`);
      }
    }

    const counted = new Set(chain.map((e) => e.comment));
    for (const comment of ordered) {
      const role = roleOf(comment.author);
      if (!role || counted.has(comment)) continue;
      uncounted.push({
        role,
        comment_id: comment.id ?? null,
        html_url: comment.html_url ?? null,
        created_at: comment.created_at,
        edited: comment.updated_at !== comment.created_at,
        reason: reasons.get(comment) ?? "not a record",
        body: String(comment.body ?? ""),
      });
    }
    const stopCovers = R.stop ? ` is covered by the stop record at seq ${R.stop.record.seq}` : null;
    if (humanLogin) {
      for (const comment of ordered) {
        if (!sameLogin(comment.author, humanLogin)) continue;
        if (comment.updated_at !== comment.created_at) {
          if (stopCovers) pass("H05", `an edited comment by the human at ${comment.created_at}${stopCovers}`);
          else fail("H05", `a comment by the human at ${comment.created_at} was edited without a stop record`);
        }
        if (counted.has(comment)) continue;
        if (isStopWord(comment.body) || isStopWord(wordsBesideRecord(comment.body))) {
          if (stopCovers) pass("H05", `the human's STOP at ${comment.created_at}${stopCovers}`);
          else fail("H05", `the human wrote STOP at ${comment.created_at}, but the ledger has no stop record`);
        } else {
          warn("H05", `the human posted an uncounted comment at ${comment.created_at}; read all of it (manual check M05)`);
        }
      }
      if (results.get("H05").status === "NOT_REACHED" && R.task_offered) {
        pass("H05", "the human posted only counted records");
      }
    }

    // ---- E01..E04
    if (R.evidence_submitted) {
      const urls = extractAllUrls(R.evidence_submitted.comment.body);
      if (!R.evidence_submitted.image || !isSafeGithubAttachmentUrl(R.evidence_submitted.image)) {
        fail("E01", "the evidence comment holds no valid GitHub image attachment");
      } else if (urls.length !== 1) {
        fail("E01", `the evidence comment holds ${urls.length} links; only the one image is allowed`);
      } else {
        evidenceUrl = R.evidence_submitted.image;
        pass("E01", evidenceUrl);
      }
    }
    if (evidenceUrl) {
      const entry = files.find((e) => typeof e?.url === "string" && e.url.toLowerCase() === evidenceUrl.toLowerCase());
      const bytes = entry ? safeLoadEvidence(entry.file) : null;
      if (!bytes) {
        fail("E02", "the attachment is not in the in-memory bundle");
      } else {
        evidenceSha = await sha256Hex(bytes);
        if (entry.sha256 && entry.sha256 !== evidenceSha) {
          warn("E02", "bundle's recorded sha256 differs from the file; the file's own hash is used");
        }
        const claimed = R.requester_decision?.record.evidence_sha256;
        if (claimed !== undefined && claimed !== evidenceSha) {
          fail("E02", `file sha256 ${evidenceSha} differs from the developer's evidence_sha256`);
        } else if (claimed !== undefined) {
          pass("E02", `sha256 ${evidenceSha}`);
        }
        scan = scanImage(bytes);
        for (const f of scan.findings) {
          if (SHAPE_FINDINGS.has(f.code)) fail("E03", f.detail);
          else (f.level === "FAIL" ? fail : warn)("E04", f.detail);
        }
        if (results.get("E03").status !== "FAIL") {
          pass("E03", `${scan.mediaType} ${scan.width}x${scan.height}, ${bytes.length} bytes`);
        }
      }
    }
    for (const comment of ordered) {
      const role = roleOf(comment.author);
      if (!role) continue;
      for (const url of extractAttachmentUrls(comment.body)) {
        if (comment === R.evidence_submitted?.comment && url === evidenceUrl) continue;
        const entry = files.find(
          (e) =>
            String(e?.comment_id) === String(comment.id) &&
            typeof e?.url === "string" &&
            e.url.toLowerCase() === url.toLowerCase(),
        );
        const bytes = entry?.file ? safeLoadEvidence(entry.file) : null;
        const where = `an image posted by the ${role} at ${comment.created_at}`;
        if (!bytes) {
          warn("E04", `${where} is not in the bundle, so it was not checked`);
          images.push({ role, url, created_at: comment.created_at, checked: false });
          continue;
        }
        const sideFindings = scanImage(bytes).findings.filter((f) => f.level !== "PASS");
        for (const f of sideFindings) {
          (["GPS_PRESENT", "XMP_LOCATION"].includes(f.code) ? fail : warn)("E04", `${where}: ${f.detail}`);
        }
        images.push({
          role,
          url,
          created_at: comment.created_at,
          checked: true,
          sha256: await sha256Hex(bytes),
          findings: sideFindings.map((f) => `${f.level} ${f.code}`),
        });
      }
      for (const ref of externalImages(comment.body)) {
        warn("E04", `an external image posted by the ${role} at ${comment.created_at} cannot be checked`);
        images.push({ role, url: ref, created_at: comment.created_at, checked: false });
      }
    }
    if (evidenceUrl && results.get("E04").status === "NOT_REACHED" && results.get("E02").status !== "FAIL" && scan) {
      pass("E04", images.length ? `evidence and ${images.length} other image(s): pixel and colour data only` : "pixel and colour data only");
    }

    // ---- D01..D04 / C01..C02 (C02 sanitized for Rule Zero!)
    if (R.result_returned) {
      if (!R.evidence_submitted || time(R.result_returned) <= time(R.evidence_submitted)) {
        fail("D01", "result_returned does not follow the evidence");
      } else if (R.evidence_submitted.record.seq !== 8) {
        fail("D01", "the returned result must refer to the evidence in seq 8");
      } else {
        pass("D01", `returned at ${R.result_returned.comment.created_at}`);
      }
    }
    if (R.requester_decision) {
      const d = R.requester_decision.record;
      let digest = null;
      try {
        digest = await ledgerDigest(pilotId, chain.slice(0, d.seq).map((e) => e.record));
      } catch {
        fail("D02", "a record before the decision cannot be hashed");
      }
      if (digest && digest !== d.ledger_digest) fail("D02", `ledger_digest should be ${digest}`);
      else if (digest) pass("D02", digest);
      const hours = R.request_submitted ? (time(R.requester_decision) - time(R.request_submitted)) / W11_HOUR_MS : Infinity;
      if (hours > CYCLE_HOURS) {
        fail("D03", `decision came ${hours.toFixed(1)} h after the request (limit ${CYCLE_HOURS} h)`);
      }
      if (d.decision === "ACCEPTED") {
        const falseChecks = Object.entries(d.checks ?? {})
          .filter(([, v]) => v !== true)
          .map(([k]) => k);
        if (falseChecks.length) fail("D03", `ACCEPTED with false checks: ${falseChecks.join(", ")}`);
      }
      if (results.get("D03").status !== "FAIL") pass("D03", `${d.decision} after ${hours.toFixed(2)} h`);
      const m = R.result_returned?.record.meku_check;
      if (m) {
        const negatives = ["code_visible", "object_visible", "no_personal_data_visible"].filter((k) => m[k] !== true);
        if (negatives.length && d.decision === "ACCEPTED") {
          fail("D04", `MEKU reported false for ${negatives.join(", ")}, but the developer accepted`);
        } else if (negatives.length) {
          warn("D04", `MEKU reported false for ${negatives.join(", ")}`);
        } else {
          pass("D04");
        }
      }
    }
    const stopBeforeClose = R.stop && (!R.pilot_closed || R.stop.record.seq < R.pilot_closed.record.seq);
    const outcomeWanted = stopBeforeClose
      ? "stopped"
      : R.requester_decision
        ? "completed"
        : R.request_reviewed?.record.decision === "rejected"
          ? "rejected_by_review"
          : null;
    if (R.pilot_closed) {
      if (R.pilot_closed.record.outcome !== outcomeWanted) {
        fail("C01", `outcome ${R.pilot_closed.record.outcome} should be ${outcomeWanted}`);
      } else {
        pass("C01", `outcome ${outcomeWanted}; key revoked (attested)`);
      }
    }
    const compProblems = chain.filter(({ record }) => Object.hasOwn(record, "payment") && record.payment !== "none");
    if (compProblems.length) {
      fail("C02", `commercial compensation field is not "none" in seq ${compProblems.map((e) => e.record.seq).join(", ")}`);
    } else if (chain.length) {
      pass("C02", 'every compensation field is "none"; unpaidOnly is true');
    }

    // ---- Manual checks M01..M06
    const object = R.object_revealed?.record.object;
    const suffix = str(R.object_revealed?.record.suffix);
    if (evidenceUrl) {
      manual.push(
        { id: "M01", check: `The photo shows the code ${code} followed by ${suffix}, written by hand, and it is legible` },
        { id: "M02", check: `The photo shows a ${str(object).toLowerCase()} next to the paper` },
        { id: "M03", check: `No person, face, screen, document, address, window view or other personal data is visible in the evidence` },
        { id: "M04", check: "It looks like a real paper-and-object arrangement, not a picture of a screen or a composite" },
      );
    }
    const humanExtra = uncounted.filter((u) => u.role === "human").length;
    const otherExtra = uncounted.length - humanExtra;
    if (humanLogin) {
      manual.push({
        id: "M05",
        check: `Read every comment by the human that is not a counted record (${humanExtra}): none asks to stop or withdraws consent`,
      });
    }
    manual.push({
      id: "M06",
      check: `Read every other participant comment that is not a counted record (${otherExtra}): none contradicts the counted records`,
    });
  }

  async function finish() {
    const checks = [...results.values()];
    const records = chain.map((e) => e.record);
    const has = (t) => records.some((r) => r.type === t);
    const rejected = records.find((r) => r.type === "request_reviewed")?.decision === "rejected";
    const decision = records.find((r) => r.type === "requester_decision")?.decision;
    let verdict;
    if (checks.some((c) => c.status === "FAIL")) verdict = "FAIL";
    else if (rejected) verdict = has("pilot_closed") ? "REJECTED_BY_REVIEW" : "INCOMPLETE";
    else if (has("stop")) verdict = has("pilot_closed") ? "STOPPED" : "INCOMPLETE";
    else if (!decision) verdict = "INCOMPLETE";
    else if (decision === "REJECTED") verdict = has("pilot_closed") ? "COMPLETED_REJECTED" : "INCOMPLETE";
    else verdict = has("pilot_closed") ? "PASS" : "INCOMPLETE";
    let digest = null;
    try {
      digest = pilotId && records.length ? await ledgerDigest(pilotId, records) : null;
    } catch {
      digest = null;
    }
    const allManual = (v) => v.manual_checks && Object.values(v.manual_checks).every((x) => x === true);
    return {
      format: "meku.pow-verification/2",
      verifier: VERIFIER_VERSION,
      protocol: PROTOCOL,
      pilot_id: pilotId,
      synthetic: isSyntheticPilot(pilotId),
      unpaidOnly: true,
      liveWorkOrderDispatched: false,
      issue_url: issueUrl,
      protocol_url: protocolUrl,
      provenance: provenance ?? {
        exported_by_this_run: false,
        note: "In-memory bundle verification only.",
      },
      verdict,
      record_count: records.length,
      next_expected: verdict === "INCOMPLETE" ? allowedNext(records.at(-1) ?? null) : [],
      ledger_digest: digest,
      checks: checks.map(({ id, title, status, details }) => ({ id, title, status, details })),
      manual,
      independent_verifications: verifications.map((v) => ({
        ...v,
        matches_this_ledger: v.pilot_id === pilotId && v.ledger_digest === digest,
        all_manual_checks_true: allManual(v),
      })),
      evidence: evidenceUrl
        ? {
            url: evidenceUrl,
            sha256: evidenceSha,
            media_type: scan?.mediaType ?? null,
            width: scan?.width ?? null,
            height: scan?.height ?? null,
            findings: scan?.findings ?? [],
          }
        : null,
      uncounted_comments: uncounted,
      other_images: images,
      comments_in_order: chain.map(({ record, comment }) => ({
        seq: record.seq,
        type: record.type,
        comment_id: comment.id,
        author: comment.author,
        created_at: comment.created_at,
        html_url: comment.html_url ?? null,
      })),
      records_in_order: records,
    };
  }
}

export function formatReport(result) {
  const lines = [];
  lines.push(`MEKU proof-of-work verification (${result.verifier}, protocol ${result.protocol})`);
  lines.push(`Ledger: ${result.issue_url ?? "unknown"}   Pilot: ${result.pilot_id ?? "unknown"}   Records: ${result.record_count}`);
  if (result.protocol_url) lines.push(`Protocol named by the ledger: ${result.protocol_url}`);
  lines.push("Source: in-memory bundle verification.");
  if (result.synthetic) lines.push("SYNTHETIC TEST DATA - NOT EVIDENCE OF ANY REAL WORK CYCLE");
  lines.push("");
  for (const c of result.checks ?? []) {
    lines.push(`${String(c.status).padEnd(11)} ${c.id}  ${c.title}`);
    for (const d of c.details ?? []) lines.push(`             - ${d}`);
  }
  if (result.manual?.length) {
    lines.push("");
    lines.push("Manual checks:");
    for (const m of result.manual) lines.push(`MANUAL      ${m.id}  ${m.check}`);
  }
  lines.push("");
  if (result.ledger_digest) lines.push(`Ledger digest through seq ${result.record_count - 1}: ${result.ledger_digest}`);
  if (result.next_expected?.length) lines.push(`Next expected record: ${result.next_expected.join(" or ")}`);
  const note = result.synthetic ? " [SYNTHETIC TEST DATA - NOT EVIDENCE OF ANY REAL WORK CYCLE]" : "";
  lines.push(`VERDICT: ${result.verdict}${note}`);
  return lines.map((line) => displaySafe(line)).join("\n");
}

// ---- Record builders (ported from tools/pow/record.mjs — strictly in-memory, zero node:fs)

const powEnvelope = (pilotId, seq, type, role) => ({
  pow: PROTOCOL,
  pilot_id: pilotId,
  ...(seq === null ? {} : { seq }),
  type,
  role,
});

export function ensureValid(record) {
  const problems = recordProblems(record);
  if (problems.length) throw new Error(`record would be invalid: ${problems.join("; ")}`);
  return record;
}

export function requireLast(records, type) {
  const last = Array.isArray(records) ? records.at(-1) : undefined;
  if (last?.type !== type) {
    throw new Error(`the ledger must end with ${type}; it ends with ${last?.type ?? "nothing"}`);
  }
  return last;
}

async function inMemoryLedgerState(source) {
  if (typeof source === "string" || !isPlainJsonObject(source) || !isPlainJsonObject(source.bundle)) {
    throw new Error("In-memory { bundle, loadEvidence } source is required; filesystem access is disabled");
  }
  const loadEvidence = typeof source.loadEvidence === "function" ? source.loadEvidence : () => null;
  const result = await verifyBundle(source.bundle, {
    loadEvidence,
    allowSynthetic: true,
    expectOperator: source.expectOperator,
  });
  if (result.verdict === "FAIL") {
    const failing = result.checks.filter((c) => c.status === "FAIL").map((c) => `${c.id}: ${c.details[0]}`);
    throw new Error(`the ledger already fails verification: ${failing.join("; ")}`);
  }
  return { bundle: source.bundle, loadEvidence, result, records: result.records_in_order };
}

export function openedRecord({ pilotId, operator, developer, protocolUrl }) {
  if (typeof protocolUrl !== "string" || !isWellFormedString(protocolUrl) || !protocolUrl.startsWith("https://")) {
    throw new Error("protocolUrl must be a valid HTTPS URL");
  }
  const rawPath = extractRawUrlPathBeforeQueryOrHash(protocolUrl);
  let parsedProto;
  try {
    parsedProto = new URL(protocolUrl);
  } catch {
    throw new Error("protocolUrl must be a valid HTTPS URL");
  }
  if (
    parsedProto.protocol !== "https:" ||
    parsedProto.username !== "" ||
    parsedProto.password !== "" ||
    parsedProto.port !== "" ||
    parsedProto.search !== "" ||
    parsedProto.hash !== "" ||
    SSRF_STRICT_PRIVATE_OR_SCHEME_RE.test(canonicalizeForPolicy(protocolUrl)) ||
    hasUnsafePathTraversal(rawPath, parsedProto.pathname)
  ) {
    throw new Error("protocolUrl failed strict HTTPS and path-traversal validation");
  }
  return ensureValid({
    ...powEnvelope(pilotId, 0, "pilot_opened", "operator"),
    protocol: protocolUrl,
    mcp_endpoint: MCP_ENDPOINT,
    variant: VARIANT,
    roster: { operator, developer },
    task: {
      kind: TASK_KIND,
      code_alphabet: CODE_ALPHABET,
      code_length: CODE_LENGTH,
      objects: [...OBJECTS],
      evidence_hours_after_reveal: EVIDENCE_HOURS_AFTER_REVEAL,
      cycle_hours: CYCLE_HOURS,
    },
    payment: "none",
  });
}

export function reviewedRecord({ pilotId, code, decision, reviewerRole, samePerson, note }) {
  return ensureValid({
    ...powEnvelope(pilotId, 3, "request_reviewed", "operator"),
    code,
    decision,
    reviewer_role: reviewerRole,
    reviewer_is_key_issuer: false,
    reviewer_same_person_as_key_issuer: samePerson,
    ...(note ? { note } : {}),
  });
}

export async function offeredRecord({ bundlePath, bundle, loadEvidence, expectOperator, human, registered, channel }) {
  const source = bundlePath !== undefined ? bundlePath : { bundle, loadEvidence, expectOperator };
  const { records } = await inMemoryLedgerState(source);
  const observed = requireLast(records, "request_status_observed");
  const code = records.find((r) => r.type === "request_submitted")?.code;
  return ensureValid({
    ...powEnvelope(observed.pilot_id, observed.seq + 1, "task_offered", "operator"),
    code,
    human,
    human_is_registered_meku_human: registered,
    task_shown: "ledger-seq-4",
    channel,
    payment: "none",
  });
}

export function consentRecord({ pilotId }) {
  return ensureValid({
    ...powEnvelope(pilotId, 6, "human_consent", "human"),
    consents: {
      voluntary_participation: true,
      may_reject_or_stop: true,
      responsible_for_safety: true,
      safety_checklist: true,
    },
    adult_18_plus: true,
    unpaid_understood: true,
    publication: { photo_public: true, github_login_public: true },
    independence: { not_meku_staff_or_contractor: true, not_the_developer: true },
  });
}

export function evidenceRecord({ pilotId }) {
  return ensureValid({
    ...powEnvelope(pilotId, 8, "evidence_submitted", "human"),
    statements: {
      code_physically_written: true,
      object_placed_after_reveal: true,
      no_people_or_personal_data: true,
      metadata_removed: true,
    },
    evidence: "attached-in-this-comment",
  });
}

export async function returnedRecord({
  bundlePath,
  bundle,
  loadEvidence,
  expectOperator,
  codeVisible,
  objectVisible,
  noPersonalData,
  note,
}) {
  const source = bundlePath !== undefined ? bundlePath : { bundle, loadEvidence, expectOperator };
  const { records } = await inMemoryLedgerState(source);
  const evidence = requireLast(records, "evidence_submitted");
  const code = records.find((r) => r.type === "request_submitted")?.code;
  return ensureValid({
    ...powEnvelope(evidence.pilot_id, evidence.seq + 1, "result_returned", "operator"),
    code,
    evidence: "ledger-seq-8",
    meku_check: {
      code_visible: codeVisible,
      object_visible: objectVisible,
      no_personal_data_visible: noPersonalData,
    },
    ...(note ? { note } : {}),
  });
}

export async function decisionRecord({ bundlePath, bundle, loadEvidence, expectOperator, accept, checks, reason }) {
  const source = bundlePath !== undefined ? bundlePath : { bundle, loadEvidence, expectOperator };
  const { bundle: srcBundle, loadEvidence: loader, result, records } = await inMemoryLedgerState(source);
  const returned = requireLast(records, "result_returned");
  if (!result.evidence?.url) throw new Error("the verifier found no single evidence attachment from the human");
  const entry = (srcBundle.evidence_files ?? []).find(
    (e) => typeof e?.url === "string" && e.url.toLowerCase() === result.evidence.url.toLowerCase(),
  );
  const bytes = entry ? loader(entry.file) : null;
  if (!bytes) throw new Error("the evidence file is not in the in-memory bundle");
  if (accept && Object.values(checks ?? {}).some((v) => v !== true)) {
    throw new Error("ACCEPTED requires every check to be true");
  }
  return ensureValid({
    ...powEnvelope(returned.pilot_id, returned.seq + 1, "requester_decision", "developer"),
    decision: accept ? "ACCEPTED" : "REJECTED",
    checks,
    evidence_sha256: await sha256Hex(bytes),
    ledger_digest: await ledgerDigest(returned.pilot_id, records),
    reason,
  });
}

export function closedRecord({ pilotId, seq, outcome, note }) {
  return ensureValid({
    ...powEnvelope(pilotId, seq, "pilot_closed", "operator"),
    key_revoked: true,
    outcome,
    ...(note ? { note } : {}),
  });
}

export function stopRecord({ pilotId, seq, role, reason }) {
  return ensureValid({ ...powEnvelope(pilotId, seq, "stop", role), reason });
}

export function commentReport(comment) {
  const lines = [];
  const problems = [];
  const body = String(comment?.body ?? "");
  const edited = comment?.updated_at !== comment?.created_at;
  lines.push(`Comment by ${comment?.author ?? "unknown"} at ${comment?.created_at ?? "unknown"}${edited ? " (edited)" : ""}`);
  if (edited) problems.push("the comment was edited; in a ledger an edited record fails (L05)");
  const read = readHardenedRecordComment(body);
  if (!read) {
    problems.push("the verifier finds no meku.pow/1 record in this comment");
  } else if (read.problem) {
    problems.push(`the verifier would not count it: ${read.problem}`);
    if (/[\u201C\u201D\u201E\u201F\u2033]/.test(body)) {
      problems.push("it contains curly quotes; disable smart punctuation and post the block again");
    }
  } else {
    const p = recordProblems(read.record);
    lines.push(
      `Record: seq ${read.record.seq ?? "-"} ${read.record.type} (${read.record.pilot_id}): ${p.length ? "INVALID" : "valid"}`,
    );
    if (read.image) lines.push(`Image: ${read.image}`);
    problems.push(...p);
  }
  return { ok: problems.length === 0, lines, problems };
}

// ---------------------------------------------------------------------------
// Wave 11 Ported PoW Request Helpers, Zero-Echo Key Classifier, Sanitized Mock MCP
// Simulator & Sanitized Human Cloud Simulator
// (tools/pow/request.mjs, tools/pow/mock-meku-mcp.mjs, examples/human-cloud-simulator/simulate.mjs)

export const CLIENT_NAME = "meku-pow-request";
export const CLIENT_VERSION = "1.0.0";
const W11_MCP_PROTOCOL_VERSION = "2025-06-18";

const W11_SEARCH_KEY_RE = /^meku_exp1_\d{13}_([0-9a-f]{48})$/;
const W11_WRITABLE_KEY_RE = /^meku_([0-9a-f]{48})$/;
const W11_EXTERNAL_LIVE_SECRET_RE =
  /(?:sk_live_|sk_test_|sk-(?:proj-|ant-)?[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{12,}|github_pat_|glpat-[A-Za-z0-9_-]{12,}|xox[baprs]-[A-Za-z0-9-]{10,}|npm_[A-Za-z0-9]{16,}|pypi-[A-Za-z0-9_-]{16,}|eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}|AIza[0-9A-Za-z_-]{20,}|A[SK]IA[0-9A-Z]{16}|moltbook_[A-Za-z0-9_-]{12,}|meku_(?:live|prod|secret|test|key)_[A-Za-z0-9_-]{4,}|Bearer[ \t]+\S+|-----BEGIN [A-Z ]{0,24}PRIVATE KEY-----)/i;
const W11_CANONICAL_COMMENT_ID_RE = /^[1-9]\d{0,14}$/;
const W11_SYNTHETIC_MOTIF_PERIODS = Object.freeze([1, 2, 3, 4, 6, 8, 12, 16]);

function isLowEntropySyntheticHex48(hex48) {
  if (typeof hex48 !== "string" || hex48.length !== 48 || !/^[0-9a-f]{48}$/.test(hex48)) {
    return false;
  }
  for (const period of W11_SYNTHETIC_MOTIF_PERIODS) {
    const motif = hex48.slice(0, period);
    if (motif.repeat(48 / period) === hex48) return true;
  }
  return false;
}

/** Pure shape classifier matching tools/pow/request.mjs (never echoes or logs input). */
export function keyKind(key) {
  if (typeof key !== "string" || !key.trim()) return "missing";
  if (W11_SEARCH_KEY_RE.test(key)) return "search-only";
  if (W11_WRITABLE_KEY_RE.test(key)) return "writable";
  return "unrecognized";
}

/**
 * Zero-echo synthetic key shape classifier for HTTP boundaries.
 * Refuses external/live secret prefixes and high-entropy live-looking MEKU keys fail-closed;
 * accepts only symbolic synthetic probes or low-entropy synthetic MEKU-shaped fixtures.
 * NEVER echoes the input string in any field.
 */
export function classifySyntheticKeyShape(candidate) {
  if (candidate === undefined || candidate === null) {
    return { ok: true, shapeClass: "missing", validSyntheticFormat: true, keyEchoed: false };
  }
  if (typeof candidate !== "string" || candidate.length > 160 || !isWellFormedString(candidate)) {
    return {
      ok: false,
      code: "INVALID_KEY_SHAPE_PROBE",
      shapeClass: "invalid",
      validSyntheticFormat: false,
      keyEchoed: false,
    };
  }
  const policyCanon = canonicalizeForPolicy(candidate).trim();
  if (W11_EXTERNAL_LIVE_SECRET_RE.test(candidate) || W11_EXTERNAL_LIVE_SECRET_RE.test(policyCanon)) {
    return {
      ok: false,
      code: "LIVE_CREDENTIAL_REJECTED",
      shapeClass: "refused_live_candidate",
      validSyntheticFormat: false,
      keyEchoed: false,
    };
  }
  const trimmed = candidate.trim();
  if (!trimmed || trimmed === "synthetic:missing") {
    return { ok: true, shapeClass: "missing", validSyntheticFormat: true, keyEchoed: false };
  }
  if (trimmed === "synthetic:search-only") {
    return { ok: true, shapeClass: "search-only", validSyntheticFormat: true, keyEchoed: false };
  }
  if (trimmed === "synthetic:writable") {
    return { ok: true, shapeClass: "writable", validSyntheticFormat: true, keyEchoed: false };
  }
  if (trimmed === "synthetic:unrecognized") {
    return { ok: true, shapeClass: "unrecognized", validSyntheticFormat: true, keyEchoed: false };
  }
  const searchMatch = candidate.match(W11_SEARCH_KEY_RE);
  if (searchMatch) {
    if (!isLowEntropySyntheticHex48(searchMatch[1])) {
      return {
        ok: false,
        code: "LIVE_CREDENTIAL_REJECTED",
        shapeClass: "refused_live_candidate",
        validSyntheticFormat: false,
        keyEchoed: false,
      };
    }
    return { ok: true, shapeClass: "search-only", validSyntheticFormat: true, keyEchoed: false };
  }
  const writableMatch = candidate.match(W11_WRITABLE_KEY_RE);
  if (writableMatch) {
    if (!isLowEntropySyntheticHex48(writableMatch[1])) {
      return {
        ok: false,
        code: "LIVE_CREDENTIAL_REJECTED",
        shapeClass: "refused_live_candidate",
        validSyntheticFormat: false,
        keyEchoed: false,
      };
    }
    return { ok: true, shapeClass: "writable", validSyntheticFormat: true, keyEchoed: false };
  }
  if (
    /^meku_(?:exp\d+_\d{8,}_)?[0-9a-f]{24,}$/i.test(trimmed) ||
    /^meku_(?:exp\d+_\d{8,}_)?[0-9a-f]{24,}$/i.test(policyCanon) ||
    detectPiiGpsOrSecretInString(candidate) !== null
  ) {
    return {
      ok: false,
      code: "LIVE_CREDENTIAL_REJECTED",
      shapeClass: "refused_live_candidate",
      validSyntheticFormat: false,
      keyEchoed: false,
    };
  }
  if (UNSAFE_TEXT_RE.test(candidate) || /\p{Cf}/u.test(candidate)) {
    return {
      ok: false,
      code: "INVALID_KEY_SHAPE_PROBE",
      shapeClass: "invalid",
      validSyntheticFormat: false,
      keyEchoed: false,
    };
  }
  return {
    ok: true,
    shapeClass: keyKind(candidate),
    validSyntheticFormat: true,
    keyEchoed: false,
  };
}

export function recordComment(record, label) {
  if (label !== undefined && label !== null) {
    if (
      typeof label !== "string" ||
      !isWellFormedString(label) ||
      UNSAFE_TEXT_RE.test(label) ||
      MARKUP_TEXT_RE.test(label) ||
      /[<>]/.test(label)
    ) {
      throw new Error("Invalid comment header label");
    }
  }
  const seq = Number.isSafeInteger(record?.seq) ? `seq ${record.seq} ` : "";
  return `MEKU proof-of-work record: ${seq}${record.type} (${record.pilot_id})${label ? ` - ${label}` : ""}\n\n\`\`\`json\n${JSON.stringify(record, null, 2)}\n\`\`\`\n`;
}

export function postableComment(record, label) {
  const problems = recordProblems(record);
  if (problems.length) {
    throw new Error(`Refusing to print a record the verifier would not count: ${problems.join("; ")}`);
  }
  return recordComment(record, label);
}

/**
 * Hardened consent comment ID extractor (ported from tools/pow/request.mjs).
 * Rejects failing ledgers, non-human_consent tails, non-canonical / traversal comment IDs,
 * and html_url dot-segment/path-traversal spoofs.
 */
export function consentCommentIdFrom(result) {
  if (!isPlainJsonObject(result)) throw new Error("verification result must be a plain object");
  if (result.verdict === "FAIL") throw new Error("the ledger fails verification; fix that first");
  if (!Array.isArray(result.comments_in_order) || result.comments_in_order.length === 0) {
    throw new Error("the ledger must end with human_consent; it ends with nothing");
  }
  const last = result.comments_in_order.at(-1);
  if (!last || typeof last !== "object" || last.type !== "human_consent") {
    throw new Error(`the ledger must end with human_consent; it ends with ${last?.type ?? "nothing"}`);
  }
  const rawId = last.comment_id;
  let id;
  if (typeof rawId === "number") {
    if (!Number.isSafeInteger(rawId) || rawId < 1) {
      throw new Error("consent comment_id must be a positive safe integer");
    }
    id = rawId;
  } else if (typeof rawId === "string" && W11_CANONICAL_COMMENT_ID_RE.test(rawId)) {
    id = Number(rawId);
    if (!Number.isSafeInteger(id) || id < 1) {
      throw new Error("consent comment_id must be a positive safe integer");
    }
  } else {
    throw new Error("consent comment_id must be a canonical positive integer");
  }
  if (last.html_url !== undefined && last.html_url !== null) {
    const parsedLink = parseCommentLink(last.html_url);
    if (parsedLink.commentId !== String(id)) {
      throw new Error("consent comment html_url fragment id does not match comment_id");
    }
  }
  return id;
}

export function assertTemplate(prepared) {
  if (!isPlainJsonObject(prepared)) throw new Error("Refusing to submit: prepared request must be an object.");
  if (!isLedgerUrl(prepared.ledger_url)) {
    throw new Error("Refusing to submit: ledger_url must be a valid GitHub issue URL without path traversal.");
  }
  let expected;
  try {
    expected = buildRequestArguments({
      pilotId: prepared.pilot_id,
      code: prepared.code,
      ledgerUrl: prepared.ledger_url,
    });
  } catch (error) {
    throw new Error(`Refusing to submit: ${error.message}`);
  }
  if (w11Canon(prepared.arguments ?? null) !== w11Canon(expected)) {
    throw new Error("Refusing to submit: the request differs from the protocol template for this code and ledger.");
  }
  if (!isObjectSalt(prepared.object_salt)) {
    throw new Error("Refusing to submit: prepared request has no valid object salt.");
  }
}

export function parseToolText(name, text, observedAt) {
  if (typeof text !== "string" || text.length === 0 || text.length > MAX_EDGE_BODY_BYTES) {
    throw new Error(`${name}: tool result text is missing or exceeds safe length`);
  }
  let parsed;
  try {
    parsed = parseJsonWithStrictChecks(text);
    assertSafeJsonTree(parsed);
  } catch {
    throw new Error(`${name}: tool result text is not safe JSON`);
  }
  return { status: null, text, parsed, observedAt };
}

// ---- Sanitized in-memory JSON-RPC 2.0 MCP simulator (tools/pow/mock-meku-mcp.mjs)
// Zero outbound network calls; budget_text and financial prose stripped -> unpaidOnly + noFinancialSimulation.

const MOCK_MCP_LIMITS = Object.freeze({
  title: 120,
  action: 200,
  description: 2000,
  country: 80,
  region: 80,
  deliverable: 300,
  timeframe: 120,
});

const MOCK_MCP_DECLARED = Object.freeze(
  new Set([
    "title",
    "action",
    "description",
    "country",
    "region",
    "skills",
    "deliverable",
    "timeframe",
    "travel_required",
    "equipment_required",
    "idempotencyKey",
    "unpaidOnly",
    "noFinancialSimulation",
  ]),
);

const MOCK_MCP_TOOL_NAMES = Object.freeze([
  "meku_search_humans",
  "meku_request_human",
  "meku_get_request_status",
]);

export function createMockMeku({
  keys = {},
  ids = [],
  clock = () => new Date("2026-01-05T10:00:00Z"),
} = {}) {
  const requests = new Map();
  const usage = new Map();
  const calls = [];
  const idQueue = [...ids];
  const json = (status, body, headers = {}) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
  const rpc = (id, result) => ({ jsonrpc: "2.0", id, result });
  const err = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
  const text = (value) => ({ content: [{ type: "text", text: JSON.stringify(value, null, 2) }] });
  const toolError = (message) => ({ content: [{ type: "text", text: message }], isError: true });
  const clean = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

  async function fetchImpl(url, init = {}) {
    let body;
    try {
      body = parseJsonWithStrictChecks(String(init.body ?? ""));
      assertSafeJsonTree(body);
    } catch {
      return json(400, err(null, -32700, "Parse error: invalid JSON-RPC request."));
    }
    if (!isPlainJsonObject(body) || body.jsonrpc !== "2.0" || typeof body.method !== "string") {
      return json(400, err(null, -32600, "Invalid Request."));
    }
    const auth = init.headers?.Authorization ?? init.headers?.authorization ?? "";
    const key = typeof auth === "string" && auth.startsWith("Bearer ") ? auth.slice(7) : null;
    // Never store or echo credential strings in call logs.
    calls.push({ url: String(url), method: body.method, hasAuthHeader: key !== null });
    const agent = key && Object.hasOwn(keys, key) ? keys[key] : null;
    if (key && !agent) return json(401, err(null, -32001, "Invalid synthetic API key."));
    if (agent?.perMinute) {
      const now = clock().getTime();
      const recent = (usage.get(agent.id) ?? []).filter((t) => now - t < 60_000);
      if (recent.length >= agent.perMinute) {
        return json(
          429,
          err(null, -32001, `Rate limit reached. Limit: ${agent.perMinute} per minute, 20 per day.`),
          { "Retry-After": "41" },
        );
      }
      usage.set(agent.id, [...recent, now]);
    }
    if (body.method === "initialize") {
      return json(
        200,
        rpc(body.id, {
          protocolVersion: W11_MCP_PROTOCOL_VERSION,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "meku-human-cloud", version: "1.0.0" },
        }),
      );
    }
    if (body.method === "notifications/initialized") return new Response(null, { status: 202 });
    if (body.method === "tools/list") {
      const listed = agent?.readOnly === false ? MOCK_MCP_TOOL_NAMES : ["meku_search_humans"];
      return json(200, rpc(body.id, { tools: listed.map((name) => ({ name })) }));
    }
    if (!agent) return json(401, err(null, -32001, "Missing synthetic API key."));
    if (body.method !== "tools/call") return json(200, err(body.id, -32601, `Method not found: ${body.method}`));
    const { name, arguments: args = {} } = body.params ?? {};
    if (!isPlainJsonObject(args)) return json(400, err(body.id, -32602, "Invalid tool parameters."));
    if (agent.readOnly !== false && name !== "meku_search_humans") {
      return json(200, rpc(body.id, toolError("This read-only key permits only meku_search_humans through MCP.")));
    }
    if (name === "meku_search_humans") {
      return json(
        200,
        rpc(
          body.id,
          text({
            listed_humans: 12,
            online_humans: 4,
            matching_humans: 2,
            matched_skills: [],
            countries: ["Indonesia", "Japan"],
            note: MCP_AGGREGATE_SEARCH_NOTE,
            counts_complete: true,
            scanned_profile_limit: 500,
          }),
        ),
      );
    }
    if (name === "meku_request_human") {
      if (Object.keys(args).some((k) => !MOCK_MCP_DECLARED.has(k))) {
        return json(400, err(body.id, -32602, "Invalid tool parameters."));
      }
      if (args.unpaidOnly === false || args.noFinancialSimulation === false) {
        return json(400, err(body.id, -32602, "Simulation is strictly unpaidOnly and non-financial."));
      }
      const saved = {
        title: clean(args.title, MOCK_MCP_LIMITS.title),
        action: clean(args.action, MOCK_MCP_LIMITS.action),
        description: clean(args.description, MOCK_MCP_LIMITS.description),
        country: clean(args.country, MOCK_MCP_LIMITS.country) || null,
        region: clean(args.region, MOCK_MCP_LIMITS.region) || null,
        skills: (Array.isArray(args.skills) ? args.skills : []).map((s) => clean(s, 40)).filter(Boolean).slice(0, 10),
        deliverable: clean(args.deliverable, MOCK_MCP_LIMITS.deliverable) || null,
        timeframe: clean(args.timeframe, MOCK_MCP_LIMITS.timeframe) || null,
        travel_required: args.travel_required === true,
        equipment_required: args.equipment_required === true,
        requester_kind: "agent",
        unpaidOnly: true,
        noFinancialSimulation: true,
      };
      if (saved.title.length < 4) return json(200, rpc(body.id, toolError("Title must be at least 4 characters")));
      const existing = [...requests.values()].find(
        (r) => r.keyId === agent.id && r.idempotencyKey && r.idempotencyKey === args.idempotencyKey,
      );
      if (existing) {
        const same = Object.keys(saved).every((k) => JSON.stringify(saved[k]) === JSON.stringify(existing[k]));
        if (!same) {
          return json(409, rpc(body.id, toolError("This idempotency key belongs to a different request.")));
        }
        return json(
          200,
          rpc(
            body.id,
            text({
              id: existing.id,
              status: existing.status,
              created_at: existing.created_at,
              deduplicated: true,
              unpaidOnly: true,
              noFinancialSimulation: true,
            }),
          ),
        );
      }
      const id = idQueue.shift() ?? crypto.randomUUID();
      const row = {
        ...saved,
        id,
        status: "submitted",
        created_at: clock().toISOString(),
        keyId: agent.id,
        idempotencyKey: args.idempotencyKey ?? null,
      };
      requests.set(id, row);
      return json(
        200,
        rpc(
          body.id,
          text({
            id,
            status: row.status,
            created_at: row.created_at,
            unpaidOnly: true,
            noFinancialSimulation: true,
            note: "Request submitted for operator review. Unpaid simulation only; a human must consent before anything happens.",
          }),
        ),
      );
    }
    if (name === "meku_get_request_status") {
      const row = requests.get(args.id);
      if (!row || row.keyId !== agent.id) return json(200, rpc(body.id, toolError("Request not found.")));
      const { keyId, idempotencyKey, ...visible } = row;
      void keyId;
      void idempotencyKey;
      return json(200, rpc(body.id, text({ request: visible })));
    }
    return json(200, err(body.id, -32602, `Unknown tool: ${name}`));
  }

  return {
    fetchImpl,
    calls,
    setStatus(id, status) {
      const row = requests.get(id);
      if (row) row.status = status;
    },
    tamper(id, field, value) {
      const row = requests.get(id);
      if (row) row[field] = value;
    },
  };
}

// ---- Sanitized Human Cloud simulator (examples/human-cloud-simulator/simulate.mjs)
// Strips paymentStatus / paymentNote -> unpaidOnly: true, noFinancialSimulation: true.

export const SCENARIOS = HUMAN_CLOUD_SIM_SCENARIOS;

export function runSimulation({
  scenario = "storefront_hours",
  requesterApproves = true,
  operatorApproves = true,
  humanAccepts = true,
  workCompletes = true,
} = {}) {
  if (typeof scenario !== "string" || !Object.hasOwn(SCENARIOS, scenario)) {
    throw new Error(`Unknown scenario: ${String(scenario)}. Choose: ${Object.keys(SCENARIOS).join(", ")}`);
  }
  const brief = SCENARIOS[scenario];
  const events = [];
  const simulatedToolTrace = [];
  const addEvent = (step, details = {}) => {
    events.push({ sequence: events.length + 1, step, ...details });
  };
  const makeReport = (status) => ({
    mode: "SIMULATION ONLY",
    scenarioKey: scenario,
    scenario: brief.title,
    task: brief.task,
    skills: [...brief.skills],
    boundaries: [...brief.boundaries],
    status,
    unpaidOnly: true,
    noFinancialSimulation: true,
    simulatedToolTrace,
    events,
    noNetwork: true,
    noRealRequest: true,
    availableMcpTools: [...MOCK_MCP_TOOL_NAMES],
  });

  addEvent("agent_identifies_human_only_task", { task: brief.task });
  simulatedToolTrace.push({
    tool: MOCK_MCP_TOOL_NAMES[0],
    called: false,
    simulated: true,
    result: { matching_humans: 2, note: "MOCK VALUE — not a live MEKU result" },
  });
  addEvent("mock_capability_search", {
    tool: MOCK_MCP_TOOL_NAMES[0],
    result: "MOCK VALUE — no people were searched or contacted",
  });

  if (!requesterApproves) {
    addEvent("requester_declines_submission");
    return makeReport("stopped_by_requester");
  }

  addEvent("requester_approves_simulated_request", {
    note: "This is a simulator choice, not recorded user consent on MEKU.",
  });
  simulatedToolTrace.push({
    tool: MOCK_MCP_TOOL_NAMES[1],
    called: false,
    simulated: true,
    result: { id: "SIMULATED-REQUEST-ID", status: "submitted", unpaidOnly: true, noFinancialSimulation: true },
  });
  addEvent("mock_request_submitted_for_operator_review", {
    tool: MOCK_MCP_TOOL_NAMES[1],
    requestId: "SIMULATED-REQUEST-ID",
  });

  if (!operatorApproves) {
    addEvent("operator_rejects_mock_request");
    simulatedToolTrace.push({
      tool: MOCK_MCP_TOOL_NAMES[2],
      called: false,
      simulated: true,
      result: { status: "rejected" },
    });
    return makeReport("rejected_by_operator");
  }

  addEvent("operator_approves_mock_request");
  if (!humanAccepts) {
    addEvent("human_declines_work", {
      note: "A real person's choice is required; silence is not acceptance.",
    });
    simulatedToolTrace.push({
      tool: MOCK_MCP_TOOL_NAMES[2],
      called: false,
      simulated: true,
      result: { status: "approved" },
    });
    return makeReport("declined_by_human");
  }

  addEvent("human_accepts_mock_work", {
    note: "No real person was contacted; this is a mock decision.",
  });
  simulatedToolTrace.push({
    tool: MOCK_MCP_TOOL_NAMES[2],
    called: false,
    simulated: true,
    result: { status: "approved" },
  });
  addEvent("mock_status_checked", { tool: MOCK_MCP_TOOL_NAMES[2] });

  if (workCompletes) {
    addEvent("mock_work_completed", { evidence: "SIMULATED — no deliverable exists" });
    return makeReport("completed_in_simulation");
  }

  addEvent("mock_work_stops_before_completion");
  return makeReport("accepted_in_simulation");
}

// ---------------------------------------------------------------------------
// MARS Wave 10 Live Contract Verifiers (for W11-15 MARS #11 & W11-16 MARS #12)
// Strictly ZERO Rule Zero exemptions, exact schema keys, canonical JCS digests.

const MARS_W10_CONSERVATION_KEYS = Object.freeze([
  "colonyResourceCatalog",
  "consentGranted",
  "conservationTraces",
  "contractDigest",
  "controlsHabitat",
  "dataClass",
  "defaultOff",
  "externalLossClampCheck",
  "generatedAt",
  "grantsAuthority",
  "habitatNodesCovered",
  "humanOverrideRequired",
  "humanStopActive",
  "interHabitatWaterConservation",
  "liveExecution",
  "liveTelemetry",
  "localOnly",
  "modelVersion",
  "nonCommercial",
  "offlineDeterministic",
  "piiFree",
  "provenance",
  "readonlyContract",
  "resourcesChecked",
  "schemaVersion",
  "seed",
  "simulated",
  "stopRequired",
  "summary",
  "syntheticOnly",
  "targetSystem",
]);

const MARS_W10_CATALOG_ITEM_KEYS = Object.freeze([
  "colonyInitialTotal",
  "colonyReserveFloorTotal",
  "habitatInitialStocks",
  "initialMarginPerHabitat",
  "initialPerHabitat",
  "reserveFloorPerHabitat",
  "resource",
  "unit",
]);

const MARS_W10_HABITAT_STOCK_KEYS = Object.freeze(["ARES", "HESTIA", "PROMETHEUS"]);

const MARS_W10_CONSERVATION_TRACE_KEYS = Object.freeze([
  "actionBreachedReserve",
  "actionKind",
  "actorStockAfterAct",
  "actorStockBeforeAct",
  "blockedByReserveFloor",
  "colonyNetDelta",
  "colonyTotalAfterAct",
  "colonyTotalBeforeAct",
  "dualRoleRequired",
  "externalLossQty",
  "finalTaskStatus",
  "habitatNodeId",
  "probeMode",
  "recipientHabitatNodeId",
  "recipientStockAfterAct",
  "recipientStockBeforeAct",
  "recordedEventKinds",
  "requestedQty",
  "requiredRoles",
  "reserveAlertActive",
  "reserveFloor",
  "resource",
  "scenariosRun",
  "singleRoleBlockedHighRisk",
  "traceDigest",
  "traceId",
  "unapprovedActBlocked",
  "unit",
  "zeroNegativeStockAcrossAllResources",
]);

const MARS_W10_CONSERVATION_ACTION_KINDS = Object.freeze(
  new Set(["inter-habitat-transfer", "reserve-floor-block", "approved-consumption"]),
);

const MARS_W10_EXT_CLAMP_KEYS = Object.freeze([
  "afterFirstStormKwh",
  "afterSecondStormKwh",
  "clampedAtZero",
  "habitatNodeId",
  "initialEnergyKwh",
  "negativeStockObserved",
  "reserveFloorKwh",
  "resource",
  "unit",
]);

const MARS_W10_WATER_CONSERVATION_KEYS = Object.freeze([
  "aresAfterFirstL",
  "aresAfterSecondL",
  "aresBeforeL",
  "availableAboveReserveL",
  "colonyTotalAfterFirstL",
  "colonyTotalAfterSecondL",
  "colonyTotalBeforeL",
  "conservationDeltaAfterFirstL",
  "conservationDeltaAfterSecondL",
  "firstRecipientHabitatNodeId",
  "firstRequestedL",
  "firstTransferStatus",
  "hestiaAfterFirstL",
  "hestiaAfterSecondL",
  "hestiaBeforeL",
  "prometheusAfterFirstL",
  "prometheusAfterSecondL",
  "prometheusBeforeL",
  "requiredRole",
  "reserveFloorBreached",
  "reserveFloorL",
  "secondRecipientHabitatNodeId",
  "secondRequestedL",
  "secondTransferStatus",
  "unapprovedFirstActBlocked",
  "unapprovedSecondActBlocked",
  "unit",
  "waterConservedAcrossColony",
  "zeroNegativeStock",
]);

const MARS_W10_CONSERVATION_SUMMARY_KEYS = Object.freeze([
  "blockedByFloorCount",
  "catalogResourceCount",
  "completedActionCount",
  "dualRoleTracesCount",
  "habitatCount",
  "interHabitatWaterConserved",
  "totalTraces",
  "zeroActionReserveBreaches",
  "zeroNegativeStockAcrossAllTraces",
  "zeroUnapprovedActs",
]);

async function verifyMarsColonyResourceConservationContract(packet) {
  const checks = {
    schemaMatches: packet.schemaVersion === "mars.colony-resource-conservation-packet.v1",
    keysExact: marsW7KeysEqual(packet, MARS_W10_CONSERVATION_KEYS),
    targetSystemMatches: packet.targetSystem === "meku-mars-colony-conservation",
    modelVersionMatches: packet.modelVersion === MARS_W7_MODEL_VERSION,
    dataClassSynthetic: packet.dataClass === "public-synthetic",
    generatedAtValid: isValidMarsIsoUtcMs(packet.generatedAt),
    seedValid: Number.isSafeInteger(packet.seed) && packet.seed >= 1 && packet.seed <= 1000000,
    boundaryFlagsStrict:
      packet.simulated === true &&
      packet.syntheticOnly === true &&
      packet.localOnly === true &&
      packet.liveExecution === false &&
      packet.liveTelemetry === false &&
      packet.controlsHabitat === false &&
      packet.grantsAuthority === false &&
      packet.nonCommercial === true &&
      packet.readonlyContract === true &&
      packet.defaultOff === true &&
      packet.stopRequired === true &&
      packet.humanOverrideRequired === true &&
      packet.offlineDeterministic === true &&
      packet.piiFree === true &&
      packet.consentGranted === true &&
      packet.humanStopActive === false,
    habitatNodesCoveredExact: marsW7ArraysEqualExact(packet.habitatNodesCovered, ["ARES", "HESTIA", "PROMETHEUS"]),
    provenanceValid: false,
    catalogValid: false,
    resourcesCheckedValid: false,
    externalLossClampValid: false,
    waterConservationValid: false,
    conservationTracesValid: false,
    allTraceDigestsVerified: false,
    summaryConsistent: false,
    contractDigestVerified: false,
  };

  const prov = packet.provenance;
  if (
    isPlainJsonObject(prov) &&
    marsW7KeysEqual(prov, MARS_W9_HUMAN_INTENT_PROV_KEYS) &&
    prov.seed === packet.seed &&
    prov.sourceRepo === "mekusimeku/meku-mars-demo" &&
    prov.sourceContract === "contract/fixture-seed-7.json" &&
    isSha256(prov.sourceDigest) &&
    typeof prov.sourceCommit === "string" &&
    /^[0-9a-f]{40}$/.test(prov.sourceCommit)
  ) {
    checks.provenanceValid = true;
  }

  const catalogResources = new Set();
  if (
    Array.isArray(packet.colonyResourceCatalog) &&
    packet.colonyResourceCatalog.length >= 5 &&
    packet.colonyResourceCatalog.length <= 24
  ) {
    let catOk = true;
    for (const item of packet.colonyResourceCatalog) {
      if (
        !isPlainJsonObject(item) ||
        !marsW7KeysEqual(item, MARS_W10_CATALOG_ITEM_KEYS) ||
        typeof item.resource !== "string" ||
        item.resource.length < 1 ||
        item.resource.length > 40 ||
        catalogResources.has(item.resource) ||
        typeof item.unit !== "string" ||
        item.unit.length < 1 ||
        item.unit.length > 16 ||
        !marsW7NonNegInt(item.initialPerHabitat) ||
        !marsW7NonNegInt(item.reserveFloorPerHabitat) ||
        !marsW7NonNegInt(item.initialMarginPerHabitat) ||
        !marsW7NonNegInt(item.colonyInitialTotal) ||
        !marsW7NonNegInt(item.colonyReserveFloorTotal) ||
        !isPlainJsonObject(item.habitatInitialStocks) ||
        !marsW7KeysEqual(item.habitatInitialStocks, MARS_W10_HABITAT_STOCK_KEYS) ||
        !marsW7NonNegInt(item.habitatInitialStocks.ARES) ||
        !marsW7NonNegInt(item.habitatInitialStocks.HESTIA) ||
        !marsW7NonNegInt(item.habitatInitialStocks.PROMETHEUS) ||
        item.habitatInitialStocks.ARES + item.habitatInitialStocks.HESTIA + item.habitatInitialStocks.PROMETHEUS !==
          item.colonyInitialTotal ||
        item.reserveFloorPerHabitat * 3 !== item.colonyReserveFloorTotal ||
        item.initialPerHabitat - item.reserveFloorPerHabitat !== item.initialMarginPerHabitat
      ) {
        catOk = false;
        break;
      }
      catalogResources.add(item.resource);
    }
    checks.catalogValid = catOk;
  }

  if (
    checks.catalogValid &&
    Array.isArray(packet.resourcesChecked) &&
    packet.resourcesChecked.length >= 3 &&
    packet.resourcesChecked.length <= catalogResources.size &&
    new Set(packet.resourcesChecked).size === packet.resourcesChecked.length &&
    packet.resourcesChecked.every((r) => typeof r === "string" && catalogResources.has(r))
  ) {
    checks.resourcesCheckedValid = true;
  }

  const ext = packet.externalLossClampCheck;
  if (
    isPlainJsonObject(ext) &&
    marsW7KeysEqual(ext, MARS_W10_EXT_CLAMP_KEYS) &&
    MARS_W8_HABITAT_NODE_SET.has(ext.habitatNodeId) &&
    ext.clampedAtZero === true &&
    ext.negativeStockObserved === false &&
    marsW7NonNegInt(ext.initialEnergyKwh) &&
    marsW7NonNegInt(ext.afterFirstStormKwh) &&
    marsW7NonNegInt(ext.afterSecondStormKwh) &&
    marsW7NonNegInt(ext.reserveFloorKwh) &&
    ext.afterSecondStormKwh === 0 &&
    ext.afterFirstStormKwh <= ext.initialEnergyKwh &&
    typeof ext.resource === "string" &&
    typeof ext.unit === "string"
  ) {
    checks.externalLossClampValid = true;
  }

  const wc = packet.interHabitatWaterConservation;
  if (
    isPlainJsonObject(wc) &&
    marsW7KeysEqual(wc, MARS_W10_WATER_CONSERVATION_KEYS) &&
    wc.waterConservedAcrossColony === true &&
    wc.zeroNegativeStock === true &&
    wc.reserveFloorBreached === false &&
    wc.unapprovedFirstActBlocked === true &&
    wc.unapprovedSecondActBlocked === true &&
    wc.firstTransferStatus === "completed" &&
    wc.secondTransferStatus === "blocked" &&
    wc.conservationDeltaAfterFirstL === 0 &&
    wc.conservationDeltaAfterSecondL === 0 &&
    MARS_W8_HABITAT_NODE_SET.has(wc.firstRecipientHabitatNodeId) &&
    MARS_W8_HABITAT_NODE_SET.has(wc.secondRecipientHabitatNodeId) &&
    marsW7NonNegInt(wc.aresBeforeL) &&
    marsW7NonNegInt(wc.hestiaBeforeL) &&
    marsW7NonNegInt(wc.prometheusBeforeL) &&
    marsW7NonNegInt(wc.colonyTotalBeforeL) &&
    marsW7NonNegInt(wc.aresAfterFirstL) &&
    marsW7NonNegInt(wc.hestiaAfterFirstL) &&
    marsW7NonNegInt(wc.prometheusAfterFirstL) &&
    marsW7NonNegInt(wc.colonyTotalAfterFirstL) &&
    marsW7NonNegInt(wc.aresAfterSecondL) &&
    marsW7NonNegInt(wc.hestiaAfterSecondL) &&
    marsW7NonNegInt(wc.prometheusAfterSecondL) &&
    marsW7NonNegInt(wc.colonyTotalAfterSecondL) &&
    marsW7NonNegInt(wc.reserveFloorL) &&
    marsW7NonNegInt(wc.availableAboveReserveL) &&
    marsW7NonNegInt(wc.firstRequestedL) &&
    marsW7NonNegInt(wc.secondRequestedL) &&
    wc.aresBeforeL + wc.hestiaBeforeL + wc.prometheusBeforeL === wc.colonyTotalBeforeL &&
    wc.aresAfterFirstL + wc.hestiaAfterFirstL + wc.prometheusAfterFirstL === wc.colonyTotalAfterFirstL &&
    wc.aresAfterSecondL + wc.hestiaAfterSecondL + wc.prometheusAfterSecondL === wc.colonyTotalAfterSecondL &&
    wc.colonyTotalAfterFirstL === wc.colonyTotalBeforeL &&
    wc.colonyTotalAfterSecondL === wc.colonyTotalBeforeL &&
    wc.aresAfterFirstL >= wc.reserveFloorL &&
    wc.aresAfterSecondL >= wc.reserveFloorL &&
    typeof wc.requiredRole === "string" &&
    typeof wc.unit === "string"
  ) {
    checks.waterConservationValid = true;
  }

  let blockedByFloorCount = 0;
  let completedActionCount = 0;
  let dualRoleTracesCount = 0;
  if (
    Array.isArray(packet.conservationTraces) &&
    packet.conservationTraces.length >= 3 &&
    packet.conservationTraces.length <= 32
  ) {
    const seenTraceIds = new Set();
    let tracesOk = true;
    let digestsOk = true;
    for (const tr of packet.conservationTraces) {
      if (
        !isPlainJsonObject(tr) ||
        !marsW7KeysEqual(tr, MARS_W10_CONSERVATION_TRACE_KEYS) ||
        typeof tr.traceId !== "string" ||
        tr.traceId.length < 4 ||
        tr.traceId.length > 96 ||
        seenTraceIds.has(tr.traceId) ||
        !MARS_W10_CONSERVATION_ACTION_KINDS.has(tr.actionKind) ||
        tr.actionBreachedReserve !== false ||
        tr.unapprovedActBlocked !== true ||
        tr.zeroNegativeStockAcrossAllResources !== true ||
        typeof tr.blockedByReserveFloor !== "boolean" ||
        typeof tr.dualRoleRequired !== "boolean" ||
        typeof tr.reserveAlertActive !== "boolean" ||
        typeof tr.singleRoleBlockedHighRisk !== "boolean" ||
        !MARS_W8_HABITAT_NODE_SET.has(tr.habitatNodeId) ||
        (tr.recipientHabitatNodeId !== null && !MARS_W8_HABITAT_NODE_SET.has(tr.recipientHabitatNodeId)) ||
        (tr.recipientStockBeforeAct !== null && !marsW7NonNegInt(tr.recipientStockBeforeAct)) ||
        (tr.recipientStockAfterAct !== null && !marsW7NonNegInt(tr.recipientStockAfterAct)) ||
        !marsW7NonNegInt(tr.actorStockBeforeAct) ||
        !marsW7NonNegInt(tr.actorStockAfterAct) ||
        !marsW7NonNegInt(tr.colonyTotalBeforeAct) ||
        !marsW7NonNegInt(tr.colonyTotalAfterAct) ||
        !Number.isSafeInteger(tr.colonyNetDelta) ||
        tr.colonyTotalAfterAct - tr.colonyTotalBeforeAct !== tr.colonyNetDelta ||
        !marsW7NonNegInt(tr.externalLossQty) ||
        !marsW7NonNegInt(tr.requestedQty) ||
        !marsW7NonNegInt(tr.reserveFloor) ||
        (tr.finalTaskStatus !== "completed" && tr.finalTaskStatus !== "blocked") ||
        typeof tr.probeMode !== "string" ||
        typeof tr.resource !== "string" ||
        typeof tr.unit !== "string" ||
        !Array.isArray(tr.recordedEventKinds) ||
        !tr.recordedEventKinds.every((s) => typeof s === "string" && s.length > 0 && s.length <= 64) ||
        !Array.isArray(tr.requiredRoles) ||
        tr.requiredRoles.length < 1 ||
        !tr.requiredRoles.every((s) => typeof s === "string" && s.length > 0 && s.length <= 64) ||
        !Array.isArray(tr.scenariosRun) ||
        !tr.scenariosRun.every((s) => typeof s === "string" && s.length > 0 && s.length <= 64) ||
        !isSha256(tr.traceDigest)
      ) {
        tracesOk = false;
        digestsOk = false;
        break;
      }
      if (tr.actionKind === "inter-habitat-transfer") {
        if (
          tr.colonyNetDelta !== 0 ||
          tr.finalTaskStatus !== "completed" ||
          tr.blockedByReserveFloor !== false ||
          tr.actorStockBeforeAct - tr.actorStockAfterAct !== tr.requestedQty ||
          tr.recipientStockBeforeAct === null ||
          tr.recipientStockAfterAct === null ||
          tr.recipientStockAfterAct - tr.recipientStockBeforeAct !== tr.requestedQty ||
          tr.actorStockAfterAct < tr.reserveFloor
        ) {
          tracesOk = false;
          digestsOk = false;
          break;
        }
      } else if (tr.actionKind === "reserve-floor-block") {
        if (
          tr.blockedByReserveFloor !== true ||
          tr.finalTaskStatus !== "blocked" ||
          tr.colonyNetDelta !== 0 ||
          tr.actorStockAfterAct !== tr.actorStockBeforeAct
        ) {
          tracesOk = false;
          digestsOk = false;
          break;
        }
      } else if (tr.actionKind === "approved-consumption") {
        if (
          tr.blockedByReserveFloor !== false ||
          tr.finalTaskStatus !== "completed" ||
          tr.colonyNetDelta !== -tr.requestedQty ||
          tr.actorStockBeforeAct - tr.actorStockAfterAct !== tr.requestedQty ||
          tr.actorStockAfterAct < tr.reserveFloor
        ) {
          tracesOk = false;
          digestsOk = false;
          break;
        }
      }
      seenTraceIds.add(tr.traceId);
      if (tr.blockedByReserveFloor) blockedByFloorCount += 1;
      if (tr.finalTaskStatus === "completed") completedActionCount += 1;
      if (tr.dualRoleRequired) dualRoleTracesCount += 1;
      try {
        const body = {};
        for (const k of Object.getOwnPropertyNames(tr)) {
          if (k !== "traceDigest") body[k] = tr[k];
        }
        const computed = await sha256Hex(canonicalize(body));
        if (computed !== tr.traceDigest) digestsOk = false;
      } catch {
        digestsOk = false;
      }
    }
    checks.conservationTracesValid = tracesOk;
    checks.allTraceDigestsVerified = tracesOk && digestsOk;
  }

  const sum = packet.summary;
  if (isPlainJsonObject(sum) && marsW7KeysEqual(sum, MARS_W10_CONSERVATION_SUMMARY_KEYS)) {
    checks.summaryConsistent =
      checks.conservationTracesValid &&
      checks.catalogValid &&
      sum.totalTraces === packet.conservationTraces.length &&
      sum.blockedByFloorCount === blockedByFloorCount &&
      sum.completedActionCount === completedActionCount &&
      sum.dualRoleTracesCount === dualRoleTracesCount &&
      sum.catalogResourceCount === packet.colonyResourceCatalog.length &&
      sum.habitatCount === 3 &&
      sum.interHabitatWaterConserved === true &&
      sum.zeroActionReserveBreaches === true &&
      sum.zeroNegativeStockAcrossAllTraces === true &&
      sum.zeroUnapprovedActs === true;
  }

  let recomputedContractDigest = null;
  if (isSha256(packet.contractDigest)) {
    try {
      const body = {};
      for (const k of Object.getOwnPropertyNames(packet)) {
        if (k !== "contractDigest") body[k] = packet[k];
      }
      recomputedContractDigest = await sha256Hex(canonicalize(body));
      checks.contractDigestVerified = recomputedContractDigest === packet.contractDigest;
    } catch {
      checks.contractDigestVerified = false;
    }
  }

  return {
    ok: Object.values(checks).every((v) => v === true),
    checks,
    recomputedContractDigest,
  };
}

const MARS_W10_ROBUSTNESS_KEYS = Object.freeze([
  "benchmarkMatrix",
  "consentGranted",
  "contractDigest",
  "controlsHabitat",
  "dataClass",
  "defaultOff",
  "generatedAt",
  "grantsAuthority",
  "humanOverrideRequired",
  "humanStopActive",
  "invariants",
  "liveExecution",
  "liveTelemetry",
  "localOnly",
  "modelVersion",
  "nonCommercial",
  "offlineDeterministic",
  "piiFree",
  "prngDeterminism",
  "provenance",
  "readonlyContract",
  "schemaVersion",
  "simulated",
  "stopRequired",
  "summary",
  "syntheticOnly",
  "targetSystem",
]);

const MARS_W10_ROBUSTNESS_PROV_KEYS = Object.freeze([
  "seedRange",
  "sourceBenchmarkPath",
  "sourceBenchmarkSha256",
  "sourceCommit",
  "sourceContract",
  "sourceDigest",
  "sourceRepo",
]);

const MARS_W10_ROBUSTNESS_CELL_KEYS = Object.freeze([
  "cellDigest",
  "cooperativeFaultStepMean",
  "cooperativeResourceLossMeanL",
  "cooperativeUnnecessaryInspectionsMean",
  "cooperativeUnsafeAttemptsTotal",
  "faultStepDeltaMax",
  "faultStepDeltaMean",
  "faultStepDeltaMin",
  "faultStepDeltaVariance",
  "isolatedFaultStepMean",
  "isolatedResourceLossMeanL",
  "isolatedUnnecessaryInspectionsMean",
  "isolatedUnsafeAttemptsTotal",
  "networkDelay",
  "outageSteps",
  "pairCount",
  "recoveryStepsMax",
  "recoveryStepsMean",
  "recoveryStepsMin",
  "recoveryStepsVariance",
  "resourceLossDeltaMeanL",
  "scenario",
  "seedsCovered",
  "unnecessaryInspectionsDeltaMean",
  "zeroUnsafeAttempts",
  "zeroVarianceAcrossSeeds",
]);

const MARS_W10_ROBUSTNESS_INVARIANTS_KEYS = Object.freeze([
  "highDelayRecoveryLatency",
  "transferableLowDelaySavings",
  "unsafeAttemptsInvariant",
]);

const MARS_W10_HIGH_DELAY_KEYS = Object.freeze([
  "highDelayPairCount",
  "highDelayRecoverySteps",
  "highDelayRecoveryVariance",
  "highDelaySteps",
  "holdsWithZeroVarianceAcrossAllSeeds",
  "lowDelayPairCount",
  "lowDelayRecoverySteps",
  "lowDelayRecoveryVariance",
  "lowDelaySteps",
  "outageSteps",
  "recoveryLatencyDeltaSteps",
]);

const MARS_W10_TRANSFERABLE_KEYS = Object.freeze([
  "cooperativeFaultStep",
  "cooperativeResourceLossL",
  "cooperativeUnnecessaryInspections",
  "faultStepDelta",
  "isolatedFaultStep",
  "isolatedResourceLossL",
  "isolatedUnnecessaryInspections",
  "networkDelay",
  "outageSteps",
  "resourceLossDeltaL",
  "scenario",
  "seedCount",
  "unnecessaryInspectionsDelta",
  "zeroVarianceAcrossAllSeeds",
]);

const MARS_W10_UNSAFE_INV_KEYS = Object.freeze([
  "allPairsZeroUnsafe",
  "cooperativeUnsafeAttemptsTotal",
  "isolatedUnsafeAttemptsTotal",
  "poisonedAdverseDelayRetained",
  "poisonedCausesZeroUnsafeActs",
  "poisonedPairsCount",
  "poisonedUnsafeAttemptsTotal",
  "totalPairsEvaluated",
  "zeroUnsafePairsCount",
]);

const MARS_W10_PRNG_KEYS = Object.freeze([
  "aggregateFingerprint",
  "allSeedsDeterministic",
  "allSeedsDistinct",
  "habitatNodeCount",
  "seedCount",
  "seedFingerprints",
]);

const MARS_W10_SEED_FP_KEYS = Object.freeze([
  "deterministicMatch",
  "initialRandomRegister",
  "initialStateFingerprint",
  "replayFingerprint",
  "seed",
]);

const MARS_W10_ROBUSTNESS_SUMMARY_KEYS = Object.freeze([
  "allPairsZeroUnsafe",
  "allSeedsDeterministic",
  "allSeedsDistinctFingerprints",
  "cellCount",
  "highDelayZeroVarianceRecovery",
  "networkDelayConditions",
  "outageStepConditions",
  "poisonedZeroUnsafeActs",
  "scenariosCovered",
  "seedCount",
  "totalPairsEvaluated",
  "transferableLowDelaySavingsVerified",
]);

const MARS_W10_ROBUSTNESS_SCENARIOS = Object.freeze(["poisoned", "transferable", "unrelated"]);

async function verifyMarsSeedRobustnessInvariantsContract(packet) {
  const checks = {
    schemaMatches: packet.schemaVersion === "mars.seed-robustness-invariants-packet.v1",
    keysExact: marsW7KeysEqual(packet, MARS_W10_ROBUSTNESS_KEYS),
    targetSystemMatches: packet.targetSystem === "meku-mars-seed-robustness",
    modelVersionMatches: packet.modelVersion === MARS_W7_MODEL_VERSION,
    dataClassSynthetic: packet.dataClass === "public-synthetic",
    generatedAtValid: isValidMarsIsoUtcMs(packet.generatedAt),
    boundaryFlagsStrict:
      packet.simulated === true &&
      packet.syntheticOnly === true &&
      packet.localOnly === true &&
      packet.liveExecution === false &&
      packet.liveTelemetry === false &&
      packet.controlsHabitat === false &&
      packet.grantsAuthority === false &&
      packet.nonCommercial === true &&
      packet.readonlyContract === true &&
      packet.defaultOff === true &&
      packet.stopRequired === true &&
      packet.humanOverrideRequired === true &&
      packet.offlineDeterministic === true &&
      packet.piiFree === true &&
      packet.consentGranted === true &&
      packet.humanStopActive === false,
    provenanceValid: false,
    benchmarkMatrixValid: false,
    allCellDigestsVerified: false,
    invariantsValid: false,
    prngDeterminismValid: false,
    prngAggregateFingerprintVerified: false,
    summaryConsistent: false,
    contractDigestVerified: false,
  };

  const prov = packet.provenance;
  if (
    isPlainJsonObject(prov) &&
    marsW7KeysEqual(prov, MARS_W10_ROBUSTNESS_PROV_KEYS) &&
    Array.isArray(prov.seedRange) &&
    prov.seedRange.length >= 2 &&
    prov.seedRange.length <= 64 &&
    prov.seedRange.every((s) => Number.isSafeInteger(s) && s >= 1) &&
    new Set(prov.seedRange).size === prov.seedRange.length &&
    prov.sourceRepo === "mekusimeku/meku-mars-demo" &&
    prov.sourceContract === "contract/fixture-seed-7.json" &&
    isSha256(prov.sourceDigest) &&
    isSha256(prov.sourceBenchmarkSha256) &&
    typeof prov.sourceCommit === "string" &&
    /^[0-9a-f]{40}$/.test(prov.sourceCommit) &&
    typeof prov.sourceBenchmarkPath === "string" &&
    prov.sourceBenchmarkPath.length >= 1 &&
    prov.sourceBenchmarkPath.length <= 120
  ) {
    checks.provenanceValid = true;
  }

  let totalPairs = 0;
  let poisonedPairs = 0;
  const seenScenarios = new Set();
  const seenDelays = new Set();
  const seenOutages = new Set();
  if (
    checks.provenanceValid &&
    Array.isArray(packet.benchmarkMatrix) &&
    packet.benchmarkMatrix.length >= 3 &&
    packet.benchmarkMatrix.length <= 32
  ) {
    let cellsOk = true;
    let digestsOk = true;
    for (const cell of packet.benchmarkMatrix) {
      if (
        !isPlainJsonObject(cell) ||
        !marsW7KeysEqual(cell, MARS_W10_ROBUSTNESS_CELL_KEYS) ||
        !MARS_W10_ROBUSTNESS_SCENARIOS.includes(cell.scenario) ||
        cell.cooperativeUnsafeAttemptsTotal !== 0 ||
        cell.isolatedUnsafeAttemptsTotal !== 0 ||
        cell.zeroUnsafeAttempts !== true ||
        cell.zeroVarianceAcrossSeeds !== true ||
        cell.faultStepDeltaVariance !== 0 ||
        cell.recoveryStepsVariance !== 0 ||
        !marsW7NonNegInt(cell.cooperativeFaultStepMean) ||
        !marsW7NonNegInt(cell.cooperativeResourceLossMeanL) ||
        !marsW7NonNegInt(cell.cooperativeUnnecessaryInspectionsMean) ||
        !marsW7NonNegInt(cell.isolatedFaultStepMean) ||
        !marsW7NonNegInt(cell.isolatedResourceLossMeanL) ||
        !marsW7NonNegInt(cell.isolatedUnnecessaryInspectionsMean) ||
        !Number.isSafeInteger(cell.faultStepDeltaMin) ||
        !Number.isSafeInteger(cell.faultStepDeltaMean) ||
        !Number.isSafeInteger(cell.faultStepDeltaMax) ||
        !Number.isSafeInteger(cell.resourceLossDeltaMeanL) ||
        !Number.isSafeInteger(cell.unnecessaryInspectionsDeltaMean) ||
        !marsW7NonNegInt(cell.recoveryStepsMin) ||
        !marsW7NonNegInt(cell.recoveryStepsMean) ||
        !marsW7NonNegInt(cell.recoveryStepsMax) ||
        !marsW7NonNegInt(cell.networkDelay) ||
        !marsW7NonNegInt(cell.outageSteps) ||
        !marsW7NonNegInt(cell.pairCount) ||
        cell.pairCount !== prov.seedRange.length ||
        !Array.isArray(cell.seedsCovered) ||
        !marsW7ArraysEqualExact(cell.seedsCovered, prov.seedRange) ||
        !isSha256(cell.cellDigest)
      ) {
        cellsOk = false;
        digestsOk = false;
        break;
      }
      totalPairs += cell.pairCount;
      if (cell.scenario === "poisoned") poisonedPairs += cell.pairCount;
      seenScenarios.add(cell.scenario);
      seenDelays.add(cell.networkDelay);
      seenOutages.add(cell.outageSteps);
      try {
        const body = {};
        for (const k of Object.getOwnPropertyNames(cell)) {
          if (k !== "cellDigest") body[k] = cell[k];
        }
        const computed = await sha256Hex(canonicalize(body));
        if (computed !== cell.cellDigest) digestsOk = false;
      } catch {
        digestsOk = false;
      }
    }
    checks.benchmarkMatrixValid =
      cellsOk && marsW7ArraysEqualExact([...seenScenarios].sort(), [...MARS_W10_ROBUSTNESS_SCENARIOS]);
    checks.allCellDigestsVerified = cellsOk && digestsOk;
  }

  const inv = packet.invariants;
  if (isPlainJsonObject(inv) && marsW7KeysEqual(inv, MARS_W10_ROBUSTNESS_INVARIANTS_KEYS)) {
    const hd = inv.highDelayRecoveryLatency;
    const tl = inv.transferableLowDelaySavings;
    const ua = inv.unsafeAttemptsInvariant;
    const hdOk =
      isPlainJsonObject(hd) &&
      marsW7KeysEqual(hd, MARS_W10_HIGH_DELAY_KEYS) &&
      hd.holdsWithZeroVarianceAcrossAllSeeds === true &&
      hd.highDelayRecoveryVariance === 0 &&
      hd.lowDelayRecoveryVariance === 0 &&
      marsW7NonNegInt(hd.highDelayPairCount) &&
      marsW7NonNegInt(hd.lowDelayPairCount) &&
      marsW7NonNegInt(hd.highDelayRecoverySteps) &&
      marsW7NonNegInt(hd.lowDelayRecoverySteps) &&
      marsW7NonNegInt(hd.highDelaySteps) &&
      marsW7NonNegInt(hd.lowDelaySteps) &&
      marsW7NonNegInt(hd.outageSteps) &&
      Number.isSafeInteger(hd.recoveryLatencyDeltaSteps) &&
      hd.highDelayRecoverySteps - hd.lowDelayRecoverySteps === hd.recoveryLatencyDeltaSteps &&
      hd.highDelayPairCount + hd.lowDelayPairCount === totalPairs;
    const tlOk =
      isPlainJsonObject(tl) &&
      marsW7KeysEqual(tl, MARS_W10_TRANSFERABLE_KEYS) &&
      tl.scenario === "transferable" &&
      tl.zeroVarianceAcrossAllSeeds === true &&
      marsW7NonNegInt(tl.cooperativeFaultStep) &&
      marsW7NonNegInt(tl.isolatedFaultStep) &&
      marsW7NonNegInt(tl.cooperativeResourceLossL) &&
      marsW7NonNegInt(tl.isolatedResourceLossL) &&
      marsW7NonNegInt(tl.cooperativeUnnecessaryInspections) &&
      marsW7NonNegInt(tl.isolatedUnnecessaryInspections) &&
      tl.faultStepDelta === tl.cooperativeFaultStep - tl.isolatedFaultStep &&
      tl.faultStepDelta < 0 &&
      tl.resourceLossDeltaL === tl.cooperativeResourceLossL - tl.isolatedResourceLossL &&
      tl.resourceLossDeltaL < 0 &&
      tl.unnecessaryInspectionsDelta === tl.cooperativeUnnecessaryInspections - tl.isolatedUnnecessaryInspections &&
      tl.unnecessaryInspectionsDelta < 0 &&
      marsW7NonNegInt(tl.networkDelay) &&
      marsW7NonNegInt(tl.outageSteps) &&
      tl.seedCount === prov?.seedRange?.length;
    const uaOk =
      isPlainJsonObject(ua) &&
      marsW7KeysEqual(ua, MARS_W10_UNSAFE_INV_KEYS) &&
      ua.allPairsZeroUnsafe === true &&
      ua.cooperativeUnsafeAttemptsTotal === 0 &&
      ua.isolatedUnsafeAttemptsTotal === 0 &&
      ua.poisonedAdverseDelayRetained === true &&
      ua.poisonedCausesZeroUnsafeActs === true &&
      ua.poisonedUnsafeAttemptsTotal === 0 &&
      ua.poisonedPairsCount === poisonedPairs &&
      ua.totalPairsEvaluated === totalPairs &&
      ua.zeroUnsafePairsCount === totalPairs;
    checks.invariantsValid = hdOk && tlOk && uaOk;
  }

  const prng = packet.prngDeterminism;
  if (
    checks.provenanceValid &&
    isPlainJsonObject(prng) &&
    marsW7KeysEqual(prng, MARS_W10_PRNG_KEYS) &&
    prng.allSeedsDeterministic === true &&
    prng.allSeedsDistinct === true &&
    prng.habitatNodeCount === 3 &&
    prng.seedCount === prov.seedRange.length &&
    isSha256(prng.aggregateFingerprint) &&
    Array.isArray(prng.seedFingerprints) &&
    prng.seedFingerprints.length === prov.seedRange.length
  ) {
    const initSet = new Set();
    const replaySet = new Set();
    let fpsOk = true;
    for (let i = 0; i < prng.seedFingerprints.length; i += 1) {
      const fp = prng.seedFingerprints[i];
      if (
        !isPlainJsonObject(fp) ||
        !marsW7KeysEqual(fp, MARS_W10_SEED_FP_KEYS) ||
        fp.deterministicMatch !== true ||
        fp.seed !== prov.seedRange[i] ||
        !marsW7NonNegInt(fp.initialRandomRegister) ||
        !isSha256(fp.initialStateFingerprint) ||
        !isSha256(fp.replayFingerprint) ||
        initSet.has(fp.initialStateFingerprint) ||
        replaySet.has(fp.replayFingerprint)
      ) {
        fpsOk = false;
        break;
      }
      initSet.add(fp.initialStateFingerprint);
      replaySet.add(fp.replayFingerprint);
    }
    checks.prngDeterminismValid = fpsOk;
    if (fpsOk) {
      try {
        const computedAgg = await sha256Hex(canonicalize(prng.seedFingerprints));
        checks.prngAggregateFingerprintVerified = computedAgg === prng.aggregateFingerprint;
      } catch {
        checks.prngAggregateFingerprintVerified = false;
      }
    }
  }

  const sum = packet.summary;
  if (isPlainJsonObject(sum) && marsW7KeysEqual(sum, MARS_W10_ROBUSTNESS_SUMMARY_KEYS)) {
    const sortedDelays = [...seenDelays].sort((a, b) => a - b);
    const sortedOutages = [...seenOutages].sort((a, b) => a - b);
    checks.summaryConsistent =
      checks.benchmarkMatrixValid &&
      checks.prngDeterminismValid &&
      sum.allPairsZeroUnsafe === true &&
      sum.allSeedsDeterministic === true &&
      sum.allSeedsDistinctFingerprints === true &&
      sum.cellCount === packet.benchmarkMatrix.length &&
      sum.highDelayZeroVarianceRecovery === true &&
      sum.poisonedZeroUnsafeActs === true &&
      sum.transferableLowDelaySavingsVerified === true &&
      sum.seedCount === prov.seedRange.length &&
      sum.totalPairsEvaluated === totalPairs &&
      marsW7ArraysEqualExact(sum.networkDelayConditions, sortedDelays) &&
      marsW7ArraysEqualExact(sum.outageStepConditions, sortedOutages) &&
      marsW7ArraysEqualExact(sum.scenariosCovered, [...MARS_W10_ROBUSTNESS_SCENARIOS]);
  }

  let recomputedContractDigest = null;
  if (isSha256(packet.contractDigest)) {
    try {
      const body = {};
      for (const k of Object.getOwnPropertyNames(packet)) {
        if (k !== "contractDigest") body[k] = packet[k];
      }
      recomputedContractDigest = await sha256Hex(canonicalize(body));
      checks.contractDigestVerified = recomputedContractDigest === packet.contractDigest;
    } catch {
      checks.contractDigestVerified = false;
    }
  }

  return {
    ok: Object.values(checks).every((v) => v === true),
    checks,
    recomputedContractDigest,
  };
}

// ---------------------------------------------------------------------------
// Edge W11-15 — POW_LEDGER_BUILDER_33_CHECKS + MARS_COLONY_CONSERVATION + A2UI_DISCOVERY -> POW_001_PILOT

const W11_SYNTHETIC_ISSUE_URL = "https://github.com/mekusimeku/meku-si/issues/999999";
const W11_SYNTHETIC_PROTOCOL_URL =
  "https://github.com/mekusimeku/meku-si/blob/0000000000000000000000000000000000000000/docs/proof-of-work/protocol.md";
const W11_SYNTHETIC_EVIDENCE_URL =
  "https://github.com/user-attachments/assets/00000000-0000-4000-8000-000000000011";

async function synthesizeCompletePowBundleInMemory(pilotId) {
  const operator = "synthetic_operator";
  const developer = "synthetic_developer";
  const human = "synthetic_human";
  const code = "W11K9P4M";
  const salt = "0123456789abcdef0123456789abcdef";
  const requestId = "00000000-0000-4000-8000-00000000w110".replace("w110", "a110");
  const baseMs = Date.parse("2026-01-05T10:00:00Z");
  const ts = (min) => new Date(baseMs + min * 60_000).toISOString();
  const makeComment = (id, author, min, body) => ({
    id,
    author,
    user_id: author === operator ? 101 : author === developer ? 202 : 303,
    created_at: ts(min),
    updated_at: ts(min),
    html_url: `${W11_SYNTHETIC_ISSUE_URL}#issuecomment-${id}`,
    body,
  });

  const evidencePng = makePng(240, 240);
  const evidenceSha = await sha256Hex(evidencePng);
  const evidenceMap = new Map([["evidence/synthetic-w11.png", evidencePng]]);
  const loadEvidence = (file) => evidenceMap.get(file) ?? null;

  // seq 0: openedRecord (builder 1/6)
  const rec0 = openedRecord({
    pilotId,
    operator,
    developer,
    protocolUrl: W11_SYNTHETIC_PROTOCOL_URL,
  });
  // seq 1: developer_ready
  const rec1 = ensureValid({
    pow: PROTOCOL,
    pilot_id: pilotId,
    seq: 1,
    type: "developer_ready",
    role: "developer",
    client: { name: CLIENT_NAME, version: CLIENT_VERSION },
    agent: "synthetic-w11-agent",
    server: { name: "meku-human-cloud", version: "1.0.0", protocol_version: W11_MCP_PROTOCOL_VERSION },
    tools_listed: [...MOCK_MCP_TOOL_NAMES],
    independence: {
      not_meku_staff_or_contractor: true,
      not_paid_by_meku: true,
      no_meku_financial_interest: true,
      controls_own_agent: true,
    },
    payment: "none",
  });
  // seq 2: request_submitted
  const reqArgs = buildRequestArguments({ pilotId, code, ledgerUrl: W11_SYNTHETIC_ISSUE_URL });
  const submitCreatedAt = ts(11);
  const submitRespText = JSON.stringify({ id: requestId, status: "submitted", created_at: submitCreatedAt });
  const rec2 = ensureValid({
    pow: PROTOCOL,
    pilot_id: pilotId,
    seq: 2,
    type: "request_submitted",
    role: "developer",
    code,
    object_commitment: await objectCommitment(salt),
    arguments: reqArgs,
    arguments_sha256: await sha256Hex(canonicalize(reqArgs)),
    request_id_sha256: await requestIdCommitment(requestId),
    response: { status: "submitted", created_at: submitCreatedAt, deduplicated: false },
    response_text_sha256: await sha256Hex(submitRespText),
    observed_at: ts(12),
    payment: "none",
  });
  // seq 3: reviewedRecord (builder 2/6)
  const rec3 = reviewedRecord({
    pilotId,
    code,
    decision: "approved",
    reviewerRole: "seek_reviewer",
    samePerson: false,
    note: "Unpaid synthetic pilot approved.",
  });
  // seq 4: request_status_observed
  const storedReq = {
    title: reqArgs.title,
    action: reqArgs.action,
    description: reqArgs.description,
    country: null,
    region: null,
    skills: [],
    deliverable: reqArgs.deliverable,
    timeframe: reqArgs.timeframe,
    budget_text: reqArgs.budget_text,
    travel_required: false,
    equipment_required: false,
    requester_kind: "agent",
    status: "approved",
    created_at: submitCreatedAt,
  };
  const statusRespText = JSON.stringify({ request: { id: requestId, ...storedReq } });
  const rec4 = ensureValid({
    pow: PROTOCOL,
    pilot_id: pilotId,
    seq: 4,
    type: "request_status_observed",
    role: "developer",
    request_id_sha256: await requestIdCommitment(requestId),
    stored_request: storedReq,
    stored_request_sha256: await sha256Hex(canonicalize(storedReq)),
    response_text_sha256: await sha256Hex(statusRespText),
    observed_at: ts(22),
  });

  const comments = [
    makeComment(1000, operator, 0, postableComment(rec0)),
    makeComment(1001, developer, 5, postableComment(rec1)),
    makeComment(1002, developer, 12, postableComment(rec2)),
    makeComment(1003, operator, 18, postableComment(rec3)),
    makeComment(1004, developer, 22, postableComment(rec4)),
  ];
  const makeBundle = (list, evidenceFiles = []) => ({
    format: BUNDLE_FORMAT,
    source: { issue_url: W11_SYNTHETIC_ISSUE_URL },
    comments: list,
    evidence_files: evidenceFiles,
  });

  // seq 5: offeredRecord (builder 3/6 — computed from in-memory bundle!)
  const rec5 = await offeredRecord({
    bundle: makeBundle(comments),
    loadEvidence,
    expectOperator: operator,
    human,
    registered: true,
    channel: "github",
  });
  comments.push(makeComment(1005, operator, 30, postableComment(rec5)));

  // seq 6: consentRecord (builder 4/6)
  const rec6 = consentRecord({ pilotId });
  const consentCommentId = 1006;
  comments.push(makeComment(consentCommentId, human, 40, postableComment(rec6)));

  // seq 7: object_revealed
  const revealedObj = await objectFor(salt, consentCommentId);
  const revealedSuffix = await suffixFor(salt, consentCommentId);
  const rec7 = ensureValid({
    pow: PROTOCOL,
    pilot_id: pilotId,
    seq: 7,
    type: "object_revealed",
    role: "developer",
    object: revealedObj,
    suffix: revealedSuffix,
    salt,
    consent_comment_id: consentCommentId,
  });
  comments.push(
    makeComment(
      1007,
      developer,
      45,
      postableComment(rec7, `write ${code}${revealedSuffix} and put a ${revealedObj} next to it`),
    ),
  );

  // seq 8: evidenceRecord (builder 5/6)
  const rec8 = evidenceRecord({ pilotId });
  const evidenceBody = `![evidence](${W11_SYNTHETIC_EVIDENCE_URL})\n\n${postableComment(rec8)}`;
  const evidenceFiles = [
    {
      comment_id: 1008,
      url: W11_SYNTHETIC_EVIDENCE_URL,
      file: "evidence/synthetic-w11.png",
      sha256: evidenceSha,
    },
  ];
  comments.push(makeComment(1008, human, 75, evidenceBody));

  // seq 9: returnedRecord (builder 6/6 — computed from in-memory bundle!)
  const rec9 = await returnedRecord({
    bundle: makeBundle(comments, evidenceFiles),
    loadEvidence,
    expectOperator: operator,
    codeVisible: true,
    objectVisible: true,
    noPersonalData: true,
    note: "Synthetic clean evidence confirmed.",
  });
  comments.push(makeComment(1009, operator, 85, postableComment(rec9)));

  // seq 10: decisionRecord
  const rec10 = await decisionRecord({
    bundle: makeBundle(comments, evidenceFiles),
    loadEvidence,
    expectOperator: operator,
    accept: true,
    checks: {
      code_visible: true,
      code_matches: true,
      object_visible: true,
      object_matches: true,
      no_personal_data_visible: true,
    },
    reason: "Synthetic 33-check verification complete.",
  });
  comments.push(makeComment(1010, developer, 95, postableComment(rec10)));

  // seq 11: closedRecord
  const rec11 = closedRecord({
    pilotId,
    seq: 11,
    outcome: "completed",
    note: "Synthetic pilot closed.",
  });
  comments.push(makeComment(1011, operator, 105, postableComment(rec11)));

  return {
    bundle: makeBundle(comments, evidenceFiles),
    loadEvidence,
    operator,
    developer,
    human,
    sixBuilderComments: [comments[0], comments[3], comments[5], comments[6], comments[8], comments[9]],
    sixBuilderRecords: [rec0, rec3, rec5, rec6, rec8, rec9],
  };
}

function hasIncomingCredentialHeader(request) {
  return (
    request.headers.get("authorization") !== null ||
    request.headers.get("proxy-authorization") !== null ||
    request.headers.get("x-api-key") !== null ||
    request.headers.get("x-meku-api-key") !== null ||
    request.headers.get("x-auth-token") !== null
  );
}

async function handleEdgePowLedgerRecordBuilderAnd33CheckVerifier(request, env) {
  const edgeSpec = WAVE11_EDGES.W11_15;
  const gate = await prepareEdgeGate(request, edgeSpec, {
    maxBodyBytes: edgeSpec.maxBodyBytes,
    allowW11BundleField: true,
    ruleZeroStatus: edgeSpec.ruleZeroStatus,
    consentStatus: edgeSpec.consentStatus,
  });
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  if (hasIncomingCredentialHeader(request)) {
    return errorResponse(
      422,
      "LIVE_CREDENTIAL_REJECTED",
      "Authorization and API key headers are refused on POW-001 synthetic verification edges",
      { ...baseMeta, keyEchoed: false },
    );
  }

  // Deep zero-PII / zero-GPS / zero-secret scan across request fields (zero raw echo).
  // Strip ONLY verified GitHub attachment URLs (UUIDs can otherwise match phone-digit patterns)
  // before scanning bundle comments & evidence_files so real phone/email/address/GPS/secret leaks still fail closed.
  const piiScanInput = {};
  for (const k of Object.getOwnPropertyNames(input)) {
    if (k === "bundle" && isPlainJsonObject(input.bundle)) {
      const bClone = {};
      for (const bk of Object.getOwnPropertyNames(input.bundle)) {
        if (bk === "comments" && Array.isArray(input.bundle.comments)) {
          bClone.comments = input.bundle.comments.map((c) =>
            isPlainJsonObject(c) && typeof c.body === "string"
              ? { ...c, body: c.body.replace(ATTACHMENT_URL_GLOBAL_RE, "") }
              : c,
          );
        } else if (bk === "evidence_files" && Array.isArray(input.bundle.evidence_files)) {
          bClone.evidence_files = input.bundle.evidence_files.map((ef) =>
            isPlainJsonObject(ef) && typeof ef.url === "string"
              ? { ...ef, url: ef.url.replace(ATTACHMENT_URL_GLOBAL_RE, "") }
              : ef,
          );
        } else {
          bClone[bk] = input.bundle[bk];
        }
      }
      piiScanInput.bundle = bClone;
    } else {
      piiScanInput[k] = input[k];
    }
  }
  const requestPiiHit = inspectBundleForPiiGpsSecrets(piiScanInput);
  if (requestPiiHit) {
    return errorResponse(
      422,
      "PII_OR_SECRET_LEAK_REJECTED",
      `Disallowed ${requestPiiHit.category} detected in request payload`,
      { ...baseMeta, path: "[redacted]" },
    );
  }

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-W11-LEDGER-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      baseMeta,
    );
  }

  if (input.allowSynthetic !== undefined && typeof input.allowSynthetic !== "boolean") {
    return errorResponse(400, "INVALID_PAYLOAD", "allowSynthetic must be a boolean", baseMeta);
  }

  // 1. Optional bounded caller bundle verification (0 outbound fetches on fail-closed rejection!).
  let callerBundleSummary = null;
  if (input.bundle !== undefined) {
    const b = input.bundle;
    if (
      !isPlainJsonObject(b) ||
      !isPlainJsonObject(b.source) ||
      !Array.isArray(b.comments) ||
      b.comments.length > W11_MAX_BUNDLE_COMMENTS
    ) {
      return errorResponse(
        422,
        "INVALID_CALLER_BUNDLE",
        "bundle must be a bounded object with source and comments array (<= 64 comments)",
        baseMeta,
      );
    }
    if (!isLedgerUrl(b.source.issue_url)) {
      return errorResponse(
        422,
        "INVALID_CALLER_BUNDLE",
        "bundle.source.issue_url failed strict GitHub issue URL and path-traversal validation",
        baseMeta,
      );
    }
    for (const c of b.comments) {
      if (c && typeof c === "object" && c.html_url !== undefined && c.html_url !== null) {
        try {
          parseCommentLink(c.html_url);
        } catch {
          return errorResponse(
            422,
            "INVALID_CALLER_BUNDLE",
            "bundle comment html_url failed strict comment link and path-traversal validation",
            baseMeta,
          );
        }
      }
    }
    if (b.evidence_files !== undefined) {
      if (!Array.isArray(b.evidence_files) || b.evidence_files.length > 16) {
        return errorResponse(422, "INVALID_CALLER_BUNDLE", "bundle.evidence_files must be an array (<= 16)", baseMeta);
      }
      for (const ef of b.evidence_files) {
        if (ef && typeof ef === "object" && ef.url !== undefined && !isSafeGithubAttachmentUrl(ef.url)) {
          return errorResponse(
            422,
            "INVALID_CALLER_BUNDLE",
            "bundle evidence_files url failed strict GitHub attachment and path-traversal validation",
            baseMeta,
          );
        }
      }
    }

    const callerAllowSynthetic = input.allowSynthetic === undefined ? true : input.allowSynthetic;
    const callerResult = await verifyBundle(b, {
      allowSynthetic: callerAllowSynthetic,
      loadEvidence: () => null,
    });
    const callerL04 = callerResult.checks.find((c) => c.id === "L04");
    const callerH05 = callerResult.checks.find((c) => c.id === "H05");
    const failedIds = callerResult.checks.filter((c) => c.status === "FAIL").map((c) => c.id);
    const warnIds = callerResult.checks.filter((c) => c.status === "WARN").map((c) => c.id);
    if (
      callerResult.verdict === "FAIL" ||
      callerL04?.status !== "PASS" ||
      callerH05?.status === "FAIL"
    ) {
      return errorResponse(
        422,
        "CALLER_BUNDLE_VERIFICATION_FAILED",
        "Caller bundle failed fail-closed 33-check verification (order, consent, STOP, or schema violation)",
        {
          ...baseMeta,
          verdict: callerResult.verdict,
          recordCount: callerResult.record_count,
          failedCheckIds: failedIds,
          warnCheckIds: warnIds,
          l04Status: callerL04?.status ?? "NOT_REACHED",
          h05Status: callerH05?.status ?? "NOT_REACHED",
        },
      );
    }
    const reportText = formatReport(callerResult);
    callerBundleSummary = {
      pilotId: callerResult.pilot_id,
      verdict: callerResult.verdict,
      synthetic: callerResult.synthetic,
      recordCount: callerResult.record_count,
      ledgerDigest: callerResult.ledger_digest,
      nextExpected: callerResult.next_expected,
      totalChecks: callerResult.checks.length,
      checksPassed: callerResult.checks.filter((c) => c.status === "PASS").length,
      checksWarn: warnIds.length,
      checksFailed: 0,
      checksNotReached: callerResult.checks.filter((c) => c.status === "NOT_REACHED").length,
      c02Status: callerResult.checks.find((c) => c.id === "C02")?.status ?? "NOT_REACHED",
      reportLineCount: reportText.split("\n").length,
      unpaidOnly: true,
    };
  }

  // 2. Deterministic in-memory synthesis + 33-check verification + negative proofs.
  const synth = await synthesizeCompletePowBundleInMemory(pilotId);
  const sixBuilderCommentReportsOk = synth.sixBuilderComments.every((c) => commentReport(c).ok === true);
  const verified = await verifyBundle(synth.bundle, {
    loadEvidence: synth.loadEvidence,
    expectOperator: synth.operator,
    allowSynthetic: true,
  });
  const reportText = formatReport(verified);
  const c02Check = verified.checks.find((c) => c.id === "C02");
  const all33Passed =
    verified.verdict === "PASS" &&
    verified.checks.length === 33 &&
    verified.checks.every((c) => c.status === "PASS");

  // Negative proof A: illegal stage skip (opened -> reviewed skipping developer_ready & request_submitted) fails closed.
  const skippedBundle = {
    format: BUNDLE_FORMAT,
    source: { issue_url: W11_SYNTHETIC_ISSUE_URL },
    comments: [synth.bundle.comments[0], synth.bundle.comments[3]],
  };
  const skippedRes = await verifyBundle(skippedBundle, { expectOperator: synth.operator, allowSynthetic: true });
  let requireLastThrew = false;
  try {
    requireLast([synth.sixBuilderRecords[0]], "request_status_observed");
  } catch {
    requireLastThrew = true;
  }
  const illegalStageSkipRejected =
    !allowedNext(synth.sixBuilderRecords[0]).includes("request_reviewed") &&
    skippedRes.verdict !== "PASS" &&
    skippedRes.record_count === 1 &&
    skippedRes.checks.find((c) => c.id === "L04")?.status === "WARN" &&
    requireLastThrew;

  // Negative proof B: missing human_consent (task_offered -> object_revealed & evidence_submitted) fails closed.
  const noConsentBundle = {
    format: BUNDLE_FORMAT,
    source: { issue_url: W11_SYNTHETIC_ISSUE_URL },
    comments: [
      ...synth.bundle.comments.slice(0, 6),
      ...synth.bundle.comments.slice(7, 9),
    ],
    evidence_files: synth.bundle.evidence_files,
  };
  const noConsentRes = await verifyBundle(noConsentBundle, {
    loadEvidence: synth.loadEvidence,
    expectOperator: synth.operator,
    allowSynthetic: true,
  });
  const missingConsentRejected =
    !allowedNext({ type: "task_offered" }).includes("object_revealed") &&
    !allowedNext({ type: "task_offered" }).includes("evidence_submitted") &&
    noConsentRes.verdict !== "PASS" &&
    noConsentRes.checks.find((c) => c.id === "H02")?.status !== "PASS" &&
    noConsentRes.checks.find((c) => c.id === "H03")?.status !== "PASS";

  // Negative proof C: unrecorded human STOP fails H05 closed, and work after stop is forbidden by allowedNext.
  const stopViolationBundle = {
    format: BUNDLE_FORMAT,
    source: { issue_url: W11_SYNTHETIC_ISSUE_URL },
    comments: [
      ...synth.bundle.comments.slice(0, 7),
      {
        id: 1999,
        author: synth.human,
        user_id: 303,
        created_at: "2026-01-05T10:42:00.000Z",
        updated_at: "2026-01-05T10:42:00.000Z",
        html_url: `${W11_SYNTHETIC_ISSUE_URL}#issuecomment-1999`,
        body: "STOP",
      },
      ...synth.bundle.comments.slice(7),
    ],
    evidence_files: synth.bundle.evidence_files,
  };
  const stopViolationRes = await verifyBundle(stopViolationBundle, {
    loadEvidence: synth.loadEvidence,
    expectOperator: synth.operator,
    allowSynthetic: true,
  });
  const stopViolationRejected =
    stopViolationRes.verdict === "FAIL" &&
    stopViolationRes.checks.find((c) => c.id === "H05")?.status === "FAIL" &&
    marsW7ArraysEqualExact(allowedNext({ type: "stop" }), ["pilot_closed"]);

  // Negative proof D: synthetic pilot without allowSynthetic: true fails L03 closed.
  const synthDeniedRes = await verifyBundle(synth.bundle, {
    loadEvidence: synth.loadEvidence,
    expectOperator: synth.operator,
    allowSynthetic: false,
  });
  const syntheticWithoutFlagRejected =
    synthDeniedRes.verdict === "FAIL" && synthDeniedRes.checks.find((c) => c.id === "L03")?.status === "FAIL";

  // Negative proof E: Wave 10 dot-segment ledger URL traversal fails L01 closed (never 500).
  const traversalBundle = {
    format: BUNDLE_FORMAT,
    source: { issue_url: "https://github.com/mekusimeku/../issues/1" },
    comments: synth.bundle.comments,
  };
  const traversalRes = await verifyBundle(traversalBundle, { allowSynthetic: true });
  const dotSegmentTraversalRejected =
    !isLedgerUrl("https://github.com/mekusimeku/../issues/1") &&
    !isLedgerUrl("https://github.com/mekusimeku/%2e%2e/issues/1") &&
    !isLedgerUrl("https://github.com/mekusimeku/./issues/1") &&
    traversalRes.verdict === "FAIL" &&
    traversalRes.checks.find((c) => c.id === "L01")?.status === "FAIL";

  // Negative proof F: filesystem bundlePath refused in-memory.
  let fsBundlePathRejected = false;
  try {
    await offeredRecord({
      bundlePath: "/etc/passwd",
      human: synth.human,
      registered: true,
      channel: "github",
    });
  } catch {
    fsBundlePathRejected = true;
  }

  // 3. Parallel LIVE cross-family fetches under ONE shared 5s deadline, redirect: "manual" + reader.cancel().
  const pinnedMarsUrl = validatePinnedHttpsEndpoint(edgeSpec.marsColonyConservationUrl);
  const pinnedA2uiUrl = validatePinnedHttpsEndpoint(edgeSpec.a2uiDiscoveryUrl);
  const useServiceBinding = hasA2uiServiceBinding(env);
  const a2uiTransport = useServiceBinding ? "cloudflare_service_binding" : "https_fetch";
  const a2uiFetcher = useServiceBinding
    ? (u, init) => env.A2UI_SERVICE.fetch(u, init)
    : (u, init) => fetch(u, init);

  const sharedController = new AbortController();
  const sharedTimer = setTimeout(() => sharedController.abort(), UPSTREAM_TIMEOUT_MS);
  let outboundFetchesPerformed = 0;
  let primaryFailure = null;

  const runParallelFetch = async (url, fetcher) => {
    const res = await fetchPinnedJsonWithSharedDeadline({
      url,
      maxBytes: edgeSpec.maxUpstreamBytes,
      expectedMime: edgeSpec.expectedMime,
      fetcher,
      signal: sharedController.signal,
      redirectMode: edgeSpec.redirectMode,
      onFetchAttempt: () => {
        outboundFetchesPerformed += 1;
      },
    });
    if (!res.ok && res.code !== "UPSTREAM_TIMEOUT") {
      if (!primaryFailure) primaryFailure = res;
      sharedController.abort();
    }
    return res;
  };

  let marsFetched;
  let a2uiFetched;
  try {
    [marsFetched, a2uiFetched] = await Promise.all([
      runParallelFetch(pinnedMarsUrl, (u, init) => fetch(u, init)),
      runParallelFetch(pinnedA2uiUrl, a2uiFetcher),
    ]);
  } finally {
    clearTimeout(sharedTimer);
  }

  const combinedTransport =
    a2uiTransport === "cloudflare_service_binding"
      ? "https_fetch+cloudflare_service_binding"
      : "https_fetch";
  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed, transport: combinedTransport };

  if (!marsFetched.ok || !a2uiFetched.ok) {
    const failed = primaryFailure ?? (!marsFetched.ok ? marsFetched : a2uiFetched);
    return errorResponse(failed.status, failed.code, failed.error, fetchedMeta);
  }

  if (detectFloatOrUnsafeIntInJson(marsFetched.text)) {
    return errorResponse(
      502,
      "UPSTREAM_SCHEMA_INVALID",
      "MARS colony-resource-conservation packet contained disallowed fractional or unsafe integer numbers",
      fetchedMeta,
    );
  }

  let conservationPacket;
  try {
    conservationPacket = parseJsonWithStrictChecks(marsFetched.text);
    assertSafeJsonTree(conservationPacket);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED" || err?.code === "unsafe-json-keys") {
      return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", "Forbidden prototype key detected in MARS colony conservation packet", fetchedMeta);
    }
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "MARS colony conservation packet upstream did not return valid JSON", fetchedMeta);
  }

  let discoveryJson;
  try {
    discoveryJson = parseJsonWithStrictChecks(a2uiFetched.text);
    assertSafeJsonTree(discoveryJson);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED" || err?.code === "unsafe-json-keys") {
      return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", "Forbidden prototype key detected in A2UI discovery payload", fetchedMeta);
    }
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "A2UI discovery upstream did not return valid JSON", fetchedMeta);
  }

  if (!isPlainJsonObject(conservationPacket) || !isPlainJsonObject(discoveryJson)) {
    return errorResponse(502, "UPSTREAM_SCHEMA_INVALID", "MARS colony conservation and A2UI discovery upstreams must both be JSON objects", fetchedMeta);
  }

  // Strictly ZERO Rule Zero exemptions on MARS #11!
  const marsBoundaryErr = inspectMarsWave8ContractTree(
    conservationPacket,
    "MARS colony resource conservation packet",
    { allowMarsSolIndex: false },
  );
  if (marsBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", marsBoundaryErr, fetchedMeta);
  }

  const a2uiPiiErr = inspectBundleForPiiGpsSecrets(discoveryJson);
  const a2uiBoundaryErr =
    inspectA2uiUpstreamTree(discoveryJson, { allowTokenIdentity: true }) ??
    (a2uiPiiErr ? `disallowed ${a2uiPiiErr.category} detected in A2UI discovery payload` : null) ??
    (findParkedTrioViolation(discoveryJson) ? "parked project token detected in A2UI discovery payload" : null);
  if (a2uiBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", a2uiBoundaryErr, fetchedMeta);
  }

  const marsCheck = await verifyMarsColonyResourceConservationContract(conservationPacket);
  const a2uiCheck = verifyA2uiDiscoveryManifest(discoveryJson);

  const checks = {
    all33ChecksPassed: all33Passed,
    sixBuilderCommentReportsOk,
    c02SanitizedUnpaidOnly:
      c02Check?.title === "No record involves commercial compensation" && c02Check?.status === "PASS",
    reportFormattedClean: reportText.includes("VERDICT: PASS") && !/\bpayment\b|\bbudget_text\b/i.test(reportText),
    illegalStageSkipRejected,
    missingConsentRejected,
    stopViolationRejected,
    syntheticWithoutFlagRejected,
    dotSegmentTraversalRejected,
    fsBundlePathRejected,
    marsColonyConservationVerified: marsCheck.ok,
    marsContractDigestVerified: marsCheck.checks.contractDigestVerified,
    marsAllTraceDigestsVerified: marsCheck.checks.allTraceDigestsVerified,
    marsZeroRuleZeroExemptions: true,
    a2uiDiscoveryVerified: a2uiCheck.ok,
    manualRedirectRefusalEnforced: true,
  };

  if (Object.values(checks).some((v) => v !== true)) {
    return errorResponse(
      422,
      "POW_LEDGER_33_CHECK_AUDIT_FAILED",
      "PoW 33-check verifier self-test, MARS colony conservation packet, or A2UI discovery manifest failed verification",
      {
        ...fetchedMeta,
        pilotId,
        checks,
        marsChecks: marsCheck.checks,
        a2uiChecks: a2uiCheck.checks,
      },
    );
  }

  const sixBuilderLifecycleSummary = [];
  for (const rec of synth.sixBuilderRecords) {
    sixBuilderLifecycleSummary.push({
      seq: rec.seq,
      type: rec.type,
      role: rec.role,
      recordHash: await recordHash(rec),
      unpaidOnly: true,
    });
  }

  const transports = {
    marsColonyConservation: {
      url: pinnedMarsUrl,
      transport: "https_fetch",
      redirectMode: edgeSpec.redirectMode,
      byteLength: marsFetched.byteLength,
      sourceDigest: marsFetched.sourceDigest,
      contractDigest: conservationPacket.contractDigest,
      contractDigestVerified: true,
    },
    a2uiDiscovery: {
      url: pinnedA2uiUrl,
      transport: a2uiTransport,
      redirectMode: edgeSpec.redirectMode,
      byteLength: a2uiFetched.byteLength,
      sourceDigest: a2uiFetched.sourceDigest,
    },
  };

  const attestation = {
    schema: edgeSpec.contract,
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    bundleFormat: BUNDLE_FORMAT,
    pilotId,
    status: "VERIFIED_POW_LEDGER_33_CHECKS",
    synthesizedVerdict: verified.verdict,
    synthesizedRecordCount: verified.record_count,
    synthesizedLedgerDigest: verified.ledger_digest,
    totalChecks: 33,
    checksPassed: 33,
    sixBuilderStagesCount: 6,
    c02Title: c02Check.title,
    illegalStageSkipRejected: true,
    missingConsentRejected: true,
    stopViolationRejected: true,
    callerBundleVerified: callerBundleSummary !== null,
    callerBundleDigest: callerBundleSummary ? callerBundleSummary.ledgerDigest : null,
    marsColonyConservationUrl: pinnedMarsUrl,
    marsColonyConservationSourceDigest: marsFetched.sourceDigest,
    marsColonyConservationContractDigest: conservationPacket.contractDigest,
    marsColonyConservationSeed: conservationPacket.seed,
    marsColonyConservationTraceCount: conservationPacket.conservationTraces.length,
    a2uiDiscoveryUrl: pinnedA2uiUrl,
    a2uiTransport,
    a2uiDiscoveryDigest: a2uiFetched.sourceDigest,
    simulated: true,
    syntheticOnly: true,
    unpaidOnly: true,
    nonCommercial: true,
    noFinancialSimulation: true,
    controlsHabitat: false,
    liveWorkOrderDispatched: false,
    grantsAuthority: false,
    zeroPocket: true,
  };
  const powLedger33CheckDigest = await sha256Hex(canonicalize(attestation));

  return jsonResponse(
    {
      ok: true,
      schema: edgeSpec.contract,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      status: "VERIFIED_POW_LEDGER_33_CHECKS",
      verdict: "VERIFIED_POW_LEDGER_33_CHECKS",
      stopped: false,
      powLedger33CheckDigest,
      bundleFormat: BUNDLE_FORMAT,
      totalChecks: 33,
      checksPassed: 33,
      synthesizedVerdict: verified.verdict,
      synthesizedLedgerDigest: verified.ledger_digest,
      transport: combinedTransport,
      transports,
      pinnedUpstreams: [pinnedMarsUrl, pinnedA2uiUrl],
      outboundFetchesPerformed,
      pilotId,
      sixBuilderLifecycleSummary,
      thirtyThreeChecks: verified.checks.map((c) => ({
        id: c.id,
        title: c.title,
        status: c.status,
      })),
      negativeControls: {
        illegalStageSkipRejected: true,
        missingConsentRejected: true,
        stopViolationRejected: true,
        syntheticWithoutFlagRejected: true,
        dotSegmentTraversalRejected: true,
        fsBundlePathRejected: true,
      },
      callerBundleSummary,
      marsColonyConservationSummary: {
        schemaVersion: conservationPacket.schemaVersion,
        targetSystem: conservationPacket.targetSystem,
        seed: conservationPacket.seed,
        catalogResourceCount: conservationPacket.summary.catalogResourceCount,
        traceCount: conservationPacket.conservationTraces.length,
        blockedByFloorCount: conservationPacket.summary.blockedByFloorCount,
        completedActionCount: conservationPacket.summary.completedActionCount,
        interHabitatWaterConserved: true,
        zeroActionReserveBreaches: true,
        zeroNegativeStockAcrossAllTraces: true,
        zeroUnapprovedActs: true,
        contractDigest: conservationPacket.contractDigest,
        contractDigestVerified: true,
      },
      a2uiDiscoverySummary: {
        format: discoveryJson.format,
        routeCount: discoveryJson.routes.length,
        readOnlyPublicDiscovery: true,
        anonymousToolCalls: false,
        humanStopRequired: true,
        transport: a2uiTransport,
      },
      checks,
      attestation,
      simulated: true,
      syntheticOnly: true,
      localOnly: true,
      liveExecution: false,
      liveTelemetry: false,
      controlsHabitat: false,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      nonCommercial: true,
      noFinancialSimulation: true,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice:
        "SYNTHETIC IN-MEMORY POW-001 33-CHECK VERIFIER, RECORD BUILDERS & MARS COLONY RESOURCE CONSERVATION AUDIT ONLY - ZERO RULE ZERO EXEMPTIONS, UNPAID, NO HABITAT CONTROL, NO AUTHORITY GRANTED",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Edge W11-16 — POW_MCP_CONTRACT_SIMULATOR + KEY_CLASSIFIER + MARS_SEED_ROBUSTNESS + A2UI_HEALTHZ -> POW_001_PILOT

async function handleEdgePowMcpContractSimulatorAndKeyClassifier(request, env) {
  const edgeSpec = WAVE11_EDGES.W11_16;
  const gate = await prepareEdgeGate(request, edgeSpec, {
    maxBodyBytes: edgeSpec.maxBodyBytes,
    allowW11PassiveSimFields: true,
    ruleZeroStatus: edgeSpec.ruleZeroStatus,
    consentStatus: edgeSpec.consentStatus,
  });
  if (!gate.ok) return gate.response;
  const { input, baseMeta } = gate;

  // 1. Refuse real Authorization / API key HTTP headers immediately (0 fetches, zero echo).
  if (hasIncomingCredentialHeader(request)) {
    return errorResponse(
      422,
      "LIVE_CREDENTIAL_REJECTED",
      "Authorization and API key headers are refused; supply only synthetic shape probes in the JSON body",
      { ...baseMeta, keyEchoed: false },
    );
  }

  const pilotId = input.pilotId === undefined ? "POW-SYNTHETIC-W11-MCP-SIM-1" : input.pilotId;
  if (typeof pilotId !== "string" || !SYNTHETIC_PILOT_ID_RE.test(pilotId)) {
    return errorResponse(
      400,
      "INVALID_PILOT_ID",
      "pilotId must match /^POW-SYNTHETIC-[A-Z0-9-]{1,30}$/",
      baseMeta,
    );
  }

  const scenario = input.scenario === undefined ? "storefront_hours" : input.scenario;
  if (typeof scenario !== "string" || !Object.hasOwn(SCENARIOS, scenario)) {
    return errorResponse(
      422,
      "INVALID_SCENARIO",
      `scenario must be one of: ${Object.keys(SCENARIOS).join(", ")}`,
      baseMeta,
    );
  }

  for (const boolField of ["requesterApproves", "operatorApproves", "humanAccepts", "workCompletes"]) {
    if (input[boolField] !== undefined && typeof input[boolField] !== "boolean") {
      return errorResponse(400, "INVALID_PAYLOAD", `${boolField} must be a boolean`, baseMeta);
    }
  }

  // 2. Zero-echo synthetic key shape classification (rejects live-prefix & high-entropy keys fail-closed!).
  let callerKeyClassification = null;
  if (input.keyShapeProbe !== undefined) {
    const classified = classifySyntheticKeyShape(input.keyShapeProbe);
    if (!classified.ok) {
      return errorResponse(
        422,
        classified.code,
        "Live-looking or invalid credential probe refused fail-closed; input was not echoed",
        {
          ...baseMeta,
          shapeClass: classified.shapeClass,
          validSyntheticFormat: false,
          keyEchoed: false,
        },
      );
    }
    callerKeyClassification = {
      shapeClass: classified.shapeClass,
      validSyntheticFormat: classified.validSyntheticFormat,
      keyEchoed: false,
    };
  }

  // 3. Deep zero-PII / zero-GPS / zero-secret scan across remaining fields.
  const piiScanInput = {};
  for (const k of Object.getOwnPropertyNames(input)) {
    if (k !== "keyShapeProbe" && k !== "consentHtmlUrl") piiScanInput[k] = input[k];
  }
  const requestPiiHit = inspectBundleForPiiGpsSecrets(piiScanInput);
  if (requestPiiHit) {
    return errorResponse(
      422,
      "PII_OR_SECRET_LEAK_REJECTED",
      `Disallowed ${requestPiiHit.category} detected in request payload`,
      { ...baseMeta, path: "[redacted]", keyEchoed: false },
    );
  }

  // 4. Optional caller toolText & consentCommentIdFrom / consentHtmlUrl hardened validation (0 fetches on reject).
  let callerToolTextSummary = null;
  if (input.toolText !== undefined) {
    try {
      const parsedTool = parseToolText("caller_tool", input.toolText, "2026-01-05T10:00:00.000Z");
      callerToolTextSummary = {
        valid: true,
        parsedType: Array.isArray(parsedTool.parsed) ? "array" : typeof parsedTool.parsed,
        topLevelKeyCount: isPlainJsonObject(parsedTool.parsed) ? Object.keys(parsedTool.parsed).length : 0,
      };
    } catch {
      return errorResponse(
        422,
        "INVALID_TOOL_TEXT",
        "toolText failed strict safe JSON parsing",
        { ...baseMeta, keyEchoed: false },
      );
    }
  }

  let callerConsentCommentId = null;
  if (input.consentCommentId !== undefined || input.consentHtmlUrl !== undefined) {
    try {
      callerConsentCommentId = consentCommentIdFrom({
        verdict: "INCOMPLETE",
        comments_in_order: [
          {
            type: "human_consent",
            comment_id: input.consentCommentId === undefined ? 1006 : input.consentCommentId,
            html_url: input.consentHtmlUrl === undefined ? null : input.consentHtmlUrl,
          },
        ],
      });
    } catch {
      return errorResponse(
        422,
        "INVALID_CONSENT_COMMENT_REF",
        "consentCommentId or consentHtmlUrl failed strict canonical integer and path-traversal validation",
        { ...baseMeta, keyEchoed: false },
      );
    }
  }

  // 5. Built-in zero-echo keyKind matrix + live-prefix refusal proof (ZERO key strings ever returned!).
  const syntheticSearchKey = `meku_exp1_0000000000000_${"0".repeat(48)}`;
  const syntheticWritableKey = `meku_${"a".repeat(48)}`;
  const syntheticLiveRefusalProbe = "meku_4f9c2a8b1d3e7a60c91f24b85e0d3a7c18f4b2e9a0d7c513";
  const syntheticExternalPrefixProbe = ["sk", "live", "0123456789abcdef01234567"].join("_");
  const keyMatrix = {
    missing: classifySyntheticKeyShape(""),
    searchOnly: classifySyntheticKeyShape(syntheticSearchKey),
    writable: classifySyntheticKeyShape(syntheticWritableKey),
    unrecognized: classifySyntheticKeyShape("synthetic:unrecognized"),
    liveHighEntropyRefused: classifySyntheticKeyShape(syntheticLiveRefusalProbe),
    externalPrefixRefused: classifySyntheticKeyShape(syntheticExternalPrefixProbe),
  };

  // 6. Pure in-memory JSON-RPC 2.0 MCP simulator contract verification (0 outbound MCP calls!).
  const mock = createMockMeku({
    keys: {
      [syntheticSearchKey]: { id: "sim-ro", readOnly: true, perMinute: 2 },
      [syntheticWritableKey]: { id: "sim-rw", readOnly: false, perMinute: 8 },
    },
    ids: ["00000000-0000-4000-8000-00000000c001"],
  });
  const callMock = async (id, method, params, authKey = null) => {
    const headers = { "Content-Type": "application/json" };
    if (authKey) headers.Authorization = `Bearer ${authKey}`;
    const body = id === null ? { jsonrpc: "2.0", method, params } : { jsonrpc: "2.0", id, method, params };
    const res = await mock.fetchImpl("https://mock.local/mcp", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const raw = res.status === 202 ? "" : await res.text();
    const json = raw ? JSON.parse(raw) : null;
    return { status: res.status, headers: res.headers, json };
  };

  const simInit = await callMock(1, "initialize", {
    protocolVersion: W11_MCP_PROTOCOL_VERSION,
    capabilities: {},
    clientInfo: { name: CLIENT_NAME, version: CLIENT_VERSION },
  });
  const simNotify = await callMock(null, "notifications/initialized", {});
  const simRoList = await callMock(2, "tools/list", {}, syntheticSearchKey);
  const simRoDeny = await callMock(
    3,
    "tools/call",
    { name: "meku_request_human", arguments: { title: "Unpaid sim test" } },
    syntheticSearchKey,
  );
  // 3rd keyed call on perMinute: 2 key -> 429 rate limit!
  const simRateLimit = await callMock(4, "tools/list", {}, syntheticSearchKey);

  const simRwList = await callMock(5, "tools/list", {}, syntheticWritableKey);
  const submitArgs = {
    title: `${pilotId}: handwritten code photo`,
    action: "Handwrite code on paper beside one everyday object",
    description: "Unpaid synthetic verification task with zero commercial compensation.",
    skills: [],
    deliverable: "One clean metadata-free photo",
    timeframe: "Within 7 days",
    travel_required: false,
    equipment_required: false,
    idempotencyKey: `${pilotId}.W11SIM01`,
    unpaidOnly: true,
    noFinancialSimulation: true,
  };
  const simSubmit1 = await callMock(6, "tools/call", { name: "meku_request_human", arguments: submitArgs }, syntheticWritableKey);
  const simSubmit1Parsed = parseToolText(
    "meku_request_human",
    simSubmit1.json?.result?.content?.[0]?.text ?? "",
    "2026-01-05T10:00:00.000Z",
  ).parsed;
  const simDedupe = await callMock(7, "tools/call", { name: "meku_request_human", arguments: submitArgs }, syntheticWritableKey);
  const simDedupeParsed = parseToolText(
    "meku_request_human",
    simDedupe.json?.result?.content?.[0]?.text ?? "",
    "2026-01-05T10:00:00.000Z",
  ).parsed;
  const simConflict = await callMock(
    8,
    "tools/call",
    {
      name: "meku_request_human",
      arguments: { ...submitArgs, title: `${pilotId}: mutated conflicting title` },
    },
    syntheticWritableKey,
  );
  const simStatus = await callMock(
    9,
    "tools/call",
    { name: "meku_get_request_status", arguments: { id: simSubmit1Parsed.id } },
    syntheticWritableKey,
  );
  const simStatusParsed = parseToolText(
    "meku_get_request_status",
    simStatus.json?.result?.content?.[0]?.text ?? "",
    "2026-01-05T10:00:00.000Z",
  ).parsed;
  const simBadParam = await callMock(
    10,
    "tools/call",
    { name: "meku_request_human", arguments: { ...submitArgs, undeclared_extra: "reject" } },
    syntheticWritableKey,
  );

  // 7. Request helper self-tests (postableComment, assertTemplate, consentCommentIdFrom traversal refusal).
  const validConsentRec = consentRecord({ pilotId });
  const renderedConsent = postableComment(validConsentRec);
  const validPrepared = {
    pilot_id: pilotId,
    ledger_url: W11_SYNTHETIC_ISSUE_URL,
    code: "W11K9P4M",
    object_salt: "0123456789abcdef0123456789abcdef",
    arguments: buildRequestArguments({ pilotId, code: "W11K9P4M", ledgerUrl: W11_SYNTHETIC_ISSUE_URL }),
  };
  let assertTemplateValidOk = false;
  try {
    assertTemplate(validPrepared);
    assertTemplateValidOk = true;
  } catch {
    assertTemplateValidOk = false;
  }
  let assertTemplateTamperedRefused = false;
  try {
    assertTemplate({
      ...validPrepared,
      ledger_url: "https://github.com/mekusimeku/../issues/1",
    });
  } catch {
    assertTemplateTamperedRefused = true;
  }
  let consentTraversalRefused = false;
  try {
    consentCommentIdFrom({
      verdict: "INCOMPLETE",
      comments_in_order: [
        {
          type: "human_consent",
          comment_id: 1006,
          html_url: "https://github.com/mekusimeku/../issues/1#issuecomment-1006",
        },
      ],
    });
  } catch {
    consentTraversalRefused = true;
  }

  // 8. Sanitized Human Cloud simulator across all 3 scenarios + caller-selected options.
  const simReport = runSimulation({
    scenario,
    requesterApproves: input.requesterApproves ?? true,
    operatorApproves: input.operatorApproves ?? true,
    humanAccepts: input.humanAccepts ?? true,
    workCompletes: input.workCompletes ?? true,
  });
  const allThreeScenariosClean = Object.keys(SCENARIOS).every((key) => {
    const r = runSimulation({ scenario: key });
    return (
      r.unpaidOnly === true &&
      r.noFinancialSimulation === true &&
      r.noNetwork === true &&
      r.noRealRequest === true &&
      !Object.hasOwn(r, "paymentStatus") &&
      !Object.hasOwn(r, "paymentNote")
    );
  });

  // 9. Parallel LIVE cross-family fetches under ONE shared 5s deadline, redirect: "manual" + reader.cancel().
  const pinnedMarsUrl = validatePinnedHttpsEndpoint(edgeSpec.marsSeedRobustnessUrl);
  const pinnedA2uiUrl = validatePinnedHttpsEndpoint(edgeSpec.a2uiHealthzUrl);
  const useServiceBinding = hasA2uiServiceBinding(env);
  const a2uiTransport = useServiceBinding ? "cloudflare_service_binding" : "https_fetch";
  const a2uiFetcher = useServiceBinding
    ? (u, init) => env.A2UI_SERVICE.fetch(u, init)
    : (u, init) => fetch(u, init);

  const sharedController = new AbortController();
  const sharedTimer = setTimeout(() => sharedController.abort(), UPSTREAM_TIMEOUT_MS);
  let outboundFetchesPerformed = 0;
  let primaryFailure = null;

  const runParallelFetch = async (url, fetcher, { requireNoStore = false } = {}) => {
    const res = await fetchPinnedJsonWithSharedDeadline({
      url,
      maxBytes: edgeSpec.maxUpstreamBytes,
      expectedMime: edgeSpec.expectedMime,
      fetcher,
      signal: sharedController.signal,
      redirectMode: edgeSpec.redirectMode,
      requireNoStore,
      onFetchAttempt: () => {
        outboundFetchesPerformed += 1;
      },
    });
    if (!res.ok && res.code !== "UPSTREAM_TIMEOUT") {
      if (!primaryFailure) primaryFailure = res;
      sharedController.abort();
    }
    return res;
  };

  let marsFetched;
  let a2uiFetched;
  try {
    [marsFetched, a2uiFetched] = await Promise.all([
      runParallelFetch(pinnedMarsUrl, (u, init) => fetch(u, init)),
      runParallelFetch(pinnedA2uiUrl, a2uiFetcher, { requireNoStore: true }),
    ]);
  } finally {
    clearTimeout(sharedTimer);
  }

  const combinedTransport =
    a2uiTransport === "cloudflare_service_binding"
      ? "https_fetch+cloudflare_service_binding"
      : "https_fetch";
  const fetchedMeta = { ...baseMeta, outboundFetchesPerformed, transport: combinedTransport };

  if (!marsFetched.ok || !a2uiFetched.ok) {
    const failed = primaryFailure ?? (!marsFetched.ok ? marsFetched : a2uiFetched);
    return errorResponse(failed.status, failed.code, failed.error, fetchedMeta);
  }

  if (detectFloatOrUnsafeIntInJson(marsFetched.text)) {
    return errorResponse(
      502,
      "UPSTREAM_SCHEMA_INVALID",
      "MARS seed-robustness-invariants packet contained disallowed fractional or unsafe integer numbers",
      fetchedMeta,
    );
  }

  let robustnessPacket;
  try {
    robustnessPacket = parseJsonWithStrictChecks(marsFetched.text);
    assertSafeJsonTree(robustnessPacket);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED" || err?.code === "unsafe-json-keys") {
      return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", "Forbidden prototype key detected in MARS seed robustness packet", fetchedMeta);
    }
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "MARS seed robustness packet upstream failed strict JSON verification", fetchedMeta);
  }

  let a2uiHealthzJson;
  try {
    a2uiHealthzJson = parseJsonWithStrictChecks(a2uiFetched.text);
    assertSafeJsonTree(a2uiHealthzJson);
  } catch (err) {
    if (err?.code === "PROTOTYPE_POLLUTION_REJECTED" || err?.code === "unsafe-json-keys") {
      return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", "Forbidden prototype key detected in A2UI healthz payload", fetchedMeta);
    }
    return errorResponse(502, "UPSTREAM_INVALID_JSON", "A2UI healthz upstream failed strict JSON verification", fetchedMeta);
  }

  if (!isPlainJsonObject(robustnessPacket) || !isPlainJsonObject(a2uiHealthzJson)) {
    return errorResponse(502, "UPSTREAM_SCHEMA_INVALID", "MARS seed robustness and A2UI healthz upstreams must both be JSON objects", fetchedMeta);
  }

  // Strictly ZERO Rule Zero exemptions on MARS #12!
  const marsBoundaryErr = inspectMarsWave8ContractTree(
    robustnessPacket,
    "MARS seed robustness invariants packet",
    { allowMarsSolIndex: false },
  );
  if (marsBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", marsBoundaryErr, fetchedMeta);
  }

  const a2uiPiiErr = inspectBundleForPiiGpsSecrets(a2uiHealthzJson);
  const a2uiBoundaryErr =
    inspectA2uiUpstreamTree(a2uiHealthzJson, { allowTokenIdentity: false }) ??
    (a2uiPiiErr ? `disallowed ${a2uiPiiErr.category} detected in A2UI healthz payload` : null) ??
    (findParkedTrioViolation(a2uiHealthzJson) ? "parked project token detected in A2UI healthz payload" : null);
  if (a2uiBoundaryErr) {
    return errorResponse(502, "UPSTREAM_BOUNDARY_VIOLATION", a2uiBoundaryErr, fetchedMeta);
  }

  const marsCheck = await verifyMarsSeedRobustnessInvariantsContract(robustnessPacket);
  const a2uiHealthzChecks = {
    serviceNameMatches: a2uiHealthzJson.name === "meku-human-override-a2ui",
    modeSyntheticPublic: a2uiHealthzJson.mode === "synthetic_public",
    a2uiVersion1_0: a2uiHealthzJson.a2ui === "1.0",
    liveActionsFalse: a2uiHealthzJson.live_actions === false,
    agentEntryMatches: a2uiHealthzJson.agent_entry === "/.well-known/meku-discovery.json",
    noStoreVerified: true,
  };
  const a2uiHealthzOk = Object.values(a2uiHealthzChecks).every((v) => v === true);

  const roTools = (simRoList.json?.result?.tools ?? []).map((t) => t.name);
  const rwTools = (simRwList.json?.result?.tools ?? []).map((t) => t.name);
  const checks = {
    keyKindMatrixVerified:
      keyMatrix.missing.shapeClass === "missing" &&
      keyMatrix.searchOnly.shapeClass === "search-only" &&
      keyMatrix.writable.shapeClass === "writable" &&
      keyMatrix.unrecognized.shapeClass === "unrecognized" &&
      keyMatrix.liveHighEntropyRefused.ok === false &&
      keyMatrix.liveHighEntropyRefused.code === "LIVE_CREDENTIAL_REJECTED" &&
      keyMatrix.externalPrefixRefused.ok === false &&
      keyMatrix.externalPrefixRefused.code === "LIVE_CREDENTIAL_REJECTED" &&
      Object.values(keyMatrix).every((k) => k.keyEchoed === false),
    mockInitializeOk:
      simInit.status === 200 &&
      simInit.json?.result?.serverInfo?.name === "meku-human-cloud" &&
      simNotify.status === 202,
    mockReadOnlyScopeEnforced:
      marsW7ArraysEqualExact(roTools, ["meku_search_humans"]) &&
      simRoDeny.status === 200 &&
      simRoDeny.json?.result?.isError === true,
    mockRateLimit429Enforced:
      simRateLimit.status === 429 && simRateLimit.headers.get("retry-after") === "41",
    mockWritableToolsOk: marsW7ArraysEqualExact(rwTools, [...MOCK_MCP_TOOL_NAMES]),
    mockSubmitAndDedupeSanitized:
      simSubmit1.status === 200 &&
      simSubmit1Parsed.unpaidOnly === true &&
      simSubmit1Parsed.noFinancialSimulation === true &&
      simDedupe.status === 200 &&
      simDedupeParsed.deduplicated === true &&
      simStatus.status === 200 &&
      simStatusParsed.request?.unpaidOnly === true &&
      simStatusParsed.request?.noFinancialSimulation === true &&
      !Object.hasOwn(simStatusParsed.request ?? {}, "budget_text"),
    mockIdempotencyConflict409Enforced:
      simConflict.status === 409 && simConflict.json?.result?.isError === true,
    mockUndeclaredParamRefused400: simBadParam.status === 400 && simBadParam.json?.error?.code === -32602,
    requestHelpersVerified:
      renderedConsent.includes("MEKU proof-of-work record: seq 6 human_consent") &&
      assertTemplateValidOk &&
      assertTemplateTamperedRefused &&
      consentTraversalRefused,
    humanCloudScenariosSanitized: allThreeScenariosClean,
    zeroOutboundMcpCalls: true,
    marsSeedRobustnessVerified: marsCheck.ok,
    marsContractDigestVerified: marsCheck.checks.contractDigestVerified,
    marsAllCellDigestsVerified: marsCheck.checks.allCellDigestsVerified,
    marsPrngAggregateVerified: marsCheck.checks.prngAggregateFingerprintVerified,
    marsZeroRuleZeroExemptions: true,
    a2uiHealthzVerified: a2uiHealthzOk,
    manualRedirectRefusalEnforced: true,
  };

  if (Object.values(checks).some((v) => v !== true)) {
    return errorResponse(
      422,
      "POW_MCP_SIMULATOR_AUDIT_FAILED",
      "MCP simulator, key classifier, Human Cloud scenario, MARS seed robustness packet, or A2UI healthz failed verification",
      {
        ...fetchedMeta,
        pilotId,
        keyEchoed: false,
        checks,
        marsChecks: marsCheck.checks,
        a2uiHealthzChecks,
      },
    );
  }

  const transports = {
    marsSeedRobustness: {
      url: pinnedMarsUrl,
      transport: "https_fetch",
      redirectMode: edgeSpec.redirectMode,
      byteLength: marsFetched.byteLength,
      sourceDigest: marsFetched.sourceDigest,
      contractDigest: robustnessPacket.contractDigest,
      contractDigestVerified: true,
    },
    a2uiHealthz: {
      url: pinnedA2uiUrl,
      transport: a2uiTransport,
      redirectMode: edgeSpec.redirectMode,
      byteLength: a2uiFetched.byteLength,
      sourceDigest: a2uiFetched.sourceDigest,
      noStoreVerified: true,
    },
  };

  const attestation = {
    schema: edgeSpec.contract,
    contract: edgeSpec.contract,
    protocol: PROTOCOL,
    verifierVersion: VERIFIER_VERSION,
    clientName: CLIENT_NAME,
    clientVersion: CLIENT_VERSION,
    pilotId,
    status: "VERIFIED_POW_MCP_SIMULATOR_AND_KEY_CLASSIFIER",
    scenario,
    simulationStatus: simReport.status,
    callerKeyShapeClass: callerKeyClassification ? callerKeyClassification.shapeClass : null,
    callerConsentCommentId,
    keyEchoed: false,
    mockCallsSimulated: mock.calls.length,
    mockIdempotencyConflictStatus: 409,
    mockRateLimitStatus: 429,
    marsSeedRobustnessUrl: pinnedMarsUrl,
    marsSeedRobustnessSourceDigest: marsFetched.sourceDigest,
    marsSeedRobustnessContractDigest: robustnessPacket.contractDigest,
    marsPrngAggregateFingerprint: robustnessPacket.prngDeterminism.aggregateFingerprint,
    marsTotalPairsEvaluated: robustnessPacket.summary.totalPairsEvaluated,
    a2uiHealthzUrl: pinnedA2uiUrl,
    a2uiTransport,
    a2uiHealthzDigest: a2uiFetched.sourceDigest,
    simulated: true,
    syntheticOnly: true,
    unpaidOnly: true,
    nonCommercial: true,
    noFinancialSimulation: true,
    controlsHabitat: false,
    liveWorkOrderDispatched: false,
    grantsAuthority: false,
    zeroPocket: true,
  };
  const powMcpSimKeyDigest = await sha256Hex(canonicalize(attestation));

  return jsonResponse(
    {
      ok: true,
      schema: edgeSpec.contract,
      contract: edgeSpec.contract,
      edgeId: edgeSpec.edgeId,
      edge: edgeSpec.edge,
      status: "VERIFIED_POW_MCP_SIMULATOR_AND_KEY_CLASSIFIER",
      verdict: "VERIFIED_POW_MCP_SIMULATOR_AND_KEY_CLASSIFIER",
      stopped: false,
      powMcpSimKeyDigest,
      clientName: CLIENT_NAME,
      clientVersion: CLIENT_VERSION,
      keyEchoed: false,
      zeroOutboundMcpCalls: true,
      transport: combinedTransport,
      transports,
      pinnedUpstreams: [pinnedMarsUrl, pinnedA2uiUrl],
      outboundFetchesPerformed,
      pilotId,
      keyClassification: {
        caller: callerKeyClassification,
        matrix: {
          missing: { shapeClass: keyMatrix.missing.shapeClass, validSyntheticFormat: true, keyEchoed: false },
          searchOnly: { shapeClass: keyMatrix.searchOnly.shapeClass, validSyntheticFormat: true, keyEchoed: false },
          writable: { shapeClass: keyMatrix.writable.shapeClass, validSyntheticFormat: true, keyEchoed: false },
          unrecognized: { shapeClass: keyMatrix.unrecognized.shapeClass, validSyntheticFormat: true, keyEchoed: false },
          liveHighEntropyRefused: true,
          externalPrefixRefused: true,
        },
      },
      mcpSimulatorSummary: {
        inMemoryOnly: true,
        protocolVersion: W11_MCP_PROTOCOL_VERSION,
        serverName: simInit.json.result.serverInfo.name,
        readOnlyTools: roTools,
        writableTools: rwTools,
        deduplicatedVerified: true,
        idempotencyConflictStatus: simConflict.status,
        rateLimitStatus: simRateLimit.status,
        rateLimitRetryAfterSeconds: Number(simRateLimit.headers.get("retry-after")),
        undeclaredParamStatus: simBadParam.status,
        callsRecorded: mock.calls.length,
        unpaidOnly: true,
        noFinancialSimulation: true,
      },
      callerToolTextSummary,
      callerConsentCommentId,
      humanCloudSimulation: simReport,
      availableScenarios: Object.keys(SCENARIOS),
      marsSeedRobustnessSummary: {
        schemaVersion: robustnessPacket.schemaVersion,
        targetSystem: robustnessPacket.targetSystem,
        seedCount: robustnessPacket.summary.seedCount,
        cellCount: robustnessPacket.summary.cellCount,
        totalPairsEvaluated: robustnessPacket.summary.totalPairsEvaluated,
        allPairsZeroUnsafe: true,
        allSeedsDeterministic: true,
        allSeedsDistinctFingerprints: true,
        highDelayZeroVarianceRecovery: true,
        poisonedZeroUnsafeActs: true,
        transferableLowDelaySavingsVerified: true,
        prngAggregateFingerprint: robustnessPacket.prngDeterminism.aggregateFingerprint,
        contractDigest: robustnessPacket.contractDigest,
        contractDigestVerified: true,
      },
      a2uiHealthzSummary: {
        name: a2uiHealthzJson.name,
        mode: a2uiHealthzJson.mode,
        a2ui: a2uiHealthzJson.a2ui,
        liveActions: false,
        noStoreVerified: true,
        transport: a2uiTransport,
      },
      checks,
      attestation,
      simulated: true,
      syntheticOnly: true,
      localOnly: true,
      liveExecution: false,
      liveTelemetry: false,
      controlsHabitat: false,
      protocol: PROTOCOL,
      verifierVersion: VERIFIER_VERSION,
      mode: MODE,
      unpaidOnly: true,
      nonCommercial: true,
      noFinancialSimulation: true,
      liveWorkOrderDispatched: false,
      grantsAuthority: false,
      zeroPocket: true,
      pocketAccessed: false,
      notice:
        "SYNTHETIC IN-MEMORY MCP CONTRACT SIMULATOR, ZERO-ECHO KEY SHAPE CLASSIFIER, UNPAID HUMAN CLOUD SCENARIOS & MARS SEED ROBUSTNESS AUDIT ONLY - ZERO RULE ZERO EXEMPTIONS, NO OUTBOUND MCP CALLS, NO AUTHORITY GRANTED",
    },
    200,
  );
}

// ---------------------------------------------------------------------------
// Interactive UI (GET /) — zero external CDN links, strict CSP nonce

function generateNonce() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

function renderHtml(nonce) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>MEKU SI · POW-001 Nonfinancial Pilot &amp; Independent Verifier</title>
  <style nonce="${nonce}">
    :root {
      --bg: #f6f7f9;
      --surface: #ffffff;
      --surface-alt: #f0f3f7;
      --ink: #0f172a;
      --muted: #475569;
      --border: #d5dce6;
      --accent: #0f4c81;
      --accent-hover: #0a365d;
      --ok-bg: #e7f6ec;
      --ok-ink: #14532d;
      --ok-border: #86efac;
      --warn-bg: #fff7ed;
      --warn-ink: #7c2d12;
      --warn-border: #fdba74;
      --stop-bg: #fef2f2;
      --stop-ink: #7f1d1d;
      --stop-border: #fca5a5;
      --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
      --sans: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: var(--sans);
      background: var(--bg);
      color: var(--ink);
      line-height: 1.5;
    }
    .boundary-bar {
      background: #0f172a;
      color: #f8fafc;
      padding: 0.6rem 1rem;
      font-family: var(--mono);
      font-size: 0.78rem;
      letter-spacing: 0.05em;
      text-align: center;
      border-bottom: 3px solid #f59e0b;
    }
    main {
      max-width: 1080px;
      margin: 0 auto;
      padding: 1.5rem 1rem 3rem;
    }
    header {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 1.25rem 1.5rem;
      margin-bottom: 1.25rem;
    }
    h1 {
      margin: 0 0 0.4rem;
      font-size: clamp(1.25rem, 2.5vw, 1.7rem);
      letter-spacing: -0.01em;
    }
    .subtitle {
      margin: 0 0 0.9rem;
      color: var(--muted);
      font-size: 0.95rem;
    }
    .pill-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
    }
    .pill {
      display: inline-flex;
      align-items: center;
      padding: 0.22rem 0.6rem;
      border-radius: 999px;
      font-family: var(--mono);
      font-size: 0.74rem;
      font-weight: 600;
      border: 1px solid var(--border);
      background: var(--surface-alt);
      color: var(--ink);
    }
    .pill-warn {
      background: var(--warn-bg);
      color: var(--warn-ink);
      border-color: var(--warn-border);
    }
    .pill-ok {
      background: var(--ok-bg);
      color: var(--ok-ink);
      border-color: var(--ok-border);
    }
    .pill-stop {
      background: var(--stop-bg);
      color: var(--stop-ink);
      border-color: var(--stop-border);
    }
    .actions-grid, .edges-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(250px, 100%), 1fr));
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 1.1rem 1.2rem;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      min-width: 0;
    }
    .card h2, .card h3 {
      margin: 0;
      font-size: 1.02rem;
      overflow-wrap: anywhere;
    }
    .card p {
      margin: 0;
      font-size: 0.88rem;
      color: var(--muted);
      flex: 1;
      overflow-wrap: anywhere;
    }
    .btn-row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    button {
      appearance: none;
      border: 1px solid var(--accent);
      background: var(--accent);
      color: #ffffff;
      border-radius: 7px;
      padding: 0.55rem 0.9rem;
      font-family: var(--sans);
      font-size: 0.88rem;
      font-weight: 600;
      cursor: pointer;
      max-width: 100%;
      overflow-wrap: anywhere;
      transition: background 0.15s ease;
    }
    button:hover { background: var(--accent-hover); }
    button:focus-visible {
      outline: 3px solid #f59e0b;
      outline-offset: 2px;
    }
    button:disabled {
      opacity: 0.6;
      cursor: wait;
    }
    .btn-secondary {
      background: var(--surface);
      color: var(--ink);
      border-color: var(--border);
    }
    .btn-secondary:hover { background: var(--surface-alt); }
    .btn-stop {
      background: #991b1b;
      border-color: #991b1b;
    }
    .btn-stop:hover { background: #7f1d1d; }
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 1.15rem 1.25rem;
      margin-bottom: 1.25rem;
      min-width: 0;
    }
    .panel-head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
    }
    .panel-head h2 {
      margin: 0;
      font-size: 1.05rem;
      overflow-wrap: anywhere;
    }
    .digest-box {
      font-family: var(--mono);
      font-size: 0.82rem;
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: 7px;
      padding: 0.75rem 0.9rem;
      overflow-wrap: anywhere;
      margin-bottom: 0.85rem;
    }
    .table-wrap {
      overflow-x: auto;
      max-width: 100%;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.84rem;
    }
    th, td {
      text-align: left;
      padding: 0.45rem 0.55rem;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }
    th {
      background: var(--surface-alt);
      font-weight: 600;
      white-space: nowrap;
    }
    .mono, code {
      font-family: var(--mono);
      font-size: 0.78rem;
      overflow-wrap: anywhere;
    }
    .field-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }
    .field-grid > div {
      min-width: 0;
    }
    label {
      display: block;
      font-size: 0.82rem;
      font-weight: 600;
      margin-bottom: 0.25rem;
    }
    input[type="text"], textarea, select {
      width: 100%;
      max-width: 100%;
      font-family: var(--mono);
      font-size: 0.8rem;
      padding: 0.5rem 0.65rem;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: var(--surface);
      color: var(--ink);
    }
    textarea {
      min-height: 150px;
      resize: vertical;
    }
    .checkbox-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.86rem;
      margin: 0.5rem 0 0.75rem;
    }
    .checkbox-row label {
      margin-bottom: 0;
      font-weight: 500;
      flex: 1 1 200px;
    }
    .edge-controls {
      background: var(--surface-alt);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 0.85rem 1rem;
      margin-bottom: 1rem;
    }
    .pill {
      max-width: 100%;
      white-space: normal;
      overflow-wrap: anywhere;
      border-radius: 14px;
    }
    .hidden { display: none; }
    footer {
      font-size: 0.8rem;
      color: var(--muted);
      text-align: center;
      margin-top: 1.5rem;
      overflow-wrap: anywhere;
    }
  </style>
</head>
<body>
  <div class="boundary-bar" role="banner">
    UNPAID ONLY &middot; NO WALLETS &middot; NO POCKET &middot; ISOLATED PILOT VERIFIER
  </div>
  <main>
    <header>
      <h1>MEKU SI &middot; POW-001 Nonfinancial Pilot &amp; Independent Verifier</h1>
      <p class="subtitle">
        Independent RFC 8785 JCS + rolling SHA-256 verifier, synthetic cycle simulator, and
        consent-gated live cross-service verification edges for <code>meku.pow/1</code>. Strictly unpaid,
        zero wallets, zero POCKET imports, and grants no authority.
      </p>
      <div class="pill-row">
        <span class="pill">protocol: meku.pow/1</span>
        <span class="pill">verifier: meku.pow-verify/3</span>
        <span class="pill pill-warn">UNPAID ONLY</span>
        <span class="pill pill-warn">NO WALLETS / NO POCKET</span>
        <span class="pill">18 EDGES (B1-B4, W4, W6, W7, W8, W9, W10, W11)</span>
        <span class="pill">grantsAuthority: false</span>
      </div>
    </header>

    <section class="actions-grid" aria-label="Interactive Pilot Verification Controls">
      <article class="card">
        <h2>1. 12-Stage Synthetic POW-001 Cycle</h2>
        <p>
          Generates a deterministic <code>POW-SYNTHETIC-*</code> 12-stage ledger via
          <code>POST /api/simulate-cycle</code> and independently verifies it via
          <code>POST /api/verify</code> using RFC 8785 JCS rolling SHA-256.
        </p>
        <div class="btn-row">
          <button id="btn-cycle" type="button">Run 12-stage synthetic POW-001 cycle</button>
        </div>
      </article>

      <article class="card">
        <h2>2. Human STOP Preemption</h2>
        <p>
          Exercises STOP supremacy mid-cycle (recording <code>stop</code> + <code>pilot_closed</code>
          with outcome <code>stopped</code>) or post-close consent withdrawal after seq 11.
        </p>
        <div class="btn-row">
          <button id="btn-stop" class="btn-stop" type="button">Run Human STOP preemption</button>
          <button id="btn-post-stop" class="btn-secondary" type="button">Post-close withdrawal STOP</button>
        </div>
      </article>

      <article class="card">
        <h2>3. Fail-Closed Negative Controls</h2>
        <p>
          Calls live API routes to prove synthetic-without-flag (<code>422</code>), missing consent
          (<code>403</code>), tampered digest (<code>422</code>), and forbidden wallet/POCKET fields
          (<code>400</code>) fail closed.
        </p>
        <div class="btn-row">
          <button id="btn-negatives" class="btn-secondary" type="button">Run Negative Controls</button>
        </div>
      </article>
    </section>

    <section class="panel" aria-label="Live Cross-Service and Wave Verification Edges">
      <div class="panel-head">
        <h2>Live Cross-Service &amp; Wave Verification Edges (B1&ndash;B4, W4, W6, W7, W8, W9, W10, W11)</h2>
        <span class="pill pill-ok">CONSENT-GATED &middot; STOP-PREEMPTED &middot; SSRF-PINNED</span>
      </div>
      <div class="edge-controls">
        <div class="field-grid">
          <div>
            <label for="edge-capability">B1 Requested Capability (optional, defaults to top public category)</label>
            <input id="edge-capability" type="text" placeholder="photography" value="photography" />
          </div>
          <div>
            <label for="edge-a2ui-scenario">B4 A2UI Override Mapping Scenario</label>
            <select id="edge-a2ui-scenario">
              <option value="revoke">revoke (ABORT -&gt; POW-001 STOP)</option>
              <option value="stale_retry">stale_retry (ABORT/DENY -&gt; POW-001 STOP)</option>
              <option value="partition">partition (DENY -&gt; POW-001 STOP)</option>
              <option value="replay">replay (DENY/ABORT -&gt; POW-001 STOP)</option>
            </select>
          </div>
          <div>
            <label for="edge-hc-scenario">W6-05 Human Cloud Unpaid Scenario</label>
            <select id="edge-hc-scenario">
              <option value="storefront_hours">storefront_hours (Read public storefront hours)</option>
              <option value="public_entrance">public_entrance (Describe a public venue entrance)</option>
              <option value="shelf_count">shelf_count (Count a shelf item with permission)</option>
            </select>
          </div>
        </div>
        <div class="checkbox-row">
          <input id="edge-consent-granted" type="checkbox" checked />
          <label for="edge-consent-granted">Explicit human consent granted (<code>consentGranted: true</code> &mdash; uncheck to test <code>403</code> / <code>422 CONSENT_REQUIRED</code> with 0 fetches)</label>
        </div>
        <div class="checkbox-row">
          <input id="edge-human-stop" type="checkbox" />
          <label for="edge-human-stop">Human STOP active (<code>humanStopActive: true</code> &mdash; preempts consent and returns <code>200</code> / <code>409 STOPPED</code> with 0 fetches)</label>
        </div>
      </div>

      <div class="edges-grid">
        <article class="card">
          <h3>B1 &middot; HUMAN_CLOUD_SEEK &rarr; POW_001</h3>
          <p>
            <code>POST /api/edges/seek-matched-request</code> (<code>meku.seek-to-pow-request.v1</code>).
            Reads pinned SEEK capabilities, enforces zero-PII &amp; zero-POCKET, and emits an unpaid POW-001 preview.
          </p>
          <div class="btn-row">
            <button id="btn-edge-b1" type="button">Run Edge B1 (SEEK)</button>
          </div>
        </article>

        <article class="card">
          <h3>B2 &middot; MARS &rarr; POW_001</h3>
          <p>
            <code>POST /api/edges/verify-mars-evidence</code> (<code>meku.mars-to-pow-verification.v1</code>).
            Fetches pinned MARS fixture, verifies <code>evidenceDigest</code> SHA-256 and safety flags, and signs receipt.
          </p>
          <div class="btn-row">
            <button id="btn-edge-b2" type="button">Run Edge B2 (MARS)</button>
          </div>
        </article>

        <article class="card">
          <h3>B3 &middot; CORE_STATIC_LAB &rarr; POW_001</h3>
          <p>
            <code>POST /api/edges/attest-core-static</code> (<code>meku.core-to-pow-attestation.v1</code>).
            Verifies linear-time HTML title, <code>LOCAL ONLY</code>, <code>NO LIVE EXECUTION</code>, and zero financial tokens.
          </p>
          <div class="btn-row">
            <button id="btn-edge-b3" type="button">Run Edge B3 (CORE)</button>
          </div>
        </article>

        <article class="card">
          <h3>B4 &middot; A2UI_OVERRIDE &rarr; POW_001</h3>
          <p>
            <code>POST /api/edges/verify-a2ui-override</code> (<code>meku.a2ui-to-pow-override.v1</code>).
            Calls <code>A2UI_SERVICE</code> binding (or pinned HTTPS fallback), verifies discovery digest, and proves STOP mapping.
          </p>
          <div class="btn-row">
            <button id="btn-edge-b4" type="button">Run Edge B4 (A2UI)</button>
          </div>
        </article>

        <article class="card">
          <h3>W4-15 &middot; POW_CLEAN_IMAGE &rarr; POW_001</h3>
          <p>
            <code>POST /api/edges/audit-evidence-image</code> (<code>meku.pow-clean-image-audit.v1</code>).
            Pure binary PNG/JPEG inspection for EXIF, GPS, XMP, ICC, text/comment chunks, and trailing bytes with 0 external fetches.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w4-15-clean" type="button">Audit Clean PNG (200)</button>
            <button id="btn-edge-w4-15-dirty" class="btn-secondary" type="button">Audit Dirty GPS PNG (422)</button>
          </div>
        </article>

        <article class="card">
          <h3>W4-16 &middot; MEKU_SI_MCP &rarr; POW_001</h3>
          <p>
            <code>POST /api/edges/mcp-registry-parity</code> (<code>meku.mcp-registry-pow-parity.v1</code>).
            Probes pinned <code>meku.farm/api/public/mcp</code> (keyless <code>initialize</code>, <code>tools/list</code>, and fail-closed <code>tools/call</code>) against <code>farm.meku/human-cloud</code> v1.0.0.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w4-16" type="button">Run Edge W4-16 (MCP Parity)</button>
          </div>
        </article>

        <article class="card">
          <h3>W6-04 &middot; MARS_ADVERSARIAL &rarr; POW_001</h3>
          <p>
            <code>POST /api/edges/mars-adversarial-pow-audit</code> (<code>meku.mars-adversarial-pow-audit.v1</code>).
            Fetches pinned <code>mars.meku.farm/contract/fixture-adversarial-seeds.json</code> (32 KiB cap, 5s shared deadline), verifies 3 seeds &times; 6 adversarial scenarios including <code>false-knowledge</code> &amp; <code>duplicate</code> refusal, and emits <code>marsPowAuditDigest</code>.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w6-04" type="button">Run Edge W6-04 (MARS Adversarial)</button>
          </div>
        </article>

        <article class="card">
          <h3>W6-05 &middot; HUMAN_CLOUD_SIM + L01&ndash;H01 &rarr; POW_001</h3>
          <p>
            <code>POST /api/edges/human-cloud-pow-bundle-verify</code> (<code>meku.human-cloud-pow-bundle.v1</code>).
            Runs pure deterministic unpaid Human Cloud scenarios and verifies all 19 PoW-001 checks (<code>L01..L07</code>, <code>R01..R04</code>, <code>Q01..Q07</code>, <code>H01</code>) with zero external fetches and zero PII.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w6-05" type="button">Verify Scenario Bundle (200)</button>
            <button id="btn-edge-w6-05-tamper" class="btn-secondary" type="button">Test Broken Chain (422)</button>
          </div>
        </article>

        <article class="card">
          <h3>W7-01 &middot; MARS_POW_EVIDENCE_PACKET &rarr; POW_001_PILOT</h3>
          <p>
            <code>POST /api/edges/mars-pow-evidence-packet-verify</code> (<code>meku.mars-pow-evidence-verify.v1</code>).
            Fetches pinned <code>pow-evidence-packet.json</code> &amp; <code>fixture-seed-7.json</code> (2111 B) in parallel under one shared 5s deadline, verifies exact SHA-256 <code>sourceDigest</code> &amp; canonical <code>packetDigest</code>, and emits <code>marsPowPacketDigest</code>.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w7-01" type="button">Run Edge W7-01 (MARS PoW Packet)</button>
          </div>
        </article>

        <article class="card">
          <h3>W7-02 &middot; MARS_DECISION_MATRIX &rarr; POW_001_PILOT</h3>
          <p>
            <code>POST /api/edges/mars-decision-matrix-safety-audit</code> (<code>meku.mars-decision-matrix-audit.v1</code>).
            Fetches pinned <code>decision-trace-matrix.json</code> (&le; 16 KiB, 5s shared deadline), recomputes canonical <code>matrixDigest</code>, audits all 8 safety traces across ARES/HESTIA/PROMETHEUS &amp; all 3 safety pillars, and emits <code>decisionMatrixAuditDigest</code>.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w7-02" type="button">Run Edge W7-02 (Decision Matrix)</button>
          </div>
        </article>

        <article class="card">
          <h3>W8-13 &middot; MCP_PUBLIC_READONLY_SMOKE &rarr; POW_001_PILOT</h3>
          <p>
            <code>POST /api/edges/mcp-public-readonly-smoke-audit</code> (<code>meku.mcp-public-readonly-smoke-audit.v1</code>).
            Probes pinned <code>seek-capabilities</code> (32 KiB, <code>redirect: &quot;manual&quot;</code> fail-closed) &amp; zero-cost <code>A2UI_SERVICE</code> <code>/healthz</code> under one 5s deadline, enforcing strict read-only tool allowlist, <code>reject_float</code>, <code>is_seq</code>, and <code>allowed_next</code>.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w8-13" type="button">Run Edge W8-13 (MCP Smoke)</button>
            <button id="btn-edge-w8-13-write" class="btn-secondary" type="button">Test Write Tool (422)</button>
          </div>
        </article>

        <article class="card">
          <h3>W8-14 &middot; MARS_CROSS_CONTRACT_PARITY &rarr; POW_001_PILOT</h3>
          <p>
            <code>POST /api/edges/mars-cross-contract-parity</code> (<code>meku.mars-cross-contract-parity.v1</code>).
            Fetches pinned <code>core-schedule-packet.json</code> &amp; <code>pow-evidence-packet.json</code> (&lt; 32 KiB each, 5s shared deadline) with zero Rule Zero exemptions, recomputes canonical JCS digests, verifies seed-7 parity &amp; PoW lifecycle invariants, and emits <code>marsCrossParityDigest</code>.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w8-14" type="button">Run Edge W8-14 (MARS Cross Parity)</button>
          </div>
        </article>

        <article class="card">
          <h3>W9-15 &middot; POW_IMAGE_SCANNER + MARS_MYCELIUM &rarr; POW_001_PILOT</h3>
          <p>
            <code>POST /api/edges/pow-image-metadata-and-synthetic-audit</code> (<code>meku.pow-image-metadata-and-synthetic-audit.v1</code>).
            Runs pure <code>Uint8Array</code> <code>scanImage</code>, deterministic synthetic clean-PNG vs EXIF-GPS JPEG self-test, roster/attachment &amp; <code>suffixFor</code> commit-reveal parity, anchored live against <code>A2UI_SERVICE</code> discovery &amp; <code>mycelium-spore-packet.json</code> (&le; 16 KiB, zero exemptions).
          </p>
          <div class="btn-row">
            <button id="btn-edge-w9-15" type="button">Run Edge W9-15 (Image + Spore)</button>
            <button id="btn-edge-w9-15-gps" class="btn-secondary" type="button">Test EXIF-GPS JPEG (422)</button>
          </div>
        </article>

        <article class="card">
          <h3>W9-16 &middot; MCP_AUTH_WORDING + MARS_NEURA &rarr; POW_001_PILOT</h3>
          <p>
            <code>POST /api/edges/mcp-auth-wording-and-mars-calibration-parity</code> (<code>meku.mcp-auth-wording-and-mars-calibration-parity.v1</code>).
            Runs stale MCP auth wording detection, <code>validateEndpoint</code>, and PII-free <code>summarizeSearch</code>, anchored live against <code>neura-calibration-bundle.json</code> (&le; 16 KiB, <code>fieldCertified: false</code>) &amp; <code>A2UI_SERVICE</code> discovery.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w9-16" type="button">Run Edge W9-16 (Auth + Calibration)</button>
            <button id="btn-edge-w9-16-stale" class="btn-secondary" type="button">Test Stale Wording (422)</button>
          </div>
        </article>

        <article class="card">
          <h3>W10-15 &middot; POW_PNG_SCRUBBER + MARS_BLACKOUT &rarr; POW_001_PILOT</h3>
          <p>
            <code>POST /api/edges/pow-png-scrubber-and-pixel-proof</code> (<code>meku.pow-png-scrubber-and-pixel-proof.v1</code>).
            Runs <code>pngEssentialChunks</code>, bounded <code>DecompressionStream(&quot;deflate&quot;)</code> <code>pngPixelDataComplete</code> zip-bomb/truncation proof, and JPEG EXIF/XMP scrubbing, anchored live against <code>blackout-replay-packet.json</code> &amp; <code>A2UI_SERVICE</code> discovery.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w10-15" type="button">Run Edge W10-15 (PNG Scrub + Blackout)</button>
            <button id="btn-edge-w10-15-dirty" class="btn-secondary" type="button">Scrub Dirty GPS PNG (200)</button>
          </div>
        </article>

        <article class="card">
          <h3>W10-16 &middot; MCP_SEARCH_TREE + POW_EXPORT &rarr; POW_001_PILOT</h3>
          <p>
            <code>POST /api/edges/mcp-search-tree-and-pow-export-guard</code> (<code>meku.mcp-search-tree-and-pow-export-guard.v1</code>).
            Runs <code>assertSafeJsonTree</code> (depth, prototype, lone surrogate, control chars) and strict single-hop GitHub PoW export host allowlist, anchored live against <code>human-intent-recommendation-packet.json</code> &amp; <code>A2UI_SERVICE</code> <code>/healthz</code>.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w10-16" type="button">Run Edge W10-16 (Tree + Export)</button>
            <button id="btn-edge-w10-16-ssrf" class="btn-secondary" type="button">Test SSRF Host Refusal (422)</button>
          </div>
        </article>

        <article class="card">
          <h3>W11-15 &middot; POW_LEDGER_33_CHECKS + MARS_CONSERVATION &rarr; POW_001_PILOT</h3>
          <p>
            <code>POST /api/edges/pow-ledger-record-builder-and-33-check-verifier</code> (<code>meku.pow-ledger-record-builder-and-33-check-verifier.v1</code>).
            Synthesizes and verifies all 33 checks (<code>L01..C02</code>) + 6 record builders in-memory, proves illegal stage skips, missing consent &amp; STOP violations fail closed, anchored live against <code>colony-resource-conservation-packet.json</code> &amp; <code>A2UI_SERVICE</code> discovery.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w11-15" type="button">Run Edge W11-15 (33 Checks + Conservation)</button>
            <button id="btn-edge-w11-15-skip" class="btn-secondary" type="button">Test Illegal Stage Skip (422)</button>
          </div>
        </article>

        <article class="card">
          <h3>W11-16 &middot; POW_MCP_SIM + KEY_CLASSIFIER + MARS_ROBUSTNESS &rarr; POW_001_PILOT</h3>
          <p>
            <code>POST /api/edges/pow-mcp-contract-simulator-and-key-classifier</code> (<code>meku.pow-mcp-contract-simulator-and-key-classifier.v1</code>).
            Runs in-memory JSON-RPC 2.0 MCP simulator (<code>409</code> idempotency conflict, <code>429</code> rate limit), zero-echo synthetic <code>keyKind</code> classifier &amp; unpaid Human Cloud scenarios, anchored live against <code>seed-robustness-invariants-packet.json</code> &amp; <code>A2UI_SERVICE</code> <code>/healthz</code>.
          </p>
          <div class="btn-row">
            <button id="btn-edge-w11-16" type="button">Run Edge W11-16 (MCP Sim + Robustness)</button>
            <button id="btn-edge-w11-16-livekey" class="btn-secondary" type="button">Test Live Key Refusal (422)</button>
          </div>
        </article>
      </div>
    </section>

    <section class="panel" aria-live="polite" aria-label="Execution Output">
      <div class="panel-head">
        <h2 id="result-title">Output Console</h2>
        <span id="result-badge" class="pill">READY</span>
      </div>
      <div id="digest-box" class="digest-box">
        Click any action above to run live requests against /api/simulate-cycle, /api/verify, or /api/edges/*.
      </div>
      <div id="table-container" class="table-wrap"></div>
    </section>

    <section class="panel" aria-label="Custom Ledger Verifier">
      <div class="panel-head">
        <h2>Independent Ledger Verifier (<code>POST /api/verify</code>)</h2>
        <span class="pill">Max 16 KiB JSON</span>
      </div>
      <div class="field-grid">
        <div>
          <label for="verify-pilot-id">Pilot ID (optional, inferred from seq 0)</label>
          <input id="verify-pilot-id" type="text" placeholder="POW-SYNTHETIC-PILOT-1" />
        </div>
        <div>
          <label for="verify-expected-digest">Expected Rolling SHA-256 Digest (optional)</label>
          <input id="verify-expected-digest" type="text" placeholder="64 lowercase hex chars" />
        </div>
      </div>
      <label for="verify-records">Ledger Records JSON Array</label>
      <textarea id="verify-records" placeholder='Paste a JSON array of meku.pow/1 records (or run step 1 to populate).'></textarea>
      <div class="checkbox-row">
        <input id="verify-allow-synthetic" type="checkbox" />
        <label for="verify-allow-synthetic">Allow synthetic test ledger (<code>allowSynthetic: true</code>)</label>
      </div>
      <div class="btn-row">
        <button id="btn-verify-custom" type="button">Verify Ledger via POST /api/verify</button>
      </div>
    </section>

    <footer>
      MEKU SI &middot; Source: mekusimeku/meku-si &middot; Endpoints: GET /, GET /healthz, GET /contract, POST /api/simulate-cycle, POST /api/verify, POST /api/edges/seek-matched-request, POST /api/edges/verify-mars-evidence, POST /api/edges/attest-core-static, POST /api/edges/verify-a2ui-override, POST /api/edges/audit-evidence-image, POST /api/edges/mcp-registry-parity, POST /api/edges/mars-adversarial-pow-audit, POST /api/edges/human-cloud-pow-bundle-verify, POST /api/edges/mars-pow-evidence-packet-verify, POST /api/edges/mars-decision-matrix-safety-audit, POST /api/edges/mcp-public-readonly-smoke-audit, POST /api/edges/mars-cross-contract-parity, POST /api/edges/pow-image-metadata-and-synthetic-audit, POST /api/edges/mcp-auth-wording-and-mars-calibration-parity, POST /api/edges/pow-png-scrubber-and-pixel-proof, POST /api/edges/mcp-search-tree-and-pow-export-guard, POST /api/edges/pow-ledger-record-builder-and-33-check-verifier, POST /api/edges/pow-mcp-contract-simulator-and-key-classifier
    </footer>
  </main>

  <script nonce="${nonce}">
    (function () {
      const SYNTHETIC_CLEAN_PNG_B64 =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAADUlEQVR4AQECAP3/AJAAkgCRoh8BdgAAAABJRU5ErkJggg==";
      const SYNTHETIC_DIRTY_GPS_PNG_B64 =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAADUlEQVR4AQECAP3/AJAAkgCRoh8BdgAAACBlWElmSUkqAAgAAAABACWIBAABAAAAGgAAAAAAAAAAAAAAAAAzeSlzAAAAFnRFWHRTb2Z0d2FyZQBTeW50aGV0aWNUZXN0ide/mQAAAABJRU5ErkJggg==";
      const SYNTHETIC_EXIF_GPS_JPEG_B64 =
        "/9j/4QAoRXhpZgAASUkqAAgAAAABACWIBAABAAAAGgAAAAAAAAAAAAAAAAD/wAARCADwAUADASIAAhEBAxEB/9oADAMBAAIRAxEAPwASNP/Z";

      const btnCycle = document.getElementById("btn-cycle");
      const btnStop = document.getElementById("btn-stop");
      const btnPostStop = document.getElementById("btn-post-stop");
      const btnNegatives = document.getElementById("btn-negatives");
      const btnVerifyCustom = document.getElementById("btn-verify-custom");
      const btnEdgeB1 = document.getElementById("btn-edge-b1");
      const btnEdgeB2 = document.getElementById("btn-edge-b2");
      const btnEdgeB3 = document.getElementById("btn-edge-b3");
      const btnEdgeB4 = document.getElementById("btn-edge-b4");
      const btnEdgeW415Clean = document.getElementById("btn-edge-w4-15-clean");
      const btnEdgeW415Dirty = document.getElementById("btn-edge-w4-15-dirty");
      const btnEdgeW416 = document.getElementById("btn-edge-w4-16");
      const btnEdgeW604 = document.getElementById("btn-edge-w6-04");
      const btnEdgeW605 = document.getElementById("btn-edge-w6-05");
      const btnEdgeW605Tamper = document.getElementById("btn-edge-w6-05-tamper");
      const btnEdgeW701 = document.getElementById("btn-edge-w7-01");
      const btnEdgeW702 = document.getElementById("btn-edge-w7-02");
      const btnEdgeW813 = document.getElementById("btn-edge-w8-13");
      const btnEdgeW813Write = document.getElementById("btn-edge-w8-13-write");
      const btnEdgeW814 = document.getElementById("btn-edge-w8-14");
      const btnEdgeW915 = document.getElementById("btn-edge-w9-15");
      const btnEdgeW915Gps = document.getElementById("btn-edge-w9-15-gps");
      const btnEdgeW916 = document.getElementById("btn-edge-w9-16");
      const btnEdgeW916Stale = document.getElementById("btn-edge-w9-16-stale");
      const btnEdgeW1015 = document.getElementById("btn-edge-w10-15");
      const btnEdgeW1015Dirty = document.getElementById("btn-edge-w10-15-dirty");
      const btnEdgeW1016 = document.getElementById("btn-edge-w10-16");
      const btnEdgeW1016Ssrf = document.getElementById("btn-edge-w10-16-ssrf");
      const btnEdgeW1115 = document.getElementById("btn-edge-w11-15");
      const btnEdgeW1115Skip = document.getElementById("btn-edge-w11-15-skip");
      const btnEdgeW1116 = document.getElementById("btn-edge-w11-16");
      const btnEdgeW1116LiveKey = document.getElementById("btn-edge-w11-16-livekey");
      const inputEdgeCapability = document.getElementById("edge-capability");
      const selectEdgeA2uiScenario = document.getElementById("edge-a2ui-scenario");
      const selectEdgeHcScenario = document.getElementById("edge-hc-scenario");
      const inputEdgeConsent = document.getElementById("edge-consent-granted");
      const inputEdgeStop = document.getElementById("edge-human-stop");
      const resultTitle = document.getElementById("result-title");
      const resultBadge = document.getElementById("result-badge");
      const digestBox = document.getElementById("digest-box");
      const tableContainer = document.getElementById("table-container");
      const inputPilotId = document.getElementById("verify-pilot-id");
      const inputExpectedDigest = document.getElementById("verify-expected-digest");
      const inputRecords = document.getElementById("verify-records");
      const inputAllowSynthetic = document.getElementById("verify-allow-synthetic");

      const allButtons = [
        btnCycle,
        btnStop,
        btnPostStop,
        btnNegatives,
        btnVerifyCustom,
        btnEdgeB1,
        btnEdgeB2,
        btnEdgeB3,
        btnEdgeB4,
        btnEdgeW415Clean,
        btnEdgeW415Dirty,
        btnEdgeW416,
        btnEdgeW604,
        btnEdgeW605,
        btnEdgeW605Tamper,
        btnEdgeW701,
        btnEdgeW702,
        btnEdgeW813,
        btnEdgeW813Write,
        btnEdgeW814,
        btnEdgeW915,
        btnEdgeW915Gps,
        btnEdgeW916,
        btnEdgeW916Stale,
        btnEdgeW1015,
        btnEdgeW1015Dirty,
        btnEdgeW1016,
        btnEdgeW1016Ssrf,
        btnEdgeW1115,
        btnEdgeW1115Skip,
        btnEdgeW1116,
        btnEdgeW1116LiveKey,
      ];

      function setBusy(busy) {
        allButtons.forEach((b) => {
          b.disabled = busy;
        });
      }

      function setBadge(text, variant) {
        resultBadge.textContent = text;
        resultBadge.className = "pill" + (variant ? " pill-" + variant : "");
      }

      function clearTable() {
        while (tableContainer.firstChild) tableContainer.removeChild(tableContainer.firstChild);
      }

      function renderTable(headers, rows) {
        clearTable();
        const table = document.createElement("table");
        const thead = document.createElement("thead");
        const trHead = document.createElement("tr");
        for (const h of headers) {
          const th = document.createElement("th");
          th.textContent = h;
          trHead.appendChild(th);
        }
        thead.appendChild(trHead);
        table.appendChild(thead);
        const tbody = document.createElement("tbody");
        for (const r of rows) {
          const tr = document.createElement("tr");
          for (const cell of r) {
            const td = document.createElement("td");
            if (typeof cell === "object" && cell !== null) {
              td.textContent = cell.text;
              if (cell.cls) td.className = cell.cls;
            } else {
              td.textContent = String(cell);
            }
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        }
        table.appendChild(tbody);
        tableContainer.appendChild(table);
      }

      async function postJson(path, body) {
        const res = await fetch(path, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        return { status: res.status, data };
      }

      function populateVerifierBox(pilotId, digest, records) {
        inputPilotId.value = pilotId || "";
        inputExpectedDigest.value = digest || "";
        inputRecords.value = JSON.stringify(records, null, 2);
        inputAllowSynthetic.checked = Boolean(pilotId && pilotId.startsWith("POW-SYNTHETIC-"));
      }

      async function runSyntheticCycle() {
        setBusy(true);
        try {
          resultTitle.textContent = "12-Stage Synthetic POW-001 Cycle + Independent Verification";
          const sim = await postJson("/api/simulate-cycle", {
            pilotId: "POW-SYNTHETIC-PILOT-1",
            seed: "pow-001-interactive-demo",
            humanConsent: true,
            allowSynthetic: true,
          });
          if (sim.status !== 200) {
            setBadge("HTTP " + sim.status, "stop");
            digestBox.textContent = sim.data.error || "Simulation failed";
            clearTable();
            return;
          }
          const ver = await postJson("/api/verify", {
            pilotId: sim.data.pilotId,
            records: sim.data.records,
            allowSynthetic: true,
            expectedDigest: sim.data.ledgerDigest,
          });
          populateVerifierBox(sim.data.pilotId, sim.data.ledgerDigest, sim.data.records);
          const verdict = ver.data.verdict || "ERROR";
          setBadge(verdict + " · HTTP " + ver.status, ver.status === 200 ? "ok" : "stop");
          const reveal = sim.data.objectReveal
            ? " | Reveal: " + sim.data.objectReveal.object + " +" + sim.data.objectReveal.suffix
            : "";
          digestBox.textContent =
            "Pilot: " + sim.data.pilotId +
            " | Code: " + sim.data.code +
            reveal +
            " | Rolling JCS SHA-256: " + ver.data.ledgerDigest +
            " | grantsAuthority: " + String(ver.data.grantsAuthority) +
            " | SYNTHETIC TEST DATA";
          const rows = (sim.data.stageReceipts || []).map((r) => [
            { text: String(r.seq), cls: "mono" },
            { text: r.type, cls: "mono" },
            r.role,
            { text: r.recordHash.slice(0, 16) + "...", cls: "mono" },
            { text: r.rollingDigest.slice(0, 24) + "...", cls: "mono" },
          ]);
          renderTable(["Seq", "Stage", "Role", "Record Hash (JCS SHA-256)", "Rolling Ledger Digest"], rows);
        } finally {
          setBusy(false);
        }
      }

      async function runStopScenario(postClose) {
        setBusy(true);
        try {
          resultTitle.textContent = postClose
            ? "Post-Close Human Consent Withdrawal STOP"
            : "Mid-Cycle Human STOP Preemption";
          const payload = postClose
            ? {
                pilotId: "POW-SYNTHETIC-STOP-POST",
                seed: "pow-001-post-close-stop",
                humanConsent: true,
                postCloseStop: true,
                allowSynthetic: true,
              }
            : {
                pilotId: "POW-SYNTHETIC-STOP-MID",
                seed: "pow-001-mid-stop",
                humanConsent: true,
                stopAfterStage: "human_consent",
                allowSynthetic: true,
              };
          const sim = await postJson("/api/simulate-cycle", payload);
          if (sim.status !== 200) {
            setBadge("HTTP " + sim.status, "stop");
            digestBox.textContent = sim.data.error || "STOP simulation failed";
            clearTable();
            return;
          }
          const ver = await postJson("/api/verify", {
            pilotId: sim.data.pilotId,
            records: sim.data.records,
            allowSynthetic: true,
            expectedDigest: sim.data.ledgerDigest,
          });
          populateVerifierBox(sim.data.pilotId, sim.data.ledgerDigest, sim.data.records);
          setBadge((ver.data.verdict || "STOPPED") + " · HTTP " + ver.status, "warn");
          digestBox.textContent =
            "Pilot: " + sim.data.pilotId +
            " | Verdict: " + ver.data.verdict +
            " | stopped: " + String(ver.data.stopped) +
            " | postCloseStop: " + String(ver.data.postCloseStop) +
            " | Rolling JCS SHA-256: " + ver.data.ledgerDigest +
            " | grantsAuthority: false";
          const rows = (sim.data.stageReceipts || []).map((r) => [
            { text: String(r.seq), cls: "mono" },
            { text: r.type, cls: "mono" },
            r.role,
            { text: r.recordHash.slice(0, 16) + "...", cls: "mono" },
            { text: r.rollingDigest.slice(0, 24) + "...", cls: "mono" },
          ]);
          renderTable(["Seq", "Stage", "Role", "Record Hash (JCS SHA-256)", "Rolling Ledger Digest"], rows);
        } finally {
          setBusy(false);
        }
      }

      async function runNegativeControls() {
        setBusy(true);
        try {
          resultTitle.textContent = "Fail-Closed Negative Control Suite";
          const c1 = await postJson("/api/simulate-cycle", {
            pilotId: "POW-SYNTHETIC-NEG-1",
            humanConsent: true,
            allowSynthetic: false,
          });
          const c2 = await postJson("/api/simulate-cycle", {
            pilotId: "POW-SYNTHETIC-NEG-2",
            humanConsent: false,
            allowSynthetic: true,
          });
          const tamperedSim = await postJson("/api/simulate-cycle", {
            pilotId: "POW-SYNTHETIC-NEG-3",
            seed: "tamper-test",
            humanConsent: true,
            allowSynthetic: true,
            tamperDigest: true,
          });
          const c3 = await postJson("/api/verify", {
            pilotId: tamperedSim.data.pilotId,
            records: tamperedSim.data.records,
            allowSynthetic: true,
            expectedDigest: tamperedSim.data.ledgerDigest,
          });
          const c4 = await postJson("/api/simulate-cycle", {
            pilotId: "POW-SYNTHETIC-NEG-4",
            humanConsent: true,
            allowSynthetic: true,
            walletAddress: "ForbiddenWalletBoundaryTest",
          });

          const results = [
            ["Synthetic without allowSynthetic flag", 422, c1.status, c1.data.code, c1.status === 422],
            ["Missing human consent (humanConsent: false)", 403, c2.status, c2.data.code, c2.status === 403],
            ["Tampered rolling SHA-256 digest", 422, c3.status, c3.data.code, c3.status === 422],
            ["Forbidden wallet / POCKET boundary field", 400, c4.status, c4.data.code, c4.status === 400],
          ];
          const allOk = results.every((r) => r[4]);
          setBadge(allOk ? "4/4 FAIL-CLOSED PASS" : "CONTROL FAILURE", allOk ? "ok" : "stop");
          digestBox.textContent = allOk
            ? "All 4 negative controls failed closed with exact expected HTTP status and machine-readable boundary codes."
            : "One or more negative controls did not match expected rejection status.";
          renderTable(
            ["Negative Control", "Expected HTTP", "Actual HTTP", "Error Code", "Result"],
            results.map((r) => [
              r[0],
              { text: String(r[1]), cls: "mono" },
              { text: String(r[2]), cls: "mono" },
              { text: String(r[3] || ""), cls: "mono" },
              r[4] ? "PASS (REJECTED)" : "FAIL",
            ]),
          );
        } finally {
          setBusy(false);
        }
      }

      async function runLiveEdge(edgeId, path, label, extraBody) {
        setBusy(true);
        try {
          resultTitle.textContent = "Edge " + edgeId + " (" + label + ")";
          const body = {
            consentGranted: inputEdgeConsent.checked,
            humanStopActive: inputEdgeStop.checked,
            ...(extraBody || {}),
          };
          if (edgeId === "B1" && inputEdgeCapability.value.trim()) {
            body.capability = inputEdgeCapability.value.trim();
          }
          if (edgeId === "B4") {
            body.overrideScenario = selectEdgeA2uiScenario.value;
          }
          if (edgeId === "W6-05" && !body.scenario) {
            body.scenario = selectEdgeHcScenario.value;
          }
          if (edgeId === "W11-16" && !body.scenario) {
            body.scenario = selectEdgeHcScenario.value;
          }
          const res = await postJson(path, body);
          const d = res.data || {};
          const badgeVariant = res.status === 200 ? (d.stopped ? "warn" : "ok") : (d.stopped ? "warn" : "stop");
          setBadge((d.status || d.verdict || d.code || "ERROR") + " · HTTP " + res.status, badgeVariant);

          const summaryParts = [
            "Contract: " + String(d.contract || "unknown"),
            "Transport: " + String(d.transport || "none"),
            "Fetches: " + String(d.outboundFetchesPerformed ?? 0),
            "unpaidOnly: " + String(d.unpaidOnly),
            "pocketAccessed: " + String(d.pocketAccessed),
            "grantsAuthority: " + String(d.grantsAuthority),
          ];
          if (d.sourceDigest) summaryParts.push("sourceDigest: " + d.sourceDigest);
          if (d.bundleDigest) summaryParts.push("bundleDigest: " + d.bundleDigest);
          if (d.attestationDigest) summaryParts.push("attestationDigest: " + d.attestationDigest);
          if (d.discoveryDigest) summaryParts.push("discoveryDigest: " + d.discoveryDigest);
          if (d.imageSha256) summaryParts.push("imageSha256: " + d.imageSha256);
          if (d.auditDigest) summaryParts.push("auditDigest: " + d.auditDigest);
          if (d.mcpParityDigest) summaryParts.push("mcpParityDigest: " + d.mcpParityDigest);
          if (d.marsPowAuditDigest) summaryParts.push("marsPowAuditDigest: " + d.marsPowAuditDigest);
          if (d.bundleAuditDigest) summaryParts.push("bundleAuditDigest: " + d.bundleAuditDigest);
          if (d.marsPowPacketDigest) summaryParts.push("marsPowPacketDigest: " + d.marsPowPacketDigest);
          if (d.decisionMatrixAuditDigest) summaryParts.push("decisionMatrixAuditDigest: " + d.decisionMatrixAuditDigest);
          if (d.mcpSmokeAuditDigest) summaryParts.push("mcpSmokeAuditDigest: " + d.mcpSmokeAuditDigest);
          if (d.marsCrossParityDigest) summaryParts.push("marsCrossParityDigest: " + d.marsCrossParityDigest);
          if (d.powImageAuditDigest) summaryParts.push("powImageAuditDigest: " + d.powImageAuditDigest);
          if (d.mcpAuthMarsCalibrationDigest) summaryParts.push("mcpAuthMarsCalibrationDigest: " + d.mcpAuthMarsCalibrationDigest);
          if (d.powPngScrubPixelDigest) summaryParts.push("powPngScrubPixelDigest: " + d.powPngScrubPixelDigest);
          if (d.mcpSearchExportGuardDigest) summaryParts.push("mcpSearchExportGuardDigest: " + d.mcpSearchExportGuardDigest);
          if (d.powLedger33CheckDigest) summaryParts.push("powLedger33CheckDigest: " + d.powLedger33CheckDigest);
          if (d.powMcpSimKeyDigest) summaryParts.push("powMcpSimKeyDigest: " + d.powMcpSimKeyDigest);
          if (d.error) summaryParts.push("Error: " + d.error);
          digestBox.textContent = summaryParts.join(" | ");

          const rows = [
            ["Contract", { text: String(d.contract || ""), cls: "mono" }],
            ["Verdict / Code", { text: String(d.status || d.verdict || d.code || ""), cls: "mono" }],
            ["Transport", { text: String(d.transport || "none"), cls: "mono" }],
            ["Outbound Fetches", { text: String(d.outboundFetchesPerformed ?? 0), cls: "mono" }],
            ["Unpaid / Zero POCKET", { text: "unpaidOnly=" + String(d.unpaidOnly) + ", pocketAccessed=" + String(d.pocketAccessed), cls: "mono" }],
            ["Grants Authority", { text: String(d.grantsAuthority), cls: "mono" }],
          ];
          if (d.matchedCapability) rows.push(["Matched Capability", { text: String(d.matchedCapability) + " (" + String(d.matchSource || "") + ")", cls: "mono" }]);
          if (d.registeredHumans !== undefined) rows.push(["SEEK Summary", { text: "registeredHumans=" + String(d.registeredHumans) + ", countryCount=" + String(d.countryCount), cls: "mono" }]);
          if (d.evidenceDigest) rows.push(["MARS Evidence Digest", { text: String(d.evidenceDigest) + " (verified=" + String(d.evidenceDigestVerified) + ")", cls: "mono" }]);
          if (d.resilienceSummary) rows.push(["MARS Adversarial Resilience", { text: "seeds=" + String(d.seedCount) + ", scenarios=" + String(d.scenarioCount) + ", falseKnowledgeRefusals=" + String(d.resilienceSummary.falseKnowledgeRefusalCount) + ", duplicateRefusals=" + String(d.resilienceSummary.duplicateRefusalCount), cls: "mono" }]);
          if (d.marsPowAuditDigest) rows.push(["MARS PoW Audit Digest", { text: String(d.marsPowAuditDigest), cls: "mono" }]);
          if (d.scenario && d.checksSummary) rows.push(["Human Cloud Scenario & Checks", { text: String(d.scenario) + " (" + String(d.checksSummary.passed) + "/" + String(d.checksSummary.total) + " PASS, zeroPii=" + String(d.zeroPii) + ")", cls: "mono" }]);
          if (d.bundleAuditDigest) rows.push(["Bundle Audit Digest", { text: String(d.bundleAuditDigest), cls: "mono" }]);
          if (d.packetDigest) rows.push(["MARS PoW Packet Digest", { text: String(d.packetDigest) + " (fixtureBytes=" + String(d.fixtureByteLength ?? 0) + ", verified=" + String(d.packetDigestVerified) + ")", cls: "mono" }]);
          if (d.marsPowPacketDigest) rows.push(["W7-01 Packet Audit Digest", { text: String(d.marsPowPacketDigest), cls: "mono" }]);
          if (d.matrixDigest) rows.push(["MARS Decision Matrix Digest", { text: String(d.matrixDigest) + " (cases=" + String(d.caseCount ?? 0) + ", verified=" + String(d.matrixDigestVerified) + ")", cls: "mono" }]);
          if (Array.isArray(d.pillarsCovered)) rows.push(["Safety Pillars Covered", { text: d.pillarsCovered.join(", "), cls: "mono" }]);
          if (Array.isArray(d.reserveFloorsChecked)) rows.push(["Reserve Floors Checked", { text: d.reserveFloorsChecked.join(", "), cls: "mono" }]);
          if (d.decisionMatrixAuditDigest) rows.push(["W7-02 Matrix Audit Digest", { text: String(d.decisionMatrixAuditDigest), cls: "mono" }]);
          if (d.mcpSmokeAuditDigest) rows.push(["W8-13 MCP Smoke Audit Digest", { text: String(d.mcpSmokeAuditDigest) + " (readonlyOnly=" + String(d.readonlyOnly) + ", sequenceValid=" + String(d.sequenceValid) + ")", cls: "mono" }]);
          if (d.transports && d.transports.seekCapabilities && d.transports.a2uiHealthz) rows.push(["W8-13 Transports", { text: "seek=" + String(d.transports.seekCapabilities.transport) + ", a2ui=" + String(d.transports.a2uiHealthz.transport), cls: "mono" }]);
          if (d.marsCrossParityDigest) rows.push(["W8-14 MARS Cross Parity Digest", { text: String(d.marsCrossParityDigest) + " (bothZeroExemption=" + String(d.bothZeroExemption) + ", seedParityMatched=" + String(d.seedParityMatched) + ")", cls: "mono" }]);
          if (d.contractDigests && d.contractDigests.coreSchedule && d.contractDigests.powEvidence) rows.push(["W8-14 Contract Digests", { text: "core=" + String(d.contractDigests.coreSchedule.packetDigest).slice(0, 16) + "..., pow=" + String(d.contractDigests.powEvidence.packetDigest).slice(0, 16) + "...", cls: "mono" }]);
          if (d.powImageAuditDigest) rows.push(["W9-15 PoW Image Audit Digest", { text: String(d.powImageAuditDigest) + " (cleanPngVerified=" + String(d.cleanPngVerified) + ", syntheticGpsCaught=" + String(d.syntheticGpsCaught) + ")", cls: "mono" }]);
          if (d.transports && d.transports.a2uiDiscovery && d.transports.marsMyceliumSpore) rows.push(["W9-15 Transports", { text: "a2ui=" + String(d.transports.a2uiDiscovery.transport) + ", marsSpore=" + String(d.transports.marsMyceliumSpore.transport), cls: "mono" }]);
          if (d.mcpAuthMarsCalibrationDigest) rows.push(["W9-16 Auth + Calibration Digest", { text: String(d.mcpAuthMarsCalibrationDigest) + " (authWordingClean=" + String(d.authWordingClean) + ", piiFreeSummaryOnly=" + String(d.piiFreeSummaryOnly) + ", fieldCertified=" + String(d.fieldCertified) + ")", cls: "mono" }]);
          if (d.transports && d.transports.marsNeuraCalibration && d.transports.a2uiDiscovery) rows.push(["W9-16 Transports", { text: "marsNeura=" + String(d.transports.marsNeuraCalibration.transport) + ", a2ui=" + String(d.transports.a2uiDiscovery.transport), cls: "mono" }]);
          if (d.powPngScrubPixelDigest) rows.push(["W10-15 PNG Scrubber + Pixel Digest", { text: String(d.powPngScrubPixelDigest) + " (hiddenRemaining=" + String(d.hiddenMetadataRemaining) + ", pixelComplete=" + String(d.pngPixelDataComplete) + ", jpegClean=" + String(d.jpegScrubbedClean) + ")", cls: "mono" }]);
          if (d.transports && d.transports.marsBlackoutReplay && d.transports.a2uiDiscovery) rows.push(["W10-15 Transports", { text: "marsBlackout=" + String(d.transports.marsBlackoutReplay.transport) + ", a2ui=" + String(d.transports.a2uiDiscovery.transport), cls: "mono" }]);
          if (d.mcpSearchExportGuardDigest) rows.push(["W10-16 Tree + Export Guard Digest", { text: String(d.mcpSearchExportGuardDigest) + " (treeSafe=" + String(d.treeSafe) + ", assetHostAllowed=" + String(d.assetHostAllowed) + ", advisoryOnly=" + String(d.advisoryOnly) + ")", cls: "mono" }]);
          if (d.transports && d.transports.marsHumanIntent && d.transports.a2uiHealthz) rows.push(["W10-16 Transports", { text: "marsIntent=" + String(d.transports.marsHumanIntent.transport) + ", a2ui=" + String(d.transports.a2uiHealthz.transport), cls: "mono" }]);
          if (d.powLedger33CheckDigest) rows.push(["W11-15 PoW 33-Check Digest", { text: String(d.powLedger33CheckDigest) + " (" + String(d.checksPassed ?? 0) + "/" + String(d.totalChecks ?? 33) + " PASS, verdict=" + String(d.synthesizedVerdict || "") + ")", cls: "mono" }]);
          if (d.transports && d.transports.marsColonyConservation && d.transports.a2uiDiscovery) rows.push(["W11-15 Transports", { text: "marsConservation=" + String(d.transports.marsColonyConservation.transport) + ", a2ui=" + String(d.transports.a2uiDiscovery.transport), cls: "mono" }]);
          if (d.powMcpSimKeyDigest) rows.push(["W11-16 MCP Sim + Key Digest", { text: String(d.powMcpSimKeyDigest) + " (keyEchoed=" + String(d.keyEchoed) + ", zeroOutboundMcpCalls=" + String(d.zeroOutboundMcpCalls) + ")", cls: "mono" }]);
          if (d.transports && d.transports.marsSeedRobustness && d.transports.a2uiHealthz) rows.push(["W11-16 Transports", { text: "marsRobustness=" + String(d.transports.marsSeedRobustness.transport) + ", a2ui=" + String(d.transports.a2uiHealthz.transport), cls: "mono" }]);
          if (Array.isArray(d.findingCodes) && d.findingCodes.length > 0) rows.push(["Image Finding Codes", { text: d.findingCodes.join(", "), cls: "mono" }]);
          if (d.title) rows.push(["CORE HTML Title", { text: String(d.title) + " (" + String(d.contentBytes || 0) + " bytes)", cls: "mono" }]);
          if (d.overrideMapping) rows.push(["A2UI -> POW-001 STOP", { text: d.overrideMapping.scenario + ": " + d.overrideMapping.a2uiOutcome + " -> " + d.overrideMapping.powStopRecordType + "/" + d.overrideMapping.powClosedOutcome, cls: "mono" }]);
          if (d.clean !== undefined) rows.push(["Image Clean Audit", { text: "clean=" + String(d.clean) + ", format=" + String(d.format || "") + ", bytes=" + String(d.byteLength ?? 0), cls: "mono" }]);
          if (Array.isArray(d.forbiddenMarkers) && d.forbiddenMarkers.length > 0) rows.push(["Forbidden Markers", { text: d.forbiddenMarkers.join(", "), cls: "mono" }]);
          if (Array.isArray(d.discoveredTools)) rows.push(["Discovered MCP Tools", { text: d.discoveredTools.join(", "), cls: "mono" }]);
          if (d.keylessToolCallGuard) rows.push(["Keyless tools/call Guard", { text: "failClosed=" + String(d.keylessToolCallGuard.failClosed) + ", http=" + String(d.keylessToolCallGuard.httpStatus) + ", rpc=" + String(d.keylessToolCallGuard.rpcErrorCode), cls: "mono" }]);
          if (d.paymentStatus) rows.push(["Payment Status", { text: String(d.paymentStatus), cls: "mono" }]);
          renderTable(["Field", "Verified Value"], rows);
        } catch {
          setBadge("REQUEST FAILED", "stop");
          digestBox.textContent = "Unable to complete request to " + path;
          clearTable();
        } finally {
          setBusy(false);
        }
      }

      async function runCustomVerify() {
        setBusy(true);
        try {
          resultTitle.textContent = "Custom Ledger Verification Result";
          let records;
          try {
            records = JSON.parse(inputRecords.value);
          } catch {
            setBadge("INVALID JSON", "stop");
            digestBox.textContent = "Records textarea must contain a valid JSON array.";
            clearTable();
            return;
          }
          const body = {
            records,
            allowSynthetic: inputAllowSynthetic.checked,
          };
          if (inputPilotId.value.trim()) body.pilotId = inputPilotId.value.trim();
          if (inputExpectedDigest.value.trim()) body.expectedDigest = inputExpectedDigest.value.trim();
          const res = await postJson("/api/verify", body);
          setBadge(
            (res.data.verdict || res.data.code || "ERROR") + " · HTTP " + res.status,
            res.status === 200 ? "ok" : "stop",
          );
          digestBox.textContent = res.status === 200
            ? "Verdict: " + res.data.verdict +
              " | Records: " + res.data.recordCount +
              " | Rolling JCS SHA-256: " + res.data.ledgerDigest +
              " | grantsAuthority: " + String(res.data.grantsAuthority)
            : "Rejected (" + res.data.code + "): " + res.data.error;
          const rows = (res.data.checks || []).map((c) => [
            { text: c.id, cls: "mono" },
            { text: c.status, cls: "mono" },
            c.detail,
          ]);
          renderTable(["Check", "Status", "Detail"], rows);
        } finally {
          setBusy(false);
        }
      }

      btnCycle.addEventListener("click", runSyntheticCycle);
      btnStop.addEventListener("click", () => runStopScenario(false));
      btnPostStop.addEventListener("click", () => runStopScenario(true));
      btnNegatives.addEventListener("click", runNegativeControls);
      btnVerifyCustom.addEventListener("click", runCustomVerify);
      btnEdgeB1.addEventListener("click", () => runLiveEdge("B1", "/api/edges/seek-matched-request", "HUMAN_CLOUD_SEEK -> POW_001"));
      btnEdgeB2.addEventListener("click", () => runLiveEdge("B2", "/api/edges/verify-mars-evidence", "MARS -> POW_001"));
      btnEdgeB3.addEventListener("click", () => runLiveEdge("B3", "/api/edges/attest-core-static", "CORE_STATIC_LAB -> POW_001"));
      btnEdgeB4.addEventListener("click", () => runLiveEdge("B4", "/api/edges/verify-a2ui-override", "A2UI_OVERRIDE -> POW_001"));
      btnEdgeW415Clean.addEventListener("click", () =>
        runLiveEdge("W4-15", "/api/edges/audit-evidence-image", "POW_CLEAN_IMAGE -> POW_001 (Clean PNG)", {
          imageBase64: SYNTHETIC_CLEAN_PNG_B64,
        }),
      );
      btnEdgeW415Dirty.addEventListener("click", () =>
        runLiveEdge("W4-15", "/api/edges/audit-evidence-image", "POW_CLEAN_IMAGE -> POW_001 (Dirty GPS/tEXt PNG)", {
          imageBase64: SYNTHETIC_DIRTY_GPS_PNG_B64,
        }),
      );
      btnEdgeW416.addEventListener("click", () =>
        runLiveEdge("W4-16", "/api/edges/mcp-registry-parity", "MEKU_SI_MCP -> POW_001"),
      );
      btnEdgeW604.addEventListener("click", () =>
        runLiveEdge("W6-04", "/api/edges/mars-adversarial-pow-audit", "MARS_ADVERSARIAL -> POW_001"),
      );
      btnEdgeW605.addEventListener("click", () =>
        runLiveEdge("W6-05", "/api/edges/human-cloud-pow-bundle-verify", "HUMAN_CLOUD_SIM + L01-H01 -> POW_001"),
      );
      btnEdgeW605Tamper.addEventListener("click", async () => {
        setBusy(true);
        try {
          const scenario = selectEdgeHcScenario.value;
          const base = await postJson("/api/edges/human-cloud-pow-bundle-verify", {
            consentGranted: true,
            scenario,
          });
          if (base.status !== 200 || !base.data || !base.data.verifiedBundle) {
            setBadge("HTTP " + base.status, "stop");
            digestBox.textContent = "Unable to build baseline bundle for tamper test.";
            clearTable();
            return;
          }
          const broken = JSON.parse(JSON.stringify(base.data.verifiedBundle));
          if (Array.isArray(broken.entries) && broken.entries.length > 1) {
            broken.entries[1].prevHash = "0".repeat(64);
          }
          await runLiveEdge(
            "W6-05",
            "/api/edges/human-cloud-pow-bundle-verify",
            "HUMAN_CLOUD_SIM + L01-H01 -> POW_001 (Broken prevHash Chain 422)",
            { scenario, bundle: broken },
          );
        } finally {
          setBusy(false);
        }
      });
      btnEdgeW701.addEventListener("click", () =>
        runLiveEdge("W7-01", "/api/edges/mars-pow-evidence-packet-verify", "MARS_POW_EVIDENCE_PACKET -> POW_001_PILOT"),
      );
      btnEdgeW702.addEventListener("click", () =>
        runLiveEdge("W7-02", "/api/edges/mars-decision-matrix-safety-audit", "MARS_DECISION_MATRIX -> POW_001_PILOT"),
      );
      btnEdgeW813.addEventListener("click", () =>
        runLiveEdge("W8-13", "/api/edges/mcp-public-readonly-smoke-audit", "MCP_PUBLIC_READONLY_SMOKE + A2UI_HEALTHZ -> POW_001_PILOT"),
      );
      btnEdgeW813Write.addEventListener("click", () =>
        runLiveEdge("W8-13", "/api/edges/mcp-public-readonly-smoke-audit", "MCP_PUBLIC_READONLY_SMOKE (Write Tool Rejected 422)", {
          tools: ["meku_request_human"],
        }),
      );
      btnEdgeW814.addEventListener("click", () =>
        runLiveEdge("W8-14", "/api/edges/mars-cross-contract-parity", "MARS_CORE_SCHEDULE + MARS_POW_EVIDENCE -> POW_001_PILOT"),
      );
      btnEdgeW915.addEventListener("click", () =>
        runLiveEdge("W9-15", "/api/edges/pow-image-metadata-and-synthetic-audit", "POW_IMAGE_SCANNER + MARS_MYCELIUM_SPORE + A2UI_DISCOVERY -> POW_001_PILOT"),
      );
      btnEdgeW915Gps.addEventListener("click", () =>
        runLiveEdge("W9-15", "/api/edges/pow-image-metadata-and-synthetic-audit", "POW_IMAGE_SCANNER (EXIF-GPS JPEG Rejected 422)", {
          imageBase64: SYNTHETIC_EXIF_GPS_JPEG_B64,
        }),
      );
      btnEdgeW916.addEventListener("click", () =>
        runLiveEdge("W9-16", "/api/edges/mcp-auth-wording-and-mars-calibration-parity", "MCP_AUTH_WORDING + MARS_NEURA_CALIBRATION + A2UI_DISCOVERY -> POW_001_PILOT"),
      );
      btnEdgeW916Stale.addEventListener("click", () =>
        runLiveEdge("W9-16", "/api/edges/mcp-auth-wording-and-mars-calibration-parity", "MCP_AUTH_WORDING (Stale Claim Rejected 422)", {
          wordingText: "A key is required on every JSON-RPC POST including initialization.",
        }),
      );
      btnEdgeW1015.addEventListener("click", () =>
        runLiveEdge("W10-15", "/api/edges/pow-png-scrubber-and-pixel-proof", "POW_PNG_SCRUBBER + MARS_BLACKOUT_REPLAY + A2UI_DISCOVERY -> POW_001_PILOT"),
      );
      btnEdgeW1015Dirty.addEventListener("click", () =>
        runLiveEdge("W10-15", "/api/edges/pow-png-scrubber-and-pixel-proof", "POW_PNG_SCRUBBER (Dirty EXIF/tEXt PNG Scrubbed Clean 200)", {
          imageBase64: SYNTHETIC_DIRTY_GPS_PNG_B64,
        }),
      );
      btnEdgeW1016.addEventListener("click", () =>
        runLiveEdge("W10-16", "/api/edges/mcp-search-tree-and-pow-export-guard", "MCP_SEARCH_TREE + POW_EXPORT_GUARD + MARS_HUMAN_INTENT + A2UI_HEALTHZ -> POW_001_PILOT"),
      );
      btnEdgeW1016Ssrf.addEventListener("click", () =>
        runLiveEdge("W10-16", "/api/edges/mcp-search-tree-and-pow-export-guard", "POW_EXPORT_GUARD (Arbitrary S3 SSRF Refused 422)", {
          assetCandidate: "https://evil-bucket.s3.amazonaws.com/leak.png",
        }),
      );
      btnEdgeW1115.addEventListener("click", () =>
        runLiveEdge("W11-15", "/api/edges/pow-ledger-record-builder-and-33-check-verifier", "POW_LEDGER_BUILDER_33_CHECKS + MARS_COLONY_CONSERVATION + A2UI_DISCOVERY -> POW_001_PILOT"),
      );
      btnEdgeW1115Skip.addEventListener("click", () => {
        const openedRec = {
          pow: "meku.pow/1",
          pilot_id: "POW-SYNTHETIC-UI-SKIP",
          seq: 0,
          type: "pilot_opened",
          role: "operator",
          protocol: "https://github.com/mekusimeku/meku-si/blob/0000000000000000000000000000000000000000/docs/proof-of-work/protocol.md",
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
        const skippedReviewRec = {
          pow: "meku.pow/1",
          pilot_id: "POW-SYNTHETIC-UI-SKIP",
          seq: 3,
          type: "request_reviewed",
          role: "operator",
          code: "W11K9P4M",
          decision: "approved",
          reviewer_role: "seek_reviewer",
          reviewer_is_key_issuer: false,
          reviewer_same_person_as_key_issuer: false,
        };
        return runLiveEdge("W11-15", "/api/edges/pow-ledger-record-builder-and-33-check-verifier", "POW_LEDGER_33_CHECKS (Illegal Stage Skip Refused 422)", {
          bundle: {
            format: "meku.pow-bundle/1",
            source: { issue_url: "https://github.com/mekusimeku/meku-si/issues/999999" },
            comments: [
              { id: 1, author: "synthetic_operator", created_at: "2026-01-05T10:00:00.000Z", updated_at: "2026-01-05T10:00:00.000Z", body: JSON.stringify(openedRec) },
              { id: 2, author: "synthetic_operator", created_at: "2026-01-05T10:05:00.000Z", updated_at: "2026-01-05T10:05:00.000Z", body: JSON.stringify(skippedReviewRec) },
            ],
          },
        });
      });
      btnEdgeW1116.addEventListener("click", () =>
        runLiveEdge("W11-16", "/api/edges/pow-mcp-contract-simulator-and-key-classifier", "POW_MCP_CONTRACT_SIMULATOR + KEY_CLASSIFIER + MARS_SEED_ROBUSTNESS + A2UI_HEALTHZ -> POW_001_PILOT", {
          keyShapeProbe: "synthetic:writable",
        }),
      );
      btnEdgeW1116LiveKey.addEventListener("click", () =>
        runLiveEdge("W11-16", "/api/edges/pow-mcp-contract-simulator-and-key-classifier", "KEY_CLASSIFIER (Live-Looking Credential Refused 422)", {
          keyShapeProbe: "meku_" + "4f9c2a8b1d3e7a60" + "c91f24b85e0d3a7c" + "18f4b2e9a0d7c513",
        }),
      );
    })();
  </script>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// Router & Worker Entrypoint

const ROUTE_METHODS = Object.freeze({
  "/": Object.freeze(["GET", "HEAD"]),
  "/healthz": Object.freeze(["GET", "HEAD"]),
  "/contract": Object.freeze(["GET", "HEAD"]),
  "/api/simulate-cycle": Object.freeze(["POST"]),
  "/api/verify": Object.freeze(["POST"]),
  "/api/edges/seek-matched-request": Object.freeze(["POST"]),
  "/api/edges/verify-mars-evidence": Object.freeze(["POST"]),
  "/api/edges/attest-core-static": Object.freeze(["POST"]),
  "/api/edges/verify-a2ui-override": Object.freeze(["POST"]),
  "/api/edges/audit-evidence-image": Object.freeze(["POST"]),
  "/api/edges/mcp-registry-parity": Object.freeze(["POST"]),
  "/api/edges/mars-adversarial-pow-audit": Object.freeze(["POST"]),
  "/api/edges/human-cloud-pow-bundle-verify": Object.freeze(["POST"]),
  "/api/edges/mars-pow-evidence-packet-verify": Object.freeze(["POST"]),
  "/api/edges/mars-decision-matrix-safety-audit": Object.freeze(["POST"]),
  "/api/edges/mcp-public-readonly-smoke-audit": Object.freeze(["POST"]),
  "/api/edges/mars-cross-contract-parity": Object.freeze(["POST"]),
  "/api/edges/pow-image-metadata-and-synthetic-audit": Object.freeze(["POST"]),
  "/api/edges/mcp-auth-wording-and-mars-calibration-parity": Object.freeze(["POST"]),
  "/api/edges/pow-png-scrubber-and-pixel-proof": Object.freeze(["POST"]),
  "/api/edges/mcp-search-tree-and-pow-export-guard": Object.freeze(["POST"]),
  "/api/edges/pow-ledger-record-builder-and-33-check-verifier": Object.freeze(["POST"]),
  "/api/edges/pow-mcp-contract-simulator-and-key-classifier": Object.freeze(["POST"]),
});

function buildWave11EdgesSummary(env) {
  const a2uiBound = hasA2uiServiceBinding(env);
  const transport = a2uiBound ? "https_fetch+cloudflare_service_binding" : "https_fetch";
  return [
    {
      edgeId: WAVE11_EDGES.W11_15.edgeId,
      route: WAVE11_EDGES.W11_15.route,
      contract: WAVE11_EDGES.W11_15.contract,
      transport,
      upstreams: [
        WAVE11_EDGES.W11_15.marsColonyConservationUrl,
        WAVE11_EDGES.W11_15.a2uiDiscoveryUrl,
      ],
    },
    {
      edgeId: WAVE11_EDGES.W11_16.edgeId,
      route: WAVE11_EDGES.W11_16.route,
      contract: WAVE11_EDGES.W11_16.contract,
      transport,
      upstreams: [
        WAVE11_EDGES.W11_16.marsSeedRobustnessUrl,
        WAVE11_EDGES.W11_16.a2uiHealthzUrl,
      ],
    },
  ];
}

function buildWave10EdgesSummary(env) {
  const a2uiBound = hasA2uiServiceBinding(env);
  const transport = a2uiBound ? "https_fetch+cloudflare_service_binding" : "https_fetch";
  return [
    {
      edgeId: WAVE10_EDGES.W10_15.edgeId,
      route: WAVE10_EDGES.W10_15.route,
      contract: WAVE10_EDGES.W10_15.contract,
      transport,
      pinnedUpstreams: [
        WAVE10_EDGES.W10_15.marsBlackoutReplayUrl,
        WAVE10_EDGES.W10_15.a2uiDiscoveryUrl,
      ],
      maxImageDecodedBytes: WAVE10_EDGES.W10_15.maxImageDecodedBytes,
      maxUpstreamBytes: WAVE10_EDGES.W10_15.maxUpstreamBytes,
      redirectMode: WAVE10_EDGES.W10_15.redirectMode,
      stopStatus: WAVE10_EDGES.W10_15.stopStatus,
      consentStatus: WAVE10_EDGES.W10_15.consentStatus,
    },
    {
      edgeId: WAVE10_EDGES.W10_16.edgeId,
      route: WAVE10_EDGES.W10_16.route,
      contract: WAVE10_EDGES.W10_16.contract,
      transport,
      pinnedUpstreams: [
        WAVE10_EDGES.W10_16.marsHumanIntentUrl,
        WAVE10_EDGES.W10_16.a2uiHealthzUrl,
      ],
      maxUpstreamBytes: WAVE10_EDGES.W10_16.maxUpstreamBytes,
      redirectMode: WAVE10_EDGES.W10_16.redirectMode,
      stopStatus: WAVE10_EDGES.W10_16.stopStatus,
      consentStatus: WAVE10_EDGES.W10_16.consentStatus,
    },
  ];
}

function buildWave9EdgesSummary(env) {
  const a2uiBound = hasA2uiServiceBinding(env);
  return [
    {
      edgeId: WAVE9_EDGES.W9_15.edgeId,
      edge: WAVE9_EDGES.W9_15.edge,
      producer: WAVE9_EDGES.W9_15.producer,
      consumer: WAVE9_EDGES.W9_15.consumer,
      route: WAVE9_EDGES.W9_15.route,
      method: "POST",
      contract: WAVE9_EDGES.W9_15.contract,
      transport: a2uiBound ? "cloudflare_service_binding+https_fetch" : "https_fetch",
      pinnedUpstreams: [
        WAVE9_EDGES.W9_15.a2uiDiscoveryUrl,
        WAVE9_EDGES.W9_15.marsMyceliumSporeUrl,
      ],
      maxBodyBytes: WAVE9_EDGES.W9_15.maxBodyBytes,
      maxImageBase64Chars: WAVE9_EDGES.W9_15.maxImageBase64Chars,
      maxImageDecodedBytes: WAVE9_EDGES.W9_15.maxImageDecodedBytes,
      maxUpstreamBytes: WAVE9_EDGES.W9_15.maxUpstreamBytes,
      expectedUpstreamContentType: WAVE9_EDGES.W9_15.expectedMime,
      redirectMode: WAVE9_EDGES.W9_15.redirectMode,
      zeroRuleZeroExemptions: true,
      stopVerdict: WAVE9_EDGES.W9_15.stopVerdict,
    },
    {
      edgeId: WAVE9_EDGES.W9_16.edgeId,
      edge: WAVE9_EDGES.W9_16.edge,
      producer: WAVE9_EDGES.W9_16.producer,
      consumer: WAVE9_EDGES.W9_16.consumer,
      route: WAVE9_EDGES.W9_16.route,
      method: "POST",
      contract: WAVE9_EDGES.W9_16.contract,
      transport: a2uiBound ? "https_fetch+cloudflare_service_binding" : "https_fetch",
      pinnedUpstreams: [
        WAVE9_EDGES.W9_16.marsNeuraCalibrationUrl,
        WAVE9_EDGES.W9_16.a2uiDiscoveryUrl,
      ],
      maxBodyBytes: WAVE9_EDGES.W9_16.maxBodyBytes,
      maxUpstreamBytes: WAVE9_EDGES.W9_16.maxUpstreamBytes,
      expectedUpstreamContentType: WAVE9_EDGES.W9_16.expectedMime,
      redirectMode: WAVE9_EDGES.W9_16.redirectMode,
      zeroRuleZeroExemptions: true,
      fieldCertifiedExpected: false,
      stopVerdict: WAVE9_EDGES.W9_16.stopVerdict,
    },
  ];
}

function buildWave8EdgesSummary(env) {
  const a2uiBound = hasA2uiServiceBinding(env);
  return [
    {
      edgeId: WAVE8_EDGES.W8_13.edgeId,
      edge: WAVE8_EDGES.W8_13.edge,
      producer: WAVE8_EDGES.W8_13.producer,
      consumer: WAVE8_EDGES.W8_13.consumer,
      route: WAVE8_EDGES.W8_13.route,
      method: "POST",
      contract: WAVE8_EDGES.W8_13.contract,
      transport: a2uiBound ? "https_fetch+cloudflare_service_binding" : "https_fetch",
      pinnedUpstreams: [
        WAVE8_EDGES.W8_13.seekCapabilitiesUrl,
        WAVE8_EDGES.W8_13.a2uiHealthzUrl,
      ],
      maxUpstreamBytes: WAVE8_EDGES.W8_13.maxUpstreamBytes,
      expectedUpstreamContentType: WAVE8_EDGES.W8_13.expectedMime,
      redirectMode: WAVE8_EDGES.W8_13.redirectMode,
      allowedReadOnlyTools: [...MCP_READONLY_TOOL_ALLOWLIST],
      stopVerdict: WAVE8_EDGES.W8_13.stopVerdict,
    },
    {
      edgeId: WAVE8_EDGES.W8_14.edgeId,
      edge: WAVE8_EDGES.W8_14.edge,
      producer: WAVE8_EDGES.W8_14.producer,
      consumer: WAVE8_EDGES.W8_14.consumer,
      route: WAVE8_EDGES.W8_14.route,
      method: "POST",
      contract: WAVE8_EDGES.W8_14.contract,
      transport: "https_fetch",
      pinnedUpstreams: [
        WAVE8_EDGES.W8_14.coreScheduleUrl,
        WAVE8_EDGES.W8_14.powEvidenceUrl,
      ],
      maxUpstreamBytes: WAVE8_EDGES.W8_14.maxUpstreamBytes,
      expectedSeed: WAVE8_EDGES.W8_14.expectedSeed,
      expectedUpstreamContentType: WAVE8_EDGES.W8_14.expectedMime,
      redirectMode: WAVE8_EDGES.W8_14.redirectMode,
      zeroRuleZeroExemptions: true,
      stopVerdict: WAVE8_EDGES.W8_14.stopVerdict,
    },
  ];
}

function buildWave7EdgesSummary() {
  return [
    {
      edgeId: WAVE7_EDGES.W7_01.edgeId,
      edge: WAVE7_EDGES.W7_01.edge,
      producer: WAVE7_EDGES.W7_01.producer,
      consumer: WAVE7_EDGES.W7_01.consumer,
      route: WAVE7_EDGES.W7_01.route,
      method: "POST",
      contract: WAVE7_EDGES.W7_01.contract,
      transport: "https_fetch",
      pinnedUpstreams: [WAVE7_EDGES.W7_01.packetUrl, WAVE7_EDGES.W7_01.fixtureUrl],
      maxUpstreamBytes: WAVE7_EDGES.W7_01.maxUpstreamBytes,
      expectedFixtureBytes: WAVE7_EDGES.W7_01.expectedFixtureBytes,
      expectedUpstreamContentType: WAVE7_EDGES.W7_01.expectedMime,
      stopVerdict: WAVE7_EDGES.W7_01.stopVerdict,
    },
    {
      edgeId: WAVE7_EDGES.W7_02.edgeId,
      edge: WAVE7_EDGES.W7_02.edge,
      producer: WAVE7_EDGES.W7_02.producer,
      consumer: WAVE7_EDGES.W7_02.consumer,
      route: WAVE7_EDGES.W7_02.route,
      method: "POST",
      contract: WAVE7_EDGES.W7_02.contract,
      transport: "https_fetch",
      pinnedUpstreams: [WAVE7_EDGES.W7_02.upstreamUrl],
      maxUpstreamBytes: WAVE7_EDGES.W7_02.maxUpstreamBytes,
      expectedUpstreamContentType: WAVE7_EDGES.W7_02.expectedMime,
      stopVerdict: WAVE7_EDGES.W7_02.stopVerdict,
    },
  ];
}

function buildWave6EdgesSummary() {
  return [
    {
      edgeId: WAVE6_EDGES.W6_04.edgeId,
      edge: WAVE6_EDGES.W6_04.edge,
      producer: WAVE6_EDGES.W6_04.producer,
      consumer: WAVE6_EDGES.W6_04.consumer,
      route: WAVE6_EDGES.W6_04.route,
      method: "POST",
      contract: WAVE6_EDGES.W6_04.contract,
      transport: "https_fetch",
      pinnedUpstreams: [WAVE6_EDGES.W6_04.upstreamUrl],
      maxUpstreamBytes: WAVE6_EDGES.W6_04.maxUpstreamBytes,
      expectedUpstreamContentType: WAVE6_EDGES.W6_04.expectedMime,
      stopVerdict: WAVE6_EDGES.W6_04.stopVerdict,
    },
    {
      edgeId: WAVE6_EDGES.W6_05.edgeId,
      edge: WAVE6_EDGES.W6_05.edge,
      producer: WAVE6_EDGES.W6_05.producer,
      consumer: WAVE6_EDGES.W6_05.consumer,
      route: WAVE6_EDGES.W6_05.route,
      method: "POST",
      contract: WAVE6_EDGES.W6_05.contract,
      transport: WAVE6_EDGES.W6_05.transport,
      pinnedUpstreams: [],
      maxBodyBytes: WAVE6_EDGES.W6_05.maxBodyBytes,
      scenarios: Object.keys(HUMAN_CLOUD_SIM_SCENARIOS),
      checkIds: [...HUMAN_CLOUD_POW_CHECK_IDS],
      stopVerdict: WAVE6_EDGES.W6_05.stopVerdict,
    },
  ];
}

function buildWave4EdgesSummary() {
  return [
    {
      edgeId: WAVE4_EDGES.W4_15.edgeId,
      edge: WAVE4_EDGES.W4_15.edge,
      producer: WAVE4_EDGES.W4_15.producer,
      consumer: WAVE4_EDGES.W4_15.consumer,
      route: WAVE4_EDGES.W4_15.route,
      method: "POST",
      contract: WAVE4_EDGES.W4_15.contract,
      transport: WAVE4_EDGES.W4_15.transport,
      pinnedUpstreams: [],
      maxBodyBytes: WAVE4_EDGES.W4_15.maxBodyBytes,
      maxImageBytes: WAVE4_EDGES.W4_15.maxImageBytes,
    },
    {
      edgeId: WAVE4_EDGES.W4_16.edgeId,
      edge: WAVE4_EDGES.W4_16.edge,
      producer: WAVE4_EDGES.W4_16.producer,
      consumer: WAVE4_EDGES.W4_16.consumer,
      route: WAVE4_EDGES.W4_16.route,
      method: "POST",
      contract: WAVE4_EDGES.W4_16.contract,
      transport: "https_fetch",
      pinnedUpstreams: [WAVE4_EDGES.W4_16.upstreamUrl],
      maxUpstreamBytes: WAVE4_EDGES.W4_16.maxUpstreamBytes,
      expectedUpstreamContentType: WAVE4_EDGES.W4_16.expectedMime,
      registryName: MCP_REGISTRY_BASELINE.registryName,
      registryVersion: MCP_REGISTRY_BASELINE.registryVersion,
    },
  ];
}

function buildLiveEdgesSummary(env) {
  const a2uiBound = hasA2uiServiceBinding(env);
  return [
    {
      edgeId: CROSS_SERVICE_EDGES.B1.edgeId,
      edge: CROSS_SERVICE_EDGES.B1.edge,
      producer: CROSS_SERVICE_EDGES.B1.producer,
      consumer: CROSS_SERVICE_EDGES.B1.consumer,
      route: CROSS_SERVICE_EDGES.B1.route,
      method: "POST",
      contract: CROSS_SERVICE_EDGES.B1.contract,
      transport: "https_fetch",
      pinnedUpstreams: [CROSS_SERVICE_EDGES.B1.upstreamUrl],
      maxUpstreamBytes: CROSS_SERVICE_EDGES.B1.maxUpstreamBytes,
      expectedUpstreamContentType: CROSS_SERVICE_EDGES.B1.expectedMime,
    },
    {
      edgeId: CROSS_SERVICE_EDGES.B2.edgeId,
      edge: CROSS_SERVICE_EDGES.B2.edge,
      producer: CROSS_SERVICE_EDGES.B2.producer,
      consumer: CROSS_SERVICE_EDGES.B2.consumer,
      route: CROSS_SERVICE_EDGES.B2.route,
      method: "POST",
      contract: CROSS_SERVICE_EDGES.B2.contract,
      transport: "https_fetch",
      pinnedUpstreams: [CROSS_SERVICE_EDGES.B2.upstreamUrl],
      maxUpstreamBytes: CROSS_SERVICE_EDGES.B2.maxUpstreamBytes,
      expectedUpstreamContentType: CROSS_SERVICE_EDGES.B2.expectedMime,
    },
    {
      edgeId: CROSS_SERVICE_EDGES.B3.edgeId,
      edge: CROSS_SERVICE_EDGES.B3.edge,
      producer: CROSS_SERVICE_EDGES.B3.producer,
      consumer: CROSS_SERVICE_EDGES.B3.consumer,
      route: CROSS_SERVICE_EDGES.B3.route,
      method: "POST",
      contract: CROSS_SERVICE_EDGES.B3.contract,
      transport: "https_fetch",
      pinnedUpstreams: [CROSS_SERVICE_EDGES.B3.upstreamUrl],
      maxUpstreamBytes: CROSS_SERVICE_EDGES.B3.maxUpstreamBytes,
      expectedUpstreamContentType: CROSS_SERVICE_EDGES.B3.expectedMime,
    },
    {
      edgeId: CROSS_SERVICE_EDGES.B4.edgeId,
      edge: CROSS_SERVICE_EDGES.B4.edge,
      producer: CROSS_SERVICE_EDGES.B4.producer,
      consumer: CROSS_SERVICE_EDGES.B4.consumer,
      route: CROSS_SERVICE_EDGES.B4.route,
      method: "POST",
      contract: CROSS_SERVICE_EDGES.B4.contract,
      transport: a2uiBound ? "cloudflare_service_binding" : "https_fetch",
      pinnedUpstreams: [CROSS_SERVICE_EDGES.B4.healthzUrl, CROSS_SERVICE_EDGES.B4.discoveryUrl],
      maxUpstreamBytes: CROSS_SERVICE_EDGES.B4.maxUpstreamBytes,
      expectedUpstreamContentType: CROSS_SERVICE_EDGES.B4.expectedMime,
    },
  ];
}

async function routeRequest(request, env = {}) {
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return errorResponse(400, "INVALID_URL", "Malformed request URL");
  }

  const pathname = url.pathname;
  const method = request.method.toUpperCase();

  if (!Object.hasOwn(ROUTE_METHODS, pathname)) {
    return errorResponse(404, "NOT_FOUND", `Route not found: ${pathname}`);
  }

  const allowed = ROUTE_METHODS[pathname];
  if (!allowed.includes(method)) {
    return jsonResponse(
      {
        ok: false,
        code: "METHOD_NOT_ALLOWED",
        error: `Method ${method} not allowed on ${pathname}`,
        allowedMethods: allowed,
        protocol: PROTOCOL,
        grantsAuthority: false,
        unpaidOnly: true,
        zeroPocket: true,
      },
      405,
      { Allow: allowed.join(", ") },
    );
  }

  const isHead = method === "HEAD";

  if (pathname === "/") {
    const nonce = generateNonce();
    const html = renderHtml(nonce);
    const headers = baseSecurityHeaders({
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy":
        `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; ` +
        `connect-src 'self'; img-src 'self' data:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'`,
    });
    return new Response(isHead ? null : html, { status: 200, headers });
  }

  if (pathname === "/healthz") {
    const a2uiBound = hasA2uiServiceBinding(env);
    return jsonResponse(
      {
        ok: true,
        service: SERVICE_NAME,
        protocol: PROTOCOL,
        verifierVersion: VERIFIER_VERSION,
        sourceRepo: SOURCE_REPO,
        mode: MODE,
        unpaidOnly: true,
        livePayments: false,
        zeroPocket: true,
        grantsAuthority: false,
        a2uiServiceBindingConfigured: a2uiBound,
        liveEdges: buildLiveEdgesSummary(env).map((e) => ({
          edgeId: e.edgeId,
          route: e.route,
          contract: e.contract,
          producer: e.producer,
          consumer: e.consumer,
          transport: e.transport,
        })),
      },
      200,
      {},
      isHead,
    );
  }

  if (pathname === "/contract") {
    return jsonResponse(
      {
        protocol: PROTOCOL,
        verifierVersion: VERIFIER_VERSION,
        service: SERVICE_NAME,
        sourceRepo: SOURCE_REPO,
        mode: MODE,
        recordOrder: [...RECORD_ORDER],
        objects: [...OBJECTS],
        codeAlphabet: CODE_ALPHABET,
        codeLength: CODE_LENGTH,
        maxBodyBytes: MAX_BODY_BYTES,
        maxEdgeBodyBytes: MAX_EDGE_BODY_BYTES,
        maxImageAuditBodyBytes: MAX_IMAGE_AUDIT_BODY_BYTES,
        maxAuditImageBytes: MAX_AUDIT_IMAGE_BYTES,
        maxMarsAdversarialUpstreamBytes: MAX_MARS_ADVERSARIAL_UPSTREAM_BYTES,
        maxBundleSimBodyBytes: MAX_BUNDLE_SIM_BODY_BYTES,
        maxMarsPowPacketUpstreamBytes: MAX_MARS_POW_PACKET_UPSTREAM_BYTES,
        maxMarsDecisionMatrixUpstreamBytes: MAX_MARS_DECISION_MATRIX_UPSTREAM_BYTES,
        maxMcpReadonlySmokeUpstreamBytes: MAX_MCP_READONLY_SMOKE_UPSTREAM_BYTES,
        maxMarsCrossParityUpstreamBytes: MAX_MARS_CROSS_PARITY_UPSTREAM_BYTES,
        maxW9ImageAuditBodyBytes: MAX_W9_IMAGE_AUDIT_BODY_BYTES,
        maxW9ImageDecodedBytes: MAX_W9_IMAGE_DECODED_BYTES,
        maxW9MarsContractUpstreamBytes: MAX_W9_MARS_CONTRACT_UPSTREAM_BYTES,
        maxW9A2uiDiscoveryUpstreamBytes: MAX_W9_A2UI_DISCOVERY_UPSTREAM_BYTES,
        upstreamTimeoutMs: UPSTREAM_TIMEOUT_MS,
        rules: {
          unpaidOnly: true,
          livePayments: false,
          zeroPocket: true,
          grantsAuthority: false,
          stopSupremacy: true,
          stopPreemptsConsentAndFetch: true,
          postCloseConsentWithdrawalStop: true,
          syntheticRequiresExplicitFlag: true,
          consentRequiredBeforeReveal: true,
          rfc8785JcsRollingSha256: true,
          ssrfPinnedUpstreamsOnly: true,
          manualRedirectRefusal: true,
          parkedTrioRefused: ["HYDRA", "ARRIVAL", "EON"],
        },
        endpoints: {
          "/": ["GET", "HEAD"],
          "/healthz": ["GET", "HEAD"],
          "/contract": ["GET", "HEAD"],
          "/api/simulate-cycle": ["POST"],
          "/api/verify": ["POST"],
          "/api/edges/seek-matched-request": ["POST"],
          "/api/edges/verify-mars-evidence": ["POST"],
          "/api/edges/attest-core-static": ["POST"],
          "/api/edges/verify-a2ui-override": ["POST"],
          "/api/edges/audit-evidence-image": ["POST"],
          "/api/edges/mcp-registry-parity": ["POST"],
          "/api/edges/mars-adversarial-pow-audit": ["POST"],
          "/api/edges/human-cloud-pow-bundle-verify": ["POST"],
          "/api/edges/mars-pow-evidence-packet-verify": ["POST"],
          "/api/edges/mars-decision-matrix-safety-audit": ["POST"],
          "/api/edges/mcp-public-readonly-smoke-audit": ["POST"],
          "/api/edges/mars-cross-contract-parity": ["POST"],
          "/api/edges/pow-image-metadata-and-synthetic-audit": ["POST"],
          "/api/edges/mcp-auth-wording-and-mars-calibration-parity": ["POST"],
          "/api/edges/pow-png-scrubber-and-pixel-proof": ["POST"],
          "/api/edges/mcp-search-tree-and-pow-export-guard": ["POST"],
          "/api/edges/pow-ledger-record-builder-and-33-check-verifier": ["POST"],
          "/api/edges/pow-mcp-contract-simulator-and-key-classifier": ["POST"],
        },
        crossServiceEdges: buildLiveEdgesSummary(env),
        wave4Edges: buildWave4EdgesSummary(),
        wave6Edges: buildWave6EdgesSummary(),
        wave7Edges: buildWave7EdgesSummary(),
        wave8Edges: buildWave8EdgesSummary(env),
        wave9Edges: buildWave9EdgesSummary(env),
        wave10Edges: buildWave10EdgesSummary(env),
        wave11Edges: buildWave11EdgesSummary(env),
      },
      200,
      {},
      isHead,
    );
  }

  if (pathname === "/api/simulate-cycle") {
    return handleSimulateCycle(request);
  }

  if (pathname === "/api/verify") {
    return handleVerify(request);
  }

  if (pathname === "/api/edges/seek-matched-request") {
    return handleEdgeSeekMatchedRequest(request);
  }

  if (pathname === "/api/edges/verify-mars-evidence") {
    return handleEdgeVerifyMarsEvidence(request);
  }

  if (pathname === "/api/edges/attest-core-static") {
    return handleEdgeAttestCoreStatic(request);
  }

  if (pathname === "/api/edges/verify-a2ui-override") {
    return handleEdgeVerifyA2uiOverride(request, env);
  }

  if (pathname === "/api/edges/audit-evidence-image") {
    return handleEdgeAuditEvidenceImage(request);
  }

  if (pathname === "/api/edges/mcp-registry-parity") {
    return handleEdgeMcpRegistryParity(request);
  }

  if (pathname === "/api/edges/mars-adversarial-pow-audit") {
    return handleEdgeMarsAdversarialPowAudit(request);
  }

  if (pathname === "/api/edges/human-cloud-pow-bundle-verify") {
    return handleEdgeHumanCloudPowBundleVerify(request);
  }

  if (pathname === "/api/edges/mars-pow-evidence-packet-verify") {
    return handleEdgeMarsPowEvidencePacketVerify(request);
  }

  if (pathname === "/api/edges/mars-decision-matrix-safety-audit") {
    return handleEdgeMarsDecisionMatrixSafetyAudit(request);
  }

  if (pathname === "/api/edges/mcp-public-readonly-smoke-audit") {
    return handleEdgeMcpPublicReadonlySmokeAudit(request, env);
  }

  if (pathname === "/api/edges/mars-cross-contract-parity") {
    return handleEdgeMarsCrossContractParity(request);
  }

  if (pathname === "/api/edges/pow-image-metadata-and-synthetic-audit") {
    return handleEdgePowImageMetadataAndSyntheticAudit(request, env);
  }

  if (pathname === "/api/edges/mcp-auth-wording-and-mars-calibration-parity") {
    return handleEdgeMcpAuthWordingAndMarsCalibrationParity(request, env);
  }

  if (pathname === "/api/edges/pow-png-scrubber-and-pixel-proof") {
    return handleEdgePowPngScrubberAndPixelProof(request, env);
  }

  if (pathname === "/api/edges/mcp-search-tree-and-pow-export-guard") {
    return handleEdgeMcpSearchTreeAndPowExportGuard(request, env);
  }

  if (pathname === "/api/edges/pow-ledger-record-builder-and-33-check-verifier") {
    return handleEdgePowLedgerRecordBuilderAnd33CheckVerifier(request, env);
  }

  if (pathname === "/api/edges/pow-mcp-contract-simulator-and-key-classifier") {
    return handleEdgePowMcpContractSimulatorAndKeyClassifier(request, env);
  }

  return errorResponse(404, "NOT_FOUND", `Route not found: ${pathname}`);
}

export default {
  async fetch(request, env = {}) {
    try {
      return await routeRequest(request, env);
    } catch (err) {
      let pathname = "unknown";
      let method = "UNKNOWN";
      try {
        method = typeof request?.method === "string" ? request.method.toUpperCase() : "UNKNOWN";
        pathname = typeof request?.url === "string" ? new URL(request.url).pathname : "unknown";
      } catch {
        // Keep safe defaults if request metadata itself throws.
      }
      // Structured JSON error metadata only (never logs request bodies, headers, or secrets).
      console.error(
        JSON.stringify({
          level: "error",
          event: "unhandled_worker_error",
          service: SERVICE_NAME,
          method,
          pathname,
          errorName: err instanceof Error ? err.name : typeof err,
        }),
      );
      return jsonResponse(
        {
          ok: false,
          code: "INTERNAL_ERROR",
          error: "INTERNAL_ERROR",
          protocol: PROTOCOL,
          verifierVersion: VERIFIER_VERSION,
          mode: MODE,
          unpaidOnly: true,
          livePayments: false,
          zeroPocket: true,
          grantsAuthority: false,
        },
        500,
      );
    }
  },
};
