import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAllAccounts } from "@/hooks/useAccount";
import { useChain, useChainStatus } from "@/hooks/useChain";
import type { Block, Transaction } from "@/types";
import { useSearch } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Coins,
  Cpu,
  Hash,
  Layers,
  Link2,
  RefreshCw,
  ShieldCheck,
  ShieldX,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

const BLOCKS_PER_PAGE = 50;

function truncate(s: string, head = 8, tail = 6): string {
  if (!s || s.length <= head + tail + 3) return s;
  return `${s.slice(0, head)}\u2026${s.slice(-tail)}`;
}
function formatAddress(principal: string): string {
  return `ubt_${principal}`;
}

function formatTs(ns: bigint): string {
  const ms = Number(ns / BigInt(1_000_000));
  return new Date(ms).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function formatUBT(amount: bigint): string {
  return Number(amount).toLocaleString("en-US", { maximumFractionDigits: 0 });
}

// ── Tx Row (block details) ────────────────────────────────────────────────────
function TxRow({ tx }: { tx: Transaction }) {
  return (
    <div className="grid grid-cols-[1fr_1fr_auto_auto] gap-x-3 gap-y-1 py-2 border-b border-border/40 last:border-0 text-sm">
      <div className="min-w-0">
        <span className="text-muted-foreground text-xs uppercase tracking-wide block mb-0.5">
          From
        </span>
        <span
          className="font-mono text-xs text-foreground/80 truncate block"
          title={formatAddress(tx.sender.toString())}
        >
          {truncate(formatAddress(tx.sender.toString()), 14, 6)}
        </span>
      </div>
      <div className="min-w-0">
        <span className="text-muted-foreground text-xs uppercase tracking-wide block mb-0.5">
          To
        </span>
        <span
          className="font-mono text-xs text-foreground/80 truncate block"
          title={formatAddress(tx.receiver.toString())}
        >
          {truncate(formatAddress(tx.receiver.toString()), 14, 6)}
        </span>
      </div>
      <div className="text-right">
        <span className="text-muted-foreground text-xs uppercase tracking-wide block mb-0.5">
          Amount
        </span>
        <span className="font-mono text-xs text-accent font-semibold">
          {formatUBT(tx.amount)} UBT
        </span>
      </div>
      <div className="text-right">
        <span className="text-muted-foreground text-xs uppercase tracking-wide block mb-0.5">
          Memo
        </span>
        <span className="text-xs text-muted-foreground">
          {tx.memo ?? "\u2014"}
        </span>
      </div>
    </div>
  );
}

// ── Block Card ────────────────────────────────────────────────────────────────
function BlockCard({
  block,
  index: displayIndex,
  highlighted,
}: { block: Block; index: number; highlighted?: boolean }) {
  const [expanded, setExpanded] = useState(highlighted ?? false);
  const cardRef = useRef<HTMLDivElement>(null);
  const isGenesis = block.index === BigInt(0);

  useEffect(() => {
    if (highlighted && cardRef.current) {
      const t = setTimeout(() => {
        cardRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 400);
      return () => clearTimeout(t);
    }
  }, [highlighted]);

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(displayIndex * 0.04, 0.6) }}
      data-ocid={`explorer.block.item.${displayIndex + 1}`}
      className={[
        "rounded-xl border transition-smooth overflow-hidden",
        highlighted
          ? "border-accent ring-2 ring-accent/40 bg-accent/5 shadow-[0_0_20px_oklch(var(--accent)/0.25)]"
          : isGenesis
            ? "border-accent/60 bg-accent/5 glow-accent"
            : "border-border/60 bg-card hover:border-accent/30 hover:bg-card/80",
      ].join(" ")}
    >
      {/* Block header row */}
      <button
        type="button"
        data-ocid={`explorer.block.toggle.${displayIndex + 1}`}
        className="w-full text-left px-5 py-4 flex items-center gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
      >
        <div className="flex-shrink-0">
          <div
            className={[
              "w-10 h-10 rounded-lg flex items-center justify-center font-mono text-sm font-bold",
              isGenesis
                ? "bg-accent/20 text-accent"
                : "bg-muted text-muted-foreground",
            ].join(" ")}
          >
            #{block.index.toString()}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-foreground">
              Block #{block.index.toString()}
            </span>
            {isGenesis && (
              <Badge
                variant="outline"
                className="border-accent/60 text-accent text-xs px-2 py-0"
              >
                Genesis Block
              </Badge>
            )}
            <span className="text-muted-foreground text-xs">
              {block.transactions.length} tx
            </span>
          </div>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <span className="font-mono text-xs text-muted-foreground">
              {formatTs(block.timestamp)}
            </span>
            <span className="flex items-center gap-1 font-mono text-xs text-foreground/60">
              <Hash size={11} className="text-accent/70" />
              {truncate(block.hash, 8, 6)}
            </span>
          </div>
        </div>

        <div className="flex-shrink-0 text-muted-foreground">
          {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {/* Expanded details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 border-t border-border/40 pt-4 space-y-4">
              {/* Full hashes */}
              <div className="grid grid-cols-1 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-wide">
                    <Hash size={12} className="text-accent" />
                    Block Hash
                  </div>
                  <p className="font-mono text-xs text-foreground/80 break-all bg-muted/40 rounded px-3 py-2">
                    {block.hash}
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-wide">
                    <Link2 size={12} className="text-primary/70" />
                    Previous Hash
                  </div>
                  <p className="font-mono text-xs text-foreground/60 break-all bg-muted/40 rounded px-3 py-2">
                    {isGenesis
                      ? "\u2014  (genesis block, no predecessor)"
                      : block.previousHash}
                  </p>
                </div>
              </div>

              {/* Nonce */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-wide">
                  <Cpu size={12} className="text-primary/70" />
                  Nonce
                </div>
                <span className="font-mono text-xs text-foreground/80 bg-muted/40 px-2 py-1 rounded">
                  {block.nonce.toString()}
                </span>
              </div>

              {/* Transactions */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-wide">
                  <Layers size={12} className="text-accent/80" />
                  Transactions ({block.transactions.length})
                </div>
                {block.transactions.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic py-2">
                    No transactions in this block.
                  </p>
                ) : (
                  <div className="bg-muted/30 rounded-lg px-3 py-1">
                    {block.transactions.map((tx) => (
                      <TxRow key={tx.id} tx={tx} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Chain Stats Bar ───────────────────────────────────────────────────────────
function ChainStatsBar({
  totalBlocks,
  totalTxCount,
  totalCirculation,
  loading,
}: {
  totalBlocks: number;
  totalTxCount: number;
  totalCirculation: bigint;
  loading: boolean;
}) {
  const stats = [
    {
      icon: <Layers size={16} className="text-accent" />,
      label: "Total Blocks",
      value: totalBlocks.toLocaleString(),
    },
    {
      icon: <ArrowLeftRight size={16} className="text-primary" />,
      label: "Total Transactions",
      value: totalTxCount.toLocaleString(),
    },
    {
      icon: <Coins size={16} className="text-accent" />,
      label: "$UBT in Circulation",
      value: `${formatUBT(totalCirculation)} UBT`,
    },
  ];

  return (
    <div
      data-ocid="explorer.chain_stats.panel"
      className="grid grid-cols-1 sm:grid-cols-3 gap-3"
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-xl border border-border/60 bg-card px-5 py-4 flex items-center gap-3"
        >
          <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
            {stat.icon}
          </div>
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">
              {stat.label}
            </p>
            {loading ? (
              <Skeleton className="h-5 w-24 mt-1" />
            ) : (
              <p className="font-mono font-bold text-foreground text-base">
                {stat.value}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Chain Status Banner ───────────────────────────────────────────────────────
function ChainStatusBanner({
  isValid,
  totalBlocks,
  latestHash,
  errors,
}: {
  isValid: boolean;
  totalBlocks: bigint;
  latestHash: string;
  errors: string[];
}) {
  return (
    <div
      data-ocid="explorer.chain_status.panel"
      className={[
        "rounded-xl border px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4 transition-smooth",
        isValid
          ? "border-accent/50 bg-accent/5 glow-accent"
          : "border-destructive/50 bg-destructive/5",
      ].join(" ")}
    >
      <div className="flex items-center gap-3">
        {isValid ? (
          <ShieldCheck size={28} className="text-accent flex-shrink-0" />
        ) : (
          <ShieldX size={28} className="text-destructive flex-shrink-0" />
        )}
        <div>
          <p
            className={[
              "font-semibold text-base",
              isValid ? "text-accent" : "text-destructive",
            ].join(" ")}
          >
            {isValid ? "Chain Valid" : "Chain Invalid"}
          </p>
          {!isValid && errors.length > 0 && (
            <p className="text-xs text-destructive/80 mt-0.5">{errors[0]}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-6 sm:ml-auto flex-wrap">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            Total Blocks
          </p>
          <p className="font-mono text-lg font-bold text-foreground">
            {totalBlocks.toString()}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            Latest Hash
          </p>
          <p className="font-mono text-sm text-foreground/80 truncate max-w-[200px]">
            {truncate(latestHash, 10, 8)}
          </p>
        </div>
        {isValid ? (
          <CheckCircle2 size={20} className="text-accent" />
        ) : (
          <AlertTriangle size={20} className="text-destructive" />
        )}
      </div>
    </div>
  );
}

// ── Recent Tx Row ─────────────────────────────────────────────────────────────
function RecentTxRow({
  tx,
  index,
}: { tx: Transaction & { blockIndex: bigint }; index: number }) {
  return (
    <div
      data-ocid={`explorer.recent_tx.item.${index + 1}`}
      className="grid grid-cols-[1fr_1fr_auto_auto_auto] gap-x-3 gap-y-0.5 py-3 border-b border-border/30 last:border-0 text-sm hover:bg-muted/20 rounded px-2 transition-colors"
    >
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">
          From
        </p>
        <p
          className="font-mono text-xs text-foreground/80 truncate"
          title={formatAddress(tx.sender.toString())}
        >
          {truncate(formatAddress(tx.sender.toString()), 12, 5)}
        </p>
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">
          To
        </p>
        <p
          className="font-mono text-xs text-foreground/80 truncate"
          title={formatAddress(tx.receiver.toString())}
        >
          {truncate(formatAddress(tx.receiver.toString()), 12, 5)}
        </p>
      </div>
      <div className="text-right">
        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">
          Amount
        </p>
        <p className="font-mono text-xs text-accent font-semibold">
          {formatUBT(tx.amount)}&nbsp;UBT
        </p>
      </div>
      <div className="text-right">
        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">
          Memo
        </p>
        <p className="text-xs text-muted-foreground truncate max-w-[80px]">
          {tx.memo ?? "\u2014"}
        </p>
      </div>
      <div className="text-right">
        <p className="text-xs text-muted-foreground uppercase tracking-wide mb-0.5">
          Block
        </p>
        <p className="font-mono text-xs text-foreground/60">
          #{tx.blockIndex.toString()}
        </p>
      </div>
    </div>
  );
}

// ── Recent Transactions Panel ─────────────────────────────────────────────────
function RecentTransactionsPanel({
  transactions,
  loading,
}: {
  transactions: (Transaction & { blockIndex: bigint })[];
  loading: boolean;
}) {
  const recent = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => (a.timestamp > b.timestamp ? -1 : 1))
        .slice(0, 10),
    [transactions],
  );

  return (
    <div
      data-ocid="explorer.recent_tx.panel"
      className="rounded-xl border border-border/60 bg-card overflow-hidden"
    >
      <div className="flex items-center gap-2 px-5 py-4 border-b border-border/40">
        <ArrowLeftRight size={16} className="text-accent/80" />
        <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Recent Transactions
        </h2>
        {!loading && (
          <Badge
            variant="outline"
            className="border-accent/30 text-accent text-xs ml-auto"
          >
            Latest {Math.min(recent.length, 10)}
          </Badge>
        )}
      </div>

      {loading ? (
        <div
          data-ocid="explorer.recent_tx.loading_state"
          className="p-5 space-y-3"
        >
          {[...Array(5)].map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : recent.length === 0 ? (
        <div
          data-ocid="explorer.recent_tx.empty_state"
          className="px-5 py-10 flex flex-col items-center gap-3 text-center"
        >
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
            <ArrowLeftRight size={20} className="text-muted-foreground" />
          </div>
          <p className="text-sm text-muted-foreground">
            No transactions recorded on the chain yet.
          </p>
        </div>
      ) : (
        <div className="px-3 py-1">
          {recent.map((tx, i) => (
            <RecentTxRow key={tx.id} tx={tx} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Pagination ────────────────────────────────────────────────────────────────
function Pagination({
  page,
  totalPages,
  onPrev,
  onNext,
}: {
  page: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div
      data-ocid="explorer.pagination.panel"
      className="flex items-center justify-center gap-3 py-2"
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onPrev}
        disabled={page === 0}
        data-ocid="explorer.pagination_prev"
        className="gap-1.5 border-border/60 hover:border-accent/40"
      >
        <ChevronLeft size={14} />
        Prev
      </Button>
      <span className="text-sm text-muted-foreground font-mono">
        Page {page + 1} / {totalPages}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onNext}
        disabled={page >= totalPages - 1}
        data-ocid="explorer.pagination_next"
        className="gap-1.5 border-border/60 hover:border-accent/40"
      >
        Next
        <ChevronRight size={14} />
      </Button>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function ExplorerPage() {
  const [blockPage, setBlockPage] = useState(0);
  // Read ?block=N from query string
  const search = useSearch({ strict: false }) as { block?: string };
  const targetBlockIndex =
    search?.block !== undefined ? Number(search.block) : null;

  const {
    data: blocks,
    isLoading: blocksLoading,
    refetch: refetchBlocks,
  } = useChain();

  const {
    data: status,
    isLoading: statusLoading,
    isFetching: statusFetching,
    refetch: refetchStatus,
  } = useChainStatus();

  const { data: accounts, isLoading: accountsLoading } = useAllAccounts();

  const sorted = useMemo(
    () =>
      blocks ? [...blocks].sort((a, b) => (a.index > b.index ? -1 : 1)) : [],
    [blocks],
  );

  const allTransactions = useMemo(
    () =>
      sorted.flatMap((b) =>
        b.transactions.map((tx) => ({ ...tx, blockIndex: b.index })),
      ),
    [sorted],
  );

  const totalCirculation = useMemo(
    () =>
      accounts
        ? accounts.reduce((sum, a) => sum + a.balance, BigInt(0))
        : BigInt(0),
    [accounts],
  );

  const totalPages = Math.ceil(sorted.length / BLOCKS_PER_PAGE);
  const pagedBlocks = sorted.slice(
    blockPage * BLOCKS_PER_PAGE,
    (blockPage + 1) * BLOCKS_PER_PAGE,
  );

  // When a target block is specified, jump to its page
  useEffect(() => {
    if (targetBlockIndex === null || !sorted.length) return;
    const idx = sorted.findIndex((b) => Number(b.index) === targetBlockIndex);
    if (idx >= 0) {
      const targetPage = Math.floor(idx / BLOCKS_PER_PAGE);
      setBlockPage(targetPage);
    }
  }, [targetBlockIndex, sorted]);

  // Reset to page 0 when blocks reload
  function handleValidate() {
    setBlockPage(0);
    void refetchStatus();
    void refetchBlocks();
  }

  const statsLoading = blocksLoading || accountsLoading;

  return (
    <div
      data-ocid="explorer.page"
      className="max-w-4xl mx-auto px-4 py-8 space-y-6"
    >
      {/* Page header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground tracking-tight">
            Block Explorer
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Inspect the Ubuntium ($UBT) blockchain in real time.
          </p>
        </div>
        <Button
          data-ocid="explorer.validate_button"
          variant="outline"
          size="sm"
          onClick={handleValidate}
          disabled={statusFetching || blocksLoading}
          className="gap-2 border-accent/40 text-accent hover:bg-accent/10 hover:text-accent"
        >
          <RefreshCw
            size={14}
            className={statusFetching ? "animate-spin" : ""}
          />
          {statusFetching ? "Validating\u2026" : "Validate Chain"}
        </Button>
      </div>

      {/* Chain Stats */}
      <ChainStatsBar
        totalBlocks={sorted.length}
        totalTxCount={allTransactions.length}
        totalCirculation={totalCirculation}
        loading={statsLoading}
      />

      {/* Chain Status Banner */}
      {statusLoading ? (
        <div data-ocid="explorer.status.loading_state">
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : status ? (
        <ChainStatusBanner
          isValid={status.isValid}
          totalBlocks={status.totalBlocks}
          latestHash={status.latestHash}
          errors={status.errors}
        />
      ) : (
        <div
          data-ocid="explorer.status.error_state"
          className="rounded-xl border border-border/40 bg-card px-5 py-4 flex items-center gap-3 text-muted-foreground text-sm"
        >
          <AlertTriangle size={18} className="text-destructive" />
          Unable to fetch chain status. The chain may still be initializing.
        </div>
      )}

      {/* Block list */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Layers size={16} className="text-accent/80" />
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            Blocks
          </h2>
          {!blocksLoading && sorted.length > 0 && (
            <Badge
              variant="outline"
              className="border-accent/30 text-accent text-xs ml-auto"
            >
              {sorted.length} total
            </Badge>
          )}
        </div>

        {blocksLoading ? (
          <div data-ocid="explorer.blocks.loading_state" className="space-y-3">
            {[...Array(4)].map((_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholders
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div
            data-ocid="explorer.blocks.empty_state"
            className="rounded-xl border border-border/40 bg-card px-5 py-12 flex flex-col items-center gap-4 text-center"
          >
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
              <Layers size={24} className="text-muted-foreground" />
            </div>
            <div>
              <p className="font-semibold text-foreground">
                Chain not initialized
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                No blocks found on the Ubuntium chain yet.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div data-ocid="explorer.blocks.list" className="space-y-3">
              {pagedBlocks.map((block, i) => (
                <BlockCard
                  key={block.index.toString()}
                  block={block}
                  index={blockPage * BLOCKS_PER_PAGE + i}
                  highlighted={
                    targetBlockIndex !== null &&
                    Number(block.index) === targetBlockIndex
                  }
                />
              ))}
            </div>
            <Pagination
              page={blockPage}
              totalPages={totalPages}
              onPrev={() => setBlockPage((p) => Math.max(0, p - 1))}
              onNext={() =>
                setBlockPage((p) => Math.min(totalPages - 1, p + 1))
              }
            />
          </>
        )}
      </div>

      {/* Recent Transactions */}
      <RecentTransactionsPanel
        transactions={allTransactions}
        loading={blocksLoading}
      />
    </div>
  );
}
