import { isValidElement } from "react"
import { CharacterSelectScreen } from "@/components/math-game/screens/character-select-screen"

describe("CharacterSelectScreen", () => {
  test("exports a valid screen component", () => {
    expect(
      isValidElement(
        <CharacterSelectScreen
          selectedCharacterId="female"
          learnerDisplayName="learner"
          onSave={() => Promise.resolve()}
        />,
      ),
    ).toBe(true)
  })
})
