import {
  mobileContentListTopicsForStudent,
  studentsGetCurrentStudentProfile,
  studentsUpsertCurrentStudentProfile
} from "@repo/convex/functions";
import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Animated,
  useWindowDimensions,
  Image
} from "react-native";
import { GRADE_FILTER_LEVELS, type GradeLevel } from "../../src/constants/grades";
import { SUBJECT_LABELS, type Subject } from "../../src/constants/subjects";
import { KIDS_COLORS, SUBJECT_COLORS } from "../../src/theme/colors";
import { GameBackground } from "../../src/features/shared/GameBackground";
import { BackButton } from "../../src/features/shared/BackButton";
import { CurvedHeader } from "../../src/features/shared/CurvedHeader";
import { Ionicons } from "@expo/vector-icons";

export default function TopicsScreen() {
  const params = useLocalSearchParams<{ subject?: string }>();
  const subject = params.subject as Subject | undefined;

  const { isAuthenticated } = useConvexAuth();
  const profile = useQuery(studentsGetCurrentStudentProfile, isAuthenticated ? {} : "skip");
  const upsertProfile = useMutation(studentsUpsertCurrentStudentProfile);
  const topics = useQuery(
    mobileContentListTopicsForStudent,
    isAuthenticated && subject ? { subject: subject as any } : "skip"
  );
  const { width } = useWindowDimensions();
  const isLandscape = width > 768;

  const [pendingGrade, setPendingGrade] = useState<GradeLevel | null>(null);
  const [isGradeSwitchLoading, setIsGradeSwitchLoading] = useState(false);
  const hasSeenSwitchQueryReset = useRef(false);
  const activeGrade = profile?.gradeLevel as GradeLevel | undefined;
  const savedDisplayName = profile?.displayName?.trim() ?? "";

  async function handleGradeSwitch(gradeLevel: GradeLevel) {
    if (!activeGrade || activeGrade === gradeLevel || pendingGrade) return;
    setPendingGrade(gradeLevel);
    setIsGradeSwitchLoading(true);
    hasSeenSwitchQueryReset.current = false;
    try {
      await upsertProfile({
        gradeLevel,
        ...(savedDisplayName
          ? { displayName: savedDisplayName }
          : {
              clearDisplayName: true
            })
      });
    } finally {
      setPendingGrade(null);
    }
  }

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const skeletonPulse = useRef(new Animated.Value(0.45)).current;
  const skeletonShimmerX = useRef(new Animated.Value(-180)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true
      })
    ]).start();
  }, [fadeAnim, slideAnim]);

  useEffect(() => {
    if (!isGradeSwitchLoading) {
      skeletonPulse.setValue(0.45);
      skeletonShimmerX.setValue(-180);
      return;
    }

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(skeletonPulse, {
          toValue: 0.95,
          duration: 650,
          useNativeDriver: true
        }),
        Animated.timing(skeletonPulse, {
          toValue: 0.45,
          duration: 650,
          useNativeDriver: true
        })
      ])
    );

    const shimmer = Animated.loop(
      Animated.timing(skeletonShimmerX, {
        toValue: 460,
        duration: 1050,
        useNativeDriver: true
      })
    );

    pulse.start();
    shimmer.start();

    return () => {
      pulse.stop();
      shimmer.stop();
    };
  }, [isGradeSwitchLoading, skeletonPulse, skeletonShimmerX]);

  useEffect(() => {
    if (!isGradeSwitchLoading) {
      return;
    }

    if (topics === undefined) {
      hasSeenSwitchQueryReset.current = true;
      return;
    }

    if (hasSeenSwitchQueryReset.current || pendingGrade === null) {
      setIsGradeSwitchLoading(false);
      hasSeenSwitchQueryReset.current = false;
    }
  }, [isGradeSwitchLoading, pendingGrade, topics]);

  if (!subject) {
    return (
      <GameBackground theme="cream">
        <View style={styles.centered}>
          <BackButton />
          <Text style={[styles.emptyText, { marginTop: 16 }]}>Select a subject from Home.</Text>
        </View>
      </GameBackground>
    );
  }

  const subjectColor = SUBJECT_COLORS[subject] ?? KIDS_COLORS.primary;
  const isInitialLoading = topics === undefined && !isGradeSwitchLoading;
  const shouldShowSkeleton = isGradeSwitchLoading;
  const skeletonCount = isLandscape ? 4 : 3;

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
              onPress={() => {
                if(router.canGoBack()) {
                   router.back();
                } else {
                   router.replace("/(app)/home")
                }
              }}
            />
          </View>

          <Animated.View
            style={[
              styles.headerContent,
              isLandscape && styles.maxWidthContainer,
              { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
            ]}
          >
            <View style={styles.subjectInlineRow}>
                <Text style={styles.headerIcon}>{subject === "MATH" ? "🔢" : subject === "VALUES" ? "💖" : subject === "SCIENCE" ? "🔬" : "📖"}</Text>
                <Text style={styles.headerTitle}>{SUBJECT_LABELS[subject] ?? subject}</Text>
            </View>
          </Animated.View>
        </CurvedHeader>

        <View style={[styles.mainContent, isLandscape && styles.maxWidthContainer]}>
          {/* Grade filter */}
          <View style={styles.gradeSection}>
            <Text style={styles.sectionTitle}>Pick your adventure!</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.gradeScroll}
            >
              {GRADE_FILTER_LEVELS.map((grade) => {
                const isActive = grade === activeGrade;
                return (
                  <Pressable
                    key={grade}
                    onPress={() => void handleGradeSwitch(grade)}
                    disabled={!activeGrade || pendingGrade !== null}
                    style={[
                      styles.gradeChip,
                      isActive && { backgroundColor: subjectColor, borderColor: subjectColor }
                    ]}
                  >
                    <Text style={[styles.gradeChipText, isActive && styles.gradeChipTextActive]}>
                       {grade === "K" ? "Kinder" : `Grade ${grade}`}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {isInitialLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={subjectColor} />
            </View>
          ) : shouldShowSkeleton ? (
            <View style={[styles.lessonList, isLandscape && styles.lessonListLandscape]}>
              {Array.from({ length: skeletonCount }).map((_, index) => (
                <View key={`topic-skeleton-${index}`} style={isLandscape ? { width: "48%" } : { width: "100%" }}>
                  <Animated.View style={[styles.skeletonCard, { opacity: skeletonPulse }]}>
                    <Animated.View
                      pointerEvents="none"
                      style={[styles.skeletonShimmer, { transform: [{ translateX: skeletonShimmerX }] }]}
                    />
                    <View style={styles.skeletonIcon} />
                    <View style={styles.skeletonInfo}>
                      <View style={styles.skeletonTitleLine} />
                      <View style={styles.skeletonStatsRow}>
                        <View style={styles.skeletonStatLineShort} />
                        <View style={styles.skeletonStatLine} />
                        <View style={styles.skeletonStatLineShort} />
                      </View>
                    </View>
                    <View style={styles.skeletonArrow} />
                  </Animated.View>
                </View>
              ))}
            </View>
          ) : topics?.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No lessons found for this grade.</Text>
            </View>
          ) : (
            <View style={[styles.lessonList, isLandscape && styles.lessonListLandscape]}>
              {(topics ?? []).map((topic) => {
                const lessonCount = topic.lessonCount ?? 0;
                const completedLessons = topic.completedLessons ?? 0;
                const puzzleSetCount = topic.puzzleSetCount ?? 0;
                const completedPuzzleSetCount = topic.completedPuzzleSetCount ?? 0;

                return (
                  <View key={topic._id} style={isLandscape ? { width: "48%" } : { width: "100%" }}>
                    <Pressable
                        style={({pressed}) => [styles.topicCard, { opacity: pressed ? 0.9 : 1}]}
                        onPress={() =>
                            router.push({
                              pathname: "/(app)/topic/[id]",
                              params: { id: topic._id, subject, topicName: topic.name }
                            })
                        }
                    >
                        <View style={[styles.topicIconWrapper, { backgroundColor: subjectColor + "20" }]}>
                          {topic.icon && /^https?:\/\//i.test(topic.icon.trim()) ? (
                            <Image
                              source={{ uri: topic.icon }}
                              style={styles.topicIconImage}
                              resizeMode="cover"
                            />
                          ) : (
                            <Text style={styles.topicIcon}>{topic.icon || "➕"}</Text>
                          )}
                        </View>

                        <View style={styles.topicInfo}>
                           <Text style={styles.topicName}>{topic.name}</Text>
                           <View style={styles.topicStatsRow}>
                             <View style={styles.topicStatItem}>
                               <Ionicons name="book" size={14} color={KIDS_COLORS.blue} />
                               <Text style={styles.topicStatValue}>{lessonCount}</Text>
                             </View>
                             <View style={styles.topicStatDivider} />
                             <View style={styles.topicStatItem}>
                               <Ionicons name="checkmark-circle" size={14} color={KIDS_COLORS.greenVibrant} />
                               <Text style={styles.topicStatValue}>{completedLessons}</Text>
                             </View>
                             <View style={styles.topicStatDivider} />
                             <View style={styles.topicStatItem}>
                               <Ionicons name="extension-puzzle" size={14} color={KIDS_COLORS.purple} />
                               <Text style={styles.topicStatValue}>{puzzleSetCount}</Text>
                             </View>
                             <View style={styles.topicStatDivider} />
                             <View style={styles.topicStatItem}>
                               <Ionicons name="medal" size={14} color={KIDS_COLORS.gold} />
                               <Text style={styles.topicStatValue}>{completedPuzzleSetCount}</Text>
                             </View>
                           </View>
                        </View>
                        
                        <View style={styles.topicArrowButton}>
                           <Ionicons name="chevron-forward" size={24} color={KIDS_COLORS.textMuted} />
                        </View>
                    </Pressable>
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24
  },
  headerTop: {
    marginBottom: 8,
    alignItems: "flex-start"
  },
  headerContent: {
    alignItems: "flex-start",
    paddingBottom: 10
  },
  subjectInlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  headerIcon: {
    fontSize: 32
  },
  headerTitle: {
    fontSize: 40,
    fontWeight: "900",
    color: "#fff",
  },
  mainContent: {
    padding: 20,
    marginTop: -20
  },
  gradeSection: {
    marginBottom: 24
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: KIDS_COLORS.text,
    marginBottom: 16
  },
  gradeScroll: {
    gap: 8,
    paddingRight: 20
  },
  gradeChip: {
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: KIDS_COLORS.surface,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2
  },
  gradeChipText: {
    fontSize: 14,
    fontWeight: "800",
    color: KIDS_COLORS.textMuted
  },
  gradeChipTextActive: {
    color: "#fff"
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: "center"
  },
  skeletonCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 30,
    padding: 12,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: KIDS_COLORS.border,
    overflow: "hidden"
  },
  skeletonShimmer: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 140,
    backgroundColor: "#FFFFFF70"
  },
  skeletonIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
    backgroundColor: KIDS_COLORS.surface
  },
  skeletonInfo: {
    flex: 1,
    minWidth: 0
  },
  skeletonTitleLine: {
    height: 16,
    width: "62%",
    borderRadius: 8,
    backgroundColor: KIDS_COLORS.surface
  },
  skeletonStatsRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  skeletonStatLine: {
    height: 12,
    width: 70,
    borderRadius: 6,
    backgroundColor: KIDS_COLORS.surface
  },
  skeletonStatLineShort: {
    height: 12,
    width: 42,
    borderRadius: 6,
    backgroundColor: KIDS_COLORS.surface
  },
  skeletonArrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginLeft: 12,
    backgroundColor: KIDS_COLORS.surface
  },
  lessonList: {
    gap: 12
  },
  lessonListLandscape: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between"
  },
  
  // Custom Topic Card styles (matching round edges, icon, right arrow button)
  topicCard: {
     flexDirection: "row",
     alignItems: "center",
     backgroundColor: "#FFFFFF",
     borderRadius: 30,
     padding: 12,
     shadowColor: "#000",
     shadowOffset: { width: 0, height: 4 },
     shadowOpacity: 0.05,
     shadowRadius: 8,
     elevation: 2,
     marginBottom: 4,
  },
  topicIconWrapper: {
     width: 60,
     height: 60,
     borderRadius: 30,
     alignItems: "center",
     justifyContent: "center",
     marginRight: 16,
     overflow: "hidden"
  },
  topicIcon: {
     fontSize: 28
  },
  topicIconImage: {
     width: 40,
     height: 40,
     borderRadius: 12
  },
  topicInfo: {
     flex: 1,
     minWidth: 0
  },
  topicName: {
     fontSize: 18,
     fontWeight: "800",
     color: KIDS_COLORS.text
  },
  topicStatsRow: {
     marginTop: 8,
     flexDirection: "row",
     alignItems: "center"
  },
  topicStatItem: {
     flexDirection: "row",
     alignItems: "center",
     gap: 3,
     flexShrink: 1
  },
  topicStatValue: {
     fontSize: 13,
     fontWeight: "900",
     color: KIDS_COLORS.text
  },
  topicStatDivider: {
     width: 1,
     height: 12,
     backgroundColor: KIDS_COLORS.border,
     marginHorizontal: 6
  },
   topicArrowButton: {
      width: 32,
      height: 32,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: 4
   },
  
  emptyCard: {
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 16,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: KIDS_COLORS.border
  },
  emptyText: {
    color: KIDS_COLORS.textMuted,
    fontSize: 15,
    textAlign: "center",
    fontWeight: "600"
  }
});
