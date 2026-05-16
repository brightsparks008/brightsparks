import { Image as RNImage } from "react-native";
import { Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import type { EvaluationRendererProps, ImageArithmeticData } from "../../_lib/types";
import { isCompactPlayLayout, rendererStyles } from "./rendererStyles";

const OPERATION_SYMBOLS: Record<ImageArithmeticData["operation"], string> = {
  add: "+",
  subtract: "-",
  multiply: "×",
  divide: "÷",
  "greater-than": ">",
  "less-than": "<"
};

export function ImageArithmeticRenderer({
  puzzle,
  isLocked,
  feedbackState,
  responseKey,
  onQuestionCorrect,
  onQuestionWrong
}: EvaluationRendererProps<ImageArithmeticData, "image-arithmetic">) {
  const data = puzzle.data;
  const { width } = useWindowDimensions();
  const isCompact = isCompactPlayLayout(width);
  const isEmojiVisual =
    !data.image.startsWith("http://") && !data.image.startsWith("https://");

  const leftItems = Array.from({ length: Math.max(1, data.leftCount) });
  const rightItems = Array.from({ length: Math.max(1, data.rightCount) });

  return (
    <View
      style={[
        rendererStyles.mainRow,
        {
          flexDirection: isCompact ? "column" : "row"
        }
      ]}
    >
      <View style={isCompact ? { width: "100%" } : rendererStyles.imageSide}>
        <View style={rendererStyles.imageCard}>
          <Text style={rendererStyles.questionLabel}>IMAGE ARITHMETIC</Text>
          <Text style={rendererStyles.questionText}>{data.instruction ?? "Solve this puzzle."}</Text>

          <View style={{ gap: 12 }}>
            <VisualGroup items={leftItems} visual={data.image} isEmojiVisual={isEmojiVisual} />
            <Text style={{ textAlign: "center", fontSize: 28, fontWeight: "900", color: "#334155" }}>
              {OPERATION_SYMBOLS[data.operation]}
            </Text>
            <VisualGroup items={rightItems} visual={data.image} isEmojiVisual={isEmojiVisual} />
          </View>
        </View>
      </View>

      <ScrollView
        style={rendererStyles.choicesSide}
        contentContainerStyle={rendererStyles.choicesContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={rendererStyles.choicesGrid}>
          {data.choices.map((choice) => {
            const isSelected = responseKey === choice.id;
            const shouldRevealCorrect = isLocked && feedbackState === "correct" && choice.isCorrect;
            const shouldRevealWrong = isLocked && feedbackState === "wrong" && isSelected && !choice.isCorrect;

            return (
              <Pressable
                key={choice.id}
                onPress={() => {
                  if (isLocked) {
                    return;
                  }
                  if (choice.isCorrect) {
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
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

function VisualGroup({
  items,
  visual,
  isEmojiVisual
}: {
  items: unknown[];
  visual: string;
  isEmojiVisual: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
        justifyContent: "center",
        minHeight: 72,
        padding: 8,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: "rgba(30,41,59,0.1)",
        backgroundColor: "rgba(255,255,255,0.9)"
      }}
    >
      {items.map((_, index) => (
        <View
          key={index}
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(248,250,252,1)"
          }}
        >
          {isEmojiVisual ? (
            <Text style={{ fontSize: 24 }}>{visual || "*"}</Text>
          ) : (
            <RNImage
              source={{ uri: visual }}
              accessibilityLabel={`Arithmetic visual ${index + 1}`}
              style={{ width: 32, height: 32 }}
              resizeMode="contain"
            />
          )}
        </View>
      ))}
    </View>
  );
}
