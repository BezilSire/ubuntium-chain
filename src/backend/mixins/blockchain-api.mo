import List "mo:core/List";
import Map "mo:core/Map";
import BTypes "../types/blockchain";
import WTypes "../types/wallet";
import Common "../types/common";
import BlockchainLib "../lib/blockchain";

mixin (
  chain    : List.List<BTypes.Block>,
  accounts : Map.Map<Principal, WTypes.Account>,
  txList   : List.List<BTypes.Transaction>,
) {
  /// Returns the full blockchain from genesis.
  public query func getChain() : async [BTypes.Block] {
    chain.toArray();
  };

  /// Returns a single block by index.
  public query func getBlock(index : Nat) : async ?BTypes.Block {
    chain.find(func(b) { b.index == index });
  };

  /// Validates the chain and returns status report.
  public query func validateChain() : async BTypes.ChainStatus {
    BlockchainLib.validateChain(chain);
  };
};
