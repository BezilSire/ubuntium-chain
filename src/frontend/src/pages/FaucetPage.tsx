import { createActor } from "@/backend";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAvailableBalance,
  useCoinLocks,
  useLockCoins,
  useReleaseVested,
  useUnlockCoins,
  useVestingSchedules,
} from "@/hooks/useVesting";
import type { FaucetTask } from "@/types";
import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle, Coins, Droplets, Loader2, Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type FaucetActor = {
  getFaucetTasks: () => Promise<FaucetTask[]>;
  claimFaucetTask: (
    taskId: string,
  ) => Promise<{ ok: unknown } | { err: string }>;
};

function useFaucetTasks() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<FaucetTask[]>({
    queryKey: ["faucet", "tasks"],
    queryFn: async () => {
      if (!actor) return [];
      return (actor as unknown as FaucetActor).getFaucetTasks();
    },
    enabled: !!actor && !isFetching,
  });
}

function useClaimTask() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation<{ ok: unknown } | { err: string }, Error, string>({
    mutationFn: async (taskId) => {
      if (!actor) throw new Error("Actor not ready");
      return (actor as unknown as FaucetActor).claimFaucetTask(taskId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account", "me"] });
      queryClient.invalidateQueries({ queryKey: ["vesting", "schedules"] });
      queryClient.invalidateQueries({ queryKey: ["vesting", "available"] });
    },
  });
}

function TaskCard({ task, index }: { task: FaucetTask; index: number }) {
  const claimMutation = useClaimTask();

  const handleClaim = () => {
    claimMutation.mutate(task.id, {
      onSuccess: (res) => {
        if ("ok" in res) {
          toast.success(
            `Claimed ${Number(task.reward).toLocaleString()} $UBT! Coins are vesting.`,
          );
        } else {
          toast.error(res.err);
        }
      },
    });
  };

  return (
    <Card
      className="border-border/60 bg-card hover:border-accent/25 transition-colors"
      data-ocid={`faucet.task.item.${index}`}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-display font-semibold text-foreground text-sm mb-1">
              {task.title}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {task.description}
            </p>
          </div>
          <Badge
            variant="outline"
            className="border-accent/30 text-accent font-mono text-xs shrink-0"
          >
            +{Number(task.reward).toLocaleString()} $UBT
          </Badge>
        </div>
        <Button
          type="button"
          size="sm"
          className="mt-4 w-full"
          onClick={handleClaim}
          disabled={claimMutation.isPending}
          data-ocid={`faucet.task.claim_button.${index}`}
        >
          {claimMutation.isPending ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <CheckCircle className="w-4 h-4 mr-2" />
          )}
          Complete &amp; Claim
        </Button>
      </CardContent>
    </Card>
  );
}

function VestingPanel() {
  const { data: schedules, isLoading } = useVestingSchedules();
  const { data: available } = useAvailableBalance();
  const releaseMutation = useReleaseVested();

  const formatDate = (startTime: bigint, months: bigint) => {
    const startMs = Number(startTime) / 1_000_000;
    const endMs = startMs + Number(months) * 30 * 24 * 60 * 60 * 1000;
    return new Date(endMs).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const pct = (released: bigint, total: bigint) =>
    total > 0n ? Math.min(100, (Number(released) / Number(total)) * 100) : 0;

  const handleRelease = () => {
    releaseMutation.mutate(undefined, {
      onSuccess: (res) => {
        if ("ok" in res)
          toast.success(`Released ${Number(res.ok).toLocaleString()} $UBT`);
        else toast.error(res.err);
      },
    });
  };

  return (
    <div className="space-y-4" data-ocid="faucet.vesting.section">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-foreground">
          My Vesting
        </h2>
        <div className="flex items-center gap-2">
          {available !== undefined && (
            <Badge
              variant="outline"
              className="border-accent/30 text-accent font-mono text-xs"
            >
              {Number(available).toLocaleString()} $UBT available
            </Badge>
          )}
          {available !== undefined && available > 0n && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleRelease}
              disabled={releaseMutation.isPending}
              data-ocid="faucet.vesting.release_button"
            >
              Release
            </Button>
          )}
        </div>
      </div>
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : schedules && schedules.length > 0 ? (
        <div className="space-y-3">
          {schedules.map((s) => (
            <div
              key={s.id}
              className="vesting-timeline rounded-xl border border-accent/20 bg-muted/20 p-4"
              data-ocid={`faucet.vesting.item.${s.id}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs text-accent font-bold">
                  Vesting Schedule
                </span>
                <span className="text-xs text-muted-foreground">
                  Unlocks {formatDate(s.startTime, s.vestingMonths)}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-muted overflow-hidden mb-2">
                <div
                  className="h-full bg-accent rounded-full transition-all duration-700"
                  style={{ width: `${pct(s.released, s.totalAmount)}%` }}
                />
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">
                  Released: {Number(s.released).toLocaleString()} $UBT
                </span>
                <span className="text-muted-foreground">
                  Total: {Number(s.totalAmount).toLocaleString()} $UBT
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          className="text-center py-8 text-muted-foreground text-sm"
          data-ocid="faucet.vesting.empty_state"
        >
          No vesting schedules yet. Claim tasks to start earning.
        </div>
      )}
    </div>
  );
}

function LockPanel() {
  const { data: locks, isLoading } = useCoinLocks();
  const lockMutation = useLockCoins();
  const unlockMutation = useUnlockCoins();
  const [amount, setAmount] = useState("");
  const [unlockDate, setUnlockDate] = useState("");

  const handleLock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !unlockDate) return;
    const unlockMs = new Date(unlockDate).getTime();
    lockMutation.mutate(
      {
        amount: BigInt(Math.floor(Number(amount))),
        unlockTime: BigInt(unlockMs * 1_000_000),
      },
      {
        onSuccess: (res) => {
          if ("ok" in res) {
            toast.success("Coins locked successfully");
            setAmount("");
            setUnlockDate("");
          } else {
            toast.error(res.err);
          }
        },
      },
    );
  };

  const handleUnlock = () => {
    unlockMutation.mutate(undefined, {
      onSuccess: (res) => {
        if ("ok" in res)
          toast.success(`Unlocked ${Number(res.ok).toLocaleString()} $UBT`);
        else toast.error(res.err);
      },
    });
  };

  const formatDate = (ns: bigint) =>
    new Date(Number(ns) / 1_000_000).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <div className="space-y-4" data-ocid="faucet.lock.section">
      <h2 className="font-display text-lg font-semibold text-foreground">
        Coin Locks
      </h2>
      {isLoading ? (
        <Skeleton className="h-20 rounded-xl" />
      ) : locks && locks.length > 0 ? (
        <div className="space-y-2">
          {locks.map((lock) => (
            <div
              key={lock.id}
              className="flex items-center justify-between p-3 rounded-lg border border-border/60 bg-muted/30"
              data-ocid={`faucet.lock.item.${lock.id}`}
            >
              <div>
                <p className="font-mono text-sm text-foreground font-bold">
                  {Number(lock.amount).toLocaleString()} $UBT
                </p>
                <p className="text-xs text-muted-foreground">
                  Unlocks {formatDate(lock.unlockTime)}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleUnlock}
                disabled={unlockMutation.isPending}
                data-ocid={`faucet.lock.unlock_button.${lock.id}`}
              >
                <Lock className="w-3.5 h-3.5 mr-1" /> Unlock
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div
          className="text-center py-6 text-muted-foreground text-sm"
          data-ocid="faucet.lock.empty_state"
        >
          No locked coins.
        </div>
      )}

      <form onSubmit={handleLock} className="space-y-3 pt-2">
        <h3 className="font-display text-sm font-semibold text-foreground">
          Lock Your Coins
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="lock-amount">Amount ($UBT)</Label>
            <Input
              id="lock-amount"
              type="number"
              min="1"
              placeholder="500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              data-ocid="faucet.lock.amount_input"
            />
          </div>
          <div>
            <Label htmlFor="lock-date">Unlock Date</Label>
            <Input
              id="lock-date"
              type="date"
              value={unlockDate}
              onChange={(e) => setUnlockDate(e.target.value)}
              data-ocid="faucet.lock.date_input"
            />
          </div>
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={lockMutation.isPending || !amount || !unlockDate}
          data-ocid="faucet.lock.submit_button"
        >
          <Lock className="w-4 h-4 mr-2" />
          {lockMutation.isPending ? "Locking…" : "Lock Coins"}
        </Button>
      </form>
    </div>
  );
}

export function FaucetPage() {
  const { data: tasks, isLoading } = useFaucetTasks();

  return (
    <div className="space-y-8" data-ocid="faucet.page">
      <div className="rounded-2xl border border-accent/20 bg-card p-6 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center shrink-0">
          <Droplets className="w-6 h-6 text-accent" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Faucet
          </h1>
          <p className="text-sm text-muted-foreground">
            Complete tasks to earn $UBT. Coins vest over 7 months with a 3-month
            cliff.
          </p>
        </div>
        <div className="ml-auto">
          <Coins className="w-8 h-8 text-accent/30" />
        </div>
      </div>

      <div>
        <h2 className="font-display text-lg font-semibold text-foreground mb-4">
          Available Tasks
        </h2>
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-36 rounded-xl" />
            ))}
          </div>
        ) : tasks && tasks.filter((t) => t.active).length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tasks
              .filter((t) => t.active)
              .map((task, i) => (
                <TaskCard key={task.id} task={task} index={i + 1} />
              ))}
          </div>
        ) : (
          <div
            className="text-center py-12 text-muted-foreground text-sm border border-dashed border-border/60 rounded-xl"
            data-ocid="faucet.tasks.empty_state"
          >
            No tasks available right now. Check back soon.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border/60 bg-card">
          <CardContent className="p-6">
            <VestingPanel />
          </CardContent>
        </Card>
        <Card className="border-border/60 bg-card">
          <CardContent className="p-6">
            <LockPanel />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
