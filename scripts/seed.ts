import { Spanner } from "@google-cloud/spanner";
import { randomUUID } from "node:crypto";
import {
  GAME_TITLES,
  PLATFORM_NAMES,
  ISSUE_CATEGORY_NAMES,
} from "../packages/shared/src/constants.js";

const projectId = process.env.SPANNER_PROJECT_ID!;
const instanceId = process.env.SPANNER_INSTANCE_ID!;
const databaseId = process.env.SPANNER_DATABASE_ID!;

const spanner = new Spanner({ projectId });
const database = spanner.instance(instanceId).database(databaseId);

// ── ID maps (stable UUIDs for cross-referencing) ──

const gameIds = Object.fromEntries(
  GAME_TITLES.map((title) => [title, randomUUID()])
);

const platformIds = Object.fromEntries(
  PLATFORM_NAMES.map((name) => [name, randomUUID()])
);

const categoryIds = Object.fromEntries(
  ISSUE_CATEGORY_NAMES.map((name) => [name, randomUUID()])
);

// ── Fixed data generators ──

function buildGames() {
  const genres = ["Racing", "RPG", "MMORPG", "Strategy", "Platformer", "FPS"] as const;
  return GAME_TITLES.map((title, i) => ({
    game_id: gameIds[title],
    title,
    genre: genres[i],
    release_date: `2024-0${i + 1}-15`,
    version: `${i + 1}.0.0`,
  }));
}

function buildPlatforms() {
  return PLATFORM_NAMES.map((name) => ({
    platform_id: platformIds[name],
    name,
  }));
}

function buildCategories() {
  const descriptions: Record<string, string> = {
    Crash: "Game crashes or freezes unexpectedly",
    Lag: "High latency, rubber-banding, or frame drops",
    Matchmaking: "Issues finding or joining multiplayer matches",
    Billing: "Payment, subscription, or refund issues",
    "Account Access": "Login failures, password resets, account locks",
    "Gameplay Bug": "In-game mechanics not working as intended",
    Audio: "Missing, distorted, or looping audio",
    "Visual Glitch": "Texture errors, flickering, or rendering issues",
  };
  return ISSUE_CATEGORY_NAMES.map((name) => ({
    category_id: categoryIds[name],
    name,
    description: descriptions[name],
  }));
}

function buildGamePlatforms() {
  const rows: Array<{ game_id: string; platform_id: string }> = [];
  for (const title of GAME_TITLES) {
    for (const plat of PLATFORM_NAMES) {
      // every game on PC + 3 random consoles
      if (plat === "PC" || Math.random() > 0.3) {
        rows.push({ game_id: gameIds[title], platform_id: platformIds[plat] });
      }
    }
  }
  return rows;
}

// ── Resolutions ──

const resolutions = [
  { type: "workaround", description: "Clear cache and restart the game", success_rate: Spanner.float(0.45) },
  { type: "workaround", description: "Reinstall the game client", success_rate: Spanner.float(0.52) },
  { type: "workaround", description: "Lower graphics settings to medium", success_rate: Spanner.float(0.60) },
  { type: "fix", description: "Server region reassignment", success_rate: Spanner.float(0.89) },
  { type: "fix", description: "Account data resync from backup", success_rate: Spanner.float(0.78) },
  { type: "fix", description: "Patch applied — issue resolved in next update", success_rate: Spanner.float(0.92) },
  { type: "refund", description: "Full refund processed for billing error", success_rate: Spanner.float(0.95) },
  { type: "refund", description: "Partial refund for service disruption", success_rate: Spanner.float(0.88) },
  { type: "escalation", description: "Escalated to engineering team for investigation", success_rate: Spanner.float(0.40) },
  { type: "escalation", description: "Escalated to platform partner (Sony/Microsoft)", success_rate: Spanner.float(0.35) },
  { type: "fix", description: "Matchmaking queue reset for affected region", success_rate: Spanner.float(0.82) },
  { type: "workaround", description: "Disable cross-play as temporary fix", success_rate: Spanner.float(0.55) },
  { type: "fix", description: "Audio driver compatibility patch applied", success_rate: Spanner.float(0.75) },
  { type: "fix", description: "Texture streaming hotfix deployed", success_rate: Spanner.float(0.85) },
  { type: "workaround", description: "Switch to wired connection", success_rate: Spanner.float(0.50) },
].map((r) => ({ resolution_id: randomUUID(), ...r }));

const resolutionIdsByType: Record<string, string[]> = {};
for (const r of resolutions) {
  (resolutionIdsByType[r.type] ??= []).push(r.resolution_id);
}

// ── Patches (with baked-in patterns) ──

function buildPatches() {
  return [
    // Neon Racers — v1.4.0 causes crash spike on Xbox (Scenario 1)
    { patch_id: randomUUID(), game_id: gameIds["Neon Racers"], version: "1.1.0", release_date: "2024-02-01", changelog: "Initial stability improvements" },
    { patch_id: randomUUID(), game_id: gameIds["Neon Racers"], version: "1.2.0", release_date: "2024-03-15", changelog: "Fixed visual glitches on PC" },
    { patch_id: randomUUID(), game_id: gameIds["Neon Racers"], version: "1.3.0", release_date: "2024-05-01", changelog: "Audio engine overhaul" },
    { patch_id: randomUUID(), game_id: gameIds["Neon Racers"], version: "1.4.0", release_date: "2026-04-08", changelog: "New track DLC — introduced Xbox rendering regression" },

    // Dungeon Realms — v3.2 fixes lag + matchmaking (Scenario 2)
    { patch_id: randomUUID(), game_id: gameIds["Dungeon Realms"], version: "3.0.0", release_date: "2024-06-01", changelog: "Major expansion release" },
    { patch_id: randomUUID(), game_id: gameIds["Dungeon Realms"], version: "3.1.0", release_date: "2024-09-01", changelog: "Balance adjustments and bug fixes" },
    { patch_id: randomUUID(), game_id: gameIds["Dungeon Realms"], version: "3.2.0", release_date: "2026-03-20", changelog: "Fixed lag spikes and matchmaking timeout issues" },

    // StarForge, Pixel Warriors, AeroStrike — patches that DON'T fix matchmaking on PS5 (Scenario 3)
    { patch_id: randomUUID(), game_id: gameIds["StarForge Online"], version: "2.1.0", release_date: "2024-04-01", changelog: "Server infrastructure upgrade" },
    { patch_id: randomUUID(), game_id: gameIds["StarForge Online"], version: "2.2.0", release_date: "2025-11-01", changelog: "New game mode and visual improvements" },
    { patch_id: randomUUID(), game_id: gameIds["Pixel Warriors"], version: "1.5.0", release_date: "2024-07-01", changelog: "Co-op mode launch" },
    { patch_id: randomUUID(), game_id: gameIds["Pixel Warriors"], version: "1.6.0", release_date: "2025-12-01", changelog: "Seasonal event content" },
    { patch_id: randomUUID(), game_id: gameIds["AeroStrike"], version: "4.0.0", release_date: "2024-08-01", changelog: "Next-gen graphics engine" },
    { patch_id: randomUUID(), game_id: gameIds["AeroStrike"], version: "4.1.0", release_date: "2026-01-15", changelog: "Performance optimizations for Mobile" },

    // Shadow Tactics
    { patch_id: randomUUID(), game_id: gameIds["Shadow Tactics"], version: "2.0.0", release_date: "2024-05-15", changelog: "New campaign chapter" },
    { patch_id: randomUUID(), game_id: gameIds["Shadow Tactics"], version: "2.1.0", release_date: "2025-10-01", changelog: "AI pathfinding improvements" },
    { patch_id: randomUUID(), game_id: gameIds["Shadow Tactics"], version: "2.2.0", release_date: "2026-02-01", changelog: "Fixed crash on level transitions" },
  ];
}

// ── PatchFixes (which patches fix which categories) ──

function buildPatchFixes(patches: ReturnType<typeof buildPatches>) {
  const fixes: Array<{ patch_id: string; category_id: string }> = [];
  const byVersion = new Map(patches.map((p) => [`${p.game_id}:${p.version}`, p.patch_id]));

  // Dungeon Realms v3.2 fixes Lag and Matchmaking (Scenario 2)
  const dr32 = byVersion.get(`${gameIds["Dungeon Realms"]}:3.2.0`)!;
  fixes.push({ patch_id: dr32, category_id: categoryIds["Lag"] });
  fixes.push({ patch_id: dr32, category_id: categoryIds["Matchmaking"] });

  // Shadow Tactics v2.2 fixes Crash
  const st22 = byVersion.get(`${gameIds["Shadow Tactics"]}:2.2.0`)!;
  fixes.push({ patch_id: st22, category_id: categoryIds["Crash"] });

  // Neon Racers v1.2 fixes Visual Glitch
  const nr12 = byVersion.get(`${gameIds["Neon Racers"]}:1.2.0`)!;
  fixes.push({ patch_id: nr12, category_id: categoryIds["Visual Glitch"] });

  // Neon Racers v1.3 fixes Audio
  const nr13 = byVersion.get(`${gameIds["Neon Racers"]}:1.3.0`)!;
  fixes.push({ patch_id: nr13, category_id: categoryIds["Audio"] });

  return fixes;
}

// ── Players ──

function buildPlayers(count: number) {
  const adjectives = ["Shadow", "Neon", "Cosmic", "Iron", "Crystal", "Dark", "Swift", "Blazing", "Frost", "Thunder"];
  const nouns = ["Wolf", "Dragon", "Hawk", "Knight", "Viper", "Phoenix", "Titan", "Ghost", "Storm", "Blade"];
  const regions = ["NA", "EU", "APAC", "LATAM"] as const;
  const tiers = ["free", "premium", "VIP"] as const;

  const players: Array<{
    player_id: string; username: string; email: string;
    region: string; account_tier: string; created_at: string;
  }> = [];

  for (let i = 0; i < count; i++) {
    const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    const num = Math.floor(Math.random() * 9999);
    const username = `${adj}${noun}${num}`;
    // Weight tiers: 70% free, 20% premium, 10% VIP
    const tierRoll = Math.random();
    const tier = tierRoll < 0.7 ? tiers[0] : tierRoll < 0.9 ? tiers[1] : tiers[2];

    players.push({
      player_id: randomUUID(),
      username,
      email: `${username.toLowerCase()}@example.com`,
      region: regions[Math.floor(Math.random() * regions.length)],
      account_tier: tier,
      created_at: new Date(Date.now() - Math.random() * 365 * 24 * 3600 * 1000).toISOString(),
    });
  }
  return players;
}

// ── Tickets (with baked-in patterns) ──

function buildTickets(
  players: ReturnType<typeof buildPlayers>,
  count: number,
) {
  const ticketTemplates: Record<string, string[]> = {
    Crash: [
      "Game crashes on startup after latest update",
      "Random crash during multiplayer match",
      "Crash to desktop when loading save file",
      "Application freezes and becomes unresponsive",
    ],
    Lag: [
      "Severe rubber-banding in online matches",
      "Frame drops to single digits in busy areas",
      "Input delay makes the game unplayable",
      "Server connection unstable, constant disconnects",
    ],
    Matchmaking: [
      "Cannot find any matches, stuck in queue for 10+ minutes",
      "Matchmaking timeout error after waiting",
      "Getting matched with players in wrong region",
      "Party members getting split into different matches",
    ],
    Billing: [
      "Charged twice for season pass",
      "Refund not processed after 30 days",
      "In-game currency not received after purchase",
    ],
    "Account Access": [
      "Cannot log in — password reset not working",
      "Account locked after false positive security flag",
      "Two-factor authentication codes not arriving",
    ],
    "Gameplay Bug": [
      "Quest objective marker pointing to wrong location",
      "Character stuck in geometry and cannot move",
      "Inventory items disappearing after fast travel",
    ],
    Audio: [
      "All sound cuts out after 20 minutes of gameplay",
      "Music loops endlessly on menu screen",
      "Voice chat distorted and echoing",
    ],
    "Visual Glitch": [
      "Textures flickering on character models",
      "Screen tearing despite v-sync enabled",
      "UI elements overlapping and unreadable",
    ],
  };

  const sevWeights = { low: 0.2, medium: 0.35, high: 0.3, critical: 0.15 };
  const statusWeights = { open: 0.3, in_progress: 0.2, resolved: 0.35, closed: 0.15 };

  function weightedPick<T extends string>(weights: Record<T, number>): T {
    const r = Math.random();
    let sum = 0;
    for (const [k, w] of Object.entries(weights) as Array<[T, number]>) {
      sum += w;
      if (r < sum) return k;
    }
    return Object.keys(weights)[0] as T;
  }

  const tickets: Array<{
    ticket_id: string; player_id: string; game_id: string;
    platform_id: string; category_id: string; resolution_id: string | null;
    title: string; description: string; severity: string; status: string;
    sentiment_score: number; created_at: string; resolved_at: string | null;
  }> = [];

  const gameTitles = Object.keys(gameIds);
  const platNames = Object.keys(platformIds);

  // ── Baked-in: 40 crash tickets for Neon Racers on Xbox after v1.4.0 (Scenario 1) ──
  for (let i = 0; i < 40; i++) {
    const player = players[Math.floor(Math.random() * players.length)];
    const daysAgo = Math.floor(Math.random() * 7); // last 7 days
    tickets.push({
      ticket_id: randomUUID(),
      player_id: player.player_id,
      game_id: gameIds["Neon Racers"],
      platform_id: platformIds["Xbox Series X"],
      category_id: categoryIds["Crash"],
      resolution_id: null,
      title: ticketTemplates["Crash"][Math.floor(Math.random() * ticketTemplates["Crash"].length)],
      description: `Since the v1.4.0 update, the game crashes ${["on startup", "during races", "when loading new tracks", "randomly"][i % 4]}. Xbox Series X. This started after the DLC update.`,
      severity: i < 10 ? "critical" : "high",
      status: "open",
      sentiment_score: Spanner.float(-0.7 - Math.random() * 0.3),
      created_at: new Date(Date.now() - daysAgo * 24 * 3600 * 1000).toISOString(),
      resolved_at: null,
    });
  }

  // ── Baked-in: 84 lag/matchmaking tickets for Dungeon Realms resolved by v3.2 (Scenario 2) ──
  for (let i = 0; i < 84; i++) {
    const player = players[Math.floor(Math.random() * players.length)];
    const cat = i < 50 ? "Lag" : "Matchmaking";
    const resId = resolutions.find((r) => r.description === "Server region reassignment")!.resolution_id;
    tickets.push({
      ticket_id: randomUUID(),
      player_id: player.player_id,
      game_id: gameIds["Dungeon Realms"],
      platform_id: platformIds[platNames[Math.floor(Math.random() * platNames.length)]],
      category_id: categoryIds[cat],
      resolution_id: resId,
      title: ticketTemplates[cat][Math.floor(Math.random() * ticketTemplates[cat].length)],
      description: `Experiencing ${cat.toLowerCase()} issues in Dungeon Realms. Resolved after patch 3.2.`,
      severity: weightedPick(sevWeights),
      status: "resolved",
      sentiment_score: Spanner.float(0.2 + Math.random() * 0.5),
      created_at: new Date(Date.now() - (30 + Math.random() * 60) * 24 * 3600 * 1000).toISOString(),
      resolved_at: new Date(Date.now() - Math.random() * 25 * 24 * 3600 * 1000).toISOString(),
    });
  }

  // ── Baked-in: 30 matchmaking tickets across 3 games on PS5 (Scenario 3) ──
  const crossGameTargets = ["StarForge Online", "Pixel Warriors", "AeroStrike"];
  for (let i = 0; i < 30; i++) {
    const player = players[Math.floor(Math.random() * players.length)];
    const game = crossGameTargets[i % 3];
    tickets.push({
      ticket_id: randomUUID(),
      player_id: player.player_id,
      game_id: gameIds[game],
      platform_id: platformIds["PS5"],
      category_id: categoryIds["Matchmaking"],
      resolution_id: null,
      title: "Matchmaking timeout error after waiting",
      description: `Cannot find matches in ${game} on PS5. Queue times exceed 10 minutes. Possible platform-level issue.`,
      severity: "high",
      status: "open",
      sentiment_score: Spanner.float(-0.5 - Math.random() * 0.3),
      created_at: new Date(Date.now() - Math.random() * 14 * 24 * 3600 * 1000).toISOString(),
      resolved_at: null,
    });
  }

  // ── Baked-in: VIP players with open critical tickets (Scenario 5) ──
  const vipPlayers = players.filter((p) => p.account_tier === "VIP").slice(0, 8);
  for (const vip of vipPlayers) {
    const cat = ISSUE_CATEGORY_NAMES[Math.floor(Math.random() * ISSUE_CATEGORY_NAMES.length)];
    const game = gameTitles[Math.floor(Math.random() * gameTitles.length)];
    tickets.push({
      ticket_id: randomUUID(),
      player_id: vip.player_id,
      game_id: gameIds[game],
      platform_id: platformIds[platNames[Math.floor(Math.random() * platNames.length)]],
      category_id: categoryIds[cat],
      resolution_id: null,
      title: ticketTemplates[cat][0],
      description: `VIP player reporting ${cat.toLowerCase()} issue. Priority support requested.`,
      severity: "critical",
      status: "open",
      sentiment_score: Spanner.float(-0.8),
      created_at: new Date(Date.now() - Math.random() * 5 * 24 * 3600 * 1000).toISOString(),
      resolved_at: null,
    });
  }

  // ── Fill remaining tickets randomly ──
  const remaining = count - tickets.length;
  for (let i = 0; i < remaining; i++) {
    const player = players[Math.floor(Math.random() * players.length)];
    const cat = ISSUE_CATEGORY_NAMES[Math.floor(Math.random() * ISSUE_CATEGORY_NAMES.length)];
    const game = gameTitles[Math.floor(Math.random() * gameTitles.length)];
    const sev = weightedPick(sevWeights);
    const status = weightedPick(statusWeights);
    const resolved = status === "resolved" || status === "closed";

    tickets.push({
      ticket_id: randomUUID(),
      player_id: player.player_id,
      game_id: gameIds[game],
      platform_id: platformIds[platNames[Math.floor(Math.random() * platNames.length)]],
      category_id: categoryIds[cat],
      resolution_id: resolved
        ? resolutions[Math.floor(Math.random() * resolutions.length)].resolution_id
        : null,
      title: ticketTemplates[cat][Math.floor(Math.random() * ticketTemplates[cat].length)],
      description: `Player reporting ${cat.toLowerCase()} issue in ${game}.`,
      severity: sev,
      status,
      sentiment_score: Spanner.float(resolved ? Math.random() * 0.8 : -Math.random() * 0.8),
      created_at: new Date(Date.now() - Math.random() * 90 * 24 * 3600 * 1000).toISOString(),
      resolved_at: resolved
        ? new Date(Date.now() - Math.random() * 30 * 24 * 3600 * 1000).toISOString()
        : null,
    });
  }

  return tickets;
}

// ── PlayerGames (link players to games they filed tickets for + random) ──

function buildPlayerGames(
  players: ReturnType<typeof buildPlayers>,
  tickets: ReturnType<typeof buildTickets>,
) {
  const seen = new Set<string>();
  const rows: Array<{
    player_id: string; game_id: string;
    hours_played: number; last_played: string;
  }> = [];

  // From tickets — each player plays the game they reported on
  for (const t of tickets) {
    const key = `${t.player_id}:${t.game_id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({
      player_id: t.player_id,
      game_id: t.game_id,
      hours_played: Spanner.float(Math.floor(10 + Math.random() * 500)),
      last_played: t.created_at,
    });
  }

  // Random additional games per player
  for (const p of players) {
    const extraGames = Math.floor(Math.random() * 3);
    for (let i = 0; i < extraGames; i++) {
      const game = GAME_TITLES[Math.floor(Math.random() * GAME_TITLES.length)];
      const key = `${p.player_id}:${gameIds[game]}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push({
        player_id: p.player_id,
        game_id: gameIds[game],
        hours_played: Spanner.float(Math.floor(Math.random() * 200)),
        last_played: new Date(Date.now() - Math.random() * 90 * 24 * 3600 * 1000).toISOString(),
      });
    }
  }

  return rows;
}

// ── Batch insert helper ──

async function batchInsert(table: string, rows: Record<string, unknown>[]) {
  const BATCH_SIZE = 50;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    await database.table(table).insert(batch);
    console.log(`  ${table}: inserted ${Math.min(i + BATCH_SIZE, rows.length)}/${rows.length}`);
  }
}

// ── Main ──

async function main() {
  console.log("Generating synthetic data...\n");

  const games = buildGames();
  const platforms = buildPlatforms();
  const categories = buildCategories();
  const gamePlatforms = buildGamePlatforms();
  const patches = buildPatches();
  const patchFixes = buildPatchFixes(patches);
  const players = buildPlayers(200);
  const tickets = buildTickets(players, 500);
  const playerGames = buildPlayerGames(players, tickets);

  console.log(`Games: ${games.length}`);
  console.log(`Platforms: ${platforms.length}`);
  console.log(`Categories: ${categories.length}`);
  console.log(`Resolutions: ${resolutions.length}`);
  console.log(`Patches: ${patches.length}`);
  console.log(`PatchFixes: ${patchFixes.length}`);
  console.log(`Players: ${players.length}`);
  console.log(`Tickets: ${tickets.length}`);
  console.log(`PlayerGames: ${playerGames.length}`);
  console.log(`GamePlatforms: ${gamePlatforms.length}`);
  console.log("\nInserting into Spanner...\n");

  // Insert in dependency order
  await batchInsert("Games", games);
  await batchInsert("Platforms", platforms);
  await batchInsert("IssueCategories", categories);
  await batchInsert("Resolutions", resolutions);
  await batchInsert("Patches", patches);
  await batchInsert("Players", players);
  await batchInsert("GamePlatforms", gamePlatforms);
  await batchInsert("PatchFixes", patchFixes);
  await batchInsert("Tickets", tickets);
  await batchInsert("PlayerGames", playerGames);

  console.log("\nSeed complete!");
  await database.close();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
