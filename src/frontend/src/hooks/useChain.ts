import { createActor } from "@/backend";
import type { Block, ChainStatus } from "@/types";
import { useActor } from "@caffeineai/core-infrastructure";
import { useQuery } from "@tanstack/react-query";

export function useChain() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<Block[]>({
    queryKey: ["chain"],
    queryFn: async () => {
      if (!actor) return [];
      return (
        actor as unknown as {
          getChain: () => Promise<Block[]>;
        }
      ).getChain();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10_000,
  });
}

export function useBlock(index: bigint | null) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<Block | null>({
    queryKey: ["block", index?.toString()],
    queryFn: async (): Promise<Block | null> => {
      if (!actor || index === null) return null;
      const result = await (
        actor as unknown as {
          getBlock: (index: bigint) => Promise<[] | [Block]>;
        }
      ).getBlock(index);
      return Array.isArray(result) && result.length > 0
        ? (result[0] ?? null)
        : null;
    },
    enabled: !!actor && !isFetching && index !== null,
  });
}

export function useChainStatus() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<ChainStatus | null>({
    queryKey: ["chain", "status"],
    queryFn: async () => {
      if (!actor) return null;
      return (
        actor as unknown as {
          validateChain: () => Promise<ChainStatus>;
        }
      ).validateChain();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 15_000,
  });
}
