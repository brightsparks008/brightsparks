"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import { api } from "@repo/convex/api";
import { useMutation, useQuery } from "convex/react";
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  GripVertical,
  ImageIcon,
  Layers,
  Pencil,
  Plus,
  Trash2,
  Unlink2,
  BookOpen,
  Puzzle,
  Check
} from "lucide-react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminDeleteConfirmationDialog } from "@/components/admin/admin-delete-confirmation-dialog";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
import { LessonDetailWorkspace } from "@/components/admin/lesson-detail-page-client";
import { PuzzleSetDetailWorkspace } from "@/components/admin/puzzle-set-detail-page-client";
import { IconPickerModal } from "@/components/ui/icon-picker-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { LESSON_DIFFICULTIES, type LessonDifficulty } from "@/types/lesson";
import { ALL_PUZZLE_TYPES, PUZZLE_TYPE_LABELS, type PuzzleType } from "@/types/puzzle";

/* ─────────────────────────────── Types ─────────────────────────────── */

type PathItem = {
  _id: string;
  name: string;
  description?: string;
  icon: string;
  sceneImageUrl?: string;
  displayOrder: number;
  isActive: boolean;
  levelCount: number;
};

type PathDraft = {
  name: string;
  description: string;
  icon: string;
  sceneImageUrl: string;
  displayOrder: number;
};

type LevelDraft = {
  name: string;
  levelOrder: number;
  mapIcon: string;
};

type LevelMapPuzzleSet = {
  _id: string;
  title: string;
  setOrder: number;
  subject: "MATH" | "VALUES";
  difficulty: string;
  puzzleType: string | null;
  isPublished: boolean;
  topicId: string | null;
};

type LevelMapLesson = {
  _id: string;
  title: string;
  topicName: string;
  topicId: string;
  isPublished: boolean;
  difficulty: string;
};

type AttachableLesson = LevelMapLesson & {
  fromLevelName: string;
};

type LevelMapEntry = {
  _id: string;
  name: string;
  levelOrder: number;
  mapIcon?: string;
  puzzleSets: LevelMapPuzzleSet[];
  lessons: LevelMapLesson[];
};

const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
const SUBJECTS = ["MATH", "VALUES"] as const;
const PUZZLE_TYPE_OPTIONS = ALL_PUZZLE_TYPES.filter((t) => t !== "word-search");
const PATH_SCENE_OPTIONS = [
  { label: "Scene 1", value: "/scenes/scene 1.webp" },
  { label: "Scene 2", value: "/scenes/scene 2.webp" },
  { label: "Scene 3", value: "/scenes/scene 3.webp" },
  { label: "Scene 4", value: "/scenes/scene 4.webp" },
  { label: "World Scene", value: "/scenes/world-scene.webp" }
];

/* ─────────────────────────────── Helpers ────────────────────────────── */

function isImageUrl(value: string) {
  return value.startsWith("http://") || value.startsWith("https://");
}

function difficultyBadgeClass(difficulty: string) {
  if (difficulty === "EASY") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (difficulty === "MEDIUM") return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-red-50 text-red-700 border-red-200";
}

/* ─────────────────────────────── Entry ─────────────────────────────── */

export function LearningPathsPageClient() {
  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="Learning Paths"
          subtitle="Manage personas, levels, puzzle sets and lessons."
        >
          <LearningPathsContent />
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}

/* ─────────────────────────── Main content ───────────────────────────── */

function LearningPathsContent() {
  const paths = useQuery(api.learningPaths.listLearningPaths, {});
  const updatePath = useMutation(api.learningPaths.updateLearningPath);
  const deletePath = useMutation(api.learningPaths.deleteLearningPath);

  const [error, setError] = useState<string | null>(null);
  const [pathDrafts, setPathDrafts] = useState<Record<string, PathDraft>>({});
  const [editingPathId, setEditingPathId] = useState<string | null>(null);
  const [pathIconPickerTarget, setPathIconPickerTarget] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PathItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  if (paths === undefined) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
        <p className="text-sm text-zinc-600">Loading learning paths…</p>
      </div>
    );
  }

  const typedPaths = paths as PathItem[];

  function getPathDraft(path: PathItem): PathDraft {
    return (
      pathDrafts[path._id] ?? {
        name: path.name,
        description: path.description ?? "",
        icon: path.icon,
        sceneImageUrl: path.sceneImageUrl ?? PATH_SCENE_OPTIONS[0]!.value,
        displayOrder: path.displayOrder
      }
    );
  }

  async function onDeletePath() {
    if (!deleteTarget) return;
    setError(null);
    setIsDeleting(true);
    try {
      await deletePath({ pathId: deleteTarget._id as never });
      setDeleteTarget(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete path.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section className="space-y-4">
      {error ? (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-sm text-red-600">{error}</p>
          </CardContent>
        </Card>
      ) : null}

      {/* ── Topic Journey Map panel ── */}
      <LevelMapPanel paths={typedPaths} />

      {/* ── Paths panel ── */}
      <div className="w-full">
        <Card>
          <CardHeader>
            <CardTitle>Paths</CardTitle>
            <CardDescription>Edit path details and scene assignments.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">

            {/* Path list */}
            {typedPaths.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Paths ({typedPaths.length})
                </p>
                {typedPaths.map((path) => {
                  const draft = getPathDraft(path);
                  const isEditing = editingPathId === path._id;
                  return (
                    <article key={path._id} className="rounded-md border border-zinc-200">
                      {/* Path header — always visible */}
                      <div className="flex items-center gap-2 px-3 py-2.5">
                        <span className="text-base leading-none shrink-0">{path.icon}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-zinc-900">{path.name}</p>
                          <p className="text-xs text-zinc-400">
                            Order {path.displayOrder} · {path.levelCount} level{path.levelCount !== 1 ? "s" : ""}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Badge
                            variant={path.isActive ? "default" : "secondary"}
                            className="text-xs"
                          >
                            {path.isActive ? "Active" : "Inactive"}
                          </Badge>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className={cn(
                              "h-8 px-2 text-sky-600 hover:bg-sky-50 hover:text-sky-700",
                              isEditing
                                ? "bg-sky-50 text-sky-700"
                                : "text-sky-600 hover:text-sky-700"
                            )}
                            onClick={() => setEditingPathId(isEditing ? null : path._id)}
                            title="Edit path"
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-red-500 hover:bg-red-50 hover:text-red-700"
                            onClick={() => {
                              setError(null);
                              setDeleteTarget(path);
                            }}
                            title="Delete path"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Edit form — only when pencil clicked */}
                      {isEditing && (
                        <div className="border-t border-zinc-100 bg-zinc-50/60 px-3 pb-3 pt-2 space-y-2">
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div className="space-y-1">
                              <Label>Name</Label>
                              <Input
                                value={draft.name}
                                onChange={(e) =>
                                  setPathDrafts((c) => ({
                                    ...c,
                                    [path._id]: { ...draft, name: e.target.value }
                                  }))
                                }
                              />
                            </div>
                            <div className="space-y-1">
                              <Label>Order</Label>
                              <Input
                                type="number"
                                value={draft.displayOrder}
                                onChange={(e) =>
                                  setPathDrafts((c) => ({
                                    ...c,
                                    [path._id]: {
                                      ...draft,
                                      displayOrder: Number(e.target.value) || 0
                                    }
                                  }))
                                }
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label>Description</Label>
                            <Input
                              value={draft.description}
                              onChange={(e) =>
                                setPathDrafts((c) => ({
                                  ...c,
                                  [path._id]: { ...draft, description: e.target.value }
                                }))
                              }
                              placeholder="Optional"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label>Icon</Label>
                            <div className="flex items-center gap-2">
                              <div className="flex h-9 min-w-12 items-center justify-center rounded-md border border-input bg-background px-3 text-sm">
                                {draft.icon ? (
                                  <span className="text-base leading-none">{draft.icon}</span>
                                ) : (
                                  "—"
                                )}
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setPathIconPickerTarget(path._id)}
                              >
                                {draft.icon ? "Change" : "Pick"}
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label>Scene</Label>
                            <select
                              className="flex h-9 w-full rounded-md border border-input bg-white px-3 text-sm shadow-xs"
                              value={draft.sceneImageUrl}
                              onChange={(e) =>
                                setPathDrafts((c) => ({
                                  ...c,
                                  [path._id]: { ...draft, sceneImageUrl: e.target.value }
                                }))
                              }
                            >
                              {PATH_SCENE_OPTIONS.map((scene) => (
                                <option key={scene.value} value={scene.value}>
                                  {scene.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="flex gap-2 pt-1">
                            <Button
                              type="button"
                              size="sm"
                              onClick={async () => {
                                setError(null);
                                try {
                                  await updatePath({
                                    pathId: path._id as never,
                                    name: draft.name,
                                    icon: draft.icon,
                                    sceneImageUrl: draft.sceneImageUrl,
                                    displayOrder: draft.displayOrder,
                                    isActive: path.isActive,
                                    ...(draft.description.trim()
                                      ? { description: draft.description.trim() }
                                      : {})
                                  });
                                  setEditingPathId(null);
                                } catch (e) {
                                  setError(e instanceof Error ? e.message : "Could not update path.");
                                }
                              }}
                            >
                              Save
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                setError(null);
                                try {
                                  await updatePath({
                                    pathId: path._id as never,
                                    name: draft.name,
                                    icon: draft.icon,
                                    sceneImageUrl: draft.sceneImageUrl,
                                    displayOrder: draft.displayOrder,
                                    isActive: !path.isActive,
                                    ...(draft.description.trim()
                                      ? { description: draft.description.trim() }
                                      : {})
                                  });
                                } catch (e) {
                                  setError(e instanceof Error ? e.message : "Could not update path.");
                                }
                              }}
                            >
                              {path.isActive ? "Set Inactive" : "Set Active"}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-zinc-400"
                              onClick={() => setEditingPathId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Path icon picker */}
      <IconPickerModal
        open={pathIconPickerTarget !== null}
        onOpenChange={(open) => {
          if (!open) setPathIconPickerTarget(null);
        }}
        value={
          pathIconPickerTarget
            ? pathDrafts[pathIconPickerTarget]?.icon ?? ""
            : ""
        }
        onSelect={(icon) => {
          if (pathIconPickerTarget) {
            const path = typedPaths.find((p) => p._id === pathIconPickerTarget);
            if (!path) {
              setPathIconPickerTarget(null);
              return;
            }
            const draft = getPathDraft(path);
            setPathDrafts((c) => ({ ...c, [pathIconPickerTarget]: { ...draft, icon } }));
          }
          setPathIconPickerTarget(null);
        }}
        title="Pick path icon"
        description="Choose an emoji for this learning path."
      />
      <AdminDeleteConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete path?"
        description={
          <>
            Delete <span className="font-medium text-zinc-700">{deleteTarget?.name}</span>. It must have no
            levels assigned.
          </>
        }
        isDeleting={isDeleting}
        onConfirm={() => void onDeletePath()}
      />
    </section>
  );
}

/* ─────────────────────────── Level Map Panel ───────────────────────── */

function LevelMapPanel({ paths }: { paths: PathItem[] }) {
  const [selectedPathId, setSelectedPathId] = useState<string>("");
  const effectiveSelectedPathId = selectedPathId || paths[0]?._id || "";
  const selectedPath = paths.find((p) => p._id === effectiveSelectedPathId) ?? null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Layers className="size-4" />
              Topic Journey Map
            </CardTitle>
            <CardDescription>
              Manage levels, puzzle sets, and lessons per path.
            </CardDescription>
          </div>
        </div>

        {/* Path tab strip */}
        {paths.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1 border-b border-zinc-200 pb-3">
            {paths.map((path) => (
              <button
                key={path._id}
                type="button"
                onClick={() => setSelectedPathId(path._id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  effectiveSelectedPathId === path._id
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900"
                )}
              >
                <span>{path.icon}</span>
                <span>{path.name}</span>
              </button>
            ))}
          </div>
        )}
      </CardHeader>

      <CardContent>
        {!selectedPath ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-zinc-300 py-12 text-center">
            <Layers className="size-8 text-zinc-300" />
            <p className="text-sm text-zinc-500">Select a path above to see its levels.</p>
          </div>
        ) : (
          <LevelMapForPath key={selectedPath._id} pathId={selectedPath._id} />
        )}
      </CardContent>
    </Card>
  );
}

/* ──────────────────────── Level Map for a Path ─────────────────────── */

type PuzzleSetSheetState = {
  mode: "create" | "edit";
  levelId: string;
  set?: LevelMapPuzzleSet;
};

type LessonSheetState = {
  mode: "create";
  levelId: string;
};

function LevelMapForPath({
  pathId
}: {
  pathId: string;
}) {
  const levelMap = useQuery(api.learningPaths.getLevelMapForPath, {
    pathId: pathId as never
  });
  const levels = useQuery(api.levels.listLevels, {});

  const createLevel = useMutation(api.levels.createLevel);
  const updateLevel = useMutation(api.levels.updateLevel);
  const deleteLevel = useMutation(api.levels.deleteLevel);
  const reorderPuzzleSets = useMutation(api.puzzleSets.reorderPuzzleSets);
  const createPuzzleSet = useMutation(api.puzzleSets.createPuzzleSet);
  const updatePuzzleSetMetadata = useMutation(api.puzzleSets.updatePuzzleSetMetadata);
  const deletePuzzleSet = useMutation(api.puzzleSets.deletePuzzleSet);
  const setPuzzleSetPublished = useMutation(api.puzzleSets.setPuzzleSetPublished);
  const updatePuzzleSetLevelAndOrder = useMutation(api.puzzleSets.updatePuzzleSetLevelAndOrder);
  const unlinkLesson = useMutation(api.lessons.unlinkLessonFromLevel);
  const updateLessonMetadata = useMutation(api.lessons.updateLessonMetadata);

  const [expandedLevels, setExpandedLevels] = useState<Set<string>>(new Set());
  const [hasChangedExpansion, setHasChangedExpansion] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingLevelId, setEditingLevelId] = useState<string | null>(null);
  const [levelDrafts, setLevelDrafts] = useState<Record<string, LevelDraft>>({});
  const [levelIconPickerTarget, setLevelIconPickerTarget] = useState<string | null>(null);
  const [psSheet, setPsSheet] = useState<PuzzleSetSheetState | null>(null);
  const [lessonSheet, setLessonSheet] = useState<LessonSheetState | null>(null);
  const [lessonDetailId, setLessonDetailId] = useState<string | null>(null);
  const [puzzleSetDetailId, setPuzzleSetDetailId] = useState<string | null>(null);
  const [orderedSets, setOrderedSets] = useState<Record<string, LevelMapPuzzleSet[]>>({});
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: "level"; level: LevelMapEntry }
    | { kind: "puzzle-set"; puzzleSet: LevelMapPuzzleSet }
    | { kind: "lesson-link"; lesson: LevelMapLesson }
    | null
  >(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  if (levelMap === undefined || levels === undefined) {
    return (
      <div className="flex justify-center py-8">
        <div className="size-5 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-800" />
      </div>
    );
  }

  // After the guard, TypeScript knows levelMap is defined.
  // We alias it so closures capture the narrowed type.
  const safeMap: LevelMapEntry[] = levelMap;
  const defaultExpandedLevelId = safeMap[0]?._id ?? "";

  function getLevelDraft(level: LevelMapEntry): LevelDraft {
    return (
      levelDrafts[level._id] ?? {
        name: level.name,
        levelOrder: level.levelOrder,
        mapIcon: level.mapIcon ?? ""
      }
    );
  }

  function toggleExpand(levelId: string) {
    setHasChangedExpansion(true);
    setExpandedLevels((prev) => {
      const next = new Set(prev);
      if (next.has(levelId)) {
        next.delete(levelId);
      } else {
        next.add(levelId);
      }
      return next;
    });
  }

  async function onAddLevel() {
    setError(null);
    const highest = safeMap.reduce((max, l) => Math.max(max, l.levelOrder), 0);
    const nextOrder = highest + 1;
    try {
      await createLevel({
        pathId: pathId as never,
        name: `Level ${nextOrder}`,
        levelOrder: nextOrder
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add level.");
    }
  }

  async function onSaveLevel(level: LevelMapEntry) {
    setError(null);
    const draft = getLevelDraft(level);
    try {
      await updateLevel({
        levelId: level._id as never,
        pathId: pathId as never,
        name: draft.name,
        levelOrder: draft.levelOrder,
        ...(draft.mapIcon.trim() ? { mapIcon: draft.mapIcon.trim() } : {})
      });
      setEditingLevelId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update level.");
    }
  }

  async function onDeleteLevel(levelId: string) {
    setError(null);
    setIsDeleting(true);
    try {
      await deleteLevel({ levelId: levelId as never });
      setDeleteTarget(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete level.");
    } finally {
      setIsDeleting(false);
    }
  }

  function handleDragEnd(levelId: string, event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setOrderedSets((current) => {
      const fallbackList = safeMap.find((level) => level._id === levelId)?.puzzleSets ?? [];
      const list = [...(current[levelId] ?? fallbackList)];
      const oldIndex = list.findIndex((ps) => ps._id === active.id);
      const newIndex = list.findIndex((ps) => ps._id === over.id);
      if (oldIndex < 0 || newIndex < 0) return current;
      return { ...current, [levelId]: arrayMove(list, oldIndex, newIndex) };
    });
  }

  async function onSavePuzzleSetOrder(levelId: string) {
    setError(null);
    const ordered = orderedSets[levelId] ?? safeMap.find((level) => level._id === levelId)?.puzzleSets ?? [];
    try {
      await reorderPuzzleSets({
        orderedPuzzleSetIds: ordered.map((ps) => ps._id as never)
      });
      setOrderedSets((current) => {
        const next = { ...current };
        delete next[levelId];
        return next;
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save order.");
    }
  }

  function originalOrder(levelId: string) {
    const level = safeMap.find((l) => l._id === levelId);
    return (level?.puzzleSets ?? []).map((ps) => ps._id).join("|");
  }

  async function onTogglePublishPuzzleSet(ps: LevelMapPuzzleSet) {
    setError(null);
    try {
      await setPuzzleSetPublished({
        puzzleSetId: ps._id as never,
        isPublished: !ps.isPublished
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not toggle publish state.");
    }
  }

  async function onDeletePuzzleSet(ps: LevelMapPuzzleSet) {
    setError(null);
    setIsDeleting(true);
    try {
      await deletePuzzleSet({ puzzleSetId: ps._id as never });
      setDeleteTarget(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete puzzle set.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function onMovePuzzleSet(psId: string, targetLevelId: string) {
    setError(null);
    try {
      await updatePuzzleSetLevelAndOrder({
        puzzleSetId: psId as never,
        levelId: targetLevelId as never
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not move puzzle set.");
    }
  }

  async function onUnlinkLesson(lessonId: string) {
    setError(null);
    setIsDeleting(true);
    try {
      await unlinkLesson({ lessonId: lessonId as never });
      setDeleteTarget(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not unlink lesson.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {safeMap.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-zinc-300 py-12 text-center">
          <Layers className="size-8 text-zinc-300" />
          <p className="text-sm text-zinc-500">No levels yet. Add the first level below.</p>
        </div>
      ) : (
        <div className="divide-y divide-zinc-200 rounded-lg border border-zinc-200">
          {safeMap.map((level) => {
            const isExpanded =
              (!hasChangedExpansion && level._id === defaultExpandedLevelId) ||
              expandedLevels.has(level._id);
            const isEditingLevel = editingLevelId === level._id;
            const draft = getLevelDraft(level);
            const currentPuzzleSets = orderedSets[level._id] ?? level.puzzleSets;
            const currentOrder = currentPuzzleSets.map((ps) => ps._id).join("|");
            const hasOrderChanges = currentOrder !== originalOrder(level._id);

            return (
              <div key={level._id} className="overflow-hidden">
                {/* Level Header */}
                <div
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 transition-colors",
                    isExpanded ? "bg-zinc-50" : "bg-white hover:bg-zinc-50/60"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(level._id)}
                    className="flex flex-1 items-center gap-3 text-left"
                  >
                    {isExpanded ? (
                      <ChevronDown className="size-4 shrink-0 text-zinc-400" />
                    ) : (
                      <ChevronRight className="size-4 shrink-0 text-zinc-400" />
                    )}
                    <div className="flex flex-1 items-center gap-3 min-w-0">
                      {level.mapIcon ? (
                        isImageUrl(level.mapIcon) ? (
                          <Image
                            src={level.mapIcon}
                            alt=""
                            width={24}
                            height={24}
                            className="size-6 shrink-0 rounded object-cover"
                          />
                        ) : (
                          <span className="text-lg leading-none shrink-0">{level.mapIcon}</span>
                        )
                      ) : null}
                      <div className="min-w-0">
                        <p className="font-semibold text-zinc-900 truncate">{level.name}</p>
                        <p className="text-xs text-zinc-500">
                          {level.puzzleSets.length} puzzle set{level.puzzleSets.length !== 1 ? "s" : ""}
                          {" · "}
                          {level.lessons.length} lesson{level.lessons.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-xs text-sky-600 hover:bg-sky-50 hover:text-sky-700"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingLevelId(isEditingLevel ? null : level._id);
                        if (!isExpanded) toggleExpand(level._id);
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-xs text-red-500 hover:bg-red-50 hover:text-red-700"
                    onClick={(e) => {
                        e.stopPropagation();
                        setError(null);
                        setDeleteTarget({ kind: "level", level });
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>

                {/* Expanded content */}
                {isExpanded && (
                  <div className="border-t border-zinc-100 bg-white px-4 pb-4 pt-3 space-y-4">
                    {/* Inline level editor */}
                    {isEditingLevel && (
                      <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3 space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                          Edit Level
                        </p>
                        <div className="grid gap-2 sm:grid-cols-3">
                          <div className="space-y-1 sm:col-span-2">
                            <Label>Name</Label>
                            <Input
                              value={draft.name}
                              onChange={(e) =>
                                setLevelDrafts((c) => ({
                                  ...c,
                                  [level._id]: { ...draft, name: e.target.value }
                                }))
                              }
                            />
                          </div>
                          <div className="space-y-1">
                            <Label>Order</Label>
                            <Input
                              type="number"
                              value={draft.levelOrder}
                              onChange={(e) =>
                                setLevelDrafts((c) => ({
                                  ...c,
                                  [level._id]: {
                                    ...draft,
                                    levelOrder: Number(e.target.value) || 1
                                  }
                                }))
                              }
                            />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label>Map Icon</Label>
                          <div className="flex items-center gap-2">
                            <div className="flex h-9 min-w-16 items-center justify-center rounded-md border border-input bg-background px-3 text-sm">
                              {isImageUrl(draft.mapIcon) ? (
                                <Image
                                  src={draft.mapIcon}
                                  alt=""
                                  width={28}
                                  height={28}
                                  className="h-7 w-7 rounded object-cover"
                                />
                              ) : draft.mapIcon ? (
                                <span className="text-base leading-none">{draft.mapIcon}</span>
                              ) : (
                                <span className="text-xs text-zinc-500">None</span>
                              )}
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setLevelIconPickerTarget(level._id)}
                            >
                              <ImageIcon className="size-3" />
                              {draft.mapIcon ? "Change" : "Choose"}
                            </Button>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => onSaveLevel(level)}
                          >
                            Save Level
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingLevelId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Lessons section — always first */}
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BookOpen className="size-3.5 text-zinc-400" />
                          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                            Lessons
                          </p>
                          <Badge variant="secondary" className="text-xs tabular-nums">
                            {level.lessons.length}
                          </Badge>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs"
                          onClick={() => setLessonSheet({ mode: "create", levelId: level._id })}
                        >
                          <Plus className="size-3" />
                          Add
                        </Button>
                      </div>

                      {level.lessons.length === 0 ? (
                        <p className="rounded-md border border-dashed border-zinc-200 py-4 text-center text-xs text-zinc-400">
                          No lessons in this level yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-zinc-100 rounded-md border border-zinc-200">
                          {level.lessons.map((lesson) => (
                            <LessonRow
                              key={lesson._id}
                              lesson={lesson}
                              allLevels={levelMap}
                              onEditContent={() => setLessonDetailId(lesson._id)}
                              onUnlink={() => {
                                setError(null);
                                setDeleteTarget({ kind: "lesson-link", lesson });
                              }}
                              onMove={async (targetLevelId) => {
                                setError(null);
                                try {
                                  await updateLessonMetadata({
                                    lessonId: lesson._id as never,
                                    topicId: lesson.topicId as never,
                                    levelId: targetLevelId as never,
                                    title: lesson.title,
                                    difficulty: lesson.difficulty as never
                                  });
                                } catch (e) {
                                  setError(e instanceof Error ? e.message : "Could not move lesson.");
                                }
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Puzzle Sets section */}
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Puzzle className="size-3.5 text-zinc-400" />
                          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                            Puzzle Sets
                          </p>
                          <Badge variant="secondary" className="text-xs tabular-nums">
                            {level.puzzleSets.length}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          {hasOrderChanges && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => onSavePuzzleSetOrder(level._id)}
                            >
                              Save Order
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-xs"
                            onClick={() =>
                              setPsSheet({ mode: "create", levelId: level._id })
                            }
                          >
                            <Plus className="size-3" />
                            Add
                          </Button>
                        </div>
                      </div>

                      {currentPuzzleSets.length === 0 ? (
                        <p className="rounded-md border border-dashed border-zinc-200 py-4 text-center text-xs text-zinc-400">
                          No puzzle sets in this level yet.
                        </p>
                      ) : (
                        <DndContext
                          sensors={sensors}
                          collisionDetection={closestCenter}
                          onDragEnd={(e) => handleDragEnd(level._id, e)}
                        >
                          <SortableContext
                            items={currentPuzzleSets.map((ps) => ps._id)}
                            strategy={verticalListSortingStrategy}
                          >
                            <div className="divide-y divide-zinc-100 rounded-md border border-zinc-200">
                              {currentPuzzleSets.map((ps) => (
                                <SortablePuzzleSetRow
                                  key={ps._id}
                                  puzzleSet={ps}
                                  allLevels={levelMap}
                                  onEdit={() => setPsSheet({ mode: "edit", levelId: level._id, set: ps })}
                                  onManageDetails={() => setPuzzleSetDetailId(ps._id)}
                                  onTogglePublish={() => onTogglePublishPuzzleSet(ps)}
                                  onDelete={() => {
                                    setError(null);
                                    setDeleteTarget({ kind: "puzzle-set", puzzleSet: ps });
                                  }}
                                  onMove={(targetLevelId) => onMovePuzzleSet(ps._id, targetLevelId)}
                                />
                              ))}
                            </div>
                          </SortableContext>
                        </DndContext>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Button type="button" variant="outline" className="w-full" onClick={onAddLevel}>
        <Plus className="size-4" />
        Add Level
      </Button>

      {/* Level icon picker */}
      <IconPickerModal
        open={levelIconPickerTarget !== null}
        onOpenChange={(open) => {
          if (!open) setLevelIconPickerTarget(null);
        }}
        value={
          levelIconPickerTarget
            ? levelDrafts[levelIconPickerTarget]?.mapIcon ??
              safeMap.find((l) => l._id === levelIconPickerTarget)?.mapIcon ??
              ""
            : ""
        }
        onSelect={(icon) => {
          if (levelIconPickerTarget) {
            const level = safeMap.find((l) => l._id === levelIconPickerTarget);
            if (level) {
              const draft = getLevelDraft(level);
              setLevelDrafts((c) => ({
                ...c,
                [levelIconPickerTarget]: { ...draft, mapIcon: icon }
              }));
            }
          }
          setLevelIconPickerTarget(null);
        }}
        title="Pick level icon"
        description="Choose an emoji or image for this level's map icon."
      />

      {/* Puzzle set sheet */}
      {psSheet && (
        <PuzzleSetSheet
          open
          state={psSheet}
          allLevels={levelMap}
          onClose={() => setPsSheet(null)}
          onSaved={() => setPsSheet(null)}
          createPuzzleSet={createPuzzleSet}
          updatePuzzleSetMetadata={updatePuzzleSetMetadata}
        />
      )}

      {/* Add lesson sheet */}
      {lessonSheet && (
        <AddLessonSheet
          open
          levelId={lessonSheet.levelId}
          allLevels={levelMap}
          onClose={() => setLessonSheet(null)}
          onCreated={(lessonId) => {
            setLessonSheet(null);
            setLessonDetailId(lessonId);
          }}
        />
      )}

      <Sheet open={lessonDetailId !== null} onOpenChange={(open) => !open && setLessonDetailId(null)}>
        <SheetContent className="w-[96vw] overflow-y-auto sm:max-w-[1120px]">
          <SheetHeader>
            <SheetTitle>Lesson Details</SheetTitle>
            <SheetDescription>Edit content, examples, practice, and publish state here.</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">
            {lessonDetailId ? (
              <LessonDetailWorkspace lessonId={lessonDetailId} showBackButton={false} />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <Sheet
        open={puzzleSetDetailId !== null}
        onOpenChange={(open) => !open && setPuzzleSetDetailId(null)}
      >
        <SheetContent className="w-[96vw] overflow-y-auto sm:max-w-[1320px]">
          <SheetHeader>
            <SheetTitle>Puzzle Set Details</SheetTitle>
            <SheetDescription>Create, edit, preview, and reorder puzzles here.</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">
            {puzzleSetDetailId ? (
              <PuzzleSetDetailWorkspace puzzleSetId={puzzleSetDetailId} showBackButton={false} />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
      <AdminDeleteConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={
          deleteTarget?.kind === "lesson-link"
            ? "Remove lesson from level?"
            : deleteTarget?.kind === "level"
              ? "Delete level?"
              : "Delete puzzle set?"
        }
        description={
          deleteTarget?.kind === "lesson-link" ? (
            <>
              Remove <span className="font-medium text-zinc-700">{deleteTarget.lesson.title}</span> from this
              level. The lesson itself will not be deleted.
            </>
          ) : deleteTarget?.kind === "level" ? (
            <>
              Delete <span className="font-medium text-zinc-700">{deleteTarget.level.name}</span>. It must have
              no content assigned.
            </>
          ) : (
            <>
              Delete <span className="font-medium text-zinc-700">{deleteTarget?.puzzleSet.title}</span> and all
              of its puzzles. This action cannot be undone.
            </>
          )
        }
        confirmLabel={deleteTarget?.kind === "lesson-link" ? "Remove" : "Delete"}
        isDeleting={isDeleting}
        onConfirm={() => {
          if (deleteTarget?.kind === "level") {
            void onDeleteLevel(deleteTarget.level._id);
          } else if (deleteTarget?.kind === "puzzle-set") {
            void onDeletePuzzleSet(deleteTarget.puzzleSet);
          } else if (deleteTarget?.kind === "lesson-link") {
            void onUnlinkLesson(deleteTarget.lesson._id);
          }
        }}
      />
    </div>
  );
}

/* ─────────────────────── Sortable Puzzle Set Row ────────────────────── */

function SortablePuzzleSetRow({
  puzzleSet,
  allLevels,
  onEdit,
  onManageDetails,
  onTogglePublish,
  onDelete,
  onMove
}: {
  puzzleSet: LevelMapPuzzleSet;
  allLevels: LevelMapEntry[];
  onEdit: () => void;
  onManageDetails: () => void;
  onTogglePublish: () => void;
  onDelete: () => void;
  onMove: (levelId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: puzzleSet._id
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2 bg-white px-3 py-2 text-sm",
        isDragging && "z-10 shadow-md"
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab text-zinc-300 hover:text-zinc-500 active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>

      <div className="flex-1 min-w-0">
        <p className="truncate font-medium text-zinc-800">{puzzleSet.title}</p>
        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
          {puzzleSet.puzzleType ? (
            <span className="text-xs text-zinc-500">
              {PUZZLE_TYPE_LABELS[puzzleSet.puzzleType as PuzzleType] ?? puzzleSet.puzzleType}
            </span>
          ) : null}
          <span
            className={cn(
              "rounded border px-1.5 py-0.5 text-xs font-medium",
              difficultyBadgeClass(puzzleSet.difficulty)
            )}
          >
            {puzzleSet.difficulty}
          </span>
          <span className="text-xs text-zinc-400">{puzzleSet.subject}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {puzzleSet.isPublished ? (
          <span className="flex items-center gap-1 text-xs text-emerald-600">
            <Check className="size-3" /> Live
          </span>
        ) : (
          <span className="text-xs text-zinc-400">Draft</span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {/* Move to level */}
        {allLevels.length > 1 && (
          <select
            className="h-7 rounded border border-zinc-200 bg-transparent px-1.5 text-xs text-zinc-600"
            value=""
            onChange={(e) => {
              if (e.target.value) onMove(e.target.value);
            }}
            title="Move to a different level"
          >
            <option value="">Move to…</option>
            {allLevels
              .filter((l) => !l.puzzleSets.some((ps) => ps._id === puzzleSet._id))
              .map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name}
                </option>
              ))}
          </select>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-sky-600 hover:bg-sky-50 hover:text-sky-700"
          onClick={onEdit}
          title="Edit puzzle set metadata"
        >
          <Pencil className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700"
          onClick={onManageDetails}
          title="Manage puzzle set details"
        >
          <Puzzle className="size-4" />
          <span className="text-xs font-semibold">Puzzle details</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            "h-8 px-2",
            puzzleSet.isPublished
              ? "text-amber-600 hover:bg-amber-50 hover:text-amber-700"
              : "text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
          )}
          onClick={onTogglePublish}
          title={puzzleSet.isPublished ? "Unpublish (hide from students)" : "Publish (make visible to students)"}
        >
          {puzzleSet.isPublished ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-red-500 hover:bg-red-50 hover:text-red-700"
          onClick={onDelete}
          title="Delete puzzle set"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </div>
  );
}

/* ─────────────────────────── Lesson Row ────────────────────────────── */

function LessonRow({
  lesson,
  allLevels,
  onEditContent,
  onUnlink,
  onMove
}: {
  lesson: LevelMapLesson;
  allLevels: LevelMapEntry[];
  onEditContent: () => void;
  onUnlink: () => void;
  onMove: (levelId: string) => void;
}) {
  return (
    <div className="flex items-center gap-2 bg-white px-3 py-2 text-sm">
      <div className="flex-1 min-w-0">
        <p className="truncate font-medium text-zinc-800">{lesson.title}</p>
        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
          <span className="text-xs text-zinc-500">{lesson.topicName}</span>
          <span
            className={cn(
              "rounded border px-1.5 py-0.5 text-xs font-medium",
              difficultyBadgeClass(lesson.difficulty)
            )}
          >
            {lesson.difficulty}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {lesson.isPublished ? (
          <span className="flex items-center gap-1 text-xs text-emerald-600">
            <Check className="size-3" /> Live
          </span>
        ) : (
          <span className="text-xs text-zinc-400">Draft</span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {/* Move to level */}
        {allLevels.length > 1 && (
          <select
            className="h-7 rounded border border-zinc-200 bg-transparent px-1.5 text-xs text-zinc-600"
            value=""
            onChange={(e) => {
              if (e.target.value) onMove(e.target.value);
            }}
            title="Move to a different level"
          >
            <option value="">Move to…</option>
            {allLevels
              .filter((l) => !l.lessons.some((les) => les._id === lesson._id))
              .map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name}
                </option>
              ))}
          </select>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700"
          onClick={onEditContent}
          title="Manage lesson details"
        >
          <BookOpen className="size-4" />
          <span className="text-xs font-semibold">Lesson details</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-orange-600 hover:bg-orange-50 hover:text-orange-700"
          onClick={onUnlink}
          title="Remove from this level (lesson is not deleted)"
        >
          <Unlink2 className="size-4" />
        </Button>
      </div>
    </div>
  );
}

/* ─────────────────────── Puzzle Set Sheet ───────────────────────────── */

type PuzzleSetFormState = {
  title: string;
  subject: "MATH" | "VALUES";
  levelId: string;
  puzzleType: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  description: string;
  totalTimeLimit: string;
  setOrder: number;
};

function PuzzleSetSheet({
  open,
  state,
  allLevels,
  onClose,
  onSaved,
  createPuzzleSet,
  updatePuzzleSetMetadata
}: {
  open: boolean;
  state: PuzzleSetSheetState;
  allLevels: LevelMapEntry[];
  onClose: () => void;
  onSaved: () => void;
  createPuzzleSet: ReturnType<typeof useMutation<typeof api.puzzleSets.createPuzzleSet>>;
  updatePuzzleSetMetadata: ReturnType<
    typeof useMutation<typeof api.puzzleSets.updatePuzzleSetMetadata>
  >;
}) {
  const isEditing = state.mode === "edit" && state.set !== undefined;
  const level = allLevels.find((l) => l._id === state.levelId);
  const nextOrder = (level?.puzzleSets.length ?? 0) + 1;

  const [form, setForm] = useState<PuzzleSetFormState>(() => ({
    title: state.set?.title ?? "",
    subject: state.set?.subject ?? "MATH",
    levelId: state.levelId,
    puzzleType: state.set?.puzzleType ?? "image-multichoice",
    difficulty: (state.set?.difficulty as "EASY" | "MEDIUM" | "HARD") ?? "EASY",
    description: "",
    totalTimeLimit: "",
    setOrder: state.set?.setOrder ?? nextOrder
  }));
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setIsSaving(true);
    try {
      const totalTimeLimit = form.totalTimeLimit ? Number(form.totalTimeLimit) : undefined;
      if (isEditing && state.set) {
        await updatePuzzleSetMetadata({
          puzzleSetId: state.set._id as never,
          subject: form.subject,
          levelId: form.levelId as never,
          setOrder: form.setOrder,
          title: form.title,
          puzzleType: form.puzzleType as never,
          difficulty: form.difficulty,
          ...(form.description.trim() ? { description: form.description.trim() } : {}),
          ...(totalTimeLimit !== undefined ? { totalTimeLimit } : {})
        });
      } else {
        await createPuzzleSet({
          subject: form.subject,
          levelId: form.levelId as never,
          setOrder: form.setOrder,
          title: form.title,
          puzzleType: form.puzzleType as never,
          difficulty: form.difficulty,
          ...(form.description.trim() ? { description: form.description.trim() } : {}),
          ...(totalTimeLimit !== undefined ? { totalTimeLimit } : {})
        });
      }
      onSaved();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not save puzzle set.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{isEditing ? "Edit Puzzle Set" : "New Puzzle Set"}</SheetTitle>
          <SheetDescription>
            {isEditing
              ? `Update metadata for "${state.set?.title}".`
              : `Add a puzzle set to ${level?.name ?? "this level"}.`}
          </SheetDescription>
        </SheetHeader>

        <form className="flex flex-1 flex-col gap-4 px-4 pt-2" onSubmit={onSubmit}>
          <div className="space-y-1">
            <Label>Title</Label>
            <Input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Apple Count Warm-up"
            />
          </div>

          <div className="space-y-1">
            <Label>Level</Label>
            <select
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
              value={form.levelId}
              onChange={(e) => setForm((f) => ({ ...f, levelId: e.target.value }))}
            >
              {allLevels.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Subject</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value as "MATH" | "VALUES" }))}
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label>Difficulty</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                value={form.difficulty}
                onChange={(e) =>
                  setForm((f) => ({ ...f, difficulty: e.target.value as "EASY" | "MEDIUM" | "HARD" }))
                }
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <Label>Set Order</Label>
            <Input
              type="number"
              min={1}
              value={form.setOrder}
              onChange={(e) =>
                setForm((f) => ({ ...f, setOrder: Number(e.target.value) || 1 }))
              }
            />
          </div>

          <div className="space-y-2">
            <Label>Puzzle Type</Label>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {PUZZLE_TYPE_OPTIONS.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, puzzleType: type }))}
                  className={cn(
                    "rounded-md border px-3 py-2 text-left text-xs transition",
                    form.puzzleType === type
                      ? "border-zinc-900 bg-zinc-50 font-medium"
                      : "border-zinc-200 hover:border-zinc-400"
                  )}
                >
                  {PUZZLE_TYPE_LABELS[type]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <Label>Description (optional)</Label>
            <textarea
              rows={2}
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="space-y-1">
            <Label>Time Limit (seconds, optional)</Label>
            <Input
              type="number"
              min={1}
              placeholder="e.g. 120"
              value={form.totalTimeLimit}
              onChange={(e) => setForm((f) => ({ ...f, totalTimeLimit: e.target.value }))}
            />
          </div>

          {formError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </div>
          )}

          <SheetFooter className="px-0">
            <Button type="submit" className="w-full" disabled={isSaving}>
              {isSaving ? "Saving…" : isEditing ? "Save Changes" : "Create Puzzle Set"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

/* ─────────────────────── Add Lesson Sheet ───────────────────────────── */

function AddLessonSheet({
  open,
  levelId,
  allLevels,
  onClose,
  onCreated
}: {
  open: boolean;
  levelId: string;
  allLevels: LevelMapEntry[];
  onClose: () => void;
  onCreated: (lessonId: string) => void;
}) {
  const level = allLevels.find((l) => l._id === levelId);
  const topicsRaw = useQuery(api.topics.listTopics, {});
  const createLesson = useMutation(api.lessons.createLesson);
  const [title, setTitle] = useState("");
  const [topicId, setTopicId] = useState("");
  const [difficulty, setDifficulty] = useState<LessonDifficulty>("EASY");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const topics = useMemo(
    () =>
      (topicsRaw ?? []) as Array<{
        _id: string;
        name: string;
        subject: "MATH" | "VALUES";
      }>,
    [topicsRaw]
  );
  const selectedTopicId = topicId || topics[0]?._id || "";

  async function onCreateLesson(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormError("Lesson title is required.");
      return;
    }
    if (!selectedTopicId) {
      setFormError("Choose a topic for this lesson.");
      return;
    }

    setIsSaving(true);
    try {
      const result = await createLesson({
        topicId: selectedTopicId as never,
        levelId: levelId as never,
        title: trimmedTitle,
        difficulty
      });
      onCreated(result.lessonId as string);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not create lesson.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Add Lesson to {level?.name}</SheetTitle>
          <SheetDescription>
            Create a lesson in this level, then edit its details without leaving the map.
          </SheetDescription>
        </SheetHeader>
        <div className="px-4 pt-4 space-y-5">
          <form className="space-y-4" onSubmit={onCreateLesson}>
            <div className="space-y-2">
              <Label htmlFor="level-map-lesson-title">Title</Label>
              <Input
                id="level-map-lesson-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="See, point, and count"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="level-map-lesson-topic">Topic</Label>
              <select
                id="level-map-lesson-topic"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                value={selectedTopicId}
                onChange={(e) => setTopicId(e.target.value)}
                disabled={topicsRaw === undefined || topics.length === 0}
              >
                <option value="">Select topic</option>
                {topics.map((topic) => (
                  <option key={topic._id} value={topic._id}>
                    {topic.name} ({topic.subject})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="level-map-lesson-difficulty">Difficulty</Label>
              <select
                id="level-map-lesson-difficulty"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as LessonDifficulty)}
              >
                {LESSON_DIFFICULTIES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>

            {formError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            ) : null}

            <Button
              type="submit"
              className="w-full"
              disabled={isSaving || topicsRaw === undefined || topics.length === 0}
            >
              {isSaving ? "Creating..." : "Create and Edit Details"}
            </Button>
          </form>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Or attach an existing lesson
            </p>
            <ExistingLessonReassigner
              targetLevelId={levelId}
              allLevels={allLevels}
              onDone={onClose}
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ─────────────────── Existing Lesson Reassigner ────────────────────── */

function ExistingLessonReassigner({
  targetLevelId,
  allLevels,
  onDone
}: {
  targetLevelId: string;
  allLevels: LevelMapEntry[];
  onDone: () => void;
}) {
  const updateLessonMetadata = useMutation(api.lessons.updateLessonMetadata);
  const lessonsRaw = useQuery(api.lessons.listLessons, {});
  const [error, setError] = useState<string | null>(null);

  const attachedLessonIds = useMemo(
    () => new Set(allLevels.flatMap((level) => level.lessons.map((lesson) => lesson._id))),
    [allLevels]
  );

  const otherLevelLessons = useMemo<AttachableLesson[]>(
    () =>
      allLevels
        .filter((level) => level._id !== targetLevelId)
        .flatMap((level) =>
          level.lessons.map((lesson) => ({ ...lesson, fromLevelName: level.name }))
        ),
    [allLevels, targetLevelId]
  );

  const unassignedLessons = useMemo<AttachableLesson[]>(() => {
    if (lessonsRaw === undefined) return [];

    return (
      lessonsRaw as Array<{
        _id: string;
        title: string;
        topicId: string;
        topic: { name?: string } | null;
        levelId?: string;
        isPublished: boolean;
        difficulty: string;
      }>
    )
      .filter((lesson) => !lesson.levelId && !attachedLessonIds.has(lesson._id))
      .map((lesson) => ({
        _id: lesson._id,
        title: lesson.title,
        topicName: lesson.topic?.name ?? "No topic name",
        topicId: lesson.topicId,
        isPublished: lesson.isPublished,
        difficulty: lesson.difficulty,
        fromLevelName: "Unassigned"
      }));
  }, [attachedLessonIds, lessonsRaw]);

  const attachableLessons = useMemo(
    () => [...unassignedLessons, ...otherLevelLessons],
    [otherLevelLessons, unassignedLessons]
  );

  if (lessonsRaw === undefined) {
    return (
      <div className="rounded-md border border-zinc-200 px-3 py-4 text-center text-xs text-zinc-500">
        Loading existing lessons...
      </div>
    );
  }

  if (attachableLessons.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-zinc-200 px-3 py-4 text-center text-xs text-zinc-400">
        No unassigned lessons or lessons from other levels.
      </div>
    );
  }

  return (
    <div className="divide-y divide-zinc-100 rounded-md border border-zinc-200 max-h-64 overflow-y-auto">
      {attachableLessons.map((lesson) => (
        <div key={lesson._id} className="flex items-center gap-2 px-3 py-2 text-sm bg-white">
          <div className="flex-1 min-w-0">
            <p className="truncate font-medium text-zinc-800">{lesson.title}</p>
            <p className="text-xs text-zinc-500">
              {lesson.fromLevelName} · {lesson.topicName}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 shrink-0 px-2 text-xs"
            onClick={async () => {
              setError(null);
              try {
                await updateLessonMetadata({
                  lessonId: lesson._id as never,
                  topicId: lesson.topicId as never,
                  levelId: targetLevelId as never,
                  title: lesson.title,
                  difficulty: lesson.difficulty as never
                });
                onDone();
              } catch (e) {
                setError(e instanceof Error ? e.message : "Could not attach lesson.");
              }
            }}
          >
            Attach
          </Button>
        </div>
      ))}
      {error && (
        <p className="px-3 py-2 text-xs text-red-600">{error}</p>
      )}
    </div>
  );
}
