"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useParams } from "next/navigation";
import { api } from "@repo/convex/api";
import { useMutation, useQuery } from "convex/react";
import { ArrowDown, ArrowLeft, ArrowUp, ImageIcon, Plus, Trash2, Video } from "lucide-react";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminDeleteConfirmationDialog } from "@/components/admin/admin-delete-confirmation-dialog";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
import { AdminVideoSelectorModal } from "@/components/admin/video-selector-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IconPickerModal } from "@/components/ui/icon-picker-modal";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  coerceLessonContentFromStored,
  validateLessonDraft,
  validateLessonForPublish
} from "@/lib/validators/lesson";
import {
  createDefaultLessonContent,
  createDefaultPracticeQuestion,
  createDefaultWorkedExample,
  type LessonContent
} from "@/types/lesson";

type ActivityStatus = {
  tone: "success" | "error" | "info";
  message: string;
} | null;

export function LessonDetailPageClient() {
  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="Lesson Detail"
          subtitle="Edit concept content, worked examples, and practice questions."
        >
          <LessonDetailContent />
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}

function LessonDetailContent() {
  const params = useParams<{ id: string }>();

  return <LessonDetailWorkspace lessonId={params.id} />;
}

export function LessonDetailWorkspace({
  lessonId,
  showBackButton = true
}: {
  lessonId: string;
  showBackButton?: boolean;
}) {

  const detail = useQuery(api.lessons.getLessonDetail, {
    lessonId: lessonId as never
  });
  const updateLessonContent = useMutation(api.lessons.updateLessonContent);
  const setLessonPublished = useMutation(api.lessons.setLessonPublished);

  const [content, setContent] = useState<LessonContent>(createDefaultLessonContent());
  const [baseline, setBaseline] = useState(snapshot(createDefaultLessonContent()));
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [activityStatus, setActivityStatus] = useState<ActivityStatus>(null);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [exampleVisualPickerIndex, setExampleVisualPickerIndex] = useState<number | null>(null);
  const [questionVisualPickerIndex, setQuestionVisualPickerIndex] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: "example"; index: number }
    | { kind: "question"; index: number }
    | { kind: "choice"; questionIndex: number; choiceIndex: number }
    | null
  >(null);

  useEffect(() => {
    if (!detail) {
      return;
    }

    const coerced = coerceLessonContentFromStored(detail.content);
    setContent(coerced);
    setBaseline(snapshot(coerced));
    setActivityStatus(null);
  }, [detail]);

  const hasUnsavedChanges = useMemo(() => snapshot(content) !== baseline, [baseline, content]);
  const publishValidationError = useMemo(() => validateLessonForPublish(content), [content]);

  async function onSave() {
    setActivityStatus(null);
    const draftError = validateLessonDraft(content);
    if (draftError) {
      setActivityStatus({
        tone: "error",
        message: draftError
      });
      return;
    }

    setIsSaving(true);
    try {
      const { videoUrl, ...restContent } = content;
      const contentForSave = videoUrl === undefined ? restContent : { ...restContent, videoUrl };

      await updateLessonContent({
        lessonId: lessonId as never,
        content: contentForSave
      });
      setBaseline(snapshot(content));
      setActivityStatus({
        tone: "success",
        message: "Lesson content saved."
      });
    } catch (error) {
      setActivityStatus({
        tone: "error",
        message: error instanceof Error ? error.message : "Could not save lesson content."
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function onTogglePublish() {
    if (!detail) {
      return;
    }

    setActivityStatus(null);
    if (hasUnsavedChanges) {
      setActivityStatus({
        tone: "error",
        message: "Save lesson content before changing publish status."
      });
      return;
    }

    if (!detail.isPublished && publishValidationError) {
      setActivityStatus({
        tone: "error",
        message: publishValidationError
      });
      return;
    }

    setIsPublishing(true);
    try {
      await setLessonPublished({
        lessonId: lessonId as never,
        isPublished: !detail.isPublished
      });
      setActivityStatus({
        tone: "success",
        message: detail.isPublished ? "Lesson moved to draft." : "Lesson published."
      });
    } catch (error) {
      setActivityStatus({
        tone: "error",
        message: error instanceof Error ? error.message : "Could not update publish status."
      });
    } finally {
      setIsPublishing(false);
    }
  }

  function updateConcept<K extends keyof LessonContent>(key: K, value: LessonContent[K]) {
    setContent((current) => ({
      ...current,
      [key]: value
    }));
  }

  function addExample() {
    setContent((current) => ({
      ...current,
      examples: [...current.examples, createDefaultWorkedExample()]
    }));
  }

  function updateExample(
    index: number,
    updater: (value: LessonContent["examples"][number]) => LessonContent["examples"][number]
  ) {
    setContent((current) => ({
      ...current,
      examples: current.examples.map((example, exampleIndex) =>
        exampleIndex === index ? updater(example) : example
      )
    }));
  }

  function removeExample(index: number) {
    setContent((current) => ({
      ...current,
      examples: current.examples.filter((_, exampleIndex) => exampleIndex !== index)
    }));
  }

  function moveExample(index: number, direction: "up" | "down") {
    setContent((current) => ({
      ...current,
      examples: arrayMove(current.examples, index, direction === "up" ? index - 1 : index + 1)
    }));
  }

  function addQuestion() {
    setContent((current) => ({
      ...current,
      practiceQuestions: [...current.practiceQuestions, createDefaultPracticeQuestion()]
    }));
  }

  function updateQuestion(
    index: number,
    updater: (
      value: LessonContent["practiceQuestions"][number]
    ) => LessonContent["practiceQuestions"][number]
  ) {
    setContent((current) => ({
      ...current,
      practiceQuestions: current.practiceQuestions.map((question, questionIndex) =>
        questionIndex === index ? updater(question) : question
      )
    }));
  }

  function removeQuestion(index: number) {
    setContent((current) => ({
      ...current,
      practiceQuestions: current.practiceQuestions.filter(
        (_, questionIndex) => questionIndex !== index
      )
    }));
  }

  function confirmDeleteContentItem() {
    if (!deleteTarget) return;
    if (deleteTarget.kind === "example") {
      removeExample(deleteTarget.index);
    } else if (deleteTarget.kind === "question") {
      removeQuestion(deleteTarget.index);
    } else {
      updateQuestion(deleteTarget.questionIndex, (value) => ({
        ...value,
        choices: value.choices.filter((_, currentIndex) => currentIndex !== deleteTarget.choiceIndex)
      }));
    }
    setDeleteTarget(null);
  }

  function moveQuestion(index: number, direction: "up" | "down") {
    setContent((current) => ({
      ...current,
      practiceQuestions: arrayMove(
        current.practiceQuestions,
        index,
        direction === "up" ? index - 1 : index + 1
      )
    }));
  }

  if (detail === undefined) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-col items-center gap-2">
          <div className="size-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
          <p className="text-sm text-zinc-500">Loading lesson...</p>
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Lesson not found</CardTitle>
          <CardDescription>This lesson may have been deleted.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline">
            <Link href="/admin/lessons">
              <ArrowLeft className="size-4" />
              Back to Lessons
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <section className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>{detail.title}</CardTitle>
              <CardDescription>
                {detail.topic?.name ?? "Unknown topic"} • {detail.difficulty} •{" "}
                {detail.level?.name ?? `Level (${detail.gradeLevel})`}
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              {showBackButton ? (
                <Button asChild variant="outline">
                  <Link href="/admin/lessons">
                    <ArrowLeft className="size-4" />
                    Back
                  </Link>
                </Button>
              ) : null}
              <Button
                variant="outline"
                onClick={() => void onTogglePublish()}
                disabled={isPublishing}
              >
                {isPublishing ? "Saving..." : detail.isPublished ? "Unpublish" : "Publish"}
              </Button>
              <Button onClick={() => void onSave()} disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Content"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {activityStatus ? <StatusBanner status={activityStatus} /> : null}
          <div className="text-xs text-zinc-500">
            {hasUnsavedChanges ? "Unsaved changes" : "All changes saved"}
          </div>
          {!detail.isPublished && publishValidationError ? (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Publish check: {publishValidationError}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Concept Section</CardTitle>
          <CardDescription>Top summary block shown before examples and questions.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <Label>Selected Video</Label>
            {content.videoUrl ? (
              <div className="flex items-center gap-3 p-3 rounded-lg border border-zinc-200 bg-zinc-50">
                <div className="flex-shrink-0 flex items-center justify-center p-2 rounded bg-indigo-100 text-indigo-600">
                  <Video className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-zinc-900 truncate">
                    {content.videoUrl.split("/").pop()}
                  </p>
                  <p className="text-xs text-zinc-500 truncate">{content.videoUrl}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsVideoModalOpen(true)}
                  >
                    Change
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={() => updateConcept("videoUrl", "")}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 p-6 rounded-lg border border-dashed border-zinc-300 bg-zinc-50/50">
                <div className="p-3 rounded-full bg-indigo-50 text-indigo-500 border border-indigo-100">
                  <Video className="w-6 h-6" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-zinc-700">No video attached</p>
                  <p className="text-xs text-zinc-500 mb-3">
                    Add a video explanation to this lesson
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setIsVideoModalOpen(true)}
                  >
                    Select Video
                  </Button>
                </div>
              </div>
            )}
            <AdminVideoSelectorModal
              open={isVideoModalOpen}
              onOpenChange={setIsVideoModalOpen}
              onSelect={(url) => updateConcept("videoUrl", url)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="concept-title">Concept title</Label>
            <Input
              id="concept-title"
              value={content.conceptTitle}
              onChange={(event) => updateConcept("conceptTitle", event.target.value)}
              placeholder="e.g. What is Multiplication?"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="concept-body">Concept explanation</Label>
            <Textarea
              id="concept-body"
              value={content.conceptBody}
              onChange={(event) => updateConcept("conceptBody", event.target.value)}
              placeholder="Explain the concept in student-friendly language."
              rows={4}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Worked Examples</CardTitle>
              <CardDescription>Add prompt, steps, and final answer cards.</CardDescription>
            </div>
            <Button size="sm" onClick={addExample}>
              <Plus className="size-4" />
              Add Example
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {content.examples.length === 0 ? (
            <EmptyState message="No worked examples yet." />
          ) : (
            content.examples.map((example, index) => (
              <Card key={example.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">Example {index + 1}</CardTitle>
                    <div className="flex items-center gap-1">
                      <IconButton
                        label="Move up"
                        onClick={() => moveExample(index, "up")}
                        disabled={index === 0}
                        icon={<ArrowUp className="size-4" />}
                      />
                      <IconButton
                        label="Move down"
                        onClick={() => moveExample(index, "down")}
                        disabled={index === content.examples.length - 1}
                        icon={<ArrowDown className="size-4" />}
                      />
                      <IconButton
                        label="Delete"
                        onClick={() => setDeleteTarget({ kind: "example", index })}
                        icon={<Trash2 className="size-4" />}
                        tone="danger"
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <Label>Prompt</Label>
                    <Input
                      value={example.prompt}
                      onChange={(event) =>
                        updateExample(index, (value) => ({ ...value, prompt: event.target.value }))
                      }
                      placeholder="e.g. 3 x 2 = ?"
                    />
                  </div>

                  <VisualField
                    value={example.visual ?? ""}
                    onChoose={() => setExampleVisualPickerIndex(index)}
                    onClear={() =>
                      updateExample(index, (value) => ({
                        ...value,
                        visual: ""
                      }))
                    }
                  />

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Steps</Label>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateExample(index, (value) => ({
                            ...value,
                            steps: [...value.steps, ""]
                          }))
                        }
                      >
                        <Plus className="size-4" />
                        Add Step
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {example.steps.map((step, stepIndex) => (
                        <div
                          key={`${example.id}-step-${stepIndex}`}
                          className="grid grid-cols-[72px_1fr_40px] items-center gap-2"
                        >
                          <span className="text-xs font-medium text-zinc-500">
                            Step {stepIndex + 1}
                          </span>
                          <Input
                            value={step}
                            onChange={(event) =>
                              updateExample(index, (value) => ({
                                ...value,
                                steps: value.steps.map((currentStep, currentIndex) =>
                                  currentIndex === stepIndex ? event.target.value : currentStep
                                )
                              }))
                            }
                            placeholder="Explain this step"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-zinc-400 hover:text-red-600"
                            onClick={() =>
                              updateExample(index, (value) => ({
                                ...value,
                                steps: value.steps.filter(
                                  (_, currentIndex) => currentIndex !== stepIndex
                                )
                              }))
                            }
                            disabled={example.steps.length <= 1}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Final answer</Label>
                    <Input
                      value={example.answer}
                      onChange={(event) =>
                        updateExample(index, (value) => ({ ...value, answer: event.target.value }))
                      }
                      placeholder="e.g. 6"
                    />
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Practice Questions</CardTitle>
              <CardDescription>
                Add multiple-choice questions with one correct answer.
              </CardDescription>
            </div>
            <Button size="sm" onClick={addQuestion}>
              <Plus className="size-4" />
              Add Question
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {content.practiceQuestions.length === 0 ? (
            <EmptyState message="No practice questions yet." />
          ) : (
            content.practiceQuestions.map((question, index) => (
              <Card key={question.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">Question {index + 1}</CardTitle>
                    <div className="flex items-center gap-1">
                      <IconButton
                        label="Move up"
                        onClick={() => moveQuestion(index, "up")}
                        disabled={index === 0}
                        icon={<ArrowUp className="size-4" />}
                      />
                      <IconButton
                        label="Move down"
                        onClick={() => moveQuestion(index, "down")}
                        disabled={index === content.practiceQuestions.length - 1}
                        icon={<ArrowDown className="size-4" />}
                      />
                      <IconButton
                        label="Delete"
                        onClick={() => setDeleteTarget({ kind: "question", index })}
                        icon={<Trash2 className="size-4" />}
                        tone="danger"
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <Label>Prompt</Label>
                    <Input
                      value={question.prompt}
                      onChange={(event) =>
                        updateQuestion(index, (value) => ({ ...value, prompt: event.target.value }))
                      }
                      placeholder="e.g. 2 x 3 = ?"
                    />
                  </div>

                  <VisualField
                    value={question.visual ?? ""}
                    onChoose={() => setQuestionVisualPickerIndex(index)}
                    onClear={() =>
                      updateQuestion(index, (value) => ({
                        ...value,
                        visual: ""
                      }))
                    }
                  />

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Choices</Label>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateQuestion(index, (value) => ({
                            ...value,
                            choices: [
                              ...value.choices,
                              {
                                id: `choice-${Math.random().toString(36).slice(2, 8)}`,
                                text: "",
                                isCorrect: false
                              }
                            ]
                          }))
                        }
                      >
                        <Plus className="size-4" />
                        Add Choice
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {question.choices.map((choice, choiceIndex) => (
                        <div
                          key={choice.id}
                          className="grid grid-cols-[28px_1fr_28px] items-center gap-2"
                        >
                          <input
                            type="radio"
                            name={`correct-choice-${question.id}`}
                            checked={choice.isCorrect}
                            onChange={() =>
                              updateQuestion(index, (value) => ({
                                ...value,
                                choices: value.choices.map((currentChoice, currentIndex) => ({
                                  ...currentChoice,
                                  isCorrect: currentIndex === choiceIndex
                                }))
                              }))
                            }
                          />
                          <Input
                            value={choice.text}
                            onChange={(event) =>
                              updateQuestion(index, (value) => ({
                                ...value,
                                choices: value.choices.map((currentChoice, currentIndex) =>
                                  currentIndex === choiceIndex
                                    ? { ...currentChoice, text: event.target.value }
                                    : currentChoice
                                )
                              }))
                            }
                            placeholder={`Choice ${choiceIndex + 1}`}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-zinc-400 hover:text-red-600"
                            onClick={() =>
                              setDeleteTarget({ kind: "choice", questionIndex: index, choiceIndex })
                            }
                            disabled={question.choices.length <= 2}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </CardContent>
      </Card>

      <IconPickerModal
        open={exampleVisualPickerIndex !== null}
        onOpenChange={(open) => {
          if (!open) {
            setExampleVisualPickerIndex(null);
          }
        }}
        value={
          exampleVisualPickerIndex === null
            ? ""
            : (content.examples[exampleVisualPickerIndex]?.visual ?? "")
        }
        onSelect={(icon) => {
          if (exampleVisualPickerIndex === null) {
            return;
          }
          updateExample(exampleVisualPickerIndex, (value) => ({
            ...value,
            visual: icon
          }));
          setExampleVisualPickerIndex(null);
        }}
        title="Pick worked example visual"
        description="Choose an emoji or image for this worked example."
      />

      <IconPickerModal
        open={questionVisualPickerIndex !== null}
        onOpenChange={(open) => {
          if (!open) {
            setQuestionVisualPickerIndex(null);
          }
        }}
        value={
          questionVisualPickerIndex === null
            ? ""
            : (content.practiceQuestions[questionVisualPickerIndex]?.visual ?? "")
        }
        onSelect={(icon) => {
          if (questionVisualPickerIndex === null) {
            return;
          }
          updateQuestion(questionVisualPickerIndex, (value) => ({
            ...value,
            visual: icon
          }));
          setQuestionVisualPickerIndex(null);
        }}
        title="Pick practice question visual"
        description="Choose an emoji or image for this practice question."
      />
      <AdminDeleteConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={
          deleteTarget?.kind === "example"
            ? "Delete worked example?"
            : deleteTarget?.kind === "question"
              ? "Delete practice question?"
              : "Delete answer choice?"
        }
        description={
          deleteTarget?.kind === "example" ? (
            <>Delete worked example {deleteTarget.index + 1} from this lesson draft.</>
          ) : deleteTarget?.kind === "question" ? (
            <>Delete practice question {deleteTarget.index + 1} from this lesson draft.</>
          ) : (
            <>Delete this answer choice from the practice question.</>
          )
        }
        onConfirm={confirmDeleteContentItem}
      />
    </section>
  );
}

function snapshot(value: LessonContent) {
  return JSON.stringify(value);
}

function VisualField({
  value,
  onChoose,
  onClear
}: {
  value: string;
  onChoose: () => void;
  onClear: () => void;
}) {
  const hasValue = value.trim().length > 0;
  const isImage = /^https?:\/\//i.test(value);

  return (
    <div className="space-y-2">
      <Label>Visual (optional)</Label>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex h-9 min-w-24 items-center justify-center rounded-md border border-input bg-background px-3 text-sm">
          {hasValue ? (
            isImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value} alt="Visual preview" className="h-7 w-7 rounded object-cover" />
            ) : (
              <span className="text-base leading-none">{value}</span>
            )
          ) : (
            <span className="text-xs text-zinc-500">None</span>
          )}
        </div>

        <Button type="button" size="sm" variant="outline" onClick={onChoose}>
          <ImageIcon className="size-4" />
          {hasValue ? "Change Visual" : "Choose Visual"}
        </Button>

        {hasValue ? (
          <Button type="button" size="sm" variant="ghost" onClick={onClear}>
            Clear
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function arrayMove<T>(arr: T[], fromIndex: number, toIndex: number): T[] {
  if (toIndex < 0 || toIndex >= arr.length) {
    return arr;
  }
  const copy = [...arr];
  const [moved] = copy.splice(fromIndex, 1);
  if (moved === undefined) {
    return arr;
  }
  copy.splice(toIndex, 0, moved);
  return copy;
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500">
      {message}
    </div>
  );
}

function StatusBanner({ status }: { status: Exclude<ActivityStatus, null> }) {
  if (status.tone === "success") {
    return (
      <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
        {status.message}
      </div>
    );
  }

  if (status.tone === "error") {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
        {status.message}
      </div>
    );
  }

  return (
    <div className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
      {status.message}
    </div>
  );
}

function IconButton({
  label,
  icon,
  onClick,
  tone,
  disabled
}: {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  tone?: "default" | "danger";
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClick}
      disabled={disabled}
      className={tone === "danger" ? "text-zinc-400 hover:text-red-600" : ""}
      aria-label={label}
    >
      {icon}
    </Button>
  );
}
