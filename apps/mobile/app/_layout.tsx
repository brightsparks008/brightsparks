import { useEffect, useMemo, useState } from "react";
import { Stack, router, useSegments } from "expo-router";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { studentsGetCurrentStudentProfile } from "@repo/convex/functions";
import { config as gluestackConfig } from "@gluestack-ui/config";
import { Box, GluestackUIProvider, Spinner, Text, VStack } from "@gluestack-ui/themed";
import { ConvexReactClient, useConvexAuth, useQuery } from "convex/react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { authStorage } from "../src/lib/authStorage";
import { getConvexSetupMessage, getConvexUrl } from "../src/lib/runtimeConfig";
import { initBackgroundMusic } from "../src/lib/backgroundMusic";

export default function RootLayout() {
  const convexUrl = getConvexUrl();
  const configuredConvexUrl = convexUrl ?? "";

  useEffect(() => {
    initBackgroundMusic();
  }, []);

  const convex = useMemo(() => {
    return convexUrl ? new ConvexReactClient(convexUrl) : null;
  }, [convexUrl]);

  if (!convex) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <GluestackUIProvider config={gluestackConfig}>
          <Box flex={1} justifyContent="center" alignItems="center" px="$8" bg="$backgroundLight50">
            <VStack space="md" alignItems="center">
              <Text size="lg" bold>
                Missing Convex URL
              </Text>
              <Text textAlign="center" color="$textLight600">
                {getConvexSetupMessage()}
              </Text>
            </VStack>
          </Box>
        </GluestackUIProvider>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ConvexAuthProvider client={convex} storage={authStorage}>
        <GluestackUIProvider config={gluestackConfig}>
          <SessionGate convexUrl={configuredConvexUrl} />
        </GluestackUIProvider>
      </ConvexAuthProvider>
    </GestureHandlerRootView>
  );
}

function SessionGate({ convexUrl }: { convexUrl: string }) {
  const segments = useSegments();
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  const profile = useQuery(
    studentsGetCurrentStudentProfile,
    isAuthenticated ? {} : "skip"
  );
  const isProfileLoading = isAuthenticated && profile === undefined;
  const showStartupHelp = useDelayedFlag(isAuthLoading || isProfileLoading, 8000);

  useEffect(() => {
    if (isAuthLoading || isProfileLoading) {
      return;
    }

    const currentGroup = segments[0];
    const isInAuth = currentGroup === "(auth)";
    const isInOnboarding = currentGroup === "(onboarding)";

    if (!isAuthenticated) {
      if (!isInAuth) {
        router.replace("/(auth)/sign-in");
      }
      return;
    }

    if (!profile) {
      if (!isInOnboarding) {
        router.replace("/(onboarding)/welcome");
      }
      return;
    }

    if (isInAuth || isInOnboarding) {
      router.replace("/(app)/home");
    }
  }, [isAuthenticated, isAuthLoading, isProfileLoading, profile, segments]);

  if (isAuthLoading || isProfileLoading) {
    return (
      <Box flex={1} justifyContent="center" alignItems="center" bg="$backgroundLight50">
        <VStack space="md" alignItems="center">
          <Spinner size="large" />
          <Text color="$textLight600">Loading session...</Text>
          {showStartupHelp ? (
            <VStack space="sm" alignItems="center" px="$8">
              <Text textAlign="center" color="$textLight600">
                Session setup is taking longer than expected.
              </Text>
              <Text textAlign="center" color="$textLight500" size="sm">
                Check that the `preview` EAS environment sets `EXPO_PUBLIC_CONVEX_URL` and that this
                Convex deployment is reachable from the device.
              </Text>
              <Text textAlign="center" color="$textLight500" size="xs">
                Backend: {getConvexHostLabel(convexUrl)}
              </Text>
            </VStack>
          ) : null}
        </VStack>
      </Box>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(onboarding)" />
      <Stack.Screen name="(app)" />
    </Stack>
  );
}

function useDelayedFlag(active: boolean, delayMs: number) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!active) {
      setIsVisible(false);
      return;
    }

    const timeout = setTimeout(() => {
      setIsVisible(true);
    }, delayMs);

    return () => clearTimeout(timeout);
  }, [active, delayMs]);

  return isVisible;
}

function getConvexHostLabel(convexUrl: string) {
  try {
    return new URL(convexUrl).host;
  } catch {
    return convexUrl;
  }
}
