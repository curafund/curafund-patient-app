import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View, useColorScheme } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationProvider, useNavigation } from "@/components/Navigation";
import { PatientSessionProvider, usePatient } from "@/components/PatientSession";
import { AskSponsor } from "@/screens/AskSponsor";
import { ChoosePlan } from "@/screens/ChoosePlan";
import { History } from "@/screens/History";
import { MyCode } from "@/screens/MyCode";
import { MyPlan } from "@/screens/MyPlan";
import { ReviewClaim } from "@/screens/ReviewClaim";
import { Welcome } from "@/screens/Welcome";
import { Withdraw } from "@/screens/Withdraw";
import { paletteFor } from "@/lib/theme";

export default function App() {
  const scheme = useColorScheme();
  return (
    <SafeAreaProvider>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
      <PatientSessionProvider>
        <Root />
      </PatientSessionProvider>
    </SafeAreaProvider>
  );
}

/** Welcome until the phone has a CuraFund account, then the patient's screens. */
function Root() {
  const { session } = usePatient();
  const palette = paletteFor(useColorScheme());
  if (session.status === "loading") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: palette.shea }}>
        <ActivityIndicator color={palette.scrub} />
      </View>
    );
  }
  if (session.status !== "ready") return <Welcome />;
  return (
    <NavigationProvider initial={{ name: "home" }}>
      <PatientScreens />
    </NavigationProvider>
  );
}

function PatientScreens() {
  const { route } = useNavigation();
  switch (route.name) {
    case "choosePlan":
      return <ChoosePlan />;
    case "code":
      return <MyCode />;
    case "review":
      return <ReviewClaim claimId={route.claimId} />;
    case "sponsor":
      return <AskSponsor />;
    case "withdraw":
      return <Withdraw />;
    case "history":
      return <History />;
    default:
      return <MyPlan />;
  }
}
