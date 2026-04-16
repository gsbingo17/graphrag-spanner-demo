import { useEffect, useState } from "react";

interface FilterOptions {
  games: Array<{ game_id: string; title: string }>;
  platforms: Array<{ platform_id: string; name: string }>;
}

export function useFilterOptions(): FilterOptions {
  const [options, setOptions] = useState<FilterOptions>({ games: [], platforms: [] });

  useEffect(() => {
    fetch("/api/graph")
      .then((r) => r.json())
      .then((data) => {
        setOptions({
          games: data.games ?? [],
          platforms: data.platforms ?? [],
        });
      });
  }, []);

  return options;
}
