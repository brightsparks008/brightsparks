import type {
  ImageArithmeticData,
  ImageCounterData,
  ImageMultiChoiceData,
  MemoryMatchData,
  MemoryMatchValue,
  PatternPuzzleData,
  PictureToPictureMatchingData,
  PictureToPicturePair,
  PlayPuzzle,
  TypedPuzzle,
  WordPairMatchingData,
  WordScrambleData,
  WordSearchData,
  WordToPictureMatchingData,
  WordToPicturePair
} from "./types";

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asDisplayString(value: unknown, fallback = ""): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function asMemoryValue(value: unknown): MemoryMatchValue {
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    const parsed: { mode?: string; value?: string } = {};
    if (typeof record.mode === "string") {
      parsed.mode = record.mode;
    }
    if (typeof record.value === "string") {
      parsed.value = record.value;
    }
    return parsed;
  }
  return "";
}

export function parseImageMultiChoiceData(input: unknown): ImageMultiChoiceData {
  const data = asRecord(input);
  const rawChoices = Array.isArray(data.choices) ? data.choices : [];
  const choices = rawChoices
    .map((choice) => {
      const item = asRecord(choice);
      const id = asString(item.id);
      const text = asString(item.text);
      if (!id || !text) return null;
      return { id, text };
    })
    .filter((choice): choice is { id: string; text: string } => choice !== null);

  return {
    question: asString(data.question),
    label: asString(data.label),
    imageUrl: asString(data.imageUrl),
    correctChoiceId: asString(data.correctChoiceId),
    choices
  };
}

export function parseMemoryMatchData(input: unknown): MemoryMatchData {
  const data = asRecord(input);
  const rawPairs = Array.isArray(data.pairs) ? data.pairs : [];
  const pairs = rawPairs
    .map((pair) => {
      const item = asRecord(pair);
      const id = asString(item.id);
      if (!id) return null;
      return {
        id,
        left: asMemoryValue(item.left),
        right: asMemoryValue(item.right)
      };
    })
    .filter(
      (pair): pair is { id: string; left: MemoryMatchValue; right: MemoryMatchValue } =>
        pair !== null
    );

  return {
    pairs,
    shuffleCards: asBoolean(data.shuffleCards)
  };
}

export function parsePatternPuzzleData(input: unknown): PatternPuzzleData {
  const data = asRecord(input);
  return {
    sequence: asStringArray(data.sequence),
    missingIndex: asNumber(data.missingIndex, -1),
    choices: asStringArray(data.choices),
    correctChoice: asString(data.correctChoice)
  };
}

export function parseWordPairMatchingData(input: unknown): WordPairMatchingData {
  const data = asRecord(input);
  const rawPairs = Array.isArray(data.pairs) ? data.pairs : [];
  const pairs = rawPairs
    .map((pair, index) => {
      const item = asRecord(pair);
      const id = asDisplayString(item.id) || `pair-${index + 1}`;
      const left =
        asDisplayString(item.left) ||
        asDisplayString(item.digit) ||
        asDisplayString(item.term) ||
        asDisplayString(item.source) ||
        asDisplayString(item.wordA);
      const right =
        asDisplayString(item.right) ||
        asDisplayString(item.word) ||
        asDisplayString(item.target) ||
        asDisplayString(item.value) ||
        asDisplayString(item.wordB);
      if (!left || !right) return null;
      return { id, left, right };
    })
    .filter((pair): pair is { id: string; left: string; right: string } => pair !== null);

  return {
    instruction:
      asDisplayString(data.instruction) ||
      asDisplayString(data.prompt) ||
      asDisplayString(data.question) ||
      null,
    pairs
  };
}

export function parseWordScrambleData(input: unknown): WordScrambleData {
  const data = asRecord(input);
  return {
    word: asString(data.word),
    hint: asString(data.hint)
  };
}

export function parseWordSearchData(input: unknown): WordSearchData {
  const data = asRecord(input);
  const gridInput = Array.isArray(data.grid) ? data.grid : [];
  const grid = gridInput
    .map((row) => {
      if (!Array.isArray(row)) return [] as string[];
      return row.filter((cell): cell is string => typeof cell === "string");
    })
    .filter((row) => row.length > 0);

  return {
    grid,
    words: asStringArray(data.words)
  };
}

export function parseWordToPictureMatchingData(input: unknown): WordToPictureMatchingData {
  const data = asRecord(input);
  const rawPairs = Array.isArray(data.pairs) ? data.pairs : [];
  const pairs = rawPairs
    .map((pair) => {
      const item = asRecord(pair);
      const parsedPair: WordToPicturePair = {
        id: asString(item.id),
        word: asString(item.word),
        imageUrl: asString(item.imageUrl)
      };
      if (!parsedPair.id || !parsedPair.word || !parsedPair.imageUrl) return null;
      return parsedPair;
    })
    .filter((pair): pair is WordToPicturePair => pair !== null);

  return {
    instruction: typeof data.instruction === "string" ? data.instruction : null,
    pairs
  };
}

export function parsePictureToPictureMatchingData(input: unknown): PictureToPictureMatchingData {
  const data = asRecord(input);
  const rawPairs = Array.isArray(data.pairs) ? data.pairs : [];
  const pairs = rawPairs
    .map((pair) => {
      const item = asRecord(pair);
      const parsedPair: PictureToPicturePair = {
        id: asString(item.id),
        sourceImageUrl: asString(item.sourceImageUrl),
        targetImageUrl: asString(item.targetImageUrl)
      };
      if (!parsedPair.id || !parsedPair.sourceImageUrl || !parsedPair.targetImageUrl) return null;
      return parsedPair;
    })
    .filter((pair): pair is PictureToPicturePair => pair !== null);

  return {
    instruction: typeof data.instruction === "string" ? data.instruction : null,
    pairs
  };
}

export function parseImageCounterData(input: unknown): ImageCounterData {
  const data = asRecord(input);
  return {
    image: asString(data.image),
    count: Math.max(0, Math.floor(asNumber(data.count))),
    instruction: typeof data.instruction === "string" ? data.instruction : null
  };
}

export function parseImageArithmeticData(input: unknown): ImageArithmeticData {
  const data = asRecord(input);
  const rawChoices = Array.isArray(data.choices) ? data.choices : [];
  const choices = rawChoices
    .map((choice) => {
      const item = asRecord(choice);
      const id = asString(item.id);
      const text = asDisplayString(item.text);
      if (!id || !text) return null;
      return {
        id,
        text,
        isCorrect: asBoolean(item.isCorrect)
      };
    })
    .filter((choice): choice is { id: string; text: string; isCorrect: boolean } => choice !== null);

  const operationRaw = asString(data.operation);
  const operation =
    operationRaw === "add" ||
    operationRaw === "subtract" ||
    operationRaw === "multiply" ||
    operationRaw === "divide" ||
    operationRaw === "greater-than" ||
    operationRaw === "less-than"
      ? operationRaw
      : "add";

  return {
    instruction: typeof data.instruction === "string" ? data.instruction : null,
    image: asString(data.image),
    leftCount: Math.max(1, Math.floor(asNumber(data.leftCount, 1))),
    rightCount: Math.max(1, Math.floor(asNumber(data.rightCount, 1))),
    operation,
    choices
  };
}

export function asTypedPuzzle<TData, TType extends string>(
  puzzle: PlayPuzzle,
  type: TType,
  data: TData
): TypedPuzzle<TData, TType> {
  return {
    ...puzzle,
    type,
    data
  };
}

