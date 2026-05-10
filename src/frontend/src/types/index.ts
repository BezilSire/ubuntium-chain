import type { Principal } from "@icp-sdk/core/principal";

export interface Transaction {
  id: string;
  sender: Principal;
  receiver: Principal;
  amount: bigint;
  memo?: string;
  timestamp: bigint;
  blockIndex: bigint;
}

export interface Block {
  index: bigint;
  hash: string;
  previousHash: string;
  timestamp: bigint;
  transactions: Transaction[];
  nonce: bigint;
}

export interface Account {
  principal: Principal;
  balance: bigint;
  createdAt: bigint;
}

export interface ChainStatus {
  isValid: boolean;
  totalBlocks: bigint;
  latestHash: string;
  errors: string[];
}

export type TransferResult = { ok: Block } | { err: string };

export interface FaucetTask {
  id: string;
  title: string;
  description: string;
  reward: bigint;
  active: boolean;
  createdAt: bigint;
}

export interface ClaimRecord {
  taskId: string;
  claimedBy: Principal;
  claimedAt: bigint;
  amount: bigint;
}

export interface VestingSchedule {
  id: string;
  startTime: bigint;
  beneficiary: Principal;
  released: bigint;
  totalAmount: bigint;
  cliffMonths: bigint;
  vestingMonths: bigint;
}

export interface CoinLock {
  id: string;
  unlockTime: bigint;
  owner: Principal;
  lockedAt: bigint;
  amount: bigint;
}

export interface AllocationBucket {
  total: bigint;
  distributed: bigint;
  name: string;
}

export interface AirdropEntry {
  recipient: Principal;
  amount: bigint;
}

export interface AirdropResult {
  recipient: Principal;
  amount: bigint;
  success: boolean;
  error?: string;
}
export interface SelfServeAirdropConfig {
  enabled: boolean;
  amountPerClaim: bigint;
  maxQuota: bigint;
  totalClaimed: bigint;
}

export interface SelfServeClaimRecord {
  address: string;
  claimedAt: bigint;
}
