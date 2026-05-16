import { mobileContentGetOverallStatsByGradeForStudent } from "@repo/convex/functions";
import { useConvexAuth, useQuery } from "convex/react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import { GameBackground } from "../../src/features/shared/GameBackground";
import { CurvedHeader } from "../../src/features/shared/CurvedHeader";
import { KIDS_COLORS } from "../../src/theme/colors";

type StatusSummary = {
  totalCount: number;
  newCount: number;
  inProgressCount: number;
  completedCount: number;
  progressPercent: number;
};

export default function ProgressScreen() {
  const { isAuthenticated } = useConvexAuth();
  const stats = useQuery(mobileContentGetOverallStatsByGradeForStudent, isAuthenticated ? {} : "skip");
  const { width } = useWindowDimensions();
  const isLandscape = width > 768;

  return (
    <GameBackground theme="cream">
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <CurvedHeader color="#0F766E" bottomPadding={36}>
          <View style={[styles.headerTop, isLandscape && styles.maxWidthContainer]}>
            <Pressable
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                  return;
                }
                router.replace("/(app)/profile");
              }}
              style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]}
            >
              <Text style={styles.backText}>{"<"}</Text>
            </Pressable>
            <Text style={styles.headerTag}>Progress Center</Text>
          </View>

          <View style={[styles.headerCopy, isLandscape && styles.maxWidthContainer]}>
            <Text style={styles.headerTitle}>All-Grade Stats</Text>
            <Text style={styles.headerBody}>
              Track new, in-progress, and completed lessons and puzzles across every grade.
            </Text>
          </View>
        </CurvedHeader>

        <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
          {!stats ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator size="large" color={KIDS_COLORS.primary} />
              <Text style={styles.loadingText}>Loading overall progress...</Text>
            </View>
          ) : (
            <>
              <View style={styles.overallCard}>
                <View style={styles.overallTopRow}>
                  <Text style={styles.overallTitle}>Overall Totals</Text>
                  <Text style={styles.overallGrade}>
                    Active grade: {stats.activeGrade === "K" ? "Kinder" : `Grade ${stats.activeGrade}`}
                  </Text>
                </View>
                <Text style={styles.overallProgress}>{stats.overall.content.progressPercent}% complete</Text>
                <Text style={styles.overallSubtext}>
                  {stats.overall.content.completedCount}/{stats.overall.content.totalCount} content items done.
                </Text>

                <View style={styles.miniStatsRow}>
                  <MiniStat label="Lessons Done" value={stats.overall.lessons.completedCount} icon="book" color={KIDS_COLORS.blue} />
                  <MiniStat label="Puzzles Done" value={stats.overall.puzzleSets.completedCount} icon="medal" color={KIDS_COLORS.gold} />
                  <MiniStat label="In Progress" value={stats.overall.content.inProgressCount} icon="time" color={KIDS_COLORS.purple} />
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Overall Breakdown</Text>
                <View style={[styles.breakdownGrid, isLandscape && styles.breakdownGridLandscape]}>
                  <StatusCard title="Lessons" color="#2563EB" summary={stats.overall.lessons} />
                  <StatusCard title="Puzzles" color="#DB2777" summary={stats.overall.puzzleSets} />
                </View>
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionTitle}>By Grade</Text>
                <View style={styles.gradeList}>
                  {stats.byGrade.map((grade) => (
                    <View key={grade.gradeLevel} style={styles.gradeCard}>
                      <View style={styles.gradeHeader}>
                        <Text style={styles.gradeTitle}>
                          {grade.gradeLevel === "K" ? "Kinder" : `Grade ${grade.gradeLevel}`}
                        </Text>
                        <Text style={styles.gradeProgress}>{grade.content.progressPercent}% complete</Text>
                      </View>

                      <Text style={styles.gradeTotal}>
                        {grade.content.completedCount}/{grade.content.totalCount} done
                      </Text>

                      <View style={styles.gradeBreakdownRow}>
                        <StatusInlineBlock title="Lessons" summary={grade.lessons} type="lessons" />
                        <StatusInlineBlock title="Puzzles" summary={grade.puzzleSets} type="puzzles" />
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </GameBackground>
  );
}

function MiniStat({ label, value, icon, color }: { label: string; value: number; icon: keyof typeof Ionicons.glyphMap; color: string }) {
  return (
    <View style={styles.miniStat}>
      <View style={styles.miniStatHeader}>
        <Ionicons name={icon} size={16} color={color} />
        <Text style={styles.miniStatValue}>{value}</Text>
      </View>
      <Text style={styles.miniStatLabel}>{label}</Text>
    </View>
  );
}

function StatusCard({ title, summary, color }: { title: string; summary: StatusSummary; color: string }) {
  return (
    <View style={styles.statusCard}>
      <View style={styles.statusCardTop}>
        <Text style={styles.statusCardTitle}>{title}</Text>
        <Text style={[styles.statusCardPercent, { color }]}>{summary.progressPercent}%</Text>
      </View>
      <Text style={styles.statusCardSubtitle}>
        {summary.completedCount}/{summary.totalCount} completed
      </Text>
      <StatusPills summary={summary} />
    </View>
  );
}

function StatusInlineBlock({ title, summary, type }: { title: string; summary: StatusSummary; type: "lessons" | "puzzles" }) {
  return (
    <View style={styles.inlineBlock}>
      <View style={styles.inlineHeader}>
        <Ionicons name={type === "lessons" ? "book" : "extension-puzzle"} size={14} color={type === "lessons" ? KIDS_COLORS.blue : KIDS_COLORS.purple} />
        <Text style={styles.inlineTitle}>{title}</Text>
      </View>
      <StatusPills summary={summary} compact />
    </View>
  );
}

function StatusPills({ summary, compact = false }: { summary: StatusSummary; compact?: boolean }) {
  const pills = [
    { label: "New", value: summary.newCount, bg: "#E0F2FE", color: "#0C4A6E", icon: "sparkles" as const },
    { label: "In Progs", value: summary.inProgressCount, bg: "#FEF3C7", color: "#92400E", icon: "hourglass-outline" as const },
    { label: "Done", value: summary.completedCount, bg: "#DCFCE7", color: "#166534", icon: "checkmark-done-circle" as const }
  ];

  return (
    <View style={[styles.pillRow, compact && styles.pillRowCompact]}>
      {pills.map((pill) => (
        <View key={pill.label} style={[styles.pill, compact && styles.pillCompact, { backgroundColor: pill.bg }]}>
          <View style={styles.pillHeader}>
            <Ionicons name={pill.icon} size={compact ? 12 : 14} color={pill.color} />
            <Text style={[styles.pillValue, compact && styles.pillValueCompact, { color: pill.color }]}>
              {pill.value}
            </Text>
          </View>
          <Text style={[styles.pillLabel, compact && styles.pillLabelCompact, { color: pill.color }]}>
            {pill.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1, paddingBottom: 40 },
  maxWidthContainer: { maxWidth: 980, width: "100%", alignSelf: "center" },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.2)"
  },
  backText: { color: "#fff", fontSize: 22, fontWeight: "900" },
  buttonPressed: { opacity: 0.82 },
  headerTag: {
    fontSize: 12,
    color: "rgba(255,255,255,0.84)",
    fontWeight: "800",
    letterSpacing: 0.8,
    textTransform: "uppercase"
  },
  headerCopy: { gap: 6 },
  headerTitle: { fontSize: 34, fontWeight: "900", color: "#fff" },
  headerBody: { fontSize: 14, fontWeight: "600", color: "rgba(255,255,255,0.92)", lineHeight: 20 },
  mainContent: { padding: 20, marginTop: -20, gap: 14 },
  loadingCard: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 22,
    paddingVertical: 36,
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border
  },
  loadingText: { color: KIDS_COLORS.textMuted, fontWeight: "700" },
  overallCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: "#CFFAFE",
    shadowColor: "#0F172A",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 5 },
    shadowRadius: 12,
    elevation: 2,
    gap: 8
  },
  overallTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  overallTitle: { fontSize: 16, fontWeight: "900", color: KIDS_COLORS.text },
  overallGrade: { fontSize: 12, color: KIDS_COLORS.textMuted, fontWeight: "700" },
  overallProgress: { fontSize: 38, fontWeight: "900", color: "#0F766E", lineHeight: 42 },
  overallSubtext: { fontSize: 13, color: KIDS_COLORS.textMuted, fontWeight: "700" },
  miniStatsRow: { flexDirection: "row", gap: 8, marginTop: 6 },
  miniStat: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center"
  },
  miniStatHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 2
  },
  miniStatValue: { fontSize: 18, fontWeight: "900", color: KIDS_COLORS.text },
  miniStatLabel: { fontSize: 10, color: KIDS_COLORS.textMuted, fontWeight: "700", textAlign: "center" },
  section: { gap: 10 },
  sectionTitle: { fontSize: 18, fontWeight: "900", color: KIDS_COLORS.text },
  breakdownGrid: { gap: 12 },
  breakdownGridLandscape: { flexDirection: "row" },
  statusCard: {
    flex: 1,
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    gap: 8
  },
  statusCardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statusCardTitle: { fontSize: 15, fontWeight: "900", color: KIDS_COLORS.text },
  statusCardPercent: { fontSize: 15, fontWeight: "900" },
  statusCardSubtitle: { fontSize: 12, color: KIDS_COLORS.textMuted, fontWeight: "700" },
  gradeList: { gap: 10 },
  gradeCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 10
  },
  gradeHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  gradeTitle: { fontSize: 16, fontWeight: "900", color: KIDS_COLORS.text },
  gradeProgress: { fontSize: 13, fontWeight: "900", color: "#0F766E" },
  gradeTotal: { fontSize: 12, color: KIDS_COLORS.textMuted, fontWeight: "700" },
  gradeBreakdownRow: { flexDirection: "row", gap: 10 },
  inlineBlock: { flex: 1, gap: 6 },
  inlineHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  inlineTitle: { fontSize: 13, fontWeight: "900", color: KIDS_COLORS.textMuted, textTransform: "uppercase" },
  pillRow: { flexDirection: "row", gap: 8 },
  pillRowCompact: { gap: 6 },
  pill: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center"
  },
  pillCompact: { borderRadius: 10, paddingVertical: 6, paddingHorizontal: 2 },
  pillHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 2
  },
  pillValue: { fontSize: 16, fontWeight: "900", lineHeight: 18 },
  pillValueCompact: { fontSize: 14, lineHeight: 16 },
  pillLabel: { fontSize: 11, fontWeight: "800", marginTop: 1, textAlign: "center" },
  pillLabelCompact: { fontSize: 10 }
});
