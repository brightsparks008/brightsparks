import { StatusBar } from "expo-status-bar";
import { healthGetStatus } from "@repo/convex/functions";
import { ConvexProvider, ConvexReactClient, useQuery } from "convex/react";
import { StyleSheet, Text, View } from "react-native";
import * as Sentry from '@sentry/react-native';
import { getConvexSetupMessage, getConvexUrl } from "./src/lib/runtimeConfig";

Sentry.init({
  dsn: 'https://2651ec0336a19faf6b2752cfb164401d@o4510956830720000.ingest.us.sentry.io/4510956832161792',

  // Adds more context data to events (IP address, cookies, user, etc.)
  // For more information, visit: https://docs.sentry.io/platforms/react-native/data-management/data-collected/
  sendDefaultPii: true,

  // Enable Logs
  enableLogs: true,

  // uncomment the line below to enable Spotlight (https://spotlightjs.com)
  // spotlight: __DEV__,
});

const convexUrl = getConvexUrl();

const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

function HealthStatus() {
  const status = useQuery(healthGetStatus);

  if (status === undefined) {
    return <Text style={styles.subtitle}>Loading Convex...</Text>;
  }

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Convex Status: {status.status}</Text>
      <Text style={styles.subtitle}>Source: {status.source}</Text>
      <Text style={styles.subtitle}>Timestamp: {new Date(status.timestamp).toISOString()}</Text>
    </View>
  );
}

export default Sentry.wrap(function App() {
  if (!convex) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>BrightSparks Mobile</Text>
        <Text style={styles.subtitle}>
          {getConvexSetupMessage()}
        </Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  return (
    <ConvexProvider client={convex}>
      <View style={styles.container}>
        <Text style={styles.title}>BrightSparks Mobile</Text>
        <Text style={styles.subtitle}>
          Expo app using shared Convex functions from the monorepo.
        </Text>
        <HealthStatus />
        <StatusBar style="auto" />
      </View>
    </ConvexProvider>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 12,
    padding: 24
  },
  title: {
    color: "#0f172a",
    fontSize: 28,
    fontWeight: "700"
  },
  subtitle: {
    color: "#334155",
    fontSize: 14
  },
  card: {
    borderColor: "#cbd5e1",
    borderRadius: 10,
    borderWidth: 1,
    width: "100%",
    backgroundColor: "#fff",
    padding: 16
  },
  label: {
    color: "#0f172a",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8
  },
  code: {
    fontFamily: "monospace",
    fontSize: 13
  }
});
