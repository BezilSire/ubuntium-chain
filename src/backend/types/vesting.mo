import Common "common";

module {
  /// On-chain vesting schedule for any allocation beneficiary.
  public type VestingSchedule = {
    id            : Text;
    beneficiary   : Principal;
    totalAmount   : Nat;
    startTime     : Common.Timestamp;
    cliffMonths   : Nat;   // always 3
    vestingMonths : Nat;   // always 7
    released      : Nat;
  };

  /// Voluntary coin lock placed by a user.
  public type CoinLock = {
    id         : Text;
    owner      : Principal;
    amount     : Nat;
    lockedAt   : Common.Timestamp;
    unlockTime : Common.Timestamp;
  };
};
