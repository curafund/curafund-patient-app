import * as Brightness from "expo-brightness";
import { useEffect, useMemo } from "react";
import { Platform, Text, View, useWindowDimensions } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { useNavigation } from "@/components/Navigation";
import { useReadyPatient } from "@/components/PatientSession";
import { Heading, MONO, Screen, useStyles } from "@/components/ui";
import { groupAddress } from "@/lib/format";
import { qrShape } from "@/lib/qr";
import { fontSize, space } from "@/lib/theme";
import messages from "@/messages/en.json";

const t = messages.myCode;

/** Modules of white space around the code, as the QR standard asks. */
const QUIET_ZONE = 4;

/**
 * Raises the screen to full brightness while My code is open, so the
 * clinic's camera reads it through glare, and gives it back on leaving.
 */
function useFullBrightness() {
  useEffect(() => {
    if (Platform.OS === "web") return;
    let previous: number | null = null;
    let left = false;
    void (async () => {
      try {
        previous = await Brightness.getBrightnessAsync();
        if (!left) await Brightness.setBrightnessAsync(1);
      } catch {
        // Brightness is a help, not a requirement: the code still shows.
      }
    })();
    return () => {
      left = true;
      if (previous !== null) void Brightness.setBrightnessAsync(previous).catch(() => undefined);
    };
  }, []);
}

/** My code: the patient's address as a QR code for the clinic, and written in groups of four. */
export function MyCode() {
  const { signer } = useReadyPatient();
  const { back } = useNavigation();
  const { s } = useStyles();
  const { width } = useWindowDimensions();
  const shape = useMemo(() => qrShape(signer.address), [signer.address]);
  useFullBrightness();

  const side = Math.min(width - 2 * space.lg, 420);
  const units = shape.size + 2 * QUIET_ZONE;

  return (
    <Screen onBack={back}>
      <Heading>{t.title}</Heading>
      <Text style={s.lead}>{t.lead}</Text>
      <View accessible accessibilityRole="image" accessibilityLabel={t.qrLabel} style={{ alignItems: "center", marginTop: space.xl }}>
        {/* Always black on white, whatever the theme: cameras read dark modules on a light background. */}
        <Svg width={side} height={side} viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${units} ${units}`}>
          <Rect x={-QUIET_ZONE} y={-QUIET_ZONE} width={units} height={units} fill="#FFFFFF" />
          <Path d={shape.path} fill="#000000" />
        </Svg>
      </View>
      <Text style={[s.small, { marginTop: space.lg, textAlign: "center" }]}>{t.addressLabel}</Text>
      <Text selectable style={[s.body, { fontFamily: MONO, fontSize: fontSize.lead, marginTop: space.xs, textAlign: "center" }]}>
        {groupAddress(signer.address)}
      </Text>
      <Text style={[s.small, { marginTop: space.lg }]}>{t.privacy}</Text>
    </Screen>
  );
}
