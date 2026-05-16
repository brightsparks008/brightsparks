import { fireEvent, render, screen } from "@testing-library/react"
import type { ComponentPropsWithoutRef, ElementType } from "react"
import type { ReactNode } from "react"
import type { LevelNode } from "@/lib/hybrid/types"
import { LevelMapScreen } from "@/components/math-game/screens/level-map-screen"

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ src, alt }: { src: string; alt: string }) => {
    const React = require("react") as typeof import("react")
    return React.createElement("img", { src, alt })
  },
}))

jest.mock("framer-motion", () => {
  const React = require("react") as typeof import("react")
  const makeMotionComponent = (tag: ElementType) => {
    return React.forwardRef<HTMLElement, ComponentPropsWithoutRef<"div"> & Record<string, unknown>>(
      ({ children, ...props }: { children?: ReactNode } & Record<string, unknown>, ref) => {
        const { initial, animate, exit, transition, whileHover, whileTap, ...domProps } = props
        void initial
        void animate
        void exit
        void transition
        void whileHover
        void whileTap
        return React.createElement(tag, { ...domProps, ref }, children)
      },
    )
  }

  return {
    motion: {
      div: makeMotionComponent("div"),
      button: makeMotionComponent("button"),
      span: makeMotionComponent("span"),
      path: makeMotionComponent("path"),
      circle: makeMotionComponent("circle"),
      svg: makeMotionComponent("svg"),
    },
    AnimatePresence: ({ children }: { children?: ReactNode }) => children,
  }
})

jest.mock("@/hooks/use-screen-size", () => ({
  useScreenSize: () => ({
    width: 1200,
    height: 800,
    isPortrait: false,
    isLandscape: true,
    isMobile: false,
    isTablet: false,
    isDesktop: true,
  }),
}))

jest.mock("@/components/math-game/shared-ui", () => ({
  SceneBackground: () => null,
  getLevelMapLayout: () => ({
    stops: [
      { x: 10, y: 82 },
      { x: 30, y: 70 },
      { x: 50, y: 60 },
      { x: 70, y: 70 },
      { x: 90, y: 82 },
    ],
    path: "M 10 82 C 30 70, 70 70, 90 82",
  }),
  getGradeCalibrationStops: () => [
    { x: 10, y: 82 },
    { x: 30, y: 70 },
    { x: 50, y: 60 },
    { x: 70, y: 70 },
    { x: 90, y: 82 },
  ],
  getGradeCalibrationPath: () => "M 10 82 C 30 70, 70 70, 90 82",
}))

describe("LevelMapScreen", () => {
  const baseLevel: LevelNode = {
    id: "level_1",
    name: "Topic 1",
    levelOrder: 1,
    legacyGradeLevel: "1",
    mapIcon: null,
    isLocked: false,
    topics: [],
  }

  test("shows done indicator for completed level and keeps it clickable", () => {
    const onSelectLevel = jest.fn()
    render(
      <LevelMapScreen
        selectedPathName="Little Explorers"
        availableLevels={[
          {
            ...baseLevel,
            progress: { bestStarsEarned: 4, lastStarsEarned: 4 },
          },
        ]}
        onSelectLevel={onSelectLevel}
        onBackToPaths={() => undefined}
      />,
    )

    const doneLabel = screen.getByText("Topic 1 Done")
    const levelButton = doneLabel.closest("button")
    expect(levelButton?.hasAttribute("disabled")).toBe(false)

    fireEvent.click(levelButton as HTMLElement)
    expect(onSelectLevel).toHaveBeenCalledWith("level_1")
  })

  test("shows try again state for 3 stars or below and no done label", () => {
    render(
      <LevelMapScreen
        selectedPathName="Little Explorers"
        availableLevels={[
          {
            ...baseLevel,
            progress: { bestStarsEarned: 3, lastStarsEarned: 3 },
          },
        ]}
        onSelectLevel={() => undefined}
        onBackToPaths={() => undefined}
      />,
    )

    expect(screen.queryByText("Topic 1 Done")).not.toBeInTheDocument()
    expect(screen.getByText("T1")).toBeInTheDocument()

    const retryLabel = screen.getByText("Topic 1 Try Again")
    expect(retryLabel.className).toContain("bg-orange-500/90")
  })

  test("keeps locked nodes disabled and only shows lock state", () => {
    render(
      <LevelMapScreen
        selectedPathName="Little Explorers"
        availableLevels={[{ ...baseLevel, id: "level_1", isLocked: true, progress: { bestStarsEarned: 5, lastStarsEarned: 5 } }]}
        onSelectLevel={() => undefined}
        onBackToPaths={() => undefined}
      />,
    )

    const lockedLabel = screen.getByText("Topic 1")
    const lockedButton = lockedLabel.closest("button")
    expect(lockedButton?.hasAttribute("disabled")).toBe(true)
    expect(screen.queryByText("Need 3 stars in previous level")).not.toBeInTheDocument()
  })

  test("shows level map icon for playable level nodes", () => {
    render(
      <LevelMapScreen
        selectedPathName="Little Explorers"
        availableLevels={[{ ...baseLevel, id: "level_icon", mapIcon: "🧩" }]}
        onSelectLevel={() => undefined}
        onBackToPaths={() => undefined}
      />,
    )

    expect(screen.getByText("🧩")).toBeInTheDocument()
    expect(screen.queryByText("T1")).not.toBeInTheDocument()
  })

  test("shows default label for unlocked level with zero stars", () => {
    render(
      <LevelMapScreen
        selectedPathName="Little Explorers"
        availableLevels={[{ ...baseLevel, progress: { bestStarsEarned: 0, lastStarsEarned: 0 } }]}
        onSelectLevel={() => undefined}
        onBackToPaths={() => undefined}
      />,
    )

    expect(screen.getByText("Topic 1")).toBeInTheDocument()
    expect(screen.queryByText("Topic 1 Try Again")).not.toBeInTheDocument()
    expect(screen.queryByText("Topic 1 Done")).not.toBeInTheDocument()
  })
})
