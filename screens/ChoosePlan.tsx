import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useNavigation } from "@/components/Navigation";
import { useReadyPatient } from "@/components/PatientSession";
import { Button, Card, Heading, MONO, Screen, TxLine, useStyles } from "@/components/ui";
import { formatAmount } from "@/lib/format";
import { serviceName } from "@/lib/plan";
import { enroll, getPlan, offeredPlanIds, toTxFailure, type Plan, type TxState } from "@/lib/stellar";
import { space } from "@/lib/theme";
import messages from "@/messages/en.json";

const t = messages.choosePlan;

type Loaded = { state: "loading" } | { state: "failed" } | { state: "ready"; plans: Plan[] };

/** Choose plan: the offered plans with their price lists; joining calls `enroll`. */
export function ChoosePlan() {
  const { signer, contracts } = useReadyPatient();
  const { reset } = useNavigation();
  const { s } = useStyles();
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });
  const [joining, setJoining] = useState<string | null>(null);
  const [tx, setTx] = useState<TxState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    Promise.all(offeredPlanIds().map((id) => getPlan(contracts, id)))
      .then((plans): Loaded => ({ state: "ready", plans: plans.filter((plan): plan is Plan => plan !== null) }))
      .catch((): Loaded => ({ state: "failed" }))
      .then((result) => {
        if (current) setLoaded(result);
      });
    return () => {
      current = false;
    };
  }, [contracts]);

  async function join(planId: string) {
    setJoining(planId);
    setError(null);
    try {
      await enroll(contracts.config, signer, planId, setTx);
      reset({ name: "home" });
    } catch (cause) {
      setError(toTxFailure(cause).message);
      setTx(null);
      setJoining(null);
    }
  }

  return (
    <Screen onBack={() => reset({ name: "home" })}>
      <Heading>{t.title}</Heading>
      <Text style={s.lead}>{t.lead}</Text>
      {loaded.state === "loading" && <Text style={[s.muted, { marginTop: space.lg }]}>{t.loading}</Text>}
      {loaded.state === "failed" && (
        <Text accessibilityRole="alert" style={s.error}>
          {messages.tx.failed}
        </Text>
      )}
      {loaded.state === "ready" && loaded.plans.length === 0 && <Text style={[s.body, { marginTop: space.lg }]}>{t.none}</Text>}
      {loaded.state === "ready" &&
        loaded.plans.map((plan) => (
          <Card key={plan.id}>
            <Text style={[s.h2, { marginTop: 0 }]}>{t.planName.replace("{plan}", plan.id)}</Text>
            {plan.services.map((service) => (
              <View key={service.code} style={{ flexDirection: "row", justifyContent: "space-between", gap: space.md, marginTop: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.body}>{serviceName(service.code)}</Text>
                  <Text style={s.small}>{t.perYear.replace("{max}", String(service.maxPerYear))}</Text>
                </View>
                <Text style={[s.body, { fontFamily: MONO }]}>{formatAmount(service.price, messages.asset)}</Text>
              </View>
            ))}
            <Button
              label={t.join.replace("{plan}", plan.id)}
              onPress={() => void join(plan.id)}
              busy={joining === plan.id}
              disabled={joining !== null && joining !== plan.id}
            />
            {joining === plan.id && <TxLine state={tx} error={null} />}
          </Card>
        ))}
      <TxLine state={null} error={error} />
    </Screen>
  );
}
