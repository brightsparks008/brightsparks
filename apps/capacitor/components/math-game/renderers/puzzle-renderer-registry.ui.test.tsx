import { act, fireEvent, render, screen } from "@testing-library/react"
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react"
import { renderPuzzleTaskByType } from "@/components/math-game/renderers/puzzle-renderer-registry"
import type { ImageArithmeticTask, MemoryMatchTask, PuzzleAnswer } from "@/types/game-types"

jest.mock("framer-motion", () => {
  const React = require("react") as typeof import("react")
  const makeMotionComponent = (tag: ElementType) => {
    return React.forwardRef<HTMLElement, ComponentPropsWithoutRef<"div"> & Record<string, unknown>>(
      ({ children, ...props }: { children?: ReactNode } & Record<string, unknown>, ref) => {
        const { initial, animate, exit, transition, whileHover, whileTap, layout, ...domProps } = props
        void initial
        void animate
        void exit
        void transition
        void whileHover
        void whileTap
        void layout
        return React.createElement(tag, { ...domProps, ref }, children)
      },
    )
  }

  return {
    motion: {
      div: makeMotionComponent("div"),
      button: makeMotionComponent("button"),
      p: makeMotionComponent("p"),
      span: makeMotionComponent("span"),
    },
    AnimatePresence: ({ children }: { children?: ReactNode }) => children,
    useReducedMotion: () => false,
  }
})

jest.mock("@/components/math-game/shared-ui", () => ({
  VisualObjects: ({ count }: { count: number }) => <div data-testid="visual-objects">{count}</div>,
}))

function buildCompareTask(): ImageArithmeticTask {
  return {
    id: "arith-1",
    type: "image-arithmetic",
    promptText: "Which group has more stars?",
    hintText: "Helpful bottom hint",
    objectType: { emoji: "⭐", singular: "star", plural: "stars" },
    supportsNarration: true,
    supportsGuidedHint: true,
    imageLabel: "⭐",
    leftCount: 4,
    rightCount: 2,
    operation: "greater-than",
    choices: [
      { id: "left", text: "Left" },
      { id: "right", text: "Right" },
    ],
    correctChoiceId: "left",
  }
}

function buildMemoryMatchTask(): MemoryMatchTask {
  return {
    id: "memory-1",
    type: "memory-match",
    promptText: "Match the cards",
    hintText: "Find each partner.",
    objectType: { emoji: "⭐", singular: "star", plural: "stars" },
    supportsNarration: true,
    supportsGuidedHint: true,
    pairs: [
      {
        id: "sun",
        left: { mode: "text", value: "Sun" },
        right: { mode: "text", value: "Day" },
        leftLabel: "Sun",
        rightLabel: "Day",
      },
      {
        id: "moon",
        left: { mode: "emoji", value: "🌙" },
        right: { mode: "image", value: "/night.png" },
        leftLabel: "🌙",
        rightLabel: "Right image 2",
      },
    ],
    targetPairId: "sun",
    leftPrompt: "Sun",
    rightOptions: [
      { id: "sun", label: "Day" },
      { id: "moon", label: "Night" },
    ],
    correctChoiceId: "sun",
  }
}

function renderMemoryMatchTask(onAnswer: (answer: PuzzleAnswer) => void = () => undefined) {
  return render(
    renderPuzzleTaskByType("memory-match", {
      task: buildMemoryMatchTask(),
      isAnimating: false,
      onAnswer,
      disabled: false,
      showResult: false,
      selectedAnswer: null,
      shouldBounce: false,
      shouldSpinEmojis: false,
      shouldFlyUpEmojis: false,
      shouldShakeEmojis: false,
      showGuidedHint: false,
      isPreReaderMode: false,
      isPromptNarrating: false,
      activeNarratedOptionKey: null,
      onRepeatPrompt: undefined,
      onVisualItemPress: () => undefined,
    }),
  )
}

describe("Puzzle renderer cleanup", () => {
  test("keeps replay audio button while removing helper badge/hints", () => {
    const onRepeatPrompt = jest.fn()

    render(
      renderPuzzleTaskByType("image-arithmetic", {
        task: buildCompareTask(),
        isAnimating: false,
        onAnswer: () => undefined,
        disabled: false,
        showResult: false,
        selectedAnswer: null,
        shouldBounce: false,
        shouldSpinEmojis: false,
        shouldFlyUpEmojis: false,
        shouldShakeEmojis: false,
        showGuidedHint: true,
        isPreReaderMode: true,
        isPromptNarrating: false,
        activeNarratedOptionKey: null,
        onRepeatPrompt,
        onVisualItemPress: () => undefined,
      }),
    )

    expect(screen.queryByText("Add it up!")).not.toBeInTheDocument()
    expect(screen.queryByText("Tap a group on the left")).not.toBeInTheDocument()
    expect(screen.queryByText("Helpful bottom hint")).not.toBeInTheDocument()

    fireEvent.click(screen.getByLabelText("Repeat question"))
    expect(onRepeatPrompt).toHaveBeenCalledTimes(1)
  })

  test("shows replay audio button whenever prompt narration is available", () => {
    const onRepeatPrompt = jest.fn()

    render(
      renderPuzzleTaskByType("image-arithmetic", {
        task: buildCompareTask(),
        isAnimating: false,
        onAnswer: () => undefined,
        disabled: false,
        showResult: false,
        selectedAnswer: null,
        shouldBounce: false,
        shouldSpinEmojis: false,
        shouldFlyUpEmojis: false,
        shouldShakeEmojis: false,
        showGuidedHint: false,
        isPreReaderMode: false,
        isPromptNarrating: false,
        activeNarratedOptionKey: null,
        onRepeatPrompt,
        onVisualItemPress: () => undefined,
      }),
    )

    fireEvent.click(screen.getByLabelText("Repeat question"))
    expect(onRepeatPrompt).toHaveBeenCalledTimes(1)
  })

  test("renders dense image arithmetic groups as scaled images", () => {
    const denseTask: ImageArithmeticTask = {
      ...buildCompareTask(),
      id: "arith-dense-images",
      promptText: "How many altogether?",
      imageLabel: "/images/mascot-icon.webp",
      leftCount: 9,
      rightCount: 12,
      operation: "add",
      choices: [
        { id: "choice-21", text: "21" },
        { id: "choice-18", text: "18" },
      ],
      correctChoiceId: "choice-21",
    }

    const { container } = render(
      renderPuzzleTaskByType("image-arithmetic", {
        task: denseTask,
        isAnimating: false,
        onAnswer: () => undefined,
        disabled: false,
        showResult: false,
        selectedAnswer: null,
        shouldBounce: false,
        shouldSpinEmojis: false,
        shouldFlyUpEmojis: false,
        shouldShakeEmojis: false,
        showGuidedHint: false,
        isPreReaderMode: false,
        isPromptNarrating: false,
        activeNarratedOptionKey: null,
        onRepeatPrompt: undefined,
        onVisualItemPress: () => undefined,
      }),
    )

    const renderedImages = container.querySelectorAll('img[src="/images/mascot-icon.webp"]')
    expect(renderedImages).toHaveLength(21)
    expect(screen.queryByTestId("visual-objects")).not.toBeInTheDocument()
  })

  describe("memory-match renderer", () => {
    beforeEach(() => {
      jest.useFakeTimers()
    })

    afterEach(() => {
      act(() => {
        jest.runOnlyPendingTimers()
      })
      jest.useRealTimers()
    })

    test("shows every card face up during the opening preview", () => {
      renderMemoryMatchTask()

      expect(screen.getByText("Sun")).toBeInTheDocument()
      expect(screen.getByText("Day")).toBeInTheDocument()
      expect(screen.getByTestId("memory-card-moon-left")).toHaveTextContent("🌙")
      expect(screen.getByRole("img", { name: "Right image 2" })).toHaveAttribute("src", "/night.png")
      expect(screen.getByTestId("memory-card-sun-left")).toHaveAttribute("data-face", "up")
      expect(screen.getByTestId("memory-card-moon-right")).toHaveAttribute("data-face", "up")
    })

    test("ignores taps during preview and flips unmatched cards down after 2 seconds", () => {
      const onAnswer = jest.fn()
      renderMemoryMatchTask(onAnswer)

      fireEvent.click(screen.getByTestId("memory-card-sun-left"))
      fireEvent.click(screen.getByTestId("memory-card-sun-right"))
      expect(onAnswer).not.toHaveBeenCalled()

      act(() => {
        jest.advanceTimersByTime(2000)
      })

      expect(screen.getByTestId("memory-card-sun-left")).toHaveAttribute("data-face", "down")
      expect(screen.getByTestId("memory-card-sun-right")).toHaveAttribute("data-face", "down")
      expect(screen.queryByText("Sun")).not.toBeInTheDocument()
    })

    test("keeps a matched pair visible without submitting until all pairs are matched", () => {
      const onAnswer = jest.fn()
      renderMemoryMatchTask(onAnswer)

      act(() => {
        jest.advanceTimersByTime(2000)
      })

      fireEvent.click(screen.getByTestId("memory-card-sun-left"))
      fireEvent.click(screen.getByTestId("memory-card-sun-right"))

      expect(screen.getByTestId("memory-card-sun-left")).toHaveAttribute("data-face", "up")
      expect(screen.getByTestId("memory-card-sun-right")).toHaveAttribute("data-matched", "true")
      expect(onAnswer).not.toHaveBeenCalled()
    })

    test("flips a mismatched pair back down after the mismatch delay", () => {
      renderMemoryMatchTask()

      act(() => {
        jest.advanceTimersByTime(2000)
      })

      fireEvent.click(screen.getByTestId("memory-card-sun-left"))
      fireEvent.click(screen.getByTestId("memory-card-moon-right"))

      expect(screen.getByTestId("memory-card-sun-left")).toHaveAttribute("data-face", "up")
      expect(screen.getByTestId("memory-card-moon-right")).toHaveAttribute("data-face", "up")

      act(() => {
        jest.advanceTimersByTime(650)
      })

      expect(screen.getByTestId("memory-card-sun-left")).toHaveAttribute("data-face", "down")
      expect(screen.getByTestId("memory-card-moon-right")).toHaveAttribute("data-face", "down")
    })

    test("submits the correct answer exactly once after all pairs are matched", () => {
      const onAnswer = jest.fn()
      renderMemoryMatchTask(onAnswer)

      act(() => {
        jest.advanceTimersByTime(2000)
      })

      fireEvent.click(screen.getByTestId("memory-card-sun-left"))
      fireEvent.click(screen.getByTestId("memory-card-sun-right"))
      fireEvent.click(screen.getByTestId("memory-card-moon-left"))
      fireEvent.click(screen.getByTestId("memory-card-moon-right"))

      expect(onAnswer).toHaveBeenCalledTimes(1)
      expect(onAnswer).toHaveBeenCalledWith({ kind: "choice", value: "sun" })
    })
  })
})
