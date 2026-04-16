import { useState, useCallback } from "react";
import { Sidebar } from "./Sidebar";
import { GraphPanel } from "./GraphPanel";
import { ChatPanel } from "./ChatPanel";
import type { Filters, GraphPathEvent } from "@gamedesk/shared";

const NODE_QUESTIONS: Record<string, (label: string) => string> = {
  game: (l) => `What are the most common issues for ${l}?`,
  platform: (l) => `What issues are players reporting on ${l}?`,
  issue_category: (l) => `How effective are the current resolutions for ${l} issues?`,
  patch: (l) => `What issues does patch ${l} fix and who is affected?`,
};

export function Layout() {
  const [filters, setFilters] = useState<Filters>({
    gameId: null,
    platformId: null,
    severity: null,
    status: null,
  });
  const [highlightedPath, setHighlightedPath] = useState<GraphPathEvent | null>(null);
  const [suggestedQuery, setSuggestedQuery] = useState<string | null>(null);

  const handleNodeClick = useCallback((_id: string, group: string, label: string) => {
    const questionFn = NODE_QUESTIONS[group];
    if (questionFn) setSuggestedQuery(questionFn(label));
  }, []);

  return (
    <div className="h-screen flex flex-col">
      {/* Top nav */}
      <header className="flex items-center justify-between px-5 py-2.5 bg-[#1a1d27] border-b border-[#2a2d37]">
        <div className="flex items-center gap-3">
          <span className="text-lg">🎮</span>
          <span className="font-bold text-[15px]">GameDesk Intelligence</span>
        </div>
        <div className="flex gap-4 text-xs text-gray-500">
          <span className="text-indigo-500">● Live</span>
        </div>
      </header>

      {/* Main panels */}
      <div className="flex flex-1 overflow-hidden">
        <Sidebar filters={filters} onFiltersChange={setFilters} />
        <GraphPanel filters={filters} highlightedPath={highlightedPath} onNodeClick={handleNodeClick} />
        <ChatPanel
          onGraphPath={setHighlightedPath}
          suggestedQuery={suggestedQuery}
          onSuggestedQueryConsumed={() => setSuggestedQuery(null)}
        />
      </div>
    </div>
  );
}
