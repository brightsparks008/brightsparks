import { fireEvent, render, screen } from "@testing-library/react"
import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react"
import { WelcomeVideoScreen } from "@/components/math-game/screens/welcome-video-screen"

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
    },
  }
})

describe("WelcomeVideoScreen", () => {
  test("renders welcome video and floating skip button", () => {
    render(<WelcomeVideoScreen onComplete={() => {}} />)

    expect(screen.getByTestId("welcome-video-player")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Skip" })).toBeInTheDocument()
  })

  test("skip button triggers completion callback", () => {
    const onComplete = jest.fn()
    render(<WelcomeVideoScreen onComplete={onComplete} />)

    fireEvent.click(screen.getByRole("button", { name: "Skip" }))
    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  test("video ended event triggers completion callback", () => {
    const onComplete = jest.fn()
    render(<WelcomeVideoScreen onComplete={onComplete} />)

    fireEvent.ended(screen.getByTestId("welcome-video-player"))
    expect(onComplete).toHaveBeenCalledTimes(1)
  })
})
