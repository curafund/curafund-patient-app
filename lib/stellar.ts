/**
 * The only module that knows about the Stellar network. Components never
 * build transactions or read network settings themselves.
 *
 * Network configuration, the generated contract clients in lib/contracts/,
 * contract reads, events and the patient's transactions (docs/SCREENS.md).
 */
import { Client as RegistryClient } from "@/lib/contracts/registry";
import { Client as WalletClient, type Claim as ContractClaim } from "@/lib/contracts/wallet";

export interface NetworkConfig {
  network: "testnet";
  rpcUrl: string;
  passphrase: string;
  /** `null` until the contracts are deployed and their ids configured. */
  contracts: { registry: string; wallet: string } | null;
}

export const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";

type PublicEnv = Record<string, string | undefined>;

const CONTRACT_ID = /^C[A-Z2-7]{55}$/;

function readContractIds(env: PublicEnv): NetworkConfig["contracts"] {
  const registry = env.EXPO_PUBLIC_REGISTRY_CONTRACT_ID?.trim() ?? "";
  const wallet = env.EXPO_PUBLIC_WALLET_CONTRACT_ID?.trim() ?? "";
  if (!registry && !wallet) return null;
  if (!registry || !wallet) {
    throw new Error("Set both EXPO_PUBLIC_REGISTRY_CONTRACT_ID and EXPO_PUBLIC_WALLET_CONTRACT_ID, or neither");
  }
  for (const [name, id] of [
    ["EXPO_PUBLIC_REGISTRY_CONTRACT_ID", registry],
    ["EXPO_PUBLIC_WALLET_CONTRACT_ID", wallet],
  ] as const) {
    if (!CONTRACT_ID.test(id)) throw new Error(`${name} is not a contract id (C followed by 55 characters)`);
  }
  return { registry, wallet };
}

/**
 * Reads the public network settings. The app is testnet-only until the
 * mainnet milestone, so any other network is refused rather than ignored.
 */
export function readNetworkConfig(env: PublicEnv): NetworkConfig {
  const network = env.EXPO_PUBLIC_STELLAR_NETWORK ?? "testnet";
  if (network !== "testnet") {
    throw new Error(`EXPO_PUBLIC_STELLAR_NETWORK must be "testnet" until the mainnet milestone, got "${network}"`);
  }

  const rpcUrl = env.EXPO_PUBLIC_STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
  let parsed: URL;
  try {
    parsed = new URL(rpcUrl);
  } catch {
    throw new Error(`EXPO_PUBLIC_STELLAR_RPC_URL is not a URL: "${rpcUrl}"`);
  }
  if (parsed.protocol !== "https:") {
    throw new Error("EXPO_PUBLIC_STELLAR_RPC_URL must use https");
  }

  const passphrase = env.EXPO_PUBLIC_STELLAR_NETWORK_PASSPHRASE ?? TESTNET_PASSPHRASE;
  if (passphrase !== TESTNET_PASSPHRASE) {
    throw new Error("EXPO_PUBLIC_STELLAR_NETWORK_PASSPHRASE does not match the testnet passphrase");
  }

  return { network, rpcUrl, passphrase, contracts: readContractIds(env) };
}

/** A Soroban symbol: what a plan id may look like. */
const PLAN_ID = /^[A-Za-z0-9_]{1,32}$/;

/** The plan ids offered on Choose plan, from a comma-separated list; invalid ids are dropped. */
export function readPlanIds(text: string | undefined): string[] {
  const ids = (text ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => PLAN_ID.test(id));
  return [...new Set(ids)];
}

/**
 * The public settings built into the app. Expo inlines each variable only
 * where it is read by its full name, so they are listed one by one.
 */
export function appConfig(): NetworkConfig {
  return readNetworkConfig({
    EXPO_PUBLIC_STELLAR_NETWORK: process.env.EXPO_PUBLIC_STELLAR_NETWORK,
    EXPO_PUBLIC_STELLAR_RPC_URL: process.env.EXPO_PUBLIC_STELLAR_RPC_URL,
    EXPO_PUBLIC_STELLAR_NETWORK_PASSPHRASE: process.env.EXPO_PUBLIC_STELLAR_NETWORK_PASSPHRASE,
    EXPO_PUBLIC_REGISTRY_CONTRACT_ID: process.env.EXPO_PUBLIC_REGISTRY_CONTRACT_ID,
    EXPO_PUBLIC_WALLET_CONTRACT_ID: process.env.EXPO_PUBLIC_WALLET_CONTRACT_ID,
  });
}

/** The plans offered to patients in this build. */
export function offeredPlanIds(): string[] {
  return readPlanIds(process.env.EXPO_PUBLIC_PLAN_IDS);
}

export interface Contracts {
  config: NetworkConfig;
  registry: RegistryClient;
  wallet: WalletClient;
}

/** Contract clients for reads. Throws when no contract ids are configured. */
export function connectContracts(config: NetworkConfig): Contracts {
  if (!config.contracts) throw new Error("The CuraFund contract ids are not configured");
  const base = { rpcUrl: config.rpcUrl, networkPassphrase: config.passphrase };
  return {
    config,
    registry: new RegistryClient({ ...base, contractId: config.contracts.registry }),
    wallet: new WalletClient({ ...base, contractId: config.contracts.wallet }),
  };
}

export interface PlanService {
  code: string;
  /** Price in the asset's smallest unit. */
  price: bigint;
  maxPerYear: number;
}

export interface Plan {
  id: string;
  services: PlanService[];
}

export type ClaimStatus = "Pending" | "Paid" | "Rejected";

/** A claim as the screens use it: plain values, the receipt hash in hex. */
export interface ClaimView {
  id: bigint;
  patient: string;
  clinic: string;
  planId: string;
  service: string;
  amount: bigint;
  receiptHash: string;
  year: number;
  /** Ledger time the claim was requested, in seconds since the epoch. */
  requestedAt: bigint;
  status: ClaimStatus;
}

const toHex = (bytes: Uint8Array): string => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

export function toClaimView(claim: ContractClaim): ClaimView {
  return {
    id: BigInt(claim.id),
    patient: claim.patient,
    clinic: claim.clinic,
    planId: claim.plan_id,
    service: claim.service,
    amount: BigInt(claim.amount),
    receiptHash: toHex(claim.receipt_hash),
    year: claim.year,
    requestedAt: BigInt(claim.requested_at),
    status: claim.status.tag,
  };
}

/** The plan with its price list, or `null` when the registry has no such plan. */
export async function getPlan(contracts: Contracts, planId: string): Promise<Plan | null> {
  const plan = (await contracts.registry.get_plan({ plan_id: planId })).result;
  if (!plan) return null;
  return {
    id: plan.id,
    services: plan.services.map((service) => ({
      code: service.code,
      price: BigInt(service.price),
      maxPerYear: service.max_per_year,
    })),
  };
}

/** The patient's plan id and balance, or `null` when they are not enrolled. */
export async function getAccount(contracts: Contracts, patient: string): Promise<{ planId: string; balance: bigint } | null> {
  const account = (await contracts.wallet.account({ patient })).result;
  return account ? { planId: account.plan_id, balance: BigInt(account.balance) } : null;
}

export async function getUsage(contracts: Contracts, patient: string, service: string, year: number): Promise<number> {
  return (await contracts.wallet.usage({ patient, service, year })).result;
}

export async function getClaim(contracts: Contracts, id: bigint): Promise<ClaimView | null> {
  const claim = (await contracts.wallet.claim({ claim_id: id })).result;
  return claim ? toClaimView(claim) : null;
}

export async function isWalletPaused(contracts: Contracts): Promise<boolean> {
  return (await contracts.wallet.is_paused()).result;
}
