# Live LLM API & Cloud GPU Pricing Index

[![Daily Pricing Update](https://github.com/h-autolab-aiventures/live-llm-gpu-pricing/actions/workflows/daily-update.yml/badge.svg)](https://github.com/h-autolab-aiventures/live-llm-gpu-pricing/actions/workflows/daily-update.yml)
[![Powered by Apify MCP](https://img.shields.io/badge/Powered%20by-Apify%20MCP-00C853)](https://apify.com/h-autolab-aiventures/llm-api-cloud-gpu-pricing-mcp)

Daily auto-updated benchmark of **LLM API token pricing** (OpenRouter, LiteLLM across OpenAI, Anthropic, Google, DeepSeek, Mistral, Meta) and **Cloud GPU hourly rates** (RunPod, Vast.ai across H200, H100, A100, L40S, RTX 4090) — normalized to clean JSON and Markdown tables for AI FinOps, LLM routing, and capacity planning.

- **Last Updated (UTC):** `2026-12-30T08:00:08.849Z`
- **Snapshot Date:** `2026-12-30`
- **Coverage:** **1269** LLM models (111 providers) · **52** Cloud GPU listings (2 providers)
- **Raw JSON Feeds:** [`data/latest.json`](./data/latest.json) · [`data/llm-pricing.json`](./data/llm-pricing.json) · [`data/gpu-pricing.json`](./data/gpu-pricing.json)

---

## LLM API Pricing Table (Major Providers Snapshot)

> Updated `2026-12-30T08:00:08.849Z` · Showing 18 flagship & cost-tier models across major providers. See [`data/llm-pricing.json`](./data/llm-pricing.json) for all **1269** normalized LLM records.

| Provider | Model | Model ID | Input ($/1M) | Output ($/1M) | Cached ($/1M) | Context | Source |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | :--- |
| openai | OpenAI: GPT-6.1 Terra | `openai/gpt-6.1-terra` | $1.00 | $5.00 | $0.050 | 1.1M | openrouter |
| openai | gpt-6.1-terra-healthcare | `openai/gpt-6.1-terra-healthcare` | $1.00 | $5.00 | $0.050 | 922K | litellm |
| openai | gpt-3.5-turbo-1106 | `openai/gpt-3.5-turbo-1106` | $1.00 | $2.00 | — | 16K | litellm |
| openai | gpt-4.1-nano-2025-04-14 | `openai/gpt-4.1-nano-2025-04-14` | $0.100 | $0.400 | $0.025 | 1.0M | litellm |
| anthropic | Anthropic: Claude Haiku 4.5 | `anthropic/claude-haiku-4.5` | $1.00 | $5.00 | $0.100 | 200K | openrouter |
| anthropic | claude-haiku-4-5-20251001 | `anthropic/claude-haiku-4-5-20251001` | $1.00 | $5.00 | $0.100 | 200K | litellm |
| google | Google: Nano Banana (Gemini 2.5 Flash Image) | `google/gemini-2.5-flash-image` | $0.300 | $2.50 | $0.030 | 33K | openrouter |
| google | gemini-2.5-flash | `google/gemini-2.5-flash` | $0.300 | $2.50 | $0.030 | 1.0M | litellm |
| google | gemini-2.5-flash-native-audio-preview-12-2025 | `google/gemini-2.5-flash-native-audio-preview-12-2025` | $0.500 | $2.00 | — | 131K | litellm |
| google | gemini-gemma-2-9b-it | `google/gemini-gemma-2-9b-it` | $0.350 | $1.05 | — | 8K | litellm |
| deepseek | DeepSeek: R1 0528 | `deepseek/deepseek-r1-0528` | $0.500 | $2.15 | $0.350 | 164K | openrouter |
| deepseek | deepseek-flash | `deepseek/deepseek-flash` | $0.300 | $1.20 | $0.0060 | 1M | litellm |
| deepseek | deepseek-v3 | `deepseek/deepseek-v3` | $0.270 | $1.10 | $0.070 | 66K | litellm |
| deepseek | deepseek-coder | `deepseek/deepseek-coder` | $0.140 | $0.280 | $0.014 | 128K | litellm |
| mistral | devstral-latest | `mistral/devstral-latest` | $0.400 | $2.00 | $0.040 | 256K | litellm |
| mistral | Mistral: Mistral Large 3 2512 | `mistralai/mistral-large-2512` | $0.500 | $1.50 | — | 262K | openrouter |
| mistral | devstral-small-latest | `mistral/devstral-small-latest` | $0.100 | $0.300 | $0.010 | 256K | litellm |
| mistral | ministral-3b-latest | `mistral/ministral-3b-latest` | $0.100 | $0.100 | $0.010 | 131K | litellm |

---

## Cloud GPU Hourly Pricing Table (H200, H100, A100, L40S, RTX 4090)

> Updated `2026-12-30T08:00:08.849Z` · Showing 14 featured GPU configurations. See [`data/gpu-pricing.json`](./data/gpu-pricing.json) for all **52** normalized GPU records.

| GPU | Provider | VRAM | On-Demand ($/hr) | Spot ($/hr) | Source |
| :--- | :--- | ---: | ---: | ---: | :--- |
| B200 | runpod | 180 GB | $5.98/hr | — | runpod |
| H200 NVL | runpod | 143 GB | $0.50/hr | — | runpod |
| H200 NVL | vastai | 140 GB | $3.21/hr | $2.00/hr | vastai |
| H200 SXM | runpod | 141 GB | $3.59/hr | — | runpod |
| H100 PCIe | runpod | 80 GB | $1.99/hr | — | runpod |
| H100 NVL | vastai | 94 GB | $2.34/hr | $0.65/hr | vastai |
| H100 NVL | runpod | 94 GB | $2.59/hr | — | runpod |
| H100 SXM | runpod | 80 GB | $2.69/hr | — | runpod |
| A100 PCIE | vastai | 40 GB | $0.27/hr | $0.20/hr | vastai |
| A100 SXM 40GB | runpod | 40 GB | $1.00/hr | — | runpod |
| A100 PCIe | runpod | 80 GB | $1.19/hr | — | runpod |
| A100 SXM | runpod | 80 GB | $1.39/hr | — | runpod |
| L40S | runpod | 48 GB | $0.79/hr | — | runpod |
| RTX 4090 | runpod | 24 GB | $0.34/hr | — | runpod |

---

## Query Live via Apify MCP or REST API (Custom Filters & Delta Alerts)

This repository runs daily at `07:00 UTC` using the **[LLM API & Cloud GPU Pricing Tracker (MCP)](https://apify.com/h-autolab-aiventures/llm-api-cloud-gpu-pricing-mcp)** Actor on Apify.

If you need **real-time queries**, **custom provider/price/context filters**, or stateful **`PRICE_DROP` / `PRICE_INCREASE` / `NEW_MODEL` delta alerts** inside Claude Desktop, Cursor, n8n, or your LLM router:

### 1. Connect via Apify MCP (`mcp.apify.com`)

Add this to your MCP client config (`claude_desktop_config.json` or `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "apify-llm-gpu-pricing": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://mcp.apify.com/?actors=h-autolab-aiventures/llm-api-cloud-gpu-pricing-mcp"
      ],
      "env": {
        "APIFY_TOKEN": "<YOUR_APIFY_TOKEN>"
      }
    }
  }
}
```

### 2. Filter & Track `PRICE_DROP` / `NEW_MODEL` Deltas via cURL

```bash
curl -s -X POST "https://api.apify.com/v2/acts/TPFbJh0fvA82zRwqt/run-sync-get-dataset-items?timeout=120" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "includeLlm": true,
    "includeGpu": true,
    "providers": ["openai", "anthropic", "google", "deepseek"],
    "gpuModels": ["H200", "H100", "A100", "4090"],
    "maxInputPricePer1M": 5.0,
    "minContextLength": 128000,
    "deltaStoreKey": "prod-router-v1",
    "maxRecords": 200
  }'
```

Each returned item includes `deltaStatus` (`NEW_MODEL`, `PRICE_DROP`, `PRICE_INCREASE`, `UNCHANGED`) and `priceDeltaPct` when `deltaStoreKey` is supplied.

---

## JSON Schema Reference

- `data/latest.json` — Combined LLM + GPU normalized records with metadata
- `data/llm-pricing.json` — Normalized LLM API records (`provider`, `modelId`, `inputPer1MUsd`, `outputPer1MUsd`, `cachedInputPer1MUsd`, `contextLength`, `source`)
- `data/gpu-pricing.json` — Normalized Cloud GPU records (`provider`, `modelId`, `name`, `gpuHourlyUsd`, `spotHourlyUsd`, `vramGb`, `source`)

Maintained automatically by [h-autolab-aiventures](https://github.com/h-autolab-aiventures) · Powered by [Apify](https://apify.com/h-autolab-aiventures/llm-api-cloud-gpu-pricing-mcp).
