import { useEffect, useState } from "react";
import type { Filters, DashboardStats } from "@gamedesk/shared";
import { SEVERITY_LEVELS, STATUS_VALUES } from "@gamedesk/shared";
import { useFilterOptions } from "../hooks/useFilters";

interface Props {
  filters: Filters;
  onFiltersChange: (f: Filters) => void;
}

export function Sidebar({ filters, onFiltersChange }: Props) {
  const { games, platforms } = useFilterOptions();
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.gameId) params.set("gameId", filters.gameId);
    if (filters.platformId) params.set("platformId", filters.platformId);
    if (filters.severity) params.set("severity", filters.severity);
    if (filters.status) params.set("status", filters.status);

    fetch(`/api/stats?${params}`)
      .then((r) => r.json())
      .then(setStats);
  }, [filters]);

  function updateFilter(key: keyof Filters, value: string) {
    onFiltersChange({ ...filters, [key]: value || null });
  }

  return (
    <aside className="w-[200px] bg-[#13151d] border-r border-[#2a2d37] p-4 overflow-auto">
      {/* Stats */}
      <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-3">Quick Stats</p>

      <div className="bg-[#1a1d27] rounded-lg p-3 mb-2">
        <div className="text-red-600 text-xl font-bold">{stats?.critical_tickets ?? "—"}</div>
        <div className="text-gray-500 text-[11px]">Critical tickets</div>
      </div>
      <div className="bg-[#1a1d27] rounded-lg p-3 mb-2">
        <div className="text-orange-500 text-xl font-bold">
          {stats?.resolution_rate != null ? `${(stats.resolution_rate * 100).toFixed(0)}%` : "—"}
        </div>
        <div className="text-gray-500 text-[11px]">Resolution rate</div>
      </div>
      <div className="bg-[#1a1d27] rounded-lg p-3 mb-4">
        <div className="text-green-500 text-xl font-bold">
          {stats?.avg_response_hours != null ? `${stats.avg_response_hours.toFixed(1)}h` : "—"}
        </div>
        <div className="text-gray-500 text-[11px]">Avg response time</div>
      </div>

      {/* Filters */}
      <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-2">Filters</p>

      <select
        className="w-full bg-[#1a1d27] rounded-md p-2 mb-1.5 text-xs text-gray-300 border-none"
        value={filters.gameId ?? ""}
        onChange={(e) => updateFilter("gameId", e.target.value)}
      >
        <option value="">All Games</option>
        {games.map((g) => (
          <option key={g.game_id} value={g.game_id}>{g.title}</option>
        ))}
      </select>

      <select
        className="w-full bg-[#1a1d27] rounded-md p-2 mb-1.5 text-xs text-gray-300 border-none"
        value={filters.platformId ?? ""}
        onChange={(e) => updateFilter("platformId", e.target.value)}
      >
        <option value="">All Platforms</option>
        {platforms.map((p) => (
          <option key={p.platform_id} value={p.platform_id}>{p.name}</option>
        ))}
      </select>

      <select
        className="w-full bg-[#1a1d27] rounded-md p-2 mb-1.5 text-xs text-gray-300 border-none"
        value={filters.severity ?? ""}
        onChange={(e) => updateFilter("severity", e.target.value)}
      >
        <option value="">All Severity</option>
        {SEVERITY_LEVELS.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      <select
        className="w-full bg-[#1a1d27] rounded-md p-2 text-xs text-gray-300 border-none"
        value={filters.status ?? ""}
        onChange={(e) => updateFilter("status", e.target.value)}
      >
        <option value="">All Status</option>
        {STATUS_VALUES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
    </aside>
  );
}
