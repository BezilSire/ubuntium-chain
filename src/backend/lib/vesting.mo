import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Common "../types/common";
import VestingTypes "../types/vesting";
import WTypes "../types/wallet";

module {
  /// Nanoseconds per month (30-day approximation).
  public let NANOS_PER_MONTH : Int = 2_592_000_000_000_000;

  /// Compute how many tokens have vested by `now`.
  public func vestedAmount(schedule : VestingTypes.VestingSchedule, now : Common.Timestamp) : Nat {
    let elapsed : Int = now - schedule.startTime;
    let cliffNanos : Int = NANOS_PER_MONTH * schedule.cliffMonths.toInt();
    if (elapsed < cliffNanos) return 0;
    let vestNanos : Int = NANOS_PER_MONTH * (schedule.vestingMonths - schedule.cliffMonths).toInt();
    let monthsAfterCliff : Int = (elapsed - cliffNanos) / NANOS_PER_MONTH;
    let remainingMonths : Int = (schedule.vestingMonths - schedule.cliffMonths).toInt();
    if (monthsAfterCliff >= remainingMonths) return schedule.totalAmount;
    let vested : Nat = schedule.totalAmount * monthsAfterCliff.toNat() / remainingMonths.toNat();
    vested;
  };

  /// Compute how many tokens are still locked (unvested) for a schedule at `now`.
  public func unvestedAmount(schedule : VestingTypes.VestingSchedule, now : Common.Timestamp) : Nat {
    schedule.totalAmount - vestedAmount(schedule, now);
  };

  /// Release all currently unlocked tokens for the caller; returns amount released.
  public func releaseVested(
    caller    : Principal,
    schedules : Map.Map<Principal, VestingTypes.VestingSchedule>,
    accounts  : Map.Map<Principal, WTypes.Account>,
    now       : Common.Timestamp,
  ) : Common.Result<Nat, Text> {
    switch (schedules.get(caller)) {
      case null { #err("No vesting schedule found") };
      case (?schedule) {
        let vested = vestedAmount(schedule, now);
        let releasable = if (vested > schedule.released) { vested - schedule.released } else 0;
        if (releasable == 0) return #ok(0);
        // Update released amount in schedule
        schedules.add(caller, { schedule with released = schedule.released + releasable });
        // Credit account
        switch (accounts.get(caller)) {
          case null {
            accounts.add(caller, {
              principal = caller;
              balance   = releasable;
              createdAt = now;
            });
          };
          case (?acc) {
            accounts.add(caller, { acc with balance = acc.balance + releasable });
          };
        };
        #ok(releasable);
      };
    };
  };

  /// Lock `amount` coins voluntarily until `unlockTime`.
  public func lockCoins(
    caller     : Principal,
    amount     : Nat,
    unlockTime : Common.Timestamp,
    accounts   : Map.Map<Principal, WTypes.Account>,
    locks      : Map.Map<Text, VestingTypes.CoinLock>,
    now        : Common.Timestamp,
  ) : Common.Result<VestingTypes.CoinLock, Text> {
    if (amount == 0) return #err("Amount must be greater than 0");
    if (unlockTime <= now) return #err("Unlock time must be in the future");
    // Compute available = balance minus already-active locks
    let balance = switch (accounts.get(caller)) {
      case null 0;
      case (?acc) acc.balance;
    };
    var alreadyLocked : Nat = 0;
    for ((_, lock) in locks.entries()) {
      if (Principal.equal(lock.owner, caller) and lock.unlockTime > now) {
        alreadyLocked := alreadyLocked + lock.amount;
      };
    };
    let avail = if (balance > alreadyLocked) { balance - alreadyLocked } else 0;
    if (avail < amount) return #err("Insufficient available balance");
    let lockId = caller.toText() # "-" # now.toText();
    let lock : VestingTypes.CoinLock = {
      id         = lockId;
      owner      = caller;
      amount;
      lockedAt   = now;
      unlockTime;
    };
    locks.add(lockId, lock);
    #ok(lock);
  };

  /// Unlock expired coin locks for the caller; returns total amount unlocked.
  public func unlockCoins(
    caller : Principal,
    locks  : Map.Map<Text, VestingTypes.CoinLock>,
    now    : Common.Timestamp,
  ) : Common.Result<Nat, Text> {
    var total : Nat = 0;
    let expiredKeys = List.empty<Text>();
    for ((k, lock) in locks.entries()) {
      if (Principal.equal(lock.owner, caller) and lock.unlockTime <= now) {
        total := total + lock.amount;
        expiredKeys.add(k);
      };
    };
    for (k in expiredKeys.values()) {
      locks.remove(k);
    };
    #ok(total);
  };

  /// Compute a user's available (spendable) balance, accounting for locks and unvested tokens.
  public func availableBalance(
    principal : Principal,
    accounts  : Map.Map<Principal, WTypes.Account>,
    schedules : Map.Map<Principal, VestingTypes.VestingSchedule>,
    locks     : Map.Map<Text, VestingTypes.CoinLock>,
    now       : Common.Timestamp,
  ) : Nat {
    let balance = switch (accounts.get(principal)) {
      case null 0;
      case (?acc) acc.balance;
    };
    // Sum locked coins (not yet expired)
    var locked : Nat = 0;
    for ((_, lock) in locks.entries()) {
      if (Principal.equal(lock.owner, principal) and lock.unlockTime > now) {
        locked := locked + lock.amount;
      };
    };
    // Compute unvested from schedule (already-released portion is already in balance)
    let unvested = switch (schedules.get(principal)) {
      case null 0;
      case (?schedule) unvestedAmount(schedule, now);
    };
    let deduction = locked + unvested;
    if (balance > deduction) { balance - deduction } else 0;
  };
};
