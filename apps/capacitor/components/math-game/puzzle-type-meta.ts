import type { HybridPuzzleType } from "@/lib/hybrid/types"

type PuzzleTypeMeta = {
  label: string
  shortLabel: string
  icon: string
}

const DEFAULT_META: PuzzleTypeMeta = {
  label: "Mixed Practice",
  shortLabel: "Mixed",
  icon: "•",
}

const META_BY_TYPE: Record<HybridPuzzleType, PuzzleTypeMeta> = {
  mixed: DEFAULT_META,
  "image-multichoice": {
    label: "Image Choice",
    shortLabel: "Choice",
    icon: "◌",
  },
  "memory-match": {
    label: "Memory Match",
    shortLabel: "Memory",
    icon: "□",
  },
  "pattern-puzzle": {
    label: "Pattern Puzzle",
    shortLabel: "Pattern",
    icon: "↺",
  },
  "word-pair-matching": {
    label: "Word Pair Match",
    shortLabel: "Pairs",
    icon: "⇄",
  },
  "word-scramble": {
    label: "Word Scramble",
    shortLabel: "Scramble",
    icon: "↯",
  },
  "word-search": {
    label: "Word Search",
    shortLabel: "Search",
    icon: "⌕",
  },
  "word-to-picture-matching": {
    label: "Word to Picture",
    shortLabel: "Picture",
    icon: "◫",
  },
  "picture-to-picture-matching": {
    label: "Picture Match",
    shortLabel: "Picture",
    icon: "▣",
  },
  "image-counter": {
    label: "Image Counter",
    shortLabel: "Count",
    icon: "#",
  },
  "image-arithmetic": {
    label: "Image Arithmetic",
    shortLabel: "Math",
    icon: "+",
  },
}

export function getPuzzleTypeMeta(puzzleType: HybridPuzzleType | string | null | undefined): PuzzleTypeMeta {
  if (!puzzleType) {
    return DEFAULT_META
  }

  return META_BY_TYPE[puzzleType as HybridPuzzleType] ?? DEFAULT_META
}

