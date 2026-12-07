import { useState } from "react";
import { ScrollView, StyleSheet, Text, View, useColorScheme, useWindowDimensions } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { usePatient } from "@/components/PatientSession";
import { Button, MONO } from "@/components/ui";
import { formatAmount } from "@/lib/format";
import { fontSize, minTouch, paletteFor, radius, space, type Palette } from "@/lib/theme";
import messages from "@/messages/en.json";

const t = messages.welcome;
/** The first screen on a phone without a CuraFund account. */
export function Welcome() {
  const { bottom } = useSafeAreaInsets();
  const scheme = useColorScheme();
  const palette = paletteFor(scheme);
  const { width } = useWindowDimensions();
  const styles = makeStyles(palette, width >= 600 ? space.xl : space.lg);
  const amount = formatAmount(BigInt(t.exampleAmount), "USDC");
  const { session, createAccount } = usePatient();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setCreating(true);
    setError(null);
    try {
      await createAccount();
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : "";
      // Android and iOS refuse to store a locked key on a phone without a screen lock.
      setError(/authenticat|passcode|lock|keyguard/i.test(text) ? messages.keys.noLock : messages.welcome.createFailed);
      setCreating(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
        <Text accessibilityRole="alert" style={styles.banner}>
          {messages.site.testnetBanner}
        </Text>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: space.xxl + bottom }]}>
          <Text accessibilityRole="header" style={styles.h1}>
            {t.title}
          </Text>
          <Text style={styles.lead}>{t.lead}</Text>
          {session.status === "unconfigured" ? (
            <Text style={styles.note}>{t.unconfigured}</Text>
          ) : (
            <View>
              <Button label={creating ? t.creating : t.create} onPress={() => void create()} busy={creating} disabled={session.status === "loading"} />
              <Text style={styles.note}>{t.createNote}</Text>
              {error && (
                <Text accessibilityRole="alert" style={styles.error}>
                  {error}
                </Text>
              )}
            </View>
          )}

          <View style={styles.card} accessible accessibilityLabel={t.exampleLabel}>
            <Text style={styles.label}>{t.exampleBalanceLabel}</Text>
            <Text style={styles.balance}>{formatAmount(BigInt(t.exampleBalance), "USDC")}</Text>
            <Text style={styles.muted}>{t.exampleUsage}</Text>

            <View style={styles.divider} />

            <Text style={styles.waiting}>{t.exampleWaiting}</Text>
            <Text style={styles.body}>{t.exampleClaim}</Text>
            <Text style={styles.amount}>{amount}</Text>
            <Text style={styles.muted}>
              {t.exampleAfterLabel}: <Text style={styles.mono}>{formatAmount(BigInt(t.exampleAfter), "USDC")}</Text>
            </Text>

            <View
              style={[styles.button, styles.approve]}
            >
              <Text style={styles.approveText}>{t.approve.replace("{amount}", amount)}</Text>
            </View>
            <View style={[styles.button, styles.decline]}>
              <Text style={styles.declineText}>{t.decline}</Text>
            </View>
            <Text style={styles.note}>{t.exampleNote}</Text>
          </View>

          <Text accessibilityRole="header" style={styles.h2}>
            {t.stepsTitle}
          </Text>
          {t.steps.map((step, index) => (
            <View key={step.title} style={styles.step}>
              <Text style={styles.stepNumber} accessibilityElementsHidden importantForAccessibility="no">
                {String(index + 1).padStart(2, "0")}
              </Text>
              <View style={styles.stepText}>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.muted}>{step.body}</Text>
              </View>
            </View>
          ))}

          <Text accessibilityRole="header" style={styles.h2}>
            {t.privacyTitle}
          </Text>
          <Text style={styles.muted}>{t.privacyBody}</Text>
        </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(p: Palette, gutter: number) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: p.shea },
    banner: {
      backgroundColor: p.card,
      borderBottomColor: p.line,
      borderBottomWidth: 1,
      color: p.turmeric,
      fontSize: fontSize.small,
      paddingHorizontal: space.lg,
      paddingVertical: space.sm,
      textAlign: "center",
    },
    content: { alignSelf: "center", maxWidth: 640, paddingHorizontal: gutter, paddingVertical: space.xxl, width: "100%" },
    h1: { color: p.ink, fontSize: fontSize.h1, fontWeight: "600", lineHeight: fontSize.h1 * 1.2 },
    h2: { color: p.ink, fontSize: fontSize.h2, fontWeight: "600", marginBottom: space.md, marginTop: space.xxl },
    lead: { color: p.muted, fontSize: fontSize.lead, lineHeight: fontSize.lead * 1.5, marginTop: space.md },
    body: { color: p.ink, fontSize: fontSize.body, lineHeight: fontSize.body * 1.5 },
    muted: { color: p.muted, fontSize: fontSize.body, lineHeight: fontSize.body * 1.5 },
    label: { color: p.muted, fontSize: fontSize.small },
    mono: { color: p.ink, fontFamily: MONO },
    card: {
      backgroundColor: p.card,
      borderColor: p.line,
      borderRadius: radius.card,
      borderWidth: 1,
      marginTop: space.xl,
      padding: space.lg,
    },
    balance: { color: p.ink, fontFamily: MONO, fontSize: fontSize.balance, fontWeight: "600", marginVertical: space.xs },
    divider: { backgroundColor: p.line, height: 1, marginVertical: space.lg },
    waiting: { color: p.turmeric, fontSize: fontSize.small, fontWeight: "600", marginBottom: space.xs },
    amount: { color: p.ink, fontFamily: MONO, fontSize: fontSize.h1, fontWeight: "600", marginVertical: space.sm },
    button: {
      alignItems: "center",
      borderRadius: radius.card,
      justifyContent: "center",
      marginTop: space.md,
      minHeight: minTouch,
      // Part of the example card, not controls: dimmed so they do not look tappable.
      opacity: 0.6,
      paddingHorizontal: space.lg,
    },
    approve: { backgroundColor: p.scrub, marginTop: space.lg },
    approveText: { color: p.onScrub, fontSize: fontSize.body, fontWeight: "600" },
    decline: { borderColor: p.clay, borderWidth: 1 },
    declineText: { color: p.clay, fontSize: fontSize.body, fontWeight: "600" },
    note: { color: p.muted, fontSize: fontSize.small, marginTop: space.md },
    error: { color: p.clay, fontSize: fontSize.body, marginTop: space.md },
    step: { flexDirection: "row", gap: space.md, marginBottom: space.lg },
    stepNumber: { color: p.scrub, fontFamily: MONO, fontSize: fontSize.small, paddingTop: 3 },
    stepText: { flex: 1 },
    stepTitle: { color: p.ink, fontSize: fontSize.lead, fontWeight: "600", marginBottom: space.xs },
  });
}
