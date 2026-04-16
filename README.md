# GameDesk Intelligence — GraphRAG Agent Demo

A full-stack demo showing how **Google Cloud Spanner Graph** and **Gemini** combine to power
an intelligent support-desk assistant. The agent traverses a knowledge graph of players,
games, tickets, and patches using GQL, blends in vector-similarity search for semantic
queries, and streams answers back to an interactive graph UI in real time.

## Architecture

```
Browser (React + vis-network)
  │  SSE stream
  ▼
Hono API server
  │  function-calling loop
  ▼
Gemini 2.5 Flash  ──►  Spanner Graph (GQL)
                   ──►  Spanner Vector Search (cosine distance)
```

**Three layers:**

| Layer | Package | Tech |
|-------|---------|------|
| Frontend | `packages/web` | React 19, vis-network, Tailwind CSS, Vite |
| Backend | `packages/server` | Hono, Gemini 2.5 Flash (Vertex AI), SSE streaming |
| Data | Cloud Spanner | Property graph (GQL), vector embeddings (768-d) |
| Shared | `packages/shared` | TypeScript types and constants |

## Knowledge Graph

7 node types connected by 10 edge types:

- **Players** — username, region, account tier (free / premium / VIP)
- **Games** — Neon Racers, Dungeon Realms, StarForge Online, Shadow Tactics, Pixel Warriors, AeroStrike
- **Platforms** — PC, PS5, Xbox Series X, Nintendo Switch, Mobile
- **Issue Categories** — Crash, Lag, Matchmaking, Billing, Account Access, Gameplay Bug, Audio, Visual Glitch
- **Tickets** — severity, status, sentiment, description + vector embedding
- **Resolutions** — type, description, success rate
- **Patches** — version, changelog, linked to games and issue categories

Junction tables (GamePlatforms, PlayerGames, PatchFixes) handle many-to-many
relationships. FK-based edges from the Tickets table create direct traversal paths
between tickets and their related entities.

## Agent Tools

The Gemini agent has five tools available via function calling:

| Tool | Purpose |
|------|---------|
| `query_graph` | Run predefined GQL queries (tickets by game, VIP open tickets, cross-game issues, etc.) |
| `search_similar_tickets` | Semantic vector search over ticket descriptions |
| `get_entity_details` | Fetch a specific entity by ID |
| `aggregate_stats` | Counts, resolution rates, average response times with filters |
| `resolution_effectiveness` | Compare resolution success rates by category |

The agent chains multiple tools per question when needed (e.g., vector search to find
similar tickets, then graph query to trace their relationships).

## Prerequisites

- **Node.js** >= 20
- **Google Cloud project** with Spanner and Vertex AI APIs enabled
- **GCP authentication** — `gcloud auth application-default login`
- A Spanner instance (any region; `us-central1` works well)

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your GCP project, Spanner instance, and region

# 3. Create tables, indexes, and property graph
npm run setup-schema

# 4. Generate synthetic data (200 players, 500 tickets, 6 games, 5 platforms)
npm run seed

# 5. Backfill vector embeddings for all ticket descriptions
npm run backfill-embeddings
```

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `SPANNER_PROJECT_ID` | GCP project ID | — |
| `SPANNER_INSTANCE_ID` | Spanner instance name | — |
| `SPANNER_DATABASE_ID` | Database name | `gamedesk` |
| `GCP_LOCATION` | Region for Vertex AI | `us-central1` |
| `PORT` | Server port | `3001` |

## Running

Start both services from the repo root:

```bash
# Terminal 1 — API server (port 3001)
npm run dev:server

# Terminal 2 — Frontend dev server (port 5173)
npm run dev:web
```

Open **http://localhost:5173** in your browser.

## Demo Scenarios

Try these queries in the chat panel to see the agent traverse the graph:

| Query | What it demonstrates |
|-------|---------------------|
| "What's causing crashes in Neon Racers on Xbox?" | Graph traversal across game → platform → tickets → categories |
| "Show me open tickets from VIP players" | VIP player filtering with account-tier traversal |
| "How effective are our resolutions for lag issues?" | Resolution effectiveness comparison with success rates |
| "Find tickets similar to 'game freezes during matchmaking'" | Vector search + graph context chaining |
| "Are there matchmaking issues across multiple games?" | Cross-game pattern detection |

## UI Features

- **Interactive graph** — click any node to suggest a related question
- **Path highlighting** — gold highlights show which nodes the agent traversed
- **Streaming responses** — SSE delivers thinking → tool calls → answer in real time
- **Entity coloring** — consistent colors across graph nodes and chat mentions
- **Sidebar filters** — filter by game, platform, severity, or status
- **Live stats** — critical ticket count, resolution rate, avg response time

## Testing

Integration tests run against a real Spanner instance (no mocks):

```bash
cd packages/server
npm test
```

Test suites:

| Suite | Tests | Coverage |
|-------|-------|----------|
| `graph-queries.test.ts` | 11 | All GQL query functions |
| `vector-search.test.ts` | 4 | Semantic search, distance sorting, metadata |
| `agent-e2e.test.ts` | 6 | Full agent loop, tool selection, event streaming |

## Project Structure

```
├── packages/
│   ├── server/
│   │   └── src/
│   │       ├── agent/          # Gemini orchestrator, tools, tool handlers
│   │       ├── db/             # Spanner client, schema DDL, graph queries, vector search
│   │       ├── routes/         # /api/chat (SSE), /api/graph, /api/stats
│   │       └── __tests__/      # Integration tests (vitest)
│   ├── web/
│   │   └── src/
│   │       ├── components/     # Layout, GraphPanel, ChatPanel, Sidebar
│   │       └── hooks/          # useChat, useGraphData, useFilters
│   └── shared/
│       └── src/                # Types, constants, entity colors
├── scripts/                    # setup-schema, seed, backfill-embeddings
└── docs/                       # Presentation slides (.pptx)
```

## Build

```bash
npm run build
```

Builds all packages in dependency order: shared → server → web.
