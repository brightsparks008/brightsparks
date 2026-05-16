"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@repo/convex/api";
import { useMutation, useQuery } from "convex/react";
import { Copy, ExternalLink, Plus, Trash2, GripVertical } from "lucide-react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { z } from "zod";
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
import { PuzzleSetDetailWorkspace } from "@/components/admin/puzzle-set-detail-page-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  PUZZLE_TYPE_LABELS,
  ALL_PUZZLE_TYPES,
  type PuzzleType,
  isSupportedType
} from "@/types/puzzle";

/* ─── Constants ─── */

const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
const SUBJECTS = ["MATH", "VALUES"] as const;
const DEFAULT_PATH_NAME_FRAGMENT = "kinder";
const DEFAULT_LEVEL_NAME = "topic 1";

/* ─── Schema ─── */

const puzzleSetFormSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters."),
  description: z.string().max(500).optional(),
  subject: z.enum(SUBJECTS),
  levelId: z.string().min(1, "Level is required."),
  setOrder: z.number().int().min(1, "Order must be at least 1."),
  puzzleType: z.enum(ALL_PUZZLE_TYPES),
  difficulty: z.enum(DIFFICULTIES),
  totalTimeLimit: z
    .string()
    .optional()
    .refine((value) => !value || (Number.isInteger(Number(value)) && Number(value) > 0), {
      message: "Use a positive whole number for time limit seconds."
    })
});

type PuzzleSetFormValues = z.infer<typeof puzzleSetFormSchema>;
type DifficultyFilter = "ALL" | (typeof DIFFICULTIES)[number];
type SubjectFilter = "ALL" | (typeof SUBJECTS)[number];
type PublishFilter = "ALL" | "PUBLISHED" | "DRAFT";

type PuzzleSetDoc = {
  _id: string;
  title: string;
  description?: string;
  topicId?: string;
  subject: "MATH" | "VALUES";
  difficulty: string;
  levelId: string;
  setOrder?: number;
  gradeLevel: string;
  puzzleType?: string;
  resolvedPuzzleType?: string | null;
  hasMixedPuzzleTypes?: boolean;
  totalTimeLimit?: number;
  isPublished: boolean;
  puzzleCount: number;
  level?: { name: string; pathId: string } | null;
  path?: { name: string; _id: string } | null;
};

const defaultPuzzleSetForm: PuzzleSetFormValues = {
  title: "",
  description: "",
  subject: "MATH",
  levelId: "",
  setOrder: 1,
  puzzleType: "image-multichoice",
  difficulty: "EASY",
  totalTimeLimit: ""
};

const PUZZLE_TYPE_OPTIONS: PuzzleType[] = ALL_PUZZLE_TYPES.filter((type) => type !== "word-search");

function toPositiveInt(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value >= 1) {
    return Math.trunc(value);
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed >= 1) {
      return Math.trunc(parsed);
    }
  }
  return undefined;
}

function getSetOrderFromPuzzleSet(puzzleSet: PuzzleSetDoc): number {
  const raw = puzzleSet as Record<string, unknown>;
  return (
    toPositiveInt(raw.setOrder) ??
    toPositiveInt(raw.order) ??
    toPositiveInt(raw.topicOrder) ??
    defaultPuzzleSetForm.setOrder
  );
}

function getPuzzleSetFormValues(puzzleSet: PuzzleSetDoc): PuzzleSetFormValues {
  return {
    title: puzzleSet.title,
    description: puzzleSet.description ?? "",
    subject: puzzleSet.subject,
    levelId: puzzleSet.levelId,
    setOrder: getSetOrderFromPuzzleSet(puzzleSet),
    puzzleType: getPuzzleTypeFromSet(puzzleSet),
    difficulty: puzzleSet.difficulty as PuzzleSetFormValues["difficulty"],
    totalTimeLimit: puzzleSet.totalTimeLimit !== undefined ? String(puzzleSet.totalTimeLimit) : ""
  };
}

/* ─── Entry ─── */

export function PuzzleSetsPageClient() {
  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="Puzzle Sets"
          subtitle="Manage set metadata, publish state, and detail navigation."
        >
          <PuzzleSetsContent />
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}

/* ─── Main content ─── */

function PuzzleSetsContent() {
  /* Filters */
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>("ALL");
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>("ALL");
  const [pathFilter, setPathFilter] = useState<string>("ALL");
  const [levelFilter, setLevelFilter] = useState<string>("ALL");
  const [publishFilter, setPublishFilter] = useState<PublishFilter>("ALL");
  const [search, setSearch] = useState("");
  const hasAppliedDefaultPath = useRef(false);
  const hasAppliedDefaultLevel = useRef(false);

  /* Sheet state */
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingSet, setEditingSet] = useState<PuzzleSetDoc | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [activeDetailSetId, setActiveDetailSetId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PuzzleSetDoc | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  /* Dnd state */
  const [orderedPuzzleSets, setOrderedPuzzleSets] = useState<PuzzleSetDoc[]>([]);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  /* Data */
  const paths = useQuery(api.learningPaths.listLearningPaths, {});
  const levels = useQuery(
    api.levels.listLevels,
    pathFilter === "ALL" ? {} : { pathId: pathFilter as never }
  );
  const puzzleSets = useQuery(api.puzzleSets.listPuzzleSets, {
    ...(subjectFilter === "ALL" ? {} : { subject: subjectFilter }),
    ...(pathFilter === "ALL" ? {} : { pathId: pathFilter as never }),
    ...(levelFilter === "ALL" ? {} : { levelId: levelFilter as never }),
    ...(difficultyFilter === "ALL" ? {} : { difficulty: difficultyFilter }),
    ...(publishFilter === "ALL" ? {} : { isPublished: publishFilter === "PUBLISHED" }),
    ...(search.trim() ? { search: search.trim() } : {})
  });

  /* Mutations */
  const createPuzzleSet = useMutation(api.puzzleSets.createPuzzleSet);
  const updatePuzzleSetMetadata = useMutation(api.puzzleSets.updatePuzzleSetMetadata);
  const deletePuzzleSet = useMutation(api.puzzleSets.deletePuzzleSet);
  const setPuzzleSetPublished = useMutation(api.puzzleSets.setPuzzleSetPublished);
  const duplicatePuzzleSetMut = useMutation(api.puzzleSets.duplicatePuzzleSet);
  const reorderPuzzleSets = useMutation(api.puzzleSets.reorderPuzzleSets);
  const updatePuzzleSetLevelAndOrder = useMutation(api.puzzleSets.updatePuzzleSetLevelAndOrder);

  useEffect(() => {
    if (hasAppliedDefaultPath.current || paths === undefined || pathFilter !== "ALL") {
      return;
    }

    const preferredPath = paths.find((path) =>
      path.name.toLowerCase().includes(DEFAULT_PATH_NAME_FRAGMENT)
    );

    hasAppliedDefaultPath.current = true;
    if (preferredPath) {
      setPathFilter(preferredPath._id);
    }
  }, [pathFilter, paths]);

  useEffect(() => {
    if (
      hasAppliedDefaultLevel.current ||
      levels === undefined ||
      pathFilter === "ALL" ||
      levelFilter !== "ALL"
    ) {
      return;
    }

    const preferredLevel = levels.find(
      (level) => level.name.toLowerCase() === DEFAULT_LEVEL_NAME
    );

    hasAppliedDefaultLevel.current = true;
    if (preferredLevel) {
      setLevelFilter(preferredLevel._id);
    }
  }, [levelFilter, levels, pathFilter]);

  useEffect(() => {
    if (puzzleSets) {
      setOrderedPuzzleSets(puzzleSets as PuzzleSetDoc[]);
    }
  }, [puzzleSets]);

  /* Form */
  const form = useForm<PuzzleSetFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(puzzleSetFormSchema as any),
    defaultValues: defaultPuzzleSetForm
  });

  const isEditing = editingSet !== null;

  useEffect(() => {
    if (!sheetOpen || levels === undefined) {
      return;
    }

    if (editingSet) {
      form.reset(getPuzzleSetFormValues(editingSet));
      return;
    }

    form.reset({
      ...defaultPuzzleSetForm,
      levelId: levels[0]?._id ?? ""
    });
  }, [editingSet, form, levels, sheetOpen]);

  /* Sheet openers */
  function openCreate() {
    setEditingSet(null);
    setFormError(null);
    setSheetOpen(true);
  }

  function openEdit(puzzleSet: PuzzleSetDoc) {
    setEditingSet(puzzleSet);
    setFormError(null);
    setSheetOpen(true);
  }

  /* Form submit */
  async function onSubmit(values: PuzzleSetFormValues) {
    setFormError(null);
    try {
      const totalTimeLimit = values.totalTimeLimit ? Number(values.totalTimeLimit) : undefined;
      if (isEditing && editingSet) {
        const updatePayload = {
          puzzleSetId: editingSet._id as never,
          subject: values.subject,
          levelId: values.levelId as never,
          setOrder: values.setOrder,
          title: values.title,
          puzzleType: values.puzzleType,
          difficulty: values.difficulty,
          ...(values.description?.trim() ? { description: values.description.trim() } : {}),
          ...(totalTimeLimit !== undefined ? { totalTimeLimit } : {})
        };
        const compatibilityPayload = {
          puzzleSetId: editingSet._id as never,
          levelId: values.levelId as never,
          title: values.title,
          puzzleType: values.puzzleType,
          difficulty: values.difficulty,
          ...(editingSet.topicId ? { topicId: editingSet.topicId as never } : {}),
          ...(values.description?.trim() ? { description: values.description.trim() } : {}),
          ...(totalTimeLimit !== undefined ? { totalTimeLimit } : {})
        };

        try {
          await updatePuzzleSetMetadata(updatePayload);
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          const shouldRetryCompatibility =
            Boolean(editingSet.topicId) &&
            (message.includes("required field `topicId`") ||
              message.includes("Object contains extra field"));

          if (!shouldRetryCompatibility) {
            throw error;
          }

          await updatePuzzleSetMetadata(compatibilityPayload as never);
        }
      } else {
        await createPuzzleSet({
          subject: values.subject,
          levelId: values.levelId as never,
          setOrder: values.setOrder,
          title: values.title,
          puzzleType: values.puzzleType,
          difficulty: values.difficulty,
          ...(values.description?.trim() ? { description: values.description.trim() } : {}),
          ...(totalTimeLimit !== undefined ? { totalTimeLimit } : {})
        });
      }
      setSheetOpen(false);
      setEditingSet(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save puzzle set.");
    }
  }

  /* Drag and drop */
  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    setOrderedPuzzleSets((current) => {
      const oldIndex = current.findIndex((ps) => ps._id === active.id);
      const newIndex = current.findIndex((ps) => ps._id === over.id);
      if (oldIndex < 0 || newIndex < 0) return current;
      return arrayMove(current, oldIndex, newIndex);
    });
  }

  async function onSaveOrder() {
    setActionError(null);
    setIsSavingOrder(true);
    try {
      await reorderPuzzleSets({
        orderedPuzzleSetIds: orderedPuzzleSets.map((p) => p._id as never)
      });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not save order.");
    } finally {
      setIsSavingOrder(false);
    }
  }
  
  async function onChangeLevel(puzzleSetId: string, levelId: string) {
    setActionError(null);
    try {
      await updatePuzzleSetLevelAndOrder({
        puzzleSetId: puzzleSetId as never,
        levelId: levelId as never
      });
    } catch (error) {
       setActionError(error instanceof Error ? error.message : "Could not change level.");
    }
  }

  const initialOrder = puzzleSets?.map((p) => p._id).join("|") ?? "";
  const currentOrder = orderedPuzzleSets.map((p) => p._id).join("|");
  const hasOrderChanges = initialOrder !== currentOrder;

  /* Actions */
  async function onDelete() {
    if (!deleteTarget) return;
    setActionError(null);
    setIsDeleting(true);
    try {
      await deletePuzzleSet({ puzzleSetId: deleteTarget._id as never });
      setDeleteTarget(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not delete puzzle set.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function onTogglePublish(puzzleSetId: string, currentState: boolean) {
    setActionError(null);
    try {
      await setPuzzleSetPublished({
        puzzleSetId: puzzleSetId as never,
        isPublished: !currentState
      });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not change publish state.");
    }
  }

  async function onDuplicate(puzzleSetId: string) {
    setActionError(null);
    try {
      await duplicatePuzzleSetMut({ puzzleSetId: puzzleSetId as never });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not duplicate puzzle set.");
    }
  }

  /* Loading */
  if (puzzleSets === undefined || paths === undefined || levels === undefined) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-col items-center gap-2">
          <div className="size-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
          <p className="text-sm text-zinc-500">Loading puzzle sets…</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          {/* Top bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div>
                <CardTitle>Puzzle Sets</CardTitle>
                <CardDescription>Filter, create, and manage puzzle sets.</CardDescription>
              </div>
              <Badge variant="secondary" className="tabular-nums">
                {puzzleSets.length} {puzzleSets.length === 1 ? "set" : "sets"}
              </Badge>
            </div>
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" />
              New Puzzle Set
            </Button>
          </div>

          {/* Filter bar */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search…"
              className="h-8 w-44"
            />
            <FilterSelect
              value={subjectFilter}
              onChange={(v) => {
                setSubjectFilter(v as SubjectFilter);
              }}
              options={[
                { label: "All Subjects", value: "ALL" },
                ...SUBJECTS.map((s) => ({ label: s, value: s }))
              ]}
            />
            <FilterSelect
              value={pathFilter}
              onChange={(v) => {
                setPathFilter(v);
                setLevelFilter("ALL");
              }}
              options={[
                { label: "All Paths", value: "ALL" },
                ...paths.map((p) => ({ label: p.name, value: p._id }))
              ]}
            />
            <FilterSelect
              value={levelFilter}
              onChange={setLevelFilter}
              options={[
                { label: "All Levels", value: "ALL" },
                ...levels.map((level) => ({ label: `${level.path?.name ?? "Path"} · ${level.name}`, value: level._id }))
              ]}
            />
            <FilterSelect
              value={difficultyFilter}
              onChange={(v) => setDifficultyFilter(v as DifficultyFilter)}
              options={[
                { label: "All Difficulties", value: "ALL" },
                ...DIFFICULTIES.map((d) => ({ label: d, value: d }))
              ]}
            />

            <div className="flex gap-0.5 rounded-full bg-zinc-100 p-0.5">
              {(
                [
                  ["ALL", "All"],
                  ["PUBLISHED", "Published"],
                  ["DRAFT", "Draft"]
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setPublishFilter(value as PublishFilter)}
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                    publishFilter === value
                      ? "bg-white text-zinc-900 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            {hasOrderChanges ? (
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-amber-600">Order changes unsaved</span>
                <Button size="sm" onClick={onSaveOrder} disabled={isSavingOrder} variant="outline">
                  {isSavingOrder ? "Saving..." : "Save Puzzle Order"}
                </Button>
              </div>
            ) : <div />}
          </div>

          {actionError ? (
            <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {actionError}
            </div>
          ) : null}

          {orderedPuzzleSets.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-zinc-300 py-12 text-center">
              <div className="rounded-full bg-zinc-100 p-3">
                <Plus className="size-5 text-zinc-400" />
              </div>
              <div>
                <p className="font-medium text-zinc-700">No puzzle sets found</p>
                <p className="text-sm text-zinc-500">Adjust filters or create a new puzzle set.</p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-zinc-200">
              <div className="min-w-[900px] divide-y divide-zinc-200 text-sm">
                {/* Table Header */}
                <div className="flex items-center gap-3 bg-zinc-50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  <div className="w-8 shrink-0"></div>
                  <div className="w-[200px] shrink-0">Title & Subject</div>
                  <div className="min-w-[150px] flex-1">Path & Level</div>
                  <div className="w-16 shrink-0 text-center">Order</div>
                  <div className="w-32 shrink-0">Type & Difficulty</div>
                  <div className="w-20 shrink-0 text-center">Puzzles</div>
                  <div className="w-[300px] shrink-0 text-right">Actions</div>
                </div>
                
                {/* Table Body */}
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={orderedPuzzleSets.map((ps) => ps._id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="divide-y divide-zinc-100 bg-white">
                      {orderedPuzzleSets.map((puzzleSet) => (
                        <SortablePuzzleSetRow
                          key={puzzleSet._id}
                          puzzleSet={puzzleSet}
                          levels={levels as Array<{ _id: string; name: string; path?: { name: string } | null }>}
                          isManaging={activeDetailSetId === puzzleSet._id}
                          onManage={() =>
                            setActiveDetailSetId((current) =>
                              current === puzzleSet._id ? null : puzzleSet._id
                            )
                          }
                          onEdit={() => openEdit(puzzleSet as PuzzleSetDoc)}
                          onTogglePublish={() => onTogglePublish(puzzleSet._id, puzzleSet.isPublished)}
                          onDuplicate={() => onDuplicate(puzzleSet._id)}
                          onDelete={() => {
                            setActionError(null);
                            setDeleteTarget(puzzleSet as PuzzleSetDoc);
                          }}
                          onChangeLevel={(levelId) => onChangeLevel(puzzleSet._id, levelId)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      {activeDetailSetId ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Puzzle Workspace</CardTitle>
            <CardDescription>
              Modify, add, reorder, and delete puzzles for selected puzzle set.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PuzzleSetDetailWorkspace puzzleSetId={activeDetailSetId} showBackButton={false} />
          </CardContent>
        </Card>
      ) : null}

      {/* ---- Create / Edit Sheet ---- */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{isEditing ? "Edit Puzzle Set" : "New Puzzle Set"}</SheetTitle>
            <SheetDescription>
              {isEditing
                ? `Update metadata for "${editingSet?.title}".`
                : "Create a draft set with a fixed puzzle type."}
            </SheetDescription>
          </SheetHeader>

          <form className="flex flex-1 flex-col gap-5 px-4" onSubmit={form.handleSubmit(onSubmit)}>
            <PuzzleSetFields form={form} levels={levels as Array<{ _id: string; name: string; path?: { name: string } | null }>} />

            {formError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            ) : null}

            <SheetFooter className="px-0">
              <Button
                type="submit"
                className="w-full"
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting
                  ? "Saving…"
                  : isEditing
                    ? "Save Changes"
                    : "Create Puzzle Set"}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
      <AdminDeleteConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete puzzle set?"
        description={
          <>
            Delete <span className="font-medium text-zinc-700">{deleteTarget?.title}</span> and all of its
            puzzles. This action cannot be undone.
          </>
        }
        isDeleting={isDeleting}
        onConfirm={() => void onDelete()}
      />
    </>
  );
}

/* ─── Form fields ─── */

function PuzzleSetFields({
  form,
  levels
}: {
  form: UseFormReturn<PuzzleSetFormValues>;
  levels: Array<{ _id: string; name: string; path?: { name: string } | null }>;
}) {
  const selectedType = form.watch("puzzleType");

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="ps-title">Title</Label>
        <Input id="ps-title" placeholder="Shape Hunters - Easy" {...form.register("title")} />
        <FieldError message={form.formState.errors.title?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ps-description">Description</Label>
        <textarea
          id="ps-description"
          rows={2}
          className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
          placeholder="Optional set description"
          {...form.register("description")}
        />
        <FieldError message={form.formState.errors.description?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ps-subject">Subject</Label>
        <select
          id="ps-subject"
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
          {...form.register("subject")}
        >
          {SUBJECTS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <FieldError message={form.formState.errors.subject?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ps-level">Level</Label>
        <select
          id="ps-level"
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
          {...form.register("levelId")}
        >
          <option value="">Select level</option>
          {levels.map((level) => (
            <option key={level._id} value={level._id}>
              {(level.path?.name ?? "Path")} · {level.name}
            </option>
          ))}
        </select>
        <FieldError message={form.formState.errors.levelId?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ps-order">Set Order</Label>
        <Input
          id="ps-order"
          type="number"
          min={1}
          {...form.register("setOrder", { valueAsNumber: true })}
        />
        <FieldError message={form.formState.errors.setOrder?.message} />
      </div>

      <div className="space-y-2">
        <Label>Puzzle Type</Label>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {PUZZLE_TYPE_OPTIONS.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() =>
                form.setValue("puzzleType", type, {
                  shouldValidate: true,
                  shouldDirty: true
                })
              }
              className={cn(
                "rounded-md border px-3 py-2 text-left text-sm transition",
                selectedType === type
                  ? "border-zinc-900 bg-zinc-50 font-medium"
                  : "border-zinc-200 hover:border-zinc-400"
              )}
            >
              {PUZZLE_TYPE_LABELS[type]}
            </button>
          ))}
        </div>
        <input type="hidden" {...form.register("puzzleType")} />
        <FieldError message={form.formState.errors.puzzleType?.message} />
      </div>

      <div className="grid grid-cols-1 gap-3">
        <div className="space-y-2">
          <Label htmlFor="ps-difficulty">Difficulty</Label>
          <select
            id="ps-difficulty"
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
            {...form.register("difficulty")}
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <FieldError message={form.formState.errors.difficulty?.message} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="ps-time">Time Limit (seconds)</Label>
        <Input
          id="ps-time"
          type="number"
          min={1}
          step={1}
          placeholder="Optional"
          {...form.register("totalTimeLimit")}
        />
        <FieldError message={form.formState.errors.totalTimeLimit?.message} />
      </div>
    </>
  );
}

/* ─── Helpers ─── */

function FilterSelect({
  value,
  onChange,
  options
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
}) {
  return (
    <select
      className="h-8 rounded-md border border-zinc-200 bg-transparent px-2 text-xs text-zinc-700 shadow-xs"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

function FieldError({ message }: { message: string | undefined }) {
  return message ? <p className="text-xs text-red-600">{message}</p> : null;
}

function getPuzzleTypeFromSet(value: { puzzleType?: string; resolvedPuzzleType?: string | null }) {
  if (value.puzzleType && isSupportedType(value.puzzleType)) {
    return value.puzzleType;
  }
  if (value.resolvedPuzzleType && isSupportedType(value.resolvedPuzzleType)) {
    return value.resolvedPuzzleType;
  }
  return "image-multichoice" as PuzzleType;
}

/* ─── Sortable Row ─── */

function SortablePuzzleSetRow({
  puzzleSet,
  levels,
  isManaging,
  onManage,
  onEdit,
  onTogglePublish,
  onDuplicate,
  onDelete,
  onChangeLevel
}: {
  puzzleSet: PuzzleSetDoc;
  levels: Array<{ _id: string; name: string; path?: { name: string } | null }>;
  isManaging: boolean;
  onManage: () => void;
  onEdit: () => void;
  onTogglePublish: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onChangeLevel: (levelId: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: puzzleSet._id
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex flex-wrap md:flex-nowrap items-center gap-3 bg-white px-4 py-3 transition-colors hover:bg-zinc-50/60",
        isDragging && "opacity-60 shadow-lg ring-1 ring-black/5"
      )}
    >
      {/* Drag handle */}
      <button
        type="button"
        className="flex w-8 shrink-0 cursor-grab items-center justify-center text-zinc-300 hover:text-zinc-600 active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>

      {/* Info */}
      <div className="flex w-full md:w-[200px] shrink-0 items-start gap-2">
        <span
          className={cn(
            "mt-1.5 size-2.5 shrink-0 rounded-full",
            puzzleSet.isPublished ? "bg-emerald-500" : "bg-zinc-300"
          )}
          title={puzzleSet.isPublished ? "Published" : "Draft"}
        />
        <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">
          <p className="truncate text-sm font-medium text-zinc-900">{puzzleSet.title}</p>
          <p className="truncate text-xs text-zinc-500">{puzzleSet.subject}</p>
        </button>
      </div>

      {/* Level Editor */}
      <div className="flex min-w-[150px] flex-1 items-center gap-2">
        <select
          className="h-8 w-full max-w-[200px] truncate rounded-md border border-zinc-200 bg-transparent px-2 text-xs text-zinc-700 shadow-xs focus:border-zinc-400 focus:outline-none"
          value={puzzleSet.levelId}
          onChange={(e) => onChangeLevel(e.target.value)}
        >
          <option value="">No Level</option>
          {levels.map((level) => (
            <option key={level._id} value={level._id}>
              {(level.path?.name ?? "Path")} · {level.name}
            </option>
          ))}
        </select>
      </div>

      <div className="w-16 shrink-0 text-center text-sm font-medium text-zinc-600">
        {puzzleSet.setOrder ?? "-"}
      </div>

      <div className="flex w-32 shrink-0 flex-col items-start gap-1 text-sm">
        <Badge variant="outline" className="text-[11px] font-normal truncate max-w-full">
          {isSupportedType(puzzleSet.resolvedPuzzleType ?? "")
            ? PUZZLE_TYPE_LABELS[puzzleSet.resolvedPuzzleType as PuzzleType]
            : "No type"}
        </Badge>
        <Badge variant="outline" className="text-[10px] font-normal">
          {puzzleSet.difficulty}
        </Badge>
      </div>

      <div className="w-20 shrink-0 text-center">
        <Badge variant="secondary" className="tabular-nums text-[11px]">
          {puzzleSet.puzzleCount}
        </Badge>
      </div>

      <div className="flex w-[300px] shrink-0 items-center justify-end gap-1">
        <Button type="button" variant={isManaging ? "secondary" : "outline"} size="sm" className="h-7 text-xs" onClick={onManage}>
          {isManaging ? "Hide Workspace" : "Manage Puzzles"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 text-xs"
          onClick={onTogglePublish}
        >
          {puzzleSet.isPublished ? "Unpublish" : "Publish"}
        </Button>
        <Button variant="outline" size="sm" className="h-7 text-xs" asChild>
          <Link href={`/admin/puzzle-sets/${puzzleSet._id}`}>
            <ExternalLink className="size-3.5" />
            Open
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-zinc-400 hover:text-zinc-700"
          onClick={onDuplicate}
          title="Duplicate puzzle set"
        >
          <Copy className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-zinc-400 hover:text-red-600"
          onClick={onDelete}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
