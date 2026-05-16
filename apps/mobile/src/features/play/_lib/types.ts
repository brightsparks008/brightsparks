import type { MobilePuzzle, PerformanceTier, SupportedPuzzleType } from "@repo/convex/functions";

export type KnownPuzzleType = SupportedPuzzleType;
export type PlayFeedbackState = "correct" | "wrong";
export type PlayQuestionState = "idle" | PlayFeedbackState;
export type SessionEndReason = "completed" | "out_of_lives";

export type PlayQuestionResult = {
  puzzleId: string;
  puzzleType: SupportedPuzzleType;
  isCorrect: boolean;
  responseKey?: string;
};

export type PlayPuzzle = Omit<MobilePuzzle, "data" | "type"> & {
  type: string;
  data: unknown;
};

export type TypedPuzzle<TData, TType extends string = string> = Omit<
  PlayPuzzle,
  "data" | "type"
> & {
  type: TType;
  data: TData;
};

export type ImageMultiChoiceData = {
  question: string;
  label: string;
  imageUrl: string;
  correctChoiceId: string;
  choices: Array<{ id: string; text: string }>;
};

export type MemoryMatchValue = string | { mode?: string; value?: string };

export type MemoryMatchData = {
  pairs: Array<{ id: string; left: MemoryMatchValue; right: MemoryMatchValue }>;
  shuffleCards: boolean;
};

export type PatternPuzzleData = {
  sequence: string[];
  missingIndex: number;
  choices: string[];
  correctChoice: string;
};

export type WordPairMatchingData = {
  instruction: string | null;
  pairs: Array<{ id: string; left: string; right: string }>;
};

export type WordScrambleData = {
  word: string;
  hint: string;
};

export type WordSearchData = {
  grid: string[][];
  words: string[];
};

export type WordToPicturePair = {
  id: string;
  word: string;
  imageUrl: string;
};

export type WordToPictureMatchingData = {
  instruction: string | null;
  pairs: WordToPicturePair[];
};

export type PictureToPicturePair = {
  id: string;
  sourceImageUrl: string;
  targetImageUrl: string;
};

export type PictureToPictureMatchingData = {
  instruction: string | null;
  pairs: PictureToPicturePair[];
};

export type ImageCounterData = {
  image: string;
  count: number;
  instruction: string | null;
};

export type ImageArithmeticOperation =
  | "add"
  | "subtract"
  | "multiply"
  | "divide"
  | "greater-than"
  | "less-than";

export type ImageArithmeticData = {
  instruction: string | null;
  image: string;
  leftCount: number;
  rightCount: number;
  operation: ImageArithmeticOperation;
  choices: Array<{ id: string; text: string; isCorrect: boolean }>;
};

export type QuestionEvaluationPayload = {
  responseKey?: string;
  consumeLifeOnly?: boolean;
};

export type EvaluationRendererProps<
  TData,
  TType extends SupportedPuzzleType = SupportedPuzzleType
> = {
  puzzle: TypedPuzzle<TData, TType>;
  isLocked: boolean;
  feedbackState?: PlayFeedbackState | null | undefined;
  responseKey?: string | undefined;
  onQuestionCorrect: (result: QuestionEvaluationPayload) => void;
  onQuestionWrong: (result: QuestionEvaluationPayload) => void;
};

export type CompletionRendererProps<TData, TType extends string = string> = {
  puzzle: TypedPuzzle<TData, TType>;
  onCompletionChange: (isComplete: boolean) => void;
};

export type EvaluationEvent = {
  id: number;
  puzzleId: string;
  feedbackState: PlayFeedbackState;
  shouldAutoFinish: boolean;
};

export type PerformanceSummary = {
  performanceTier: PerformanceTier;
  accuracy: number;
  correctAnswers: number;
  wrongAnswers: number;
};
