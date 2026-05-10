import Map "mo:core/Map";
import Common "../types/common";
import AdminTypes "../types/admin";
import AirdropTypes "../types/airdrop";
import WTypes "../types/wallet";
import AirdropLib "../lib/airdrop";
import AdminLib "../lib/admin";
import Principal "mo:core/Principal";
import Time "mo:core/Time";

mixin (
  adminHolder      : Map.Map<Text, Principal>,
  selfServeConfig  : { var enabled : Bool; var amountPerClaim : Nat; var maxQuota : Nat; var totalClaimed : Nat },
  selfServeClaims  : Map.Map<Text, AirdropTypes.SelfServeClaimRecord>,
  selfServeAccounts : Map.Map<Text, Nat>,
  allocations      : Map.Map<Text, AdminTypes.AllocationBucket>,
) {
  func airdropGetAdminPrincipal() : Principal {
    switch (adminHolder.get("admin")) {
      case (?p) p;
      case null Principal.fromText("2vxsx-fae");
    };
  };

  func readConfig() : AirdropTypes.SelfServeAirdropConfig {
    {
      enabled        = selfServeConfig.enabled;
      amountPerClaim = selfServeConfig.amountPerClaim;
      maxQuota       = selfServeConfig.maxQuota;
      totalClaimed   = selfServeConfig.totalClaimed;
    };
  };

  func writeConfig(cfg : AirdropTypes.SelfServeAirdropConfig) {
    selfServeConfig.enabled        := cfg.enabled;
    selfServeConfig.amountPerClaim := cfg.amountPerClaim;
    selfServeConfig.maxQuota       := cfg.maxQuota;
    selfServeConfig.totalClaimed   := cfg.totalClaimed;
  };

  /// Returns the current self-serve airdrop configuration. Anyone can call.
  public query func getSelfServeAirdropConfig() : async AirdropTypes.SelfServeAirdropConfig {
    readConfig();
  };

  /// User submits their wallet address to claim the airdrop immediately.
  public shared func claimSelfServeAirdrop(address : Text) : async AirdropTypes.SelfServeClaimResult {
    switch (allocations.get("community")) {
      case null { #err("Community bucket not found") };
      case (?bucket) {
        let (result, newCfg, newBucket) = AirdropLib.claimSelfServeAirdrop(
          readConfig(),
          selfServeClaims,
          selfServeAccounts,
          bucket,
          address,
          Time.now(),
        );
        switch (result) {
          case (#ok(_)) {
            writeConfig(newCfg);
            allocations.add("community", newBucket);
          };
          case (#err(_)) {};
        };
        result;
      };
    };
  };

  /// Admin sets the self-serve airdrop configuration.
  public shared ({ caller }) func setSelfServeAirdropConfig(
    enabled        : Bool,
    amountPerClaim : Nat,
    maxQuota       : Nat,
  ) : async Common.Result<(), Text> {
    if (not AdminLib.isAdminPrincipal(caller, airdropGetAdminPrincipal())) return #err("Unauthorized");
    selfServeConfig.enabled        := enabled;
    selfServeConfig.amountPerClaim := amountPerClaim;
    selfServeConfig.maxQuota       := maxQuota;
    #ok(());
  };

  /// Admin retrieves all self-serve airdrop claims.
  public shared ({ caller }) func getSelfServeAirdropClaims() : async [AirdropTypes.SelfServeClaimRecord] {
    if (not AdminLib.isAdminPrincipal(caller, airdropGetAdminPrincipal())) return [];
    selfServeClaims.values().toArray();
  };
};
