import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import AdminTypes "../types/admin";
import WTypes "../types/wallet";

module {
  /// Initial allocation bucket definitions (amounts in whole UBT units).
  public func makeDefaultBuckets() : [AdminTypes.AllocationBucket] {
    [
      { name = "community"; total = 6_750_000; distributed = 0 },
      { name = "treasury";  total = 3_750_000; distributed = 0 },
      { name = "team";      total = 2_625_000; distributed = 0 },
      { name = "reserve";   total = 1_125_000; distributed = 0 },
    ];
  };

  /// Distribute airdrop entries: transfer from community allocation to each recipient.
  /// Returns per-entry results (success/failure).
  public func processAirdrop(
    entries         : [AdminTypes.AirdropEntry],
    accounts        : Map.Map<Principal, WTypes.Account>,
    communityBucket : AdminTypes.AllocationBucket,
  ) : ([AdminTypes.AirdropResult], AdminTypes.AllocationBucket) {
    let results = List.empty<AdminTypes.AirdropResult>();
    var bucket = communityBucket;
    for (entry in entries.values()) {
      let available = if (bucket.total > bucket.distributed) { bucket.total - bucket.distributed } else 0;
      if (available < entry.amount) {
        results.add({
          recipient = entry.recipient;
          amount    = entry.amount;
          success   = false;
          error     = ?("Insufficient community allocation: available " # available.toText() # " UBT");
        });
      } else {
        // Credit recipient
        let now = 0 : Int; // caller provides time; we just update balance
        switch (accounts.get(entry.recipient)) {
          case null {
            accounts.add(entry.recipient, {
              principal = entry.recipient;
              balance   = entry.amount;
              createdAt = 0;
            });
          };
          case (?acc) {
            accounts.add(entry.recipient, { acc with balance = acc.balance + entry.amount });
          };
        };
        bucket := { bucket with distributed = bucket.distributed + entry.amount };
        results.add({
          recipient = entry.recipient;
          amount    = entry.amount;
          success   = true;
          error     = null;
        });
      };
    };
    (results.toArray(), bucket);
  };

  /// Return true if the caller equals the stored admin principal.
  public func isAdminPrincipal(caller : Principal, adminPrincipal : Principal) : Bool {
    Principal.equal(caller, adminPrincipal);
  };
};
