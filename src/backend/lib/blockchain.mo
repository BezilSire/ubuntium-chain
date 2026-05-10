import List "mo:core/List";
import Types "../types/blockchain";
import Time "mo:core/Time";

module {
  /// Compute a deterministic hash string for a block.
  public func computeHash(
    index        : Nat,
    previousHash : Text,
    timestamp    : Int,
    nonce        : Nat,
    transactions : [Types.Transaction],
  ) : Text {
    var txData = "";
    for (tx in transactions.values()) {
      txData := txData # tx.id # tx.sender.toText() # tx.receiver.toText() # tx.amount.toText();
    };
    index.toText() # "|" # previousHash # "|" # timestamp.toText() # "|" # nonce.toText() # "|" # txData;
  };

  /// Build the genesis block (index 0).
  public func makeGenesis() : Types.Block {
    let ts = Time.now();
    let genesis : Types.Block = {
      index        = 0;
      previousHash = "0000000000000000";
      timestamp    = ts;
      transactions = [];
      nonce        = 0;
      hash         = computeHash(0, "0000000000000000", ts, 0, []);
    };
    genesis;
  };

  /// Append a new block with the given transactions onto the chain.
  public func appendBlock(
    chain        : List.List<Types.Block>,
    transactions : [Types.Transaction],
  ) : Types.Block {
    let index = chain.size();
    let prevHash = switch (chain.last()) {
      case (?b) b.hash;
      case null "0000000000000000";
    };
    let ts = Time.now();
    let nonce = index; // simple deterministic nonce
    let block : Types.Block = {
      index;
      previousHash = prevHash;
      timestamp    = ts;
      transactions;
      nonce;
      hash         = computeHash(index, prevHash, ts, nonce, transactions);
    };
    chain.add(block);
    block;
  };

  /// Validate the full chain — checks hash links.
  public func validateChain(chain : List.List<Types.Block>) : Types.ChainStatus {
    let errors = List.empty<Text>();
    let blocks = chain.toArray();
    var isValid = true;
    for (i in blocks.keys()) {
      let b = blocks[i];
      let expected = computeHash(b.index, b.previousHash, b.timestamp, b.nonce, b.transactions);
      if (b.hash != expected) {
        isValid := false;
        errors.add("Block " # b.index.toText() # " hash mismatch");
      };
      if (i > 0 and b.previousHash != blocks[i - 1].hash) {
        isValid := false;
        errors.add("Block " # b.index.toText() # " broken chain link");
      };
    };
    let latestHash = switch (chain.last()) {
      case (?b) b.hash;
      case null "";
    };
    {
      isValid;
      totalBlocks = chain.size();
      latestHash;
      errors = errors.toArray();
    };
  };
};
