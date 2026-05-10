import Map "mo:core/Map";
import List "mo:core/List";
import Set "mo:core/Set";
import Principal "mo:core/Principal";
import FaucetTypes "../types/faucet";

mixin (
  faucetTasks  : Map.Map<Text, FaucetTypes.FaucetTask>,
  faucetClaims : List.List<FaucetTypes.ClaimRecord>,
) {
  /// Public aggregate statistics for the faucet — no authentication required.
  public query func getFaucetStats() : async FaucetTypes.FaucetStatsResult {
    let claimsArr = faucetClaims.toArray();
    let tasksArr  = faucetTasks.values().toArray();

    // Unique claimers
    let claimerSet = Set.empty<Principal>();
    for (c in claimsArr.values()) {
      claimerSet.add(c.claimedBy);
    };

    // Per-task stats
    let perTask = tasksArr.map(func(task) {
      var count : Nat = 0;
      for (c in claimsArr.values()) {
        if (c.taskId == task.id) { count += 1 };
      };
      {
        taskId           = task.id;
        title            = task.title;
        reward           = task.reward;
        claimCount       = count;
        totalDistributed = count * task.reward;
      };
    });

    // Total claimed = sum of all per-task totalDistributed
    var total : Nat = 0;
    for (ts in perTask.values()) {
      total += ts.totalDistributed;
    };

    {
      totalClaimed   = total;
      uniqueClaimers = claimerSet.size();
      perTask        = perTask;
    };
  };

  /// Returns all raw claim records — public query for frontend aggregation.
  public query func getFaucetClaims() : async [FaucetTypes.ClaimRecord] {
    faucetClaims.toArray();
  };
};
