import { mobileContentGetInProgressContentForStudent } from "@repo/convex/functions";
import { useConvexAuth, useQuery } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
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
import { KIDS_COLORS, SUBJECT_COLORS } from "../../src/theme/colors";
import { BackButton } from "../../src/features/shared/BackButton";
import { CurvedHeader } from "../../src/features/shared/CurvedHeader";
import { GameBackground } from "../../src/features/shared/GameBackground";

type ContinueFocus = "lessons" | "puzzles";

export default function ContinueScreen() {
  const params = useLocalSearchParams<{ focus?: string }>();
  const { isAuthenticated } = useConvexAuth();
  const inProgress = useQuery(
    mobileContentGetInProgressContentForStudent,
    isAuthenticated ? {} : "skip"
  );
  const { width } = useWindowDimensions();
  const isLandscape = width > 768;
  const focus: ContinueFocus = params.focus === "puzzles" ? "puzzles" : "lessons";
  const lessonCount = inProgress?.lessons.length ?? 0;
  const unfinishedPuzzleCount = inProgress?.puzzleSets.length ?? 0;
  const reviewPuzzleCount = inProgress?.reviewPuzzleSets.length ?? 0;
  const headerTitle = focus === "puzzles" ? "Puzzle Practice" : "Continue Learning";
  const headerSubtitle = !inProgress
    ? "Loading your progress..."
    : focus === "puzzles"
      ? `${reviewPuzzleCount} puzzles can earn more stars`
      : `${lessonCount} lessons waiting for you`;
  const sectionOrder =
    focus === "puzzles"
      ? (["review", "puzzles", "lessons"] as const)
      : (["lessons", "puzzles", "review"] as const);

  return (
    <GameBackground theme="cream">
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <CurvedHeader color={KIDS_COLORS.primary} bottomPadding={32}>
          <View style={[styles.headerTop, isLandscape && styles.maxWidthContainer]}>
            <BackButton light onPress={() => router.back()} />
          </View>
          <View style={[styles.headerContent, isLandscape && styles.maxWidthContainer]}>
            <Text style={styles.headerTitle}>{headerTitle}</Text>
            <Text style={styles.headerSubtitle}>{headerSubtitle}</Text>
            <View style={styles.summaryRow}>
              <SummaryPill label="Lessons" value={lessonCount} icon="book" color={KIDS_COLORS.blue} />
              <SummaryPill label="Unfinished" value={unfinishedPuzzleCount} icon="extension-puzzle" color={KIDS_COLORS.purple} />
              <SummaryPill label="Retries" value={reviewPuzzleCount} icon="medal" color={KIDS_COLORS.gold} />
            </View>
          </View>
        </CurvedHeader>

        <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
          {!inProgress ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={KIDS_COLORS.primary} />
            </View>
          ) : (
            <>
              {sectionOrder.map((section) => {
                if (section === "lessons") {
                  return (
                    <View key={section}>
                      <SectionTitle title="Lessons To Continue" />
                      {inProgress.lessons.length === 0 ? (
                        <EmptyText text="No unfinished lessons right now." />
                      ) : (
                        inProgress.lessons.map((lesson) => (
                          <Pressable
                            key={lesson.id}
                            style={styles.itemCard}
                            onPress={() =>
                              router.push({
                                pathname: "/(app)/lesson/[id]",
                                params: {
                                  id: lesson.id,
                                  topicId: lesson.topicId,
                                  topicName: lesson.topicName,
                                  subject: lesson.subject
                                }
                              })
                            }
                          >
                            <Text style={styles.itemBadge}>LESSON</Text>
                            <Text style={styles.itemTitle}>{lesson.title}</Text>
                            <Text style={styles.itemMeta}>{lesson.topicName}</Text>
                          </Pressable>
                        ))
                      )}
                    </View>
                  );
                }

                if (section === "puzzles") {
                  return (
                    <View key={section}>
                      <SectionTitle title="Puzzle Sets To Continue" />
                      {inProgress.puzzleSets.length === 0 ? (
                        <EmptyText text="No unfinished puzzle sets right now." />
                      ) : (
                        inProgress.puzzleSets.map((puzzle) => (
                          <Pressable
                            key={puzzle.id}
                            style={[
                              styles.itemCard,
                              { borderColor: SUBJECT_COLORS[puzzle.subject] ?? KIDS_COLORS.border }
                            ]}
                            onPress={() =>
                              router.push({
                                pathname: "/(app)/puzzle-set/[id]",
                                params: { id: puzzle.id }
                              })
                            }
                          >
                            <Text style={styles.itemBadge}>PUZZLE SET</Text>
                            <Text style={styles.itemTitle}>{puzzle.title}</Text>
                            <Text style={styles.itemMeta}>{puzzle.topicName}</Text>
                          </Pressable>
                        ))
                      )}
                    </View>
                  );
                }

                return (
                  <View key={section}>
                    <SectionTitle title="Puzzles To Improve" />
                    {inProgress.reviewPuzzleSets.length === 0 ? (
                      <EmptyText text="Every finished puzzle set is already at top score." />
                    ) : (
                      inProgress.reviewPuzzleSets.map((puzzle) => (
                        <Pressable
                          key={puzzle.id}
                          style={[
                            styles.itemCard,
                            styles.reviewCard,
                            { borderColor: SUBJECT_COLORS[puzzle.subject] ?? KIDS_COLORS.border }
                          ]}
                          onPress={() =>
                            router.push({
                              pathname: "/(app)/puzzle-set/[id]",
                              params: { id: puzzle.id }
                            })
                          }
                        >
                          <View style={styles.reviewTopRow}>
                            <Text style={styles.itemBadge}>RETRY PUZZLE</Text>
                            <View
                              style={[
                                styles.reviewTierPill,
                                puzzle.bestPerformanceTier === "good"
                                  ? styles.reviewTierGood
                                  : styles.reviewTierPractice
                              ]}
                            >
                              <Text style={styles.reviewTierText}>
                                {puzzle.bestPerformanceTier === "good" ? "Good" : "Practice"}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.itemTitle}>{puzzle.title}</Text>
                          <Text style={styles.itemMeta}>{puzzle.topicName}</Text>
                          <Text style={styles.reviewMeta}>Best score: {puzzle.bestScore}</Text>
                        </Pressable>
                      ))
                    )}
                  </View>
                );
              })}
            </>
          )}
        </View>
      </ScrollView>
    </GameBackground>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function EmptyText({ text }: { text: string }) {
  return (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

function SummaryPill({ label, value, icon, color }: { label: string; value: number; icon: keyof typeof Ionicons.glyphMap; color: string }) {
  return (
    <View style={styles.summaryPill}>
      <View style={styles.summaryHeader}>
        <Ionicons name={icon} size={16} color={color} />
        <Text style={styles.summaryValue}>{value}</Text>
      </View>
      <Text style={styles.summaryLabel}>{label.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40
  },
  maxWidthContainer: {
    maxWidth: 900,
    width: "100%",
    alignSelf: "center"
  },
  headerTop: {
    marginBottom: 8,
    alignItems: "flex-start"
  },
  headerContent: {
    alignItems: "center",
    paddingBottom: 10
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: "#fff",
    marginBottom: 8,
    textAlign: "center"
  },
  headerSubtitle: {
    fontSize: 13,
    color: "rgba(255,255,255,0.9)",
    fontWeight: "700"
  },
  summaryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginTop: 14
  },
  summaryPill: {
    minWidth: 80,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 2
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "900",
    color: "#fff"
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
    letterSpacing: 0.5
  },
  mainContent: {
    padding: 20,
    marginTop: -20,
    gap: 10
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: "center"
  },
  sectionTitle: {
    marginTop: 8,
    marginBottom: 6,
    fontSize: 16,
    fontWeight: "900",
    color: KIDS_COLORS.text
  },
  itemCard: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    padding: 14,
    marginBottom: 8
  },
  itemBadge: {
    fontSize: 10,
    fontWeight: "900",
    color: KIDS_COLORS.textMuted,
    marginBottom: 6
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: KIDS_COLORS.text
  },
  itemMeta: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: "700",
    color: KIDS_COLORS.textMuted
  },
  reviewCard: {
    backgroundColor: "#FFF7ED"
  },
  reviewTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8
  },
  reviewTierPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  reviewTierGood: {
    backgroundColor: "#DBEAFE"
  },
  reviewTierPractice: {
    backgroundColor: "#FDE68A"
  },
  reviewTierText: {
    fontSize: 11,
    fontWeight: "800",
    color: KIDS_COLORS.text
  },
  reviewMeta: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "700",
    color: "#9A3412"
  },
  emptyCard: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    padding: 14
  },
  emptyText: {
    color: KIDS_COLORS.textMuted,
    fontSize: 13,
    fontWeight: "600"
  }
});
