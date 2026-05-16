import { notFound } from "next/navigation"
import { PuzzleDesignLab } from "@/components/math-game/dev/puzzle-design-lab"

export default function PuzzleDesignsPage() {
  if (process.env.NODE_ENV === "production") {
    notFound()
  }

  return <PuzzleDesignLab />
}
