// ── Node entities ──

export interface Player {
  player_id: string;
  username: string;
  email: string;
  region: "NA" | "EU" | "APAC" | "LATAM";
  account_tier: "free" | "premium" | "VIP";
  created_at: string;
}

export interface Game {
  game_id: string;
  title: string;
  genre: "RPG" | "Racing" | "FPS" | "Strategy" | "Platformer" | "MMORPG";
  release_date: string;
  version: string;
}

export interface Platform {
  platform_id: string;
  name: "PC" | "PS5" | "Xbox Series X" | "Nintendo Switch" | "Mobile";
}

export interface IssueCategory {
  category_id: string;
  name: string;
  description: string;
}

export interface Ticket {
  ticket_id: string;
  player_id: string;
  game_id: string;
  platform_id: string;
  category_id: string;
  resolution_id: string | null;
  title: string;
  description: string;
  severity: "low" | "medium" | "high" | "critical";
  status: "open" | "in_progress" | "resolved" | "closed";
  sentiment_score: number;
  created_at: string;
  resolved_at: string | null;
}

export interface Resolution {
  resolution_id: string;
  type: "workaround" | "fix" | "refund" | "escalation";
  description: string;
  success_rate: number;
}

export interface Patch {
  patch_id: string;
  game_id: string;
  version: string;
  release_date: string;
  changelog: string;
}

// ── Edge / junction types ──

export interface PlayerGame {
  player_id: string;
  game_id: string;
  hours_played: number;
  last_played: string;
}

export interface GamePlatform {
  game_id: string;
  platform_id: string;
}

export interface PatchFix {
  patch_id: string;
  category_id: string;
}

// ── Graph visualization types ──

export interface GraphNode {
  id: string;
  label: string;
  group: EntityType;
  title?: string; // tooltip
}

export interface GraphEdge {
  from: string;
  to: string;
  label?: string;
  color?: string;
}

export type EntityType =
  | "player"
  | "game"
  | "platform"
  | "issue_category"
  | "ticket"
  | "resolution"
  | "patch";

// ── Chat / SSE message types ──

export interface ChatRequest {
  message: string;
}

export interface ChatEvent {
  type: "thinking" | "tool_call" | "tool_result" | "text" | "graph_path" | "done" | "error";
  data: string;
}

export interface ToolCallEvent {
  tool: string;
  args: Record<string, unknown>;
}

export interface GraphPathEvent {
  nodeIds: string[];
  edgePairs: Array<{ from: string; to: string }>;
}

// ── Stats types ──

export interface DashboardStats {
  total_tickets: number;
  critical_tickets: number;
  resolution_rate: number;
  avg_response_hours: number;
}

// ── Filter types ──

export interface Filters {
  gameId: string | null;
  platformId: string | null;
  severity: string | null;
  status: string | null;
}
