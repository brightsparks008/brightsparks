import { isValidElement } from "react"
import { SCREEN_REGISTRY } from "@/components/math-game/screen-registry"

describe("screen-registry welcome-video", () => {
  test("registers welcome-video and renders the configured entrypoint", () => {
    const entry = SCREEN_REGISTRY["welcome-video"]

    expect(entry.id).toBe("welcome-video")
    expect(entry.label).toBe("Welcome Video")

    expect(
      isValidElement(
        entry.render({
          onCompleteWelcomeVideo: () => undefined,
        } as any),
      ),
    ).toBe(true)
  })
})
