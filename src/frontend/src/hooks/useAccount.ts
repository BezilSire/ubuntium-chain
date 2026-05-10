import { createActor } from "@/backend";
import type { Account, Transaction, TransferResult } from "@/types";
import { useActor } from "@caffeineai/core-infrastructure";
import type { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export function useAccount() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<Account | null>({
    queryKey: ["account", "me"],
    queryFn: async (): Promise<Account | null> => {
      if (!actor) return null;
      const result = await (
        actor as unknown as {
          getMyAccount: () => Promise<Account>;
        }
      ).getMyAccount();
      return result ?? null;
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAccountByPrincipal(principal: string | null) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<Account | null>({
    queryKey: ["account", principal],
    queryFn: async (): Promise<Account | null> => {
      if (!actor || !principal) return null;
      const result = await (
        actor as unknown as {
          getAccountByPrincipal: (p: Principal) => Promise<[] | [Account]>;
        }
      ).getAccountByPrincipal(principal as unknown as Principal);
      return Array.isArray(result) && result.length > 0
        ? (result[0] ?? null)
        : null;
    },
    enabled: !!actor && !isFetching && !!principal,
  });
}

export function useMyTransactions() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<Transaction[]>({
    queryKey: ["transactions", "me"],
    queryFn: async () => {
      if (!actor) return [];
      return (
        actor as unknown as {
          getMyTransactions: () => Promise<Transaction[]>;
        }
      ).getMyTransactions();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useTransfer() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<
    TransferResult,
    Error,
    { receiver: string; amount: bigint; memo: string }
  >({
    mutationFn: async ({ receiver, amount, memo }) => {
      if (!actor) throw new Error("Actor not ready");
      return (
        actor as unknown as {
          transfer: (
            receiver: Principal,
            amount: bigint,
            memo: [] | [string],
          ) => Promise<TransferResult>;
        }
      ).transfer(receiver as unknown as Principal, amount, memo ? [memo] : []);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account", "me"] });
      queryClient.invalidateQueries({ queryKey: ["transactions", "me"] });
      queryClient.invalidateQueries({ queryKey: ["chain"] });
    },
  });
}

export function useAllAccounts() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<Account[]>({
    queryKey: ["accounts", "all"],
    queryFn: async () => {
      if (!actor) return [];
      return (
        actor as unknown as {
          getAllAccounts: () => Promise<Account[]>;
        }
      ).getAllAccounts();
    },
    enabled: !!actor && !isFetching,
  });
}
