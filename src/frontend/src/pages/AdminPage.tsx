import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  useAllocations,
  useClaimAdminRole,
  useCreateFaucetTask,
  useDeleteFaucetTask,
  useFaucetTasks,
  useHasAdmin,
  useIsAdmin,
  useSubmitAirdrop,
  useUpdateFaucetTask,
} from "@/hooks/useAdmin";
import {
  useClaimSelfServeAirdrop,
  useSelfServeAirdropClaims,
  useSelfServeAirdropConfig,
  useSetSelfServeAirdropConfig,
} from "@/hooks/useAirdrop";
import type {
  AirdropEntry,
  FaucetTask,
  SelfServeAirdropConfig,
  SelfServeClaimRecord,
} from "@/types";
import type { Principal } from "@icp-sdk/core/principal";
import {
  CheckCircle,
  Droplets,
  Edit2,
  Gift,
  PieChart,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const TABS = [
  { id: "allocations", label: "Allocations", icon: PieChart },
  { id: "tasks", label: "Faucet Tasks", icon: Droplets },
  { id: "airdrop", label: "Airdrop", icon: Send },
  { id: "selfserve", label: "Self-Serve Airdrop", icon: Gift },
  { id: "admin", label: "Admin Setup", icon: ShieldCheck },
] as const;

type TabId = (typeof TABS)[number]["id"];

function AllocationPanel() {
  const { data: allocations, isLoading } = useAllocations();
  return (
    <div className="space-y-4">
      <h3 className="font-display text-lg text-foreground">
        Token Allocation Overview
      </h3>
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(allocations ?? []).map((bucket, i) => (
            <div
              key={bucket.name}
              className="allocation-card rounded-xl p-4 border border-accent/20 bg-muted/30"
              data-ocid={`admin.allocation_card.${i + 1}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-display font-semibold text-foreground text-sm">
                  {bucket.name}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Total</span>
                  <span className="font-mono text-foreground">
                    {Number(bucket.total).toLocaleString()} $UBT
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Distributed</span>
                  <span className="font-mono text-accent">
                    {Number(bucket.distributed).toLocaleString()} $UBT
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-muted mt-2 overflow-hidden">
                  <div
                    className="h-full bg-accent rounded-full transition-all duration-500"
                    style={{
                      width:
                        bucket.total > 0n
                          ? `${Math.min(
                              100,
                              (Number(bucket.distributed) /
                                Number(bucket.total)) *
                                100,
                            )}%`
                          : "0%",
                    }}
                  />
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Remaining</span>
                  <span className="font-mono text-muted-foreground">
                    {(
                      Number(bucket.total) - Number(bucket.distributed)
                    ).toLocaleString()}{" "}
                    $UBT
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TaskRow({
  task,
  index,
  onEdit,
}: {
  task: FaucetTask;
  index: number;
  onEdit: (task: FaucetTask) => void;
}) {
  const deleteMutation = useDeleteFaucetTask();
  const updateMutation = useUpdateFaucetTask();

  const handleDelete = () => {
    deleteMutation.mutate(task.id, {
      onSuccess: (res) => {
        if ("ok" in res) toast.success("Task deleted");
        else toast.error(res.err);
      },
    });
  };

  const handleToggle = (active: boolean) => {
    updateMutation.mutate(
      { ...task, active },
      {
        onSuccess: (res) => {
          if ("ok" in res)
            toast.success(`Task ${active ? "activated" : "deactivated"}`);
          else toast.error(res.err);
        },
      },
    );
  };

  return (
    <div
      className="admin-data-row flex items-center gap-4 px-4 py-3 rounded-lg border border-border/60 bg-card hover:border-accent/20 transition-colors"
      data-ocid={`admin.task.item.${index}`}
    >
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm text-foreground truncate">
          {task.title}
        </p>
        <p className="text-xs text-muted-foreground truncate">
          {task.description}
        </p>
      </div>
      <span className="font-mono text-xs text-accent font-bold shrink-0">
        +{Number(task.reward).toLocaleString()} $UBT
      </span>
      <Switch
        checked={task.active}
        onCheckedChange={handleToggle}
        data-ocid={`admin.task.toggle.${index}`}
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onEdit(task)}
        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
        aria-label="Edit task"
        data-ocid={`admin.task.edit_button.${index}`}
      >
        <Edit2 className="w-3.5 h-3.5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleDelete}
        disabled={deleteMutation.isPending}
        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
        aria-label="Delete task"
        data-ocid={`admin.task.delete_button.${index}`}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}

function TasksPanel() {
  const { data: tasks, isLoading } = useFaucetTasks();
  const createMutation = useCreateFaucetTask();
  const [editingTask, setEditingTask] = useState<FaucetTask | null>(null);
  const updateMutation = useUpdateFaucetTask();
  const [form, setForm] = useState({ title: "", description: "", reward: "" });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !form.reward) return;
    createMutation.mutate(
      {
        title: form.title,
        description: form.description,
        reward: BigInt(Math.floor(Number(form.reward))),
      },
      {
        onSuccess: (res) => {
          if ("ok" in res) {
            toast.success("Task created");
            setForm({ title: "", description: "", reward: "" });
          } else {
            toast.error(res.err);
          }
        },
      },
    );
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    updateMutation.mutate(editingTask, {
      onSuccess: (res) => {
        if ("ok" in res) {
          toast.success("Task updated");
          setEditingTask(null);
        } else {
          toast.error(res.err);
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="admin-data-grid space-y-2">
        <h3 className="font-display text-lg text-foreground">Faucet Tasks</h3>
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14 rounded-lg" />
            ))}
          </div>
        ) : tasks && tasks.length > 0 ? (
          tasks.map((task, i) => (
            <TaskRow
              key={task.id}
              task={task}
              index={i + 1}
              onEdit={setEditingTask}
            />
          ))
        ) : (
          <div
            className="text-center py-8 text-muted-foreground text-sm"
            data-ocid="admin.tasks.empty_state"
          >
            No tasks yet. Create your first faucet task below.
          </div>
        )}
      </div>

      <Separator />

      {editingTask ? (
        <div>
          <h4 className="font-display text-base text-foreground mb-3">
            Edit Task
          </h4>
          <form onSubmit={handleUpdate} className="space-y-3">
            <div>
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={editingTask.title}
                onChange={(e) =>
                  setEditingTask({ ...editingTask, title: e.target.value })
                }
                data-ocid="admin.task.edit.title_input"
              />
            </div>
            <div>
              <Label htmlFor="edit-desc">Description</Label>
              <Textarea
                id="edit-desc"
                value={editingTask.description}
                rows={2}
                onChange={(e) =>
                  setEditingTask({
                    ...editingTask,
                    description: e.target.value,
                  })
                }
                data-ocid="admin.task.edit.textarea"
              />
            </div>
            <div>
              <Label htmlFor="edit-reward">Reward ($UBT)</Label>
              <Input
                id="edit-reward"
                type="number"
                min="1"
                value={String(editingTask.reward)}
                onChange={(e) =>
                  setEditingTask({
                    ...editingTask,
                    reward: BigInt(Math.max(1, Number(e.target.value))),
                  })
                }
                data-ocid="admin.task.edit.reward_input"
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="submit"
                size="sm"
                disabled={updateMutation.isPending}
                data-ocid="admin.task.edit.save_button"
              >
                Save Changes
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setEditingTask(null)}
                data-ocid="admin.task.edit.cancel_button"
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      ) : (
        <div>
          <h4 className="font-display text-base text-foreground mb-3 flex items-center gap-2">
            <Plus className="w-4 h-4 text-accent" /> New Task
          </h4>
          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <Label htmlFor="task-title">Title</Label>
              <Input
                id="task-title"
                placeholder="e.g. Follow us on X"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                data-ocid="admin.task.create.title_input"
              />
            </div>
            <div>
              <Label htmlFor="task-desc">Description</Label>
              <Textarea
                id="task-desc"
                placeholder="Describe what the user needs to do"
                rows={2}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                data-ocid="admin.task.create.textarea"
              />
            </div>
            <div>
              <Label htmlFor="task-reward">Reward ($UBT)</Label>
              <Input
                id="task-reward"
                type="number"
                min="1"
                placeholder="100"
                value={form.reward}
                onChange={(e) => setForm({ ...form, reward: e.target.value })}
                data-ocid="admin.task.create.reward_input"
              />
            </div>
            <Button
              type="submit"
              size="sm"
              disabled={createMutation.isPending}
              data-ocid="admin.task.create.submit_button"
            >
              <Plus className="w-4 h-4 mr-1" /> Create Task
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}

function AirdropPanel() {
  const submitMutation = useSubmitAirdrop();
  const [rawInput, setRawInput] = useState("");
  const [results, setResults] = useState<
    { recipient: string; success: boolean; error: string | null }[]
  >([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = rawInput
      .trim()
      .split("\n")
      .filter((l) => l.trim());
    const entries: AirdropEntry[] = [];
    for (const line of lines) {
      const [principalStr, amountStr] = line.split(",").map((s) => s.trim());
      if (!principalStr || !amountStr) continue;
      entries.push({
        recipient: principalStr as unknown as Principal,
        amount: BigInt(Math.floor(Number(amountStr))),
      });
    }
    if (entries.length === 0) {
      toast.error("No valid entries found");
      return;
    }
    submitMutation.mutate(entries, {
      onSuccess: (res) => {
        const mapped = res.map((r) => ({
          recipient: String(r.recipient),
          success: r.success,
          error:
            Array.isArray(r.error) && r.error.length > 0
              ? (r.error[0] ?? null)
              : null,
        }));
        setResults(mapped);
        const successes = mapped.filter((r) => r.success).length;
        toast.success(
          `Airdrop complete: ${successes}/${mapped.length} successful`,
        );
      },
      onError: () => toast.error("Airdrop failed"),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display text-lg text-foreground mb-1">
          Bulk Airdrop
        </h3>
        <p className="text-sm text-muted-foreground">
          One entry per line:{" "}
          <code className="font-mono text-accent text-xs">
            principal, amount
          </code>
        </p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="airdrop-input">Recipients</Label>
          <Textarea
            id="airdrop-input"
            placeholder={"aaaaa-aa, 500\nbbbbb-bb, 1000"}
            rows={8}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            className="font-mono text-xs"
            data-ocid="admin.airdrop.textarea"
          />
        </div>
        <Button
          type="submit"
          disabled={submitMutation.isPending || !rawInput.trim()}
          data-ocid="admin.airdrop.submit_button"
        >
          <Send className="w-4 h-4 mr-2" />
          {submitMutation.isPending ? "Processing…" : "Send Airdrop"}
        </Button>
      </form>

      {results.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-display text-sm text-foreground">Results</h4>
          <div
            className="max-h-60 overflow-y-auto space-y-1.5 pr-1"
            data-ocid="admin.airdrop.results"
          >
            {results.map((r, i) => (
              <div
                key={`${r.recipient}-${i}`}
                className="flex items-center gap-2 text-xs px-3 py-2 rounded-md bg-muted/40 border border-border/60"
                data-ocid={`admin.airdrop.result.${i + 1}`}
              >
                {r.success ? (
                  <CheckCircle className="w-3.5 h-3.5 text-accent shrink-0" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-destructive shrink-0" />
                )}
                <span className="font-mono text-muted-foreground truncate flex-1">
                  {r.recipient.slice(0, 12)}…
                </span>
                {r.error && <span className="text-destructive">{r.error}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SelfServeAirdropPanel() {
  const { data: config, isLoading: configLoading } =
    useSelfServeAirdropConfig();
  const { data: claims, isLoading: claimsLoading } =
    useSelfServeAirdropClaims();
  const setConfigMutation = useSetSelfServeAirdropConfig();

  const [form, setForm] = useState<{
    enabled: boolean;
    amountPerClaim: string;
    maxQuota: string;
  }>({
    enabled: false,
    amountPerClaim: "",
    maxQuota: "",
  });
  const [synced, setSynced] = useState(false);

  // Sync form from loaded config once
  if (config && !synced) {
    setSynced(true);
    setForm({
      enabled: config.enabled,
      amountPerClaim: String(Number(config.amountPerClaim)),
      maxQuota: String(Number(config.maxQuota)),
    });
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.amountPerClaim || !form.maxQuota) return;
    setConfigMutation.mutate(
      {
        enabled: form.enabled,
        amountPerClaim: BigInt(Math.max(1, Number(form.amountPerClaim))),
        maxQuota: BigInt(Math.max(1, Number(form.maxQuota))),
      },
      {
        onSuccess: (res) => {
          if ("ok" in res) toast.success("Airdrop config saved");
          else toast.error(res.err);
        },
        onError: () => toast.error("Failed to save config"),
      },
    );
  };

  const remaining = config
    ? Number(config.maxQuota) - Number(config.totalClaimed)
    : 0;

  const formatDate = (ts: bigint) => {
    const ms = Number(ts) / 1_000_000;
    return new Date(ms).toLocaleString();
  };

  const sortedClaims = [...(claims ?? [])].sort(
    (a, b) => Number(b.claimedAt) - Number(a.claimedAt),
  );

  return (
    <div className="space-y-8">
      {/* Config form */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-accent" />
          <h3 className="font-display text-lg text-foreground">
            Campaign Configuration
          </h3>
        </div>

        {configLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 rounded-lg" />
            ))}
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl border border-border/60 bg-muted/30">
              <div>
                <p className="font-medium text-sm text-foreground">
                  Campaign Status
                </p>
                <p className="text-xs text-muted-foreground">
                  Toggle to enable or disable public claims
                </p>
              </div>
              <Switch
                checked={form.enabled}
                onCheckedChange={(v) => setForm({ ...form, enabled: v })}
                data-ocid="admin.selfserve.enabled_toggle"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ss-amount">Amount Per Claim ($UBT)</Label>
                <Input
                  id="ss-amount"
                  type="number"
                  min="1"
                  placeholder="e.g. 500"
                  value={form.amountPerClaim}
                  onChange={(e) =>
                    setForm({ ...form, amountPerClaim: e.target.value })
                  }
                  data-ocid="admin.selfserve.amount_input"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ss-quota">Max Quota (total claims)</Label>
                <Input
                  id="ss-quota"
                  type="number"
                  min="1"
                  placeholder="e.g. 1000"
                  value={form.maxQuota}
                  onChange={(e) =>
                    setForm({ ...form, maxQuota: e.target.value })
                  }
                  data-ocid="admin.selfserve.quota_input"
                />
              </div>
            </div>

            <Button
              type="submit"
              size="sm"
              disabled={setConfigMutation.isPending}
              data-ocid="admin.selfserve.save_button"
            >
              {setConfigMutation.isPending
                ? "Saving\u2026"
                : "Save Configuration"}
            </Button>
          </form>
        )}
      </div>

      <Separator />

      {/* Stats summary */}
      {config && (
        <div
          className="grid grid-cols-3 gap-3"
          data-ocid="admin.selfserve.stats"
        >
          <div className="rounded-xl border border-border/60 bg-muted/30 px-4 py-3">
            <p className="text-xs text-muted-foreground mb-1">Claimed</p>
            <p className="font-mono text-lg font-bold text-accent">
              {Number(config.totalClaimed).toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-border/60 bg-muted/30 px-4 py-3">
            <p className="text-xs text-muted-foreground mb-1">
              Remaining Slots
            </p>
            <p className="font-mono text-lg font-bold text-foreground">
              {remaining.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-border/60 bg-muted/30 px-4 py-3">
            <p className="text-xs text-muted-foreground mb-1">Per Claim</p>
            <p className="font-mono text-lg font-bold text-foreground">
              {Number(config.amountPerClaim).toLocaleString()}{" "}
              <span className="text-xs text-muted-foreground">$UBT</span>
            </p>
          </div>
        </div>
      )}

      <Separator />

      {/* Claims history */}
      <div className="space-y-3">
        <h4 className="font-display text-base text-foreground">
          Claims History
        </h4>
        {claimsLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : sortedClaims.length === 0 ? (
          <div
            className="text-center py-8 text-muted-foreground text-sm"
            data-ocid="admin.selfserve.claims.empty_state"
          >
            No claims yet. Once the campaign is active and users start claiming,
            they will appear here.
          </div>
        ) : (
          <div
            className="max-h-72 overflow-y-auto space-y-1.5 pr-1"
            data-ocid="admin.selfserve.claims_list"
          >
            {sortedClaims.map((claim, i) => (
              <div
                key={`${claim.address}-${i}`}
                className="flex items-center gap-4 px-4 py-2.5 rounded-lg border border-border/60 bg-card text-xs"
                data-ocid={`admin.selfserve.claim.item.${i + 1}`}
              >
                <span className="font-mono text-muted-foreground flex-1 truncate">
                  {claim.address}
                </span>
                <span className="text-muted-foreground shrink-0">
                  {formatDate(claim.claimedAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AdminSetupPanel() {
  const { data: hasAdmin, isLoading: hasAdminLoading } = useHasAdmin();
  const { data: isAdmin } = useIsAdmin();
  const claimMutation = useClaimAdminRole();

  const handleClaim = () => {
    claimMutation.mutate(undefined, {
      onSuccess: (res) => {
        if ("ok" in res) toast.success("Admin role claimed successfully!");
        else toast.error(res.err);
      },
    });
  };

  if (hasAdminLoading) {
    return <Skeleton className="h-20 rounded-xl" />;
  }

  return (
    <div className="space-y-6 max-w-md">
      <div>
        <h3 className="font-display text-lg text-foreground mb-1">
          Admin Role
        </h3>
        <p className="text-sm text-muted-foreground">
          The first principal to call{" "}
          <code className="font-mono text-accent text-xs">
            claimAdminRole()
          </code>{" "}
          becomes the permanent admin. This can only be done once.
        </p>
      </div>
      <div className="flex items-center justify-between p-4 rounded-xl border border-border/60 bg-muted/30">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-accent" />
          <span className="font-medium text-sm text-foreground">
            Admin Status
          </span>
        </div>
        <Badge
          variant="outline"
          className={
            isAdmin
              ? "border-accent/40 text-accent"
              : hasAdmin
                ? "border-muted-foreground/40 text-muted-foreground"
                : "border-yellow-500/40 text-yellow-500"
          }
        >
          {isAdmin ? "Active" : hasAdmin ? "Claimed" : "Unclaimed"}
        </Badge>
      </div>

      {/* Only show claim button when NO admin has been set yet */}
      {!hasAdmin && (
        <Button
          type="button"
          onClick={handleClaim}
          disabled={claimMutation.isPending}
          data-ocid="admin.claim_admin_button"
        >
          <ShieldCheck className="w-4 h-4 mr-2" />
          {claimMutation.isPending ? "Claiming…" : "Claim Admin Role"}
        </Button>
      )}

      {/* Admin role already taken — confirm it belongs to this user */}
      {hasAdmin && isAdmin && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-accent/10 border border-accent/20 text-sm text-accent">
          <CheckCircle className="w-4 h-4 shrink-0" />
          You are the admin of Ubuntium Chain.
        </div>
      )}
    </div>
  );
}

export function AdminPage() {
  const [activeTab, setActiveTab] = useState<TabId>("allocations");
  const { data: hasAdmin, isLoading: hasAdminLoading } = useHasAdmin();
  const { data: isAdmin, isLoading: isAdminLoading } = useIsAdmin();
  const claimMutation = useClaimAdminRole();

  const loading = hasAdminLoading || isAdminLoading;

  if (loading) {
    return (
      <div
        data-ocid="admin.loading_state"
        className="flex flex-col items-center justify-center min-h-[60vh] gap-4"
      >
        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
          <ShieldCheck className="w-6 h-6 text-muted-foreground animate-pulse" />
        </div>
        <p className="text-sm text-muted-foreground">Checking admin access…</p>
      </div>
    );
  }

  if (!hasAdmin) {
    const handleClaim = () => {
      claimMutation.mutate(undefined, {
        onSuccess: (res) => {
          if ("ok" in res) toast.success("Admin role claimed successfully!");
          else toast.error(res.err);
        },
      });
    };
    return (
      <div
        data-ocid="admin.claim_section"
        className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4"
      >
        <div className="w-16 h-16 rounded-2xl bg-accent/10 border border-accent/30 flex items-center justify-center">
          <ShieldCheck className="w-8 h-8 text-accent" />
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-foreground mb-2">
            Claim Admin Role
          </h2>
          <p className="text-sm text-muted-foreground max-w-sm">
            No admin has been set yet. Be the first to claim permanent control
            of Ubuntium Chain. This can only be done once.
          </p>
        </div>
        <Button
          type="button"
          size="lg"
          onClick={handleClaim}
          disabled={claimMutation.isPending}
          data-ocid="admin.claim_admin_button"
        >
          <ShieldCheck className="w-5 h-5 mr-2" />
          {claimMutation.isPending ? "Claiming…" : "Claim Admin Role"}
        </Button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div
        data-ocid="admin.access_denied"
        className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center px-4"
      >
        <div className="w-16 h-16 rounded-2xl bg-destructive/10 border border-destructive/30 flex items-center justify-center">
          <XCircle className="w-8 h-8 text-destructive" />
        </div>
        <div>
          <h2 className="font-display text-xl font-bold text-foreground mb-2">
            Access Denied
          </h2>
          <p className="text-sm text-muted-foreground max-w-sm">
            The admin role has already been claimed. Only the admin can access
            this panel.
          </p>
        </div>
      </div>
    );
  }

  const tabContent: Record<TabId, React.ReactNode> = {
    allocations: <AllocationPanel />,
    tasks: <TasksPanel />,
    airdrop: <AirdropPanel />,
    selfserve: <SelfServeAirdropPanel />,
    admin: <AdminSetupPanel />,
  };

  return (
    <div className="space-y-6" data-ocid="admin.page">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5 text-accent" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Admin Panel
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage Ubuntium Chain — allocations, faucet tasks, and airdrops
          </p>
        </div>
      </div>

      <div
        className="flex flex-wrap gap-1 p-1 rounded-xl bg-muted/40 border border-border/60 w-fit"
        data-ocid="admin.tabs"
      >
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={[
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
              activeTab === id ? "admin-tab-active" : "admin-tab-inactive",
            ].join(" ")}
            data-ocid={`admin.${id}.tab`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      <Card className="border-border/60 bg-card">
        <CardContent className="p-6">{tabContent[activeTab]}</CardContent>
      </Card>
    </div>
  );
}
