/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useRef, useState } from "react";
import { Image as RNImage, Pressable, Text, View, useWindowDimensions } from "react-native";
import type { EvaluationRendererProps, MemoryMatchData, MemoryMatchValue } from "../../_lib/types";
import { rendererStyles, typeStyles } from "./rendererStyles";

type MemoryCard = {
  pairId: string;
  side: "left" | "right";
  value: MemoryMatchValue;
};

export function MemoryMatchRenderer({
  puzzle,
  isLocked,
  feedbackState,
  onQuestionCorrect,
  onQuestionWrong
}: EvaluationRendererProps<MemoryMatchData, "memory-match">) {
  const data = puzzle.data;
  const { width: windowWidth } = useWindowDimensions();
  const [cards, setCards] = useState<MemoryCard[]>(() => buildCards(data));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const wasLockedRef = useRef(isLocked);
  const mismatchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (wasLockedRef.current && !isLocked) {
      setCards(buildCards(data));
      setFlipped([]);
      setMatched(new Set());
    }
    wasLockedRef.current = isLocked;
  }, [data, isLocked]);

  useEffect(() => {
    return () => {
      if (mismatchTimeoutRef.current) {
        clearTimeout(mismatchTimeoutRef.current);
        mismatchTimeoutRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isLocked && data.pairs.length > 0 && matched.size === data.pairs.length) {
      onQuestionCorrect({
        responseKey: `matched:${data.pairs.length}`
      });
    }
  }, [data.pairs.length, isLocked, matched.size, onQuestionCorrect]);

  const handleFlip = (idx: number) => {
    if (isLocked) {
      return;
    }

    const card = cards[idx];
    if (!card || flipped.includes(idx) || matched.has(card.pairId)) {
      return;
    }

    if (flipped.length === 0) {
      setFlipped([idx]);
      return;
    }

    if (flipped.length !== 1) {
      return;
    }

    const firstIdx = flipped[0]!;
    const firstCard = cards[firstIdx];
    if (!firstCard) {
      return;
    }

    const nextOpenPair = [firstIdx, idx];
    setFlipped(nextOpenPair);

    const isMatch = firstCard.pairId === card.pairId && firstCard.side !== card.side;
    if (isMatch) {
      setMatched((prev) => new Set(prev).add(card.pairId));
      setTimeout(() => {
        setFlipped([]);
      }, 220);
      return;
    }

    onQuestionWrong({
      responseKey: `${firstCard.pairId}:${card.pairId}`,
      consumeLifeOnly: true
    });

    if (mismatchTimeoutRef.current) {
      clearTimeout(mismatchTimeoutRef.current);
    }
    mismatchTimeoutRef.current = setTimeout(() => {
      setFlipped([]);
      mismatchTimeoutRef.current = null;
    }, 380);
  };

  const totalCards = cards.length;
  const effectiveMatched = matched;
  const effectiveFlipped = flipped;
  const maxColumns = windowWidth < 360 ? 2 : windowWidth < 700 ? 3 : 8;
  const columns = Math.max(2, Math.min(maxColumns, totalCards));
  const cardGap = 8;
  const availableWidth = Math.max(220, windowWidth - 24 - 24 - 16);
  const cardSize = Math.floor((availableWidth - cardGap * (columns - 1)) / columns);
  const minCardSize = windowWidth < 700 ? 84 : 64;
  const clampedCardSize = Math.max(minCardSize, cardSize);
  const cardFontSize = Math.max(14, Math.min(22, Math.floor(clampedCardSize * 0.26)));
  const cardLineHeight = Math.round(cardFontSize * 1.15);

  return (
    <View style={rendererStyles.mainRow}>
      <View style={{ flex: 1, padding: 12 }}>
        <Text style={rendererStyles.questionText}>Match the pairs!</Text>
        <Text style={typeStyles.memoryStatusText}>
          Matched {effectiveMatched.size}/{data.pairs.length}
        </Text>

        <View style={typeStyles.cardGrid}>
          {cards.map((card, idx) => {
            const isMatched = effectiveMatched.has(card.pairId);
            const isFlipped = effectiveFlipped.includes(idx) || isMatched;
            const valueMode = typeof card.value === "object" ? card.value?.mode : "text";
            const valueText = typeof card.value === "string" ? card.value : (card.value?.value ?? "?");

            return (
              <Pressable
                key={`${card.pairId}-${card.side}-${idx}`}
                onPress={() => handleFlip(idx)}
                disabled={isLocked || isMatched}
                style={[
                  typeStyles.memoryCard,
                  { width: clampedCardSize, height: clampedCardSize },
                  isFlipped && typeStyles.memoryCardFlipped,
                  isMatched && typeStyles.memoryCardMatched
                ]}
              >
                {isFlipped ? (
                  valueMode === "image" ? (
                    <RNImage source={{ uri: valueText }} style={typeStyles.memoryCardImage} resizeMode="contain" />
                  ) : (
                    <Text
                      numberOfLines={3}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                      maxFontSizeMultiplier={1.1}
                      style={[
                        typeStyles.memoryCardText,
                        { fontSize: cardFontSize, lineHeight: cardLineHeight },
                        isFlipped && typeStyles.memoryCardTextFlipped
                      ]}
                    >
                      {valueText}
                    </Text>
                  )
                ) : (
                  <Text style={[typeStyles.memoryCardText, { fontSize: cardFontSize }]}>?</Text>
                )}
              </Pressable>
            );
          })}
        </View>

        {isLocked && feedbackState === "wrong" ? (
          <Text style={typeStyles.incorrectText}>Not quite. You can try this set again.</Text>
        ) : null}
      </View>
    </View>
  );
}

function buildCards(data: MemoryMatchData): MemoryCard[] {
  const nextCards: MemoryCard[] = [];
  data.pairs.forEach((pair) => {
    nextCards.push({ pairId: pair.id, side: "left", value: pair.left });
    nextCards.push({ pairId: pair.id, side: "right", value: pair.right });
  });
  if (data.shuffleCards) {
    for (let i = nextCards.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [nextCards[i], nextCards[j]] = [nextCards[j]!, nextCards[i]!];
    }
  }
  return nextCards;
}
