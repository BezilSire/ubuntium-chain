module {
  /// Configuration for the self-serve airdrop campaign.
  public type SelfServeAirdropConfig = {
    enabled        : Bool;
    amountPerClaim : Nat;
    maxQuota       : Nat;
    totalClaimed   : Nat;
  };

  /// A record of a single self-serve airdrop claim.
  public type SelfServeClaimRecord = {
    address   : Text;
    claimedAt : Int;
  };

  /// Result type returned by claimSelfServeAirdrop.
  public type SelfServeClaimResult = {
    #ok  : Nat;  // amount credited
    #err : Text; // error message
  };
};
