import { render, screen } from "@testing-library/react"
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react"
import type { LearningPathNode } from "@/lib/hybrid/types"
import { PersonaSelectScreen } from "@/components/math-game/screens/persona-select-screen"

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href, ...props }: { children: ReactNode; href: string } & Record<string, unknown>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ fill: _fill, ...props }: Record<string, unknown>) => <img alt="" {...props} />,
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
    },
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
}))

const learningPaths: LearningPathNode[] = [
  {
    id: "path-1",
    name: "Little Explorers",
    description: null,
    icon: "🌱",
    displayOrder: 1,
    progress: null,
    isSelected: true,
    levels: [],
  },
]

describe("PersonaSelectScreen", () => {
  const originalNodeEnv = process.env.NODE_ENV

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv
  })

  test("shows Design Screens button in non-production environment", () => {
    process.env.NODE_ENV = "test"

    render(
      <PersonaSelectScreen
        learningPaths={learningPaths}
        selectedPathId="path-1"
        onSelectPath={() => undefined}
      />,
    )

    expect(screen.getByRole("link", { name: "Design Screens" })).toHaveAttribute("href", "/dev/puzzle-designs")
  })

  test("hides Design Screens button in production environment", () => {
    process.env.NODE_ENV = "production"

    render(
      <PersonaSelectScreen
        learningPaths={learningPaths}
        selectedPathId="path-1"
        onSelectPath={() => undefined}
      />,
    )

    expect(screen.queryByRole("link", { name: "Design Screens" })).toBeNull()
  })
})
