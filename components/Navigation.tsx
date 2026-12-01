/**
 * Screen-to-screen navigation: a small stack, with Android's back button
 * going back one screen. The app has few screens and no deep links, so it
 * needs no navigation library.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { BackHandler } from "react-native";

export type Route =
  | { name: "welcome" }
  | { name: "choosePlan" }
  | { name: "home" }
  | { name: "code" }
  | { name: "review"; claimId: bigint }
  | { name: "sponsor" }
  | { name: "withdraw" }
  | { name: "history" };

interface NavigationContext {
  route: Route;
  /** Opens `route` on top of the current screen. */
  go: (route: Route) => void;
  /** Returns to the previous screen; does nothing on the first one. */
  back: () => void;
  /** Replaces the whole stack with `route`, e.g. after creating an account. */
  reset: (route: Route) => void;
}

const Context = createContext<NavigationContext | null>(null);

export function NavigationProvider({ initial, children }: { initial: Route; children: React.ReactNode }) {
  const [stack, setStack] = useState<Route[]>([initial]);
  const go = useCallback((route: Route) => setStack((current) => [...current, route]), []);
  const back = useCallback(() => setStack((current) => (current.length > 1 ? current.slice(0, -1) : current)), []);
  const reset = useCallback((route: Route) => setStack([route]), []);

  const depth = stack.length;
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (depth <= 1) return false;
      back();
      return true;
    });
    return () => subscription.remove();
  }, [depth, back]);

  const value = useMemo(() => ({ route: stack[stack.length - 1] ?? initial, go, back, reset }), [stack, initial, go, back, reset]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useNavigation(): NavigationContext {
  const context = useContext(Context);
  if (!context) throw new Error("useNavigation must be used inside NavigationProvider");
  return context;
}
