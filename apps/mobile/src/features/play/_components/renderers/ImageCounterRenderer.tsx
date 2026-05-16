import { Image as RNImage } from "react-native";
import { Pressable, Text, View } from "react-native";
import type { EvaluationRendererProps, ImageCounterData } from "../../_lib/types";
import { rendererStyles, typeStyles } from "./rendererStyles";

export function ImageCounterRenderer({
  puzzle,
  isLocked,
  feedbackState,
  responseKey,
  onQuestionCorrect,
  onQuestionWrong
}: EvaluationRendererProps<ImageCounterData, "image-counter">) {
  const data = puzzle.data;
  const isEmoji = !data.image?.startsWith("http");
  const candidateChoices = [...new Set([data.count - 1, data.count, data.count + 1, data.count + 2])]
    .filter((value) => value >= 0)
    .slice(0, 4);

  return (
    <View style={rendererStyles.mainRow}>
      <View style={{ flex: 1, padding: 16, alignItems: "center", justifyContent: "center" }}>
        <Text style={rendererStyles.questionLabel}>IMAGE COUNTER</Text>
        <Text style={rendererStyles.questionText}>{data.instruction ?? "How many are there?"}</Text>

        <View style={typeStyles.emojiRow}>
          {Array.from({ length: data.count }).map((_, idx) =>
            isEmoji ? (
              <Text key={idx} style={typeStyles.emojiItem}>
                {data.image}
              </Text>
            ) : (
              <RNImage
                key={idx}
                source={{ uri: data.image }}
                style={typeStyles.counterImage}
                resizeMode="contain"
              />
            )
          )}
        </View>

        <View style={typeStyles.counterChoices}>
          {candidateChoices.map((value) => {
            const choiceId = String(value);
            const isCorrectChoice = value === data.count;
            const isSelected = responseKey === choiceId;
            return (
              <Pressable
                key={value}
                onPress={() => {
                  if (isLocked) {
                    return;
                  }
                  if (isCorrectChoice) {
                    onQuestionCorrect({ responseKey: choiceId });
                  } else {
                    onQuestionWrong({ responseKey: choiceId });
                  }
                }}
                disabled={isLocked}
                style={[
                  typeStyles.counterButton,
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
                    typeStyles.counterButtonText,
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
                  {value}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
