import type { ReactNode } from "react";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { FontsReadyContext, INTER_FAMILIES } from "../theme/fonts";

// Holds the first frame until Inter is ready (§19). If loading fails the app
// still starts — on the system font — instead of staying blank.
export function AppFontsGate({ children }: { children: ReactNode }) {
  const [loaded, error] = useFonts({
    [INTER_FAMILIES.regular]: Inter_400Regular,
    [INTER_FAMILIES.medium]: Inter_500Medium,
    [INTER_FAMILIES.semibold]: Inter_600SemiBold,
    [INTER_FAMILIES.bold]: Inter_700Bold,
  });
  if (!loaded && !error) return null;
  return <FontsReadyContext.Provider value={loaded}>{children}</FontsReadyContext.Provider>;
}
