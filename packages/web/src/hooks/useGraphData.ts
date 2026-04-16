import { useEffect, useState } from "react";
import type { GraphNode, GraphEdge } from "@gamedesk/shared";
import { ENTITY_COLORS } from "@gamedesk/shared";

interface RawGraphData {
  games: Array<{ game_id: string; title: string }>;
  platforms: Array<{ platform_id: string; name: string }>;
  categories: Array<{ category_id: string; name: string }>;
  patches: Array<{ patch_id: string; version: string; game_id: string }>;
  gamePlatforms: Array<{ game_id: string; platform_id: string }>;
  patchFixes: Array<{ patch_id: string; category_id: string }>;
}

export function useGraphData() {
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [edges, setEdges] = useState<GraphEdge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/graph")
      .then((r) => r.json())
      .then((data: RawGraphData) => {
        const n: GraphNode[] = [];
        const e: GraphEdge[] = [];

        // Games
        for (const g of data.games) {
          n.push({ id: g.game_id, label: g.title, group: "game", title: `Game: ${g.title}` });
        }
        // Platforms
        for (const p of data.platforms) {
          n.push({ id: p.platform_id, label: p.name, group: "platform", title: `Platform: ${p.name}` });
        }
        // Categories
        for (const c of data.categories) {
          n.push({ id: c.category_id, label: c.name, group: "issue_category", title: `Category: ${c.name}` });
        }
        // Patches
        for (const p of data.patches) {
          n.push({ id: p.patch_id, label: `v${p.version}`, group: "patch", title: `Patch ${p.version}` });
          e.push({ from: p.patch_id, to: p.game_id, label: "patches" });
        }
        // Game-Platform edges
        for (const gp of data.gamePlatforms) {
          e.push({ from: gp.game_id, to: gp.platform_id, label: "available_on" });
        }
        // PatchFixes edges
        for (const pf of data.patchFixes) {
          e.push({ from: pf.patch_id, to: pf.category_id, label: "fixes" });
        }

        setNodes(n);
        setEdges(e);
        setLoading(false);
      });
  }, []);

  return { nodes, edges, loading };
}
