import { nativeToScVal, scValToNative, xdr, type rpc } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { ledgerWindows, openClaimIds, parseWalletEvent, patientEventFilters, patientHistory, type WalletEvent } from "@/lib/history";

const WALLET = "CB24MO77HLJ7CSOJ22BCDFU2HTKCEEUO7JPEIP6TZGEEIYIZGXC74IZ6";
const ME = "GA32L3VJ6VEFCKAWIA5L6OTNXX7YB6QVNQQOAYCR232YHXN6OWFN7AKE";
const OTHER = "GBKVRASEBCR4XREI2TMXF5V6SEYD6HKDOU2DN6VRNX2KL4UVBSTTGO4L";
const CLINIC = "GCR7Q7BA53GVZ767KY4UJ6XG4SAUB6YAQZUDT3IRPIKDWOBEIBHZWGG5";
const SPONSOR = "GCB3OXXCA7ZO3DWCOBGJNILSBQFBHOPTULH7VUO7N4QIYLZWCKHX2EDB";

const sym = (value: string) => nativeToScVal(value, { type: "symbol" });
const u64 = (value: bigint) => nativeToScVal(value, { type: "u64" });
const addr = (value: string) => nativeToScVal(value, { type: "address" });
const i128 = (value: bigint) => nativeToScVal(value, { type: "i128" });
const map = (entries: Record<string, xdr.ScVal>) =>
  xdr.ScVal.scvMap(Object.entries(entries).map(([key, val]) => new xdr.ScMapEntry({ key: sym(key), val })));

let ledger = 100;
function event(topic: xdr.ScVal[], value: xdr.ScVal, closedAt: string): rpc.Api.EventResponse {
  ledger += 1;
  return { id: `${ledger}-0`, type: "contract", ledger, ledgerClosedAt: closedAt, transactionIndex: 1, operationIndex: 0, txHash: `tx${ledger}`, topic, value };
}

const funded = (amount: bigint, at: string) => event([sym("funded"), addr(ME), addr(SPONSOR)], map({ amount: i128(amount) }), at);
const withdrawn = (amount: bigint, at: string) => event([sym("withdrawn"), addr(ME)], map({ amount: i128(amount) }), at);
const requested = (id: bigint, patient: string, at: string) =>
  event([sym("claim_requested"), u64(id), addr(patient), addr(CLINIC)], map({ amount: i128(50_000_000n), service: sym("consult") }), at);
const paid = (id: bigint, at: string) => event([sym("claim_paid"), u64(id), addr(CLINIC)], map({ amount: i128(50_000_000n) }), at);
const rejected = (id: bigint, at: string) => event([sym("claim_rejected"), u64(id)], xdr.ScVal.scvVoid(), at);

const parseAll = (events: rpc.Api.EventResponse[]): WalletEvent[] =>
  events.map(parseWalletEvent).filter((parsed): parsed is WalletEvent => parsed !== null);

describe("ledgerWindows", () => {
  it("splits a range into windows the RPC accepts", () => {
    expect(ledgerWindows(0, 25_000)).toEqual([
      [0, 10_000],
      [10_000, 20_000],
      [20_000, 25_000],
    ]);
    expect(() => ledgerWindows(0, 1, 0)).toThrow(RangeError);
  });
});

describe("patientEventFilters", () => {
  it("asks for the patient's own events and every payment and rejection", () => {
    const decode = (topic: string) => (topic === "*" ? "*" : scValToNative(xdr.ScVal.fromXDR(topic, "base64")));
    const filters = patientEventFilters(WALLET, ME);
    expect(filters).toHaveLength(5);
    expect(filters.map((filter) => filter.topics?.[0]?.map(decode))).toEqual([
      ["funded", ME, "*"],
      ["withdrawn", ME],
      ["claim_requested", "*", ME, "*"],
      ["claim_paid", "*", "*"],
      ["claim_rejected", "*"],
    ]);
  });
});

describe("parseWalletEvent", () => {
  it("decodes all five events", () => {
    const at = "2026-11-30T10:00:00Z";
    expect(parseAll([funded(10n, at), withdrawn(2n, at), requested(1n, ME, at), paid(1n, at), rejected(2n, at)]).map((e) => e.kind)).toEqual([
      "funded",
      "withdrawn",
      "requested",
      "paid",
      "rejected",
    ]);
    expect(parseWalletEvent(funded(10n, at))).toMatchObject({ kind: "funded", patient: ME, sponsor: SPONSOR, amount: 10n });
    expect(parseWalletEvent(requested(4n, ME, at))).toMatchObject({ kind: "requested", claimId: 4n, clinic: CLINIC, service: "consult" });
  });

  it("ignores other and malformed events", () => {
    const at = "2026-11-30T10:00:00Z";
    expect(parseWalletEvent(event([sym("enrolled"), addr(ME)], map({ plan_id: sym("basic") }), at))).toBeNull();
    expect(parseWalletEvent(event([sym("funded"), addr(ME)], map({ amount: i128(1n) }), at))).toBeNull();
    expect(parseWalletEvent(event([sym("claim_paid"), sym("x"), addr(CLINIC)], map({ amount: i128(1n) }), at))).toBeNull();
  });
});

describe("patientHistory", () => {
  const events = parseAll([
    funded(100_000_000n, "2026-10-20T09:00:00Z"),
    requested(1n, ME, "2026-11-02T09:00:00Z"),
    paid(1n, "2026-11-02T09:05:00Z"),
    requested(2n, ME, "2026-11-10T09:00:00Z"),
    rejected(2n, "2026-11-10T09:01:00Z"),
    requested(3n, OTHER, "2026-11-11T09:00:00Z"),
    paid(3n, "2026-11-11T09:02:00Z"),
    withdrawn(20_000_000n, "2026-11-20T09:00:00Z"),
  ]);

  it("groups by month, newest first, and leaves out other patients' claims", () => {
    const months = patientHistory(events, ME);
    expect(months.map((month) => month.month)).toEqual(["2026-11", "2026-10"]);
    expect(months[0]?.entries.map((entry) => [entry.kind, entry.change, entry.claimId])).toEqual([
      ["withdrawn", -20_000_000n, null],
      ["declined", 0n, 2n],
      ["paid", -50_000_000n, 1n],
    ]);
    expect(months[0]?.entries[2]).toMatchObject({ counterparty: CLINIC, service: "consult" });
  });

  it("totals each month for the spending report", () => {
    const [november, october] = patientHistory(events, ME);
    expect(november).toMatchObject({ received: 0n, spentOnCare: 50_000_000n, withdrawn: 20_000_000n });
    expect(october).toMatchObject({ received: 100_000_000n, spentOnCare: 0n, withdrawn: 0n });
    expect(october?.entries[0]).toMatchObject({ kind: "funded", counterparty: SPONSOR });
  });

  it("is empty without events", () => {
    expect(patientHistory([], ME)).toEqual([]);
  });
});

describe("openClaimIds", () => {
  it("lists the patient's claims with no payment or rejection, newest first", () => {
    const events = parseAll([
      requested(1n, ME, "2026-11-30T09:00:00Z"),
      paid(1n, "2026-11-30T09:01:00Z"),
      requested(2n, ME, "2026-11-30T09:02:00Z"),
      requested(5n, ME, "2026-11-30T09:03:00Z"),
      requested(4n, OTHER, "2026-11-30T09:04:00Z"),
      requested(6n, ME, "2026-11-30T09:05:00Z"),
      rejected(6n, "2026-11-30T09:06:00Z"),
    ]);
    expect(openClaimIds(events, ME)).toEqual([5n, 2n]);
  });
});
