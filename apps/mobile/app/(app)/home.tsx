import {
  mobileContentGetInProgressContentForStudent,
  mobileContentGetStudentProgressSummary
} from "@repo/convex/functions";
import { useConvexAuth, useQuery } from "convex/react";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View
} from "react-native";
import { getMotivationAsset, type MotivationState } from "../../src/features/profile/motivation";
import { CurvedHeader } from "../../src/features/shared/CurvedHeader";
import { GameBackground } from "../../src/features/shared/GameBackground";
import { SubjectCard } from "../../src/features/shared/ListCards";
import { getGreetingPeriod, getMillisecondsUntilNextGreetingPeriod } from "../../src/lib/time";
import { KIDS_COLORS, SUBJECT_COLORS } from "../../src/theme/colors";

export default function HomeScreen() {
  const { isAuthenticated } = useConvexAuth();
  const progress = useQuery(mobileContentGetStudentProgressSummary, isAuthenticated ? {} : "skip");
  const inProgress = useQuery(
    mobileContentGetInProgressContentForStudent,
    isAuthenticated ? {} : "skip"
  );
  const { width } = useWindowDimensions();
  const isLandscape = width > 768;
  const [greetingPeriod, setGreetingPeriod] = useState(() => getGreetingPeriod());

  const motivationState = (progress?.motivationState ?? "resting") as MotivationState;
  const mascotSource = getMotivationAsset(motivationState);
  const learnerName = progress?.learnerName?.trim() || "Learner";
  const avatarLabel = getAvatarLabel(learnerName);

  // Pad the days to always be 7 days (M T W T F S S)
  const defaultDays = ["M", "T", "W", "T", "F", "S", "S"];

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const syncGreetingPeriod = () => {
      const now = new Date();
      setGreetingPeriod(getGreetingPeriod(now));
      timeoutId = setTimeout(syncGreetingPeriod, getMillisecondsUntilNextGreetingPeriod(now));
    };

    syncGreetingPeriod();

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, []);

  const waitingCount = inProgress?.totalWaiting ?? 0;
  const nextWaitingItem = waitingCount === 1 ? inProgress?.nextItem ?? null : null;

  const hasMoreToExplore =
    (progress?.completedContentCount ?? 0) < (progress?.totalContentCount ?? 0);
  const actionEyebrow =
    waitingCount > 0
      ? `${waitingCount} WAITING!`
      : hasMoreToExplore
        ? "READY FOR MORE?"
        : "YOU'RE ALL CAUGHT UP!";
  const actionTitle =
    waitingCount > 1
      ? "View everything waiting and keep your streak alive!"
      : nextWaitingItem
        ? `${nextWaitingItem.title} is ready to continue!`
        : hasMoreToExplore
          ? "More lessons and puzzles are waiting!"
          : "Nice work. You completed everything for now!";
  const actionButtonLabel =
    waitingCount > 1
      ? "View Continue List"
      : nextWaitingItem
        ? nextWaitingItem.kind === "lesson"
          ? "Resume Lesson"
          : "Resume Puzzle"
        : "Start Next Topic";
  const targetSubject = resolveTargetSubject(progress?.subjectSummaries);

  return (
    <GameBackground theme="cream">
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <CurvedHeader bottomPadding={30} color="#F59E0B">
          {/* Top Navbar Row: Avatar | Logo | Stats */}
          <View style={[styles.headerTop, isLandscape && styles.maxWidthContainer]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open ${learnerName} profile`}
              onPress={() => router.push("/(app)/profile")}
              style={({ pressed }) => [styles.avatarButton, pressed && styles.avatarButtonPressed]}
            >
              <Text style={styles.avatarInitials}>{avatarLabel}</Text>
            </Pressable>

            <View style={styles.topNavCenter}>
              <Text style={styles.logoText}>BrightSparks</Text>
            </View>

            <View style={styles.headerActions}>
              <View style={styles.statsRow}>
                <View style={styles.badge}>
                  <Text style={styles.badgeIcon}>{"\u2B50"}</Text>
                  <Text style={styles.badgeValue}>
                    {progress?.overallStarsTotal ?? progress?.starsTotal ?? 0}
                  </Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeIcon}>{"\u{1F525}"}</Text>
                  <Text style={styles.badgeValue}>
                    {progress?.overallFireTotal ?? progress?.fireTotal ?? 0}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* User Greeting Block */}
          <View style={[styles.greetingContainer, isLandscape && styles.maxWidthContainer]}>
            <Text style={styles.greetingHead}>
              Good {greetingPeriod}, {learnerName}! {"\u{1F44B}"}
            </Text>
            <Text style={styles.greetingSub}>Ready for some fun learning?</Text>
          </View>

          {/* Streak Tracker Section */}
          <View style={[styles.streakContainer, isLandscape && styles.maxWidthContainer]}>
            <View style={styles.streakCard}>
              <View style={styles.streakHeader}>
                <Text style={styles.streakTitle}>DAILY STREAK</Text>
                <View style={styles.streakCountBadge}>
                  <Text style={styles.streakCountBadgeText}>
                    {progress?.overallFireTotal ?? progress?.fireTotal ?? 0} DAYS
                  </Text>
                </View>
              </View>
              <View style={styles.streakDots}>
                {(
                  progress?.overallWeeklyActivity ??
                  progress?.weeklyActivity ??
                  defaultDays.map((label, index) => ({
                    key: index,
                    label,
                    isActive: false,
                    isToday: false
                  }))
                ).map((day, index) => (
                  <View
                    key={day.key || index}
                    style={[
                      styles.dayDot,
                      day.isActive && styles.dayDotActive,
                      day.isToday && styles.dayDotToday
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        day.isToday && styles.dayTextToday,
                        day.isActive && styles.dayTextActive
                      ]}
                    >
                      {day.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </CurvedHeader>

        <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
          {/* Action Hero Card */}
          <View style={styles.actionHeroCard}>
            <View style={styles.actionHeroContent}>
              <Text style={styles.actionHeroEyebrow}>{actionEyebrow}</Text>
              <Text style={styles.actionHeroTitle}>{actionTitle}</Text>
              <Pressable
                style={styles.actionHeroButton}
                onPress={() => {
                  if (waitingCount > 1) {
                    router.push("/(app)/continue");
                    return;
                  }

                  if (nextWaitingItem?.kind === "lesson") {
                    router.push({
                      pathname: "/(app)/lesson/[id]",
                      params: {
                        id: nextWaitingItem.id,
                        topicId: nextWaitingItem.topicId,
                        subject: nextWaitingItem.subject,
                        topicName: nextWaitingItem.topicName
                      }
                    });
                    return;
                  }

                  if (nextWaitingItem?.kind === "puzzle_set") {
                    router.push({
                      pathname: "/(app)/puzzle-set/[id]",
                      params: { id: nextWaitingItem.id }
                    });
                    return;
                  }

                  router.push({
                    pathname: "/(app)/topics",
                    params: { subject: targetSubject }
                  });
                }}
              >
                <Text style={styles.actionHeroButtonText}>{actionButtonLabel}</Text>
              </Pressable>
            </View>
            <View style={styles.actionHeroImageContainer}>
              <Image source={mascotSource} style={styles.actionHeroImage} resizeMode="contain" />
            </View>
          </View>

          <Text style={styles.sectionTitle}>What will you learn today?</Text>

          {!progress ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#F97316" />
            </View>
          ) : (
            <View style={[styles.subjectList, isLandscape && styles.subjectListLandscape]}>
              {progress.subjectSummaries.map((subject) => {
                const color = SUBJECT_COLORS[subject.id] ?? "#F97316";
                const emoji = subject.id === "MATH" ? "\u{1F522}" : "\u{1F496}";

                return (
                  <View
                    key={subject.id}
                    style={
                      isLandscape
                        ? { width: "48%", marginBottom: 14 }
                        : { width: "100%", marginBottom: 14 }
                    }
                  >
                    <SubjectCard
                      name={subject.label}
                      description="Keep your momentum"
                      icon={emoji}
                      color={color}
                      completed={subject.completedCount}
                      total={subject.totalCount}
                      stars={Math.max(1, Math.round(subject.progressPercent / 20))}
                      footerNote="Tap to continue learning"
                      onPress={() =>
                        router.push({ pathname: "/(app)/topics", params: { subject: subject.id } })
                      }
                    />
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </GameBackground>
  );
}

function getAvatarLabel(name: string) {
  const initials = name
    .split(" ")
    .map((part) => part.trim()[0] ?? "")
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return initials || "ME";
}

type HomeSubjectSummary = {
  id: "MATH" | "VALUES";
  totalCount: number;
  completedCount: number;
  progressPercent: number;
};

function resolveTargetSubject(
  subjectSummaries: HomeSubjectSummary[] | undefined
): HomeSubjectSummary["id"] {
  if (!subjectSummaries || subjectSummaries.length === 0) {
    return "MATH";
  }

  const indexedSummaries = subjectSummaries.map((summary, index) => ({ ...summary, index }));
  const incompleteSummaries = indexedSummaries.filter(
    (summary) => summary.completedCount < summary.totalCount
  );

  if (incompleteSummaries.length > 0) {
    incompleteSummaries.sort((left, right) => {
      if (left.progressPercent !== right.progressPercent) {
        return left.progressPercent - right.progressPercent;
      }
      if (left.completedCount !== right.completedCount) {
        return left.completedCount - right.completedCount;
      }
      return left.index - right.index;
    });
    return incompleteSummaries[0]?.id ?? "MATH";
  }

  const firstAvailableSummary = indexedSummaries.find((summary) => summary.totalCount > 0);
  return firstAvailableSummary?.id ?? "MATH";
}

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1, paddingBottom: 40 },
  maxWidthContainer: { maxWidth: 900, width: "100%", alignSelf: "center" },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  topNavCenter: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: -1
  },
  logoText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "900",
    opacity: 0.9
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center"
  },
  statsRow: { flexDirection: "row", gap: 6 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 100,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  badgeIcon: { fontSize: 12 },
  badgeValue: { color: "#fff", fontSize: 13, fontWeight: "900" },
  avatarButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.4)"
  },
  avatarButtonPressed: {
    opacity: 0.8
  },
  avatarInitials: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "900"
  },
  greetingContainer: {
    alignItems: "center",
    marginTop: 8,
    marginBottom: 20
  },
  greetingHead: {
    fontSize: 26,
    fontWeight: "900",
    color: "#fff",
    marginBottom: 2,
    textAlign: "center"
  },
  greetingSub: {
    fontSize: 15,
    fontWeight: "700",
    color: "rgba(255,255,255,0.85)",
    textAlign: "center"
  },
  streakContainer: {
    marginBottom: 10
  },
  streakCard: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)"
  },
  streakHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    paddingHorizontal: 4
  },
  streakTitle: {
    fontSize: 11,
    fontWeight: "900",
    color: "rgba(255,255,255,0.7)",
    letterSpacing: 1
  },
  streakCountBadge: {
    backgroundColor: "#fff",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6
  },
  streakCountBadgeText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#F59E0B"
  },
  streakDots: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center"
  },
  dayDot: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center"
  },
  dayDotActive: { backgroundColor: "#fff" },
  dayDotToday: { borderWidth: 3, borderColor: "#0EA5E9" }, // Strong cyan border for "Today"
  dayText: { color: "rgba(255,255,255,0.7)", fontSize: 13, fontWeight: "900" },
  dayTextActive: { color: "#D97706" }, // Darker orange for better contrast on white
  dayTextToday: { color: "#fff" },

  mainContent: { padding: 20, marginTop: -20 },

  actionHeroCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    alignItems: "center"
  },
  actionHeroContent: {
    flex: 1,
    paddingRight: 10
  },
  actionHeroEyebrow: {
    fontSize: 12,
    color: KIDS_COLORS.primary,
    fontWeight: "900",
    marginBottom: 4
  },
  actionHeroTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: KIDS_COLORS.text,
    lineHeight: 24,
    marginBottom: 14
  },
  actionHeroButton: {
    backgroundColor: KIDS_COLORS.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 100,
    alignSelf: "flex-start"
  },
  actionHeroButtonText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 14
  },
  actionHeroImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    overflow: "hidden",
    justifyContent: "flex-start",
    alignItems: "center",
    backgroundColor: "#fff"
  },
  actionHeroImage: {
    width: "160%",
    height: "160%",
    marginTop: -10
  },

  sectionTitle: { fontSize: 18, fontWeight: "900", color: "#1E293B", marginBottom: 16 },
  loadingBox: { paddingVertical: 40, alignItems: "center" },
  subjectList: { gap: 0 },
  subjectListLandscape: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }
});
