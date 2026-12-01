import { useCallback, useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
import { useNavigation } from "@/components/Navigation";
import { useReadyPatient } from "@/components/PatientSession";
import { Button, Card, Field, Heading, MONO, Screen, TxLine, useStyles } from "@/components/ui";
import { formatAmount, parseAmount } from "@/lib/format";
import { balanceAfter } from "@/lib/plan";
import { addTrustline, getAccount, hasTrustline, planAsset, toTxFailure, withdraw, type TxState } from "@/lib/stellar";
import { fontSize, space } from "@/lib/theme";
import messages from "@/messages/en.json";

const t = messages.withdraw;

type Loaded = { state: "loading" } | { state: "failed" } | { state: "ready"; balance: bigint; canReceive: boolean };

type Step = { action: "trust" | "withdraw"; tx: TxState | null } | null;

/** Withdraw: move money from the plan back to the patient's own Stellar account. */
export function Withdraw() {
  const { signer, contracts } = useReadyPatient();
  const { back } = useNavigation();
  const { s, p } = useStyles();
  const asset = useMemo(() => planAsset(), []);
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });
  const [amountText, setAmountText] = useState("");
  const [step, setStep] = useState<Step>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [account, canReceive] = await Promise.all([
        getAccount(contracts, signer.address),
        asset ? hasTrustline(contracts.config, signer.address, asset) : Promise.resolve(false),
      ]);
      setLoaded({ state: "ready", balance: account?.balance ?? 0n, canReceive });
    } catch {
      setLoaded({ state: "failed" });
    }
  }, [contracts, signer.address, asset]);

  useEffect(() => {
    // Reading the balance is a call to the RPC, an external system.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function trust() {
    if (!asset) return;
    setError(null);
    try {
      await addTrustline(contracts.config, signer, asset, (tx) => setStep({ action: "trust", tx }));
      setStep(null);
      await load();
    } catch (cause) {
      setError(toTxFailure(cause).message);
      setStep(null);
    }
  }

  async function send(amount: bigint) {
    setError(null);
    setDone(null);
    try {
      await withdraw(contracts.config, signer, amount, (tx) => setStep({ action: "withdraw", tx }));
      setStep(null);
      setAmountText("");
      setDone(t.done.replace("{amount}", formatAmount(amount, messages.asset)));
      await load();
    } catch (cause) {
      setError(toTxFailure(cause).message);
      setStep(null);
    }
  }

  const amount = parseAmount(amountText.trim());
  const busy = step !== null;
  return (
    <Screen onBack={back}>
      <Heading>{t.title}</Heading>
      <Text style={s.lead}>{t.lead}</Text>
      {loaded.state === "loading" && <Text style={[s.muted, { marginTop: space.lg }]}>{t.loading}</Text>}
      {loaded.state === "failed" && (
        <Text accessibilityRole="alert" style={s.error}>
          {messages.tx.failed}
        </Text>
      )}
      {loaded.state === "ready" && (
        <View>
          <Card>
            <Text style={s.small}>{messages.home.balanceLabel}</Text>
            <Text style={{ color: p.ink, fontFamily: MONO, fontSize: fontSize.h1, fontWeight: "600" }}>{formatAmount(loaded.balance, messages.asset)}</Text>
          </Card>

          {!loaded.canReceive ? (
            <Card>
              <Text style={s.body}>{asset ? t.trustExplain : t.noAsset}</Text>
              {asset && <Button label={t.trust} onPress={() => void trust()} busy={step?.action === "trust"} />}
              {step?.action === "trust" && <TxLine state={step.tx} error={null} />}
            </Card>
          ) : (
            <View>
              <Field
                label={t.amountLabel}
                hint={t.amountHint}
                value={amountText}
                onChangeText={(value) => {
                  setAmountText(value);
                  setError(null);
                  setDone(null);
                }}
                keyboardType="decimal-pad"
                inputMode="decimal"
              />
              {amount !== null && amount > 0n && (
                <Text style={[s.muted, { marginTop: space.sm }]}>
                  {t.after}{" "}
                  <Text style={{ fontFamily: MONO }}>
                    {(() => {
                      const after = balanceAfter(loaded.balance, amount);
                      return after === null ? t.tooMuchShort : formatAmount(after, messages.asset);
                    })()}
                  </Text>
                </Text>
              )}
              <Button
                label={amount !== null && amount > 0n ? t.send.replace("{amount}", formatAmount(amount, messages.asset)) : t.sendEmpty}
                onPress={() => amount !== null && void send(amount)}
                busy={step?.action === "withdraw"}
                disabled={busy || amount === null || amount <= 0n}
              />
              {step?.action === "withdraw" && <TxLine state={step.tx} error={null} />}
              {done && (
                <Text accessibilityLiveRegion="polite" style={s.ok}>
                  {done}
                </Text>
              )}
            </View>
          )}
          <TxLine state={null} error={error} />
        </View>
      )}
    </Screen>
  );
}
