import { STARTER_CONTENT_SEED } from "../../convex/convex/lib/starterContentSeed";

type NarrationCountMode = "auto" | "fixed" | "none";

const ALLOWED_TOKENS = new Set([
  "APPLE",
  "BANANA",
  "CAT",
  "DOG",
  "FISH",
  "STAR",
  "STRAWBERRY",
]);

const TWEMOJI_URL_PREFIX = "https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/72x72/";
const ALLOWED_TWEMOJI_CODES = new Set(["1f34e", "1f34c", "1f431", "1f436", "1f41f", "2b50", "1f353"]);
const ALLOWED_INLINE_VISUALS = new Set(["🍎", "🍌", "🐱", "🐶", "🐟", "⭐", "🍓"]);
const BLOCKED_SEED_TERMS = [
  "book",
  "books",
  "balloon",
  "balloons",
  "baloon",
  "baloons",
  "pencil",
  "pencils",
  "moon",
  "moons",
  "orange",
  "oranges",
  "grape",
  "grapes",
  "crayon",
  "crayons",
  "brick",
  "bricks",
  "brik",
  "briks",
  "brain",
  "brains",
];
const RAW_TOKEN_LABELS = ["apple", "banana", "cat", "dog", "fish", "star", "strawberry"];

function isTwemojiPngUrl(value: string) {
  return value.startsWith(TWEMOJI_URL_PREFIX) && value.endsWith(".png");
}

function getTwemojiCode(value: string) {
  if (!isTwemojiPngUrl(value)) {
    return "";
  }
  const withoutPrefix = value.slice(TWEMOJI_URL_PREFIX.length);
  return withoutPrefix.replace(/\.png$/i, "").toLowerCase();
}

function getNarrationConfig(data: Record<string, unknown>) {
  const narrationToken = typeof data.narrationToken === "string" ? data.narrationToken.trim().toUpperCase() : "";
  const narrationCountMode =
    data.narrationCountMode === "auto" || data.narrationCountMode === "fixed" || data.narrationCountMode === "none"
      ? (data.narrationCountMode as NarrationCountMode)
      : null;
  const narrationFixedCount =
    typeof data.narrationFixedCount === "number" && Number.isInteger(data.narrationFixedCount)
      ? data.narrationFixedCount
      : null;
  const narrationClipByKey =
    data.narrationClipByKey && typeof data.narrationClipByKey === "object" && !Array.isArray(data.narrationClipByKey)
      ? (data.narrationClipByKey as Record<string, unknown>)
      : null;

  return {
    narrationToken,
    narrationCountMode,
    narrationFixedCount,
    narrationClipByKey,
  };
}

describe("starter content seed", () => {
  const littleTopics = STARTER_CONTENT_SEED.filter((topic) => topic.pathName.startsWith("Kinder "));
  const littleMath = littleTopics.filter((topic) => topic.subject === "MATH");
  const gradeLevels = ["1", "2", "3", "4", "5", "6"] as const;

  function topicsForPath(pathName: string) {
    return STARTER_CONTENT_SEED.filter((topic) => topic.pathName === pathName).sort(
      (left, right) => left.levelOrder - right.levelOrder,
    );
  }

  function topicNameSequence(pathName: string) {
    return topicsForPath(pathName)
      .map((topic) => topic.name)
      .join(" | ");
  }

  function puzzleSetTitleSequence(pathName: string) {
    return topicsForPath(pathName)
      .flatMap((topic) => topic.puzzleSets.map((set) => set.title))
      .join(" | ");
  }

  function puzzleDataSignature(pathName: string) {
    return JSON.stringify(
      topicsForPath(pathName).map((topic) => ({
        name: topic.name,
        lessons: topic.lessons.map((lesson) => ({
          title: lesson.title,
          conceptTitle: lesson.content.conceptTitle,
          conceptBody: lesson.content.conceptBody,
        })),
        puzzleSets: topic.puzzleSets.map((set) => ({
          title: set.title,
          type: set.puzzleType,
          puzzles: set.puzzles.map((puzzle) => puzzle.data),
        })),
      })),
    );
  }

  it("uses grade-subject learning paths from Kinder through Grade 6", () => {
    expect([...new Set(STARTER_CONTENT_SEED.map((topic) => topic.pathName))]).toEqual([
      "Kinder Math",
      "Kinder Values",
      "Grade 1 Math",
      "Grade 1 Values",
      "Grade 2 Math",
      "Grade 2 Values",
      "Grade 3 Math",
      "Grade 3 Values",
      "Grade 4 Math",
      "Grade 4 Values",
      "Grade 5 Math",
      "Grade 5 Values",
      "Grade 6 Math",
      "Grade 6 Values",
    ]);
  });

  it("provides topic 1 through topic 6 for every starter path", () => {
    const ordersByPath = new Map<string, number[]>();
    STARTER_CONTENT_SEED.forEach((topic) => {
      const orders = ordersByPath.get(topic.pathName) ?? [];
      orders.push(topic.levelOrder);
      ordersByPath.set(topic.pathName, orders);
    });

    ordersByPath.forEach((orders) => {
      expect([...orders].sort((left, right) => left - right)).toEqual([1, 2, 3, 4, 5, 6]);
    });
  });

  it("spreads starter content across all grade-subject paths", () => {
    expect(STARTER_CONTENT_SEED).toHaveLength(84);

    const gradeByPath = new Map([
      ["Kinder Math", "K"],
      ["Kinder Values", "K"],
      ["Grade 1 Math", "1"],
      ["Grade 1 Values", "1"],
      ["Grade 2 Math", "2"],
      ["Grade 2 Values", "2"],
      ["Grade 3 Math", "3"],
      ["Grade 3 Values", "3"],
      ["Grade 4 Math", "4"],
      ["Grade 4 Values", "4"],
      ["Grade 5 Math", "5"],
      ["Grade 5 Values", "5"],
      ["Grade 6 Math", "6"],
      ["Grade 6 Values", "6"],
    ]);

    STARTER_CONTENT_SEED.forEach((topic) => {
      const expectedGrade = gradeByPath.get(topic.pathName);
      expect(expectedGrade).toBeTruthy();
      topic.lessons.forEach((lesson) => {
        expect(lesson.gradeLevel).toBe(expectedGrade);
      });
      topic.puzzleSets.forEach((set) => {
        expect(set.gradeLevel).toBe(expectedGrade);
      });
    });
  });

  it("uses distinct Grade 1-6 math topic sequences", () => {
    const mathSequences = gradeLevels.map((gradeLevel) => topicNameSequence(`Grade ${gradeLevel} Math`));

    expect(new Set(mathSequences).size).toBe(mathSequences.length);
  });

  it("uses distinct Grade 1-6 values topic sequences", () => {
    const valuesSequences = gradeLevels.map((gradeLevel) => topicNameSequence(`Grade ${gradeLevel} Values`));

    expect(new Set(valuesSequences).size).toBe(valuesSequences.length);
  });

  it("keeps same-grade math and values topics and puzzle sets distinct", () => {
    gradeLevels.forEach((gradeLevel) => {
      expect(topicNameSequence(`Grade ${gradeLevel} Math`)).not.toEqual(
        topicNameSequence(`Grade ${gradeLevel} Values`),
      );
      expect(puzzleSetTitleSequence(`Grade ${gradeLevel} Math`)).not.toEqual(
        puzzleSetTitleSequence(`Grade ${gradeLevel} Values`),
      );
    });
  });

  it("varies puzzle set titles and data across grade bands for each subject", () => {
    const mathTitles = gradeLevels.map((gradeLevel) => puzzleSetTitleSequence(`Grade ${gradeLevel} Math`));
    const valuesTitles = gradeLevels.map((gradeLevel) => puzzleSetTitleSequence(`Grade ${gradeLevel} Values`));
    const mathData = gradeLevels.map((gradeLevel) => puzzleDataSignature(`Grade ${gradeLevel} Math`));
    const valuesData = gradeLevels.map((gradeLevel) => puzzleDataSignature(`Grade ${gradeLevel} Values`));

    expect(new Set(mathTitles).size).toBe(mathTitles.length);
    expect(new Set(valuesTitles).size).toBe(valuesTitles.length);
    expect(new Set(mathData).size).toBe(mathData.length);
    expect(new Set(valuesData).size).toBe(valuesData.length);
  });

  it("includes at least three playable puzzle sets for every starter level", () => {
    STARTER_CONTENT_SEED.forEach((topic) => {
      expect(topic.puzzleSets.length).toBeGreaterThanOrEqual(3);
      topic.puzzleSets.forEach((set) => {
        expect(set.puzzles.length).toBeGreaterThanOrEqual(2);
      });
    });
  });

  it("removes dummy placeholder image urls", () => {
    expect(JSON.stringify(STARTER_CONTENT_SEED)).not.toContain("dummyimage.com");
  });

  it("keeps Little Explorer levels 1-2 free of reading-first puzzle types", () => {
    const earlyTypes = littleTopics
      .filter((topic) => topic.levelOrder <= 2)
      .flatMap((topic) => topic.puzzleSets.map((set) => set.puzzleType));

    expect(earlyTypes).not.toContain("word-pair-matching");
    expect(earlyTypes).not.toContain("word-scramble");
    expect(earlyTypes).not.toContain("word-to-picture-matching");
  });

  it("keeps non-empty authored visual emoji payloads for inline image puzzle types", () => {
    const visuals = STARTER_CONTENT_SEED.flatMap((topic) =>
      topic.puzzleSets.flatMap((set) =>
        set.puzzles.flatMap((puzzle) => {
          if (puzzle.type === "image-counter" || puzzle.type === "image-arithmetic") {
            return [(puzzle.data as { image?: string }).image ?? ""];
          }
          if (puzzle.type === "image-multichoice") {
            return [(puzzle.data as { imageUrl?: string }).imageUrl ?? ""];
          }
          return [] as string[];
        }),
      ),
    );

    visuals.forEach((visual) => {
      expect(typeof visual).toBe("string");
      expect(visual.trim().length).toBeGreaterThan(0);
      expect(ALLOWED_INLINE_VISUALS.has(visual)).toBe(true);
    });
  });

  it("uses valid twemoji image urls for picture-based puzzle types", () => {
    const urlValues = STARTER_CONTENT_SEED.flatMap((topic) =>
      topic.puzzleSets.flatMap((set) =>
        set.puzzles.flatMap((puzzle) => {
          if (puzzle.type === "word-to-picture-matching") {
            return ((puzzle.data as { pairs?: Array<{ imageUrl: string }> }).pairs ?? []).map((pair) => pair.imageUrl);
          }
          if (puzzle.type === "picture-to-picture-matching") {
            return ((puzzle.data as { pairs?: Array<{ sourceImageUrl: string; targetImageUrl: string }> }).pairs ?? []).flatMap((pair) => [pair.sourceImageUrl, pair.targetImageUrl]);
          }
          if (puzzle.type === "memory-match") {
            return ((puzzle.data as { pairs?: Array<{ right?: { value?: string } }> }).pairs ?? [])
              .map((pair) => pair.right?.value ?? "")
              .filter((value) => value.length > 0);
          }
          return [] as string[];
        }),
      ),
    );

    expect(urlValues.length).toBeGreaterThan(0);
    urlValues.forEach((value) => {
      expect(isTwemojiPngUrl(value)).toBe(true);
      expect(ALLOWED_TWEMOJI_CODES.has(getTwemojiCode(value))).toBe(true);
    });
  });

  it("does not include blocked non-token nouns in starter seed puzzle content", () => {
    const normalizedSeed = JSON.stringify(STARTER_CONTENT_SEED).toLowerCase();
    BLOCKED_SEED_TERMS.forEach((term) => {
      const pattern = new RegExp(`\\b${term}\\b`, "i");
      expect(pattern.test(normalizedSeed)).toBe(false);
    });
  });

  it("preserves more than one distinct visual inside multi-pair matching puzzles", () => {
    STARTER_CONTENT_SEED.forEach((topic) => {
      topic.puzzleSets.forEach((set) => {
        set.puzzles.forEach((puzzle) => {
          const data = puzzle.data as Record<string, unknown>;

          if (puzzle.type === "picture-to-picture-matching") {
            const pairs =
              (data.pairs as Array<{ sourceImageUrl?: string; targetImageUrl?: string }> | undefined) ?? [];
            if (pairs.length > 1) {
              const uniqueSources = new Set(pairs.map((pair) => pair.sourceImageUrl).filter(Boolean));
              const uniqueTargets = new Set(pairs.map((pair) => pair.targetImageUrl).filter(Boolean));

              expect(uniqueSources.size).toBeGreaterThan(1);
              expect(uniqueTargets.size).toBeGreaterThan(1);
            }
          }

          if (puzzle.type === "word-to-picture-matching") {
            const pairs = (data.pairs as Array<{ imageUrl?: string }> | undefined) ?? [];
            if (pairs.length > 1) {
              const uniqueImages = new Set(pairs.map((pair) => pair.imageUrl).filter(Boolean));
              expect(uniqueImages.size).toBeGreaterThan(1);
            }
          }

          if (puzzle.type === "memory-match") {
            const pairs =
              (data.pairs as Array<{ right?: { value?: string } }> | undefined) ?? [];
            if (pairs.length > 1) {
              const uniqueImages = new Set(
                pairs
                  .map((pair) => pair.right?.value)
                  .filter((value): value is string => typeof value === "string" && value.trim().length > 0),
              );
              expect(uniqueImages.size).toBeGreaterThan(1);
            }
          }
        });
      });
    });
  });

  it("keeps values matching labels concrete instead of raw token nouns", () => {
    const valuesTopics = STARTER_CONTENT_SEED.filter((topic) => topic.subject === "VALUES");

    const labels = valuesTopics.flatMap((topic) =>
      topic.puzzleSets.flatMap((set) =>
        set.puzzles.flatMap((puzzle) => {
          const data = puzzle.data as Record<string, unknown>;

          if (puzzle.type === "word-to-picture-matching") {
            const pairs = (data.pairs as Array<{ word?: string }> | undefined) ?? [];
            return pairs.map((pair) => pair.word ?? "");
          }

          if (puzzle.type === "memory-match") {
            const pairs =
              (data.pairs as Array<{ left?: { value?: string } }> | undefined) ?? [];
            return pairs.map((pair) => pair.left?.value ?? "");
          }

          if (puzzle.type === "word-pair-matching") {
            const pairs =
              (data.pairs as Array<{ left?: string; right?: string }> | undefined) ?? [];
            return pairs.flatMap((pair) => [pair.left ?? "", pair.right ?? ""]);
          }

          return [] as string[];
        }),
      ),
    );

    labels
      .map((label) => label.trim().toLowerCase())
      .filter((label) => label.length > 0)
      .forEach((label) => {
        expect(RAW_TOKEN_LABELS).not.toContain(label);
      });
  });

  it("attaches valid narration metadata to every seeded puzzle", () => {
    STARTER_CONTENT_SEED.forEach((topic) => {
      topic.puzzleSets.forEach((set) => {
        set.puzzles.forEach((puzzle) => {
          const data = puzzle.data as Record<string, unknown>;
          const { narrationToken, narrationCountMode, narrationFixedCount, narrationClipByKey } = getNarrationConfig(data);

          expect(ALLOWED_TOKENS.has(narrationToken)).toBe(true);
          expect(narrationCountMode === "auto" || narrationCountMode === "fixed" || narrationCountMode === "none").toBe(true);

          if (narrationCountMode === "fixed") {
            expect(typeof narrationFixedCount).toBe("number");
            expect((narrationFixedCount ?? 0) > 0).toBe(true);
          }

          expect(narrationClipByKey).toBeTruthy();
          if (!narrationClipByKey) {
            return;
          }

          Object.entries(narrationClipByKey).forEach(([key, value]) => {
            expect(key.trim().length).toBeGreaterThan(0);
            expect(typeof value).toBe("string");
            expect(String(value).trim().length).toBeGreaterThan(0);
          });
        });
      });
    });
  });

  it("covers required core and pair narration keys by puzzle type", () => {
    STARTER_CONTENT_SEED.forEach((topic) => {
      topic.puzzleSets.forEach((set) => {
        set.puzzles.forEach((puzzle) => {
          const data = puzzle.data as Record<string, unknown>;
          const { narrationClipByKey } = getNarrationConfig(data);
          const map = (narrationClipByKey ?? {}) as Record<string, unknown>;

          if (puzzle.type === "image-counter") {
            expect(typeof map.prompt === "string").toBe(true);
            expect(typeof map.visual === "string").toBe(true);
          }

          if (puzzle.type === "image-arithmetic") {
            expect(typeof map.prompt === "string").toBe(true);
            expect(typeof map.visual === "string").toBe(true);
            expect(typeof map.left === "string").toBe(true);
            expect(typeof map.right === "string").toBe(true);
          }

          if (puzzle.type === "image-multichoice") {
            const choices = (data.choices as Array<{ id?: string }> | undefined) ?? [];
            expect(typeof map.prompt === "string").toBe(true);
            expect(typeof map.visual === "string").toBe(true);
            choices.forEach((choice) => {
              const choiceId = choice.id?.trim();
              expect(choiceId).toBeTruthy();
              if (choiceId) {
                expect(typeof map[`choice:${choiceId}`] === "string").toBe(true);
              }
            });
          }

          if (puzzle.type === "word-to-picture-matching" || puzzle.type === "picture-to-picture-matching") {
            const pairs = (data.pairs as Array<{ id?: string }> | undefined) ?? [];
            expect(typeof map.prompt === "string").toBe(true);
            pairs.forEach((pair) => {
              const pairId = pair.id?.trim();
              expect(pairId).toBeTruthy();
              if (pairId) {
                expect(typeof map[`choice:${pairId}`] === "string").toBe(true);
              }
            });
          }
        });
      });
    });
  });

  it("progresses Little Explorer math from counting to patterns to concrete arithmetic", () => {
    const earlyMathTypes = littleMath.filter((topic) => topic.levelOrder <= 2).flatMap((topic) => topic.puzzleSets.map((set) => set.puzzleType));
    const midMathTypes = littleMath.filter((topic) => topic.levelOrder >= 3 && topic.levelOrder <= 4).flatMap((topic) => topic.puzzleSets.map((set) => set.puzzleType));
    const lateMathTypes = littleMath.filter((topic) => topic.levelOrder >= 5).flatMap((topic) => topic.puzzleSets.map((set) => set.puzzleType));

    expect(earlyMathTypes).toContain("image-counter");
    expect(midMathTypes).toContain("pattern-puzzle");
    expect(lateMathTypes).toContain("image-arithmetic");
  });
});
