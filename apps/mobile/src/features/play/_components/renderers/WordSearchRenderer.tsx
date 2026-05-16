/* eslint-disable react-hooks/refs */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import type { CompletionRendererProps, WordSearchData } from "../../_lib/types";
import { rendererStyles, typeStyles } from "./rendererStyles";

export function WordSearchRenderer({
  puzzle,
  onCompletionChange
}: CompletionRendererProps<WordSearchData, "word-search">) {
  type CellCoord = { r: number; c: number };
  type CellRect = { x: number; y: number; width: number; height: number };

  const data = puzzle.data;
  const grid: string[][] = Array.isArray(data?.grid) ? data.grid : [];
  const words: string[] = Array.isArray(data?.words) ? data.words : [];
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  const [foundWords, setFoundWords] = useState<Set<string>>(new Set());
  const [foundCells, setFoundCells] = useState<Set<string>>(new Set());
  const [activePath, setActivePath] = useState<CellCoord[]>([]);
  const [invalidPath, setInvalidPath] = useState<CellCoord[]>([]);

  const startCellRef = useRef<CellCoord | null>(null);
  const activePathRef = useRef<CellCoord[]>([]);
  const activePathKeyRef = useRef("");
  const foundWordsRef = useRef<Set<string>>(new Set());
  const cellAnimValuesRef = useRef<Record<string, Animated.Value>>({});
  const wordChipAnimValuesRef = useRef<Record<string, Animated.Value>>({});
  const cellMetricsRef = useRef<{ width: number; height: number } | null>(null);
  const gridTouchLayerRef = useRef<View | null>(null);
  const gridBoundsRef = useRef<{ x: number; y: number; width: number; height: number } | null>(
    null
  );
  const invalidTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const normalizeWord = useCallback(
    (value: string) =>
      value
        .trim()
        .toUpperCase()
        .replace(/[^A-Z]/g, ""),
    []
  );
  const cellKey = useCallback((cell: CellCoord) => `${cell.r}:${cell.c}`, []);

  const wordExistsInGrid = useCallback(
    (word: string) => {
      if (!word || rows === 0 || cols === 0) {
        return false;
      }

      const directions = [
        { dr: -1, dc: 0 },
        { dr: -1, dc: 1 },
        { dr: 0, dc: 1 },
        { dr: 1, dc: 1 },
        { dr: 1, dc: 0 },
        { dr: 1, dc: -1 },
        { dr: 0, dc: -1 },
        { dr: -1, dc: -1 }
      ] as const;

      for (let startR = 0; startR < rows; startR += 1) {
        for (let startC = 0; startC < cols; startC += 1) {
          for (const direction of directions) {
            let matched = true;
            for (let i = 0; i < word.length; i += 1) {
              const r = startR + direction.dr * i;
              const c = startC + direction.dc * i;
              if (r < 0 || r >= rows || c < 0 || c >= cols) {
                matched = false;
                break;
              }
              const cellValue = normalizeWord(String(grid[r]?.[c] ?? ""));
              if (cellValue !== word[i]) {
                matched = false;
                break;
              }
            }
            if (matched) {
              return true;
            }
          }
        }
      }

      return false;
    },
    [rows, cols, grid, normalizeWord]
  );

  const targetWords = useMemo(
    () =>
      Array.from(new Set(words.map(normalizeWord).filter((word) => word.length > 0))).filter(
        wordExistsInGrid
      ),
    [words, normalizeWord, wordExistsInGrid]
  );

  useEffect(() => {
    foundWordsRef.current = foundWords;
  }, [foundWords]);

  const setActivePathWithRef = useCallback((path: CellCoord[]) => {
    activePathRef.current = path;
    setActivePath(path);
  }, []);

  useEffect(() => {
    if (invalidTimerRef.current) {
      clearTimeout(invalidTimerRef.current);
      invalidTimerRef.current = null;
    }
    setFoundWords(new Set());
    foundWordsRef.current = new Set();
    setFoundCells(new Set());
    setActivePathWithRef([]);
    setInvalidPath([]);
    cellAnimValuesRef.current = {};
    wordChipAnimValuesRef.current = {};
    activePathKeyRef.current = "";
    cellMetricsRef.current = null;
    gridBoundsRef.current = null;
    startCellRef.current = null;
    onCompletionChange(false);
  }, [puzzle._id, onCompletionChange, setActivePathWithRef]);

  useEffect(
    () => () => {
      if (invalidTimerRef.current) {
        clearTimeout(invalidTimerRef.current);
      }
    },
    []
  );

  const isComplete = useMemo(
    () => targetWords.length === 0 || targetWords.every((word) => foundWords.has(word)),
    [targetWords, foundWords]
  );

  useEffect(() => {
    onCompletionChange(isComplete);
  }, [isComplete, onCompletionChange]);

  const isInsideGrid = useCallback(
    (cell: CellCoord) => cell.r >= 0 && cell.r < rows && cell.c >= 0 && cell.c < cols,
    [rows, cols]
  );

  const buildLinePath = useCallback(
    (start: CellCoord, stepR: number, stepC: number, steps: number): CellCoord[] => {
      const path: CellCoord[] = [];
      for (let i = 0; i <= steps; i += 1) {
        const next = { r: start.r + stepR * i, c: start.c + stepC * i };
        if (!isInsideGrid(next)) break;
        path.push(next);
      }
      return path;
    },
    [isInsideGrid]
  );

  const getSnapDirection = useCallback((dx: number, dy: number): { dr: number; dc: number } => {
    const candidates = [
      { dr: -1, dc: 0 },
      { dr: -1, dc: 1 },
      { dr: 0, dc: 1 },
      { dr: 1, dc: 1 },
      { dr: 1, dc: 0 },
      { dr: 1, dc: -1 },
      { dr: 0, dc: -1 },
      { dr: -1, dc: -1 }
    ];
    let best = candidates[0]!;
    let bestDot = -Infinity;
    for (const direction of candidates) {
      const ux = direction.dc;
      const uy = direction.dr;
      const length = Math.hypot(ux, uy);
      const dot = (dx * ux + dy * uy) / length;
      if (dot > bestDot) {
        bestDot = dot;
        best = direction;
      }
    }
    return best;
  }, []);

  const getOrCreateCellAnim = useCallback((key: string) => {
    const existing = cellAnimValuesRef.current[key];
    if (existing) {
      return existing;
    }
    const created = new Animated.Value(0);
    cellAnimValuesRef.current[key] = created;
    return created;
  }, []);

  const getOrCreateWordAnim = useCallback((word: string) => {
    const existing = wordChipAnimValuesRef.current[word];
    if (existing) {
      return existing;
    }
    const created = new Animated.Value(0);
    wordChipAnimValuesRef.current[word] = created;
    return created;
  }, []);

  const animateCells = useCallback(
    (keys: string[], toValue: number, duration: number) => {
      const animations = keys.map((key) => {
        const value = getOrCreateCellAnim(key);
        return Animated.timing(value, {
          toValue,
          duration,
          useNativeDriver: false
        });
      });
      if (animations.length > 0) {
        Animated.parallel(animations).start();
      }
    },
    [getOrCreateCellAnim]
  );

  const pathToWord = useCallback(
    (path: CellCoord[]) =>
      path.map((cell) => normalizeWord(String(grid[cell.r]?.[cell.c] ?? ""))).join(""),
    [grid, normalizeWord]
  );

  const measureGridBounds = useCallback(() => {
    const node = gridTouchLayerRef.current;
    if (!node) return;
    node.measureInWindow((x, y, width, height) => {
      if (width <= 0 || height <= 0) return;
      gridBoundsRef.current = { x, y, width, height };
    });
  }, []);

  const updateCellRect = useCallback((_: number, __: number, rect: CellRect) => {
    if (!cellMetricsRef.current && rect.width > 0 && rect.height > 0) {
      cellMetricsRef.current = { width: rect.width, height: rect.height };
    }
  }, []);

  const toGridPointFromWindow = useCallback((pageX: number, pageY: number) => {
    const bounds = gridBoundsRef.current;
    if (!bounds) return null;
    return { x: pageX - bounds.x, y: pageY - bounds.y };
  }, []);

  const toGridPointFromGesture = useCallback(
    (event: { x?: number; y?: number; absoluteX?: number; absoluteY?: number }) => {
      if (typeof event.absoluteX === "number" && typeof event.absoluteY === "number") {
        const point = toGridPointFromWindow(event.absoluteX, event.absoluteY);
        if (point) {
          return point;
        }
      }
      if (typeof event.x === "number" && typeof event.y === "number") {
        return { x: event.x, y: event.y };
      }
      return null;
    },
    [toGridPointFromWindow]
  );

  const resolveCellAtPoint = useCallback(
    (x: number, y: number, tolerance = 0): CellCoord | null => {
      const metrics = cellMetricsRef.current;
      if (!metrics || rows === 0 || cols === 0) return null;

      const totalWidth = cols * metrics.width;
      const totalHeight = rows * metrics.height;
      if (
        x < -tolerance ||
        y < -tolerance ||
        x > totalWidth + tolerance ||
        y > totalHeight + tolerance
      ) {
        return null;
      }

      const clampedX = Math.max(0, Math.min(totalWidth - 1, x));
      const clampedY = Math.max(0, Math.min(totalHeight - 1, y));
      return {
        r: Math.floor(clampedY / metrics.height),
        c: Math.floor(clampedX / metrics.width)
      };
    },
    [rows, cols]
  );

  const beginDragAtPoint = useCallback(
    (x: number, y: number) => {
      const start = resolveCellAtPoint(x, y, 8);
      if (!start) return;
      startCellRef.current = start;
      setInvalidPath([]);
      setActivePathWithRef([start]);
      activePathKeyRef.current = cellKey(start);
      animateCells([cellKey(start)], 1, 100);
    },
    [resolveCellAtPoint, setActivePathWithRef, cellKey, animateCells]
  );

  const updateDragAtPoint = useCallback(
    (x: number, y: number) => {
      const start = startCellRef.current;
      if (!start) {
        beginDragAtPoint(x, y);
        return;
      }
      const metrics = cellMetricsRef.current;
      if (!metrics) return;

      const centerX = (start.c + 0.5) * metrics.width;
      const centerY = (start.r + 0.5) * metrics.height;
      const dx = x - centerX;
      const dy = y - centerY;

      if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return;

      const direction = getSnapDirection(dx, dy);
      const axisLength = direction.dc !== 0 ? metrics.width : metrics.height;
      const projection = direction.dc * dx + direction.dr * dy;
      const rawSteps = Math.floor(Math.max(0, projection) / Math.max(1, axisLength));

      const maxForwardStepsRow =
        direction.dr > 0
          ? rows - 1 - start.r
          : direction.dr < 0
            ? start.r
            : Number.MAX_SAFE_INTEGER;
      const maxForwardStepsCol =
        direction.dc > 0
          ? cols - 1 - start.c
          : direction.dc < 0
            ? start.c
            : Number.MAX_SAFE_INTEGER;
      const maxSteps = Math.max(0, Math.min(maxForwardStepsRow, maxForwardStepsCol));
      const snappedSteps = Math.min(rawSteps, maxSteps);

      const path = buildLinePath(start, direction.dr, direction.dc, snappedSteps);
      const pathKey = path.map(cellKey).join("|");
      if (pathKey === activePathKeyRef.current) return;
      activePathKeyRef.current = pathKey;

      const prevKeys = activePathRef.current.map(cellKey);
      setActivePathWithRef(path);
      animateCells(prevKeys, 0, 80);
      animateCells(path.map(cellKey), 1, 80);
    },
    [
      beginDragAtPoint,
      cellKey,
      getSnapDirection,
      rows,
      cols,
      buildLinePath,
      setActivePathWithRef,
      animateCells
    ]
  );

  const clearInvalidFlash = useCallback(() => {
    if (invalidTimerRef.current) {
      clearTimeout(invalidTimerRef.current);
      invalidTimerRef.current = null;
    }
    setInvalidPath([]);
  }, []);

  const endDrag = useCallback(() => {
    const path = activePathRef.current;
    if (path.length === 0) {
      startCellRef.current = null;
      return;
    }

    const selectedWord = pathToWord(path);
    const reverseWord = selectedWord.split("").reverse().join("");

    const matchedWord =
      targetWords.find((word) => !foundWordsRef.current.has(word) && word === selectedWord) ??
      targetWords.find((word) => !foundWordsRef.current.has(word) && word === reverseWord) ??
      null;

    if (matchedWord) {
      setFoundWords((prev) => {
        const next = new Set(prev);
        next.add(matchedWord);
        foundWordsRef.current = next;
        return next;
      });
      setFoundCells((prev) => {
        const next = new Set(prev);
        path.forEach((cell) => next.add(cellKey(cell)));
        return next;
      });
      const pathKeys = path.map(cellKey);
      animateCells(pathKeys, 1, 90);
      const wordAnim = getOrCreateWordAnim(matchedWord);
      Animated.sequence([
        Animated.timing(wordAnim, { toValue: 1, duration: 120, useNativeDriver: false }),
        Animated.timing(wordAnim, { toValue: 1, duration: 40, useNativeDriver: false })
      ]).start();
      clearInvalidFlash();
      setActivePathWithRef([]);
      activePathKeyRef.current = "";
      startCellRef.current = null;
      return;
    }

    setInvalidPath(path);
    animateCells(path.map(cellKey), 1, 80);
    setActivePathWithRef([]);
    activePathKeyRef.current = "";
    startCellRef.current = null;
    if (invalidTimerRef.current) {
      clearTimeout(invalidTimerRef.current);
    }
    invalidTimerRef.current = setTimeout(() => {
      animateCells(path.map(cellKey), 0, 120);
      setInvalidPath([]);
      invalidTimerRef.current = null;
    }, 220);
  }, [
    pathToWord,
    targetWords,
    cellKey,
    clearInvalidFlash,
    setActivePathWithRef,
    animateCells,
    getOrCreateWordAnim
  ]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .onStart((event) => {
          measureGridBounds();
          const point = toGridPointFromGesture(event);
          if (!point) {
            return;
          }
          beginDragAtPoint(point.x, point.y);
        })
        .onUpdate((event) => {
          const point = toGridPointFromGesture(event);
          if (!point) {
            return;
          }
          updateDragAtPoint(point.x, point.y);
        })
        .onFinalize(() => {
          endDrag();
        }),
    [beginDragAtPoint, updateDragAtPoint, endDrag, toGridPointFromGesture, measureGridBounds]
  );

  const activePathSet = useMemo(
    () => new Set(activePath.map((cell) => cellKey(cell))),
    [activePath, cellKey]
  );
  const invalidPathSet = useMemo(
    () => new Set(invalidPath.map((cell) => cellKey(cell))),
    [invalidPath, cellKey]
  );

  return (
    <View style={rendererStyles.mainRow}>
      <View style={{ flex: 1, padding: 16 }}>
        <Text style={rendererStyles.questionLabel}>WORD SEARCH</Text>
        <View style={typeStyles.wordListRow}>
          {targetWords.map((word) => {
            const normalized = normalizeWord(word);
            const isFound = foundWords.has(normalized);
            const wordAnim = wordChipAnimValuesRef.current[normalized];
            return (
              <Animated.View
                key={word}
                style={[
                  typeStyles.wordChipWrap,
                  wordAnim
                    ? {
                        transform: [
                          {
                            scale: wordAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [1, 1.04]
                            })
                          }
                        ]
                      }
                    : null
                ]}
              >
                <Text style={[typeStyles.wordChip, isFound && typeStyles.wordChipFound]}>
                  {word}
                </Text>
              </Animated.View>
            );
          })}
        </View>
        <View style={typeStyles.gridContainer}>
          <GestureDetector gesture={panGesture}>
            <View
              ref={gridTouchLayerRef}
              onLayout={() => measureGridBounds()}
              style={typeStyles.gridTouchLayer}
            >
              {grid.map((row, rIdx) => (
                <View key={rIdx} style={typeStyles.gridRow}>
                  {row.map((cell, cIdx) => {
                    const key = `${rIdx}:${cIdx}`;
                    const isFound = foundCells.has(key);
                    const isActive = activePathSet.has(key);
                    const isInvalid = invalidPathSet.has(key);
                    const cellAnim = cellAnimValuesRef.current[key];
                    return (
                      <Animated.View
                        key={key}
                        onLayout={(evt) => {
                          const { x, y, width, height } = evt.nativeEvent.layout;
                          updateCellRect(rIdx, cIdx, { x, y, width, height });
                        }}
                        style={
                          [
                            typeStyles.gridCell,
                            isFound && typeStyles.gridCellFound,
                            isActive && typeStyles.gridCellActive,
                            isInvalid && typeStyles.gridCellInvalid,
                            cellAnim
                              ? {
                                  transform: [
                                    {
                                      scale: cellAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [1, 1.06]
                                      })
                                    }
                                  ]
                                }
                              : null
                          ] as const
                        }
                      >
                        <Text
                          style={[typeStyles.gridCellText, isFound && typeStyles.gridCellTextFound]}
                        >
                          {cell}
                        </Text>
                      </Animated.View>
                    );
                  })}
                </View>
              ))}
            </View>
          </GestureDetector>
        </View>
      </View>
    </View>
  );
}
