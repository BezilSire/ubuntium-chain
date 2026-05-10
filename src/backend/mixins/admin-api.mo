import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Common "../types/common";
import AdminTypes "../types/admin";
import FaucetTypes "../types/faucet";
import VestingTypes "../types/vesting";
import WTypes "../types/wallet";
import AdminLib "../lib/admin";
import FaucetLib "../lib/faucet";
import VestingLib "../lib/vesting";
import Time "mo:core/Time";

mixin (
  adminHolder      : Map.Map<Text, Principal>,
  faucetTasks      : Map.Map<Text, FaucetTypes.FaucetTask>,
  faucetClaims     : List.List<FaucetTypes.ClaimRecord>,
  vestingSchedules : Map.Map<Principal, VestingTypes.VestingSchedule>,
  coinLocks        : Map.Map<Text, VestingTypes.CoinLock>,
  accounts         : Map.Map<Principal, WTypes.Account>,
  allocations      : Map.Map<Text, AdminTypes.AllocationBucket>,
) {
  // ── Admin identity ───────────────────────────────────────────────

  func getAdminPrincipal() : Principal {
    switch (adminHolder.get("admin")) {
      case (?p) p;
      case null Principal.fromText("2vxsx-fae");
    };
  };

  /// Returns true if the caller is the admin.
  public shared query ({ caller }) func isAdmin() : async Bool {
    AdminLib.isAdminPrincipal(caller, getAdminPrincipal());
  };

  /// Returns true if an admin has already been claimed (i.e. a real principal is stored).
  /// Use this on the frontend to hide the "Claim Admin Role" button once any user has claimed it.
  public query func hasAdmin() : async Bool {
    switch (adminHolder.get("admin")) {
      case null false;
      case (?p) not Principal.equal(p, Principal.fromText("2vxsx-fae"));
    };
  };

  /// Returns the admin principal.
  public query func getAdmin() : async Principal {
    getAdminPrincipal();
  };

  // ── Faucet task management (admin-only writes) ────────────────────

  /// Returns all faucet tasks.
  public query func getFaucetTasks() : async [FaucetTypes.FaucetTask] {
    faucetTasks.values().toArray();
  };

  /// User claims a completed faucet task.
  public shared ({ caller }) func claimFaucetTask(taskId : Text) : async Common.Result<WTypes.Account, Text> {
    FaucetLib.claimTask(taskId, caller, faucetTasks, faucetClaims, accounts, vestingSchedules);
  };

  /// Admin creates a new faucet task.
  public shared ({ caller }) func createFaucetTask(
    title       : Text,
    description : Text,
    reward      : Nat,
  ) : async Common.Result<FaucetTypes.FaucetTask, Text> {
    if (not AdminLib.isAdminPrincipal(caller, getAdminPrincipal())) return #err("Unauthorized");
    let id = title # "-" # Time.now().toText();
    let task : FaucetTypes.FaucetTask = {
      id;
      title;
      description;
      reward;
      active    = true;
      createdAt = Time.now();
    };
    faucetTasks.add(id, task);
    #ok(task);
  };

  /// Admin updates an existing faucet task.
  public shared ({ caller }) func updateFaucetTask(
    id          : Text,
    title       : Text,
    description : Text,
    reward      : Nat,
    active      : Bool,
  ) : async Common.Result<FaucetTypes.FaucetTask, Text> {
    if (not AdminLib.isAdminPrincipal(caller, getAdminPrincipal())) return #err("Unauthorized");
    switch (faucetTasks.get(id)) {
      case null { #err("Task not found") };
      case (?existing) {
        let updated : FaucetTypes.FaucetTask = {
          existing with
          title;
          description;
          reward;
          active;
        };
        faucetTasks.add(id, updated);
        #ok(updated);
      };
    };
  };

  /// Admin deletes a faucet task.
  public shared ({ caller }) func deleteFaucetTask(id : Text) : async Common.Result<(), Text> {
    if (not AdminLib.isAdminPrincipal(caller, getAdminPrincipal())) return #err("Unauthorized");
    switch (faucetTasks.get(id)) {
      case null { #err("Task not found") };
      case (?_) {
        faucetTasks.remove(id);
        #ok(());
      };
    };
  };

  // ── Airdrop ───────────────────────────────────────────────────────

  /// Admin submits a bulk airdrop; returns per-entry results.
  public shared ({ caller }) func submitAirdrop(
    entries : [AdminTypes.AirdropEntry]
  ) : async [AdminTypes.AirdropResult] {
    if (not AdminLib.isAdminPrincipal(caller, getAdminPrincipal())) return [];
    switch (allocations.get("community")) {
      case null [];
      case (?bucket) {
        let (results, updatedBucket) = AdminLib.processAirdrop(entries, accounts, bucket);
        allocations.add("community", updatedBucket);
        results;
      };
    };
  };

  // ── Vesting ───────────────────────────────────────────────────────

  /// Returns vesting schedules for the caller (or all if admin).
  public shared ({ caller }) func getVestingSchedules() : async [VestingTypes.VestingSchedule] {
    if (AdminLib.isAdminPrincipal(caller, getAdminPrincipal())) {
      vestingSchedules.values().toArray();
    } else {
      switch (vestingSchedules.get(caller)) {
        case null [];
        case (?s) [s];
      };
    };
  };

  /// Caller releases all vested (unlocked) tokens to their spendable balance.
  public shared ({ caller }) func releaseVested() : async Common.Result<Nat, Text> {
    VestingLib.releaseVested(caller, vestingSchedules, accounts, Time.now());
  };

  // ── Coin locking ─────────────────────────────────────────────────

  /// Caller voluntarily locks `amount` UBT until `unlockTime`.
  public shared ({ caller }) func lockCoins(
    amount     : Nat,
    unlockTime : Common.Timestamp,
  ) : async Common.Result<VestingTypes.CoinLock, Text> {
    VestingLib.lockCoins(caller, amount, unlockTime, accounts, coinLocks, Time.now());
  };

  /// Caller releases any of their locks that have now expired.
  public shared ({ caller }) func unlockCoins() : async Common.Result<Nat, Text> {
    VestingLib.unlockCoins(caller, coinLocks, Time.now());
  };

  /// Returns all active coin locks for the caller.
  public shared ({ caller }) func getCoinLocks() : async [VestingTypes.CoinLock] {
    coinLocks.values().toArray().filter(func(l) { Principal.equal(l.owner, caller) });
  };

  // ── Allocations ───────────────────────────────────────────────────

  /// Returns the four allocation buckets.
  public query func getAllocations() : async [AdminTypes.AllocationBucket] {
    allocations.values().toArray();
  };

  /// Only current admin can transfer admin role.
  public shared ({ caller }) func setAdmin(newAdmin : Principal) : async Common.Result<(), Text> {
    if (not AdminLib.isAdminPrincipal(caller, getAdminPrincipal())) return #err("Unauthorized");
    adminHolder.add("admin", newAdmin);
    #ok(());
  };

  // ── Available balance ─────────────────────────────────────────────

  /// Returns the caller's spendable balance (balance minus locks and unvested tokens).
  public shared ({ caller }) func getMyAvailableBalance() : async Nat {
    VestingLib.availableBalance(caller, accounts, vestingSchedules, coinLocks, Time.now());
  };

  /// Sets the caller as admin — only works when no admin is registered yet (first-time setup).
  public shared ({ caller }) func claimAdminRole() : async Common.Result<(), Text> {
    // Only allowed when no real admin is registered yet.
    switch (adminHolder.get("admin")) {
      case (?existing) {
        if (Principal.equal(existing, Principal.fromText("2vxsx-fae"))) {
          // Placeholder sentinel — treat as unclaimed
          adminHolder.add("admin", caller);
          #ok(());
        } else {
          #err("Admin already claimed");
        };
      };
      case null {
        adminHolder.add("admin", caller);
        #ok(());
      };
    };
  };
};
