import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useNavigation } from "@/components/Navigation";
import { useReadyPatient } from "@/components/PatientSession";
import { Button, Card, Heading, MONO, Screen, TxLine, useStyles } from "@/components/ui";
import { formatAmount, formatUtcTime, groupAddress } from "@/lib/format";
import { balanceAfter, serviceName } from "@/lib/plan";
import { approveClaim, getAccount, getClaim, isWalletPaused, rejectClaim, toTxFailure, type ClaimView, type TxState } from "@/lib/stellar";
import { fontSize, space } from "@/lib/theme";
import messages from "@/messages/en.json";

const t = messages.review;

type Loaded = { state: "loading" } | { state: "failed" } | { state: "missing" } | { state: "ready"; claim: ClaimView; balance: bigint; paused: boolean };

type Decision = { action: "approve" | "decline"; tx: TxState | null } | null;

/** Review claim: what the clinic asks for, the balance after, and two equal buttons. */
export function ReviewClaim({ claimId }: { claimId: bigint }) {
  const { signer, contracts } = useReadyPatient();
  const { reset } = useNavigation();
  const { s, p } = useStyles();
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });
  const [decision, setDecision] = useState<Decision>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    Promise.all([getClaim(contracts, claimId), getAccount(contracts, signer.address), isWalletPaused(contracts)])
      .then(([claim, account, paused]): Loaded => (claim ? { state: "ready", claim, balance: account?.balance ?? 0n, paused } : { state: "missing" }))
      .catch((): Loaded => ({ state: "failed" }))
      .then((result) => {
        if (current) setLoaded(result);
      });
    return () => {
      current = false;
    };
  }, [contracts, claimId, signer.address]);

  async function decide(action: "approve" | "decline") {
    setError(null);
    setDecision({ action, tx: null });
    const onState = (tx: TxState) => setDecision({ action, tx });
    try {
      if (action === "approve") await approveClaim(contracts.config, signer, claimId, onState);
      else await rejectClaim(contracts.config, signer, claimId, onState);
    } catch (cause) {
      setError(toTxFailure(cause).message);
      setDecision(null);
    }
  }

  const home = () => reset({ name: "home" });

  if (loaded.state !== "ready") {
    return (
      <Screen onBack={home}>
        <Heading>{t.title}</Heading>
        {loaded.state === "loading" && <Text style={[s.muted, { marginTop: space.lg }]}>{t.loading}</Text>}
        {loaded.state === "failed" && (
          <Text accessibilityRole="alert" style={s.error}>
            {messages.tx.failed}
          </Text>
        )}
        {loaded.state === "missing" && (
          <Text accessibilityRole="alert" style={s.error}>
            {messages.errors.wallet["8"]}
          </Text>
        )}
      </Screen>
    );
  }

  const { claim, balance, paused } = loaded;
  const amount = formatAmount(claim.amount, messages.asset);
  const after = balanceAfter(balance, claim.amount);
  const mine = claim.patient === signer.address;
  const done = decision?.tx === "confirmed";
  const busy = decision !== null && !done;
  const decidedEarlier = claim.status !== "Pending";

  return (
    <Screen onBack={home}>
      <Heading>{t.title}</Heading>
      <Card>
        <Text style={s.small}>{t.clinic}</Text>
        <Text selectable style={[s.body, { fontFamily: MONO }]}>
          {groupAddress(claim.clinic)}
        </Text>
        <Text style={[s.small, { marginTop: space.md }]}>{t.service}</Text>
        <Text style={s.body}>{serviceName(claim.service)}</Text>
        <Text style={[s.small, { marginTop: space.md }]}>{t.price}</Text>
        <Text style={{ color: p.ink, fontFamily: MONO, fontSize: fontSize.h1, fontWeight: "600" }}>{amount}</Text>
        <Text style={[s.small, { marginTop: space.md }]}>{t.requested}</Text>
        <Text style={s.body}>{formatUtcTime(claim.requestedAt)}</Text>
        <Text style={[s.small, { marginTop: space.md }]}>{t.balanceAfter}</Text>
        <Text style={[s.body, { fontFamily: MONO }]}>{after === null ? t.tooLow : formatAmount(after, messages.asset)}</Text>
      </Card>

      {!mine && (
        <Text accessibilityRole="alert" style={s.error}>
          {messages.errors.wallet["11"]}
        </Text>
      )}
      {decidedEarlier && !decision && (
        <Text accessibilityRole="alert" style={s.body}>
          {claim.status === "Paid" ? t.alreadyPaid : t.alreadyDeclined}
        </Text>
      )}
      {mine && !decidedEarlier && paused && !done && (
        <Text accessibilityRole="alert" style={s.waiting}>
          {messages.errors.wallet["12"]}
        </Text>
      )}
      {mine && !decidedEarlier && after === null && !paused && !done && (
        <Text accessibilityRole="alert" style={s.waiting}>
          {messages.errors.wallet["10"]}
        </Text>
      )}

      {mine && !decidedEarlier && !done && (
        <View>
          <Button
            label={t.approve.replace("{amount}", amount)}
            onPress={() => void decide("approve")}
            busy={decision?.action === "approve"}
            disabled={busy || paused || after === null}
          />
          <Button label={t.decline} variant="danger" onPress={() => void decide("decline")} busy={decision?.action === "decline"} disabled={busy} />
        </View>
      )}
      <TxLine
        state={decision?.tx ?? null}
        error={error}
        done={decision?.action === "approve" ? t.paid.replace("{amount}", amount) : t.declined}
      />
      {(done || decidedEarlier) && <Button label={t.backHome} variant="outline" onPress={home} />}
    </Screen>
  );
}
