import { isValidElement } from "react"
import { SCREEN_REGISTRY } from "@/components/math-game/screen-registry"

describe("screen-registry character-select", () => {
  test("registers character-select and renders the configured entrypoint", () => {
    const entry = SCREEN_REGISTRY["character-select"]

    expect(entry.id).toBe("character-select")
    expect(entry.label).toBe("Character Select")

    expect(
      isValidElement(
        entry.render({
          learnerCharacterId: "male",
          learnerDisplayName: "learner",
          onSaveLearnerProfile: () => Promise.resolve(),
          sceneFor: () => "/scenes/world-scene.webp",
        } as any),
      ),
    ).toBe(true)
  })
})
