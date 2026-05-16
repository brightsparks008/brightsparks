import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Image,
  Animated
} from "react-native";
import { KIDS_COLORS } from "../../theme/colors";
import { Ionicons } from "@expo/vector-icons";

interface SubjectCardProps {
  name: string;
  description: string;
  icon: string;
  color: string;
  completed: number;
  total: number;
  stars: number;
  progressLabel?: string;
  footerNote?: string;
  onPress: () => void;
}

export function SubjectCard({
  name,
  description,
  icon,
  color,
  completed,
  total,
  stars,
  progressLabel,
  footerNote,
  onPress
}: SubjectCardProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(15)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 40,
        friction: 8,
        useNativeDriver: true
      })
    ]).start();
  }, [fadeAnim, slideAnim]);

  const progress = total > 0 ? (completed / total) * 100 : 0;

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.subjectCard,
          {
            borderColor: color + "33", // 20% opacity border
            opacity: pressed ? 0.9 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }]
          }
        ]}
      >
        <View style={[styles.iconBox, { backgroundColor: color }]}>
          <Text style={styles.iconText}>{icon}</Text>
        </View>

        <View style={styles.subjectInfo}>
          <View style={styles.headerRow}>
            <Text style={styles.subjectName}>{name}</Text>
            <View style={styles.starsRow}>
              {Array.from({ length: stars }).map((_, i) => (
                <Text key={i} style={styles.starIcon}>
                  ⭐
                </Text>
              ))}
            </View>
          </View>

          <View style={styles.progressLabelRow}>
            <Ionicons name="checkmark-circle" size={14} color={color} />
            <Text style={styles.subjectDesc}>
              {completed}/{total} items done
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${progress}%`, backgroundColor: color }]}
            />
          </View>
          {footerNote ? <Text style={styles.subjectFooter}>{footerNote}</Text> : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

export type LessonStatusBadge = "read_only" | "some_correct" | "all_correct" | "not_started";

interface LessonCardProps {
  title: string;
  stars: number;
  icon: string;
  color: string;
  state: "completed" | "available" | "locked";
  showIcon?: boolean;
  lessonStatus?: LessonStatusBadge;
  nudgeText?: string;
  onPress: () => void;
}

export function LessonCard({
  title,
  stars,
  icon,
  color,
  state,
  showIcon = true,
  lessonStatus,
  nudgeText,
  onPress
}: LessonCardProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true
      })
    ]).start();
  }, [fadeAnim, scaleAnim]);

  const isLocked = state === "locked";
  const opacity = isLocked ? 0.5 : 1;
  const bgColor = isLocked ? KIDS_COLORS.surfaceAlt : KIDS_COLORS.surface;
  const badge = resolveLessonBadge(lessonStatus);
  const hasImageIcon = isHttpUrl(icon);

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPress={onPress}
        disabled={isLocked}
        style={({ pressed }) => [
          styles.lessonCard,
          {
            backgroundColor: bgColor,
            opacity: isLocked ? 0.7 : pressed ? 0.9 : 1,
            transform: [{ scale: pressed && !isLocked ? 0.98 : 1 }]
          }
        ]}
      >
        {showIcon ? (
          <View
            style={[
              styles.lessonIconBox,
              { backgroundColor: hasImageIcon ? "transparent" : isLocked ? "#CBD5E1" : color }
            ]}
          >
            <LessonIcon icon={icon} />
          </View>
        ) : null}

        <View style={styles.lessonInfo}>
          <Text style={[styles.lessonTitle, { opacity }]}>{title}</Text>
          {badge ? (
            <View style={[styles.lessonBadge, { backgroundColor: badge.bgColor }]}>
              <Text style={[styles.lessonBadgeText, { color: badge.textColor }]}>
                {badge.label}
              </Text>
            </View>
          ) : null}
          {nudgeText ? <Text style={styles.nudgeText}>{nudgeText}</Text> : null}

          <View style={styles.lessonStats}>
            <View style={styles.starsRow}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Text
                  key={i}
                  style={[
                    styles.starIconSmall,
                    { color: i < stars ? KIDS_COLORS.accent : "#E2E8F0" }
                  ]}
                >
                  ⭐
                </Text>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.actionCircle}>
          {state === "completed" ? (
            <View style={[styles.stateCircle, { backgroundColor: KIDS_COLORS.primary }]}>
              <Text style={styles.checkIcon}>✓</Text>
            </View>
          ) : state === "locked" ? (
            <View style={[styles.stateCircle, { backgroundColor: "transparent" }]}>
              <Text style={styles.lockIcon}>🔒</Text>
            </View>
          ) : (
            <View
              style={[
                styles.stateCircle,
                {
                  backgroundColor: KIDS_COLORS.surface,
                  borderWidth: 2,
                  borderColor: KIDS_COLORS.border
                }
              ]}
            >
              <Text style={styles.arrowIcon}>{">"}</Text>
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

function LessonIcon({ icon }: { icon: string }) {
  const [hasError, setHasError] = React.useState(false);
  const shouldUseImage = !hasError && isHttpUrl(icon);

  if (shouldUseImage) {
    return (
      <Image
        source={{ uri: icon }}
        style={styles.lessonIconImage}
        resizeMode="cover"
        onError={() => setHasError(true)}
      />
    );
  }

  return <Text style={styles.lessonIconText}>{icon || "🎓"}</Text>;
}

function isHttpUrl(value: string) {
  return /^https?:\/\//i.test(value.trim());
}

function resolveLessonBadge(status?: LessonStatusBadge) {
  if (!status) {
    return null;
  }

  if (status === "all_correct") {
    return { label: "All Correct", bgColor: "#DCFCE7", textColor: "#166534" };
  }
  if (status === "some_correct") {
    return { label: "Some Correct", bgColor: "#FEF3C7", textColor: "#92400E" };
  }
  if (status === "read_only") {
    return { label: "Read", bgColor: "#DBEAFE", textColor: "#1E40AF" };
  }
  return { label: "Not Started", bgColor: "#E2E8F0", textColor: "#334155" };
}

const styles = StyleSheet.create({
  subjectCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: KIDS_COLORS.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 2,
    shadowColor: "#F97316",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.92
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4
  },
  iconText: {
    fontSize: 28
  },
  subjectInfo: {
    flex: 1,
    marginRight: 8
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  subjectName: {
    fontSize: 18,
    fontWeight: "800",
    color: KIDS_COLORS.text
  },
  starsRow: {
    flexDirection: "row"
  },
  starIcon: {
    fontSize: 12
  },
  starIconSmall: {
    fontSize: 14
  },
  progressLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
    marginBottom: 8
  },
  subjectDesc: {
    fontSize: 12,
    color: KIDS_COLORS.textMuted,
    fontWeight: "600"
  },
  subjectFooter: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "700",
    color: KIDS_COLORS.text
  },
  progressTrack: {
    height: 6,
    backgroundColor: KIDS_COLORS.border,
    borderRadius: 3,
    overflow: "hidden"
  },
  progressFill: {
    height: "100%",
    borderRadius: 3
  },
  chevron: {
    fontSize: 24,
    color: KIDS_COLORS.textMuted,
    fontWeight: "400"
  },

  lessonCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2
  },
  lessonIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16
  },
  lessonIconText: {
    fontSize: 24
  },
  lessonIconImage: {
    width: 36,
    height: 36,
    borderRadius: 10
  },
  lessonInfo: {
    flex: 1,
    gap: 4
  },
  lessonTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: KIDS_COLORS.text,
    marginBottom: 2
  },
  lessonBadge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  lessonBadgeText: {
    fontSize: 11,
    fontWeight: "800"
  },
  nudgeText: {
    fontSize: 12,
    color: KIDS_COLORS.textMuted,
    fontWeight: "600"
  },
  lessonStats: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4
  },
  actionCircle: {
    marginLeft: 12
  },
  stateCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center"
  },
  checkIcon: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800"
  },
  lockIcon: {
    fontSize: 16
  },
  arrowIcon: {
    color: KIDS_COLORS.textMuted,
    fontSize: 20,
    lineHeight: 22,
    marginLeft: 2
  }
});
