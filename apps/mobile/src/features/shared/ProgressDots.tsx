import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { KIDS_COLORS } from "../../theme/colors";
import { SIZES } from "../../theme/spacing";

interface ProgressDotsProps {
  total: number;
  current: number; // 0-indexed
  showFlag?: boolean;
}

export function ProgressDots({ total, current, showFlag = true }: ProgressDotsProps) {
  return (
    <View style={styles.container}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            i < current
              ? styles.dotCompleted
              : i === current
                ? styles.dotCurrent
                : styles.dotPending
          ]}
        >
          {i === current && <Text style={styles.dotCurrentInner}>●</Text>}
        </View>
      ))}
      {showFlag && <Text style={styles.flag}>🏁</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  dot: {
    width: SIZES.progressDotSize,
    height: SIZES.progressDotSize,
    borderRadius: SIZES.progressDotSize / 2,
    alignItems: "center",
    justifyContent: "center"
  },
  dotCompleted: {
    backgroundColor: KIDS_COLORS.progressDotFilled
  },
  dotCurrent: {
    backgroundColor: KIDS_COLORS.textOnPrimary,
    borderWidth: 2,
    borderColor: KIDS_COLORS.progressDotFilled
  },
  dotCurrentInner: {
    fontSize: 6,
    color: KIDS_COLORS.progressDotFilled
  },
  dotPending: {
    backgroundColor: KIDS_COLORS.progressDot
  },
  flag: {
    fontSize: 16,
    marginLeft: 2
  }
});
