import { createActor } from "@/backend";
import type { SelfServeAirdropConfig, SelfServeClaimRecord } from "@/types";
import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

type AirdropActor = {
  getSelfServeAirdropConfig: () => Promise<SelfServeAirdropConfig>;
  claimSelfServeAirdrop: (
    address: string,
  ) => Promise<{ ok: bigint } | { err: string }>;
  setSelfServeAirdropConfig: (
    enabled: boolean,
    amountPerClaim: bigint,
    maxQuota: bigint,
  ) => Promise<{ ok: null } | { err: string }>;
  getSelfServeAirdropClaims: () => Promise<SelfServeClaimRecord[]>;
};

export function useSelfServeAirdropConfig() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<SelfServeAirdropConfig>({
    queryKey: ["airdrop", "config"],
    queryFn: async () => {
      if (!actor)
        return {
          enabled: false,
          amountPerClaim: 0n,
          maxQuota: 0n,
          totalClaimed: 0n,
        };
      return (actor as unknown as AirdropActor).getSelfServeAirdropConfig();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 15_000,
  });
}

export function useClaimSelfServeAirdrop() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<{ ok: bigint } | { err: string }, Error, string>({
    mutationFn: async (address) => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as AirdropActor).claimSelfServeAirdrop(address);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["airdrop", "config"] });
      queryClient.invalidateQueries({ queryKey: ["airdrop", "claims"] });
    },
  });
}

export function useSetSelfServeAirdropConfig() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<
    { ok: null } | { err: string },
    Error,
    { enabled: boolean; amountPerClaim: bigint; maxQuota: bigint }
  >({
    mutationFn: async ({ enabled, amountPerClaim, maxQuota }) => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as AirdropActor).setSelfServeAirdropConfig(
        enabled,
        amountPerClaim,
        maxQuota,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["airdrop", "config"] });
    },
  });
}

export function useSelfServeAirdropClaims() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<SelfServeClaimRecord[]>({
    queryKey: ["airdrop", "claims"],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as unknown as AirdropActor).getSelfServeAirdropClaims();
    },
    enabled: !!actor && !isFetching,
  });
}
