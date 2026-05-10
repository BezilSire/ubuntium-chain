import type { backendInterface } from "../backend";
import type { Principal } from "@icp-sdk/core/principal";

const MOCK_PRINCIPAL_1 = { toString: () => "aaaaa-aa", toText: () => "aaaaa-aa" } as unknown as Principal;
const MOCK_PRINCIPAL_2 = { toString: () => "bbbbb-bb", toText: () => "bbbbb-bb" } as unknown as Principal;

const now = BigInt(Date.now()) * BigInt(1_000_000);
const oneMonthNs = BigInt(30) * BigInt(24) * BigInt(3600) * BigInt(1_000_000_000);

const mockTransaction1 = {
  id: "tx-001",
  sender: MOCK_PRINCIPAL_2,
  receiver: MOCK_PRINCIPAL_1,
  amount: BigInt(500) * BigInt(100_000_000),
  blockIndex: BigInt(2),
  timestamp: now - BigInt(86_400_000_000_000),
  memo: "Airdrop reward",
};

const mockTransaction2 = {
  id: "tx-002",
  sender: MOCK_PRINCIPAL_1,
  receiver: MOCK_PRINCIPAL_2,
  amount: BigInt(250) * BigInt(100_000_000),
  blockIndex: BigInt(1),
  timestamp: now - BigInt(172_800_000_000_000),
  memo: undefined,
};

const mockTransaction3 = {
  id: "tx-003",
  sender: MOCK_PRINCIPAL_2,
  receiver: MOCK_PRINCIPAL_1,
  amount: BigInt(100) * BigInt(100_000_000),
  blockIndex: BigInt(1),
  timestamp: now - BigInt(259_200_000_000_000),
  memo: "Faucet claim",
};

const mockBlock2 = {
  index: BigInt(2),
  hash: "0a1b2c3d4e5f6789abcdef0123456789abcdef0123456789abcdef0123456789",
  previousHash: "1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b",
  nonce: BigInt(42389),
  timestamp: now - BigInt(86_400_000_000_000),
  transactions: [mockTransaction1],
};

const mockBlock1 = {
  index: BigInt(1),
  hash: "1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b",
  previousHash: "0000000000000000000000000000000000000000000000000000000000000000",
  nonce: BigInt(19823),
  timestamp: now - BigInt(172_800_000_000_000),
  transactions: [mockTransaction2, mockTransaction3],
};

const genesisBlock = {
  index: BigInt(0),
  hash: "0000000000000000000000000000000000000000000000000000000000000000",
  previousHash: "0000000000000000000000000000000000000000000000000000000000000000",
  nonce: BigInt(0),
  timestamp: now - BigInt(259_200_000_000_000),
  transactions: [],
};

export const mockBackend: backendInterface = {
  getMyAccount: async () => ({
    principal: MOCK_PRINCIPAL_1,
    balance: BigInt(5000) * BigInt(100_000_000),
    createdAt: now - BigInt(259_200_000_000_000),
  }),

  getAllAccounts: async () => [
    {
      principal: MOCK_PRINCIPAL_1,
      balance: BigInt(5000) * BigInt(100_000_000),
      createdAt: now - BigInt(259_200_000_000_000),
    },
    {
      principal: MOCK_PRINCIPAL_2,
      balance: BigInt(2500) * BigInt(100_000_000),
      createdAt: now - BigInt(172_800_000_000_000),
    },
  ],

  getAccountByPrincipal: async (_p: Principal) => ({
    principal: MOCK_PRINCIPAL_1,
    balance: BigInt(5000) * BigInt(100_000_000),
    createdAt: now - BigInt(259_200_000_000_000),
  }),

  getMyTransactions: async () => [mockTransaction1, mockTransaction2, mockTransaction3],

  getAllTransactions: async () => [mockTransaction1, mockTransaction2, mockTransaction3],

  getBlock: async (_index: bigint) => mockBlock2,

  getChain: async () => [mockBlock2, mockBlock1, genesisBlock],

  validateChain: async () => ({
    isValid: true,
    totalBlocks: BigInt(3),
    latestHash: mockBlock2.hash,
    errors: [],
  }),

  transfer: async (_receiver: Principal, _amount: bigint, _memo: string | null) => ({
    __kind__: "ok" as const,
    ok: mockBlock2,
  }),

  claimAdminRole: async () => ({ __kind__: "ok" as const, ok: null }),

  hasAdmin: async () => false,

  claimFaucetTask: async (_taskId: string) => ({
    __kind__: "ok" as const,
    ok: {
      principal: MOCK_PRINCIPAL_1,
      balance: BigInt(5100) * BigInt(100_000_000),
      createdAt: now,
    },
  }),

  createFaucetTask: async (title: string, description: string, reward: bigint) => ({
    __kind__: "ok" as const,
    ok: {
      id: "task-new",
      title,
      description,
      reward,
      active: true,
      createdAt: BigInt(Date.now()) * BigInt(1_000_000),
    },
  }),

  deleteFaucetTask: async (_id: string) => ({ __kind__: "ok" as const, ok: null }),

  getAdmin: async () => MOCK_PRINCIPAL_1,

  getAllocations: async () => [
    {
      name: "Community Distribution",
      total: BigInt(6_750_000) * BigInt(100_000_000),
      distributed: BigInt(500_000) * BigInt(100_000_000),
    },
    {
      name: "Treasury",
      total: BigInt(3_750_000) * BigInt(100_000_000),
      distributed: BigInt(0),
    },
    {
      name: "Team / Founders",
      total: BigInt(2_625_000) * BigInt(100_000_000),
      distributed: BigInt(0),
    },
    {
      name: "Reserve",
      total: BigInt(1_125_000) * BigInt(100_000_000),
      distributed: BigInt(0),
    },
  ],

  getFaucetTasks: async () => [
    {
      id: "task-1",
      title: "Join the Ubuntium Discord",
      description: "Join our community Discord server and introduce yourself in #general to earn your first $UBT.",
      reward: BigInt(50) * BigInt(100_000_000),
      active: true,
      createdAt: BigInt(Date.now()) * BigInt(1_000_000),
    },
    {
      id: "task-2",
      title: "Follow on X (Twitter)",
      description: "Follow @UbuntiumChain on X and retweet our latest announcement post.",
      reward: BigInt(25) * BigInt(100_000_000),
      active: true,
      createdAt: BigInt(Date.now()) * BigInt(1_000_000),
    },
    {
      id: "task-3",
      title: "Submit a Testnet Transaction",
      description: "Send at least 1 $UBT to any address to prove you've used the network.",
      reward: BigInt(100) * BigInt(100_000_000),
      active: false,
      createdAt: BigInt(Date.now()) * BigInt(1_000_000),
    },
  ],

  getCoinLocks: async () => [
    {
      id: "lock-1",
      owner: MOCK_PRINCIPAL_1,
      amount: BigInt(200) * BigInt(100_000_000),
      lockedAt: now - BigInt(86400) * BigInt(1_000_000_000) * BigInt(7),
      unlockTime: now + oneMonthNs * BigInt(2),
    },
  ],

  getVestingSchedules: async () => [
    {
      id: "vest-001",
      beneficiary: MOCK_PRINCIPAL_1,
      totalAmount: BigInt(1000) * BigInt(100_000_000),
      released: BigInt(0),
      startTime: now - oneMonthNs * BigInt(2),
      cliffMonths: BigInt(3),
      vestingMonths: BigInt(7),
    },
  ],

  isAdmin: async () => true,

  lockCoins: async (amount: bigint, unlockTime: bigint) => ({
    __kind__: "ok" as const,
    ok: {
      id: "lock-new",
      owner: MOCK_PRINCIPAL_1,
      amount,
      unlockTime,
      lockedAt: BigInt(Date.now()) * BigInt(1_000_000),
    },
  }),

  getMyAvailableBalance: async () => BigInt(4800) * BigInt(100_000_000),

  releaseVested: async () => ({ __kind__: "ok" as const, ok: BigInt(100) * BigInt(100_000_000) }),

  setAdmin: async (_newAdmin: Principal) => ({ __kind__: "ok" as const, ok: null }),

  submitAirdrop: async (entries) =>
    entries.map((e) => ({ recipient: e.recipient, amount: e.amount, success: true })),

  unlockCoins: async () => ({ __kind__: "ok" as const, ok: BigInt(200) * BigInt(100_000_000) }),

  getFaucetClaims: async () => [],

  getFaucetStats: async () => ({
    totalClaimed: BigInt(175) * BigInt(100_000_000),
    uniqueClaimers: BigInt(7),
    perTask: [
      {
        taskId: "task-1",
        title: "Join the Ubuntium Discord",
        reward: BigInt(50) * BigInt(100_000_000),
        claimCount: BigInt(3),
        totalDistributed: BigInt(150) * BigInt(100_000_000),
      },
      {
        taskId: "task-2",
        title: "Follow on X (Twitter)",
        reward: BigInt(25) * BigInt(100_000_000),
        claimCount: BigInt(1),
        totalDistributed: BigInt(25) * BigInt(100_000_000),
      },
      {
        taskId: "task-3",
        title: "Submit a Testnet Transaction",
        reward: BigInt(100) * BigInt(100_000_000),
        claimCount: BigInt(0),
        totalDistributed: BigInt(0),
      },
    ],
  }),

  getSelfServeAirdropConfig: async () => ({
    enabled: true,
    amountPerClaim: BigInt(500) * BigInt(100_000_000),
    maxQuota: BigInt(1000),
    totalClaimed: BigInt(42),
  }),

  claimSelfServeAirdrop: async (_address: string) => ({
    __kind__: "ok" as const,
    ok: BigInt(500) * BigInt(100_000_000),
  }),

  setSelfServeAirdropConfig: async (
    _enabled: boolean,
    _amountPerClaim: bigint,
    _maxQuota: bigint,
  ) => ({ __kind__: "ok" as const, ok: null }),

  getSelfServeAirdropClaims: async (): Promise<{ address: string; claimedAt: bigint }[]> => [
    { address: "ubt_aaaaa-aa", claimedAt: now - BigInt(3_600_000_000_000) },
    { address: "ubt_bbbbb-bb", claimedAt: now - BigInt(7_200_000_000_000) },
  ],

  updateFaucetTask: async (id, title, description, reward, active) => ({
    __kind__: "ok" as const,
    ok: {
      id,
      title,
      description,
      reward,
      active,
      createdAt: BigInt(Date.now()) * BigInt(1_000_000),
    },
  }),
};
