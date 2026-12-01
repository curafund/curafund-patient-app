/**
 * Formatting and parsing for amounts and addresses shown to patients.
 *
 * Amounts are always `bigint` in the asset's smallest unit (7 decimals for
 * Stellar assets) and never pass through floating point. See docs/SCREENS.md
 * ("Shared behaviour").
 */

export const STELLAR_DECIMALS = 7;

const groupThousands = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/**
 * Formats an amount in smallest units, e.g. `125000000n` -> `"12.50 USDC"`.
 * Shows at least two decimals and drops trailing zeros beyond them.
 */
export function formatAmount(amount: bigint, code?: string, decimals: number = STELLAR_DECIMALS): string {
  const negative = amount < 0n;
  const abs = negative ? -amount : amount;
  const scale = 10n ** BigInt(decimals);
  const whole = groupThousands((abs / scale).toString());
  let fraction = (abs % scale).toString().padStart(decimals, "0").replace(/0+$/, "");
  if (fraction.length < 2) fraction = fraction.padEnd(Math.min(2, decimals), "0");
  const number = `${negative ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
  return code ? `${number} ${code}` : number;
}

/**
 * Parses what a patient typed into smallest units: `"12.5"` -> `125000000n`.
 * Accepts digits with at most one decimal point (a comma is read as the
 * decimal point, as many phones in the audience type it) and at most
 * `decimals` fraction digits. Returns `null` for anything else, including
 * negatives, thousands separators and empty input.
 */
export function parseAmount(input: string, decimals: number = STELLAR_DECIMALS): bigint | null {
  const text = input.trim().replace(",", ".");
  const match = /^(\d+)(?:\.(\d*))?$/.exec(text) ?? /^()\.(\d+)$/.exec(text);
  if (!match) return null;
  const whole = match[1] || "0";
  const fraction = match[2] ?? "";
  if (fraction.length > decimals) return null;
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(fraction.padEnd(decimals, "0") || "0");
}

/**
 * A Stellar address in groups of four, for reading it aloud or comparing it
 * with what the clinic sees: `"GBRP YHIL 2CI3 …"`. Anything that is not a
 * 56-character G or C address is returned unchanged.
 */
export function groupAddress(address: string): string {
  if (!/^[GC][A-Z2-7]{55}$/.test(address)) return address;
  return address.match(/.{1,4}/g)?.join(" ") ?? address;
}

/** Shortened address for lists: `GABC…WXYZ`. */
export function shortAddress(address: string): string {
  if (!/^[GC][A-Z2-7]{55}$/.test(address)) return address;
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

/**
 * A ledger timestamp (seconds since the Unix epoch) as a UTC date and time,
 * e.g. `1767225600n` -> `"2026-01-01 00:00 UTC"`. Yearly limits count UTC
 * years, so times are shown in UTC to match them.
 */
export function formatUtcTime(seconds: bigint): string {
  if (seconds < 0n) throw new RangeError(`invalid timestamp ${seconds.toString()}`);
  const iso = new Date(Number(seconds) * 1000).toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

/** An RPC event time (ISO 8601) in the same form as `formatUtcTime`. */
export function formatEventTime(iso: string): string {
  const millis = Date.parse(iso);
  if (Number.isNaN(millis)) throw new RangeError(`invalid time "${iso}"`);
  return formatUtcTime(BigInt(Math.floor(millis / 1000)));
}
