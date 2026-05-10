import { createActor } from "@/backend";
import type { FaucetStatsResult } from "@/backend.d";
import { useActor } from "@caffeineai/core-infrastructure";
import { useQuery } from "@tanstack/react-query";

type StatsActor = {
  getFaucetStats: () => Promise<FaucetStatsResult>;
};

export function useFaucetStats() {
  // No auth check — this is a public query
  const { actor, isFetching } = useActor(createActor);
  return useQuery<FaucetStatsResult>({
    queryKey: ["stats", "faucet"],
    queryFn: async () => {
      if (!actor) {
        return {
          totalClaimed: 0n,
          uniqueClaimers: 0n,
          perTask: [],
        };
      }
      return (actor as unknown as StatsActor).getFaucetStats();
    },
    // Enable even without auth — actor resolves for anonymous calls too
    enabled: !isFetching,
    staleTime: 30_000,
  });
}
