import Time "mo:core/Time";

module {
  public type Timestamp = Time.Time; // Int nanoseconds
  public type TxId = Text;

  public type Result<T, E> = { #ok : T; #err : E };
};
