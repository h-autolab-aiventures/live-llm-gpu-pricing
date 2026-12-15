import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ACTOR_ID = 'TPFbJh0fvA82zRwqt';
const API_URL = `https://api.apify.com/v2/acts/${ACTOR_ID}/run-sync-get-dataset-items?timeout=120`;
const ACTOR_STORE_URL = 'https://apify.com/h-autolab-aiventures/llm-api-cloud-gpu-pricing-mcp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');

const MAJOR_LLM_PROVIDERS = [
  'openai',
  'anthropic',
  'google',
  'deepseek',
  'mistral',
  'meta-llama',
  'meta',
  'x-ai',
  'qwen',
  'cohere',
];

const FEATURED_GPU_PATTERNS = [
  { label: 'B200', regex: /\bB200\b/i, rank: 0 },
  { label: 'H200', regex: /\bH200\b/i, rank: 1 },
  { label: 'H100', regex: /\bH100\b/i, rank: 2 },
  { label: 'A100', regex: /\bA100\b/i, rank: 3 },
  { label: 'L40S', regex: /\bL40S\b/i, rank: 4 },
  { label: 'RTX 4090', regex: /\b4090\b/i, rank: 5 },
];

const NON_CHAT_MODEL_REGEX = /(embed|rerank|moderation|flux|stable-diffusion|playground|whisper|tts|dall-e|sora|lyria|veo|imagen|speech|audio-only)/i;

function escapeCell(value) {
  if (value === null || value === undefined || value === '') return '—';
  return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

function formatUsdPer1M(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  if (value === 0) return '$0.00';
  if (value < 0.01) return `$${value.toFixed(4)}`;
  if (value < 1) return `$${value.toFixed(3)}`;
  return `$${value.toFixed(2)}`;
}

function formatHourlyUsd(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  return `$${value.toFixed(2)}/hr`;
}

function formatContext(tokens) {
  if (typeof tokens !== 'number' || Number.isNaN(tokens) || tokens <= 0) return '—';
  if (tokens >= 1_000_000) {
    const m = tokens / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  if (tokens >= 1_000) {
    return `${Math.round(tokens / 1_000)}K`;
  }
  return String(tokens);
}

function canonicalProvider(record) {
  const p = String(record.provider || '').replace(/^~/, '').toLowerCase();
  const id = String(record.modelId || '').replace(/^~/, '').toLowerCase();
  for (const major of ['openai', 'anthropic', 'google', 'deepseek', 'mistralai', 'mistral', 'meta-llama', 'meta']) {
    if (p === major || id.startsWith(`${major}/`)) {
      if (major === 'meta-llama') return 'meta';
      if (major === 'mistralai') return 'mistral';
      return major;
    }
  }
  return p || 'other';
}

function providerRank(provider) {
  const lower = String(provider || '').toLowerCase();
  const idx = MAJOR_LLM_PROVIDERS.findIndex((p) => lower === p);
  return idx === -1 ? 999 : idx;
}

const RESELLER_PROVIDER_REGEX = /(vertex|bedrock|azure|sagemaker|text-completion|databricks|snowflake|groq|together|fireworks|openrouter)/i;

function selectFeaturedLlms(llmRecords) {
  const validChat = llmRecords.filter(
    (r) =>
      typeof r.inputPer1MUsd === 'number' &&
      typeof r.outputPer1MUsd === 'number' &&
      r.inputPer1MUsd > 0 &&
      r.outputPer1MUsd > 0 &&
      !NON_CHAT_MODEL_REGEX.test(`${r.modelId || ''} ${r.name || ''}`) &&
      !RESELLER_PROVIDER_REGEX.test(String(r.provider || '')) &&
      !String(r.modelId || '').includes(':free') &&
      !String(r.modelId || '').includes(':batch') &&
      !String(r.modelId || '').startsWith('~'),
  );

  // Prefer canonical direct/openrouter models over verbose regional/reseller prefixes
  const byCanonicalProv = new Map();
  for (const r of validChat) {
    const canon = canonicalProvider(r);
    if (providerRank(canon) === 999) continue;
    if (!byCanonicalProv.has(canon)) byCanonicalProv.set(canon, []);
    byCanonicalProv.get(canon).push(r);
  }

  const picked = [];
  const sortedProviders = [...byCanonicalProv.keys()].sort((a, b) => providerRank(a) - providerRank(b));

  for (const prov of sortedProviders) {
    const models = byCanonicalProv.get(prov).sort((a, b) => {
      // Prefer openrouter first (cleaner display names & live pricing), then higher output tier
      const aSrc = a.source === 'openrouter' ? 0 : 1;
      const bSrc = b.source === 'openrouter' ? 0 : 1;
      if (aSrc !== bSrc) return aSrc - bSrc;
      return (b.outputPer1MUsd ?? 0) - (a.outputPer1MUsd ?? 0);
    });

    // Deduplicate by base model name to avoid repeating regional variants
    const seenNames = new Set();
    const uniqueForProv = [];
    for (const m of models) {
      const shortName = String(m.name || m.modelId || '')
        .toLowerCase()
        .replace(/^[^/]+\//, '')
        .replace(/:.*$/, '')
        .trim();
      if (seenNames.has(shortName)) continue;
      seenNames.add(shortName);
      uniqueForProv.push(m);
    }

    if (uniqueForProv.length <= 4) {
      picked.push(...uniqueForProv);
    } else {
      picked.push(
        uniqueForProv[0],
        uniqueForProv[1],
        uniqueForProv[Math.floor(uniqueForProv.length / 2)],
        uniqueForProv[uniqueForProv.length - 1],
      );
    }
  }

  const seen = new Set();
  const result = [];
  for (const item of picked) {
    const key = `${item.provider}:${item.modelId}`.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }

  return result
    .sort((a, b) => {
      const pr = providerRank(canonicalProvider(a)) - providerRank(canonicalProvider(b));
      if (pr !== 0) return pr;
      return (b.outputPer1MUsd ?? 0) - (a.outputPer1MUsd ?? 0);
    })
    .slice(0, 30);
}

function gpuTierRank(record) {
  const text = `${record.name || ''} ${record.modelId || ''}`;
  for (const pat of FEATURED_GPU_PATTERNS) {
    if (pat.regex.test(text)) return pat.rank;
  }
  return 99;
}

function selectFeaturedGpus(gpuRecords) {
  const valid = gpuRecords.filter(
    (r) => typeof r.gpuHourlyUsd === 'number' || typeof r.spotHourlyUsd === 'number',
  );

  const bestByKey = new Map();
  for (const r of valid) {
    const key = `${String(r.provider || '').toLowerCase()}|${String(r.name || r.modelId || '').toLowerCase()}|${r.vramGb ?? ''}`;
    const existing = bestByKey.get(key);
    const rPrice = r.gpuHourlyUsd ?? r.spotHourlyUsd ?? Number.POSITIVE_INFINITY;
    const ePrice = existing
      ? (existing.gpuHourlyUsd ?? existing.spotHourlyUsd ?? Number.POSITIVE_INFINITY)
      : Number.POSITIVE_INFINITY;
    if (!existing || rPrice < ePrice) {
      bestByKey.set(key, r);
    }
  }

  const deduped = [...bestByKey.values()];
  const featured = deduped.filter((r) => gpuTierRank(r) < 99);
  const list = featured.length >= 8 ? featured : deduped;

  return list
    .sort((a, b) => {
      const tr = gpuTierRank(a) - gpuTierRank(b);
      if (tr !== 0) return tr;
      return (a.gpuHourlyUsd ?? a.spotHourlyUsd ?? 999) - (b.gpuHourlyUsd ?? b.spotHourlyUsd ?? 999);
    })
    .slice(0, 25);
}

function renderReadme({ updatedAt, dateStr, llmRecords, gpuRecords }) {
  const featuredLlms = selectFeaturedLlms(llmRecords);
  const featuredGpus = selectFeaturedGpus(gpuRecords);

  const llmProvidersCount = new Set(
    llmRecords.map((r) => String(r.provider || '').toLowerCase()).filter(Boolean),
  ).size;
  const gpuProvidersCount = new Set(
    gpuRecords.map((r) => String(r.provider || '').toLowerCase()).filter(Boolean),
  ).size;

  const llmRows = featuredLlms.map((r) => {
    const modelName = escapeCell(r.name || r.modelId);
    const modelId = `\`${escapeCell(r.modelId)}\``;
    return `| ${escapeCell(canonicalProvider(r))} | ${modelName} | ${modelId} | ${formatUsdPer1M(r.inputPer1MUsd)} | ${formatUsdPer1M(r.outputPer1MUsd)} | ${formatUsdPer1M(r.cachedInputPer1MUsd)} | ${formatContext(r.contextLength)} | ${escapeCell(r.source)} |`;
  });

  const gpuRows = featuredGpus.map((r) => {
    const gpuName = escapeCell(r.name || r.modelId);
    const vram = typeof r.vramGb === 'number' && r.vramGb > 0 ? `${r.vramGb} GB` : '—';
    return `| ${gpuName} | ${escapeCell(r.provider)} | ${vram} | ${formatHourlyUsd(r.gpuHourlyUsd)} | ${formatHourlyUsd(r.spotHourlyUsd)} | ${escapeCell(r.source)} |`;
  });

  const llmTable =
    llmRows.length > 0
      ? [
          '| Provider | Model | Model ID | Input ($/1M) | Output ($/1M) | Cached ($/1M) | Context | Source |',
          '| :--- | :--- | :--- | ---: | ---: | ---: | ---: | :--- |',
          ...llmRows,
        ].join('\n')
      : '_No LLM pricing records returned in this run._';

  const gpuTable =
    gpuRows.length > 0
      ? [
          '| GPU | Provider | VRAM | On-Demand ($/hr) | Spot ($/hr) | Source |',
          '| :--- | :--- | ---: | ---: | ---: | :--- |',
          ...gpuRows,
        ].join('\n')
      : '_No Cloud GPU pricing records returned in this run._';

  return `# Live LLM API & Cloud GPU Pricing Index

[![Daily Pricing Update](https://github.com/h-autolab-aiventures/live-llm-gpu-pricing/actions/workflows/daily-update.yml/badge.svg)](https://github.com/h-autolab-aiventures/live-llm-gpu-pricing/actions/workflows/daily-update.yml)
[![Powered by Apify MCP](https://img.shields.io/badge/Powered%20by-Apify%20MCP-00C853)](${ACTOR_STORE_URL})

Daily auto-updated benchmark of **LLM API token pricing** (OpenRouter, LiteLLM across OpenAI, Anthropic, Google, DeepSeek, Mistral, Meta) and **Cloud GPU hourly rates** (RunPod, Vast.ai across H200, H100, A100, L40S, RTX 4090) — normalized to clean JSON and Markdown tables for AI FinOps, LLM routing, and capacity planning.

- **Last Updated (UTC):** \`${updatedAt}\`
- **Snapshot Date:** \`${dateStr}\`
- **Coverage:** **${llmRecords.length}** LLM models (${llmProvidersCount} providers) · **${gpuRecords.length}** Cloud GPU listings (${gpuProvidersCount} providers)
- **Raw JSON Feeds:** [\`data/latest.json\`](./data/latest.json) · [\`data/llm-pricing.json\`](./data/llm-pricing.json) · [\`data/gpu-pricing.json\`](./data/gpu-pricing.json)

---

## LLM API Pricing Table (Major Providers Snapshot)

> Updated \`${updatedAt}\` · Showing ${featuredLlms.length} flagship & cost-tier models across major providers. See [\`data/llm-pricing.json\`](./data/llm-pricing.json) for all **${llmRecords.length}** normalized LLM records.

${llmTable}

---

## Cloud GPU Hourly Pricing Table (H200, H100, A100, L40S, RTX 4090)

> Updated \`${updatedAt}\` · Showing ${featuredGpus.length} featured GPU configurations. See [\`data/gpu-pricing.json\`](./data/gpu-pricing.json) for all **${gpuRecords.length}** normalized GPU records.

${gpuTable}

---

## Query Live via Apify MCP or REST API (Custom Filters & Delta Alerts)

This repository runs daily at \`07:00 UTC\` using the **[LLM API & Cloud GPU Pricing Tracker (MCP)](${ACTOR_STORE_URL})** Actor on Apify.

If you need **real-time queries**, **custom provider/price/context filters**, or stateful **\`PRICE_DROP\` / \`PRICE_INCREASE\` / \`NEW_MODEL\` delta alerts** inside Claude Desktop, Cursor, n8n, or your LLM router:

### 1. Connect via Apify MCP (\`mcp.apify.com\`)

Add this to your MCP client config (\`claude_desktop_config.json\` or \`.cursor/mcp.json\`):

\`\`\`json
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
\`\`\`

### 2. Filter & Track \`PRICE_DROP\` / \`NEW_MODEL\` Deltas via cURL

\`\`\`bash
curl -s -X POST "https://api.apify.com/v2/acts/${ACTOR_ID}/run-sync-get-dataset-items?timeout=120" \\
  -H "Authorization: Bearer $APIFY_TOKEN" \\
  -H "Content-Type: application/json" \\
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
\`\`\`

Each returned item includes \`deltaStatus\` (\`NEW_MODEL\`, \`PRICE_DROP\`, \`PRICE_INCREASE\`, \`UNCHANGED\`) and \`priceDeltaPct\` when \`deltaStoreKey\` is supplied.

---

## JSON Schema Reference

- \`data/latest.json\` — Combined LLM + GPU normalized records with metadata
- \`data/llm-pricing.json\` — Normalized LLM API records (\`provider\`, \`modelId\`, \`inputPer1MUsd\`, \`outputPer1MUsd\`, \`cachedInputPer1MUsd\`, \`contextLength\`, \`source\`)
- \`data/gpu-pricing.json\` — Normalized Cloud GPU records (\`provider\`, \`modelId\`, \`name\`, \`gpuHourlyUsd\`, \`spotHourlyUsd\`, \`vramGb\`, \`source\`)

Maintained automatically by [h-autolab-aiventures](https://github.com/h-autolab-aiventures) · Powered by [Apify](${ACTOR_STORE_URL}).
`;
}

async function callActor(token, inputPayload) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(inputPayload),
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    throw new Error(`Apify API error HTTP ${res.status}: ${bodyText.slice(0, 400)}`);
  }

  const items = await res.json();
  if (!Array.isArray(items)) {
    throw new Error('Apify Actor returned non-array dataset.');
  }
  return items;
}

async function main() {
  const token = process.env.APIFY_TOKEN?.trim();
  if (!token) {
    throw new Error('Missing APIFY_TOKEN environment variable.');
  }

  console.log(`Fetching broad LLM + GPU pricing from Apify Actor ${ACTOR_ID}...`);
  const broadItems = await callActor(token, {
    includeLlm: true,
    includeGpu: true,
    maxRecords: 300,
  });

  console.log('Fetching flagship provider LLM pricing (OpenAI, Anthropic, Google, DeepSeek, Mistral, Meta)...');
  const majorItems = await callActor(token, {
    includeLlm: true,
    includeGpu: false,
    providers: ['openai', 'anthropic', 'google', 'deepseek', 'mistral', 'meta-llama'],
    maxRecords: 1000,
  });

  console.log('Fetching frontier OpenAI & Anthropic tiers...');
  const frontierItems = await callActor(token, {
    includeLlm: true,
    includeGpu: false,
    providers: ['anthropic', 'openai'],
    maxRecords: 300,
  });

  const mergedMap = new Map();
  for (const item of [...frontierItems, ...majorItems, ...broadItems]) {
    const key = `${item.category || ''}::${String(item.modelId || '').toLowerCase()}::${String(item.provider || '').toLowerCase()}`;
    if (!mergedMap.has(key)) {
      mergedMap.set(key, item);
    }
  }

  const items = [...mergedMap.values()];
  if (items.length === 0) {
    throw new Error('Apify Actor returned empty dataset.');
  }

  const llmRecords = items.filter((r) => r.category === 'llm');
  const gpuRecords = items.filter((r) => r.category === 'gpu');
  const updatedAt = new Date().toISOString();
  const dateStr = updatedAt.slice(0, 10);

  await mkdir(DATA_DIR, { recursive: true });

  await writeFile(
    path.join(DATA_DIR, 'latest.json'),
    JSON.stringify(
      {
        updatedAt,
        date: dateStr,
        sourceActor: ACTOR_ID,
        actorUrl: ACTOR_STORE_URL,
        counts: {
          total: items.length,
          llm: llmRecords.length,
          gpu: gpuRecords.length,
        },
        records: items,
      },
      null,
      2,
    ) + '\n',
    'utf8',
  );

  await writeFile(
    path.join(DATA_DIR, 'llm-pricing.json'),
    JSON.stringify(
      {
        updatedAt,
        date: dateStr,
        sourceActor: ACTOR_ID,
        count: llmRecords.length,
        records: llmRecords,
      },
      null,
      2,
    ) + '\n',
    'utf8',
  );

  await writeFile(
    path.join(DATA_DIR, 'gpu-pricing.json'),
    JSON.stringify(
      {
        updatedAt,
        date: dateStr,
        sourceActor: ACTOR_ID,
        count: gpuRecords.length,
        records: gpuRecords,
      },
      null,
      2,
    ) + '\n',
    'utf8',
  );

  const readme = renderReadme({ updatedAt, dateStr, llmRecords, gpuRecords });
  await writeFile(path.join(ROOT_DIR, 'README.md'), readme, 'utf8');

  console.log(
    `Updated successfully: total=${items.length}, llm=${llmRecords.length}, gpu=${gpuRecords.length} at ${updatedAt}`,
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
