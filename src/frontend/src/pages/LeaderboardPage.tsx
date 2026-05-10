import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAllAccounts } from "@/hooks/useAccount";
import type { Account } from "@/types";
import { Medal, Trophy, Users } from "lucide-react";
import { motion } from "motion/react";

const TOTAL_SUPPLY = 15_000_000;
const TOP_N = 50;

function formatUBT(val: bigint): string {
  return Number(val).toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function formatPercent(balance: bigint): string {
  const pct = (Number(balance) / TOTAL_SUPPLY) * 100;
  if (pct < 0.01) return "<0.01%";
  return `${pct.toFixed(2)}%`;
}

function truncateAddress(addr: string): string {
  if (addr.length <= 16) return addr;
  return `${addr.slice(0, 8)}…${addr.slice(-6)}`;
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1)
    return (
      <span className="flex items-center gap-1 text-yellow-400 font-bold text-sm">
        <Trophy className="w-4 h-4" />1
      </span>
    );
  if (rank === 2)
    return (
      <span className="flex items-center gap-1 text-muted-foreground font-bold text-sm">
        <Medal className="w-4 h-4" />2
      </span>
    );
  if (rank === 3)
    return (
      <span className="flex items-center gap-1 text-amber-600 font-bold text-sm">
        <Medal className="w-4 h-4" />3
      </span>
    );
  return (
    <span className="text-muted-foreground font-mono text-sm">{rank}</span>
  );
}

function RowSkeleton({ index }: { index: number }) {
  return (
    <div
      className="grid grid-cols-[3rem_1fr_auto_auto] items-center gap-4 px-4 py-3 border-b border-border"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <Skeleton className="h-4 w-6" />
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-4 w-14" />
    </div>
  );
}

function HolderRow({
  account,
  rank,
}: {
  account: Account;
  rank: number;
}) {
  const addr = account.principal.toString();
  const displayAddr = addr.startsWith("ubt")
    ? truncateAddress(addr)
    : truncateAddress(addr);

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.28, delay: Math.min(rank - 1, 20) * 0.04 }}
      className="grid grid-cols-[3rem_1fr_auto_auto] items-center gap-4 px-4 py-3 border-b border-border hover:bg-muted/20 transition-colors"
      data-ocid={`leaderboard.item.${rank}`}
    >
      {/* Rank */}
      <div className="flex justify-center">
        <RankBadge rank={rank} />
      </div>

      {/* Address */}
      <div className="min-w-0">
        <span
          className="font-mono text-sm text-foreground truncate block"
          title={addr}
        >
          {displayAddr}
        </span>
        {rank <= 3 && (
          <span className="text-xs text-muted-foreground">
            {rank === 1 ? "Top holder" : rank === 2 ? "2nd place" : "3rd place"}
          </span>
        )}
      </div>

      {/* Balance */}
      <div className="text-right">
        <span className="font-mono text-sm font-semibold text-foreground">
          {formatUBT(account.balance)}
        </span>
        <span className="ml-1 text-xs text-muted-foreground">$UBT</span>
      </div>

      {/* % of supply */}
      <div className="text-right min-w-[4.5rem]">
        <Badge
          variant="outline"
          className="font-mono text-xs border-accent/40 text-accent"
        >
          {formatPercent(account.balance)}
        </Badge>
      </div>
    </motion.div>
  );
}

export function LeaderboardPage() {
  const { data: accounts, isLoading } = useAllAccounts();

  const sorted: Account[] = accounts
    ? [...accounts]
        .sort((a, b) =>
          b.balance > a.balance ? 1 : b.balance < a.balance ? -1 : 0,
        )
        .slice(0, TOP_N)
    : [];

  const totalHolders = accounts?.length ?? 0;
  const circulatingSupply: bigint = accounts
    ? accounts.reduce((acc, a) => acc + a.balance, 0n)
    : 0n;

  return (
    <div className="min-h-screen bg-background" data-ocid="leaderboard.page">
      {/* Header */}
      <div className="bg-card border-b border-border">
        <div className="max-w-3xl mx-auto px-4 py-8">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-accent/10 glow-accent">
                <Trophy className="w-6 h-6 text-accent" />
              </div>
              <h1 className="text-2xl font-display font-bold text-foreground">
                $UBT Leaderboard
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Top {TOP_N} holders ranked by balance. Updated in real time.
            </p>
          </motion.div>

          {/* Stats strip */}
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-background rounded-lg border border-border px-4 py-3">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                <Users className="w-3.5 h-3.5" />
                Total holders
              </div>
              {isLoading ? (
                <Skeleton className="h-6 w-16" />
              ) : (
                <p
                  className="font-mono font-semibold text-lg text-foreground"
                  data-ocid="leaderboard.total_holders"
                >
                  {totalHolders.toLocaleString()}
                </p>
              )}
            </div>

            <div className="bg-background rounded-lg border border-border px-4 py-3">
              <div className="text-muted-foreground text-xs mb-1">
                Circulating supply
              </div>
              {isLoading ? (
                <Skeleton className="h-6 w-28" />
              ) : (
                <p
                  className="font-mono font-semibold text-lg text-foreground"
                  data-ocid="leaderboard.circulating_supply"
                >
                  {formatUBT(circulatingSupply)}
                  <span className="ml-1 text-xs text-muted-foreground">
                    $UBT
                  </span>
                </p>
              )}
            </div>

            <div className="bg-background rounded-lg border border-border px-4 py-3 col-span-2 sm:col-span-1">
              <div className="text-muted-foreground text-xs mb-1">
                Total supply
              </div>
              <p className="font-mono font-semibold text-lg text-foreground">
                15,000,000
                <span className="ml-1 text-xs text-muted-foreground">$UBT</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="max-w-3xl mx-auto px-4 py-6">
        <div
          className="bg-card border border-border rounded-xl overflow-hidden"
          data-ocid="leaderboard.table"
        >
          {/* Column headers */}
          <div className="grid grid-cols-[3rem_1fr_auto_auto] gap-4 px-4 py-2 bg-muted/40 border-b border-border">
            <span className="text-xs text-muted-foreground text-center">#</span>
            <span className="text-xs text-muted-foreground">Address</span>
            <span className="text-xs text-muted-foreground text-right">
              Balance
            </span>
            <span className="text-xs text-muted-foreground text-right min-w-[4.5rem]">
              % Supply
            </span>
          </div>

          {/* Loading skeletons */}
          {isLoading && (
            <div data-ocid="leaderboard.loading_state">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <RowSkeleton key={`skeleton-${n}`} index={n - 1} />
              ))}
            </div>
          )}

          {/* Empty state */}
          {!isLoading && sorted.length === 0 && (
            <div
              className="flex flex-col items-center gap-3 py-16 text-center px-4"
              data-ocid="leaderboard.empty_state"
            >
              <Trophy className="w-12 h-12 text-muted-foreground/40" />
              <p className="text-base font-semibold text-foreground">
                No holders yet
              </p>
              <p className="text-sm text-muted-foreground max-w-xs">
                Be the first to claim $UBT from the faucet!
              </p>
            </div>
          )}

          {/* Rows */}
          {!isLoading &&
            sorted.map((account, i) => (
              <HolderRow
                key={account.principal.toString()}
                account={account}
                rank={i + 1}
              />
            ))}

          {/* Footer: if more than 50 exist */}
          {!isLoading && (accounts?.length ?? 0) > TOP_N && (
            <div className="px-4 py-3 bg-muted/20 text-center">
              <p className="text-xs text-muted-foreground">
                Showing top {TOP_N} of{" "}
                <span className="font-semibold text-foreground">
                  {accounts!.length.toLocaleString()}
                </span>{" "}
                holders
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
