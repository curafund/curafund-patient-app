/**
 * The "Ask a sponsor" link (docs/SCREENS.md): a SEP-7 `web+stellar:tx` URI
 * holding a `fund` transaction that the sponsor signs in their own wallet.
 * See https://github.com/stellar/stellar-protocol/blob/master/ecosystem/sep-0007.md
 */
import { StrKey } from "@stellar/stellar-sdk";
import { formatAmount } from "@/lib/format";

/** How long a sponsor link stays valid. */
export const SPONSOR_LINK_SECONDS = 24 * 60 * 60;

/** SEP-7 limits `msg` to 300 characters. */
const MAX_MESSAGE = 300;

export type SponsorRequestProblem = "sponsor-address" | "same-as-patient" | "amount";

/** Checks the sponsor's address and the amount typed on Ask a sponsor. */
export function checkSponsorRequest(sponsor: string, patient: string, amount: bigint | null): SponsorRequestProblem | null {
  const address = sponsor.trim().toUpperCase();
  if (!StrKey.isValidEd25519PublicKey(address)) return "sponsor-address";
  if (address === patient) return "same-as-patient";
  if (amount === null || amount <= 0n) return "amount";
  return null;
}

/** The message the sponsor's wallet shows with the transaction. */
export function sponsorMessage(amount: bigint, assetCode: string): string {
  return `CuraFund: add ${formatAmount(amount, assetCode)} to a health plan`.slice(0, MAX_MESSAGE);
}

/** A SEP-7 link asking a wallet to sign and submit `xdr`. */
export function sep7TxUri(xdr: string, networkPassphrase: string, message: string): string {
  const params = [
    ["xdr", xdr],
    ["network_passphrase", networkPassphrase],
    ["msg", message.slice(0, MAX_MESSAGE)],
  ];
  return `web+stellar:tx?${params.map(([key, value]) => `${key}=${encodeURIComponent(value ?? "")}`).join("&")}`;
}
