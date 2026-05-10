import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useClaimSelfServeAirdrop,
  useSelfServeAirdropConfig,
} from "@/hooks/useAirdrop";
import {
  AlertCircle,
  CheckCircle2,
  Gift,
  Loader2,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { useState } from "react";

type ClaimState =
  | { status: "idle" }
  | { status: "success"; amount: bigint }
  | { status: "error"; message: string };

function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-border/60 bg-muted/30 px-5 py-4">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-mono text-xl font-bold text-accent">{value}</span>
      {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
    </div>
  );
}

export function AirdropPage() {
  const { data: config, isLoading } = useSelfServeAirdropConfig();
  const claimMutation = useClaimSelfServeAirdrop();
  const [address, setAddress] = useState("");
  const [claimState, setClaimState] = useState<ClaimState>({ status: "idle" });

  const remaining = config
    ? Number(config.maxQuota) - Number(config.totalClaimed)
    : 0;
  const isFull = config ? remaining <= 0 : false;
  const isActive = config?.enabled && !isFull;

  const handleClaim = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = address.trim();
    if (!trimmed) return;
    setClaimState({ status: "idle" });
    claimMutation.mutate(trimmed, {
      onSuccess: (res) => {
        if ("ok" in res) {
          setClaimState({ status: "success", amount: res.ok });
          setAddress("");
        } else {
          setClaimState({ status: "error", message: res.err });
        }
      },
      onError: (err) => {
        setClaimState({ status: "error", message: err.message });
      },
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8" data-ocid="airdrop.page">
      {/* Header */}
      <div className="flex items-center gap-4 pt-2">
        <div className="w-12 h-12 rounded-2xl bg-accent/15 border border-accent/30 flex items-center justify-center">
          <Gift className="w-6 h-6 text-accent" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            $UBT Airdrop
          </h1>
          <p className="text-sm text-muted-foreground">
            Claim free Ubuntium tokens — one claim per wallet address
          </p>
        </div>
        {isLoading ? (
          <Skeleton className="ml-auto h-6 w-20 rounded-full" />
        ) : (
          <Badge
            variant="outline"
            className={`ml-auto ${
              isActive
                ? "border-accent/40 text-accent bg-accent/10"
                : "border-muted-foreground/30 text-muted-foreground"
            }`}
            data-ocid="airdrop.status_badge"
          >
            {isActive ? (
              <>
                <Zap className="w-3 h-3 mr-1" /> Active
              </>
            ) : isFull ? (
              "Quota Full"
            ) : (
              "Inactive"
            )}
          </Badge>
        )}
      </div>

      {/* Stats */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : config ? (
        <div
          className="grid grid-cols-3 gap-3"
          data-ocid="airdrop.stats_section"
        >
          <StatCard
            label="Per Claim"
            value={`${Number(config.amountPerClaim).toLocaleString()} $UBT`}
          />
          <StatCard
            label="Remaining"
            value={remaining.toLocaleString()}
            sub={`of ${Number(config.maxQuota).toLocaleString()} slots`}
          />
          <StatCard
            label="Claimed So Far"
            value={Number(config.totalClaimed).toLocaleString()}
            sub="total claims"
          />
        </div>
      ) : null}

      {/* Main card */}
      <Card className="border-border/60 bg-card" data-ocid="airdrop.claim_card">
        <CardContent className="p-6 space-y-6">
          {/* Campaign inactive states */}
          {!isLoading && config && !config.enabled && (
            <div
              className="flex flex-col items-center gap-3 py-8 text-center"
              data-ocid="airdrop.inactive_state"
            >
              <div className="w-14 h-14 rounded-2xl bg-muted/60 border border-border/60 flex items-center justify-center">
                <Gift className="w-7 h-7 text-muted-foreground" />
              </div>
              <h2 className="font-display text-lg font-semibold text-foreground">
                Campaign Not Active
              </h2>
              <p className="text-sm text-muted-foreground max-w-sm">
                The airdrop campaign is currently paused. Check back soon — the
                admin will activate it when ready.
              </p>
            </div>
          )}

          {!isLoading && config && config.enabled && isFull && (
            <div
              className="flex flex-col items-center gap-3 py-8 text-center"
              data-ocid="airdrop.quota_full_state"
            >
              <div className="w-14 h-14 rounded-2xl bg-muted/60 border border-border/60 flex items-center justify-center">
                <Users className="w-7 h-7 text-muted-foreground" />
              </div>
              <h2 className="font-display text-lg font-semibold text-foreground">
                Quota Reached
              </h2>
              <p className="text-sm text-muted-foreground max-w-sm">
                All {Number(config.maxQuota).toLocaleString()} claim slots have
                been filled. The airdrop round is complete.
              </p>
            </div>
          )}

          {/* Success state */}
          {claimState.status === "success" && (
            <div
              className="flex flex-col items-center gap-4 py-8 text-center"
              data-ocid="airdrop.success_state"
            >
              <div className="relative">
                <div className="w-16 h-16 rounded-full bg-accent/15 border-2 border-accent/40 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8 text-accent" />
                </div>
                <Sparkles className="absolute -top-1 -right-1 w-5 h-5 text-accent animate-pulse" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-foreground mb-1">
                  Airdrop Claimed!
                </h2>
                <p className="text-sm text-muted-foreground">You received</p>
                <p className="font-mono text-3xl font-bold text-accent mt-1">
                  +{Number(claimState.amount).toLocaleString()}{" "}
                  <span className="text-lg text-muted-foreground font-normal">
                    $UBT
                  </span>
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                Tokens have been credited to your wallet immediately and are
                ready to spend.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setClaimState({ status: "idle" })}
                data-ocid="airdrop.claim_again_button"
              >
                Back to Airdrop
              </Button>
            </div>
          )}

          {/* Claim form — only when campaign is active and not yet successful */}
          {!isLoading && isActive && claimState.status !== "success" && (
            <form
              onSubmit={handleClaim}
              className="space-y-5"
              data-ocid="airdrop.claim_form"
            >
              <div className="space-y-1.5">
                <Label htmlFor="wallet-address">Your Wallet Address</Label>
                <Input
                  id="wallet-address"
                  placeholder="ubt_aaaaa-aa…"
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setClaimState({ status: "idle" });
                  }}
                  className="font-mono text-sm"
                  data-ocid="airdrop.address_input"
                />
                <p className="text-xs text-muted-foreground">
                  Enter your <span className="font-mono text-accent">ubt_</span>
                  -prefixed wallet address. Each address can only claim once.
                </p>
              </div>

              {claimState.status === "error" && (
                <div
                  className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-sm text-destructive"
                  data-ocid="airdrop.error_state"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{claimState.message}</span>
                </div>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={claimMutation.isPending || !address.trim()}
                data-ocid="airdrop.claim_button"
              >
                {claimMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Claiming…
                  </>
                ) : (
                  <>
                    <Gift className="w-4 h-4 mr-2" />
                    Claim{" "}
                    {config
                      ? `${Number(config.amountPerClaim).toLocaleString()} $UBT`
                      : "Airdrop"}
                  </>
                )}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
