/**
 * The only module that knows about the Stellar network. Components never
 * build transactions or read network settings themselves.
 *
 * Network configuration, the generated contract clients in lib/contracts/,
 * contract reads, events and the patient's transactions (docs/SCREENS.md).
 */
import { Asset, Keypair, Operation, TransactionBuilder, rpc, xdr } from "@stellar/stellar-sdk";
import type { AssembledTransaction } from "@stellar/stellar-sdk/contract";
import { Client as RegistryClient } from "@/lib/contracts/registry";
import { contractErrorCode, walletErrorMessage } from "@/lib/errors";
import { ledgerWindows, parseWalletEvent, patientEventFilters, type WalletEvent } from "@/lib/history";
import { KeyUnavailableError, type PatientSigner } from "@/lib/keys";
import { SPONSOR_LINK_SECONDS } from "@/lib/sponsor";
import messages from "@/messages/en.json";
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

/** A classic Stellar asset, `CODE:ISSUER`, e.g. the plan's USDC. */
export interface PlanAsset {
  code: string;
  issuer: string;
}

/** Reads `CODE:ISSUER`; `null` when missing or malformed. */
export function readPlanAsset(text: string | undefined): PlanAsset | null {
  const match = /^([A-Za-z0-9]{1,12}):(G[A-Z2-7]{55})$/.exec((text ?? "").trim());
  return match?.[1] && match[2] ? { code: match[1], issuer: match[2] } : null;
}

/** The plan asset patients withdraw to their own account. */
export function planAsset(): PlanAsset | null {
  return readPlanAsset(process.env.EXPO_PUBLIC_PLAN_ASSET);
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

/**
 * How long one RPC request may take. Without a limit a request dropped by a
 * bad mobile connection would wait forever and the screen would never leave
 * its loading state.
 */
const RPC_TIMEOUT_MS = 30_000;

function rpcServer(config: NetworkConfig): rpc.Server {
  return new rpc.Server(config.rpcUrl, { timeout: RPC_TIMEOUT_MS });
}

const EVENTS_PER_PAGE = 100;
const PARALLEL_REQUESTS = 4;
/**
 * The oldest retained ledger moves while we read and RPC nodes disagree on
 * it, so scans start this many ledgers (about 1.5 hours) after it.
 */
const RETENTION_MARGIN_LEDGERS = 1_000;

/** About one hour of ledgers, for the frequent refresh on My plan. */
export const RECENT_LEDGERS = 720;

/**
 * The patient's wallet events the RPC still holds (about 7 days), in ledger
 * order; only the last `recentLedgers` when given, for frequent refreshes.
 */
export async function patientEvents(contracts: Contracts, patient: string, recentLedgers?: number): Promise<WalletEvent[]> {
  const server = rpcServer(contracts.config);
  const filters = patientEventFilters(contracts.wallet.options.contractId, patient);
  const health = await server.getHealth();
  const oldest = health.oldestLedger + RETENTION_MARGIN_LEDGERS;
  const start = recentLedgers === undefined ? oldest : Math.max(oldest, health.latestLedger - recentLedgers);
  const windows = ledgerWindows(start, health.latestLedger + 1);

  const readWindow = async ([startLedger, endLedger]: [number, number]): Promise<WalletEvent[]> => {
    const found: WalletEvent[] = [];
    let page = await server.getEvents({ startLedger, endLedger, filters, limit: EVENTS_PER_PAGE });
    for (;;) {
      for (const event of page.events) {
        // A cursor page is not bounded by endLedger; the next window has the rest.
        if (event.ledger >= endLedger) return found;
        const parsed = parseWalletEvent(event);
        if (parsed) found.push(parsed);
      }
      if (page.events.length < EVENTS_PER_PAGE) return found;
      page = await server.getEvents({ cursor: page.cursor, filters, limit: EVENTS_PER_PAGE });
    }
  };

  const events: WalletEvent[] = [];
  for (let index = 0; index < windows.length; index += PARALLEL_REQUESTS) {
    const batch = await Promise.all(windows.slice(index, index + PARALLEL_REQUESTS).map(readWindow));
    events.push(...batch.flat());
  }
  return events;
}

/**
 * Whether `address` exists on the network (a new key needs funding first).
 * Reads the ledger entry directly: the SDK's `getAccount` reports network
 * errors as "Account not found", which would hide a failed request.
 */
export async function accountExists(config: NetworkConfig, address: string): Promise<boolean> {
  const key = xdr.LedgerKey.account(new xdr.LedgerKeyAccount({ accountId: Keypair.fromPublicKey(address).xdrAccountId() }));
  const response = await rpcServer(config).getLedgerEntries(key);
  return response.entries.length > 0;
}

/** Gives a new testnet account its starting XLM for network fees. Testnet only. */
export async function fundTestnetAccount(config: NetworkConfig, address: string): Promise<void> {
  if (config.network !== "testnet") throw new Error("Friendbot only exists on testnet");
  const response = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(address)}`);
  if (!response.ok && !(await accountExists(config, address))) {
    throw new Error(`Friendbot could not fund the account (HTTP ${response.status})`);
  }
}

/** The states a transaction moves through, in order. */
export type TxState = "preparing" | "signing" | "submitted" | "confirmed";

/** A failed transaction, with the sentence the patient sees. */
export class TxFailure extends Error {
  constructor(
    message: string,
    /** The wallet contract error code, when the contract refused. */
    readonly code: number | null,
    /** What actually went wrong, for logs; never shown to the patient. */
    cause?: unknown,
  ) {
    super(message, { cause });
    this.name = "TxFailure";
  }
}

/** Translates anything a transaction throws into a `TxFailure`. */
export function toTxFailure(error: unknown): TxFailure {
  if (error instanceof TxFailure) return error;
  if (error instanceof KeyUnavailableError) return new TxFailure(messages.keys.cancelled, null, error);
  const text = error instanceof Error ? error.message : String(error);
  const code = contractErrorCode(text);
  return code === null ? new TxFailure(messages.tx.failed, null, error) : new TxFailure(walletErrorMessage(code), code, error);
}

/**
 * Simulates, signs with the patient's key, submits and waits for one wallet
 * call. A refused simulation fails with the contract's error before the
 * phone asks to unlock the key.
 */
async function runWalletTx<T>(
  config: NetworkConfig,
  signer: PatientSigner,
  call: (wallet: WalletClient) => Promise<AssembledTransaction<T>>,
  onState: (state: TxState) => void,
): Promise<T> {
  if (!config.contracts) throw new Error("The CuraFund contract ids are not configured");
  try {
    onState("preparing");
    const wallet = new WalletClient({
      rpcUrl: config.rpcUrl,
      networkPassphrase: config.passphrase,
      contractId: config.contracts.wallet,
      publicKey: signer.address,
      signTransaction: signer.signTransaction,
    });
    const tx = await call(wallet);
    if (tx.simulation && rpc.Api.isSimulationError(tx.simulation)) throw new Error(tx.simulation.error);
    onState("signing");
    await tx.sign();
    onState("submitted");
    const sent = await tx.send();
    onState("confirmed");
    return sent.result;
  } catch (error) {
    throw toTxFailure(error);
  }
}

type OnState = (state: TxState) => void;

export function enroll(config: NetworkConfig, signer: PatientSigner, planId: string, onState: OnState): Promise<null> {
  return runWalletTx(config, signer, (wallet) => wallet.enroll({ patient: signer.address, plan_id: planId }), onState);
}

export function approveClaim(config: NetworkConfig, signer: PatientSigner, claimId: bigint, onState: OnState): Promise<null> {
  return runWalletTx(config, signer, (wallet) => wallet.approve_claim({ patient: signer.address, claim_id: claimId }), onState);
}

export function rejectClaim(config: NetworkConfig, signer: PatientSigner, claimId: bigint, onState: OnState): Promise<null> {
  return runWalletTx(config, signer, (wallet) => wallet.reject_claim({ patient: signer.address, claim_id: claimId }), onState);
}

/** The Stellar Asset Contract's error when the receiving account has no trustline. */
const TOKEN_TRUSTLINE_MISSING = 13;
/** The wallet's InsufficientBalance: here, more than the plan balance was asked for. */
const INSUFFICIENT_BALANCE = 10;

export async function withdraw(config: NetworkConfig, signer: PatientSigner, amount: bigint, onState: OnState): Promise<null> {
  try {
    return await runWalletTx(config, signer, (wallet) => wallet.withdraw({ patient: signer.address, amount }), onState);
  } catch (error) {
    // `withdraw` never raises the wallet's Overflow (13); here 13 is the
    // token contract's TrustlineMissingError for the patient's account.
    if (error instanceof TxFailure && error.code === TOKEN_TRUSTLINE_MISSING) {
      throw new TxFailure(messages.withdraw.noTrustline, error.code, error.cause);
    }
    if (error instanceof TxFailure && error.code === INSUFFICIENT_BALANCE) {
      throw new TxFailure(messages.withdraw.tooMuch, error.code, error.cause);
    }
    throw error;
  }
}

/**
 * The `fund` transaction for a sponsor to sign elsewhere: the sponsor's
 * account is the source, so its signature on the envelope authorizes the
 * call. Valid for `SPONSOR_LINK_SECONDS`, or until the sponsor's account
 * sends another transaction. Returns the transaction XDR.
 */
/** The Stellar Asset Contract's error code for an insufficient balance. */
const TOKEN_BALANCE_ERROR = 10;

export async function buildSponsorTransaction(config: NetworkConfig, sponsor: string, patient: string, amount: bigint): Promise<string> {
  if (!config.contracts) throw new Error("The CuraFund contract ids are not configured");
  try {
    const wallet = new WalletClient({
      rpcUrl: config.rpcUrl,
      networkPassphrase: config.passphrase,
      contractId: config.contracts.wallet,
      publicKey: sponsor,
    });
    const tx = await wallet.fund({ sponsor, patient, amount }, { timeoutInSeconds: SPONSOR_LINK_SECONDS });
    if (tx.simulation && rpc.Api.isSimulationError(tx.simulation)) throw new Error(tx.simulation.error);
    if (!tx.built) throw new Error("The transaction was not built");
    return tx.built.toXDR();
  } catch (error) {
    const failure = toTxFailure(error);
    // `fund` never raises the wallet's error 10; here it is the token
    // contract's BalanceError: the sponsor holds less USDC than asked.
    if (failure.code === TOKEN_BALANCE_ERROR) throw new TxFailure(messages.sponsor.sponsorBalance, failure.code, error);
    throw failure;
  }
}

/** Whether `address` can hold `asset` (has a trustline to it). */
export async function hasTrustline(config: NetworkConfig, address: string, asset: PlanAsset): Promise<boolean> {
  const key = xdr.LedgerKey.trustline(
    new xdr.LedgerKeyTrustLine({
      accountId: Keypair.fromPublicKey(address).xdrAccountId(),
      asset: new Asset(asset.code, asset.issuer).toTrustLineXDRObject(),
    }),
  );
  const response = await rpcServer(config).getLedgerEntries(key);
  return response.entries.length > 0;
}

/**
 * Lets the patient's account hold the plan asset, so a withdrawal can
 * reach it. A classic `changeTrust` operation; it reserves 0.5 XLM.
 */
export async function addTrustline(config: NetworkConfig, signer: PatientSigner, asset: PlanAsset, onState: OnState): Promise<void> {
  try {
    onState("preparing");
    const server = rpcServer(config);
    const account = await server.getAccount(signer.address);
    const tx = new TransactionBuilder(account, { fee: "10000", networkPassphrase: config.passphrase })
      .addOperation(Operation.changeTrust({ asset: new Asset(asset.code, asset.issuer) }))
      .setTimeout(300)
      .build();
    onState("signing");
    const { signedTxXdr } = await signer.signTransaction(tx.toXDR());
    onState("submitted");
    const sent = await server.sendTransaction(TransactionBuilder.fromXDR(signedTxXdr, config.passphrase));
    if (sent.status === "ERROR") throw new Error("The network refused the transaction");
    const result = await server.pollTransaction(sent.hash, { attempts: 30 });
    if (result.status !== rpc.Api.GetTransactionStatus.SUCCESS) throw new Error(`The transaction ended as ${result.status}`);
    onState("confirmed");
  } catch (error) {
    throw toTxFailure(error);
  }
}
