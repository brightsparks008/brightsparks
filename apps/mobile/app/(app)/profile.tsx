import { useAuthActions } from "@convex-dev/auth/react";
import {
  mobileContentGetInProgressContentForStudent,
  mobileContentGetOverallStatsByGradeForStudent,
  mobileContentGetStudentProgressSummary,
  studentsGetCurrentStudentProfile
} from "@repo/convex/functions";
import { useConvexAuth, useQuery } from "convex/react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import { KIDS_COLORS } from "../../src/theme/colors";
import {
  getMotivationAsset,
  getMotivationCopy,
  type MotivationState
} from "../../src/features/profile/motivation";
import { CurvedHeader } from "../../src/features/shared/CurvedHeader";
import { GameBackground } from "../../src/features/shared/GameBackground";

export default function ProfileScreen() {
  const { signOut } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();
  const progress = useQuery(mobileContentGetStudentProgressSummary, isAuthenticated ? {} : "skip");
  const continueContent = useQuery(
    mobileContentGetInProgressContentForStudent,
    isAuthenticated ? {} : "skip"
  );
  const overallStats = useQuery(
    mobileContentGetOverallStatsByGradeForStudent,
    isAuthenticated ? {} : "skip"
  );
  const profile = useQuery(studentsGetCurrentStudentProfile, isAuthenticated ? {} : "skip");
  const { width } = useWindowDimensions();
  const isLandscape = width > 768;

  const learnerName = progress?.learnerName?.trim() || "Learner";
  const firstName = learnerName.split(" ")[0] ?? "Learner";
  const motivationState = (progress?.motivationState ?? "resting") as MotivationState;
  const mascotSource = getMotivationAsset(motivationState);
  const motivationCopy = getMotivationCopy(motivationState, firstName);
  const defaultDays = ["M", "T", "W", "T", "F", "S", "S"];
  const unfinishedLessonCount =
    continueContent?.lessons.length ?? progress?.inProgressLessonCount ?? 0;
  const reviewPuzzleCount = continueContent?.reviewPuzzleSets.length ?? 0;

  return (
    <GameBackground theme="cream">
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <CurvedHeader color="#EA580C" bottomPadding={40}>
          <View style={[styles.topRow, isLandscape && styles.maxWidthContainer]}>
            <Pressable
              onPress={() => router.replace("/(app)/home")}
              style={({ pressed }) => [styles.homeButton, pressed && styles.buttonPressed]}
            >
              <Text style={styles.homeButtonIcon}>{"\u2302"}</Text>
              <Text style={styles.homeButtonText}>Home</Text>
            </Pressable>
            <Text style={styles.screenLabel}>Profile</Text>
          </View>

          <View style={[styles.hero, isLandscape && styles.maxWidthContainer]}>
            <View style={styles.heroCopy}>
              <Text style={styles.heroTitle}>Profile</Text>
              <Text style={styles.heroSubtitle}>{learnerName}</Text>
              <Text style={styles.heroBody}>{motivationCopy.body}</Text>

              <View style={styles.statRow}>
                <View style={[styles.statBadge, { width: 100 }]}>
                  <Ionicons name="flame" size={20} color="#F97316" />
                  <View>
                    <Text style={styles.statValueCompact}>
                      {progress?.overallFireTotal ?? progress?.fireTotal ?? 0}
                    </Text>
                    <Text style={styles.statLabelCompact}>Fire</Text>
                  </View>
                </View>
                <View style={[styles.statBadge, { width: 120 }]}>
                  <Ionicons name="star" size={20} color="#F59E0B" />
                  <View>
                    <Text style={styles.statValueCompact}>
                      {progress?.overallStarsTotal ?? progress?.starsTotal ?? 0}
                    </Text>
                    <Text style={styles.statLabelCompact}>Stars</Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.mascotContainer}>
              <Image source={mascotSource} style={styles.heroImage} resizeMode="contain" />
            </View>
          </View>

          <View style={[styles.streakTracker, isLandscape && styles.maxWidthContainer]}>
            {(progress?.overallWeeklyActivity ??
              progress?.weeklyActivity ??
              defaultDays.map((label, index) => ({
                key: index,
                label,
                isActive: false,
                isToday: false
              }))).map((day, index) => (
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
                      day.isActive && styles.dayTextActive,
                      day.isToday && styles.dayTextToday
                    ]}
                  >
                    {day.label}
                  </Text>
                </View>
              ))}
          </View>
        </CurvedHeader>

        <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
          <View style={styles.reasonBox}>
            <Text style={styles.reasonTitle}>{motivationCopy.title}</Text>
            <Text style={styles.reasonBody}>
              Streaks build habit. Fire grows each day you show up. Keep it up!
            </Text>
          </View>

          <View style={styles.grid}>
            <MetricCard
              title="LESSONS"
              value={`${overallStats?.overall.lessons.completedCount ?? progress?.completedLessonCount ?? 0}`}
              caption="Finished lessons grow progress."
              bg="#E0F2FE"
              icon="book"
              iconColor={KIDS_COLORS.blue}
            />
            <MetricCard
              title="PUZZLES"
              value={`${overallStats?.overall.puzzleSets.completedCount ?? progress?.completedPuzzleSetCount ?? 0}`}
              caption="Puzzle wins grow progress too."
              bg="#FCE7F3"
              icon="extension-puzzle"
              iconColor={KIDS_COLORS.purple}
            />
            <MetricCard
              title="PROGRESS"
              value={`${overallStats?.overall.content.progressPercent ?? progress?.overallProgressPercent ?? 0}%`}
              caption={`${overallStats?.overall.content.completedCount ?? progress?.completedContentCount ?? 0}/${overallStats?.overall.content.totalCount ?? progress?.totalContentCount ?? 0} done overall.`}
              bg="#FEF3C7"
              icon="trending-up"
              iconColor={KIDS_COLORS.greenVibrant}
            />
            <MetricCard
              title="FIRE STREAK"
              value={`${progress?.overallWeeklyStreakCount ?? progress?.fireBreakdown.weeklyStreakDays ?? 0}`}
              caption="Active days this week."
              bg="#FFEDD5"
              icon="flame"
              iconColor="#EA580C"
            />
          </View>

          <View style={styles.jumpSection}>
            <Text style={styles.jumpSectionTitle}>Jump BackIn</Text>
            <View style={styles.jumpGrid}>
              <ShortcutCard
                title="Continue Learning"
                count={unfinishedLessonCount + reviewPuzzleCount}
                body={
                  unfinishedLessonCount + reviewPuzzleCount > 0
                    ? `${unfinishedLessonCount} lesson${unfinishedLessonCount === 1 ? "" : "s"} and ${reviewPuzzleCount} puzzle${reviewPuzzleCount === 1 ? "" : "s"} ready to resume.`
                    : "No lessons or puzzles are waiting right now."
                }
                bg="#DBEAFE"
                accent="#2563EB"
                onPress={() => router.push("/(app)/continue")}
              />
            </View>
          </View>

          <View style={styles.utilityCard}>
            <ActionRow
              title="Edit Learner Name"
              body={profile?.displayName?.trim() ? `Current name: ${profile.displayName}` : "Add a learner name to personalize the app."}
              onPress={() => router.push("/(app)/name-settings")}
            />
            <ActionRow
              title="Change Grade Level"
              body={`Current grade: ${profile?.gradeLevel === "K" ? "Kinder" : `Grade ${profile?.gradeLevel ?? "1"}`}`}
              onPress={() => router.push("/(app)/grade-settings")}
            />
            <ActionRow
              title="Audio Settings"
              body="Manage background music, volume, and voice cues."
              onPress={() => router.push("/(app)/sound-settings")}
            />
            <ActionRow
              title="Overall Stats by Grade"
              body="See all-grade totals and per-grade lesson and puzzle progress."
              onPress={() => router.push("/(app)/progress")}
            />
            <ActionRow
              title="Sign Out"
              body="Leave this account on this device."
              onPress={signOut}
            />
          </View>
        </View>
      </ScrollView>
    </GameBackground>
  );
}

function ShortcutCard({
  title,
  count,
  body,
  bg,
  accent,
  onPress
}: {
  title: string;
  count: number;
  body: string;
  bg: string;
  accent: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.shortcutCard,
        { backgroundColor: bg, borderColor: accent },
        pressed && styles.buttonPressed
      ]}
    >
      <View style={styles.shortcutHeader}>
        <Text style={[styles.shortcutTitle, { color: accent }]}>{title}</Text>
        <Text style={[styles.shortcutArrow, { color: accent }]}>{">"}</Text>
      </View>
      <Text style={styles.shortcutCount}>{count}</Text>
      <Text style={styles.shortcutBody}>{body}</Text>
    </Pressable>
  );
}

function MetricCard({
  title,
  value,
  caption,
  bg,
  icon,
  iconColor
}: {
  title: string;
  value: string;
  caption: string;
  bg: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
}) {
  return (
    <View style={[styles.metricCard, { backgroundColor: bg }]}>
      <View style={styles.metricHeader}>
        <Ionicons name={icon} size={16} color={iconColor} />
        <Text style={styles.metricTitle}>{title}</Text>
      </View>
      <View style={styles.metricValueContainer}>
        <Text style={styles.metricValue}>{value}</Text>
      </View>
      <Text style={styles.metricCaption}>{caption}</Text>
    </View>
  );
}

function ActionRow({ title, body, onPress }: { title: string; body: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.actionRow, { opacity: pressed ? 0.75 : 1 }]}
    >
      <View style={styles.actionCopy}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionBody}>{body}</Text>
      </View>
      <Text style={styles.actionArrow}>{">"}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1, paddingBottom: 42 },
  maxWidthContainer: { maxWidth: 920, width: "100%", alignSelf: "center" },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18
  },
  homeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  homeButtonIcon: { color: "#fff", fontSize: 16, fontWeight: "900" },
  homeButtonText: { color: "#fff", fontSize: 14, fontWeight: "900" },
  screenLabel: {
    color: "rgba(255,255,255,0.88)",
    fontSize: 14,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1
  },
  buttonPressed: {
    opacity: 0.8
  },
  hero: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 },
  heroCopy: { flex: 1, gap: 4 },
  heroTitle: { fontSize: 24, fontWeight: "900", color: "#fff", lineHeight: 28 },
  heroSubtitle: { fontSize: 16, fontWeight: "800", color: "#fff", marginTop: 4 },
  heroBody: {
    fontSize: 14,
    fontWeight: "600",
    color: "rgba(255,255,255,0.9)",
    lineHeight: 20,
    marginBottom: 8
  },
  statRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  statBadge: {
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.2)",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: "center",
    gap: 8
  },
  statIcon: { fontSize: 24 },
  statValueCompact: { fontSize: 18, fontWeight: "900", color: "#fff", lineHeight: 20 },
  statLabelCompact: {
    fontSize: 11,
    color: "rgba(255,255,255,0.8)",
    fontWeight: "700",
    textTransform: "uppercase"
  },
  mascotContainer: {
    width: 100,
    height: 100,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 50,
    overflow: "hidden",
    justifyContent: "flex-start",
    alignItems: "center"
  },
  heroImage: { width: "160%", height: "160%", marginTop: -15 },
  streakTracker: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 20,
    padding: 10,
    gap: 6
  },
  dayDot: {
    flex: 1,
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center"
  },
  dayDotActive: { backgroundColor: "#fff" },
  dayDotToday: { borderWidth: 2, borderColor: KIDS_COLORS.blue },
  dayText: { color: "rgba(255,255,255,0.8)", fontSize: 14, fontWeight: "800" },
  dayTextActive: { color: "#EA580C" },
  dayTextToday: { color: KIDS_COLORS.blue },
  mainContent: { padding: 20, marginTop: -20, gap: 14 },
  reasonBox: {
    backgroundColor: "#FFF7ED",
    borderColor: "#FED7AA",
    borderWidth: 1,
    borderRadius: 16,
    padding: 12
  },
  reasonTitle: { fontSize: 14, fontWeight: "900", color: "#9A3412" },
  reasonBody: { fontSize: 13, color: "#9A3412", fontWeight: "600", lineHeight: 18, marginTop: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metricCard: {
    width: "48%",
    borderRadius: 24,
    padding: 16,
    minHeight: 140,
    justifyContent: "space-between"
  },
  metricHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  metricTitle: {
    fontSize: 12,
    color: KIDS_COLORS.textMuted,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  metricValueContainer: {
    marginVertical: 8
  },
  metricValue: { fontSize: 36, fontWeight: "900", color: KIDS_COLORS.text, lineHeight: 40 },
  metricCaption: { fontSize: 13, color: KIDS_COLORS.textMuted, fontWeight: "700", lineHeight: 18 },
  jumpSection: {
    marginTop: 4,
    gap: 10
  },
  jumpSectionTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: KIDS_COLORS.text
  },
  jumpGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  shortcutCard: {
    width: "100%",
    borderRadius: 24,
    padding: 16,
    minHeight: 140,
    borderWidth: 1.5,
    justifyContent: "space-between"
  },
  shortcutHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10
  },
  shortcutTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "900"
  },
  shortcutArrow: {
    fontSize: 18,
    fontWeight: "900"
  },
  shortcutCount: {
    fontSize: 34,
    fontWeight: "900",
    color: KIDS_COLORS.text,
    lineHeight: 38
  },
  shortcutBody: {
    fontSize: 13,
    color: KIDS_COLORS.textMuted,
    fontWeight: "700",
    lineHeight: 18
  },
  utilityCard: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 24,
    padding: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    shadowColor: "#0F172A",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 2
  },
  actionRow: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 16 },
  actionCopy: { flex: 1, gap: 2 },
  actionTitle: { fontSize: 16, fontWeight: "800", color: KIDS_COLORS.text },
  actionBody: { fontSize: 12, color: KIDS_COLORS.textMuted, fontWeight: "600", lineHeight: 16 },
  actionArrow: { fontSize: 22, color: KIDS_COLORS.textMuted }
});
