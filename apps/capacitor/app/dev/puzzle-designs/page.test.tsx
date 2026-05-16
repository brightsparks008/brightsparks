jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("notFound")
  }),
}))

jest.mock("@/components/math-game/dev/puzzle-design-lab", () => ({
  PuzzleDesignLab: () => <div>Puzzle Design Lab</div>,
}))

describe("PuzzleDesignsPage", () => {
  const originalNodeEnv = process.env.NODE_ENV

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv
    jest.resetModules()
  })

  test("calls notFound in production mode", () => {
    process.env.NODE_ENV = "production"

    jest.isolateModules(() => {
      const { notFound } = require("next/navigation") as { notFound: jest.Mock }
      const Page = require("./page").default as () => unknown
      expect(() => Page()).toThrow("notFound")
      expect(notFound).toHaveBeenCalledTimes(1)
    })
  })

  test("renders design lab in non-production mode", () => {
    process.env.NODE_ENV = "test"

    jest.isolateModules(() => {
      const { notFound } = require("next/navigation") as { notFound: jest.Mock }
      const Page = require("./page").default as () => JSX.Element
      const output = Page()
      expect(output).toBeDefined()
      expect(notFound).not.toHaveBeenCalled()
    })
  })
})
