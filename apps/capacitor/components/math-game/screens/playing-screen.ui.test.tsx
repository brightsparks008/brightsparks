import { fireEvent, render, screen } from "@testing-library/react"
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react"
import { PlayingScreen } from "@/components/math-game/screens/playing-screen"
import type { ImageCounterTask } from "@/types/game-types"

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

jest.mock("@/components/math-game/renderers/puzzle-renderer-registry", () => ({
  renderPuzzleTaskByType: jest.fn(() => <div data-testid="renderer-output">renderer</div>),
}))

function buildTask(): ImageCounterTask {
  return {
    id: "task-1",
    type: "image-counter",
    promptText: "Count the stars",
    hintText: "Count carefully",
    objectType: { emoji: "⭐", singular: "star", plural: "stars" },
    supportsNarration: true,
    supportsGuidedHint: true,
    imageLabel: "⭐",
    targetCount: 3,
    answerOptions: [1, 2, 3],
    correctAnswer: 3,
  }
}

describe("PlayingScreen UI", () => {
  test("does not render top encouragement hint panel and exposes settings trigger", () => {
    const onOpenSettings = jest.fn()

    render(
      <PlayingScreen
        isPlaying
        selectedLevelLabel="Level 1"
        selectedPuzzleSetTitle="Set A"
        selectedPuzzleTypeLabel="Counter"
        selectedPersona="little-explorers"
        currentLevelRunPoints={2}
        levelRunStarsRemaining={2}
        maxLevelRunStars={5}
        streak={0}
        totalQuestions={1}
        maxQuestions={5}
        task={buildTask()}
        objectsAnimating={false}
        gameState="playing"
        selectedAnswer={null}
        shouldBounceCard={false}
        shouldShowSpinAnimation={false}
        shouldShowFlyUpAnimation={false}
        shouldShowShakeAnimation={false}
        showGuidedHint
        streakMilestoneHit={null}
        questionTimeRemainingSeconds={null}
        questionTimerLabel={null}
        showQuestionTimer={false}
        isQuestionTimerWarning={false}
        hasQuestionTimerExpired={false}
        onBack={() => undefined}
        onOpenSettings={onOpenSettings}
        onAnswer={() => undefined}
        onVisualItemPress={() => undefined}
      />,
    )

    expect(screen.queryByText("Look carefully! You can do it!")).not.toBeInTheDocument()

    fireEvent.click(screen.getByLabelText("Open settings"))
    expect(onOpenSettings).toHaveBeenCalledTimes(1)
  })
})
