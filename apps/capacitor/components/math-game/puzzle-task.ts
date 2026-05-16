import type { HybridPuzzleType, PuzzleForPlay, PuzzleSetForPlay } from "@/lib/hybrid/types"
import type {
  ConcretePuzzleTask,
  GameData,
  GameObject,
  ImageArithmeticTask,
  ImageCounterTask,
  ImageMultiChoiceTask,
  MemoryMatchTask,
  MemoryMatchCardContent,
  MixedPuzzleTask,
  PatternPuzzleTask,
  PictureToPictureMatchingTask,
  PuzzleAnswer,
  PuzzleTask,
  WordPairMatchingTask,
  WordScrambleTask,
  WordSearchTask,
  WordToPictureMatchingTask,
  VisualNarrationConfig,
} from "@/types/game-types"

const RENDERABLE_TYPES: Array<Exclude<HybridPuzzleType, "mixed">> = [
  "image-multichoice",
  "image-counter",
  "image-arithmetic",
  "pattern-puzzle",
  "memory-match",
  "word-pair-matching",
  "word-scramble",
  "word-search",
  "word-to-picture-matching",
  "picture-to-picture-matching",
]

const ARITHMETIC_OPERATIONS = new Set(["add", "subtract", "multiply", "divide", "greater-than", "less-than"])

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null
  const normalized = value.trim()
  return normalized.length > 0 ? normalized : null
}

function asPositiveInteger(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null
  const normalized = Math.round(value)
  return normalized > 0 ? normalized : null
}

function parseVisualNarrationConfig(data: Record<string, unknown>): VisualNarrationConfig | undefined {
  const narrationToken = asNonEmptyString(data.narrationToken) ?? undefined
  const narrationCountMode =
    data.narrationCountMode === "auto" || data.narrationCountMode === "fixed" || data.narrationCountMode === "none"
      ? data.narrationCountMode
      : undefined
  const narrationFixedCount = asPositiveInteger(data.narrationFixedCount) ?? undefined
  const rawClipByKey =
    isRecord(data.narrationClipByKey) ? data.narrationClipByKey : null
  const narrationClipByKey = rawClipByKey
    ? Object.fromEntries(
        Object.entries(rawClipByKey)
          .filter(([key, value]) => key.trim().length > 0 && typeof value === "string" && value.trim().length > 0)
          .map(([key, value]) => [key, (value as string).trim()]),
      )
    : undefined

  if (!narrationToken && !narrationCountMode && !narrationFixedCount && !narrationClipByKey) {
    return undefined
  }

  return {
    ...(narrationToken ? { narrationToken } : {}),
    ...(narrationCountMode ? { narrationCountMode } : {}),
    ...(narrationFixedCount ? { narrationFixedCount } : {}),
    ...(narrationClipByKey ? { narrationClipByKey } : {}),
  }
}

function normalizePuzzleType(value: unknown): HybridPuzzleType | null {
  if (typeof value !== "string") return null
  if (value === "mixed") return "mixed"
  return RENDERABLE_TYPES.includes(value as Exclude<HybridPuzzleType, "mixed">)
    ? (value as Exclude<HybridPuzzleType, "mixed">)
    : null
}

function normalizeObjectType(gameData: GameData): GameObject {
  const first = gameData.objects[0]
  if (!first) {
    throw new Error("Game data has no visual object types configured.")
  }
  return first
}

function mutateWord(word: string): string {
  if (word.length <= 1) return `${word}s`
  if (word.length === 2) return `${word[1]}${word[0]}`
  return `${word.slice(1)}${word[0]}`
}

function makeTwoOptions(correct: string, incorrectSeed: string): string[] {
  const candidate = incorrectSeed.trim().toLowerCase() === correct.trim().toLowerCase()
    ? `${incorrectSeed}x`
    : incorrectSeed
  return [correct, candidate].sort((left, right) => left.localeCompare(right))
}

function resolveCardContent(card: unknown, fallbackPrefix: string, index: number): MemoryMatchCardContent {
  if (isRecord(card)) {
    const value = asNonEmptyString(card.value)
    const mode = asNonEmptyString(card.mode)
    if (value && (mode === "text" || mode === "image" || mode === "emoji")) {
      return { mode, value }
    }
  }
  return { mode: "text", value: `${fallbackPrefix} ${index + 1}` }
}

function resolveCardLabel(content: MemoryMatchCardContent, fallbackPrefix: string, index: number): string {
  if (content.mode === "text" || content.mode === "emoji") {
    return content.value
  }
  return `${fallbackPrefix} image ${index + 1}`
}

export function inferPuzzleTypeFromData(data: Record<string, unknown>): Exclude<HybridPuzzleType, "mixed"> | null {
  if (Array.isArray(data.choices) && asNonEmptyString(data.correctChoiceId)) return "image-multichoice"
  if (asPositiveInteger(data.count)) return "image-counter"
  if (asPositiveInteger(data.leftCount) && asPositiveInteger(data.rightCount) && asNonEmptyString(data.operation)) {
    return "image-arithmetic"
  }
  if (Array.isArray(data.sequence) && typeof data.missingIndex === "number") return "pattern-puzzle"
  if (Array.isArray(data.pairs)) {
    const firstPair = data.pairs[0]
    if (isRecord(firstPair)) {
      if (isRecord(firstPair.left) && isRecord(firstPair.right)) return "memory-match"
      if (asNonEmptyString(firstPair.left) && asNonEmptyString(firstPair.right)) return "word-pair-matching"
      if (asNonEmptyString(firstPair.word) && asNonEmptyString(firstPair.imageUrl)) return "word-to-picture-matching"
      if (asNonEmptyString(firstPair.sourceImageUrl) && asNonEmptyString(firstPair.targetImageUrl)) {
        return "picture-to-picture-matching"
      }
    }
  }
  if (asNonEmptyString(data.word)) return "word-scramble"
  if (Array.isArray(data.words) && asPositiveInteger(data.gridSize)) return "word-search"
  return null
}

export function resolvePuzzleTypeForTask(
  puzzle: PuzzleForPlay,
  puzzleSetType: HybridPuzzleType,
): {
  resolvedType: Exclude<HybridPuzzleType, "mixed">
  resolutionPolicy: "item-type" | "set-type" | "inferred-data"
} {
  const itemType = normalizePuzzleType(puzzle.type)
  if (itemType && itemType !== "mixed") {
    return {
      resolvedType: itemType,
      resolutionPolicy: "item-type",
    }
  }

  const setType = normalizePuzzleType(puzzleSetType)
  if (setType && setType !== "mixed") {
    return {
      resolvedType: setType,
      resolutionPolicy: "set-type",
    }
  }

  const inferredType = inferPuzzleTypeFromData(puzzle.data ?? {})
  if (inferredType) {
    return {
      resolvedType: inferredType,
      resolutionPolicy: "inferred-data",
    }
  }

  throw new Error(`Unknown puzzle type for puzzle ${puzzle.id}`)
}

function buildImageMultiChoiceTask(puzzle: PuzzleForPlay, objectType: GameObject): ImageMultiChoiceTask {
  const data = isRecord(puzzle.data) ? puzzle.data : {}
  const visualNarration = parseVisualNarrationConfig(data)
  const promptText =
    asNonEmptyString(data.question) ??
    asNonEmptyString(data.prompt) ??
    asNonEmptyString(data.instruction) ??
    "Choose the correct answer"
  const label =
    asNonEmptyString(data.label) ??
    asNonEmptyString(data.title) ??
    asNonEmptyString(data.category) ??
    "Question"
  const imageUrl =
    asNonEmptyString(data.imageUrl) ??
    asNonEmptyString(data.image) ??
    asNonEmptyString(data.visual) ??
    ""
  const declaredCorrectChoiceId =
    asNonEmptyString(data.correctChoiceId) ?? asNonEmptyString(data.answerId)
  const declaredCorrectChoiceText =
    asNonEmptyString(data.correctAnswer) ??
    asNonEmptyString(data.answer) ??
    asNonEmptyString(data.correctOption)

  const rawChoices = Array.isArray(data.choices)
    ? data.choices
    : Array.isArray(data.options)
      ? data.options
      : Array.isArray(data.answers)
        ? data.answers
        : []
  const choices = rawChoices
    .map((entry, index) => {
      if (!isRecord(entry)) return null
      const id =
        asNonEmptyString(entry.id) ??
        asNonEmptyString(entry.choiceId) ??
        asNonEmptyString(entry.key) ??
        `choice-${index + 1}`
      const text =
        asNonEmptyString(entry.text) ??
        asNonEmptyString(entry.label) ??
        asNonEmptyString(entry.title) ??
        asNonEmptyString(entry.value)
      if (!id || !text) return null
      return {
        id,
        text,
        isCorrect: entry.isCorrect === true
      }
    })
    .filter((entry): entry is { id: string; text: string; isCorrect: boolean } => entry !== null)

  const correctChoiceById = declaredCorrectChoiceId
    ? choices.find((choice) => choice.id === declaredCorrectChoiceId)
    : null
  const normalizedDeclaredText = declaredCorrectChoiceText?.trim().toLowerCase() ?? null
  const correctChoiceByText = normalizedDeclaredText
    ? choices.find((choice) => choice.text.trim().toLowerCase() === normalizedDeclaredText)
    : null
  const correctChoiceByFlag = choices.find((choice) => choice.isCorrect)
  const resolvedCorrectChoiceId =
    correctChoiceById?.id ??
    correctChoiceByText?.id ??
    correctChoiceByFlag?.id ??
    null

  if (!resolvedCorrectChoiceId || choices.length < 2) {
    throw new Error(`Invalid image-multichoice payload for puzzle ${puzzle.id}`)
  }

  return {
    id: puzzle.id,
    type: "image-multichoice",
    promptText,
    hintText: "Listen to the question and choose carefully.",
    objectType,
    supportsNarration: true,
    supportsGuidedHint: true,
    label,
    imageUrl,
    visualNarration,
    choices: choices.map((choice) => ({ id: choice.id, text: choice.text })),
    correctChoiceId: resolvedCorrectChoiceId,
  }
}

function buildImageCounterTask(puzzle: PuzzleForPlay, objectType: GameObject): ImageCounterTask {
  const data = isRecord(puzzle.data) ? puzzle.data : {}
  const visualNarration = parseVisualNarrationConfig(data)
  const targetCount = asPositiveInteger(data.count)
  if (!targetCount) {
    throw new Error(`Invalid image-counter payload for puzzle ${puzzle.id}`)
  }

  const promptText = asNonEmptyString(data.instruction) ?? "Count and choose the right number"
  const imageLabel = asNonEmptyString(data.image) ?? objectType.emoji
  const providedOptions = Array.isArray(data.answerOptions)
    ? data.answerOptions.map((option) => asPositiveInteger(option)).filter((option): option is number => option !== null)
    : []
  const answerOptions: number[] = [targetCount]

  for (const option of providedOptions) {
    if (!answerOptions.includes(option)) {
      answerOptions.push(option)
    }
  }

  const fallbackOptions = [
    targetCount - 1,
    targetCount + 1,
    targetCount + 2,
    targetCount - 2,
    1,
  ]
  for (const option of fallbackOptions) {
    if (option > 0 && !answerOptions.includes(option)) {
      answerOptions.push(option)
    }
    if (answerOptions.length >= 3) {
      break
    }
  }

  return {
    id: puzzle.id,
    type: "image-counter",
    promptText,
    hintText: "Count each picture one by one.",
    objectType,
    supportsNarration: true,
    supportsGuidedHint: true,
    visualNarration,
    imageLabel,
    targetCount,
    answerOptions,
    correctAnswer: targetCount,
  }
}

function buildImageArithmeticTask(puzzle: PuzzleForPlay, objectType: GameObject): ImageArithmeticTask {
  const data = isRecord(puzzle.data) ? puzzle.data : {}
  const visualNarration = parseVisualNarrationConfig(data)
  const leftCount = asPositiveInteger(data.leftCount)
  const rightCount = asPositiveInteger(data.rightCount)
  const operation = asNonEmptyString(data.operation)

  if (!leftCount || !rightCount || !operation || !ARITHMETIC_OPERATIONS.has(operation)) {
    throw new Error(`Invalid image-arithmetic payload for puzzle ${puzzle.id}`)
  }

  const defaultPromptText =
    operation === "greater-than"
      ? "Which group has more?"
      : operation === "less-than"
        ? "Which group has fewer?"
        : "Solve the puzzle"
  const promptText = asNonEmptyString(data.instruction) ?? defaultPromptText
  const imageLabel = asNonEmptyString(data.image) ?? objectType.emoji
  const rawChoices = Array.isArray(data.choices) ? data.choices : []
  const parsedChoices = rawChoices
    .map((entry, index) => {
      if (!isRecord(entry)) return null
      const id = asNonEmptyString(entry.id) ?? `choice-${index + 1}`
      const text = asNonEmptyString(entry.text)
      if (!text) return null
      const isCorrect = entry.isCorrect === true
      return { id, text, isCorrect }
    })
    .filter((entry): entry is { id: string; text: string; isCorrect: boolean } => entry !== null)

  if (parsedChoices.length < 2) {
    throw new Error(`Image arithmetic puzzle ${puzzle.id} must include at least two choices`)
  }

  const declaredCorrect = asNonEmptyString(data.correctChoiceId)
  const correctChoiceByFlag = parsedChoices.find((choice) => choice.isCorrect)
  const correctChoice = declaredCorrect
    ? parsedChoices.find((choice) => choice.id === declaredCorrect)
    : correctChoiceByFlag ?? parsedChoices[0]

  if (!correctChoice) {
    throw new Error(`Image arithmetic puzzle ${puzzle.id} is missing a correct choice`)
  }

  return {
    id: puzzle.id,
    type: "image-arithmetic",
    promptText,
    hintText:
      operation === "greater-than"
        ? "Pick the side with more."
        : operation === "less-than"
          ? "Pick the side with fewer."
          : "Work it out step by step before choosing.",
    objectType,
    supportsNarration: true,
    supportsGuidedHint: true,
    visualNarration,
    imageLabel,
    leftCount,
    rightCount,
    operation: operation as ImageArithmeticTask["operation"],
    choices: parsedChoices.map((choice) => ({ id: choice.id, text: choice.text })),
    correctChoiceId: correctChoice.id,
  }
}

function buildPatternPuzzleTask(puzzle: PuzzleForPlay, objectType: GameObject): PatternPuzzleTask {
  const data = isRecord(puzzle.data) ? puzzle.data : {}
  const rawSequence = Array.isArray(data.sequence) ? data.sequence : []
  const sequence = rawSequence
    .map((entry) => asNonEmptyString(entry))
    .filter((entry): entry is string => entry !== null)

  const rawMissingIndex = data.missingIndex
  const missingIndex = typeof rawMissingIndex === "number" ? Math.round(rawMissingIndex) : -1

  const rawChoices = Array.isArray(data.choices) ? data.choices : []
  const choices = rawChoices
    .map((entry) => asNonEmptyString(entry))
    .filter((entry): entry is string => entry !== null)
  const correctChoice = asNonEmptyString(data.correctChoice)

  if (
    sequence.length < 3 ||
    missingIndex < 0 ||
    missingIndex >= sequence.length ||
    choices.length < 2 ||
    !correctChoice ||
    !choices.includes(correctChoice)
  ) {
    throw new Error(`Invalid pattern-puzzle payload for puzzle ${puzzle.id}`)
  }

  return {
    id: puzzle.id,
    type: "pattern-puzzle",
    promptText: "Find the missing piece in the pattern",
    hintText: "Look for what repeats in the sequence.",
    objectType,
    supportsNarration: true,
    supportsGuidedHint: true,
    sequence,
    missingIndex,
    choices,
    correctChoice,
  }
}

function buildMemoryMatchTask(puzzle: PuzzleForPlay, objectType: GameObject): MemoryMatchTask {
  const data = isRecord(puzzle.data) ? puzzle.data : {}
  const rawPairs = Array.isArray(data.pairs) ? data.pairs : []
  const parsedPairs = rawPairs
    .map((entry, index) => {
      if (!isRecord(entry)) return null
      const id = asNonEmptyString(entry.id) ?? `pair-${index + 1}`
      const left = resolveCardContent(entry.left, "Left", index)
      const right = resolveCardContent(entry.right, "Right", index)
      const leftLabel = resolveCardLabel(left, "Left", index)
      const rightLabel = resolveCardLabel(right, "Right", index)
      return {
        id,
        left,
        right,
        leftLabel,
        rightLabel,
      }
    })
    .filter((entry): entry is { id: string; left: MemoryMatchCardContent; right: MemoryMatchCardContent; leftLabel: string; rightLabel: string } => entry !== null)

  if (parsedPairs.length < 2) {
    throw new Error(`Invalid memory-match payload for puzzle ${puzzle.id}`)
  }

  const targetPair = parsedPairs[0]
  const rightOptions = parsedPairs.map((pair) => ({ id: pair.id, label: pair.rightLabel }))

  return {
    id: puzzle.id,
    type: "memory-match",
    promptText: "Match the card with the correct partner",
    hintText: "Pick the partner that belongs with the highlighted card.",
    objectType,
    supportsNarration: true,
    supportsGuidedHint: true,
    pairs: parsedPairs,
    targetPairId: targetPair.id,
    leftPrompt: targetPair.leftLabel,
    rightOptions,
    correctChoiceId: targetPair.id,
  }
}

function buildWordPairMatchingTask(puzzle: PuzzleForPlay, objectType: GameObject): WordPairMatchingTask {
  const data = isRecord(puzzle.data) ? puzzle.data : {}
  const rawPairs = Array.isArray(data.pairs) ? data.pairs : []
  const parsedPairs = rawPairs
    .map((entry, index) => {
      if (!isRecord(entry)) return null
      const id = asNonEmptyString(entry.id) ?? `pair-${index + 1}`
      const left = asNonEmptyString(entry.left)
      const right = asNonEmptyString(entry.right)
      if (!left || !right) return null
      return { id, left, right }
    })
    .filter((entry): entry is { id: string; left: string; right: string } => entry !== null)

  if (parsedPairs.length < 2) {
    throw new Error(`Invalid word-pair-matching payload for puzzle ${puzzle.id}`)
  }

  const targetPair = parsedPairs[0]

  return {
    id: puzzle.id,
    type: "word-pair-matching",
    promptText: asNonEmptyString(data.instruction) ?? "Match the related words",
    hintText: "Choose the word that naturally pairs with the prompt.",
    objectType,
    supportsNarration: true,
    supportsGuidedHint: true,
    targetPairId: targetPair.id,
    leftPrompt: targetPair.left,
    rightOptions: parsedPairs.map((pair) => ({ id: pair.id, text: pair.right })),
    correctChoiceId: targetPair.id,
  }
}

function buildWordScrambleTask(puzzle: PuzzleForPlay, objectType: GameObject): WordScrambleTask {
  const data = isRecord(puzzle.data) ? puzzle.data : {}
  const word = asNonEmptyString(data.word)
  if (!word) {
    throw new Error(`Invalid word-scramble payload for puzzle ${puzzle.id}`)
  }

  const scrambledWord = mutateWord(word).toUpperCase()
  const answerOptions = makeTwoOptions(word.toUpperCase(), mutateWord(word).toUpperCase())

  return {
    id: puzzle.id,
    type: "word-scramble",
    promptText: "Unscramble the word",
    hintText: "Say each letter sound slowly.",
    objectType,
    supportsNarration: true,
    supportsGuidedHint: true,
    scrambledWord,
    answerOptions,
    correctAnswer: word.toUpperCase(),
  }
}

function buildWordSearchTask(puzzle: PuzzleForPlay, objectType: GameObject): WordSearchTask {
  const data = isRecord(puzzle.data) ? puzzle.data : {}
  const words = (Array.isArray(data.words) ? data.words : [])
    .map((entry) => asNonEmptyString(entry))
    .filter((entry): entry is string => entry !== null)
    .map((entry) => entry.toUpperCase())
  const gridSize = asPositiveInteger(data.gridSize)

  if (!gridSize || words.length < 1) {
    throw new Error(`Invalid word-search payload for puzzle ${puzzle.id}`)
  }

  const firstWord = words[0]
  const fallbackWord = words[1] ?? mutateWord(firstWord)
  const answerOptions = makeTwoOptions(firstWord, fallbackWord)
  const seed = firstWord.replace(/[^A-Z]/g, "")
  const filler = seed.length > 0 ? seed : "PUZZLE"
  const gridRows = Array.from({ length: Math.min(8, gridSize) }).map((_, rowIndex) => {
    const chars = Array.from({ length: Math.min(8, gridSize) }).map((__, colIndex) => {
      const pointer = (rowIndex * Math.min(8, gridSize) + colIndex) % filler.length
      return filler[pointer] ?? "A"
    })
    return chars.join(" ")
  })

  return {
    id: puzzle.id,
    type: "word-search",
    promptText: "Find the listed word in the grid",
    hintText: "Scan row by row for the first letter.",
    objectType,
    supportsNarration: true,
    supportsGuidedHint: true,
    words,
    gridSize,
    gridRows,
    answerOptions,
    correctAnswer: firstWord,
  }
}

function buildWordToPictureMatchingTask(
  puzzle: PuzzleForPlay,
  objectType: GameObject,
): WordToPictureMatchingTask {
  const data = isRecord(puzzle.data) ? puzzle.data : {}
  const visualNarration = parseVisualNarrationConfig(data)
  const rawPairs = Array.isArray(data.pairs) ? data.pairs : []
  const pairs = rawPairs
    .map((entry, index) => {
      if (!isRecord(entry)) return null
      const id = asNonEmptyString(entry.id) ?? `pair-${index + 1}`
      const word = asNonEmptyString(entry.word)
      const imageUrl = asNonEmptyString(entry.imageUrl)
      if (!word || !imageUrl) return null
      return { id, word, imageUrl }
    })
    .filter((entry): entry is { id: string; word: string; imageUrl: string } => entry !== null)

  if (pairs.length < 2) {
    throw new Error(`Invalid word-to-picture-matching payload for puzzle ${puzzle.id}`)
  }

  const target = pairs[0]

  return {
    id: puzzle.id,
    type: "word-to-picture-matching",
    promptText: asNonEmptyString(data.instruction) ?? "Pick the picture for the word",
    hintText: "Look at each image and match the meaning of the word.",
    objectType,
    supportsNarration: true,
    supportsGuidedHint: false,
    visualNarration,
    targetWord: target.word,
    pairs,
    choices: pairs.map((pair) => ({ id: pair.id, imageUrl: pair.imageUrl })),
    correctChoiceId: target.id,
  }
}

function buildPictureToPictureMatchingTask(
  puzzle: PuzzleForPlay,
  objectType: GameObject,
): PictureToPictureMatchingTask {
  const data = isRecord(puzzle.data) ? puzzle.data : {}
  const visualNarration = parseVisualNarrationConfig(data)
  const rawPairs = Array.isArray(data.pairs) ? data.pairs : []
  const pairs = rawPairs
    .map((entry, index) => {
      if (!isRecord(entry)) return null
      const id = asNonEmptyString(entry.id) ?? `pair-${index + 1}`
      const sourceImageUrl = asNonEmptyString(entry.sourceImageUrl)
      const targetImageUrl = asNonEmptyString(entry.targetImageUrl)
      if (!sourceImageUrl || !targetImageUrl) return null
      return { id, sourceImageUrl, targetImageUrl }
    })
    .filter((entry): entry is { id: string; sourceImageUrl: string; targetImageUrl: string } => entry !== null)

  if (pairs.length < 1) {
    throw new Error(`Invalid picture-to-picture-matching payload for puzzle ${puzzle.id}`)
  }

  const target = pairs[0]

  return {
    id: puzzle.id,
    type: "picture-to-picture-matching",
    promptText: asNonEmptyString(data.instruction) ?? "Pick the picture that matches",
    hintText: "Compare key details before choosing.",
    objectType,
    supportsNarration: true,
    supportsGuidedHint: false,
    visualNarration,
    pairs,
    sourceImageUrl: target.sourceImageUrl,
    choices: pairs.map((pair) => ({ id: pair.id, imageUrl: pair.targetImageUrl })),
    correctChoiceId: target.id,
  }
}

function buildTaskForResolvedType(
  resolvedType: Exclude<HybridPuzzleType, "mixed">,
  puzzle: PuzzleForPlay,
  objectType: GameObject,
): ConcretePuzzleTask {
  switch (resolvedType) {
    case "image-multichoice":
      return buildImageMultiChoiceTask(puzzle, objectType)
    case "image-counter":
      return buildImageCounterTask(puzzle, objectType)
    case "image-arithmetic":
      return buildImageArithmeticTask(puzzle, objectType)
    case "pattern-puzzle":
      return buildPatternPuzzleTask(puzzle, objectType)
    case "memory-match":
      return buildMemoryMatchTask(puzzle, objectType)
    case "word-pair-matching":
      return buildWordPairMatchingTask(puzzle, objectType)
    case "word-scramble":
      return buildWordScrambleTask(puzzle, objectType)
    case "word-search":
      return buildWordSearchTask(puzzle, objectType)
    case "word-to-picture-matching":
      return buildWordToPictureMatchingTask(puzzle, objectType)
    case "picture-to-picture-matching":
      return buildPictureToPictureMatchingTask(puzzle, objectType)
  }
}

export function mapPuzzleToTask(puzzleSet: PuzzleSetForPlay, puzzleIndex: number, gameData: GameData): PuzzleTask {
  const puzzle = puzzleSet.puzzles[puzzleIndex]
  const objectType = normalizeObjectType(gameData)

  if (!puzzle) {
    throw new Error(`Puzzle at index ${puzzleIndex} is missing from set ${puzzleSet.id}`)
  }

  const { resolvedType, resolutionPolicy } = resolvePuzzleTypeForTask(puzzle, puzzleSet.puzzleType)
  const resolvedTask = buildTaskForResolvedType(resolvedType, puzzle, objectType)

  const shouldReturnMixedTask = puzzle.type === "mixed" || puzzleSet.puzzleType === "mixed"
  if (!shouldReturnMixedTask) {
    return resolvedTask
  }

  const mixedTask: MixedPuzzleTask = {
    id: puzzle.id,
    type: "mixed",
    promptText: resolvedTask.promptText,
    hintText: resolvedTask.hintText,
    objectType,
    supportsNarration: resolvedTask.supportsNarration,
    supportsGuidedHint: resolvedTask.supportsGuidedHint,
    resolvedType,
    resolvedTask,
    resolutionPolicy,
  }

  return mixedTask
}

export function getPuzzleAnswerKey(answer: PuzzleAnswer | null | undefined): string | null {
  if (!answer) return null
  return `${answer.kind}:${String(answer.value)}`
}

function normalizeAnswerText(value: string): string {
  return value.trim().toLowerCase()
}

export function isTaskAnswerCorrect(task: PuzzleTask, answer: PuzzleAnswer): boolean {
  if (task.type === "mixed") {
    return isTaskAnswerCorrect(task.resolvedTask, answer)
  }

  switch (task.type) {
    case "image-counter":
      return answer.kind === "number" && answer.value === task.correctAnswer
    case "image-multichoice":
      return answer.kind === "choice" && answer.value === task.correctChoiceId
    case "image-arithmetic":
      return answer.kind === "choice" && answer.value === task.correctChoiceId
    case "pattern-puzzle":
      return answer.kind === "text" && normalizeAnswerText(answer.value) === normalizeAnswerText(task.correctChoice)
    case "memory-match":
      return answer.kind === "choice" && answer.value === task.correctChoiceId
    case "word-pair-matching":
      return answer.kind === "choice" && answer.value === task.correctChoiceId
    case "word-scramble":
      return answer.kind === "text" && normalizeAnswerText(answer.value) === normalizeAnswerText(task.correctAnswer)
    case "word-search":
      return answer.kind === "text" && normalizeAnswerText(answer.value) === normalizeAnswerText(task.correctAnswer)
    case "word-to-picture-matching":
      return answer.kind === "choice" && answer.value === task.correctChoiceId
    case "picture-to-picture-matching":
      return answer.kind === "choice" && answer.value === task.correctChoiceId
  }
}

export function getTaskFeedback(task: PuzzleTask): {
  correctLabel: string
  hintText?: string
  objectType?: GameObject
} {
  if (task.type === "mixed") {
    return getTaskFeedback(task.resolvedTask)
  }

  switch (task.type) {
    case "image-counter":
      return {
        correctLabel: `${task.correctAnswer}`,
        hintText: task.hintText,
        objectType: task.objectType,
      }
    case "image-multichoice": {
      const correctChoice = task.choices.find((choice) => choice.id === task.correctChoiceId)
      return {
        correctLabel: correctChoice?.text ?? "the correct option",
        hintText: task.hintText,
      }
    }
    case "image-arithmetic": {
      const correctChoice = task.choices.find((choice) => choice.id === task.correctChoiceId)
      return {
        correctLabel: correctChoice?.text ?? "the right answer",
        hintText: task.hintText,
      }
    }
    case "pattern-puzzle":
      return {
        correctLabel: task.correctChoice,
        hintText: task.hintText,
      }
    case "memory-match": {
      const correctChoice = task.rightOptions.find((option) => option.id === task.correctChoiceId)
      return {
        correctLabel: correctChoice?.label ?? "the matching card",
        hintText: task.hintText,
      }
    }
    case "word-pair-matching": {
      const correctChoice = task.rightOptions.find((option) => option.id === task.correctChoiceId)
      return {
        correctLabel: correctChoice?.text ?? "the matching word",
        hintText: task.hintText,
      }
    }
    case "word-scramble":
      return {
        correctLabel: task.correctAnswer,
        hintText: task.hintText,
      }
    case "word-search":
      return {
        correctLabel: task.correctAnswer,
        hintText: task.hintText,
      }
    case "word-to-picture-matching":
      return {
        correctLabel: task.targetWord,
        hintText: task.hintText,
      }
    case "picture-to-picture-matching":
      return {
        correctLabel: "the matching picture",
        hintText: task.hintText,
      }
  }
}

export function getTaskNarrationPlan(task: PuzzleTask): {
  promptText: string
  options: Array<{ key: string; text: string }>
} | null {
  const effectiveTask = task.type === "mixed" ? task.resolvedTask : task

  if (!effectiveTask.supportsNarration) {
    return null
  }

  switch (effectiveTask.type) {
    case "image-counter":
      return {
        promptText: effectiveTask.promptText,
        options: effectiveTask.answerOptions.map((option) => ({
          key: getPuzzleAnswerKey({ kind: "number", value: option }) ?? `option-${option}`,
          text: `${option}`,
        })),
      }
    case "image-multichoice":
      return {
        promptText: effectiveTask.promptText,
        options: effectiveTask.choices.map((choice) => ({
          key: getPuzzleAnswerKey({ kind: "choice", value: choice.id }) ?? `choice-${choice.id}`,
          text: choice.text,
        })),
      }
    case "image-arithmetic":
      return {
        promptText: effectiveTask.promptText,
        options: effectiveTask.choices.map((choice) => ({
          key: getPuzzleAnswerKey({ kind: "choice", value: choice.id }) ?? `choice-${choice.id}`,
          text: choice.text,
        })),
      }
    case "pattern-puzzle":
      return {
        promptText: effectiveTask.promptText,
        options: effectiveTask.choices.map((choice) => ({
          key: getPuzzleAnswerKey({ kind: "text", value: choice }) ?? `choice-${choice}`,
          text: choice,
        })),
      }
    case "memory-match":
      return {
        promptText: effectiveTask.promptText,
        options: effectiveTask.rightOptions.map((choice) => ({
          key: getPuzzleAnswerKey({ kind: "choice", value: choice.id }) ?? `choice-${choice.id}`,
          text: choice.label,
        })),
      }
    case "word-pair-matching":
      return {
        promptText: effectiveTask.promptText,
        options: effectiveTask.rightOptions.map((choice) => ({
          key: getPuzzleAnswerKey({ kind: "choice", value: choice.id }) ?? `choice-${choice.id}`,
          text: choice.text,
        })),
      }
    case "word-scramble":
      return {
        promptText: effectiveTask.promptText,
        options: effectiveTask.answerOptions.map((choice) => ({
          key: getPuzzleAnswerKey({ kind: "text", value: choice }) ?? `choice-${choice}`,
          text: choice,
        })),
      }
    case "word-search":
      return {
        promptText: effectiveTask.promptText,
        options: effectiveTask.answerOptions.map((choice) => ({
          key: getPuzzleAnswerKey({ kind: "text", value: choice }) ?? `choice-${choice}`,
          text: choice,
        })),
      }
    case "word-to-picture-matching":
      return {
        promptText: effectiveTask.promptText,
        options: effectiveTask.choices.map((choice, index) => ({
          key: getPuzzleAnswerKey({ kind: "choice", value: choice.id }) ?? `choice-${choice.id}`,
          text: `${effectiveTask.targetWord} option ${index + 1}`,
        })),
      }
    case "picture-to-picture-matching":
      return null
  }
}

export function canShowTaskGuidedHint(task: PuzzleTask): boolean {
  if (task.type === "mixed") {
    return task.resolvedTask.supportsGuidedHint
  }
  return task.supportsGuidedHint
}


