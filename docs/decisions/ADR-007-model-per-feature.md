# ADR-007: A provider and model per feature

- **Status**: Accepted
- **Date**: 2026-09-27

## Context

Features differ in what they need: the chat answers in real time, guide research reads the web, notices are short and frequent. One model for everything is either too slow, too expensive or too weak somewhere, and running locally should be possible for free.

## Decision

`AI_PROVIDER` picks OpenAI or Anthropic for every feature (2026-11-30: the OpenAI-compatible local server was removed), and `AI_MODEL_<FEATURE>=provider[:model]` overrides it for one feature (`chat`, `tip`, `plan`, `recommend`, `guide`, `guide_index`, `server_check`). Web search follows each feature's provider. Features write their requests once, in the OpenAI Responses API shape, and `llm.py` translates them for the other providers. Embeddings, moderation and speech to text always run on OpenAI.

## Consequences

- An instance can mix a strong model for the chat with a cheap one for notices.
- An OpenAI or Claude model needs its price in `costs.py`, or its calls are recorded at $0.
- A Claude request cannot force the web search (the current models refuse a forced tool): the instructions ask for it instead.
