# Math Game Screen Flow

This diagram reflects the active learner flow used by the Capacitor `MathGame` controller and screen registry.

```mermaid
flowchart TD
  CS[Character Select] --> PS[Path Select]
  PS --> L[Level Select]
  L --> PZ[Puzzle Select]
  PZ -->|Choose set| PL[Playing]
  PZ -->|Back| L

  PL -->|Correct answer| C[Correct Overlay]
  PL -->|Incorrect answer| I[Incorrect Overlay]
  PL -->|Back to sets| PZ

  C -->|Continue| NQ{More puzzles?}
  I -->|Try again| PL

  NQ -->|Yes| PL
  NQ -->|No| CE[Celebration]

  CE -->|Play again| PL
  CE -->|Choose another set| PZ
```

## Screen Legend
- `Character Select` (`character-select`)
- `Path Select` (`persona-select`)
- `Level Select` (`grade-calibration`)
- `Puzzle Select` (`puzzle-select`)
- `Playing` (`playing`)
- `Correct Overlay` (`correct`)
- `Incorrect Overlay` (`incorrect`)
- `Celebration` (`celebration`)

## Notes
- Character setup is a first-run gate; returning learners skip it once saved.
- Path selection remains in runtime flow after character setup.
- Topics remain part of level metadata and content organization, but puzzle-set browsing is level-based.
- `puzzle-select` is the only post-level selection step in the live Capacitor flow.
