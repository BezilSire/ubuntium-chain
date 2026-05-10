import List "mo:core/List";
import Map "mo:core/Map";
import BlockchainLib "lib/blockchain";
import BTypes "types/blockchain";
import WTypes "types/wallet";
import BlockchainApi "mixins/blockchain-api";
import WalletApi "mixins/wallet-api";
import AdminTypes "types/admin";
import FTypes "types/faucet";
import VTypes "types/vesting";
import AdminApi "mixins/admin-api";
import AdminLib "lib/admin";
import StatsApi "mixins/stats-api";
import AirdropTypes "types/airdrop";
import AirdropApi "mixins/airdrop-api";

actor {
  // ── Stable state ──────────────────────────────────────────────
  let chain    : List.List<BTypes.Block>            = List.empty<BTypes.Block>();
  let accounts : Map.Map<Principal, WTypes.Account> = Map.empty<Principal, WTypes.Account>();
  let txList   : List.List<BTypes.Transaction>      = List.empty<BTypes.Transaction>();

  // ── Admin & tokenomics state ───────────────────────────────────
  let adminHolder      : Map.Map<Text, Principal>                      = Map.empty<Text, Principal>();
  let faucetTasks      : Map.Map<Text, FTypes.FaucetTask>              = Map.empty<Text, FTypes.FaucetTask>();
  let faucetClaims     : List.List<FTypes.ClaimRecord>                 = List.empty<FTypes.ClaimRecord>();
  let vestingSchedules : Map.Map<Principal, VTypes.VestingSchedule>   = Map.empty<Principal, VTypes.VestingSchedule>();
  let coinLocks        : Map.Map<Text, VTypes.CoinLock>               = Map.empty<Text, VTypes.CoinLock>();
  let allocations      : Map.Map<Text, AdminTypes.AllocationBucket>   = Map.empty<Text, AdminTypes.AllocationBucket>();
  // ── Self-serve airdrop state ───────────────────────────────────────
  let selfServeConfig   = { var enabled = false; var amountPerClaim = 0; var maxQuota = 0; var totalClaimed = 0 };
  let selfServeClaims   : Map.Map<Text, AirdropTypes.SelfServeClaimRecord> = Map.empty<Text, AirdropTypes.SelfServeClaimRecord>();
  // Address → balance map for self-serve airdrop credits (keyed by ubt_ address string)
  let selfServeAccounts : Map.Map<Text, Nat> = Map.empty<Text, Nat>();

  // ── Bootstrap: create genesis block and seed allocations ────────
  if (chain.size() == 0) {
    chain.add(BlockchainLib.makeGenesis());
    for (bucket in AdminLib.makeDefaultBuckets().values()) {
      allocations.add(bucket.name, bucket);
    };
  };

  // ── Mixins ────────────────────────────────────────────────────
  include BlockchainApi(chain, accounts, txList);
  include WalletApi(chain, accounts, txList);
  include AdminApi(adminHolder, faucetTasks, faucetClaims, vestingSchedules, coinLocks, accounts, allocations);
  include StatsApi(faucetTasks, faucetClaims);
  include AirdropApi(adminHolder, selfServeConfig, selfServeClaims, selfServeAccounts, allocations);
};
