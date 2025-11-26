Cloudflare Agent Spike

This project uses an Agents-style handler entrypoint (`export async function onRequest(context)`) to match the Cloudflare Agents starter expectations.

Endpoints

- `POST /ask` - accepts JSON body with `question` (string) or accepts `text` (for Slack-like payloads).
  - Response: `{ "question": string, "answer": string, "timestamp": string }`
- `GET /` - health check

Mocking behavior

- If the question contains keywords (case-insensitive):
  - `priorit` => returns priorities mock
  - `donor(s)` => donors summary
  - `research` => research mock
  - `email` => draft email mock
  - default/empty => help message

Local dev and deploy (Agents-style)

1. Install Wrangler (Cloudflare CLI):

```bash
npm install -g wrangler
# or use npx: npx wrangler --version
```

2. (Optional) Install dev deps:

```bash
npm install
```

3. Run locally in dev mode (Agents / Functions entrypoint):

```bash
npx wrangler dev src/index.js
```

4. Configure `wrangler.toml`:
- Set `account_id` in `wrangler.toml` or run `npx wrangler login` and follow Cloudflare prompts.

5. Deploy:

```bash
npx wrangler publish
```

Scaffolding from Agents starter

If you'd prefer to start from the official Agents starter template (it includes additional tooling and Agents SDK scaffolding), run:

```bash
npm create cloudflare@latest agents-spike -- --template=cloudflare/agents-starter
```

Then copy the `src` handler code here into the starter's entrypoint or adapt the starter `onRequest`/Agent handlers to call into this module.

Testing examples

- Curl test (research):

```bash
curl -s -X POST https://<your-deploy>.workers.dev/ask \
  -H "Content-Type: application/json" \
  -d '{"question":"research"}' | jq
```

- Slack-style simulation:

```bash
curl -s -X POST https://<your-deploy>.workers.dev/ask \
  -H "Content-Type: application/json" \
  -d '{"type":"event_callback","event":{"type":"app_mention","text":"<@BOT> What are my top donors?"}}' | jq
```

- Measure latency (simple):

```bash
time curl -s -X POST https://<your-deploy>.workers.dev/ask -H "Content-Type: application/json" -d '{"question":"priorities"}'
```

Notes

- No state or secrets are configured for this spike.
- This repo now uses an `onRequest` handler so it's straightforward to drop into an Agents starter template if you want the full Agents SDK features later.
