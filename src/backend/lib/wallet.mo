import Map "mo:core/Map";
import List "mo:core/List";
import Types "../types/wallet";
import BTypes "../types/blockchain";
import Common "../types/common";
import Time "mo:core/Time";
import Principal "mo:core/Principal";

module {
  public let INITIAL_BALANCE : Nat = 0;

  /// Return existing account or create and register a new one with zero balance.
  public func getOrCreate(
    accounts : Map.Map<Principal, Types.Account>,
    p        : Principal,
  ) : Types.Account {
    switch (accounts.get(p)) {
      case (?acc) acc;
      case null {
        let acc : Types.Account = {
          principal = p;
          balance   = INITIAL_BALANCE;
          createdAt = Time.now();
        };
        accounts.add(p, acc);
        acc;
      };
    };
  };

  /// Execute a transfer: validate, debit sender, credit receiver.
  /// Returns the new Transaction record on success.
  public func executeTransfer(
    accounts   : Map.Map<Principal, Types.Account>,
    txList     : List.List<BTypes.Transaction>,
    sender     : Principal,
    receiver   : Principal,
    amount     : Nat,
    memo       : ?Text,
    blockIndex : Nat,
  ) : Common.Result<BTypes.Transaction, Text> {
    if (amount == 0) return #err("Amount must be greater than 0");
    if (Principal.equal(sender, receiver)) return #err("Cannot send to yourself");
    let senderAcc = getOrCreate(accounts, sender);
    if (senderAcc.balance < amount) return #err("Insufficient balance");
    // ensure receiver account exists
    let receiverAcc = getOrCreate(accounts, receiver);
    // debit sender
    accounts.add(sender, { senderAcc with balance = senderAcc.balance - amount });
    // credit receiver
    accounts.add(receiver, { receiverAcc with balance = receiverAcc.balance + amount });
    let txId = sender.toText() # "-" # receiver.toText() # "-" # Time.now().toText();
    let tx : BTypes.Transaction = {
      id         = txId;
      sender;
      receiver;
      amount;
      memo;
      timestamp  = Time.now();
      blockIndex;
    };
    txList.add(tx);
    #ok(tx);
  };
};
