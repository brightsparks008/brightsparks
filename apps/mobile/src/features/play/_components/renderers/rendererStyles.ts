import { StyleSheet } from "react-native";
import { KIDS_COLORS } from "../../../../theme/colors";

export function isCompactPlayLayout(windowWidth: number) {
  return windowWidth < 760;
}

export const rendererStyles = StyleSheet.create({
  mainRow: {
    flex: 1,
    flexDirection: "row",
    padding: 16,
    gap: 16
  },
  imageSide: {
    flex: 1
  },
  imageCard: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 24,
    padding: 16,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.6)",
    shadowColor: "rgba(0,0,0,0.15)",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 8
  },
  questionLabel: {
    fontSize: 11,
    color: KIDS_COLORS.primary,
    fontWeight: "800",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 1
  },
  questionText: {
    fontSize: 18,
    fontWeight: "900",
    color: KIDS_COLORS.textPrimary,
    marginBottom: 12
  },
  image: {
    borderRadius: 16,
    width: "100%",
    minHeight: 160
  },
  choicesSide: {
    flex: 1
  },
  choicesContent: {
    gap: 10,
    paddingBottom: 8
  },
  choicesGrid: {
    gap: 10
  },
  choiceButton: {
    minHeight: 52,
    backgroundColor: "rgba(255,255,255,0.98)",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 3,
    borderColor: "rgba(30,41,59,0.12)",
    justifyContent: "center",
    shadowColor: "rgba(0,0,0,0.08)",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3
  },
  choiceSelected: {
    backgroundColor: KIDS_COLORS.primary,
    borderColor: KIDS_COLORS.primaryDark
  },
  choiceCorrect: {
    backgroundColor: "rgba(34,197,94,0.18)",
    borderColor: KIDS_COLORS.greenVibrant
  },
  choiceWrong: {
    backgroundColor: "rgba(239,68,68,0.14)",
    borderColor: KIDS_COLORS.red
  },
  choiceText: {
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 22,
    color: KIDS_COLORS.textPrimary,
    textAlign: "center"
  },
  choiceTextSelected: {
    color: KIDS_COLORS.textOnPrimary
  },
  choiceTextCorrect: {
    color: "#166534"
  },
  choiceTextWrong: {
    color: "#991B1B"
  },
  navDisabled: {
    opacity: 0.4
  }
});

export const typeStyles = StyleSheet.create({
  cardGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
    justifyContent: "center"
  },
  memoryCard: {
    borderRadius: 22,
    backgroundColor: KIDS_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.35)",
    shadowColor: KIDS_COLORS.primaryDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6
  },
  memoryCardFlipped: {
    backgroundColor: "rgba(255,255,255,0.95)"
  },
  memoryCardMatched: {
    backgroundColor: KIDS_COLORS.mint,
    shadowColor: KIDS_COLORS.mintDark,
    opacity: 1
  },
  memoryCardImage: {
    width: "100%",
    height: "100%",
    borderRadius: 14
  },
  memoryCardText: {
    fontWeight: "900",
    color: KIDS_COLORS.textOnPrimary,
    textAlign: "center",
    paddingHorizontal: 6
  },
  memoryCardTextFlipped: {
    color: KIDS_COLORS.textPrimary
  },
  memoryStatusText: {
    marginTop: -4,
    marginBottom: 8,
    fontSize: 14,
    fontWeight: "700",
    color: "rgba(255,255,255,0.7)"
  },
  sequenceRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
    justifyContent: "center",
    flexWrap: "wrap"
  },
  sequenceItem: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.85)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: KIDS_COLORS.primaryLight
  },
  sequenceMissing: {
    borderColor: KIDS_COLORS.gold,
    borderStyle: "dashed"
  },
  sequenceItemText: {
    fontSize: 20,
    fontWeight: "900",
    color: KIDS_COLORS.textPrimary
  },
  matchingColumns: {
    flexDirection: "row",
    gap: 24,
    marginTop: 16
  },
  matchingColumn: {
    flex: 1,
    gap: 10
  },
  matchingItem: {
    backgroundColor: "rgba(255,255,255,0.85)",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 3,
    borderColor: "rgba(124,58,237,0.2)",
    alignItems: "center"
  },
  matchingItemActive: {
    borderColor: KIDS_COLORS.primary,
    backgroundColor: "rgba(124,58,237,0.15)"
  },
  matchingItemMatched: {
    borderColor: KIDS_COLORS.greenVibrant,
    backgroundColor: "rgba(34,197,94,0.15)"
  },
  matchingItemReveal: {
    borderColor: KIDS_COLORS.greenVibrant,
    backgroundColor: "rgba(34,197,94,0.15)"
  },
  matchingItemIncorrect: {
    borderColor: KIDS_COLORS.red,
    backgroundColor: "rgba(239,68,68,0.14)"
  },
  matchingItemText: {
    fontSize: 15,
    fontWeight: "800",
    color: KIDS_COLORS.textPrimary
  },
  matchingActionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14
  },
  matchingClearButton: {
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  matchingClearText: {
    fontSize: 14,
    fontWeight: "800",
    color: KIDS_COLORS.textOnDark
  },
  matchingCheckButton: {
    borderRadius: 14,
    backgroundColor: KIDS_COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    shadowColor: KIDS_COLORS.primaryDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 4
  },
  matchingCheckText: {
    fontSize: 14,
    fontWeight: "900",
    color: KIDS_COLORS.textOnPrimary
  },
  scrambledWord: {
    fontSize: 36,
    fontWeight: "900",
    color: KIDS_COLORS.gold,
    letterSpacing: 6,
    marginVertical: 20,
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4
  },
  hintText: {
    fontSize: 14,
    color: "rgba(255,255,255,0.7)",
    fontWeight: "600",
    marginBottom: 16
  },
  scrambleAnswerRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
    justifyContent: "center",
    marginBottom: 12
  },
  scrambleAnswerSlot: {
    width: 46,
    height: 46,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 14,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.5)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "rgba(0,0,0,0.1)",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3
  },
  scrambleAnswerSlotFilled: {
    borderColor: KIDS_COLORS.primary,
    backgroundColor: "rgba(124,58,237,0.1)"
  },
  scrambleAnswerSlotCorrect: {
    borderColor: KIDS_COLORS.greenVibrant,
    backgroundColor: "rgba(34,197,94,0.16)"
  },
  scrambleAnswerSlotWrong: {
    borderColor: KIDS_COLORS.red,
    backgroundColor: "rgba(239,68,68,0.14)"
  },
  scrambleAnswerSlotText: {
    fontSize: 20,
    fontWeight: "800",
    color: KIDS_COLORS.textPrimary
  },
  scrambleLetterGrid: {
    width: "100%",
    maxWidth: 520,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "center"
  },
  scrambleLetterCard: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: KIDS_COLORS.primary,
    backgroundColor: "rgba(255,255,255,0.95)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: KIDS_COLORS.primaryDark,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4
  },
  scrambleLetterCardUsed: {
    opacity: 0.15
  },
  scrambleLetterText: {
    fontSize: 20,
    fontWeight: "800",
    color: KIDS_COLORS.primary
  },
  scrambleActionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 16,
    justifyContent: "center"
  },
  scrambleActionButton: {
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: KIDS_COLORS.primary,
    backgroundColor: "rgba(249,115,22,0.12)",
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  scrambleActionText: {
    fontSize: 14,
    fontWeight: "800",
    color: KIDS_COLORS.primaryDark
  },
  scrambleCheckButton: {
    borderRadius: 14,
    backgroundColor: KIDS_COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    shadowColor: KIDS_COLORS.primaryDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 4
  },
  scrambleCheckText: {
    fontSize: 14,
    fontWeight: "900",
    color: KIDS_COLORS.textOnPrimary
  },
  correctText: {
    fontSize: 18,
    fontWeight: "900",
    color: KIDS_COLORS.greenVibrant,
    marginTop: 12
  },
  incorrectText: {
    fontSize: 14,
    fontWeight: "700",
    color: KIDS_COLORS.red,
    marginTop: 8
  },
  wordListRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6
  },
  wordChipWrap: {
    alignSelf: "flex-start"
  },
  wordChip: {
    fontSize: 14,
    fontWeight: "800",
    color: KIDS_COLORS.textOnDark,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.25)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4
  },
  wordChipFound: {
    color: KIDS_COLORS.greenVibrant,
    textDecorationLine: "line-through",
    borderColor: KIDS_COLORS.greenVibrant,
    backgroundColor: "rgba(34,197,94,0.15)"
  },
  gridContainer: {
    marginTop: 12,
    alignItems: "center"
  },
  gridTouchLayer: {
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: 12,
    overflow: "hidden"
  },
  gridRow: {
    flexDirection: "row"
  },
  gridCell: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(124,58,237,0.15)",
    backgroundColor: "rgba(255,255,255,0.85)"
  },
  gridCellActive: {
    backgroundColor: "rgba(124,58,237,0.25)",
    borderColor: KIDS_COLORS.primary
  },
  gridCellFound: {
    backgroundColor: "rgba(34,197,94,0.25)",
    borderColor: KIDS_COLORS.greenVibrant
  },
  gridCellInvalid: {
    backgroundColor: "rgba(239,68,68,0.25)",
    borderColor: KIDS_COLORS.red
  },
  gridCellText: {
    fontSize: 14,
    fontWeight: "800",
    color: KIDS_COLORS.textPrimary
  },
  gridCellTextFound: {
    color: "#1f6f3f"
  },
  w2pSuccessText: {
    marginTop: 8,
    marginBottom: 12,
    textAlign: "center",
    fontSize: 24,
    fontWeight: "900",
    color: KIDS_COLORS.greenVibrant
  },
  w2pInstructionText: {
    fontSize: 22,
    fontWeight: "900",
    color: KIDS_COLORS.textPrimary,
    marginBottom: 8,
    textAlign: "center",
    textShadowColor: "rgba(255,255,255,0.6)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1
  },
  w2pBoard: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12
  },
  w2pLeftColumn: {
    flex: 1
  },
  w2pRightColumn: {
    flex: 1
  },
  w2pColumnTitle: {
    textAlign: "center",
    marginBottom: 10,
    fontSize: 13,
    fontWeight: "900",
    color: KIDS_COLORS.gold,
    letterSpacing: 1,
    textTransform: "uppercase"
  },
  w2pColumnList: {
    gap: 10,
    alignItems: "center"
  },
  w2pTarget: {
    width: 150,
    height: 110,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: 20,
    borderWidth: 3,
    borderColor: KIDS_COLORS.primaryLight,
    overflow: "hidden"
  },
  w2pTargetMatched: {
    borderColor: KIDS_COLORS.greenVibrant
  },
  w2pTargetIncorrect: {
    backgroundColor: "rgba(239,68,68,0.15)",
    borderColor: KIDS_COLORS.red
  },
  w2pTargetReveal: {
    borderColor: KIDS_COLORS.greenVibrant
  },
  w2pTargetImage: {
    width: "100%",
    height: "100%"
  },
  w2pTargetSuccessTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(34,197,94,0.2)"
  },
  w2pDroppedWordOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.5)"
  },
  w2pDroppedWordText: {
    fontSize: 20,
    fontWeight: "900",
    color: KIDS_COLORS.textPrimary,
    textAlign: "center",
    paddingHorizontal: 10
  },
  w2pWordCard: {
    width: 150,
    height: 110,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: 20,
    borderWidth: 3,
    borderColor: KIDS_COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12
  },
  w2pDraggableCard: {
    shadowColor: "rgba(0,0,0,0.2)",
    shadowOpacity: 1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 }
  },
  w2pLockedCard: {
    borderColor: KIDS_COLORS.greenVibrant
  },
  w2pUsedWordCard: {
    opacity: 0.16
  },
  w2pWordCardText: {
    fontSize: 18,
    fontWeight: "900",
    color: KIDS_COLORS.primary,
    textAlign: "center"
  },
  emojiRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center",
    marginVertical: 20
  },
  emojiItem: {
    fontSize: 40
  },
  counterImage: {
    width: 50,
    height: 50
  },
  counterChoices: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
    flexWrap: "wrap",
    justifyContent: "center"
  },
  counterButton: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: KIDS_COLORS.primaryLight,
    shadowColor: "rgba(0,0,0,0.1)",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 2
  },
  counterButtonText: {
    fontSize: 24,
    fontWeight: "900",
    color: KIDS_COLORS.primary
  }
});
