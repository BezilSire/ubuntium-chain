import Common "common";

module {
  /// A task that users must complete to claim faucet UBT.
  public type FaucetTask = {
    id          : Text;
    title       : Text;
    description : Text;
    reward      : Nat;
    active      : Bool;
    createdAt   : Common.Timestamp;
  };

  /// Tracks which tasks a user has already claimed.
  public type ClaimRecord = {
    taskId    : Text;
    claimedBy : Principal;
    claimedAt : Common.Timestamp;
  };
  /// Per-task aggregate returned inside FaucetStatsResult.
  public type TaskStats = {
    taskId           : Text;
    title            : Text;
    reward           : Nat;
    claimCount       : Nat;
    totalDistributed : Nat;
  };

  /// Aggregate faucet statistics returned by getFaucetStats.
  public type FaucetStatsResult = {
    totalClaimed   : Nat;
    uniqueClaimers : Nat;
    perTask        : [TaskStats];
  };
};
