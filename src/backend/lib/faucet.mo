import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Time "mo:core/Time";
import Common "../types/common";
import FaucetTypes "../types/faucet";
import VestingTypes "../types/vesting";
import WTypes "../types/wallet";

module {
  /// Claim a faucet task reward for the caller.
  /// Returns updated account on success, error text on failure.
  public func claimTask(
    taskId   : Text,
    caller   : Principal,
    tasks    : Map.Map<Text, FaucetTypes.FaucetTask>,
    claims   : List.List<FaucetTypes.ClaimRecord>,
    accounts : Map.Map<Principal, WTypes.Account>,
    schedules : Map.Map<Principal, VestingTypes.VestingSchedule>,
  ) : Common.Result<WTypes.Account, Text> {
    if (hasClaimed(taskId, caller, claims)) return #err("Already claimed this task");
    switch (tasks.get(taskId)) {
      case null { #err("Task not found") };
      case (?task) {
        if (not task.active) return #err("Task is not active");
        let now = Time.now();
        // Create or merge a vesting schedule (7-month, 3-month cliff)
        // Claimed tokens are unvested — do NOT add to spendable balance directly
        let newSchedule = switch (schedules.get(caller)) {
          case null {
            {
              id            = caller.toText() # "-" # now.toText();
              beneficiary   = caller;
              totalAmount   = task.reward;
              startTime     = now;
              cliffMonths   = 3;
              vestingMonths = 7;
              released      = 0;
            }
          };
          case (?existing) {
            // Merge into existing schedule by increasing total (keep original start/cliff)
            { existing with totalAmount = existing.totalAmount + task.reward }
          };
        };
        schedules.add(caller, newSchedule);
        // Ensure an account record exists for the beneficiary
        let acc = switch (accounts.get(caller)) {
          case null {
            let newAcc : WTypes.Account = {
              principal = caller;
              balance   = 0;
              createdAt = now;
            };
            accounts.add(caller, newAcc);
            newAcc;
          };
          case (?existing) existing;
        };
        // Record the claim
        claims.add({
          taskId;
          claimedBy = caller;
          claimedAt = now;
        });
        #ok(acc);
      };
    };
  };

  /// Check whether a principal has already claimed a given task.
  public func hasClaimed(
    taskId : Text,
    caller : Principal,
    claims : List.List<FaucetTypes.ClaimRecord>,
  ) : Bool {
    switch (claims.find(func(c) { c.taskId == taskId and Principal.equal(c.claimedBy, caller) })) {
      case null false;
      case (?_) true;
    };
  };
};
