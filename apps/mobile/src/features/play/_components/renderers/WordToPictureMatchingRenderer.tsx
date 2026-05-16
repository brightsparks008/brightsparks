/* eslint-disable react-hooks/refs */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  PanResponder,
  ScrollView,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import { Image as RNImage } from "react-native";
import type {
  EvaluationRendererProps,
  WordToPictureMatchingData,
  WordToPicturePair
} from "../../_lib/types";
import { isCompactPlayLayout, rendererStyles, typeStyles } from "./rendererStyles";

export function WordToPictureMatchingRenderer({
  puzzle,
  isLocked,
  feedbackState,
  onQuestionCorrect,
  onQuestionWrong
}: EvaluationRendererProps<WordToPictureMatchingData, "word-to-picture-matching">) {
  type MeasuredRect = { x: number; y: number; width: number; height: number };

  const data = puzzle.data;
  const { width } = useWindowDimensions();
  const isCompact = isCompactPlayLayout(width);
  const compactTileWidth = Math.floor((width - 32 - 24) / 2);
  const tileWidth = isCompact ? Math.max(120, Math.min(compactTileWidth, 150)) : 150;
  const tileHeight = isCompact ? 72 : 110;
  const pairs = useMemo(() => {
    const rawPairs = Array.isArray(data?.pairs) ? data.pairs : [];
    return rawPairs.filter(
      (pair): pair is WordToPicturePair =>
        typeof pair?.id === "string" &&
        pair.id.length > 0 &&
        typeof pair?.word === "string" &&
        pair.word.length > 0 &&
        typeof pair?.imageUrl === "string" &&
        pair.imageUrl.length > 0
    );
  }, [data?.pairs]);

  const [placements, setPlacements] = useState<Record<string, string | null>>({});
  const [snapBackKeys, setSnapBackKeys] = useState<Record<string, number>>({});
  const [incorrectTargetId, setIncorrectTargetId] = useState<string | null>(null);
  const [targetRects, setTargetRects] = useState<Record<string, MeasuredRect>>({});
  const [originRects, setOriginRects] = useState<Record<string, MeasuredRect>>({});

  const targetRefs = useRef<Record<string, View | null>>({});
  const tileRefs = useRef<Record<string, View | null>>({});
  const hasCompletedRef = useRef(false);
  const initializedPuzzleIdRef = useRef<string | null>(null);
  const shuffledWordsRef = useRef<WordToPicturePair[]>([]);
  const shuffledImagesRef = useRef<WordToPicturePair[]>([]);
  const incorrectFlashTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasLockedRef = useRef(isLocked);

  const shufflePairs = useCallback((input: WordToPicturePair[]) => {
    const copy = [...input];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j]!, copy[i]!];
    }
    return copy;
  }, []);

  useEffect(() => {
    if (initializedPuzzleIdRef.current === puzzle._id) {
      return;
    }

    initializedPuzzleIdRef.current = puzzle._id;
    const initialPlacement: Record<string, string | null> = {};
    const initialSnapBack: Record<string, number> = {};
    pairs.forEach((pair) => {
      initialPlacement[pair.id] = null;
      initialSnapBack[pair.id] = 0;
    });
    setPlacements(initialPlacement);
    setSnapBackKeys(initialSnapBack);
    setIncorrectTargetId(null);
    if (incorrectFlashTimeoutRef.current) {
      clearTimeout(incorrectFlashTimeoutRef.current);
      incorrectFlashTimeoutRef.current = null;
    }
    setTargetRects({});
    setOriginRects({});
    shuffledWordsRef.current = shufflePairs(pairs);
    shuffledImagesRef.current = shufflePairs(pairs);
    hasCompletedRef.current = false;
  }, [pairs, puzzle._id, shufflePairs]);

  useEffect(() => {
    if (wasLockedRef.current && !isLocked) {
      const initialPlacement: Record<string, string | null> = {};
      const initialSnapBack: Record<string, number> = {};
      pairs.forEach((pair) => {
        initialPlacement[pair.id] = null;
        initialSnapBack[pair.id] = 0;
      });
      setPlacements(initialPlacement);
      setSnapBackKeys(initialSnapBack);
      setIncorrectTargetId(null);
      setTargetRects({});
      setOriginRects({});
      shuffledWordsRef.current = shufflePairs(pairs);
      shuffledImagesRef.current = shufflePairs(pairs);
      hasCompletedRef.current = false;
    }
    wasLockedRef.current = isLocked;
  }, [isLocked, pairs, shufflePairs]);

  useEffect(() => {
    return () => {
      if (incorrectFlashTimeoutRef.current) {
        clearTimeout(incorrectFlashTimeoutRef.current);
      }
    };
  }, []);

  const shuffledWords = shuffledWordsRef.current;
  const shuffledImages = shuffledImagesRef.current;

  const isComplete = useMemo(
    () => pairs.length > 0 && pairs.every((pair) => placements[pair.id] === pair.id),
    [pairs, placements]
  );

  useEffect(() => {
    if (isLocked || !isComplete || hasCompletedRef.current) {
      return;
    }
    hasCompletedRef.current = true;
    onQuestionCorrect({
      responseKey: pairs.map((pair) => `${pair.id}:${placements[pair.id]}`).join("|")
    });
  }, [isComplete, isLocked, onQuestionCorrect, pairs, placements]);

  const updateRect = useCallback(
    (type: "target" | "origin", id: string, x: number, y: number, width: number, height: number) => {
      if (width <= 0 || height <= 0) {
        return;
      }
      const setState = type === "target" ? setTargetRects : setOriginRects;
      setState((prev) => {
        const nextRect = { x, y, width, height };
        const prevRect = prev[id];
        if (
          prevRect &&
          prevRect.x === nextRect.x &&
          prevRect.y === nextRect.y &&
          prevRect.width === nextRect.width &&
          prevRect.height === nextRect.height
        ) {
          return prev;
        }
        return { ...prev, [id]: nextRect };
      });
    },
    []
  );

  const measureTarget = useCallback(
    (pairId: string) => {
      const view = targetRefs.current[pairId];
      if (!view) {
        return;
      }
      view.measureInWindow((x, y, measuredWidth, measuredHeight) => {
        updateRect("target", pairId, x, y, measuredWidth, measuredHeight);
      });
    },
    [updateRect]
  );

  const measureOrigin = useCallback(
    (pairId: string) => {
      const view = tileRefs.current[pairId];
      if (!view) {
        return;
      }
      view.measureInWindow((x, y, measuredWidth, measuredHeight) => {
        updateRect("origin", pairId, x, y, measuredWidth, measuredHeight);
      });
    },
    [updateRect]
  );

  const findTargetForDrop = useCallback(
    (drop: { centerX: number; centerY: number; rect?: MeasuredRect }) => {
      const entries = Object.entries(targetRects);
      if (entries.length === 0) {
        return null;
      }

      if (drop.rect) {
        let bestOverlapId: string | null = null;
        let bestOverlapRatio = 0;
        const dropArea = drop.rect.width * drop.rect.height;
        entries.forEach(([id, rect]) => {
          const overlapWidth =
            Math.max(0, Math.min(drop.rect!.x + drop.rect!.width, rect.x + rect.width) - Math.max(drop.rect!.x, rect.x));
          const overlapHeight =
            Math.max(0, Math.min(drop.rect!.y + drop.rect!.height, rect.y + rect.height) - Math.max(drop.rect!.y, rect.y));
          const overlapArea = overlapWidth * overlapHeight;
          const overlapRatio = dropArea > 0 ? overlapArea / dropArea : 0;
          if (overlapRatio > bestOverlapRatio) {
            bestOverlapRatio = overlapRatio;
            bestOverlapId = id;
          }
        });

        if (bestOverlapId && bestOverlapRatio >= 0.22) {
          return bestOverlapId;
        }
      }

      return (
        entries.find(([, rect]) => {
          return (
            drop.centerX >= rect.x &&
            drop.centerX <= rect.x + rect.width &&
            drop.centerY >= rect.y &&
            drop.centerY <= rect.y + rect.height
          );
        })?.[0] ?? null
      );
    },
    [targetRects]
  );

  const requestSnapBack = useCallback((pairId: string) => {
    setSnapBackKeys((prev) => ({ ...prev, [pairId]: (prev[pairId] ?? 0) + 1 }));
  }, []);

  const handleDropAttempt = useCallback(
    (pairId: string, drop: { centerX: number; centerY: number; rect?: MeasuredRect }) => {
      if (isLocked) {
        return;
      }

      const hitTargetId = findTargetForDrop(drop);
      if (!hitTargetId) {
        requestSnapBack(pairId);
        return;
      }

      if (hitTargetId !== pairId) {
        setIncorrectTargetId(hitTargetId);
        requestSnapBack(pairId);
        if (incorrectFlashTimeoutRef.current) {
          clearTimeout(incorrectFlashTimeoutRef.current);
        }
        incorrectFlashTimeoutRef.current = setTimeout(() => {
          setIncorrectTargetId(null);
          incorrectFlashTimeoutRef.current = null;
        }, 420);
        onQuestionWrong({
          responseKey: `${pairId}:${hitTargetId}`,
          consumeLifeOnly: true
        });
        return;
      }

      setIncorrectTargetId(null);
      setPlacements((prev) => ({ ...prev, [pairId]: pairId }));
    },
    [findTargetForDrop, isLocked, onQuestionWrong, requestSnapBack]
  );

  if (pairs.length === 0) {
    return (
      <View style={rendererStyles.mainRow}>
        <View style={{ flex: 1, padding: 16 }}>
          <Text style={rendererStyles.questionLabel}>WORD TO PICTURE MATCHING</Text>
          <Text style={rendererStyles.questionText}>
            This puzzle is missing valid word and image pairs.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={rendererStyles.mainRow}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: isCompact ? 26 : 16 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={rendererStyles.questionLabel}>WORD TO PICTURE MATCHING</Text>
        <Text style={typeStyles.w2pInstructionText}>{data.instruction ?? "Match words to pictures"}</Text>
        {isLocked && feedbackState === "correct" ? <Text style={typeStyles.w2pSuccessText}>Correct!</Text> : null}
        {isLocked && feedbackState === "wrong" ? (
          <Text style={typeStyles.incorrectText}>Not quite. Keep practicing the matches.</Text>
        ) : null}

        <View
          style={[
            typeStyles.w2pBoard,
            {
              flexDirection: "row"
            }
          ]}
        >
          <View style={typeStyles.w2pLeftColumn}>
            <Text style={typeStyles.w2pColumnTitle}>WORDS</Text>
            <View style={typeStyles.w2pColumnList}>
              {shuffledWords.map((pair) => (
                <WordToPictureDraggableTile
                  key={`tile-${pair.id}`}
                  pair={pair}
                  isLocked={isLocked || placements[pair.id] === pair.id}
                  snapBackKey={snapBackKeys[pair.id] ?? 0}
                  originRect={originRects[pair.id]}
                  onDropAttempt={handleDropAttempt}
                  onMeasureOrigin={measureOrigin}
                  onSetRef={(node) => {
                    tileRefs.current[pair.id] = node;
                  }}
                  tileWidth={tileWidth}
                  tileHeight={tileHeight}
                />
              ))}
            </View>
          </View>

          <View style={typeStyles.w2pRightColumn}>
            <Text style={typeStyles.w2pColumnTitle}>PICTURES</Text>
            <View style={typeStyles.w2pColumnList}>
              {shuffledImages.map((pair) => {
                const isMatched = placements[pair.id] === pair.id;
                const isIncorrect = incorrectTargetId === pair.id && !isLocked;
                return (
                  <View
                    key={`target-${pair.id}`}
                    ref={(node) => {
                      targetRefs.current[pair.id] = node;
                    }}
                    onLayout={() => measureTarget(pair.id)}
                    style={[
                      typeStyles.w2pTarget,
                      { width: tileWidth, height: tileHeight },
                      isMatched && typeStyles.w2pTargetMatched,
                      isIncorrect && typeStyles.w2pTargetIncorrect
                    ]}
                  >
                    <RNImage
                      source={{ uri: pair.imageUrl }}
                      style={typeStyles.w2pTargetImage}
                      resizeMode="contain"
                    />
                    {isMatched ? <View style={typeStyles.w2pTargetSuccessTint} /> : null}
                    {isMatched ? (
                      <View style={typeStyles.w2pDroppedWordOverlay}>
                        <Text style={typeStyles.w2pDroppedWordText}>{pair.word}</Text>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function WordToPictureDraggableTile({
  pair,
  isLocked,
  snapBackKey,
  originRect,
  onDropAttempt,
  onMeasureOrigin,
  onSetRef,
  tileWidth,
  tileHeight
}: {
  pair: WordToPicturePair;
  isLocked: boolean;
  snapBackKey: number;
  originRect: { x: number; y: number; width: number; height: number } | undefined;
  onDropAttempt: (
    pairId: string,
    drop: { centerX: number; centerY: number; rect?: { x: number; y: number; width: number; height: number } }
  ) => void;
  onMeasureOrigin: (pairId: string) => void;
  onSetRef: (node: View | null) => void;
  tileWidth: number;
  tileHeight: number;
}) {
  const position = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const [isDragging, setIsDragging] = useState(false);
  const offsetRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    Animated.timing(position, {
      toValue: { x: 0, y: 0 },
      duration: isLocked ? 120 : 200,
      useNativeDriver: true
    }).start();
  }, [isLocked, position, snapBackKey]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !isLocked,
        onMoveShouldSetPanResponder: () => !isLocked,
        onPanResponderGrant: () => {
          setIsDragging(true);
          position.stopAnimation((value: { x: number; y: number }) => {
            offsetRef.current = value;
          });
        },
        onPanResponderMove: (_, gestureState) => {
          position.setValue({
            x: offsetRef.current.x + gestureState.dx,
            y: offsetRef.current.y + gestureState.dy
          });
        },
        onPanResponderRelease: (_, gestureState) => {
          setIsDragging(false);
          const currentX = offsetRef.current.x + gestureState.dx;
          const currentY = offsetRef.current.y + gestureState.dy;
          if (originRect) {
            const rect = {
              x: originRect.x + currentX,
              y: originRect.y + currentY,
              width: originRect.width,
              height: originRect.height
            };
            onDropAttempt(pair.id, {
              centerX: rect.x + rect.width / 2,
              centerY: rect.y + rect.height / 2,
              rect
            });
            return;
          }
          onDropAttempt(pair.id, {
            centerX: gestureState.moveX,
            centerY: gestureState.moveY
          });
        },
        onPanResponderTerminate: () => {
          setIsDragging(false);
          onDropAttempt(pair.id, { centerX: -1000, centerY: -1000 });
        }
      }),
    [isLocked, onDropAttempt, originRect, pair.id, position]
  );

  return (
    <Animated.View
      ref={onSetRef}
      onLayout={() => onMeasureOrigin(pair.id)}
      style={[
        typeStyles.w2pWordCard,
        { width: tileWidth, height: tileHeight },
        typeStyles.w2pDraggableCard,
        isLocked && typeStyles.w2pLockedCard,
        isLocked && typeStyles.w2pUsedWordCard,
        {
          transform: position.getTranslateTransform(),
          zIndex: isDragging ? 50 : 1,
          elevation: isDragging ? 10 : 2
        }
      ]}
      {...panResponder.panHandlers}
    >
      <Text style={typeStyles.w2pWordCardText}>{pair.word}</Text>
    </Animated.View>
  );
}
