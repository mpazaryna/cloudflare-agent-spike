#!/usr/bin/env bash
# Quick curl tests for the worker. Replace HOST with your deployed URL.
HOST="https://<your-deploy>.workers.dev"

echo "Testing research..."
curl -s -X POST "$HOST/ask" -H "Content-Type: application/json" -d '{"question":"research"}' | jq

echo "\nTesting priorities..."
curl -s -X POST "$HOST/ask" -H "Content-Type: application/json" -d '{"question":"Who are my top priorities?"}' | jq

echo "\nTesting slack-style payload..."
curl -s -X POST "$HOST/ask" -H "Content-Type: application/json" -d '{"type":"event_callback","event":{"type":"app_mention","text":"<@BOT> What are my top donors?"}}' | jq
