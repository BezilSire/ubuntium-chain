import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAccount,
  useAllAccounts,
  useMyTransactions,
  useTransfer,
} from "@/hooks/useAccount";
import {
  useAvailableBalance,
  useCoinLocks,
  useLockCoins,
  useReleaseVested,
  useUnlockCoins,
  useVestingSchedules,
} from "@/hooks/useVesting";
import type { CoinLock, Transaction, VestingSchedule } from "@/types";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Lock,
  LockOpen,
  QrCode,
  RefreshCw,
  Send,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

function formatBalance(balance: bigint): string {
  // 1 UBT = 1 unit — no decimal conversion needed
  return Number(balance).toLocaleString("en-US");
}

function formatTimestamp(ts: bigint): string {
  const ms = Number(ts) / 1_000_000;
  return new Date(ms).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatAddress(principal: string): string {
  return `ubt_${principal}`;
}

function truncatePrincipal(p: string): string {
  if (p.length <= 16) return p;
  return `${p.slice(0, 8)}…${p.slice(-6)}`;
}

// ─── Vesting helpers ───────────────────────────────────────────────────
const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

function vestingProgress(schedule: VestingSchedule): {
  cliffDone: boolean;
  cliffRemainingMs: number;
  releasedPct: number;
  releasablePct: number;
  cliffPct: number;
  releasePct: number;
} {
  const now = Date.now();
  const startMs = Number(schedule.startTime) / 1_000_000;
  const cliffMs = startMs + Number(schedule.cliffMonths) * MONTH_MS;
  const endMs = startMs + Number(schedule.vestingMonths) * MONTH_MS;
  const cliffDone = now >= cliffMs;
  const cliffRemainingMs = cliffDone ? 0 : cliffMs - now;
  const total = Number(schedule.totalAmount);
  const released = Number(schedule.released);
  const releasedPct = total > 0 ? (released / total) * 100 : 0;
  const cliffPct =
    (Number(schedule.cliffMonths) / Number(schedule.vestingMonths)) * 100;
  const releasePct = 100 - cliffPct;
  const elapsed = Math.max(0, now - cliffMs);
  const releaseDuration = endMs - cliffMs;
  const releasablePct =
    cliffDone && releaseDuration > 0
      ? Math.min(100, (elapsed / releaseDuration) * 100)
      : 0;
  return {
    cliffDone,
    cliffRemainingMs,
    releasedPct,
    releasablePct,
    cliffPct,
    releasePct,
  };
}

function msToCountdown(ms: number): string {
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  if (days > 0) return `${days}d ${hours}h`;
  const mins = Math.floor((ms % 3_600_000) / 60_000);
  return `${hours}h ${mins}m`;
}

function formatUnlockDate(ts: bigint): string {
  const ms = Number(ts) / 1_000_000;
  return new Date(ms).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function isLockExpired(lock: CoinLock): boolean {
  return Date.now() >= Number(lock.unlockTime) / 1_000_000;
}

// ─── Vesting schedule row ──────────────────────────────────────────────
function VestingRow({
  schedule,
  index,
}: { schedule: VestingSchedule; index: number }) {
  const {
    cliffDone,
    cliffRemainingMs,
    releasedPct,
    releasablePct,
    cliffPct,
    releasePct,
  } = vestingProgress(schedule);
  const remaining = schedule.totalAmount - schedule.released;

  return (
    <div
      className="space-y-2.5 py-4 border-b border-border last:border-0"
      data-ocid={`vesting.item.${index}`}
    >
      {/* amounts row */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-bold text-foreground">
              {Number(schedule.totalAmount).toLocaleString()}{" "}
              <span className="text-xs text-muted-foreground font-normal">
                $UBT total
              </span>
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
            <span>
              Released:{" "}
              <span className="text-accent">
                {Number(schedule.released).toLocaleString()}
              </span>
            </span>
            <span>
              Remaining:{" "}
              <span className="text-foreground">
                {Number(remaining).toLocaleString()}
              </span>
            </span>
          </div>
        </div>
        <Badge
          variant="outline"
          className={`text-xs px-2 h-6 border-0 ${
            cliffDone
              ? "bg-accent/10 text-accent"
              : "bg-destructive/10 text-destructive"
          }`}
        >
          {cliffDone ? (
            <>
              <Lock className="w-3 h-3 mr-1" /> Cliff ended
            </>
          ) : (
            <>
              <Clock className="w-3 h-3 mr-1" />{" "}
              {msToCountdown(cliffRemainingMs)} to cliff
            </>
          )}
        </Badge>
      </div>

      {/* timeline bar */}
      <div className="vesting-timeline">
        {/* cliff phase */}
        <div
          className="vesting-phase vesting-cliff"
          style={{ left: 0, width: `${cliffPct}%` }}
          title={`Cliff: ${schedule.cliffMonths.toString()} months`}
        >
          {cliffPct > 12 ? "Cliff" : ""}
        </div>
        {/* released portion within release phase */}
        {cliffDone && releasedPct > 0 && (
          <div
            className="vesting-phase bg-accent/40 text-accent"
            style={{
              left: `${cliffPct}%`,
              width: `${Math.min(releasePct, (releasedPct / 100) * releasePct)}%`,
            }}
          />
        )}
        {/* releasable (unlocked but not yet claimed) */}
        {cliffDone && releasablePct > (releasedPct / 100) * releasePct && (
          <div
            className="vesting-phase vesting-release"
            style={{
              left: `${cliffPct + (releasedPct / 100) * releasePct}%`,
              width: `${releasablePct - (releasedPct / 100) * releasePct}%`,
            }}
          />
        )}
      </div>

      {/* meta */}
      <div className="flex items-center gap-4 font-mono text-[10px] text-muted-foreground/70">
        <span>Vesting: {schedule.vestingMonths.toString()} months</span>
        <span>Cliff: {schedule.cliffMonths.toString()} months</span>
      </div>
    </div>
  );
}

// ─── Lock row ──────────────────────────────────────────────────────────
function LockRow({
  lock,
  index,
  onUnlock,
  isUnlocking,
}: {
  lock: CoinLock;
  index: number;
  onUnlock: () => void;
  isUnlocking: boolean;
}) {
  const expired = isLockExpired(lock);
  return (
    <div
      className="flex items-center gap-4 py-3.5 border-b border-border last:border-0"
      data-ocid={`lock.item.${index}`}
    >
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 border ${
          expired
            ? "bg-accent/10 border-accent/30 text-accent"
            : "bg-muted/40 border-border text-muted-foreground"
        }`}
      >
        {expired ? (
          <LockOpen className="w-4 h-4" />
        ) : (
          <Lock className="w-4 h-4" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-mono text-sm font-bold text-foreground">
          {Number(lock.amount).toLocaleString()}{" "}
          <span className="text-xs font-normal text-muted-foreground">
            $UBT
          </span>
        </div>
        <div className="font-mono text-xs text-muted-foreground mt-0.5">
          {expired ? (
            <span className="text-accent">Unlockable now</span>
          ) : (
            <span>Unlocks {formatUnlockDate(lock.unlockTime)}</span>
          )}
        </div>
      </div>
      {expired && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="text-xs border-accent/40 text-accent hover:bg-accent hover:text-accent-foreground gap-1.5"
          onClick={onUnlock}
          disabled={isUnlocking}
          data-ocid={`lock.unlock_button.${index}`}
        >
          {isUnlocking ? (
            <RefreshCw className="w-3 h-3 animate-spin" />
          ) : (
            <LockOpen className="w-3 h-3" />
          )}
          Unlock
        </Button>
      )}
    </div>
  );
}

type ConfirmState = {
  blockIndex: bigint;
  blockHash: string;
  amount: string;
};

type FieldErrors = {
  receiver?: string;
  amount?: string;
};

function TxRow({
  tx,
  myPrincipal,
  index,
}: { tx: Transaction; myPrincipal: string; index: number }) {
  const isSent = tx.sender.toString() === myPrincipal;
  const counterpart = isSent ? tx.receiver.toString() : tx.sender.toString();
  const memo = tx.memo ?? null;

  return (
    <Link
      to="/explorer"
      search={{ block: tx.blockIndex.toString() }}
      className="flex items-center gap-4 py-3.5 border-b border-border last:border-0 group cursor-pointer hover:bg-accent/5 rounded-lg px-2 -mx-2 transition-colors duration-200"
      data-ocid={`tx.item.${index}`}
    >
      {/* Direction icon */}
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 border ${
          isSent
            ? "bg-destructive/10 border-destructive/30 text-destructive"
            : "bg-accent/10 border-accent/30 text-accent"
        }`}
      >
        {isSent ? (
          <ArrowUpRight className="w-4 h-4" />
        ) : (
          <ArrowDownLeft className="w-4 h-4" />
        )}
      </div>

      {/* Counterparty + memo */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className={`text-xs font-mono px-1.5 py-0 h-5 border-0 ${
              isSent
                ? "bg-destructive/10 text-destructive"
                : "bg-accent/10 text-accent"
            }`}
          >
            {isSent ? "SENT" : "RECEIVED"}
          </Badge>
          {memo && (
            <span className="text-xs text-muted-foreground truncate max-w-[100px] italic">
              {memo}
            </span>
          )}
        </div>
        <div
          className="font-mono text-xs text-muted-foreground truncate mt-0.5"
          title={formatAddress(counterpart)}
        >
          {truncatePrincipal(formatAddress(counterpart))}
        </div>
      </div>

      {/* Amount + meta */}
      <div className="text-right flex-shrink-0 space-y-0.5">
        <div
          className={`font-mono font-bold text-sm ${
            isSent ? "text-destructive" : "text-accent"
          }`}
        >
          {isSent ? "-" : "+"}
          {formatBalance(tx.amount)}{" "}
          <span className="text-xs font-normal text-muted-foreground">
            $UBT
          </span>
        </div>
        <div className="flex items-center justify-end gap-2">
          <span className="font-mono text-[10px] text-muted-foreground/60">
            Block #{tx.blockIndex.toString()}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {formatTimestamp(tx.timestamp)}
          </span>
        </div>
        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <span className="text-[10px] text-accent font-medium">
            View block
          </span>
          <ExternalLink className="w-3 h-3 text-accent" />
        </div>
      </div>
    </Link>
  );
}

function BalancePulse() {
  return (
    <span className="relative inline-flex">
      <span
        className="absolute inset-0 rounded-full animate-ping"
        style={{
          background: "oklch(var(--accent) / 0.25)",
          animationDuration: "2.5s",
        }}
      />
      <span
        className="relative w-2 h-2 rounded-full"
        style={{ background: "oklch(var(--accent))" }}
      />
    </span>
  );
}

export function WalletPage() {
  const { identity } = useInternetIdentity();
  const myPrincipal = identity?.getPrincipal().toText() ?? "";
  const {
    data: account,
    isLoading: accountLoading,
    error: accountError,
  } = useAccount();
  const { data: allAccounts } = useAllAccounts();
  const { data: txs, isLoading: txsLoading } = useMyTransactions();
  const transfer = useTransfer();
  const { data: availableBalance } = useAvailableBalance();
  const { data: vestingSchedules, isLoading: vestingLoading } =
    useVestingSchedules();
  const { data: coinLocks, isLoading: locksLoading } = useCoinLocks();
  const releaseVested = useReleaseVested();
  const unlockCoins = useUnlockCoins();
  const lockCoins = useLockCoins();

  const [receiver, setReceiver] = useState("");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [showSend, setShowSend] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showReceive, setShowReceive] = useState(false);
  const [copiedFull, setCopiedFull] = useState(false);

  // Lock form state
  const [lockAmount, setLockAmount] = useState("");
  const [lockDate, setLockDate] = useState("");
  const [lockError, setLockError] = useState<string | null>(null);
  const [showLockForm, setShowLockForm] = useState(false);

  function validateFields(): boolean {
    const errors: FieldErrors = {};
    if (!receiver.trim()) {
      errors.receiver = "Recipient principal is required.";
    }
    const amountNum = Number.parseFloat(amount);
    if (!amount || Number.isNaN(amountNum) || amountNum <= 0) {
      errors.amount = "Enter a positive amount.";
    } else if (!Number.isInteger(amountNum)) {
      errors.amount = "Amount must be a whole number (no decimals).";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setSendError(null);
    setConfirmState(null);
    if (!validateFields()) return;

    const amountNum = Number.parseFloat(amount);
    const amountBigint = BigInt(Math.round(amountNum));
    try {
      const result = await transfer.mutateAsync({
        receiver: receiver.trim(),
        amount: amountBigint,
        memo,
      });
      if ("ok" in result) {
        const block = result.ok;
        setConfirmState({
          blockIndex: block.index,
          blockHash: block.hash,
          amount: formatBalance(amountBigint),
        });
        toast.success(
          `Block #${block.index} mined! ${formatBalance(amountBigint)} $UBT sent.`,
        );
        setReceiver("");
        setAmount("");
        setMemo("");
        setFieldErrors({});
      } else {
        setSendError(result.err);
      }
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "Transfer failed");
    }
  }

  function handleCopyPrincipal() {
    if (!myPrincipal) return;
    navigator.clipboard.writeText(formatAddress(myPrincipal));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Address copied!");
  }

  function handleCopyFull() {
    if (!myPrincipal) return;
    navigator.clipboard.writeText(formatAddress(myPrincipal));
    setCopiedFull(true);
    setTimeout(() => setCopiedFull(false), 2500);
    toast.success("Address copied!");
  }

  function handleCancelSend() {
    setShowSend(false);
    setConfirmState(null);
    setSendError(null);
    setFieldErrors({});
    setReceiver("");
    setAmount("");
    setMemo("");
  }

  async function handleReleaseVested() {
    try {
      const result = await releaseVested.mutateAsync();
      if ("ok" in result) {
        toast.success(
          `Released ${Number(result.ok).toLocaleString()} $UBT from vesting!`,
        );
      } else {
        toast.error(result.err);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Release failed");
    }
  }

  async function handleUnlockCoins() {
    try {
      const result = await unlockCoins.mutateAsync();
      if ("ok" in result) {
        toast.success(`Unlocked ${Number(result.ok).toLocaleString()} $UBT!`);
      } else {
        toast.error(result.err);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unlock failed");
    }
  }

  async function handleLockCoins(e: React.FormEvent) {
    e.preventDefault();
    setLockError(null);
    const amountNum = Number.parseFloat(lockAmount);
    if (
      !lockAmount ||
      Number.isNaN(amountNum) ||
      amountNum <= 0 ||
      !Number.isInteger(amountNum)
    ) {
      setLockError("Enter a valid whole number amount.");
      return;
    }
    if (!lockDate) {
      setLockError("Select an unlock date.");
      return;
    }
    const unlockMs = new Date(lockDate).getTime();
    if (unlockMs <= Date.now()) {
      setLockError("Unlock date must be in the future.");
      return;
    }
    const unlockTimeNs = BigInt(unlockMs) * BigInt(1_000_000);
    try {
      const result = await lockCoins.mutateAsync({
        amount: BigInt(Math.round(amountNum)),
        unlockTime: unlockTimeNs,
      });
      if ("ok" in result) {
        toast.success(
          `${amountNum.toLocaleString()} $UBT locked until ${new Date(lockDate).toLocaleDateString()}.`,
        );
        setLockAmount("");
        setLockDate("");
        setShowLockForm(false);
      } else {
        setLockError(result.err);
      }
    } catch (err) {
      setLockError(err instanceof Error ? err.message : "Lock failed");
    }
  }

  // Derived vesting state
  const hasReleasable =
    vestingSchedules?.some((s) => {
      const { cliffDone, releasablePct, releasePct } = vestingProgress(s);
      return (
        cliffDone &&
        releasablePct >
          (Number(s.released) / Number(s.totalAmount)) * releasePct &&
        s.released < s.totalAmount
      );
    }) ?? false;

  const hasExpiredLocks = coinLocks?.some(isLockExpired) ?? false;

  const totalBalance = account?.balance ?? BigInt(0);
  const availBal = availableBalance;
  const showAvailable = availBal !== undefined && availBal !== totalBalance;

  // Real circulating supply = sum of all account balances
  const circulatingSupply =
    allAccounts?.reduce((sum, acc) => sum + Number(acc.balance), 0) ?? 0;

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* ── Balance Card ── */}
      <Card
        className="relative overflow-hidden border-accent/20"
        style={{
          background:
            "linear-gradient(135deg, oklch(var(--card)) 60%, oklch(var(--accent) / 0.06) 100%)",
          boxShadow:
            "0 0 40px oklch(var(--accent) / 0.12), 0 2px 8px oklch(0 0 0 / 0.3)",
        }}
        data-ocid="wallet.balance_card"
      >
        {/* glow ring */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse 70% 50% at 80% 50%, oklch(var(--accent) / 0.08) 0%, transparent 70%)",
          }}
        />

        <CardContent className="relative pt-6 pb-6">
          {accountLoading ? (
            <div className="space-y-3" data-ocid="wallet.loading_state">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-14 w-56" />
              <Skeleton className="h-4 w-72" />
            </div>
          ) : accountError ? (
            <div
              className="flex items-center gap-2 text-destructive text-sm"
              data-ocid="wallet.error_state"
            >
              <XCircle className="w-4 h-4 flex-shrink-0" />
              Failed to load account.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <BalancePulse />
                  <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
                    Total UBT Balance
                  </p>
                </div>
                <span className="font-mono text-[10px] text-muted-foreground/60 bg-muted/40 border border-border/50 px-2 py-0.5 rounded-full">
                  Circulating: {circulatingSupply.toLocaleString()} $UBT
                </span>
              </div>

              <div className="flex items-end gap-3 flex-wrap">
                <span
                  className="font-display font-bold text-5xl md:text-6xl leading-none"
                  style={{
                    color: "oklch(var(--accent))",
                    textShadow: "0 0 32px oklch(var(--accent) / 0.45)",
                  }}
                >
                  {account ? formatBalance(account.balance) : "0"}
                </span>
                <span className="font-mono text-xl font-semibold text-muted-foreground pb-1">
                  $UBT
                </span>
              </div>

              {/* Available balance if different from total */}
              {showAvailable && availBal !== undefined && (
                <div
                  className="flex items-center gap-2 mt-1"
                  data-ocid="wallet.available_balance"
                >
                  <span className="font-mono text-xs text-muted-foreground">
                    Available:
                  </span>
                  <span
                    className="font-mono text-sm font-semibold"
                    style={{ color: "oklch(var(--accent) / 0.85)" }}
                  >
                    {formatBalance(availBal)} $UBT
                  </span>
                  <Badge
                    variant="outline"
                    className="text-[10px] px-1.5 h-4 border-0 bg-muted/40 text-muted-foreground"
                  >
                    spendable
                  </Badge>
                </div>
              )}

              {myPrincipal && (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleCopyPrincipal}
                    className="flex items-center gap-2 group/copy cursor-pointer rounded px-2 py-1 -ml-2 hover:bg-accent/10 transition-colors duration-200"
                    data-ocid="wallet.copy_address_button"
                    title="Click to copy wallet address"
                  >
                    <span className="font-mono text-xs text-muted-foreground group-hover/copy:text-accent transition-colors duration-200 truncate max-w-[200px]">
                      {truncatePrincipal(formatAddress(myPrincipal))}
                    </span>
                    {copied ? (
                      <CheckCircle2 className="w-3 h-3 text-accent flex-shrink-0" />
                    ) : (
                      <Copy className="w-3 h-3 text-muted-foreground/60 group-hover/copy:text-accent flex-shrink-0 transition-colors duration-200" />
                    )}
                    {!copied && (
                      <span className="text-[10px] text-muted-foreground/50 group-hover/copy:text-accent/70 transition-colors duration-200">
                        copy
                      </span>
                    )}
                  </button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-6 px-2 text-[10px] gap-1 border-accent/30 text-accent hover:bg-accent/10"
                    onClick={() => setShowReceive(true)}
                    data-ocid="wallet.receive_button"
                  >
                    <QrCode className="w-3 h-3" />
                    Receive
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>

        <div className="px-6 pb-6">
          <Button
            type="button"
            variant="default"
            className="gap-2"
            style={{
              background: "oklch(var(--accent))",
              color: "oklch(var(--accent-foreground))",
              boxShadow: "0 0 16px oklch(var(--accent) / 0.4)",
            }}
            onClick={() => {
              if (showSend) {
                handleCancelSend();
              } else {
                setShowSend(true);
              }
            }}
            data-ocid="wallet.send_toggle_button"
          >
            <Send className="w-4 h-4" />
            {showSend ? "Cancel" : "Send $UBT"}
          </Button>
        </div>
      </Card>

      {/* ── Receive / QR Modal ── */}
      <Dialog open={showReceive} onOpenChange={setShowReceive}>
        <DialogContent className="max-w-sm" data-ocid="wallet.receive_dialog">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <QrCode className="w-4 h-4 text-accent" />
              Receive $UBT
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-5 py-2">
            {myPrincipal && (
              <div
                className="rounded-xl border-2 border-accent/30 bg-white p-3 shadow-md"
                data-ocid="wallet.qr_code"
              >
                <img
                  src={`https://chart.googleapis.com/chart?cht=qr&chs=200x200&chl=${encodeURIComponent(formatAddress(myPrincipal))}&choe=UTF-8`}
                  alt="Wallet QR Code"
                  width={200}
                  height={200}
                  className="block"
                />
              </div>
            )}
            <div className="w-full space-y-2">
              <p className="text-center text-xs text-muted-foreground">
                Share this address to receive $UBT
              </p>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2.5">
                <span
                  className="flex-1 font-mono text-[11px] text-foreground break-all min-w-0"
                  data-ocid="wallet.full_address_display"
                >
                  {myPrincipal ? formatAddress(myPrincipal) : "—"}
                </span>
                <button
                  type="button"
                  onClick={handleCopyFull}
                  className="flex-shrink-0 rounded p-1.5 hover:bg-accent/10 transition-colors duration-200 text-muted-foreground hover:text-accent"
                  data-ocid="wallet.copy_full_address_button"
                  title="Copy full address"
                >
                  {copiedFull ? (
                    <CheckCircle2 className="w-4 h-4 text-accent" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
              {copiedFull && (
                <p className="text-center text-xs text-accent font-medium">
                  ✓ Address copied to clipboard!
                </p>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Send Form ── */}
      {showSend && (
        <Card className="border-accent/20 bg-card" data-ocid="wallet.send_form">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-display flex items-center gap-2">
              <Send className="w-4 h-4 text-accent" />
              Send Ubuntium
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Success confirmation banner */}
            {confirmState && (
              <div
                className="mb-4 rounded-lg border border-accent/30 bg-accent/10 px-4 py-3 flex flex-col gap-1"
                data-ocid="wallet.success_state"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-accent flex-shrink-0" />
                  <span className="text-sm font-semibold text-accent">
                    {confirmState.amount} $UBT sent successfully!
                  </span>
                </div>
                <div className="font-mono text-xs text-muted-foreground mt-0.5 space-y-0.5 pl-6">
                  <div>Block #{confirmState.blockIndex.toString()} mined</div>
                  <div className="truncate" title={confirmState.blockHash}>
                    Hash: {confirmState.blockHash.slice(0, 24)}…
                  </div>
                </div>
              </div>
            )}

            {/* Error banner */}
            {sendError && (
              <div
                className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 flex items-start gap-2"
                data-ocid="wallet.error_state"
              >
                <XCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                <span className="text-sm text-destructive">{sendError}</span>
              </div>
            )}

            <form onSubmit={handleSend} className="space-y-4" noValidate>
              {/* Recipient */}
              <div className="space-y-1.5">
                <Label htmlFor="receiver">Recipient Principal</Label>
                <Input
                  id="receiver"
                  placeholder="xxxxx-xxxxx-…-xxxxx (principal ID)"
                  value={receiver}
                  onChange={(e) => {
                    setReceiver(e.target.value);
                    if (fieldErrors.receiver) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        receiver: undefined,
                      }));
                    }
                  }}
                  className={`font-mono text-sm ${
                    fieldErrors.receiver
                      ? "border-destructive focus-visible:ring-destructive"
                      : ""
                  }`}
                  data-ocid="wallet.receiver_input"
                />
                {fieldErrors.receiver && (
                  <p
                    className="text-xs text-destructive mt-1"
                    data-ocid="wallet.receiver_field_error"
                  >
                    {fieldErrors.receiver}
                  </p>
                )}
              </div>

              {/* Amount */}
              <div className="space-y-1.5">
                <Label htmlFor="amount">Amount ($UBT)</Label>
                <Input
                  id="amount"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="100"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (fieldErrors.amount) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        amount: undefined,
                      }));
                    }
                  }}
                  className={
                    fieldErrors.amount
                      ? "border-destructive focus-visible:ring-destructive"
                      : ""
                  }
                  data-ocid="wallet.amount_input"
                />
                {fieldErrors.amount && (
                  <p
                    className="text-xs text-destructive mt-1"
                    data-ocid="wallet.amount_field_error"
                  >
                    {fieldErrors.amount}
                  </p>
                )}
              </div>

              {/* Memo */}
              <div className="space-y-1.5">
                <Label htmlFor="memo">
                  Memo{" "}
                  <span className="text-muted-foreground font-normal text-xs">
                    (optional)
                  </span>
                </Label>
                <Input
                  id="memo"
                  placeholder="Payment note…"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  data-ocid="wallet.memo_input"
                />
              </div>

              <Button
                type="submit"
                className="w-full gap-2"
                style={{
                  background: "oklch(var(--accent))",
                  color: "oklch(var(--accent-foreground))",
                }}
                disabled={transfer.isPending}
                data-ocid="wallet.send_submit_button"
              >
                {transfer.isPending ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Mining block…
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" /> Send $UBT
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* ── Vesting Section ── */}
      <Card className="bg-card border-border" data-ocid="vesting.section">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-xs font-mono uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Clock className="w-3.5 h-3.5" />
              Vesting Schedules
            </CardTitle>
            {hasReleasable && (
              <Button
                type="button"
                size="sm"
                className="text-xs gap-1.5 h-7"
                style={{
                  background: "oklch(var(--accent))",
                  color: "oklch(var(--accent-foreground))",
                }}
                onClick={handleReleaseVested}
                disabled={releaseVested.isPending}
                data-ocid="vesting.release_button"
              >
                {releaseVested.isPending ? (
                  <RefreshCw className="w-3 h-3 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3 h-3" />
                )}
                Release Vested
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-4 pt-0">
          {vestingLoading ? (
            <div className="space-y-3" data-ocid="vesting.loading_state">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : !vestingSchedules || vestingSchedules.length === 0 ? (
            <div className="py-8 text-center" data-ocid="vesting.empty_state">
              <p className="text-sm text-muted-foreground">
                No vesting schedules found.
              </p>
            </div>
          ) : (
            <div>
              {vestingSchedules.map((s, i) => (
                <VestingRow key={s.id} schedule={s} index={i + 1} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Locked Coins Section ── */}
      <Card className="bg-card border-border" data-ocid="locks.section">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-xs font-mono uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Lock className="w-3.5 h-3.5" />
              Locked Coins
            </CardTitle>
            <div className="flex items-center gap-2">
              {hasExpiredLocks && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="text-xs h-7 border-accent/40 text-accent hover:bg-accent hover:text-accent-foreground gap-1.5"
                  onClick={handleUnlockCoins}
                  disabled={unlockCoins.isPending}
                  data-ocid="locks.unlock_all_button"
                >
                  {unlockCoins.isPending ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : (
                    <LockOpen className="w-3 h-3" />
                  )}
                  Unlock Expired
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="text-xs h-7 border-border gap-1.5"
                onClick={() => setShowLockForm((v) => !v)}
                data-ocid="locks.toggle_form_button"
              >
                <Lock className="w-3 h-3" />
                {showLockForm ? "Cancel" : "Lock Coins"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-4 pt-0 space-y-4">
          {/* Lock form */}
          {showLockForm && (
            <form
              onSubmit={handleLockCoins}
              className="rounded-lg border border-accent/20 bg-accent/5 p-4 space-y-3"
              data-ocid="locks.lock_form"
            >
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                Lock your $UBT
              </p>
              {lockError && (
                <div
                  className="flex items-center gap-2 text-xs text-destructive"
                  data-ocid="locks.error_state"
                >
                  <XCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  {lockError}
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="lock-amount" className="text-xs">
                  Amount ($UBT)
                </Label>
                <Input
                  id="lock-amount"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="500"
                  value={lockAmount}
                  onChange={(e) => {
                    setLockAmount(e.target.value);
                    if (lockError) setLockError(null);
                  }}
                  className="h-9 text-sm"
                  data-ocid="locks.amount_input"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lock-date" className="text-xs">
                  Unlock Date
                </Label>
                <Input
                  id="lock-date"
                  type="date"
                  min={
                    new Date(Date.now() + 86_400_000)
                      .toISOString()
                      .split("T")[0]
                  }
                  value={lockDate}
                  onChange={(e) => {
                    setLockDate(e.target.value);
                    if (lockError) setLockError(null);
                  }}
                  className="h-9 text-sm"
                  data-ocid="locks.date_input"
                />
              </div>
              <Button
                type="submit"
                size="sm"
                className="w-full gap-2 h-9"
                style={{
                  background: "oklch(var(--accent))",
                  color: "oklch(var(--accent-foreground))",
                }}
                disabled={lockCoins.isPending}
                data-ocid="locks.submit_button"
              >
                {lockCoins.isPending ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
                {lockCoins.isPending ? "Locking…" : "Lock $UBT"}
              </Button>
            </form>
          )}

          {/* Lock list */}
          {locksLoading ? (
            <div className="space-y-3" data-ocid="locks.loading_state">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : !coinLocks || coinLocks.length === 0 ? (
            <div className="py-8 text-center" data-ocid="locks.empty_state">
              <p className="text-sm text-muted-foreground">
                No coin locks active.
              </p>
            </div>
          ) : (
            <div>
              {coinLocks.map((lock, i) => (
                <LockRow
                  key={lock.id}
                  lock={lock}
                  index={i + 1}
                  onUnlock={handleUnlockCoins}
                  isUnlocking={unlockCoins.isPending}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Transaction History ── */}
      <Card
        className="bg-card border-border"
        data-ocid="wallet.tx_history_card"
      >
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
            Transaction History
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 pt-0">
          {txsLoading ? (
            <div className="space-y-3" data-ocid="wallet.tx_loading_state">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !txs || txs.length === 0 ? (
            <div
              className="py-12 text-center space-y-3"
              data-ocid="wallet.tx_empty_state"
            >
              <div className="text-4xl">⛓️</div>
              <p className="text-sm font-medium text-foreground">
                No transactions yet
              </p>
              <p className="text-xs text-muted-foreground">
                Send $UBT to someone to mine your first block on the chain.
              </p>
            </div>
          ) : (
            <div>
              {txs.map((tx, i) => (
                <TxRow
                  key={tx.id}
                  tx={tx}
                  myPrincipal={myPrincipal}
                  index={i + 1}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
