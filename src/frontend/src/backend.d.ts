import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Account {
    principal: Principal;
    balance: bigint;
    createdAt: Timestamp;
}
export type Timestamp = bigint;
export type Result_2 = {
    __kind__: "ok";
    ok: Block;
} | {
    __kind__: "err";
    err: string;
};
export interface FaucetTask {
    id: string;
    reward: bigint;
    title: string;
    active: boolean;
    createdAt: Timestamp;
    description: string;
}
export type TxId = string;
export interface VestingSchedule {
    id: string;
    startTime: Timestamp;
    beneficiary: Principal;
    released: bigint;
    totalAmount: bigint;
    cliffMonths: bigint;
    vestingMonths: bigint;
}
export interface CoinLock {
    id: string;
    unlockTime: Timestamp;
    owner: Principal;
    lockedAt: Timestamp;
    amount: bigint;
}
export interface AirdropResult {
    recipient: Principal;
    error?: string;
    success: boolean;
    amount: bigint;
}
export interface TaskStats {
    reward: bigint;
    title: string;
    totalDistributed: bigint;
    claimCount: bigint;
    taskId: string;
}
export type SelfServeClaimResult = {
    __kind__: "ok";
    ok: bigint;
} | {
    __kind__: "err";
    err: string;
};
export interface SelfServeAirdropConfig {
    maxQuota: bigint;
    totalClaimed: bigint;
    enabled: boolean;
    amountPerClaim: bigint;
}
export type Result_5 = {
    __kind__: "ok";
    ok: Account;
} | {
    __kind__: "err";
    err: string;
};
export type Result_1 = {
    __kind__: "ok";
    ok: bigint;
} | {
    __kind__: "err";
    err: string;
};
export interface Transaction {
    id: TxId;
    memo?: string;
    sender: Principal;
    blockIndex: bigint;
    timestamp: Timestamp;
    amount: bigint;
    receiver: Principal;
}
export type Result_4 = {
    __kind__: "ok";
    ok: CoinLock;
} | {
    __kind__: "err";
    err: string;
};
export interface FaucetStatsResult {
    totalClaimed: bigint;
    perTask: Array<TaskStats>;
    uniqueClaimers: bigint;
}
export interface ChainStatus {
    errors: Array<string>;
    latestHash: string;
    totalBlocks: bigint;
    isValid: boolean;
}
export type Result = {
    __kind__: "ok";
    ok: FaucetTask;
} | {
    __kind__: "err";
    err: string;
};
export type Result_3 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: string;
};
export interface SelfServeClaimRecord {
    claimedAt: bigint;
    address: string;
}
export interface ClaimRecord {
    claimedAt: Timestamp;
    claimedBy: Principal;
    taskId: string;
}
export interface Block {
    hash: string;
    nonce: bigint;
    timestamp: Timestamp;
    index: bigint;
    transactions: Array<Transaction>;
    previousHash: string;
}
export interface AirdropEntry {
    recipient: Principal;
    amount: bigint;
}
export interface AllocationBucket {
    total: bigint;
    distributed: bigint;
    name: string;
}
export interface backendInterface {
    claimAdminRole(): Promise<Result_3>;
    claimFaucetTask(taskId: string): Promise<Result_5>;
    claimSelfServeAirdrop(address: string): Promise<SelfServeClaimResult>;
    createFaucetTask(title: string, description: string, reward: bigint): Promise<Result>;
    deleteFaucetTask(id: string): Promise<Result_3>;
    getAccountByPrincipal(p: Principal): Promise<Account | null>;
    getAdmin(): Promise<Principal>;
    getAllAccounts(): Promise<Array<Account>>;
    getAllTransactions(): Promise<Array<Transaction>>;
    getAllocations(): Promise<Array<AllocationBucket>>;
    getBlock(index: bigint): Promise<Block | null>;
    getChain(): Promise<Array<Block>>;
    getCoinLocks(): Promise<Array<CoinLock>>;
    getFaucetClaims(): Promise<Array<ClaimRecord>>;
    getFaucetStats(): Promise<FaucetStatsResult>;
    getFaucetTasks(): Promise<Array<FaucetTask>>;
    getMyAccount(): Promise<Account>;
    getMyAvailableBalance(): Promise<bigint>;
    getMyTransactions(): Promise<Array<Transaction>>;
    getSelfServeAirdropClaims(): Promise<Array<SelfServeClaimRecord>>;
    getSelfServeAirdropConfig(): Promise<SelfServeAirdropConfig>;
    getVestingSchedules(): Promise<Array<VestingSchedule>>;
    hasAdmin(): Promise<boolean>;
    isAdmin(): Promise<boolean>;
    lockCoins(amount: bigint, unlockTime: Timestamp): Promise<Result_4>;
    releaseVested(): Promise<Result_1>;
    setAdmin(newAdmin: Principal): Promise<Result_3>;
    setSelfServeAirdropConfig(enabled: boolean, amountPerClaim: bigint, maxQuota: bigint): Promise<Result_3>;
    submitAirdrop(entries: Array<AirdropEntry>): Promise<Array<AirdropResult>>;
    transfer(receiver: Principal, amount: bigint, memo: string | null): Promise<Result_2>;
    unlockCoins(): Promise<Result_1>;
    updateFaucetTask(id: string, title: string, description: string, reward: bigint, active: boolean): Promise<Result>;
    validateChain(): Promise<ChainStatus>;
}
