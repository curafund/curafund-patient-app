/**
 * Plain-language messages for contract errors, from the table in
 * docs/SCREENS.md ("Contract error messages"). Codes are the `WalletError`
 * codes in curafund-contracts/SPEC.md and never change once tagged.
 */
import messages from "@/messages/en.json";

const walletMessages: Readonly<Record<string, string>> = messages.errors.wallet;

/** The message the patient sees for a wallet contract error `code`. */
export function walletErrorMessage(code: number): string {
  const known = Number.isInteger(code) && code > 0 ? walletMessages[String(code)] : undefined;
  return known ?? messages.errors.fallback.replace("{code}", String(code));
}

/**
 * Finds the contract error code in a failed simulation or transaction
 * message. Soroban reports contract errors as `Error(Contract, #N)`.
 * Returns `null` when the failure is not a contract error.
 */
export function contractErrorCode(message: string): number | null {
  const match = /Error\(Contract, #(\d+)\)/.exec(message);
  return match?.[1] ? Number(match[1]) : null;
}
