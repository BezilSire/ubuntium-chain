import Map "mo:core/Map";
import AirdropTypes "../types/airdrop";
import AdminTypes "../types/admin";
import WTypes "../types/wallet";
import Time "mo:core/Time";

module {
  /// Attempt to claim the self-serve airdrop for the given wallet address.
  /// Credits the account immediately (no vesting) and deducts from the community bucket.
  public func claimSelfServeAirdrop(
    config          : AirdropTypes.SelfServeAirdropConfig,
    claims          : Map.Map<Text, AirdropTypes.SelfServeClaimRecord>,
    accounts        : Map.Map<Text, Nat>,
    communityBucket : AdminTypes.AllocationBucket,
    address         : Text,
    now             : Int,
  ) : (
    AirdropTypes.SelfServeClaimResult,
    AirdropTypes.SelfServeAirdropConfig,
    AdminTypes.AllocationBucket,
  ) {
    if (not config.enabled) {
      return (#err("Airdrop campaign is not active"), config, communityBucket);
    };
    if (config.maxQuota > 0 and config.totalClaimed >= config.maxQuota) {
      return (#err("Airdrop quota has been reached"), config, communityBucket);
    };
    if (claims.containsKey(address)) {
      return (#err("This address has already claimed the airdrop"), config, communityBucket);
    };
    let available = if (communityBucket.total > communityBucket.distributed) {
      communityBucket.total - communityBucket.distributed;
    } else { 0 };
    if (available < config.amountPerClaim) {
      return (#err("Insufficient community allocation"), config, communityBucket);
    };
    // Credit account (create if absent)
    let current = switch (accounts.get(address)) {
      case (?bal) bal;
      case null   0;
    };
    accounts.add(address, current + config.amountPerClaim);
    // Record claim
    claims.add(address, { address; claimedAt = now });
    // Update config and bucket
    let newConfig  = { config  with totalClaimed   = config.totalClaimed + 1 };
    let newBucket  = { communityBucket with distributed = communityBucket.distributed + config.amountPerClaim };
    (#ok(config.amountPerClaim), newConfig, newBucket);
  };
};
