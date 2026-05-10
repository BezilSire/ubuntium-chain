import Common "common";

module {
  public type Account = {
    principal : Principal;
    balance   : Nat;
    createdAt : Common.Timestamp;
  };
};
