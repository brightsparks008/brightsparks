import {
  mobileContentListPublishedLessonsForStudent,
  mobileContentListPublishedPuzzleSetsForStudent
} from "@repo/convex/functions";
import { useQuery, useConvexAuth } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
  useWindowDimensions
} from "react-native";
import { KIDS_COLORS, SUBJECT_COLORS } from "../../../src/theme/colors";
import type { Subject } from "../../../src/constants/subjects";
import { GameBackground } from "../../../src/features/shared/GameBackground";
import { BackButton } from "../../../src/features/shared/BackButton";
import { CurvedHeader } from "../../../src/features/shared/CurvedHeader";
import { SkillBadge } from "../../../src/features/shared/SkillBadge";

const DISABLED_MOBILE_PUZZLE_TYPES = new Set<string>(["word-search"]);

type TopicTab = "lessons" | "puzzles";
type SkillTierTone = "practice" | "good" | "great";

function getLatestParamValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[value.length - 1];
  }
  return value;
}

function resolveTierTone(tier: string | null | undefined): SkillTierTone {
  if (tier === "great" || tier === "good" || tier === "practice") {
    return tier;
  }
  return "practice";
}

function getPuzzlesDoneCount(set: {
  puzzleCount: number;
  isCompleted: boolean;
  bestScore: number | null;
}) {
  if (set.isCompleted) {
    return set.puzzleCount;
  }

  const rawSolvedCount = Math.round((set.bestScore ?? 0) / 100);
  return Math.max(0, Math.min(set.puzzleCount, rawSolvedCount));
}

function getLessonInfoText(lesson: {
  conceptBodyPreview?: string | null;
  conceptTitle?: string | null;
  exampleCount?: number | null;
  questionCount?: number | null;
}) {
  const conceptBodyPreview = lesson.conceptBodyPreview?.trim() ?? "";
  const conceptTitle = lesson.conceptTitle?.trim() ?? "";
  const primaryInfo = conceptBodyPreview || conceptTitle || "Explore this lesson";
  const exampleCount = lesson.exampleCount ?? 0;
  const questionCount = lesson.questionCount ?? 0;
  const metaInfo = `${exampleCount} example(s) • ${questionCount} question(s)`;

  return { primaryInfo, metaInfo };
}

export default function TopicContentScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    subject?: string;
    topicName?: string;
    initialTab?: TopicTab;
  }>();

  const topicId = getLatestParamValue(params.id);
  const subject = getLatestParamValue(params.subject) as Subject | undefined;
  const topicName = getLatestParamValue(params.topicName) ?? "Topic";
  const initialTabParam = getLatestParamValue(params.initialTab);

  const { width } = useWindowDimensions();
  const isLandscape = width > 768;

  const { isAuthenticated } = useConvexAuth();

  const lessons = useQuery(
    mobileContentListPublishedLessonsForStudent,
    isAuthenticated && topicId && subject ? { topicId, subject: subject as any } : "skip"
  );

  const puzzleSets = useQuery(
    mobileContentListPublishedPuzzleSetsForStudent,
    isAuthenticated && topicId && subject ? { topicId, subject: subject as any } : "skip"
  );

  const [activeTab, setActiveTab] = useState<TopicTab>(
    initialTabParam === "puzzles" ? "puzzles" : "lessons"
  );
  useEffect(() => {
    if (initialTabParam === "puzzles" || initialTabParam === "lessons") {
      setActiveTab(initialTabParam);
      return;
    }
    setActiveTab("lessons");
  }, [initialTabParam]);

  const subjectColor = subject
    ? (SUBJECT_COLORS[subject] ?? KIDS_COLORS.primary)
    : KIDS_COLORS.primary;

  const visiblePuzzleSets = useMemo(
    () => (puzzleSets ?? []).filter((set) => !DISABLED_MOBILE_PUZZLE_TYPES.has(set.puzzleType)),
    [puzzleSets]
  );

  if (!topicId || !subject) {
    return (
      <GameBackground theme="cream">
        <View style={styles.centered}>
          <BackButton />
          <Text style={[styles.emptyText, { marginTop: 16 }]}>Missing topic context.</Text>
        </View>
      </GameBackground>
    );
  }

  const lessonCount = lessons?.length ?? 0;
  const completedLessons = (lessons ?? []).filter(
    (lesson) => lesson.bestStatusOrNotStarted === "all_correct"
  ).length;
  const totalPuzzles = visiblePuzzleSets.length;
  const completedPuzzles = visiblePuzzleSets.filter((set) => set.isCompleted).length;
  const topicStats: Array<{ label: string; value: number; icon: keyof typeof Ionicons.glyphMap; color: string }> = [
    { label: "Total Lessons", value: lessonCount, icon: "book", color: KIDS_COLORS.blue },
    { label: "Lessons Done", value: completedLessons, icon: "checkmark-circle", color: KIDS_COLORS.greenVibrant },
    { label: "Total Puzzles", value: totalPuzzles, icon: "extension-puzzle", color: KIDS_COLORS.purple },
    { label: "Puzzles Done", value: completedPuzzles, icon: "medal", color: KIDS_COLORS.gold }
  ];

  return (
    <GameBackground theme="cream">
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <CurvedHeader color={subjectColor} bottomPadding={36}>
          <View style={[styles.headerTop, isLandscape && styles.maxWidthContainer]}>
            <BackButton
              light
              onPress={() => router.replace("/(app)/home")}
            />
          </View>

          <View style={[styles.headerContent, isLandscape && styles.maxWidthContainer]}>
            <Text style={styles.headerTitle}>{topicName}</Text>
            <View style={styles.statsRow}>
              {topicStats.map((stat) => (
                <View key={stat.label} style={styles.statBox}>
                   <Ionicons name={stat.icon} size={18} color={stat.color} />
                   <View style={styles.statInfo}>
                     <Text style={styles.statValue}>{stat.value}</Text>
                     <Text style={styles.statLabel}>{stat.label}</Text>
                   </View>
                </View>
              ))}
            </View>
          </View>
        </CurvedHeader>

        <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
          <View style={styles.tabSwitch}>
            <Pressable
              onPress={() => setActiveTab("lessons")}
              style={[styles.tabButton, activeTab === "lessons" && styles.tabButtonActive]}
            >
              <Text
                style={[
                  styles.tabButtonText,
                  activeTab === "lessons" && styles.tabButtonTextActive
                ]}
              >
                Lessons
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setActiveTab("puzzles")}
              style={[styles.tabButton, activeTab === "puzzles" && styles.tabButtonActive]}
            >
              <Text
                style={[
                  styles.tabButtonText,
                  activeTab === "puzzles" && styles.tabButtonTextActive
                ]}
              >
                Puzzles
              </Text>
            </Pressable>
          </View>

          {activeTab === "lessons" ? (
            <View>
              <Text style={styles.sectionTitle}>Time to get smart!</Text>
              {lessons === undefined ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="large" color={subjectColor} />
                </View>
              ) : lessons.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>No published lessons for your grade yet.</Text>
                </View>
              ) : (
                <View style={styles.lessonListContainer}>
                  {lessons.map((lesson) => {
                    const { primaryInfo, metaInfo } = getLessonInfoText(lesson);
                    return (
                    <View key={lesson._id} style={styles.lessonItemCard}>
                       <View style={styles.lessonItemHeader}>
                           <Text style={styles.lessonItemTitle}>{lesson.title}</Text>
                           <View style={styles.starsContainer}>
                               {[1, 2, 3, 4, 5].map((s) => (
                                 <Text key={s} style={[styles.starIcon, { opacity: s <= (lesson.starCount ?? 0) ? 1 : 0.3 }]}>⭐</Text>
                               ))}
                           </View>
                       </View>
                       <View style={styles.lessonContentRow}>
                         <View style={styles.lessonTextBlock}>
                            <Text style={styles.lessonInfoPrimary} numberOfLines={2} ellipsizeMode="tail">
                              {primaryInfo}
                            </Text>
                            <Text style={styles.lessonInfoMeta} numberOfLines={1}>
                              {metaInfo}
                            </Text>
                         </View>
                         <Pressable
                           style={styles.lessonArrowButton}
                           onPress={() =>
                             router.push({
                               pathname: "/(app)/lesson/[id]",
                               params: {
                                 id: lesson._id,
                                 topicId,
                                 topicName,
                                 subject
                               }
                             })
                           }
                         >
                           <Ionicons
                             name="chevron-forward"
                             size={22}
                             color={KIDS_COLORS.textMuted}
                             style={styles.lessonArrowIcon}
                           />
                         </Pressable>
                       </View>
                     </View>
                    );
                  })}
                </View>
              )}
            </View>
          ) : (
            <View>
              <Text style={styles.sectionTitle}>Puzzle Sets</Text>
              {puzzleSets === undefined ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="large" color={subjectColor} />
                </View>
              ) : visiblePuzzleSets.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>No puzzle sets published yet.</Text>
                </View>
              ) : (
                <View style={styles.badgeGrid}>
                  {visiblePuzzleSets.map((set) => {
                    const state = set.isCompleted ? ("mastered" as const) : ("available" as const);
                    const tierTone = set.isCompleted
                      ? resolveTierTone(set.bestPerformanceTier)
                      : undefined;
                    const puzzlesDone = getPuzzlesDoneCount(set);
                    const sublabel = set.isCompleted
                      ? `${(set.bestPerformanceTier ?? "practice").toUpperCase()} - ${set.bestScore ?? 0}`
                      : set.isInProgress
                        ? "CONTINUE"
                        : "NEW";

                    return (
                      <SkillBadge
                        key={set._id}
                        icon={set.isCompleted ? "WIN" : "GO"}
                        label={set.title}
                        state={state}
                        tierTone={tierTone}
                        sublabel={sublabel}
                        detailText={`Total Puzzles: ${set.puzzleCount} | Puzzles Done: ${puzzlesDone}`}
                        onPress={() =>
                          router.push({
                            pathname: "/(app)/puzzle-set/[id]",
                            params: { id: set._id }
                          })
                        }
                      />
                    );
                  })}
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </GameBackground>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24
  },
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
    marginBottom: 20,
    textAlign: "center"
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "stretch",
    justifyContent: "center",
    flexWrap: "wrap",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 10,
    width: "100%"
  },
  statBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minWidth: 120,
    gap: 10
  },
  statInfo: {
    gap: 1
  },
  statValue: {
    fontSize: 20,
    color: "#fff",
    fontWeight: "900",
    lineHeight: 22
  },
  statLabel: {
    fontSize: 10,
    color: "rgba(255,255,255,0.85)",
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4
  },
  mainContent: {
    padding: 20,
    marginTop: -20
  },
  tabSwitch: {
    flexDirection: "row",
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    padding: 6,
    marginBottom: 24
  },
  tabButton: {
    flex: 1,
    borderRadius: 30,
    paddingVertical: 12,
    alignItems: "center"
  },
  tabButtonActive: {
    backgroundColor: KIDS_COLORS.primary
  },
  tabButtonText: {
    fontSize: 15,
    fontWeight: "900",
    color: KIDS_COLORS.textMuted
  },
  tabButtonTextActive: {
    color: "#fff"
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: KIDS_COLORS.text,
    marginBottom: 16
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: "center"
  },
  emptyCard: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: KIDS_COLORS.border
  },
  emptyText: {
    color: KIDS_COLORS.textMuted,
    fontSize: 16,
    textAlign: "center",
    fontWeight: "700"
  },
  badgeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 16
  },
  
  // Custom Lesson List cards to match design exactly
  lessonListContainer: {
     gap: 16
  },
  lessonItemCard: {
     backgroundColor: "#FFFFFF",
     borderRadius: 24,
     padding: 20,
     shadowColor: "#000",
     shadowOffset: { width: 0, height: 6 },
     shadowOpacity: 0.1,
     shadowRadius: 10,
     elevation: 4
  },
  lessonItemHeader: {
     flexDirection: "row",
     justifyContent: "space-between",
     alignItems: "flex-start",
     marginBottom: 16
  },
  lessonItemTitle: {
     flex: 1,
     fontSize: 19,
     fontWeight: "900",
     color: KIDS_COLORS.text,
     marginRight: 10
  },
  starsContainer: {
     flexDirection: "row",
     gap: 2
  },
  starIcon: {
     fontSize: 16
  },
  lessonContentRow: {
     flexDirection: "row",
     alignItems: "center",
     justifyContent: "space-between",
     gap: 12
  },
  lessonTextBlock: {
     flex: 1,
     gap: 6
  },
  lessonInfoPrimary: {
     fontSize: 13,
     color: KIDS_COLORS.textMuted,
     fontWeight: "600"
  },
  lessonInfoMeta: {
     fontSize: 12,
     color: KIDS_COLORS.textMuted,
     fontWeight: "700"
  },
  lessonArrowButton: {
     width: 36,
     height: 36,
     borderRadius: 18,
     alignItems: "center",
     justifyContent: "center"
  },
  lessonArrowIcon: {
     marginLeft: 1
  }
});
