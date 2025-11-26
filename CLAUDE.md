# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a development spike to validate Cloudflare's Agent architecture as an orchestration layer. The goal is to determine if a Cloudflare Worker using the Agents-style `onRequest` handler can serve as a unified entry point for multiple clients (Goose, Slack webhooks, HTTP).

**Current Status:** Development spike - uses mock data only, no real integrations yet.

## Commands

### Development
```bash
npm run dev
# or
npx wrangler dev src/index.js
```
Starts local development server with hot reload.

### Deploy
```bash
npm run deploy
# or
npx wrangler publish
```
Deploys to Cloudflare Workers. Requires `account_id` in `wrangler.toml` or authenticated via `npx wrangler login`.

### Testing
```bash
# Test POST /ask endpoint locally
curl -X POST http://localhost:8787/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "priorities"}'

# Test health check
curl http://localhost:8787/

# Measure latency (deployed)
time curl -s -X POST https://<worker-url>/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "donors"}'
```

## Architecture

### Entry Point Pattern
The project uses Cloudflare's Agents-style handler (`export async function onRequest(context)`) in `src/index.js`. This is compatible with both standard Workers and the Agents SDK framework.

### Request Flow
```
Client (Goose/Slack/curl) → POST /ask → onRequest handler → Mock keyword matching → JSON response
```

### API Contract
- **Endpoint:** `POST /ask`
- **Input:** `{ "question": string }` or `{ "text": string }` (for Slack compatibility)
- **Output:** `{ "question": string, "answer": string, "timestamp": string }`
- **Health:** `GET /` returns plain text "Cloudflare Agent Spike - OK"

### Mock Response Logic
Keyword matching in `src/index.js:25-36` determines responses:
- `"priorit*"` → Top priorities mock
- `"donor(s)"` → Donor summary
- `"research"` → Research data
- `"email"` → Draft email
- Default → Help message

No state persistence - each request is independent.

## Key Constraints

### What This Spike Tests
- Can Cloudflare Agent/Worker serve as unified entry point
- Response latency from different clients (target: <1s)
- State isolation between concurrent requests
- Integration patterns for Goose, Slack, HTTP clients

### What This Spike Does NOT Test
- Real Salesforce/MCP integration
- Authentication/API keys
- Multi-tenant org routing
- Conversation history or persistence
- Production error handling
- Actual Anthropic Claude API calls

## Configuration

### wrangler.toml
- `name`: Worker name (currently "agent-spike")
- `compatibility_date`: API compatibility version
- `type`: "javascript"
- `account_id`: Must be set before deploy (commented out by default)

No KV storage, Durable Objects, or secrets configured for this spike.

## Decision Criteria

The spike answers: **Should we use Cloudflare Agents as orchestration layer?**

Success means:
- Response time <1 second for all entry points
- Works from Goose without complex wrapper code
- Clean concurrent request handling
- Consistent, parseable response format

Failure means:
- Framework doesn't support simple HTTP endpoints
- Goose integration requires significant wrapper code
- Latency consistently >3 seconds
- State not properly isolated

See `spec.md` for full decision framework and next phases.

## Project Structure

```
/
├── src/index.js       # Main onRequest handler with mock logic
├── spec.md           # Full PRD and spike requirements
├── worker/README.md  # Testing examples and scaffolding notes
├── wrangler.toml     # Cloudflare Workers configuration
└── package.json      # Dependencies (Wrangler only)
```
