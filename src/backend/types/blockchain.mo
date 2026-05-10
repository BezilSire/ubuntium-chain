import Common "common";

module {
  public type Transaction = {
    id       : Common.TxId;
    sender   : Principal;
    receiver : Principal;
    amount   : Nat;
    memo     : ?Text;
    timestamp : Common.Timestamp;
    blockIndex : Nat;
  };

  public type Block = {
    index        : Nat;
    hash         : Text;
    previousHash : Text;
    timestamp    : Common.Timestamp;
    transactions : [Transaction];
    nonce        : Nat;
  };

  public type ChainStatus = {
    isValid     : Bool;
    totalBlocks : Nat;
    latestHash  : Text;
    errors      : [Text];
  };
};
