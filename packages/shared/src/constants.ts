import type { EntityType } from "./types.js";

export const ENTITY_COLORS: Record<EntityType, string> = {
  player: "#4f46e5",       // indigo
  game: "#16a34a",         // green
  platform: "#0891b2",     // cyan
  issue_category: "#ea580c", // orange
  ticket: "#dc2626",       // red
  resolution: "#7c3aed",   // purple
  patch: "#be185d",        // pink
};

export const TRAVERSAL_COLOR = "#f59e0b"; // gold

export const GAME_TITLES = [
  "Neon Racers",
  "Dungeon Realms",
  "StarForge Online",
  "Shadow Tactics",
  "Pixel Warriors",
  "AeroStrike",
] as const;

export const PLATFORM_NAMES = [
  "PC",
  "PS5",
  "Xbox Series X",
  "Nintendo Switch",
  "Mobile",
] as const;

export const ISSUE_CATEGORY_NAMES = [
  "Crash",
  "Lag",
  "Matchmaking",
  "Billing",
  "Account Access",
  "Gameplay Bug",
  "Audio",
  "Visual Glitch",
] as const;

export const SEVERITY_LEVELS = ["low", "medium", "high", "critical"] as const;
export const STATUS_VALUES = ["open", "in_progress", "resolved", "closed"] as const;
