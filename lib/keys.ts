/**
 * The patient's Stellar key (docs/DECISIONS.md, "The patient's key lives on
 * the phone"). The secret is written once, read only to sign, and never
 * shown or sent anywhere. Storage is injected so this module stays testable;
 * lib/keystore.ts provides the phone's secure storage.
 */
import { Keypair, TransactionBuilder } from "@stellar/stellar-sdk";

/** Where the key is kept. `readSecret` may ask for the phone's fingerprint, face or PIN. */
export interface KeyStore {
  readAddress(): Promise<string | null>;
  readSecret(): Promise<string | null>;
  save(address: string, secret: string): Promise<void>;
  clear(): Promise<void>;
}

/** What screens need to sign the patient's transactions. */
export interface PatientSigner {
  address: string;
  signTransaction: (xdr: string, opts?: { networkPassphrase?: string; address?: string }) => Promise<{ signedTxXdr: string; signerAddress?: string }>;
}

/** Raised when the key cannot be read: the phone check was cancelled, or the key is gone. */
export class KeyUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "KeyUnavailableError";
  }
}

/** Makes a new key and stores it. Refuses to replace a key that already exists. */
export async function createPatientKey(store: KeyStore, random: () => Keypair = () => Keypair.random()): Promise<string> {
  if (await store.readAddress()) throw new Error("This phone already has a CuraFund account");
  const keypair = random();
  await store.save(keypair.publicKey(), keypair.secret());
  return keypair.publicKey();
}

/**
 * A signer for the stored key, or `null` when the phone has no account yet.
 * The secret is read for each signature and checked against the address.
 */
export async function loadPatientSigner(store: KeyStore, passphrase: string): Promise<PatientSigner | null> {
  const address = await store.readAddress();
  if (!address) return null;
  return {
    address,
    async signTransaction(xdr) {
      let secret: string | null;
      try {
        secret = await store.readSecret();
      } catch (error) {
        throw new KeyUnavailableError(error instanceof Error ? error.message : String(error));
      }
      if (!secret) throw new KeyUnavailableError("The CuraFund key is missing from this phone");
      const keypair = Keypair.fromSecret(secret);
      if (keypair.publicKey() !== address) throw new KeyUnavailableError("The stored key does not match this account");
      const transaction = TransactionBuilder.fromXDR(xdr, passphrase);
      transaction.sign(keypair);
      return { signedTxXdr: transaction.toXDR(), signerAddress: address };
    },
  };
}
