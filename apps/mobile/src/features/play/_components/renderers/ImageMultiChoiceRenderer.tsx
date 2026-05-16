import { Image as RNImage } from "react-native";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import type { EvaluationRendererProps, ImageMultiChoiceData } from "../../_lib/types";
import { isCompactPlayLayout, rendererStyles } from "./rendererStyles";

export function ImageMultiChoiceRenderer({
  puzzle,
  isLocked,
  feedbackState,
  responseKey,
  onQuestionCorrect,
  onQuestionWrong
}: EvaluationRendererProps<ImageMultiChoiceData, "image-multichoice">) {
  const data = puzzle.data;
  const { width } = useWindowDimensions();
  const isCompact = isCompactPlayLayout(width);
  const isEmojiVisual =
    !data.imageUrl.startsWith("http://") && !data.imageUrl.startsWith("https://");

  return (
    <View
      style={[
        rendererStyles.mainRow,
        {
          flexDirection: isCompact ? "column" : "row"
        }
      ]}
    >
      {/* Image / question side */}
      <View style={isCompact ? { width: "100%" } : rendererStyles.imageSide}>
        <View style={rendererStyles.imageCard}>
          {data.label.trim().length > 0 ? (
            <Text style={rendererStyles.questionLabel}>{data.label}</Text>
          ) : null}
          <Text style={rendererStyles.questionText}>{data.question}</Text>
          {isEmojiVisual ? (
            <View
              style={[
                rendererStyles.image,
                {
                  aspectRatio: 4 / 3,
                  maxHeight: isCompact ? 160 : 240,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "rgba(255,255,255,0.8)",
                  borderWidth: 2,
                  borderColor: "rgba(30,41,59,0.08)"
                }
              ]}
            >
              <Text style={{ fontSize: isCompact ? 72 : 96 }}>{data.imageUrl}</Text>
            </View>
          ) : (
            <RNImage
              source={{ uri: data.imageUrl }}
              accessibilityLabel={data.label || "Puzzle prompt image"}
              style={[
                rendererStyles.image,
                {
                  aspectRatio: 4 / 3,
                  maxHeight: isCompact ? 160 : 240
                }
              ]}
              resizeMode="contain"
            />
          )}
        </View>
      </View>

      {/* Answer choices side */}
      <ScrollView
        style={rendererStyles.choicesSide}
        contentContainerStyle={rendererStyles.choicesContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={rendererStyles.choicesGrid}>
          {data.choices.map((choice) => {
            const isCorrectChoice = choice.id === data.correctChoiceId;
            const isSelected = responseKey === choice.id;
            const shouldRevealCorrect = isLocked && feedbackState === "correct" && isCorrectChoice;
            const shouldRevealWrong = isLocked && feedbackState === "wrong" && isSelected && !isCorrectChoice;

            return (
              <Pressable
                key={choice.id}
                onPress={() => {
                  if (isLocked) {
                    return;
                  }
                  if (choice.id === data.correctChoiceId) {
                    onQuestionCorrect({ responseKey: choice.id });
                  } else {
                    onQuestionWrong({ responseKey: choice.id });
                  }
                }}
                disabled={isLocked}
                style={[
                  rendererStyles.choiceButton,
                  !isLocked && isSelected && rendererStyles.choiceSelected,
                  shouldRevealCorrect && rendererStyles.choiceCorrect,
                  shouldRevealWrong && rendererStyles.choiceWrong
                ]}
              >
                <Text
                  style={[
                    rendererStyles.choiceText,
                    !isLocked && isSelected && rendererStyles.choiceTextSelected,
                    shouldRevealCorrect && rendererStyles.choiceTextCorrect,
                    shouldRevealWrong && rendererStyles.choiceTextWrong
                  ]}
                >
                  {choice.text}
                </Text>
                {shouldRevealWrong && feedbackState === "wrong" ? (
                  <Text style={[rendererStyles.questionLabel, { marginTop: 4, color: "#991B1B" }]}>
                    Your pick
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
