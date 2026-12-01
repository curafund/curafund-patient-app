/**
 * The patient on this phone: their key (lib/keys.ts in the phone's secure
 * storage) and the contract clients. Screens read it with `usePatient`.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createPatientKey, loadPatientSigner, type PatientSigner } from "@/lib/keys";
import { platformKeyStore } from "@/lib/keystore";
import { appConfig, connectContracts, fundTestnetAccount, type Contracts } from "@/lib/stellar";

export type Session =
  | { status: "loading" }
  | { status: "unconfigured" }
  | { status: "no-account" }
  | { status: "ready"; signer: PatientSigner; contracts: Contracts };

interface SessionContext {
  session: Session;
  /** Makes the key, funds the testnet account and signs the patient in. */
  createAccount: () => Promise<void>;
}

const Context = createContext<SessionContext | null>(null);

export function PatientSessionProvider({ children }: { children: React.ReactNode }) {
  const contracts = useMemo(() => {
    const config = appConfig();
    return config.contracts ? connectContracts(config) : null;
  }, []);
  const store = useMemo(() => platformKeyStore(), []);
  const [session, setSession] = useState<Session>(contracts ? { status: "loading" } : { status: "unconfigured" });

  useEffect(() => {
    if (!contracts) return;
    let current = true;
    loadPatientSigner(store, contracts.config.passphrase)
      .then((signer): Session => (signer ? { status: "ready", signer, contracts } : { status: "no-account" }))
      .catch((): Session => ({ status: "no-account" }))
      .then((next) => {
        if (current) setSession(next);
      });
    return () => {
      current = false;
    };
  }, [contracts, store]);

  const createAccount = useCallback(async () => {
    if (!contracts) return;
    const existing = await loadPatientSigner(store, contracts.config.passphrase);
    const address = existing?.address ?? (await createPatientKey(store));
    // Funding is safe to repeat: a key saved before a failed funding is funded on retry.
    await fundTestnetAccount(contracts.config, address);
    const signer = await loadPatientSigner(store, contracts.config.passphrase);
    if (!signer) throw new Error("The new key was not saved");
    setSession({ status: "ready", signer, contracts });
  }, [contracts, store]);

  const value = useMemo(() => ({ session, createAccount }), [session, createAccount]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function usePatient(): SessionContext {
  const context = useContext(Context);
  if (!context) throw new Error("usePatient must be used inside PatientSessionProvider");
  return context;
}

/** The signed-in patient; only for screens shown after sign-in. */
export function useReadyPatient(): { signer: PatientSigner; contracts: Contracts } {
  const { session } = usePatient();
  if (session.status !== "ready") throw new Error("No patient on this phone yet");
  return session;
}
