/**
 * The patient's money history and waiting claims, from the wallet's events
 * (docs/SCREENS.md, "History" and "My plan"). No network access here:
 * lib/stellar.ts fetches the events.
 *
 * Event layouts are fixed by curafund-contracts/SPEC.md ("Events"):
 * - `funded`: topics patient, sponsor; data { amount }
 * - `withdrawn`: topics patient; data { amount }
 * - `claim_requested`: topics claim_id, patient, clinic; data { service, amount }
 * - `claim_paid`: topics claim_id, clinic; data { amount }
 * - `claim_rejected`: topics claim_id
 */
import { nativeToScVal, scValToNative, type rpc } from "@stellar/stellar-sdk";

/** The most ledgers one `getEvents` request scans on the public RPC. */
export const MAX_LEDGERS_PER_REQUEST = 10_000;

/** Splits ledgers `[start, end)` into ranges one `getEvents` call accepts. */
export function ledgerWindows(start: number, end: number, size = MAX_LEDGERS_PER_REQUEST): [number, number][] {
  if (!Number.isInteger(size) || size <= 0) throw new RangeError(`invalid window size ${size}`);
  const windows: [number, number][] = [];
  for (let from = start; from < end; from += size) windows.push([from, Math.min(from + size, end)]);
  return windows;
}

const symbol = (value: string): string => nativeToScVal(value, { type: "symbol" }).toXDR("base64");
const address = (value: string): string => nativeToScVal(value, { type: "address" }).toXDR("base64");

/**
 * The five `getEvents` filters for one patient (the most one request takes).
 * Payments and rejections do not name the patient, so they are fetched for
 * the whole wallet and matched to the patient's claim ids afterwards.
 */
export function patientEventFilters(walletId: string, patient: string): rpc.Api.EventFilter[] {
  const me = address(patient);
  const filter = (topics: string[]): rpc.Api.EventFilter => ({ type: "contract", contractIds: [walletId], topics: [topics] });
  return [
    filter([symbol("funded"), me, "*"]),
    filter([symbol("withdrawn"), me]),
    filter([symbol("claim_requested"), "*", me, "*"]),
    filter([symbol("claim_paid"), "*", "*"]),
    filter([symbol("claim_rejected"), "*"]),
  ];
}

interface EventBase {
  ledger: number;
  /** ISO time the event's ledger closed. */
  closedAt: string;
  txHash: string;
}

export type WalletEvent =
  | (EventBase & { kind: "funded"; patient: string; sponsor: string; amount: bigint })
  | (EventBase & { kind: "withdrawn"; patient: string; amount: bigint })
  | (EventBase & { kind: "requested"; claimId: bigint; patient: string; clinic: string; service: string; amount: bigint })
  | (EventBase & { kind: "paid"; claimId: bigint; clinic: string; amount: bigint })
  | (EventBase & { kind: "rejected"; claimId: bigint });

/** Decodes one of the five events above; `null` for anything else or anything malformed. */
export function parseWalletEvent(event: rpc.Api.EventResponse): WalletEvent | null {
  const topics = event.topic.map((value) => scValToNative(value) as unknown);
  const raw = scValToNative(event.value) as unknown;
  const data = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const base = { ledger: event.ledger, closedAt: event.ledgerClosedAt, txHash: event.txHash };
  const amount = data.amount;
  const isAddress = (value: unknown): value is string => typeof value === "string";

  switch (topics[0]) {
    case "funded": {
      const [, patient, sponsor] = topics;
      if (topics.length !== 3 || !isAddress(patient) || !isAddress(sponsor) || typeof amount !== "bigint") return null;
      return { kind: "funded", patient, sponsor, amount, ...base };
    }
    case "withdrawn": {
      const [, patient] = topics;
      if (topics.length !== 2 || !isAddress(patient) || typeof amount !== "bigint") return null;
      return { kind: "withdrawn", patient, amount, ...base };
    }
    case "claim_requested": {
      const [, claimId, patient, clinic] = topics;
      const service = data.service;
      if (topics.length !== 4 || typeof claimId !== "bigint" || !isAddress(patient) || !isAddress(clinic)) return null;
      if (typeof service !== "string" || typeof amount !== "bigint") return null;
      return { kind: "requested", claimId, patient, clinic, service, amount, ...base };
    }
    case "claim_paid": {
      const [, claimId, clinic] = topics;
      if (topics.length !== 3 || typeof claimId !== "bigint" || !isAddress(clinic) || typeof amount !== "bigint") return null;
      return { kind: "paid", claimId, clinic, amount, ...base };
    }
    case "claim_rejected": {
      const [, claimId] = topics;
      if (topics.length !== 2 || typeof claimId !== "bigint") return null;
      return { kind: "rejected", claimId, ...base };
    }
    default:
      return null;
  }
}

/** One line of the History screen. */
export interface HistoryEntry {
  kind: "funded" | "withdrawn" | "paid" | "declined";
  /** Positive when money came into the plan, negative when it left. */
  change: bigint;
  closedAt: string;
  txHash: string;
  /** The sponsor (funded) or the clinic (paid, declined). */
  counterparty: string | null;
  /** The service code of a paid or declined claim. */
  service: string | null;
  claimId: bigint | null;
}

export interface HistoryMonth {
  /** `YYYY-MM`, UTC. */
  month: string;
  received: bigint;
  spentOnCare: bigint;
  withdrawn: bigint;
  entries: HistoryEntry[];
}

/** The patient's history, newest month and newest entry first. */
export function patientHistory(events: readonly WalletEvent[], patient: string): HistoryMonth[] {
  const requests = new Map<bigint, Extract<WalletEvent, { kind: "requested" }>>();
  for (const event of events) if (event.kind === "requested" && event.patient === patient) requests.set(event.claimId, event);

  const entries: HistoryEntry[] = [];
  for (const event of events) {
    const common = { closedAt: event.closedAt, txHash: event.txHash };
    if (event.kind === "funded" && event.patient === patient) {
      entries.push({ kind: "funded", change: event.amount, counterparty: event.sponsor, service: null, claimId: null, ...common });
    } else if (event.kind === "withdrawn" && event.patient === patient) {
      entries.push({ kind: "withdrawn", change: -event.amount, counterparty: null, service: null, claimId: null, ...common });
    } else if (event.kind === "paid" || event.kind === "rejected") {
      const request = requests.get(event.claimId);
      if (!request) continue;
      const paid = event.kind === "paid";
      entries.push({
        kind: paid ? "paid" : "declined",
        change: paid ? -event.amount : 0n,
        counterparty: request.clinic,
        service: request.service,
        claimId: event.claimId,
        ...common,
      });
    }
  }
  entries.sort((a, b) => (a.closedAt === b.closedAt ? 0 : a.closedAt < b.closedAt ? 1 : -1));

  const months = new Map<string, HistoryMonth>();
  for (const entry of entries) {
    const month = entry.closedAt.slice(0, 7);
    const group = months.get(month) ?? { month, received: 0n, spentOnCare: 0n, withdrawn: 0n, entries: [] };
    if (entry.kind === "funded") group.received += entry.change;
    if (entry.kind === "paid") group.spentOnCare -= entry.change;
    if (entry.kind === "withdrawn") group.withdrawn -= entry.change;
    group.entries.push(entry);
    months.set(month, group);
  }
  return [...months.values()];
}

/** Claim ids the patient was asked to pay that have no payment or rejection yet, newest first. */
export function openClaimIds(events: readonly WalletEvent[], patient: string): bigint[] {
  const settled = new Set<bigint>();
  for (const event of events) if (event.kind === "paid" || event.kind === "rejected") settled.add(event.claimId);
  return events
    .filter((event): event is Extract<WalletEvent, { kind: "requested" }> => event.kind === "requested" && event.patient === patient)
    .map((event) => event.claimId)
    .filter((id) => !settled.has(id))
    .sort((a, b) => (a === b ? 0 : a > b ? -1 : 1));
}
