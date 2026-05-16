"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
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
import { useParams } from "next/navigation";
import { api } from "@repo/convex/api";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Copy,
  GripVertical,
  Pencil,
  Plus,
  Trash2
} from "lucide-react";
import { MobilePreviewPanel } from "@/components/admin/mobile-preview-panel";
import { coercePuzzleDraftFromStored, validatePuzzleDraft } from "@/lib/validators/puzzle";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminDeleteConfirmationDialog } from "@/components/admin/admin-delete-confirmation-dialog";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
import { PuzzleEditorPanel } from "@/components/puzzle-editors/puzzle-editor-panel";
import { TimeLimitInput } from "@/components/puzzle-editors/time-limit-input";
import { PuzzlePreviewPanel } from "@/components/puzzle-previews/puzzle-preview-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  createDefaultPuzzleDraft,
  isSupportedType,
  PUZZLE_TYPE_LABELS,
  type PuzzleDraft,
  type PuzzleType
} from "@/types/puzzle";

type PuzzleDoc = {
  _id: string;
  type: string;
  order: number;
  data: unknown;
  timeLimit?: number;
  points: number;
};

type EditorMode =
  | {
      kind: "create";
    }
  | {
      kind: "edit";
      puzzleId: string;
    };

type StepKey = "content" | "setup";

type ActivityStatus = {
  tone: "success" | "error" | "info";
  message: string;
} | null;

const EDITOR_STEPS: Array<{
  key: StepKey;
  label: string;
  description: string;
}> = [
  {
    key: "content",
    label: "Content",
    description: "Build question content"
  },
  {
    key: "setup",
    label: "Setup + Save",
    description: "Score, review, and save"
  }
];

const DIFFICULTY_DEFAULTS: Record<
  string,
  { timeLimit: number; minChoices: number; gridSize: number }
> = {
  EASY: { timeLimit: 60, minChoices: 2, gridSize: 5 },
  MEDIUM: { timeLimit: 45, minChoices: 3, gridSize: 7 },
  HARD: { timeLimit: 30, minChoices: 4, gridSize: 9 }
};

export function PuzzleSetDetailPageClient() {
  const params = useParams<{ id: string }>();

  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="Puzzle Set Detail"
          subtitle="Edit and arrange puzzles in one place."
        >
          <PuzzleSetDetailWorkspace puzzleSetId={params.id} />
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}

export function PuzzleSetDetailWorkspace({
  puzzleSetId,
  showBackButton = true
}: {
  puzzleSetId: string;
  showBackButton?: boolean;
}) {

  const detail = useQuery(api.puzzleSets.getPuzzleSetDetail, {
    puzzleSetId: puzzleSetId as never
  });
  const reorderPuzzles = useMutation(api.puzzles.reorderPuzzles);
  const createPuzzle = useMutation(api.puzzles.createPuzzle);
  const updatePuzzle = useMutation(api.puzzles.updatePuzzle);
  const deletePuzzle = useMutation(api.puzzles.deletePuzzle);
  const duplicatePuzzleMut = useMutation(api.puzzles.duplicatePuzzle);
  const duplicateSetMut = useMutation(api.puzzleSets.duplicatePuzzleSet);

  const [orderedPuzzles, setOrderedPuzzles] = useState<PuzzleDoc[]>([]);
  const [saveOrderError, setSaveOrderError] = useState<string | null>(null);
  const [isSavingOrder, setIsSavingOrder] = useState(false);

  const initialDraftRef = useRef<PuzzleDraft>(createDefaultPuzzleDraft("image-multichoice"));

  const [editorDraft, setEditorDraft] = useState<PuzzleDraft | null>(initialDraftRef.current);
  const [editorMode, setEditorMode] = useState<EditorMode>({ kind: "create" });
  const [currentStep, setCurrentStep] = useState<StepKey>("content");
  const [draftBaseline, setDraftBaseline] = useState(snapshotDraft(initialDraftRef.current));
  const [editorError, setEditorError] = useState<string | null>(null);
  const [isSavingEditor, setIsSavingEditor] = useState(false);
  const [activityStatus, setActivityStatus] = useState<ActivityStatus>(null);
  const [deleteTarget, setDeleteTarget] = useState<PuzzleDoc | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const editorAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!detail?.puzzles) {
      setOrderedPuzzles([]);
      return;
    }

    setOrderedPuzzles(
      detail.puzzles.map((puzzle) => ({
        _id: puzzle._id,
        type: puzzle.type,
        order: puzzle.order,
        data: puzzle.data,
        points: puzzle.points,
        ...(puzzle.timeLimit !== undefined ? { timeLimit: puzzle.timeLimit } : {})
      }))
    );
  }, [detail]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const setPuzzleType = useMemo(() => resolveSetPuzzleType(detail), [detail]);

  useEffect(() => {
    if (!setPuzzleType || editorMode.kind === "edit") {
      return;
    }
    if (editorDraft?.type === setPuzzleType) {
      return;
    }

    const fresh = createDefaultPuzzleDraft(setPuzzleType);
    setEditorDraft(fresh);
    setDraftBaseline(snapshotDraft(fresh));
    setCurrentStep("content");
    setEditorError(null);
  }, [editorDraft?.type, editorMode.kind, setPuzzleType]);

  const initialOrder = useMemo(
    () => detail?.puzzles.map((puzzle) => puzzle._id).join("|") ?? "",
    [detail]
  );
  const currentOrder = useMemo(
    () => orderedPuzzles.map((puzzle) => puzzle._id).join("|"),
    [orderedPuzzles]
  );
  const hasOrderChanges = initialOrder !== currentOrder;
  const hasUnsavedChanges =
    hasOrderChanges || (editorDraft ? snapshotDraft(editorDraft) !== draftBaseline : false);

  const isEditing = editorMode.kind === "edit";
  const editingPuzzleId = isEditing ? editorMode.puzzleId : null;
  const contentError = editorDraft ? validateContentStep(editorDraft) : "Build the puzzle content.";
  const scoringError = editorDraft
    ? validateScoringStep(editorDraft)
    : "Scoring setup is incomplete.";
  const fullValidationError = editorDraft
    ? validatePuzzleDraft(editorDraft)
    : "Puzzle draft is missing.";
  const canVisitSetup = Boolean(editorDraft) && !contentError;

  const editingPuzzleNumber = useMemo(() => {
    if (!editingPuzzleId) {
      return null;
    }
    const index = orderedPuzzles.findIndex((puzzle) => puzzle._id === editingPuzzleId);
    return index >= 0 ? index + 1 : null;
  }, [editingPuzzleId, orderedPuzzles]);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    setOrderedPuzzles((current) => {
      const oldIndex = current.findIndex((puzzle) => puzzle._id === active.id);
      const newIndex = current.findIndex((puzzle) => puzzle._id === over.id);
      if (oldIndex < 0 || newIndex < 0) {
        return current;
      }
      return arrayMove(current, oldIndex, newIndex);
    });
  }

  function startCreateFlow() {
    if (!setPuzzleType) {
      setEditorError("Select a puzzle type on the Puzzle Sets page before creating puzzles.");
      return;
    }
    if (!confirmDiscardDirtyDraft(hasUnsavedChanges)) {
      return;
    }

    const fresh = createDefaultPuzzleDraft(setPuzzleType);
    // Difficulty auto-suggest: pre-populate time limit from set difficulty
    const defaults = detail?.difficulty ? DIFFICULTY_DEFAULTS[detail.difficulty] : undefined;
    if (defaults) {
      fresh.timeLimit = defaults.timeLimit;
    }
    setEditorMode({ kind: "create" });
    setCurrentStep("content");
    setEditorDraft(fresh);
    setDraftBaseline(snapshotDraft(fresh));
    setEditorError(null);
    setActivityStatus({
      tone: "info",
      message: `Create mode ready for ${PUZZLE_TYPE_LABELS[setPuzzleType]}.`
    });
    scrollEditorIntoView(editorAnchorRef);
  }

  function startEditFlow(puzzle: PuzzleDoc) {
    if (!isSupportedType(puzzle.type)) {
      setEditorError("This puzzle type is not editable right now.");
      setActivityStatus({
        tone: "error",
        message: "This puzzle type is currently read-only."
      });
      return;
    }

    if (setPuzzleType && puzzle.type !== setPuzzleType) {
      setEditorError("This puzzle does not match the set puzzle type.");
      setActivityStatus({
        tone: "error",
        message: "Set and puzzle type mismatch."
      });
      return;
    }

    if (!confirmDiscardDirtyDraft(hasUnsavedChanges)) {
      return;
    }

    const normalized = coercePuzzleDraftFromStored({
      type: puzzle.type,
      data: puzzle.data,
      points: puzzle.points,
      ...(puzzle.timeLimit !== undefined ? { timeLimit: puzzle.timeLimit } : {})
    });
    if (!normalized) {
      setEditorError("This puzzle type is not editable right now.");
      return;
    }

    setEditorMode({ kind: "edit", puzzleId: puzzle._id });
    setEditorDraft(normalized);
    setDraftBaseline(snapshotDraft(normalized));
    setCurrentStep("content");
    setEditorError(null);
    setActivityStatus({
      tone: "info",
      message: "Edit mode active. Review setup and save changes."
    });
    scrollEditorIntoView(editorAnchorRef);
  }

  function goToNextStep() {
    if (currentStep === "content") {
      if (contentError) {
        setEditorError(contentError);
        setActivityStatus({
          tone: "error",
          message: contentError
        });
        return;
      }
      setCurrentStep("setup");
    }
  }

  function onDiscardEditorChanges() {
    if (!setPuzzleType) {
      return;
    }
    if (!confirmDiscardDirtyDraft(hasUnsavedChanges)) {
      return;
    }

    const fresh = createDefaultPuzzleDraft(setPuzzleType);
    setEditorMode({ kind: "create" });
    setCurrentStep("content");
    setEditorDraft(fresh);
    setDraftBaseline(snapshotDraft(fresh));
    setEditorError(null);
    setActivityStatus({
      tone: "info",
      message: "Draft reset. You are back in create mode."
    });
  }

  async function onSaveOrder() {
    if (!hasOrderChanges) {
      return;
    }

    setSaveOrderError(null);
    setIsSavingOrder(true);
    try {
      await reorderPuzzles({
        puzzleSetId: puzzleSetId as never,
        orderedPuzzleIds: orderedPuzzles.map((puzzle) => puzzle._id as never)
      });
      setActivityStatus({
        tone: "success",
        message: "Puzzle order saved."
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not save puzzle order.";
      setSaveOrderError(message);
      setActivityStatus({
        tone: "error",
        message
      });
    } finally {
      setIsSavingOrder(false);
    }
  }

  async function onSaveEditor() {
    if (!editorDraft || !setPuzzleType) {
      return;
    }

    const validationError = validatePuzzleDraft(editorDraft);
    if (validationError) {
      setEditorError(validationError);
      setCurrentStep(inferStepFromValidationError(validationError));
      setActivityStatus({
        tone: "error",
        message: validationError
      });
      scrollEditorIntoView(editorAnchorRef);
      return;
    }

    setEditorError(null);
    setIsSavingEditor(true);
    try {
      if (editingPuzzleId) {
        await updatePuzzle({
          puzzleId: editingPuzzleId as never,
          data: editorDraft.data,
          points: editorDraft.points,
          ...(editorDraft.timeLimit !== undefined ? { timeLimit: editorDraft.timeLimit } : {})
        });
        setActivityStatus({
          tone: "success",
          message: "Puzzle changes saved."
        });
      } else {
        await createPuzzle({
          puzzleSetId: puzzleSetId as never,
          type: setPuzzleType,
          data: editorDraft.data,
          points: editorDraft.points,
          ...(editorDraft.timeLimit !== undefined ? { timeLimit: editorDraft.timeLimit } : {})
        });
        setActivityStatus({
          tone: "success",
          message: "Puzzle created."
        });
      }

      const fresh = createDefaultPuzzleDraft(setPuzzleType);
      setEditorMode({ kind: "create" });
      setCurrentStep("content");
      setEditorDraft(fresh);
      setDraftBaseline(snapshotDraft(fresh));
      setEditorError(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not save puzzle.";
      setEditorError(message);
      setActivityStatus({
        tone: "error",
        message
      });
    } finally {
      setIsSavingEditor(false);
    }
  }

  async function onDeletePuzzle() {
    if (!deleteTarget) return;
    setEditorError(null);
    setIsDeleting(true);
    try {
      await deletePuzzle({
        puzzleId: deleteTarget._id as never
      });
      setActivityStatus({
        tone: "success",
        message: "Puzzle deleted."
      });
      if (editingPuzzleId === deleteTarget._id && setPuzzleType) {
        const fresh = createDefaultPuzzleDraft(setPuzzleType);
        setEditorMode({ kind: "create" });
        setCurrentStep("content");
        setEditorDraft(fresh);
        setDraftBaseline(snapshotDraft(fresh));
      }
      setDeleteTarget(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not delete puzzle.";
      setEditorError(message);
      setActivityStatus({
        tone: "error",
        message
      });
    } finally {
      setIsDeleting(false);
    }
  }

  async function onDuplicatePuzzle(puzzleId: string) {
    try {
      await duplicatePuzzleMut({ puzzleId: puzzleId as never });
      setActivityStatus({
        tone: "success",
        message: "Puzzle duplicated."
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not duplicate puzzle.";
      setActivityStatus({ tone: "error", message });
    }
  }

  async function onDuplicateSet() {
    try {
      await duplicateSetMut({ puzzleSetId: puzzleSetId as never });
      setActivityStatus({
        tone: "success",
        message: "Puzzle set duplicated. Find the copy in the puzzle sets list."
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not duplicate set.";
      setActivityStatus({ tone: "error", message });
    }
  }

  useEffect(() => {
    if (!editingPuzzleId || !setPuzzleType) {
      return;
    }
    const stillExists = orderedPuzzles.some((puzzle) => puzzle._id === editingPuzzleId);
    if (stillExists) {
      return;
    }

    const fresh = createDefaultPuzzleDraft(setPuzzleType);
    setEditorMode({ kind: "create" });
    setCurrentStep("content");
    setEditorDraft(fresh);
    setDraftBaseline(snapshotDraft(fresh));
    setEditorError(null);
    setActivityStatus({
      tone: "info",
      message: "The puzzle being edited no longer exists. Switched back to create mode."
    });
  }, [editingPuzzleId, orderedPuzzles, setPuzzleType]);

  useEffect(() => {
    if (!hasUnsavedChanges) {
      return;
    }

    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [hasUnsavedChanges]);

  const nextActionLabel = getNextActionLabel({
    currentStep,
    contentError,
    scoringError,
    mode: editorMode.kind,
    hasValidationError: Boolean(fullValidationError)
  });

  const canContinue = currentStep === "content" && canVisitSetup;

  if (detail === undefined) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-col items-center gap-2">
          <div className="size-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
          <p className="text-sm text-zinc-500">Loading puzzle set…</p>
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Puzzle set not found</CardTitle>
          <CardDescription>The requested set no longer exists.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <section className="space-y-4">
      <Card className="border-zinc-200">
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "mt-1.5 size-3 shrink-0 rounded-full",
                  detail.isPublished ? "bg-emerald-500" : "bg-zinc-300"
                )}
              />
              <div>
                <CardTitle className="text-lg">{detail.title}</CardTitle>
                <CardDescription className="mt-0.5">
                  {detail.subject} · {detail.difficulty} ·{" "}
                  {detail.level?.name ?? `Level (${detail.gradeLevel})`}
                </CardDescription>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {showBackButton ? (
                <Button asChild variant="outline" size="sm">
                  <Link href="/admin/puzzle-sets">
                    <ArrowLeft className="size-4" />
                    Back
                  </Link>
                </Button>
              ) : null}
              <Button type="button" variant="ghost" size="sm" onClick={onDuplicateSet}>
                <Copy className="size-4" />
                Duplicate
              </Button>
              <MobilePreviewPanel>
                {editorDraft ? (
                  <PuzzlePreviewPanel draft={editorDraft} />
                ) : (
                  <div className="flex h-full items-center justify-center p-8 text-center text-sm text-zinc-400">
                    Create or edit a puzzle to see the mobile preview.
                  </div>
                )}
              </MobilePreviewPanel>
              <Button type="button" size="sm" onClick={startCreateFlow} disabled={!setPuzzleType}>
                <Plus className="size-4" />
                New Puzzle
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={detail.isPublished ? "secondary" : "outline"} className="text-[11px]">
              {detail.isPublished ? "Published" : "Draft"}
            </Badge>
            <Badge variant="outline" className="text-[11px] font-normal">
              {setPuzzleType ? PUZZLE_TYPE_LABELS[setPuzzleType] : "No type"}
            </Badge>
            <Badge variant="secondary" className="text-[11px] tabular-nums">
              {detail.puzzles.length} {detail.puzzles.length === 1 ? "puzzle" : "puzzles"}
            </Badge>
          </div>
          {detail.description ? (
            <p className="text-sm text-zinc-600">{detail.description}</p>
          ) : null}
        </CardHeader>
      </Card>
      <section className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-zinc-800">
            {isEditing
              ? `Editing puzzle ${editingPuzzleNumber ? `#${editingPuzzleNumber}` : ""}.`
              : "Create a new puzzle using the set type."}
          </p>
          <div className="flex-1" />
          {hasUnsavedChanges ? (
            <Button type="button" variant="outline" size="sm" onClick={onDiscardEditorChanges}>
              {isEditing ? "Discard" : "Reset"}
            </Button>
          ) : null}
          <Button
            type="button"
            variant={"success"}
            onClick={onSaveEditor}
            disabled={isSavingEditor || Boolean(fullValidationError) || !setPuzzleType}
          >
            {isSavingEditor ? (isEditing ? "Saving..." : "Creating...") : isEditing ? "Save" : "Create"}
          </Button>
          {activityStatus ? (
            <p className="w-full text-xs text-zinc-600">{activityStatus.message}</p>
          ) : null}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[360px_minmax(0,1fr)_minmax(420px,1fr)]">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Puzzles</CardTitle>
                  <CardDescription>Drag to reorder. Edit from the list.</CardDescription>
                </div>
                {hasOrderChanges ? <Badge variant="secondary">Order changed</Badge> : null}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {orderedPuzzles.length === 0 ? (
                <p className="rounded-md border border-dashed border-zinc-300 p-4 text-sm text-zinc-600">
                  No puzzles yet. Start by creating the first puzzle.
                </p>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={orderedPuzzles.map((puzzle) => puzzle._id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-2">
                      {orderedPuzzles.map((puzzle, index) => (
                        <SortablePuzzleRow
                          key={puzzle._id}
                          index={index}
                          puzzle={puzzle}
                          isEditing={editingPuzzleId === puzzle._id}
                          onEdit={() => startEditFlow(puzzle)}
                          onDelete={() => setDeleteTarget(puzzle)}
                          onDuplicate={() => onDuplicatePuzzle(puzzle._id)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}

              {saveOrderError ? <p className="text-sm text-red-600">{saveOrderError}</p> : null}
              <Button
                type="button"
                onClick={onSaveOrder}
                disabled={!hasOrderChanges || isSavingOrder}
                className="w-full"
              >
                {isSavingOrder ? "Saving..." : "Save Puzzle Order"}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div ref={editorAnchorRef}>
          <Card>
            <CardHeader className="gap-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <CardTitle>Editor</CardTitle>
                  <CardDescription>{nextActionLabel}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <nav className="grid gap-2 md:grid-cols-2">
                {EDITOR_STEPS.map((step) => (
                  <StepButton
                    key={step.key}
                    label={step.label}
                    description={step.description}
                    isCurrent={currentStep === step.key}
                    isBlocked={isStepBlocked(step.key, { canVisitSetup })}
                    isComplete={
                      !isStepBlocked(step.key, { canVisitSetup }) &&
                      isStepComplete(step.key, {
                        currentStep,
                        contentError,
                        scoringError,
                        fullValidationError
                      })
                    }
                    onClick={() => {
                      if (isStepBlocked(step.key, { canVisitSetup })) {
                        return;
                      }
                      setCurrentStep(step.key);
                    }}
                  />
                ))}
              </nav>

              {editorDraft ? (
                <>
                  {currentStep === "content" ? (
                    <PuzzleEditorPanel
                      draft={editorDraft}
                      onChange={(nextDraft) => {
                        setEditorDraft(nextDraft);
                        setEditorError(null);
                      }}
                      disabled={isSavingEditor}
                    />
                  ) : null}

                  {currentStep === "setup" ? (
                    <section className="space-y-3 rounded-lg border border-zinc-200 p-3">
                      <h4 className="text-sm font-semibold">Step 2: Scoring, Review, and Save</h4>
                      <div className="space-y-2">
                        <label className="text-sm font-medium" htmlFor="puzzle-points">
                          Points
                        </label>
                        <Input
                          id="puzzle-points"
                          type="number"
                          min={1}
                          step={1}
                          value={String(editorDraft.points)}
                          onChange={(event) =>
                            setEditorDraft({
                              ...editorDraft,
                              points: Number(event.target.value)
                            })
                          }
                          disabled={isSavingEditor}
                        />
                      </div>
                      <TimeLimitInput
                        valueSeconds={editorDraft.timeLimit}
                        onChange={(nextTime) =>
                          setEditorDraft({ ...editorDraft, timeLimit: nextTime })
                        }
                        disabled={isSavingEditor}
                      />

                      <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700">
                        <p>
                          Type:{" "}
                          <span className="font-medium">
                            {PUZZLE_TYPE_LABELS[editorDraft.type]}
                          </span>
                        </p>
                        <p>
                          Points: <span className="font-medium">{editorDraft.points}</span>
                        </p>
                        <p>
                          Time Limit:{" "}
                          <span className="font-medium">{editorDraft.timeLimit ?? "Untimed"}</span>
                        </p>
                      </div>

                      {scoringError ? <p className="text-xs text-red-600">{scoringError}</p> : null}
                    </section>
                  ) : null}

                  {editorError ? <p className="text-sm text-red-600">{editorError}</p> : null}
                </>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          {editorDraft ? (
            <Card className="min-h-[640px]">
              <CardHeader>
                <CardTitle>Preview</CardTitle>
                <CardDescription>Updates as you edit.</CardDescription>
              </CardHeader>
              <CardContent className="max-h-[calc(100vh-220px)] overflow-auto">
                <PuzzlePreviewPanel draft={editorDraft} />
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
      <AdminDeleteConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete puzzle?"
        description={
          <>
            Delete puzzle{" "}
            <span className="font-medium text-zinc-700">
              #{deleteTarget ? orderedPuzzles.findIndex((puzzle) => puzzle._id === deleteTarget._id) + 1 : ""}
            </span>
            . This action cannot be undone.
          </>
        }
        isDeleting={isDeleting}
        onConfirm={() => void onDeletePuzzle()}
      />
    </section>
  );
}

function SortablePuzzleRow({
  index,
  puzzle,
  isEditing,
  onEdit,
  onDelete,
  onDuplicate
}: {
  index: number;
  puzzle: PuzzleDoc;
  isEditing: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
}) {
  const editable = isSupportedType(puzzle.type);
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: puzzle._id
  });

  return (
    <article
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition
      }}
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 rounded-md border bg-white px-3 py-2",
        isEditing ? "border-zinc-900" : "border-zinc-200"
      )}
    >
      <div className="min-w-0">
        <p className="font-medium">
          {index + 1}. {typeLabel(puzzle.type)}
        </p>
        <p className="text-xs text-zinc-600">
          {puzzle.points} points
          {puzzle.timeLimit ? ` · ${puzzle.timeLimit}s` : " · Untimed"}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          aria-label="Drag to reorder"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>
        {isEditing ? <Badge variant="secondary">Editing</Badge> : null}
        {!editable ? <Badge variant="outline">Read-only</Badge> : null}
        <Button type="button" variant="outline" size="sm" onClick={onEdit} disabled={!editable}>
          <Pencil className="size-4" />
          Edit
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDuplicate} className="hidden sm:inline-flex">
          <Copy className="size-4" />
          Duplicate
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDelete} aria-label="Delete puzzle">
          <Trash2 className="size-4" />
        </Button>
      </div>
    </article>
  );
}

function StepButton({
  label,
  description,
  isCurrent,
  isBlocked,
  isComplete,
  onClick
}: {
  label: string;
  description: string;
  isCurrent: boolean;
  isBlocked: boolean;
  isComplete: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isBlocked}
      className={cn(
        "rounded-lg border px-3 py-2 text-left transition",
        isCurrent && "border-zinc-900 bg-zinc-50",
        !isCurrent && !isBlocked && "border-zinc-200 hover:border-zinc-400",
        isBlocked && "cursor-not-allowed border-zinc-200 bg-zinc-100 text-zinc-500"
      )}
    >
      <div className="flex items-center gap-2">
        {isComplete ? (
          <CheckCircle2 className="size-4 text-emerald-600" />
        ) : (
          <Circle className={cn("size-4", isCurrent ? "text-zinc-900" : "text-zinc-400")} />
        )}
        <p className="text-sm font-semibold">{label}</p>
      </div>
      <p className="mt-1 text-xs text-zinc-600">{description}</p>
    </button>
  );
}

function typeLabel(type: string) {
  if (isSupportedType(type)) {
    return PUZZLE_TYPE_LABELS[type];
  }
  return PUZZLE_TYPE_LABELS[type as keyof typeof PUZZLE_TYPE_LABELS] ?? type;
}

function snapshotDraft(draft: PuzzleDraft) {
  return JSON.stringify(draft);
}

function validateScoringStep(draft: PuzzleDraft): string | null {
  if (!Number.isInteger(draft.points) || draft.points <= 0) {
    return "Points must be a positive whole number.";
  }
  if (
    draft.timeLimit !== undefined &&
    (!Number.isInteger(draft.timeLimit) || draft.timeLimit <= 0)
  ) {
    return "Time limit must be a positive whole number.";
  }
  return null;
}

function validateContentStep(draft: PuzzleDraft): string | null {
  const placeholderScoringDraft = {
    ...draft,
    points: 100,
    timeLimit: undefined
  } satisfies PuzzleDraft;

  const error = validatePuzzleDraft(placeholderScoringDraft);
  if (!error) {
    return null;
  }
  const lower = error.toLowerCase();
  if (lower.includes("point") || lower.includes("time")) {
    return null;
  }
  return error;
}

function inferStepFromValidationError(error: string): StepKey {
  const lower = error.toLowerCase();
  if (lower.includes("point") || lower.includes("time")) {
    return "setup";
  }
  return "content";
}

function isStepBlocked(step: StepKey, allowed: { canVisitSetup: boolean }) {
  if (step === "setup") {
    return !allowed.canVisitSetup;
  }
  return false;
}

function isStepComplete(
  step: StepKey,
  state: {
    currentStep: StepKey;
    contentError: string | null;
    scoringError: string | null;
    fullValidationError: string | null;
  }
) {
  if (step === "content") {
    return !state.contentError;
  }
  return !state.contentError && !state.scoringError && !state.fullValidationError;
}

function getNextActionLabel({
  currentStep,
  contentError,
  scoringError,
  mode,
  hasValidationError
}: {
  currentStep: StepKey;
  contentError: string | null;
  scoringError: string | null;
  mode: EditorMode["kind"];
  hasValidationError: boolean;
}) {
  if (currentStep === "content") {
    return contentError
      ? "Step 1: Fill required puzzle fields to unlock setup."
      : "Step 1 complete. Continue to setup and save.";
  }
  if (hasValidationError || scoringError) {
    return "Step 2: Resolve setup validation issues before saving.";
  }
  return mode === "edit"
    ? "Step 2: Save to update the selected puzzle."
    : "Step 2: Save to create a new puzzle in this set.";
}

function confirmDiscardDirtyDraft(hasUnsavedChanges: boolean) {
  if (!hasUnsavedChanges) {
    return true;
  }
  return window.confirm("You have unsaved changes. Discard them?");
}

function scrollEditorIntoView(ref: RefObject<HTMLDivElement | null>) {
  ref.current?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function resolveSetPuzzleType(
  detail:
    | {
        puzzleType?: string | null;
        resolvedPuzzleType?: string | null;
        puzzles?: Array<{ type: string }>;
      }
    | null
    | undefined
): PuzzleType | null {
  if (!detail) {
    return null;
  }
  const setPuzzleType = detail.puzzleType;
  if (typeof setPuzzleType === "string" && isSupportedType(setPuzzleType)) {
    return setPuzzleType;
  }
  const resolvedPuzzleType = detail.resolvedPuzzleType;
  if (typeof resolvedPuzzleType === "string" && isSupportedType(resolvedPuzzleType)) {
    return resolvedPuzzleType;
  }

  const uniqueTypes = [...new Set((detail.puzzles ?? []).map((puzzle) => puzzle.type))];
  const inferredType = uniqueTypes[0];
  if (
    uniqueTypes.length === 1 &&
    typeof inferredType === "string" &&
    isSupportedType(inferredType)
  ) {
    return inferredType;
  }

  return null;
}
