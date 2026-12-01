import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useNavigation } from "@/components/Navigation";
import { useReadyPatient } from "@/components/PatientSession";
import { Button, Card, Heading, MONO, Screen, useStyles } from "@/components/ui";
import { usePoll } from "@/components/usePoll";
import { formatAmount, shortAddress } from "@/lib/format";
import { openClaimIds } from "@/lib/history";
import { currentUtcYear, serviceName, serviceUses, type ServiceUse } from "@/lib/plan";
import {
  RECENT_LEDGERS,
  getAccount,
  getClaim,
  getPlan,
  getUsage,
  isWalletPaused,
  patientEvents,
  type ClaimView,
  type Contracts,
} from "@/lib/stellar";
import { fontSize, space } from "@/lib/theme";
import messages from "@/messages/en.json";

const t = messages.home;

type Loaded =
  | { state: "loading" }
  | { state: "failed" }
  | { state: "no-plan" }
  | { state: "ready"; planId: string; balance: bigint; uses: ServiceUse[]; paused: boolean; waiting: ClaimView[] };

/** Claims still waiting for the patient, newest first, from events (all retained, or only recent ones). */
async function waitingClaims(contracts: Contracts, patient: string, recentOnly: boolean): Promise<ClaimView[]> {
  const events = await patientEvents(contracts, patient, recentOnly ? RECENT_LEDGERS : undefined);
  const claims = await Promise.all(openClaimIds(events, patient).map((id) => getClaim(contracts, id)));
  return claims.filter((claim): claim is ClaimView => claim?.status === "Pending");
}

async function loadPlan(contracts: Contracts, patient: string): Promise<Loaded> {
  const account = await getAccount(contracts, patient);
  if (!account) return { state: "no-plan" };
  const [plan, paused, waiting] = await Promise.all([
    getPlan(contracts, account.planId),
    isWalletPaused(contracts),
    waitingClaims(contracts, patient, false),
  ]);
  const services = plan?.services ?? [];
  const year = currentUtcYear();
  const used = await Promise.all(services.map((service) => getUsage(contracts, patient, service.code, year)));
  const usage = new Map(services.map((service, index) => [service.code, used[index] ?? 0]));
  return { state: "ready", planId: account.planId, balance: account.balance, uses: serviceUses(services, usage), paused, waiting };
}

/** My plan: the balance, uses left this year, and claims waiting for the patient. */
export function MyPlan() {
  const { signer, contracts } = useReadyPatient();
  const { go } = useNavigation();
  const { s, p } = useStyles();
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });
  // The refresh reads the latest state without restarting its timer.
  const loadedRef = useRef(loaded);
  useEffect(() => {
    loadedRef.current = loaded;
  }, [loaded]);

  const load = useCallback(async () => {
    try {
      setLoaded(await loadPlan(contracts, signer.address));
    } catch {
      setLoaded((previous) => (previous.state === "ready" ? previous : { state: "failed" }));
    }
  }, [contracts, signer.address]);

  useEffect(() => {
    // Reading the plan is a call to the RPC, an external system.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // New claims arrive while the patient stands at the desk: look at the last hour every 10 s.
  const refresh = useCallback(async () => {
    const current = loadedRef.current;
    if (current.state !== "ready") return;
    try {
      const [waiting, account] = await Promise.all([waitingClaims(contracts, signer.address, true), getAccount(contracts, signer.address)]);
      const known = new Set(current.waiting.map((claim) => claim.id));
      const stillWaiting = await Promise.all(current.waiting.map((claim) => getClaim(contracts, claim.id)));
      const merged = [
        ...waiting.filter((claim) => !known.has(claim.id)),
        ...stillWaiting.filter((claim): claim is ClaimView => claim?.status === "Pending"),
      ].sort((a, b) => (a.id === b.id ? 0 : a.id > b.id ? -1 : 1));
      setLoaded({ ...current, waiting: merged, balance: account?.balance ?? current.balance });
    } catch {
      // Keep what is shown; the next refresh tries again.
    }
  }, [contracts, signer.address]);
  usePoll(refresh, loaded.state === "ready");

  return (
    <Screen>
      <Heading>{t.title}</Heading>
      {loaded.state === "loading" && <Text style={[s.muted, { marginTop: space.lg }]}>{t.loading}</Text>}
      {loaded.state === "failed" && (
        <View>
          <Text accessibilityRole="alert" style={s.error}>
            {messages.tx.failed}
          </Text>
          <Button label={t.retry} variant="outline" onPress={() => void load()} />
        </View>
      )}
      {loaded.state === "no-plan" && (
        <Card>
          <Text style={s.body}>{t.noPlan}</Text>
          <Button label={t.choosePlan} onPress={() => go({ name: "choosePlan" })} />
        </Card>
      )}
      {loaded.state === "ready" && (
        <View>
          {loaded.paused && (
            <Text accessibilityRole="alert" style={[s.waiting, { borderColor: p.turmeric, borderRadius: 8, borderWidth: 1, padding: space.md }]}>
              {t.paused}
            </Text>
          )}
          {loaded.waiting.map((claim) => (
            <Pressable
              key={claim.id.toString()}
              accessibilityRole="button"
              accessibilityLabel={t.waitingLabel.replace("{service}", serviceName(claim.service)).replace("{amount}", formatAmount(claim.amount, messages.asset))}
              onPress={() => go({ name: "review", claimId: claim.id })}
              style={[s.card, { borderColor: p.turmeric, borderWidth: 2 }]}
            >
              <Text style={{ color: p.turmeric, fontSize: fontSize.small, fontWeight: "600" }}>{t.waiting}</Text>
              <Text style={[s.body, { marginTop: space.xs }]}>
                {t.clinicAsks.replace("{clinic}", shortAddress(claim.clinic)).replace("{service}", serviceName(claim.service))}
              </Text>
              <Text style={{ color: p.ink, fontFamily: MONO, fontSize: fontSize.h2, fontWeight: "600", marginTop: space.xs }}>
                {formatAmount(claim.amount, messages.asset)}
              </Text>
              <Text style={[s.backText, { marginTop: space.sm }]}>{t.review}</Text>
            </Pressable>
          ))}

          <Card label={t.balanceLabel}>
            <Text style={s.small}>{t.balanceLabel}</Text>
            <Text style={{ color: p.ink, fontFamily: MONO, fontSize: fontSize.balance, fontWeight: "600", marginVertical: space.xs }}>
              {formatAmount(loaded.balance, messages.asset)}
            </Text>
            <Text style={s.muted}>{t.plan.replace("{plan}", loaded.planId)}</Text>
            <View style={{ marginTop: space.md }}>
              {loaded.uses.map((use) => (
                <Text key={use.code} style={s.body}>
                  {t.usesLeft.replace("{service}", use.name).replace("{remaining}", String(use.remaining)).replace("{max}", String(use.maxPerYear))}
                </Text>
              ))}
            </View>
          </Card>

          <Button label={t.myCode} onPress={() => go({ name: "code" })} />
          <Button label={t.askSponsor} variant="outline" onPress={() => go({ name: "sponsor" })} />
          <Button label={t.history} variant="outline" onPress={() => go({ name: "history" })} />
          <Button label={t.withdraw} variant="outline" onPress={() => go({ name: "withdraw" })} />

        </View>
      )}
    </Screen>
  );
}
