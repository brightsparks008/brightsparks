import { StyleSheet } from "react-native";
import { KIDS_COLORS } from "../../../theme/colors";

/** Returns true for phones with limited vertical real-estate */
export function isSmallScreen(screenHeight: number) {
  return screenHeight < 700;
}

/**
 * Factory that produces screen-height-aware styles for the play screen.
 * Pass `useWindowDimensions().height` so that small phones automatically
 * get tighter nav buttons and a larger puzzle area.
 */
export function makePlayScreenStyles(screenHeight: number) {
  const small = isSmallScreen(screenHeight);

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: KIDS_COLORS.bgSkyLight
    },
    centered: {
      flex: 1,
      backgroundColor: KIDS_COLORS.bgSkyLight,
      justifyContent: "center",
      alignItems: "center"
    },
    message: {
      color: KIDS_COLORS.textOnDark,
      fontSize: 15,
      fontWeight: "500"
    },
    topBar: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: small ? 4 : 6,
      gap: 10,
      backgroundColor: "rgba(0,0,0,0.18)"
    },
    exitButton: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: KIDS_COLORS.coral,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 3,
      borderColor: "rgba(255,255,255,0.35)",
      shadowColor: KIDS_COLORS.coralDark,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 4
    },
    exitText: {
      fontSize: 12,
      fontWeight: "900",
      color: KIDS_COLORS.textOnPrimary
    },
    topBarCenter: {
      flex: 1
    },
    topBarStatus: {
      alignItems: "flex-end",
      gap: 5
    },
    topBarTitle: {
      fontSize: small ? 19 : 22,
      fontWeight: "800",
      color: KIDS_COLORS.textOnDark,
      lineHeight: small ? 23 : 26
    },
    topBarSub: {
      fontSize: small ? 15 : 17,
      color: "#FFFFFF",
      fontWeight: "900",
      marginTop: 2
    },
    questionCounter: {
      fontSize: small ? 12 : 13,
      fontWeight: "800",
      color: KIDS_COLORS.gold,
      backgroundColor: "rgba(0,0,0,0.3)",
      paddingHorizontal: 10,
      paddingVertical: small ? 2 : 4,
      borderRadius: 24,
      overflow: "hidden",
      borderWidth: 2.5,
      borderColor: KIDS_COLORS.gold
    },
    livesRow: {
      flexDirection: "row",
      gap: 5
    },
    lifeBadge: {
      width: small ? 20 : 22,
      height: small ? 20 : 22,
      borderRadius: small ? 10 : 11,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 2
    },
    lifeBadgeFilled: {
      backgroundColor: "rgba(255,255,255,0.96)",
      borderColor: "#FCA5A5"
    },
    lifeBadgeEmpty: {
      backgroundColor: "rgba(255,255,255,0.18)",
      borderColor: "rgba(255,255,255,0.35)"
    },
    lifeIcon: {
      fontSize: small ? 10 : 12,
      fontWeight: "900",
      color: KIDS_COLORS.coralDark
    },
    puzzleShell: {
      flex: 1,
      marginHorizontal: small ? 8 : 12,
      marginTop: small ? 6 : 12,
      marginBottom: small ? 6 : 10,
      borderRadius: 24,
      overflow: "hidden",
      backgroundColor: "rgba(255,255,255,0.08)",
      borderWidth: 3,
      borderColor: "rgba(255,255,255,0.16)"
    },
    feedbackShellCorrect: {
      borderColor: "rgba(34,197,94,0.75)"
    },
    feedbackShellWrong: {
      borderColor: "rgba(239,68,68,0.75)"
    },
    feedbackFlash: {
      ...StyleSheet.absoluteFillObject,
      zIndex: 1
    },
    feedbackFlashCorrect: {
      backgroundColor: "rgba(16,185,129,0.42)"
    },
    feedbackFlashWrong: {
      backgroundColor: "rgba(239,68,68,0.38)"
    },
    feedbackBadge: {
      position: "absolute",
      top: 10,
      right: 12,
      zIndex: 2,
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 999,
      overflow: "hidden",
      borderWidth: 2
    },
    feedbackBadgeCorrect: {
      backgroundColor: "#DCFCE7",
      borderColor: "#22C55E"
    },
    feedbackBadgeWrong: {
      backgroundColor: "#FEE2E2",
      borderColor: "#EF4444"
    },
    feedbackBadgeGlow: {
      ...StyleSheet.absoluteFillObject
    },
    feedbackBadgeGlowCorrect: {
      backgroundColor: "rgba(34,197,94,0.32)"
    },
    feedbackBadgeGlowWrong: {
      backgroundColor: "rgba(239,68,68,0.28)"
    },
    feedbackBadgeText: {
      fontSize: 13,
      fontWeight: "900",
      color: KIDS_COLORS.textPrimary
    },
    bottomNav: {
      flexDirection: "row",
      gap: small ? 8 : 10,
      paddingHorizontal: small ? 12 : 16,
      paddingBottom: small ? 8 : 14,
      paddingTop: small ? 2 : 4,
      alignItems: "center",
      justifyContent: "flex-end"
    },
    errorBar: {
      paddingHorizontal: 16,
      paddingBottom: 8
    },
    error: {
      color: KIDS_COLORS.red,
      fontSize: 13,
      fontWeight: "700",
      backgroundColor: "rgba(239,68,68,0.15)",
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 6,
      overflow: "hidden"
    },
    navButton: {
      borderRadius: 14,
      paddingVertical: small ? 8 : 10,
      paddingHorizontal: small ? 14 : 18,
      alignItems: "center",
      backgroundColor: "rgba(255,255,255,0.2)",
      borderWidth: 2,
      borderColor: "rgba(255,255,255,0.3)",
      shadowColor: "rgba(0,0,0,0.10)",
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 2
    },
    navDisabled: {
      opacity: 0.3
    },
    navText: {
      fontSize: small ? 12 : 13,
      fontWeight: "700",
      color: KIDS_COLORS.textOnDark
    },
    nextButton: {
      borderRadius: 14,
      paddingVertical: small ? 8 : 10,
      paddingHorizontal: small ? 24 : 32,
      alignItems: "center",
      backgroundColor: KIDS_COLORS.primary,
      shadowColor: KIDS_COLORS.primaryDark,
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 6
    },
    nextText: {
      fontSize: small ? 13 : 14,
      fontWeight: "800",
      color: KIDS_COLORS.textOnPrimary
    },
    playHeader: {
      backgroundColor: "rgba(255,255,255,0.95)",
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
      paddingTop: small ? 44 : 52,
      paddingHorizontal: 16,
      paddingBottom: 12,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 12,
      elevation: 6
    },
    progressRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 10
    },
    progressTrackWrap: {
      flex: 1,
      height: 52
    },
    progressTrack: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 22,
      height: 8,
      backgroundColor: "rgba(0,0,0,0.1)",
      borderRadius: 4,
      overflow: "hidden"
    },
    progressFill: {
      height: "100%",
      backgroundColor: KIDS_COLORS.primary,
      borderRadius: 4
    },
    checkpoint: {
      position: "absolute",
      top: 0,
      bottom: 0,
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 2,
      transform: [{ translateX: -12 }]
    },
    checkpointIcon: {
      fontSize: small ? 14 : 16,
      lineHeight: small ? 16 : 18
    },
    checkpointPct: {
      fontSize: 9,
      color: KIDS_COLORS.textMuted,
      fontWeight: "700"
    },
    scoreTag: {
      backgroundColor: "rgba(0,0,0,0.1)",
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 20,
      minWidth: 44,
      alignItems: "center",
      justifyContent: "center"
    },
    scoreTagText: {
      fontSize: 13,
      fontWeight: "800",
      color: KIDS_COLORS.text
    },
    playNavRow: {
      flexDirection: "row",
      alignItems: "center"
    },
    playBackBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: "rgba(0,0,0,0.07)",
      alignItems: "center",
      justifyContent: "center"
    },
    playBackText: {
      fontSize: 24,
      fontWeight: "900",
      color: KIDS_COLORS.text,
      lineHeight: 30
    },
    playNavTitle: {
      flex: 1,
      textAlign: "center",
      fontSize: small ? 14 : 15,
      fontWeight: "800",
      color: KIDS_COLORS.text,
      paddingHorizontal: 4
    },
    navSpacer: {
      width: 36
    },
    mascot: {
      position: "absolute",
      bottom: small ? 48 : 64,
      left: -10,
      width: small ? 90 : 110,
      height: small ? 90 : 110
    }
  });
}

// Convenience alias for code that doesn't need responsive sizing
export const playScreenStyles = makePlayScreenStyles(800);
