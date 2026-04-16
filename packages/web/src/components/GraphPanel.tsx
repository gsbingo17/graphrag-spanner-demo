import { useRef, useEffect, useCallback } from "react";
import { Network, DataSet } from "vis-network/standalone";
import type { Filters, GraphPathEvent, GraphNode, GraphEdge } from "@gamedesk/shared";
import { ENTITY_COLORS, TRAVERSAL_COLOR } from "@gamedesk/shared";
import { useGraphData } from "../hooks/useGraphData";

interface Props {
  filters: Filters;
  highlightedPath: GraphPathEvent | null;
  onNodeClick?: (nodeId: string, group: string, label: string) => void;
}

const DIM_COLOR = "#2a2d37";
const DIM_FONT = "#444";

export function GraphPanel({ filters, highlightedPath, onNodeClick }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const networkRef = useRef<Network | null>(null);
  const nodesRef = useRef<DataSet<any> | null>(null);
  const edgesRef = useRef<DataSet<any> | null>(null);
  const { nodes, edges, loading } = useGraphData();
  const allNodesRef = useRef<GraphNode[]>([]);
  const allEdgesRef = useRef<GraphEdge[]>([]);

  // Keep raw data refs updated
  useEffect(() => {
    allNodesRef.current = nodes;
    allEdgesRef.current = edges;
  }, [nodes, edges]);

  const resetHighlight = useCallback(() => {
    const visNodes = nodesRef.current;
    const visEdges = edgesRef.current;
    if (!visNodes || !visEdges) return;

    const nodeUpdates = allNodesRef.current.map((n) => ({
      id: n.id,
      color: {
        background: ENTITY_COLORS[n.group] ?? "#888",
        border: ENTITY_COLORS[n.group] ?? "#888",
      },
      font: { color: "#fff", size: 11 },
      opacity: 1,
    }));
    visNodes.update(nodeUpdates);

    const edgeUpdates = allEdgesRef.current.map((_, i) => ({
      id: `e${i}`,
      color: { color: "#555" },
      width: 1.5,
    }));
    visEdges.update(edgeUpdates);
  }, []);

  useEffect(() => {
    if (!containerRef.current || loading || nodes.length === 0) return;

    const visNodes = new DataSet(
      nodes.map((n) => ({
        id: n.id,
        label: n.label,
        group: n.group,
        title: n.title,
        color: {
          background: ENTITY_COLORS[n.group] ?? "#888",
          border: ENTITY_COLORS[n.group] ?? "#888",
        },
        font: { color: "#fff", size: 11 },
      })),
    );

    const visEdges = new DataSet(
      edges.map((e, i) => ({
        id: `e${i}`,
        from: e.from,
        to: e.to,
        label: e.label,
        color: { color: "#555" },
        font: { color: "#666", size: 9, strokeWidth: 0 },
      })),
    );

    nodesRef.current = visNodes;
    edgesRef.current = visEdges;

    const network = new Network(
      containerRef.current,
      { nodes: visNodes, edges: visEdges },
      {
        physics: {
          solver: "forceAtlas2Based",
          forceAtlas2Based: { gravitationalConstant: -80, springLength: 120 },
          stabilization: { iterations: 100 },
        },
        nodes: {
          shape: "dot",
          size: 18,
          borderWidth: 2,
          font: { color: "#fff", size: 11 },
        },
        edges: {
          width: 1.5,
          arrows: { to: { enabled: true, scaleFactor: 0.5 } },
          smooth: { enabled: true, type: "continuous", roundness: 0.5 },
        },
        interaction: { hover: true, tooltipDelay: 200 },
      },
    );

    network.on("click", (params) => {
      if (params.nodes.length > 0 && onNodeClick) {
        const id = params.nodes[0] as string;
        const node = visNodes.get(id);
        if (node) onNodeClick(id, node.group, node.label);
      } else if (params.nodes.length === 0) {
        resetHighlight();
      }
    });

    networkRef.current = network;

    return () => {
      network.destroy();
      networkRef.current = null;
      nodesRef.current = null;
      edgesRef.current = null;
    };
  }, [nodes, edges, loading, onNodeClick, resetHighlight]);

  // Highlight traversal path when agent responds
  useEffect(() => {
    const visNodes = nodesRef.current;
    const visEdges = edgesRef.current;
    if (!visNodes || !visEdges || !highlightedPath || highlightedPath.nodeIds.length === 0) return;

    const highlightSet = new Set(highlightedPath.nodeIds);

    // Find neighbor nodes — connected to any highlighted node via an edge
    const neighborSet = new Set<string>();
    for (const e of allEdgesRef.current) {
      if (highlightSet.has(e.from)) neighborSet.add(e.to);
      if (highlightSet.has(e.to)) neighborSet.add(e.from);
    }

    // Dim all nodes; highlight primary nodes in gold, neighbors in their entity color
    const nodeUpdates = allNodesRef.current.map((n) => {
      if (highlightSet.has(n.id)) {
        return {
          id: n.id,
          color: { background: TRAVERSAL_COLOR, border: TRAVERSAL_COLOR },
          font: { color: "#fff", size: 13 },
          size: 24,
        };
      }
      if (neighborSet.has(n.id)) {
        return {
          id: n.id,
          color: {
            background: ENTITY_COLORS[n.group] ?? "#888",
            border: ENTITY_COLORS[n.group] ?? "#888",
          },
          font: { color: "#ccc", size: 11 },
          size: 18,
        };
      }
      return {
        id: n.id,
        color: { background: DIM_COLOR, border: DIM_COLOR },
        font: { color: DIM_FONT, size: 11 },
        size: 18,
      };
    });
    visNodes.update(nodeUpdates);

    // Highlight edges touching at least one highlighted node
    const edgeUpdates = allEdgesRef.current.map((e, i) => {
      const touchesHighlight = highlightSet.has(e.from) || highlightSet.has(e.to);
      return {
        id: `e${i}`,
        color: { color: touchesHighlight ? TRAVERSAL_COLOR : "#1a1d27" },
        width: touchesHighlight ? 3 : 1,
      };
    });
    visEdges.update(edgeUpdates);

    // Focus camera on highlighted nodes + neighbors
    const focusNodes = [...highlightedPath.nodeIds, ...neighborSet];
    if (networkRef.current) {
      networkRef.current.fit({
        nodes: focusNodes,
        animation: { duration: 500, easingFunction: "easeInOutQuad" },
      });
    }
  }, [highlightedPath]);

  // Apply sidebar filters — dim nodes that don't match
  useEffect(() => {
    const visNodes = nodesRef.current;
    const visEdges = edgesRef.current;
    if (!visNodes || !visEdges) return;

    const hasFilter = filters.gameId || filters.platformId;
    if (!hasFilter) {
      resetHighlight();
      return;
    }

    // Find which nodes are relevant to the selected filter
    const relevantIds = new Set<string>();

    if (filters.gameId) relevantIds.add(filters.gameId);
    if (filters.platformId) relevantIds.add(filters.platformId);

    // Add connected nodes (patches for game, platforms for game, etc.)
    for (const e of allEdgesRef.current) {
      if (relevantIds.has(e.from)) relevantIds.add(e.to);
      if (relevantIds.has(e.to)) relevantIds.add(e.from);
    }

    const nodeUpdates = allNodesRef.current.map((n) => {
      if (relevantIds.has(n.id)) {
        return {
          id: n.id,
          color: {
            background: ENTITY_COLORS[n.group] ?? "#888",
            border: ENTITY_COLORS[n.group] ?? "#888",
          },
          font: { color: "#fff", size: 11 },
          size: 18,
        };
      }
      return {
        id: n.id,
        color: { background: DIM_COLOR, border: DIM_COLOR },
        font: { color: DIM_FONT, size: 11 },
        size: 18,
      };
    });
    visNodes.update(nodeUpdates);

    const edgeUpdates = allEdgesRef.current.map((e, i) => {
      const connected = relevantIds.has(e.from) && relevantIds.has(e.to);
      return {
        id: `e${i}`,
        color: { color: connected ? "#555" : "#1a1d27" },
        width: connected ? 1.5 : 1,
      };
    });
    visEdges.update(edgeUpdates);

    // Focus on filtered nodes
    if (networkRef.current) {
      networkRef.current.fit({
        nodes: Array.from(relevantIds),
        animation: { duration: 500, easingFunction: "easeInOutQuad" },
      });
    }
  }, [filters, resetHighlight]);

  return (
    <main className="flex-[3] bg-[#0f1117] flex flex-col relative">
      <p className="text-[10px] text-gray-500 uppercase tracking-widest p-4 pb-0">
        Knowledge Graph
        {highlightedPath && highlightedPath.nodeIds.length > 0 && (
          <span className="ml-2 text-amber-500 normal-case">
            — {highlightedPath.nodeIds.length} nodes traversed
          </span>
        )}
      </p>
      <div ref={containerRef} className="flex-1 m-2" />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-gray-500 text-sm animate-pulse">Loading graph...</span>
        </div>
      )}
    </main>
  );
}
