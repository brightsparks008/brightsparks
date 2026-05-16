import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../../..");
const seedPath = resolve(repoRoot, "apps/convex/convex/lib/starterContentSeed.ts");
const pnpmExecutable = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

const passthroughArgs = process.argv.slice(2);
const allowedConvexArgs = new Set(["--prod", "--deployment"]);
for (let index = 0; index < passthroughArgs.length; index += 1) {
  const arg = passthroughArgs[index];
  if (!allowedConvexArgs.has(arg)) {
    fail(`Unsupported argument "${arg}". Use --prod or --deployment <name>.`);
  }
  if (arg === "--deployment") {
    index += 1;
    if (!passthroughArgs[index]) {
      fail("--deployment requires a deployment name.");
    }
    if (!/^[a-zA-Z0-9:_/-]+$/.test(passthroughArgs[index])) {
      fail("--deployment contains unsupported characters.");
    }
  }
}

const tables = {
  learningPaths: readTable("learningPaths"),
  levels: readTable("levels"),
  topics: readTable("topics"),
  lessons: readTable("lessons"),
  puzzleSets: readTable("puzzleSets"),
  puzzles: readTable("puzzles")
};

const pathById = new Map(tables.learningPaths.map((path) => [path._id, path]));
const levelById = new Map(tables.levels.map((level) => [level._id, level]));
const lessonsByTopicId = groupBy(tables.lessons, "topicId");
const puzzleSetsByTopicId = groupBy(
  tables.puzzleSets.filter((set) => typeof set.topicId === "string"),
  "topicId"
);
const puzzlesBySetId = groupBy(tables.puzzles, "puzzleSetId");

const skipped = {
  topicsWithoutLevel: 0,
  levelsWithoutPath: 0,
  puzzleSetsWithoutTopic: tables.puzzleSets.filter((set) => typeof set.topicId !== "string")
    .length
};

const seedTopics = tables.topics
  .map((topic) => {
    if (typeof topic.levelId !== "string") {
      skipped.topicsWithoutLevel += 1;
      return null;
    }
    const level = levelById.get(topic.levelId);
    if (!level) {
      skipped.topicsWithoutLevel += 1;
      return null;
    }
    const path = pathById.get(level.pathId);
    if (!path) {
      skipped.levelsWithoutPath += 1;
      return null;
    }

    return cleanUndefined({
      pathName: path.name,
      levelOrder: level.levelOrder,
      subject: topic.subject,
      name: topic.name,
      color: topic.color,
      icon: topic.icon,
      lessons: sorted(lessonsByTopicId.get(topic._id) ?? [], lessonSort).map((lesson) =>
        cleanUndefined({
          title: lesson.title,
          difficulty: lesson.difficulty,
          gradeLevel: lesson.gradeLevel,
          content: normalizeLessonContent(lesson.content)
        })
      ),
      puzzleSets: sorted(puzzleSetsByTopicId.get(topic._id) ?? [], puzzleSetSort).map((set) =>
        cleanUndefined({
          title: set.title,
          description: set.description,
          puzzleType: set.puzzleType ?? inferPuzzleSetType(puzzlesBySetId.get(set._id) ?? []),
          difficulty: set.difficulty,
          gradeLevel: set.gradeLevel,
          totalTimeLimit: set.totalTimeLimit,
          puzzles: sorted(puzzlesBySetId.get(set._id) ?? [], puzzleSort).map((puzzle) =>
            cleanUndefined({
              type: puzzle.type,
              points: puzzle.points,
              timeLimit: puzzle.timeLimit,
              data: puzzle.data
            })
          )
        })
      )
    });
  })
  .filter(Boolean)
  .sort(seedTopicSort);

if (seedTopics.length === 0) {
  fail("No seedable topics found. Refusing to overwrite starterContentSeed.ts.");
}

const existing = readFileSync(seedPath, "utf8");
const generated = buildSeedFile(seedTopics);
writeFileSync(seedPath, generated, "utf8");

console.log(`Updated ${relative(seedPath)} from Convex data.`);
console.log(`Seed topics: ${seedTopics.length}`);
console.log(`Skipped topics without levels: ${skipped.topicsWithoutLevel}`);
console.log(`Skipped levels without paths: ${skipped.levelsWithoutPath}`);
console.log(`Skipped puzzle sets without topics: ${skipped.puzzleSetsWithoutTopic}`);
if (existing === generated) {
  console.log("No content changes were needed.");
}

function readTable(table) {
  const convexArgs = [
    "--filter",
    "@repo/convex",
    "exec",
    "convex",
    "data",
    table,
    "--limit",
    "10000",
    "--order",
    "asc",
    "--format",
    "json",
    ...passthroughArgs
  ];
  const command = process.platform === "win32" ? "cmd.exe" : pnpmExecutable;
  const args =
    process.platform === "win32"
      ? ["/d", "/s", "/c", ["pnpm", ...convexArgs].join(" ")]
      : convexArgs;
  const output = execFileSync(
    command,
    args,
    {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"]
    }
  );
  return JSON.parse(output);
}

function buildSeedFile(seed) {
  const pathNames = unique(seed.map((topic) => topic.pathName));
  const levelOrders = unique(seed.map((topic) => topic.levelOrder)).sort(numberSort);
  const puzzleTypes = unique(
    seed.flatMap((topic) => topic.puzzleSets.flatMap((set) => [
      set.puzzleType,
      ...set.puzzles.map((puzzle) => puzzle.type)
    ]))
  ).sort();

  return `${buildHeader({ pathNames, levelOrders, puzzleTypes })}

export const STARTER_CONTENT_SEED: SeedTopic[] = ${formatTs(seed)};\n`;
}

function buildHeader({ pathNames, levelOrders, puzzleTypes }) {
  return `export type SeedSubject = "MATH" | "VALUES";
export type SeedDifficulty = "EASY" | "MEDIUM" | "HARD";
export type SeedGradeLevel = "K" | "1" | "2" | "3" | "4" | "5" | "6";
export type SeedPathName = ${toUnion(pathNames)};
export type SeedLevelOrder = ${toUnion(levelOrders)};
export type SeedPuzzleType = ${toUnion(puzzleTypes)};

export type SeedLesson = {
  title: string;
  difficulty: SeedDifficulty;
  gradeLevel: SeedGradeLevel;
  content: {
    videoUrl?: string;
    conceptTitle: string;
    conceptBody: string;
    examples: Array<{ id: string; prompt: string; visual?: string; steps: string[]; answer: string }>;
    practiceQuestions: Array<{
      id: string;
      prompt: string;
      visual?: string;
      choices: Array<{ id: string; text: string; isCorrect: boolean }>;
    }>;
  };
};

export type SeedPuzzle = { type: SeedPuzzleType; points: number; timeLimit?: number; data: Record<string, unknown> };
export type SeedPuzzleSet = { title: string; description?: string; puzzleType: SeedPuzzleType; difficulty: SeedDifficulty; gradeLevel: SeedGradeLevel; totalTimeLimit?: number; puzzles: SeedPuzzle[] };
export type SeedTopic = { pathName: SeedPathName; levelOrder: SeedLevelOrder; subject: SeedSubject; name: string; color: string; icon: string; lessons: SeedLesson[]; puzzleSets: SeedPuzzleSet[] };

// This file is generated by \`pnpm starter-seed:update\`.
// It mirrors the current Convex curriculum tables for bootstrapping starter content.`;
}

function normalizeLessonContent(content) {
  const safeContent = content && typeof content === "object" ? content : {};
  return cleanUndefined({
    videoUrl: safeContent.videoUrl,
    conceptTitle: safeContent.conceptTitle ?? "",
    conceptBody: safeContent.conceptBody ?? "",
    examples: Array.isArray(safeContent.examples)
      ? safeContent.examples.map((example) =>
          cleanUndefined({
            id: example.id ?? "",
            prompt: example.prompt ?? "",
            visual: example.visual,
            steps: Array.isArray(example.steps) ? example.steps : [],
            answer: example.answer ?? ""
          })
        )
      : [],
    practiceQuestions: Array.isArray(safeContent.practiceQuestions)
      ? safeContent.practiceQuestions.map((question) =>
          cleanUndefined({
            id: question.id ?? "",
            prompt: question.prompt ?? "",
            visual: question.visual,
            choices: Array.isArray(question.choices)
              ? question.choices.map((choice) => ({
                  id: choice.id ?? "",
                  text: choice.text ?? "",
                  isCorrect: choice.isCorrect === true
                }))
              : []
          })
        )
      : []
  });
}

function inferPuzzleSetType(puzzles) {
  const types = unique(puzzles.map((puzzle) => puzzle.type).filter(Boolean));
  if (types.length !== 1) {
    fail("A puzzle set is missing puzzleType and does not have exactly one puzzle type.");
  }
  return types[0];
}

function cleanUndefined(value) {
  if (Array.isArray(value)) {
    return value.map(cleanUndefined);
  }
  if (!value || typeof value !== "object") {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entryValue]) => entryValue !== undefined)
      .map(([key, entryValue]) => [key, cleanUndefined(entryValue)])
  );
}

function formatTs(value) {
  return JSON.stringify(value, null, 2);
}

function groupBy(rows, key) {
  const map = new Map();
  for (const row of rows) {
    const groupKey = row[key];
    const list = map.get(groupKey) ?? [];
    list.push(row);
    map.set(groupKey, list);
  }
  return map;
}

function sorted(rows, compare) {
  return [...rows].sort(compare);
}

function seedTopicSort(left, right) {
  return (
    pathSort(left.pathName, right.pathName) ||
    left.levelOrder - right.levelOrder ||
    subjectSort(left.subject, right.subject) ||
    left.name.localeCompare(right.name)
  );
}

function lessonSort(left, right) {
  return left.createdAt - right.createdAt || left.title.localeCompare(right.title);
}

function puzzleSetSort(left, right) {
  return left.setOrder - right.setOrder || left.createdAt - right.createdAt || left.title.localeCompare(right.title);
}

function puzzleSort(left, right) {
  return left.order - right.order || left.createdAt - right.createdAt;
}

function pathSort(left, right) {
  return parsePathOrder(left) - parsePathOrder(right) || left.localeCompare(right);
}

function parsePathOrder(pathName) {
  const gradeMatch = pathName.match(/^Grade (\d+)/i);
  const gradeOrder = pathName.toLowerCase().startsWith("kinder")
    ? 0
    : gradeMatch
      ? Number(gradeMatch[1])
      : 99;
  const subjectOrder = pathName.toLowerCase().endsWith("values") ? 1 : 0;
  return gradeOrder * 2 + subjectOrder;
}

function subjectSort(left, right) {
  const order = { MATH: 0, VALUES: 1 };
  return (order[left] ?? 99) - (order[right] ?? 99);
}

function numberSort(left, right) {
  return left - right;
}

function toUnion(values) {
  if (values.length === 0) {
    return "never";
  }
  return values.map((value) => JSON.stringify(value)).join(" | ");
}

function unique(values) {
  return [...new Set(values)];
}

function relative(path) {
  return path.replace(`${repoRoot}\\`, "").replaceAll("\\", "/");
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
