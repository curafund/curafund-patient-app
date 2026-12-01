import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useNavigation } from "@/components/Navigation";
import { useReadyPatient } from "@/components/PatientSession";
import { Card, Heading, MONO, Screen, useStyles } from "@/components/ui";
import { formatAmount, formatEventTime, shortAddress } from "@/lib/format";
import { patientHistory, type HistoryEntry, type HistoryMonth } from "@/lib/history";
import { serviceName } from "@/lib/plan";
import { patientEvents } from "@/lib/stellar";
import { space } from "@/lib/theme";
import messages from "@/messages/en.json";

const t = messages.historyScreen;

type Loaded = { state: "loading" } | { state: "failed" } | { state: "ready"; months: HistoryMonth[] };

/** "2026-11" as "November 2026", in English to match the rest of the text. */
function monthName(month: string): string {
  const [year, number] = month.split("-");
  const name = t.months[Number(number) - 1];
  return name && year ? `${name} ${year}` : month;
}

function entryTitle(entry: HistoryEntry): string {
  const service = entry.service ? serviceName(entry.service) : "";
  const other = entry.counterparty ? shortAddress(entry.counterparty) : "";
  switch (entry.kind) {
    case "funded":
      return t.funded.replace("{sponsor}", other);
    case "paid":
      return t.paid.replace("{service}", service).replace("{clinic}", other);
    case "declined":
      return t.declined.replace("{service}", service).replace("{clinic}", other);
    case "withdrawn":
      return t.withdrawn;
  }
}

/** History: money in and out of the plan, by month, newest first. */
export function History() {
  const { signer, contracts } = useReadyPatient();
  const { back } = useNavigation();
  const { s, p } = useStyles();
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });

  useEffect(() => {
    let current = true;
    patientEvents(contracts, signer.address)
      .then((events): Loaded => ({ state: "ready", months: patientHistory(events, signer.address) }))
      .catch((): Loaded => ({ state: "failed" }))
      .then((result) => {
        if (current) setLoaded(result);
      });
    return () => {
      current = false;
    };
  }, [contracts, signer.address]);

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
      {loaded.state === "ready" && loaded.months.length === 0 && <Text style={[s.body, { marginTop: space.lg }]}>{t.empty}</Text>}
      {loaded.state === "ready" &&
        loaded.months.map((month) => (
          <Card key={month.month}>
            <Text accessibilityRole="header" style={[s.h2, { marginTop: 0 }]}>
              {monthName(month.month)}
            </Text>
            <Text style={s.small}>
              {t.summary
                .replace("{received}", formatAmount(month.received, messages.asset))
                .replace("{spent}", formatAmount(month.spentOnCare, messages.asset))
                .replace("{withdrawn}", formatAmount(month.withdrawn, messages.asset))}
            </Text>
            {month.entries.map((entry) => (
              <View
                key={`${entry.txHash}-${entry.kind}-${entry.claimId ?? ""}`}
                style={{ borderTopColor: p.line, borderTopWidth: 1, flexDirection: "row", gap: space.md, marginTop: space.md, paddingTop: space.md }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={s.body}>{entryTitle(entry)}</Text>
                  <Text style={s.small}>{formatEventTime(entry.closedAt)}</Text>
                </View>
                <Text style={[s.body, { color: entry.change > 0n ? p.scrub : entry.change < 0n ? p.ink : p.muted, fontFamily: MONO }]}>
                  {entry.kind === "declined" ? t.nothingPaid : `${entry.change > 0n ? "+" : "−"}${formatAmount(entry.change < 0n ? -entry.change : entry.change, messages.asset)}`}
                </Text>
              </View>
            ))}
          </Card>
        ))}
      {loaded.state === "ready" && <Text style={[s.small, { marginTop: space.lg }]}>{t.retention}</Text>}
    </Screen>
  );
}
