import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import type { EvaluationRendererProps, PatternPuzzleData } from "../../_lib/types";
import { isCompactPlayLayout, rendererStyles, typeStyles } from "./rendererStyles";

export function PatternPuzzleRenderer({
  puzzle,
  isLocked,
  feedbackState,
  responseKey,
  onQuestionCorrect,
  onQuestionWrong
}: EvaluationRendererProps<PatternPuzzleData, "pattern-puzzle">) {
  const data = puzzle.data;
  const { width } = useWindowDimensions();
  const isCompact = isCompactPlayLayout(width);

  return (
    <View
      style={[
        rendererStyles.mainRow,
        {
          flexDirection: isCompact ? "column" : "row"
        }
      ]}
    >
      <View style={{ flex: isCompact ? 0 : 1, padding: 16 }}>
        <Text style={rendererStyles.questionLabel}>PATTERN PUZZLE</Text>
        <Text style={rendererStyles.questionText}>What comes next in the pattern?</Text>
        <View style={typeStyles.sequenceRow}>
          {data.sequence.map((item, idx) => (
            <View
              key={idx}
              style={[typeStyles.sequenceItem, idx === data.missingIndex && typeStyles.sequenceMissing]}
            >
              <Text style={typeStyles.sequenceItemText}>{idx === data.missingIndex ? "?" : item}</Text>
            </View>
          ))}
        </View>
      </View>

      <ScrollView
        style={[rendererStyles.choicesSide, { maxHeight: isCompact ? 240 : undefined }]}
        contentContainerStyle={rendererStyles.choicesContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={rendererStyles.choicesGrid}>
          {data.choices.map((choice) => {
            const isCorrectChoice = choice === data.correctChoice;
            const isSelected = responseKey === choice;
            return (
              <Pressable
                key={choice}
                onPress={() => {
                  if (isLocked) {
                    return;
                  }
                  if (isCorrectChoice) {
                    onQuestionCorrect({ responseKey: choice });
                  } else {
                    onQuestionWrong({ responseKey: choice });
                  }
                }}
                disabled={isLocked}
                style={[
                  rendererStyles.choiceButton,
                  !isLocked && isSelected && rendererStyles.choiceSelected,
                  isLocked && feedbackState === "correct" && isCorrectChoice && rendererStyles.choiceCorrect,
                  isLocked &&
                    feedbackState === "wrong" &&
                    isSelected &&
                    !isCorrectChoice &&
                    rendererStyles.choiceWrong
                ]}
              >
                <Text
                  style={[
                    rendererStyles.choiceText,
                    !isLocked && isSelected && rendererStyles.choiceTextSelected,
                    isLocked &&
                      feedbackState === "correct" &&
                      isCorrectChoice &&
                      rendererStyles.choiceTextCorrect,
                    isLocked &&
                      feedbackState === "wrong" &&
                      isSelected &&
                      !isCorrectChoice &&
                      rendererStyles.choiceTextWrong
                  ]}
                >
                  {choice}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
