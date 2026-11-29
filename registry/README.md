# MEKU Human Cloud — official MCP Registry record

MEKU Human Cloud is live in the Official MCP Registry as `farm.meku/human-cloud` (version `1.0.0`, status `active`, `isLatest: true`, originally published `2026-10-17T12:48:19.535265Z`).

The canonical remote endpoint is `https://meku.farm/api/public/mcp`. The checked-in [server.json](server.json) mirrors the live Official Registry record verified read-only on `2026-11-29`. Committing or merging this manifest in GitHub does **not** perform a new Registry publication.

## Do not create another listing

Do **not** publish a second server under `io.github.mekusimeku/*` to duplicate the existing `farm.meku/human-cloud` record. Do **not** re-publish version `1.0.0` without first checking the actual Registry response and publication history.

For read-only confirmation, query the Official Registry directly:

```sh
curl --fail-with-body --silent --show-error \
  'https://registry.modelcontextprotocol.io/v0.1/servers?search=farm.meku'
```

Compare its name, latest version, remote URL, status, and description with [server.json](server.json) before making a new release.

## Validation and publishing controls

The Registry accepts remote Streamable HTTP servers in a `remotes` array; no npm package is required. This manifest deliberately contains no API tokens, DNS private key, credential, wallet secret, or server-side authentication logic.

```sh
# Validate locally; never assume a successful publication from validation alone.
mcp-publisher validate registry/server.json
```

If a **new version** is justified, first validate against the current official schema and test the deployed endpoint in an approved, read-only manner. Then use the existing `farm.meku` domain-based publisher identity (not a new GitHub namespace), with a properly authorized owner and a new version number. The site serves a public domain-verification record at `https://meku.farm/.well-known/mcp-registry-auth` (`v=MCPv1; k=ed25519; ...`); that public verification key is not a private signing key. Never commit its matching private key.

Official references:

- https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/quickstart.mdx
- https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/remote-servers.mdx
- https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/authentication.mdx

## Safe connection notes

The deployed server at `https://meku.farm/api/public/mcp` allows public read-only metadata discovery (`initialize` and `tools/list`) without a key. **All tool calls**, including `meku_search_humans`, require a valid operator-issued MEKU Agent API key (`Authorization: Bearer <MEKU Agent API key>`). Normal authorized keys can also submit review requests and check their own request status; search-only keys cannot submit. Consult https://meku.farm/docs and https://meku.farm/ai-access for the deployed contract.

Do not make a write call just to test connectivity: `meku_request_human` creates a real request for operator review. A request is not a paid mission, human acceptance, completed work, or a payment. Never disclose keys or personal worker information in Registry metadata or issue reports.

## Live read-only verification — 29 November 2026

- Official MCP Registry API (`GET https://registry.modelcontextprotocol.io/v0.1/servers?search=farm.meku`): **HTTP 200**, `count: 1`, `name: "farm.meku/human-cloud"`, `version: "1.0.0"`, `status: "active"`, `isLatest: true`, `publishedAt: "2026-10-17T12:48:19.535265Z"`, remote `https://meku.farm/api/public/mcp` (`streamable-http`).
- Domain verification route (`GET https://meku.farm/.well-known/mcp-registry-auth`): **HTTP 200**, `text/plain; charset=utf-8`, valid `v=MCPv1; k=ed25519` public key record.
- Registry write / new publication from this PR: **none** (read-only verification and documentation sync only).
