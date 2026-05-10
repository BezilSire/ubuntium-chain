import { createActor } from "@/backend";
import type { CoinLock, VestingSchedule } from "@/backend";
import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

type VestingActor = {
  getVestingSchedules: () => Promise<VestingSchedule[]>;
  releaseVested: () => Promise<{ ok: bigint } | { err: string }>;
  getCoinLocks: () => Promise<CoinLock[]>;
  lockCoins: (
    amount: bigint,
    unlockTime: bigint,
  ) => Promise<{ ok: CoinLock } | { err: string }>;
  unlockCoins: () => Promise<{ ok: bigint } | { err: string }>;
  getMyAvailableBalance: () => Promise<bigint>;
};

export function useVestingSchedules() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<VestingSchedule[]>({
    queryKey: ["vesting", "schedules"],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as unknown as VestingActor).getVestingSchedules();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useReleaseVested() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<{ ok: bigint } | { err: string }, Error>({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as VestingActor).releaseVested();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vesting"] });
      queryClient.invalidateQueries({ queryKey: ["account", "me"] });
      queryClient.invalidateQueries({ queryKey: ["vesting", "available"] });
    },
  });
}

export function useCoinLocks() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<CoinLock[]>({
    queryKey: ["vesting", "locks"],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as unknown as VestingActor).getCoinLocks();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useLockCoins() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<
    { ok: CoinLock } | { err: string },
    Error,
    { amount: bigint; unlockTime: bigint }
  >({
    mutationFn: async ({ amount, unlockTime }) => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as VestingActor).lockCoins(amount, unlockTime);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vesting", "locks"] });
      queryClient.invalidateQueries({ queryKey: ["account", "me"] });
      queryClient.invalidateQueries({ queryKey: ["vesting", "available"] });
    },
  });
}

export function useUnlockCoins() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<{ ok: bigint } | { err: string }, Error>({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as VestingActor).unlockCoins();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vesting", "locks"] });
      queryClient.invalidateQueries({ queryKey: ["account", "me"] });
      queryClient.invalidateQueries({ queryKey: ["vesting", "available"] });
    },
  });
}

export function useAvailableBalance() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<bigint>({
    queryKey: ["vesting", "available"],
    queryFn: async () => {
      if (!actor) return BigInt(0);
      return (actor as unknown as VestingActor).getMyAvailableBalance();
    },
    enabled: !!actor && !isFetching,
  });
}
