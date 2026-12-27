import "../global.css";

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
  JetBrainsMono_700Bold,
} from "@expo-google-fonts/jetbrains-mono";
import { useFonts } from "expo-font";
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";

import { LaunchLoader } from "@/components/LaunchLoader";
import { useColorScheme } from "@/hooks/useColorScheme";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { AdsProvider } from "@/lib/ads";

// Kept up until LaunchLoader has drawn the same logo in its place.
SplashScreen.preventAutoHideAsync();

function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const inAuthGroup = segments[0] === "(auth)";
  // Legal pages have to be readable before signing up, not just after.
  const isPublic = segments[0] === "legal";
  // Don't mount a screen that doesn't match the auth state: it would fire
  // its own data fetches (e.g. an authed /commit/all call) before the redirect
  // below has a chance to run.
  const settled = !isLoading && (isPublic || !!user !== inAuthGroup);
  // The loader is for opening the app only, not for later sign-ins and -outs.
  const [launched, setLaunched] = useState(false);
  if (settled && !launched) setLaunched(true);
  const [covered, setCovered] = useState(true);
  const uncover = useCallback(() => setCovered(false), []);

  useEffect(() => {
    if (isLoading || isPublic) return;
    if (!user && !inAuthGroup) {
      router.replace("/login");
    } else if (user && inAuthGroup) {
      router.replace("/");
    }
  }, [user, isLoading, inAuthGroup, isPublic, router]);

  return (
    <>
      {settled ? children : null}
      {covered ? <LaunchLoader ready={launched} onFinished={uncover} /> : null}
    </>
  );
}

function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });

  if (!loaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        {/* What the status bar goes back to when the launch loader leaves. */}
        <StatusBar style="auto" />
        <AuthProvider>
          <AdsProvider>
            <AuthGate>
              <Stack>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                <Stack.Screen name="chat/[conversationId]" options={{ headerShown: false }} />
                <Stack.Screen name="chat/new" options={{ headerShown: false, presentation: "modal" }} />
                <Stack.Screen name="communities/index" options={{ headerShown: false }} />
                <Stack.Screen name="communities/new" options={{ headerShown: false, presentation: "modal" }} />
                <Stack.Screen name="communities/[communityId]/index" options={{ headerShown: false }} />
                <Stack.Screen name="communities/[communityId]/[channelId]" options={{ headerShown: false }} />
                <Stack.Screen
                  name="communities/[communityId]/commit"
                  options={{ headerShown: false, presentation: "modal" }}
                />
                <Stack.Screen name="loops/new" options={{ headerShown: false, presentation: "modal" }} />
                <Stack.Screen name="stories/new" options={{ headerShown: false, presentation: "modal" }} />
                <Stack.Screen name="stories/[authorId]" options={{ headerShown: false, presentation: "modal" }} />
                <Stack.Screen name="portfolio/edit" options={{ headerShown: false, presentation: "modal" }} />
                <Stack.Screen name="portfolio/upgrade" options={{ headerShown: false, presentation: "modal" }} />
                <Stack.Screen name="portfolio/[username]" options={{ headerShown: false }} />
                <Stack.Screen name="commit/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="loop/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="profile/[username]" options={{ headerShown: false }} />
                <Stack.Screen name="profile/[username]/followers" options={{ headerShown: false }} />
                <Stack.Screen name="profile/[username]/following" options={{ headerShown: false }} />
                <Stack.Screen
                  name="live-room/[roomId]"
                  options={{ headerShown: false, presentation: "fullScreenModal" }}
                />
                <Stack.Screen name="settings/index" options={{ headerShown: false }} />
                <Stack.Screen name="settings/delete-account" options={{ headerShown: false }} />
                <Stack.Screen name="settings/blocked" options={{ headerShown: false }} />
                <Stack.Screen name="legal/privacy" options={{ headerShown: false }} />
                <Stack.Screen name="legal/terms" options={{ headerShown: false }} />
                <Stack.Screen name="+not-found" />
              </Stack>
            </AuthGate>
          </AdsProvider>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

export default RootLayout;
