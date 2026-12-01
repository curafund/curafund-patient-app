import { useMemo, useState } from "react";
import { Share, Text, View, useWindowDimensions } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { useNavigation } from "@/components/Navigation";
import { useReadyPatient } from "@/components/PatientSession";
import { Button, Card, Field, Heading, MONO, Screen, TxLine, useStyles } from "@/components/ui";
import { formatAmount, parseAmount } from "@/lib/format";
import { qrShape } from "@/lib/qr";
import { checkSponsorRequest, sep7TxUri, sponsorMessage, type SponsorRequestProblem } from "@/lib/sponsor";
import { buildSponsorTransaction, toTxFailure } from "@/lib/stellar";
import { space } from "@/lib/theme";
import messages from "@/messages/en.json";

const t = messages.askSponsor;
const QUIET_ZONE = 4;

const problemText: Record<SponsorRequestProblem, string> = {
  "sponsor-address": t.badAddress,
  "same-as-patient": t.sameAddress,
  amount: t.badAmount,
};

/** Ask a sponsor: a SEP-7 link with a `fund` transaction the sponsor signs in their own wallet. */
export function AskSponsor() {
  const { signer, contracts } = useReadyPatient();
  const { back } = useNavigation();
  const { s } = useStyles();
  const { width } = useWindowDimensions();
  const [sponsor, setSponsor] = useState("");
  const [amountText, setAmountText] = useState("");
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState<{ uri: string; amount: bigint } | null>(null);
  const shape = useMemo(() => (link ? qrShape(link.uri, "L") : null), [link]);

  async function build() {
    setError(null);
    setLink(null);
    const amount = parseAmount(amountText.trim());
    const problem = checkSponsorRequest(sponsor, signer.address, amount);
    if (problem || amount === null) {
      setError(problemText[problem ?? "amount"]);
      return;
    }
    setBuilding(true);
    try {
      const address = sponsor.trim().toUpperCase();
      const xdr = await buildSponsorTransaction(contracts.config, address, signer.address, amount);
      setLink({ uri: sep7TxUri(xdr, contracts.config.passphrase, sponsorMessage(amount, messages.asset)), amount });
    } catch (cause) {
      setError(toTxFailure(cause).message);
    } finally {
      setBuilding(false);
    }
  }

  async function share(uri: string, amount: bigint) {
    try {
      await Share.share({ message: t.shareMessage.replace("{amount}", formatAmount(amount, messages.asset)).replace("{link}", uri) });
    } catch {
      setError(t.shareFailed);
    }
  }

  const side = Math.min(width - 2 * space.lg, 420);
  return (
    <Screen onBack={back}>
      <Heading>{t.title}</Heading>
      <Text style={s.lead}>{t.lead}</Text>
      <Field
        label={t.sponsorLabel}
        hint={t.sponsorHint}
        value={sponsor}
        onChangeText={(value) => {
          setSponsor(value);
          setLink(null);
        }}
        autoCapitalize="characters"
      />
      <Field
        label={t.amountLabel}
        hint={t.amountHint}
        value={amountText}
        onChangeText={(value) => {
          setAmountText(value);
          setLink(null);
        }}
        keyboardType="decimal-pad"
        inputMode="decimal"
      />
      <Button label={t.build} onPress={() => void build()} busy={building} />
      <TxLine state={null} error={error} />

      {link && shape && (
        <Card>
          <Text style={s.body}>{t.ready.replace("{amount}", formatAmount(link.amount, messages.asset))}</Text>
          <View accessible accessibilityRole="image" accessibilityLabel={t.qrLabel} style={{ alignItems: "center", marginTop: space.md }}>
            <Svg width={side - 2 * space.lg} height={side - 2 * space.lg} viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${shape.size + 2 * QUIET_ZONE} ${shape.size + 2 * QUIET_ZONE}`}>
              <Rect x={-QUIET_ZONE} y={-QUIET_ZONE} width={shape.size + 2 * QUIET_ZONE} height={shape.size + 2 * QUIET_ZONE} fill="#FFFFFF" />
              <Path d={shape.path} fill="#000000" />
            </Svg>
          </View>
          <Button label={t.share} onPress={() => void share(link.uri, link.amount)} />
          <Text style={[s.small, { marginTop: space.md }]}>{t.validity}</Text>
          <Text selectable numberOfLines={3} style={[s.small, { fontFamily: MONO, marginTop: space.sm }]}>
            {link.uri}
          </Text>
        </Card>
      )}
    </Screen>
  );
}
