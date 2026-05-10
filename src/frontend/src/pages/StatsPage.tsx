import type { TaskStats } from "@/backend.d";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useFaucetStats } from "@/hooks/useStats";
import { BarChart2, Coins, TrendingUp, Users } from "lucide-react";

const COMMUNITY_TOTAL = 6_750_000n;
const COMMUNITY_TOTAL_NUM = 6_750_000;

function formatUBT(amount: bigint): string {
  return Number(amount).toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function StatCard({
  icon: Icon,
  label,
  value,
  loading,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  loading?: boolean;
  accent?: boolean;
}) {
  return (
    <Card
      className={`flex flex-col gap-3 p-5 border ${
        accent ? "border-accent/50 bg-card" : "border-border bg-card"
      }`}
    >
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <Icon
          className={`w-4 h-4 ${accent ? "text-accent" : "text-primary"}`}
        />
        {label}
      </div>
      {loading ? (
        <Skeleton className="h-8 w-32" />
      ) : (
        <p className="font-display text-2xl font-bold text-foreground">
          {value}
        </p>
      )}
    </Card>
  );
}

function TaskRow({ task, rank }: { task: TaskStats; rank: number }) {
  const pct =
    COMMUNITY_TOTAL > 0n
      ? Math.min(
          100,
          (Number(task.totalDistributed) / COMMUNITY_TOTAL_NUM) * 100,
        )
      : 0;

  return (
    <div
      data-ocid={`stats.task.item.${rank}`}
      className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border-b border-border last:border-b-0 hover:bg-muted/20 transition-colors"
    >
      <div className="flex-1 min-w-0">
        <p className="font-medium text-foreground truncate">{task.title}</p>
        <p className="text-xs text-muted-foreground font-mono mt-0.5">
          ID: {task.taskId}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-4 shrink-0">
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Reward</p>
          <p className="font-mono text-sm text-accent">
            {formatUBT(task.reward)} $UBT
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Claims</p>
          <p className="font-mono text-sm text-foreground">
            {Number(task.claimCount).toLocaleString()}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Distributed</p>
          <p className="font-mono text-sm font-semibold text-foreground">
            {formatUBT(task.totalDistributed)} $UBT
          </p>
        </div>
        <Badge
          variant="outline"
          className="border-accent/40 text-accent text-xs font-mono"
        >
          {pct < 0.01 ? "< 0.01" : pct.toFixed(2)}%
        </Badge>
      </div>
    </div>
  );
}

export function StatsPage() {
  const { data: stats, isLoading } = useFaucetStats();

  const totalClaimed = stats?.totalClaimed ?? 0n;
  const uniqueClaimers = stats?.uniqueClaimers ?? 0n;
  const communityRemaining =
    COMMUNITY_TOTAL > totalClaimed ? COMMUNITY_TOTAL - totalClaimed : 0n;

  const progressPct = Math.min(
    100,
    (Number(totalClaimed) / COMMUNITY_TOTAL_NUM) * 100,
  );

  const sortedTasks = stats
    ? [...stats.perTask].sort(
        (a, b) => Number(b.totalDistributed) - Number(a.totalDistributed),
      )
    : [];

  return (
    <div data-ocid="stats.page" className="min-h-screen bg-background">
      {/* Hero Header */}
      <div className="bg-card border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-10 sm:px-6">
          <div className="flex items-center gap-3 mb-2">
            <BarChart2 className="w-6 h-6 text-accent" />
            <Badge
              variant="outline"
              className="border-accent/40 text-accent font-mono text-xs"
            >
              Public Dashboard
            </Badge>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-foreground">
            Faucet Statistics
          </h1>
          <p className="mt-2 text-muted-foreground max-w-xl">
            Live community distribution metrics for Ubuntium ($UBT). Tracking
            how the 6.75M community allocation is being claimed.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8 sm:px-6 space-y-8">
        {/* Hero Stats Row */}
        <section data-ocid="stats.overview.section">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              icon={Coins}
              label="Total $UBT Claimed from Faucet"
              value={`${formatUBT(totalClaimed)} $UBT`}
              loading={isLoading}
              accent
            />
            <StatCard
              icon={Users}
              label="Unique Claimers"
              value={Number(uniqueClaimers).toLocaleString()}
              loading={isLoading}
            />
            <StatCard
              icon={TrendingUp}
              label="Community Bucket Remaining"
              value={`${formatUBT(communityRemaining)} $UBT`}
              loading={isLoading}
            />
          </div>
        </section>

        {/* Progress Bar */}
        <section
          data-ocid="stats.progress.section"
          className="bg-card border border-border rounded-lg p-5"
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-foreground">
              Community Distribution Progress
            </p>
            {isLoading ? (
              <Skeleton className="h-4 w-20" />
            ) : (
              <span className="font-mono text-sm text-accent">
                {progressPct < 0.01 ? "< 0.01" : progressPct.toFixed(3)}%
              </span>
            )}
          </div>
          <div className="w-full h-3 bg-muted/40 rounded-full overflow-hidden border border-border">
            {isLoading ? (
              <Skeleton className="h-full w-full rounded-full" />
            ) : (
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.max(progressPct, 0.3)}%`,
                  background:
                    "linear-gradient(90deg, oklch(var(--primary)) 0%, oklch(var(--accent)) 100%)",
                }}
              />
            )}
          </div>
          <p className="mt-2 text-xs text-muted-foreground font-mono">
            {isLoading ? (
              <Skeleton className="h-3 w-56 mt-1" />
            ) : (
              <>{formatUBT(totalClaimed)} of 6,750,000 $UBT claimed</>
            )}
          </p>
        </section>

        {/* Per-Task Breakdown */}
        <section data-ocid="stats.tasks.section">
          <h2 className="font-display text-xl font-semibold text-foreground mb-3">
            Per-Task Breakdown
          </h2>
          <div className="bg-card border border-border rounded-lg overflow-hidden">
            {/* Table Header */}
            <div className="hidden sm:grid grid-cols-4 gap-4 px-4 py-3 border-b border-border bg-muted/30">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Task
              </p>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right">
                Reward / Claim
              </p>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right">
                # Claims
              </p>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right">
                Total Distributed
              </p>
            </div>

            {isLoading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : sortedTasks.length === 0 ? (
              <div
                data-ocid="stats.tasks.empty_state"
                className="flex flex-col items-center justify-center py-14 text-center px-6"
              >
                <BarChart2 className="w-10 h-10 text-muted-foreground/40 mb-3" />
                <p className="text-foreground font-medium">No tasks yet</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Faucet tasks will appear here once created by the admin.
                </p>
              </div>
            ) : (
              sortedTasks.map((task, i) => (
                <TaskRow key={task.taskId} task={task} rank={i + 1} />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
