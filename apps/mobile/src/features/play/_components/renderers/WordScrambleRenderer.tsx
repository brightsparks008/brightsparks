/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { EvaluationRendererProps, WordScrambleData } from "../../_lib/types";
import { rendererStyles, typeStyles } from "./rendererStyles";

export function WordScrambleRenderer({
  puzzle,
  isLocked,
  feedbackState,
  responseKey,
  onQuestionCorrect,
  onQuestionWrong
}: EvaluationRendererProps<WordScrambleData, "word-scramble">) {
  const data = puzzle.data;
  const [pickedIndexes, setPickedIndexes] = useState<number[]>([]);

  const normalizedAnswer = String(data.word ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");

  const scrambled = useMemo(() => {
    const letters = normalizedAnswer.split("");
    if (letters.length <= 1) {
      return normalizedAnswer;
    }

    const shifted = [...letters.slice(1), letters[0]!];
    const shiftedWord = shifted.join("");
    if (shiftedWord !== normalizedAnswer) {
      return shiftedWord;
    }

    return [...letters].reverse().join("");
  }, [normalizedAnswer]);

  useEffect(() => {
    setPickedIndexes([]);
  }, [puzzle._id]);

  const letters = useMemo(() => scrambled.split(""), [scrambled]);
  const draftGuess = useMemo(
    () => pickedIndexes.map((idx) => letters[idx] ?? "").join(""),
    [pickedIndexes, letters]
  );
  const displayGuess = isLocked ? (responseKey?.trim().toUpperCase() ?? draftGuess) : draftGuess;
  const canPickMore = pickedIndexes.length < normalizedAnswer.length;

  const toggleLetter = useCallback(
    (idx: number) => {
      if (isLocked) {
        return;
      }

      setPickedIndexes((prev) => {
        const alreadyPicked = prev.includes(idx);
        if (alreadyPicked) {
          return prev.filter((pickedIdx) => pickedIdx !== idx);
        }
        if (prev.length >= normalizedAnswer.length) {
          return prev;
        }
        return [...prev, idx];
      });
    },
    [isLocked, normalizedAnswer.length]
  );

  const removeLast = useCallback(() => {
    if (isLocked) {
      return;
    }
    setPickedIndexes((prev) => prev.slice(0, -1));
  }, [isLocked]);

  const removeAtPosition = useCallback(
    (position: number) => {
      if (isLocked) {
        return;
      }
      setPickedIndexes((prev) => {
        if (position < 0 || position >= prev.length) {
          return prev;
        }
        return prev.filter((_, idx) => idx !== position);
      });
    },
    [isLocked]
  );

  const clearGuess = useCallback(() => {
    if (isLocked) {
      return;
    }
    setPickedIndexes([]);
  }, [isLocked]);

  const checkGuess = useCallback(() => {
    if (isLocked) {
      return;
    }
    const guess = draftGuess.trim().toUpperCase();
    if (guess.length === 0) {
      return;
    }
    if (guess === normalizedAnswer) {
      onQuestionCorrect({ responseKey: guess });
      return;
    }
    onQuestionWrong({ responseKey: guess });
  }, [draftGuess, isLocked, normalizedAnswer, onQuestionCorrect, onQuestionWrong]);

  return (
    <View style={rendererStyles.mainRow}>
      <View style={{ flex: 1, padding: 16, alignItems: "center", justifyContent: "center" }}>
        <Text style={rendererStyles.questionLabel}>WORD SCRAMBLE</Text>
        <Text style={typeStyles.scrambledWord}>{scrambled.toUpperCase()}</Text>
        <Text style={typeStyles.hintText}>Hint: {data.hint}</Text>

        <View style={typeStyles.scrambleAnswerRow}>
          {Array.from({ length: normalizedAnswer.length }).map((_, idx) => {
            const letter = displayGuess[idx] ?? "";
            const canRemoveFromSlot = !isLocked && idx < pickedIndexes.length;
            return (
              <Pressable
                key={`answer-slot-${idx}`}
                onPress={() => removeAtPosition(idx)}
                disabled={!canRemoveFromSlot}
                style={[
                  typeStyles.scrambleAnswerSlot,
                  letter ? typeStyles.scrambleAnswerSlotFilled : null,
                  isLocked && feedbackState === "correct" && typeStyles.scrambleAnswerSlotCorrect,
                  isLocked && feedbackState === "wrong" && typeStyles.scrambleAnswerSlotWrong
                ]}
              >
                <Text style={typeStyles.scrambleAnswerSlotText}>{letter || "-"}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={typeStyles.scrambleLetterGrid}>
          {letters.map((letter, idx) => {
            const isUsed = pickedIndexes.includes(idx);
            return (
              <Pressable
                key={`letter-${idx}-${letter}`}
                onPress={() => toggleLetter(idx)}
                disabled={isLocked || (!isUsed && !canPickMore)}
                style={[typeStyles.scrambleLetterCard, isUsed ? typeStyles.scrambleLetterCardUsed : null]}
              >
                <Text style={typeStyles.scrambleLetterText}>{letter}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={typeStyles.scrambleActionsRow}>
          <Pressable
            onPress={removeLast}
            disabled={pickedIndexes.length === 0 || isLocked}
            style={[
              typeStyles.scrambleActionButton,
              (pickedIndexes.length === 0 || isLocked) && rendererStyles.navDisabled
            ]}
          >
            <Text style={typeStyles.scrambleActionText}>Back</Text>
          </Pressable>

          <Pressable
            onPress={clearGuess}
            disabled={pickedIndexes.length === 0 || isLocked}
            style={[
              typeStyles.scrambleActionButton,
              (pickedIndexes.length === 0 || isLocked) && rendererStyles.navDisabled
            ]}
          >
            <Text style={typeStyles.scrambleActionText}>Clear</Text>
          </Pressable>

          <Pressable
            onPress={checkGuess}
            disabled={pickedIndexes.length !== normalizedAnswer.length || isLocked}
            style={[
              typeStyles.scrambleCheckButton,
              (pickedIndexes.length !== normalizedAnswer.length || isLocked) && rendererStyles.navDisabled
            ]}
          >
            <Text style={typeStyles.scrambleCheckText}>Check</Text>
          </Pressable>
        </View>

        {isLocked && feedbackState === "correct" ? <Text style={typeStyles.correctText}>Correct!</Text> : null}
        {isLocked && feedbackState === "wrong" ? (
          <Text style={typeStyles.incorrectText}>Not quite. Keep practicing letter order.</Text>
        ) : null}
      </View>
    </View>
  );
}
