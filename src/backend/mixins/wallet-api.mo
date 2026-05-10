import List "mo:core/List";
import Map "mo:core/Map";
import BTypes "../types/blockchain";
import WTypes "../types/wallet";
import Common "../types/common";
import BlockchainLib "../lib/blockchain";
import WalletLib "../lib/wallet";
import Principal "mo:core/Principal";

mixin (
  chain    : List.List<BTypes.Block>,
  accounts : Map.Map<Principal, WTypes.Account>,
  txList   : List.List<BTypes.Transaction>,
) {
  /// Returns (or creates) the caller's account.
  public shared ({ caller }) func getMyAccount() : async WTypes.Account {
    WalletLib.getOrCreate(accounts, caller);
  };

  /// Returns an account by principal.
  public query func getAccountByPrincipal(p : Principal) : async ?WTypes.Account {
    accounts.get(p);
  };

  /// Returns all accounts (for recipient lookup).
  public query func getAllAccounts() : async [WTypes.Account] {
    accounts.values().toArray();
  };

  /// Transfer UBT to another user; creates a new block on success.
  public shared ({ caller }) func transfer(
    receiver : Principal,
    amount   : Nat,
    memo     : ?Text,
  ) : async Common.Result<BTypes.Block, Text> {
    // ensure caller account exists (auto-register)
    ignore WalletLib.getOrCreate(accounts, caller);
    let blockIndex = chain.size();
    switch (WalletLib.executeTransfer(accounts, txList, caller, receiver, amount, memo, blockIndex)) {
      case (#err(e)) #err(e);
      case (#ok(tx)) {
        let block = BlockchainLib.appendBlock(chain, [tx]);
        #ok(block);
      };
    };
  };

  /// Returns all transactions involving the caller (sent + received), newest first.
  public shared ({ caller }) func getMyTransactions() : async [BTypes.Transaction] {
    let all = txList.toArray();
    let mine = all.filter(func(tx) { Principal.equal(tx.sender, caller) or Principal.equal(tx.receiver, caller) });
    mine.reverse();
  };

  /// Returns the full transaction ledger.
  public query func getAllTransactions() : async [BTypes.Transaction] {
    txList.toArray();
  };
};
