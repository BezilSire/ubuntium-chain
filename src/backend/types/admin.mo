import Common "common";

module {
  /// Four allocation buckets for the 15M UBT supply.
  public type AllocationBucket = {
    name        : Text;
    total       : Nat;
    distributed : Nat;
  };

  /// Single entry in a bulk airdrop submission.
  public type AirdropEntry = {
    recipient : Principal;
    amount    : Nat;
  };

  /// Result of processing one airdrop entry.
  public type AirdropResult = {
    recipient : Principal;
    amount    : Nat;
    success   : Bool;
    error     : ?Text;
  };
};
