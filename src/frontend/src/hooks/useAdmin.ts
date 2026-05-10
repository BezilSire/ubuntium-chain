import { createActor } from "@/backend";
import type {
  AirdropEntry,
  AirdropResult,
  AllocationBucket,
  FaucetTask,
} from "@/types";
import { useActor } from "@caffeineai/core-infrastructure";
import type { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

type BackendActor = {
  isAdmin: () => Promise<boolean>;
  hasAdmin: () => Promise<boolean>;
  getAdmin: () => Promise<Principal>;
  claimAdminRole: () => Promise<{ ok: string } | { err: string }>;
  setAdmin: (p: Principal) => Promise<{ ok: string } | { err: string }>;
  getFaucetTasks: () => Promise<FaucetTask[]>;
  createFaucetTask: (
    title: string,
    description: string,
    reward: bigint,
  ) => Promise<{ ok: FaucetTask } | { err: string }>;
  updateFaucetTask: (
    id: string,
    title: string,
    description: string,
    reward: bigint,
    active: boolean,
  ) => Promise<{ ok: FaucetTask } | { err: string }>;
  deleteFaucetTask: (id: string) => Promise<{ ok: string } | { err: string }>;
  submitAirdrop: (entries: AirdropEntry[]) => Promise<AirdropResult[]>;
  getAllocations: () => Promise<AllocationBucket[]>;
};

export function useIsAdmin() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<boolean>({
    queryKey: ["admin", "isAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return (actor as unknown as BackendActor).isAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useHasAdmin() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<boolean>({
    queryKey: ["admin", "hasAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return (actor as unknown as BackendActor).hasAdmin();
    },
    enabled: !!actor && !isFetching,
    // Poll every 10s so multiple browser tabs stay in sync
    refetchInterval: 10_000,
  });
}

export function useAdmin() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<Principal | null>({
    queryKey: ["admin", "getAdmin"],
    queryFn: async () => {
      if (!actor) return null;
      return (actor as unknown as BackendActor).getAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useClaimAdminRole() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<{ ok: string } | { err: string }, Error>({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as BackendActor).claimAdminRole();
    },
    onSuccess: () => {
      // Invalidate both caches so hasAdmin and isAdmin reflect the new state
      queryClient.invalidateQueries({ queryKey: ["admin", "hasAdmin"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "isAdmin"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "getAdmin"] });
    },
  });
}

export function useAllocations() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<AllocationBucket[]>({
    queryKey: ["admin", "allocations"],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as unknown as BackendActor).getAllocations();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useFaucetTasks() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<FaucetTask[]>({
    queryKey: ["admin", "faucetTasks"],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as unknown as BackendActor).getFaucetTasks();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateFaucetTask() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<
    { ok: FaucetTask } | { err: string },
    Error,
    { title: string; description: string; reward: bigint }
  >({
    mutationFn: async ({ title, description, reward }) => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as BackendActor).createFaucetTask(
        title,
        description,
        reward,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "faucetTasks"] });
      queryClient.invalidateQueries({ queryKey: ["faucet", "tasks"] });
    },
  });
}

export function useUpdateFaucetTask() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<
    { ok: FaucetTask } | { err: string },
    Error,
    {
      id: string;
      title: string;
      description: string;
      reward: bigint;
      active: boolean;
    }
  >({
    mutationFn: async ({ id, title, description, reward, active }) => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as BackendActor).updateFaucetTask(
        id,
        title,
        description,
        reward,
        active,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "faucetTasks"] });
      queryClient.invalidateQueries({ queryKey: ["faucet", "tasks"] });
    },
  });
}

export function useDeleteFaucetTask() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<{ ok: string } | { err: string }, Error, string>({
    mutationFn: async (id) => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as BackendActor).deleteFaucetTask(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "faucetTasks"] });
      queryClient.invalidateQueries({ queryKey: ["faucet", "tasks"] });
    },
  });
}

export function useSubmitAirdrop() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<AirdropResult[], Error, AirdropEntry[]>({
    mutationFn: async (entries) => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as BackendActor).submitAirdrop(entries);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "allocations"] });
    },
  });
}
