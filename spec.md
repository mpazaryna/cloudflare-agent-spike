# Cloudflare Agent POC - Development Spike PRD

**Title:** Validate Cloudflare Agent Architecture as Orchestration Layer  
**Status:** Development Spike  
**Timeline:** 1 day (4-8 hours)  
**Goal:** Answer architectural question: Can a simple Cloudflare Agent serve as a unified entry point for Goose, Slack, and web requests?

---

## Problem Statement

Current architecture uncertainty around orchestration:
- Should Goose wrapper remain in Python, or move to Cloudflare?
- Is Cloudflare Agent SDK suitable for our use case?
- Can we call a single endpoint from multiple sources (Goose, Slack, web)?
- What's the latency profile for simple queries?

**Blocker:** Architecture decision cascades to Phase 1 roadmap. If agents don't work, we proceed with enhanced Python wrapper. If they do work, we might simplify entire stack.

---

## Spike Goals

### Primary Goal
**Prove or disprove:** A simple Cloudflare Agent can accept a JSON question, return mock data, and be called from Goose, Slack, and HTTP clients.

### Success Criteria
- ✅ Deploy a Cloudflare Agent with single HTTP endpoint
- ✅ Endpoint accepts JSON `{ "question": "..." }` and returns `{ "answer": "..." }`
- ✅ Call successfully from: Goose (HTTP), Slack webhook simulator, curl
- ✅ Measure response latency for each entry point
- ✅ Document architectural findings

### Failure Criteria
- ❌ Agent framework doesn't support simple HTTP POST endpoint
- ❌ Calling from Goose requires significant wrapper code (defeats purpose)
- ❌ Response latency >5 seconds for simple mock query
- ❌ Can't handle async Slack response within 3-second timeout

---

## Technical Approach

### Architecture

```
Entry Points → Cloudflare Agent → Mock Response
    ↓
  Goose (HTTP POST)
  Slack webhook (POST)
  Curl / HTTP client
```

### What We're Testing

1. **Goose → Agent**: Can Goose make HTTP calls to agent? Does response format work?
2. **Slack → Agent**: Can webhook POST to agent? Can we respond within timeout?
3. **Web client → Agent**: Standard HTTP POST/response cycle?
4. **State isolation**: If multiple questions come in, is state clean?

### What We're NOT Testing Yet
- Real Salesforce data (MCP client integration)
- Org routing/multi-tenant
- Persistence/caching
- Real Goose recipes
- Real Slack bot integration
- Authentication/API keys
- Error handling at scale

---

## Implementation Details

### Agent Scope

**Single agent class: `DemoAgent`**

```
POST /ask
Input:  { "question": string }
Output: { "question": string, "answer": string, "timestamp": string }
```

**Question types (keywords trigger mock responses):**

| Question Keyword | Mock Response |
|---|---|
| "priorities" | "Top priorities: Sarah Johnson ($5K lifetime), James Wilson ($3K)" |
| "donors" | "Active donors: 247, Major donors: 12, Lapsed: 8" |
| "research" | "Sarah Johnson: $5K lifetime, last gift 13 months ago, interested in STEM" |
| "email" | "Draft email: Dear Sarah, Thank you for your generous support..." |
| default | "I can help with priorities, donors, research, or email queries" |

**No state persistence** - each request is independent, no conversation history.

### Mock Data Strategy

Hardcoded responses keyed by keyword matching on `question` parameter. No database, no complex logic.

Example request:
```bash
curl -X POST https://agent.example.com/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "Who are my top priorities?"}'

# Response:
{
  "question": "Who are my top priorities?",
  "answer": "Top priorities: Sarah Johnson ($5K lifetime), James Wilson ($3K)",
  "timestamp": "2025-11-24T15:30:00Z"
}
```

---

## Entry Points & Testing Plan

### Entry Point 1: Goose

**Test:** Can Goose POST to agent endpoint?

**Setup:**
- Goose running locally
- Agent deployed to Cloudflare
- Simple recipe or CLI command that POSTs to agent

**Command:**
```bash
# Goose calls agent endpoint
goose session start --web-hook https://agent.example.workers.dev/ask
# Type: "priorities"
# Expect: Agent response parsed and displayed
```

**Success Metric:** Goose receives response and displays it  
**Latency Target:** <2 seconds

---

### Entry Point 2: Slack Webhook Simulator

**Test:** Can webhook-style POST work? Does response timing work?

**Setup:**
- Simple curl command simulating Slack event
- Agent should respond within reasonable time

**Command:**
```bash
# Simulate Slack event webhook
curl -X POST https://agent.example.workers.dev/ask \
  -H "Content-Type: application/json" \
  -d '{
    "type": "event_callback",
    "event": {
      "type": "app_mention",
      "text": "<@BOT> What are my top donors?"
    }
  }'
```

**Success Metric:** Agent returns 200 OK with valid JSON  
**Latency Target:** <1 second

---

### Entry Point 3: Standard HTTP Client

**Test:** Basic HTTP POST works as expected

**Command:**
```bash
curl -X POST https://agent.example.workers.dev/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "research"}'
```

**Success Metric:** Valid JSON response with expected fields  
**Latency Target:** <500ms

---

## Deployment & Configuration

### Prerequisites
- Cloudflare account with Workers enabled
- Wrangler CLI installed
- Access to Anthropic API (for future, not needed for mock)

### Deployment Steps
1. Create agent using `npm create cloudflare@latest agents-spike -- --template=cloudflare/agents-starter`
2. Modify starter template: remove chat UI, keep only HTTP endpoint
3. Add single `onRequest` handler
4. Deploy: `wrangler deploy`
5. Note deployed URL for testing

### Configuration
- **KV Storage:** Not needed (no state)
- **Durable Objects:** Included in agents-starter template
- **Environment:** Development only
- **Secrets:** None needed for this spike

---

## Testing Matrix

| Entry Point | Test | Expected Result | Latency | Notes |
|---|---|---|---|---|
| Curl | POST /ask | 200 + JSON | <500ms | Baseline |
| Goose HTTP | POST /ask | Parsed response | <2s | Can Goose parse? |
| Slack webhook | POST /ask | 200 + JSON | <1s | Is it fast enough? |
| Multiple concurrent | 10x POST /ask | All return 200 | <1s each | State isolation? |
| Invalid JSON | POST /ask | 400 error | <200ms | Error handling |
| Empty question | POST /ask | Default response | <500ms | Edge case |

---

## Success Metrics

### Technical
- ✅ Agent deploys and responds within 1 second to all request types
- ✅ Can be called from Goose without significant wrapper code
- ✅ Handles concurrent requests cleanly
- ✅ Response format is consistent and parseable

### Architectural
- ✅ Validates that Cloudflare Agent framework is suitable for this pattern
- ✅ Confirms entry point abstraction works
- ✅ No unexpected limitations discovered

---

## Failure Modes & Exit Criteria

### If: Agent framework doesn't support simple HTTP endpoints
**Decision:** Fall back to standard Cloudflare Worker for orchestration. Consider agents for later phases only (complex state, scheduling).

### If: Calling from Goose requires complex wrapper logic
**Decision:** Keep Python wrapper + Goose as is. Agents don't simplify the architecture.

### If: Latency is consistently >3 seconds
**Decision:** Either need optimization investigation or agents aren't suitable. Standard Workers might be faster.

### If: State isn't properly isolated between requests
**Decision:** Fix or abandon agents for this use case.

---

## Documentation Deliverables

After spike, document:

1. **Architecture Decision:** Should we use agents?
   - Pros/cons of agents vs. Python wrapper + Workers
   - Recommendation with rationale

2. **Call Patterns:** How do each entry point integrate?
   - Goose integration pattern
   - Slack integration pattern
   - Web client integration pattern

3. **Performance Profile:** Latency and throughput
   - Cold start time
   - Response time per entry point
   - Concurrent request handling

4. **Next Steps:** What's the path forward?
   - If yes to agents: Phased adoption plan
   - If no to agents: Continue with current architecture

---

## Timeline

### Day 1: Development Spike (4-8 hours)

**Hour 1-2: Setup & Deploy**
- Clone agents-starter template
- Modify to remove UI, add simple HTTP endpoint
- Deploy to Cloudflare
- Confirm URL is working

**Hour 2-3: Basic Testing**
- Test with curl
- Verify response format
- Check latency in dashboard

**Hour 3-5: Entry Point Testing**
- Test from Goose
- Test from Slack webhook simulator
- Document any issues
- Measure latencies

**Hour 5-6: Concurrency & Edge Cases**
- Test multiple concurrent requests
- Test invalid inputs
- Test error cases

**Hour 6-8: Documentation & Decision**
- Write findings
- Architecture decision: agents or not?
- Plan next steps

---

## Decision Points

### After Spike: Go/No-Go Decision

**Go Path (Use Agents):**
- Proceed to Phase 1 with agents as orchestration layer
- Move Python wrapper logic into agent methods
- Build out org routing and state management
- Plan: 2-3 weeks of refactoring current architecture

**No-Go Path (Keep Current):**
- Enhanced Python wrapper for Goose
- Keep Cloudflare Workers for Slack/web
- Agents revisited in Phase 3+ (if needed for advanced features)
- Plan: Continue with v2 roadmap as-is

**Hold Path (More Research):**
- If results are ambiguous
- Build POC with one MCP call integrated
- Test real vs. mock data performance
- Plan: 1 more week of deeper spike

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Agents framework too immature | High | Check GitHub issues, test edge cases, contact Cloudflare support |
| Deploying takes longer than expected | Medium | Have backup standard Worker pattern ready |
| Goose integration clunky | High | Research Goose HTTP capabilities beforehand |
| Response latency unacceptable | Medium | Profile Durable Objects cold starts |
| Scope creep (temptation to add real MCP) | High | **Hold firm: mock data only.** Real MCP is next phase if agents work |

---

## Scope Boundaries (What NOT to Do)

### Out of Scope
- Real Salesforce/MCP integration
- Multi-tenant org routing
- Conversation history / persistence
- Authentication / API keys
- Logging / observability
- Production error handling
- Web UI
- Real Slack bot integration (just simulate)
- Goose recipe format changes
- Anthropic Claude API calls (not needed for mock)

---

## Resources Required

- **Developer:** 1 person, 1 day
- **Infrastructure:** Cloudflare account (free tier sufficient)
- **External dependencies:** None (agents-starter template has everything)

---

## Success Looks Like

At end of day:

> "We deployed a Cloudflare Agent to `https://agent.demo.workers.dev/ask`. We called it from Goose, it worked. Called it from Slack simulator, it worked. Curl test, it worked. Response time is 400-800ms depending on entry point. No blockers found. Recommendation: **Proceed with agents as orchestration layer.** Next step: integrate one real MCP call and test with actual Salesforce org."

OR

> "Agent framework felt like overkill for what we need. Response format required wrapping. Goose integration was awkward. Recommendation: **Stick with Python wrapper + standard Worker pattern.** We validate the architecture is solid and move to Phase 1."

---

## Next Phases (If Go Decision)

### Phase 1B (1-2 weeks): Real MCP Integration
- Replace mock data with single MCP call
- Test with sandbox Salesforce org
- Validate org routing pattern
- Performance test with real data

### Phase 2 (Weeks 1-2 of Phase 1 proper): Org Context + State
- Implement org discovery
- Add state persistence
- Build semantic layer
- Real Slack bot integration

---

## Appendix: Questions to Resolve During Spike

1. **Goose calling patterns:** Does Goose support arbitrary HTTP endpoints natively, or do we need a custom wrapper?
2. **Response streaming:** Do we need to stream responses, or is simple JSON response OK?
3. **Timeout behavior:** How does Cloudflare Agent handle long-running operations (relevant for Phase 2)?
4. **Cost:** What's the cost of agents vs. standard Workers for this pattern?
5. **Framework maturity:** Any known issues with agents-sdk for simple HTTP use case?

---

## Sign-Off

**Spike Owner:** [Developer Name]  
**Approval:** [Product Lead Name]  
**Status:** Ready to build

---

**Document Version:** 1.0  
**Last Updated:** November 24, 2025