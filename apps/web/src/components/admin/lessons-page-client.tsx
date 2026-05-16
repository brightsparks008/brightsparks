"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@repo/convex/api";
import { useMutation, useQuery } from "convex/react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminDeleteConfirmationDialog } from "@/components/admin/admin-delete-confirmation-dialog";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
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
import { LESSON_DIFFICULTIES } from "@/types/lesson";
import { cn } from "@/lib/utils";

const SUBJECTS = ["MATH", "VALUES"] as const;
const lessonFormSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters."),
  topicId: z.string().min(1, "Topic is required."),
  levelId: z.string().min(1, "Level is required."),
  difficulty: z.enum(LESSON_DIFFICULTIES)
});

type SubjectFilter = "ALL" | (typeof SUBJECTS)[number];
type DifficultyFilter = "ALL" | (typeof LESSON_DIFFICULTIES)[number];
type PublishFilter = "ALL" | "PUBLISHED" | "DRAFT";
type LessonFormValues = z.infer<typeof lessonFormSchema>;

type TopicOption = {
  _id: string;
  name: string;
  subject: "MATH" | "VALUES";
};

type LessonDoc = {
  _id: string;
  title: string;
  topicId: string;
  levelId?: string;
  difficulty: (typeof LESSON_DIFFICULTIES)[number];
  gradeLevel: string;
  isPublished: boolean;
  exampleCount: number;
  questionCount: number;
  topic?: { name: string } | null;
  level?: { name: string } | null;
  path?: { name: string; _id: string } | null;
};

const defaultFormValues: LessonFormValues = {
  title: "",
  topicId: "",
  levelId: "",
  difficulty: "EASY"
};

export function LessonsPageClient() {
  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="Lessons"
          subtitle="Manage concept, examples, and practice lesson modules by level."
        >
          <LessonsContent />
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}

function LessonsContent() {
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>("ALL");
  const [pathFilter, setPathFilter] = useState<string>("ALL");
  const [levelFilter, setLevelFilter] = useState<string>("ALL");
  const [topicFilter, setTopicFilter] = useState<string>("ALL");
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>("ALL");
  const [publishFilter, setPublishFilter] = useState<PublishFilter>("ALL");
  const [search, setSearch] = useState("");

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<LessonDoc | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LessonDoc | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const topicsRaw = useQuery(api.topics.listTopics, {});
  const paths = useQuery(api.learningPaths.listLearningPaths, {});
  const levels = useQuery(
    api.levels.listLevels,
    pathFilter === "ALL" ? {} : { pathId: pathFilter as never }
  );
  const topics = useMemo(() => (topicsRaw ?? []) as TopicOption[], [topicsRaw]);

  const lessonsRaw = useQuery(api.lessons.listLessons, {
    ...(subjectFilter === "ALL" ? {} : { subject: subjectFilter }),
    ...(pathFilter === "ALL" ? {} : { pathId: pathFilter as never }),
    ...(levelFilter === "ALL" ? {} : { levelId: levelFilter as never }),
    ...(topicFilter === "ALL" ? {} : { topicId: topicFilter as never }),
    ...(difficultyFilter === "ALL" ? {} : { difficulty: difficultyFilter }),
    ...(publishFilter === "ALL" ? {} : { isPublished: publishFilter === "PUBLISHED" }),
    ...(search.trim() ? { search: search.trim() } : {})
  });
  const lessons = useMemo(() => (lessonsRaw ?? []) as LessonDoc[], [lessonsRaw]);

  const createLesson = useMutation(api.lessons.createLesson);
  const updateLessonMetadata = useMutation(api.lessons.updateLessonMetadata);
  const setLessonPublished = useMutation(api.lessons.setLessonPublished);
  const deleteLesson = useMutation(api.lessons.deleteLesson);

  const form = useForm<LessonFormValues>({
    resolver: zodResolver(lessonFormSchema),
    defaultValues: defaultFormValues
  });

  const topicsForFilter = useMemo(() => {
    if (subjectFilter === "ALL") {
      return topics;
    }
    return topics.filter((topic) => topic.subject === subjectFilter);
  }, [subjectFilter, topics]);

  useEffect(() => {
    if (!topics.length) return;
    if (!form.getValues("topicId")) {
      form.setValue("topicId", topics[0]!._id);
    }
  }, [form, topics]);

  function openCreate() {
    setEditingLesson(null);
    setFormError(null);
    form.reset({
      ...defaultFormValues,
      topicId: topics[0]?._id ?? "",
      levelId: levels?.[0]?._id ?? ""
    });
    setSheetOpen(true);
  }

  function openEdit(lesson: LessonDoc) {
    setEditingLesson(lesson);
    setFormError(null);
    form.reset({
      title: lesson.title,
      topicId: lesson.topicId,
      levelId: lesson.levelId ?? "",
      difficulty: lesson.difficulty
    });
    setSheetOpen(true);
  }

  async function onSubmit(values: LessonFormValues) {
    setFormError(null);
    try {
      if (editingLesson) {
        await updateLessonMetadata({
          lessonId: editingLesson._id as never,
          topicId: values.topicId as never,
          levelId: values.levelId as never,
          title: values.title,
          difficulty: values.difficulty
        });
      } else {
        await createLesson({
          topicId: values.topicId as never,
          levelId: values.levelId as never,
          title: values.title,
          difficulty: values.difficulty
        });
      }
      setSheetOpen(false);
      setEditingLesson(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save lesson metadata.");
    }
  }

  async function onTogglePublish(lessonId: string, currentValue: boolean) {
    setActionError(null);
    try {
      await setLessonPublished({
        lessonId: lessonId as never,
        isPublished: !currentValue
      });
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not change publish status.");
    }
  }

  async function onDelete() {
    if (!deleteTarget) return;
    setActionError(null);
    setIsDeleting(true);
    try {
      await deleteLesson({ lessonId: deleteTarget._id as never });
      setDeleteTarget(null);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not delete lesson.");
    } finally {
      setIsDeleting(false);
    }
  }

  if (topicsRaw === undefined || lessonsRaw === undefined || paths === undefined || levels === undefined) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-col items-center gap-2">
          <div className="size-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
          <p className="text-sm text-zinc-500">Loading lessons...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div>
                <CardTitle>Lessons</CardTitle>
                <CardDescription>Create and manage lesson modules by path and level.</CardDescription>
              </div>
              <Badge variant="secondary" className="tabular-nums">
                {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}
              </Badge>
            </div>
            <Button size="sm" onClick={openCreate} disabled={topics.length === 0}>
              <Plus className="size-4" />
              New Lesson
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search..."
              className="h-8 w-44"
            />
            <FilterSelect
              value={subjectFilter}
              onChange={(value) => {
                setSubjectFilter(value as SubjectFilter);
                setTopicFilter("ALL");
              }}
              options={[
                { label: "All Subjects", value: "ALL" },
                ...SUBJECTS.map((subject) => ({ label: subject, value: subject }))
              ]}
            />
            <FilterSelect
              value={pathFilter}
              onChange={(value) => {
                setPathFilter(value);
                setLevelFilter("ALL");
              }}
              options={[
                { label: "All Paths", value: "ALL" },
                ...paths.map((path) => ({ label: path.name, value: path._id }))
              ]}
            />
            <FilterSelect
              value={levelFilter}
              onChange={setLevelFilter}
              options={[
                { label: "All Levels", value: "ALL" },
                ...levels.map((level) => ({
                  label: `${level.path?.name ?? "Path"} · ${level.name}`,
                  value: level._id
                }))
              ]}
            />
            <FilterSelect
              value={topicFilter}
              onChange={setTopicFilter}
              options={[
                { label: "All Topics", value: "ALL" },
                ...topicsForFilter.map((topic) => ({ label: topic.name, value: topic._id }))
              ]}
            />
            <FilterSelect
              value={difficultyFilter}
              onChange={(value) => setDifficultyFilter(value as DifficultyFilter)}
              options={[
                { label: "All Difficulties", value: "ALL" },
                ...LESSON_DIFFICULTIES.map((difficulty) => ({ label: difficulty, value: difficulty }))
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
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
                    publishFilter === value
                      ? "bg-white text-zinc-900 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-700"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {actionError ? (
            <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {actionError}
            </div>
          ) : null}

          {lessons.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-zinc-300 py-12 text-center">
              <div className="rounded-full bg-zinc-100 p-3">
                <Plus className="size-5 text-zinc-400" />
              </div>
              <div>
                <p className="font-medium text-zinc-700">No lessons found</p>
                <p className="text-sm text-zinc-500">Adjust filters or create a new lesson.</p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
              {lessons.map((lesson) => (
                <div
                  key={lesson._id}
                  className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors hover:bg-zinc-50/60"
                >
                  <span
                    className={cn(
                      "size-2.5 shrink-0 rounded-full",
                      lesson.isPublished ? "bg-emerald-500" : "bg-zinc-300"
                    )}
                  />

                  <button
                    type="button"
                    onClick={() => openEdit(lesson)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-medium text-zinc-900">{lesson.title}</p>
                    <p className="truncate text-xs text-zinc-500">
                      {lesson.topic?.name ?? "Unknown topic"}
                    </p>
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="text-[11px] font-normal">
                      {lesson.difficulty}
                    </Badge>
                    <Badge variant="outline" className="text-[11px] font-normal">
                      {lesson.level?.name ?? `Level (${lesson.gradeLevel})`}
                    </Badge>
                    <Badge variant="secondary" className="text-[11px] font-normal">
                      {lesson.exampleCount} {lesson.exampleCount <= 1 ? "example" : "examples"}
                    </Badge>
                    <Badge variant="secondary" className="text-[11px] font-normal">
                      {lesson.questionCount} {lesson.questionCount <= 1 ? "question" : "questions"}
                    </Badge>
                  </div>

                  <div className="ml-auto flex items-center gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/lessons/${lesson._id}`}>
                        <ExternalLink className="size-4" />
                        Edit Content
                      </Link>
                    </Button>
                    <Button
                      variant={lesson.isPublished ? "outline" : "default"}
                      size="sm"
                      onClick={() => void onTogglePublish(lesson._id, lesson.isPublished)}
                    >
                      {lesson.isPublished ? "Unpublish" : "Publish"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-zinc-400 hover:text-red-600"
                      onClick={() => {
                        setActionError(null);
                        setDeleteTarget(lesson);
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{editingLesson ? "Edit Lesson Metadata" : "New Lesson"}</SheetTitle>
            <SheetDescription>
              Set the basic lesson information, then edit content on the detail page.
            </SheetDescription>
          </SheetHeader>

          <form
            className="flex flex-1 flex-col gap-5 overflow-y-auto px-4"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <div className="space-y-2">
              <Label htmlFor="lesson-title">Title</Label>
              <Input id="lesson-title" placeholder="e.g. Multiplication" {...form.register("title")} />
              <FormError message={form.formState.errors.title?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lesson-topic">Topic</Label>
              <select
                id="lesson-topic"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                {...form.register("topicId")}
              >
                <option value="">Select topic</option>
                {topics.map((topic) => (
                  <option key={topic._id} value={topic._id}>
                    {topic.name} ({topic.subject})
                  </option>
                ))}
              </select>
              <FormError message={form.formState.errors.topicId?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lesson-level">Level</Label>
              <select
                id="lesson-level"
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
              <FormError message={form.formState.errors.levelId?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lesson-difficulty">Difficulty</Label>
              <select
                id="lesson-difficulty"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                {...form.register("difficulty")}
              >
                {LESSON_DIFFICULTIES.map((difficulty) => (
                  <option key={difficulty} value={difficulty}>
                    {difficulty}
                  </option>
                ))}
              </select>
              <FormError message={form.formState.errors.difficulty?.message} />
            </div>

            {formError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            ) : null}

            <SheetFooter className="px-0">
              <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting
                  ? "Saving..."
                  : editingLesson
                    ? "Save Metadata"
                    : "Create Lesson"}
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
        title="Delete lesson?"
        description={
          <>
            Delete <span className="font-medium text-zinc-700">{deleteTarget?.title}</span>. This action
            cannot be undone.
          </>
        }
        isDeleting={isDeleting}
        onConfirm={() => void onDelete()}
      />
    </>
  );
}

function FilterSelect({
  value,
  onChange,
  options
}: {
  value: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-8 rounded-md border border-zinc-200 bg-white px-2 text-xs text-zinc-600"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

function FormError({ message }: { message: string | undefined }) {
  return message ? <p className="text-xs text-red-600">{message}</p> : null;
}

