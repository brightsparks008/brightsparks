import { mapLearningPathsResponse, mapPuzzleSetForPlayResponse } from "@/lib/hybrid/convex-gateway"

describe("mapLearningPathsResponse", () => {
  it("maps nested Convex payload into app DTOs", () => {
    const mapped = mapLearningPathsResponse([
      {
        _id: "path_1",
        name: "Foundations",
        description: "desc",
        icon: "spark",
        sceneImageUrl: "/scenes/custom-path.webp",
        displayOrder: 1,
        progress: null,
        levels: [
          {
            _id: "level_1",
            name: "K",
            levelOrder: 1,
            legacyGradeLevel: "K",
            mapIcon: null,
            topics: [
              {
                _id: "topic_1",
                name: "Counting",
                subject: "MATH",
                color: "#fff",
                icon: "123",
                topicOrder: 1,
                progress: {
                  starsEarned: 2,
                  isCompleted: false,
                  isUnlocked: true,
                  lastPlayedAt: 123,
                },
                puzzleSets: [
                  {
                    _id: "set_1",
                    title: "Set 1",
                    description: null,
                    difficulty: "EASY",
                    gradeLevel: "K",
                    puzzleType: "image-counter",
                    updatedAt: 1,
                  },
                ],
              },
            ],
          },
        ],
      },
    ] as never)

    expect(mapped).toHaveLength(1)
    expect(mapped[0]?.id).toBe("path_1")
    expect(mapped[0]?.sceneImageUrl).toBe("/scenes/custom-path.webp")
    expect(mapped[0]?.levels[0]?.topics[0]?.id).toBe("topic_1")
    expect(mapped[0]?.levels[0]?.topics[0]?.puzzleSets[0]?.id).toBe("set_1")
  })
})

describe("mapPuzzleSetForPlayResponse", () => {
  it("maps current payload shape with level", () => {
    const mapped = mapPuzzleSetForPlayResponse({
      _id: "set_1",
      title: "Set 1",
      subject: "MATH",
      difficulty: "EASY",
      gradeLevel: "1",
      puzzleType: "image-counter",
      setOrder: 1,
      totalTimeLimit: null,
      level: {
        _id: "level_1",
        name: "Level 1",
        levelOrder: 1,
        legacyGradeLevel: "1",
      },
      puzzles: [
        {
          _id: "p_1",
          order: 0,
          points: 10,
          type: "image-counter",
          data: {
            instruction: "Count",
            count: 3,
          },
        },
      ],
    })

    expect(mapped.level.id).toBe("level_1")
    expect(mapped.puzzles[0]?.type).toBe("image-counter")
  })

  it("maps legacy payload shape with topic fallback", () => {
    const mapped = mapPuzzleSetForPlayResponse({
      _id: "set_topic",
      title: "Legacy Set",
      subject: "MATH",
      difficulty: "EASY",
      gradeLevel: "1",
      puzzleType: "mixed",
      setOrder: 2,
      topic: {
        _id: "topic_1",
        name: "Counting Topic",
        topicOrder: 5,
        legacyGradeLevel: "1",
      },
      puzzles: [
        {
          _id: "p_legacy",
          order: 0,
          points: 5,
          type: "mixed",
          data: {},
        },
      ],
    })

    expect(mapped.level.id).toBe("topic_1")
    expect(mapped.level.levelOrder).toBe(5)
    expect(mapped.puzzleType).toBe("mixed")
  })

  it("rejects malformed payloads with unknown puzzle type", () => {
    expect(() =>
      mapPuzzleSetForPlayResponse({
        _id: "set_bad",
        title: "Bad Set",
        subject: "MATH",
        difficulty: "EASY",
        gradeLevel: "1",
        level: {
          _id: "level_1",
          name: "Level 1",
          levelOrder: 1,
          legacyGradeLevel: "1",
        },
        puzzles: [
          {
            _id: "p_bad",
            order: 0,
            points: 1,
            type: "unknown-type",
            data: {},
          },
        ],
      })
    ).toThrow("Unsupported puzzle type")
  })
})
