"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@repo/convex/api";
import { useMutation, useQuery } from "convex/react";
import { ImageIcon, Plus, Trash2 } from "lucide-react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { z } from "zod";
import { IconPickerModal } from "@/components/ui/icon-picker-modal";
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

const SUBJECTS = ["MATH", "VALUES"] as const;

const topicFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  subject: z.enum(SUBJECTS),
  color: z.string().regex(/^#([0-9A-Fa-f]{6})$/, "Use a valid hex color."),
  icon: z.string().min(1, "Icon is required."),
  levelId: z.string().min(1, "Level is required."),
  topicOrder: z.number().int().min(1, "Order must be at least 1.")
});

type TopicFormValues = z.infer<typeof topicFormSchema>;
type SubjectFilter = "ALL" | (typeof SUBJECTS)[number];

type TopicDoc = {
  _id: string;
  name: string;
  subject: "MATH" | "VALUES";
  color: string;
  icon: string;
  levelId?: string;
  topicOrder?: number;
  level?: { _id: string; name: string; pathId: string } | null;
  path?: { _id: string; name: string } | null;
};

const defaultTopicForm: TopicFormValues = {
  name: "",
  subject: "MATH",
  color: "#f59e0b",
  icon: "*",
  levelId: "",
  topicOrder: 1
};

export function TopicsPageClient() {
  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="Topics"
          subtitle="Organize lesson categories within levels."
        >
          <TopicsContent />
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}

function TopicsContent() {
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>("ALL");
  const [pathFilter, setPathFilter] = useState<string>("ALL");
  const [levelFilter, setLevelFilter] = useState<string>("ALL");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<TopicDoc | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TopicDoc | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const paths = useQuery(api.learningPaths.listLearningPaths, {});
  const levels = useQuery(api.levels.listLevels, pathFilter === "ALL" ? {} : { pathId: pathFilter as never });
  const topics = useQuery(api.topics.listTopics, {
    ...(subjectFilter === "ALL" ? {} : { subject: subjectFilter }),
    ...(pathFilter === "ALL" ? {} : { pathId: pathFilter as never }),
    ...(levelFilter === "ALL" ? {} : { levelId: levelFilter as never })
  });

  const createTopic = useMutation(api.topics.createTopic);
  const updateTopic = useMutation(api.topics.updateTopic);
  const deleteTopic = useMutation(api.topics.deleteTopic);

  const form = useForm<TopicFormValues>({
    resolver: zodResolver(topicFormSchema),
    defaultValues: defaultTopicForm
  });

  const isEditing = editingTopic !== null;
  const levelOptions = useMemo(() => levels ?? [], [levels]);

  function openCreate() {
    setEditingTopic(null);
    form.reset({
      ...defaultTopicForm,
      levelId: levelOptions[0]?._id ?? "",
      topicOrder: 1
    });
    setFormError(null);
    setSheetOpen(true);
  }

  function openEdit(topic: TopicDoc) {
    setEditingTopic(topic);
    form.reset({
      name: topic.name,
      subject: topic.subject,
      color: topic.color,
      icon: topic.icon,
      levelId: topic.levelId ?? "",
      topicOrder: topic.topicOrder ?? 1
    });
    setFormError(null);
    setSheetOpen(true);
  }

  async function onSubmit(values: TopicFormValues) {
    setFormError(null);
    try {
      if (isEditing && editingTopic) {
        await updateTopic({
          topicId: editingTopic._id as never,
          name: values.name,
          subject: values.subject,
          color: values.color,
          icon: values.icon,
          levelId: values.levelId as never,
          topicOrder: values.topicOrder
        });
      } else {
        await createTopic({
          name: values.name,
          subject: values.subject,
          color: values.color,
          icon: values.icon,
          levelId: values.levelId as never,
          topicOrder: values.topicOrder
        });
      }
      setSheetOpen(false);
      setEditingTopic(null);
      form.reset(defaultTopicForm);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save topic.");
    }
  }

  async function onDelete() {
    if (!deleteTarget) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await deleteTopic({ topicId: deleteTarget._id as never });
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Could not delete topic.");
    } finally {
      setIsDeleting(false);
    }
  }

  if (topics === undefined || paths === undefined || levels === undefined) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
        <p className="text-sm text-zinc-500">Loading topics...</p>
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
                <CardTitle>Topics</CardTitle>
                <CardDescription>Topics are used for lesson organization only.</CardDescription>
              </div>
              <Badge variant="secondary" className="tabular-nums">
                {topics.length} {topics.length === 1 ? "topic" : "topics"}
              </Badge>
            </div>
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" />
              New Topic
            </Button>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <select
              className="h-8 rounded-md border border-zinc-200 bg-transparent px-2 text-xs text-zinc-700"
              value={subjectFilter}
              onChange={(event) => setSubjectFilter(event.target.value as SubjectFilter)}
            >
              <option value="ALL">All Subjects</option>
              {SUBJECTS.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
            <select
              className="h-8 rounded-md border border-zinc-200 bg-transparent px-2 text-xs text-zinc-700"
              value={pathFilter}
              onChange={(event) => {
                setPathFilter(event.target.value);
                setLevelFilter("ALL");
              }}
            >
              <option value="ALL">All Paths</option>
              {paths.map((path) => (
                <option key={path._id} value={path._id}>
                  {path.name}
                </option>
              ))}
            </select>
            <select
              className="h-8 rounded-md border border-zinc-200 bg-transparent px-2 text-xs text-zinc-700"
              value={levelFilter}
              onChange={(event) => setLevelFilter(event.target.value)}
            >
              <option value="ALL">All Levels</option>
              {levelOptions.map((level) => (
                <option key={level._id} value={level._id}>
                  {level.name}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>

        <CardContent>
          {deleteError ? (
            <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {deleteError}
            </div>
          ) : null}

          {topics.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-zinc-300 py-12 text-center">
              <div className="rounded-full bg-zinc-100 p-3">
                <Plus className="size-5 text-zinc-400" />
              </div>
              <div>
                <p className="font-medium text-zinc-700">No topics yet</p>
                <p className="text-sm text-zinc-500">Create your first level topic to get started.</p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
              {topics.map((topic) => (
                <button
                  key={topic._id}
                  type="button"
                  onClick={() => openEdit(topic as TopicDoc)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-50"
                >
                  <span
                    className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg text-base"
                    style={{
                      backgroundColor: `${topic.color}22`,
                      color: topic.color
                    }}
                  >
                    {topic.icon.startsWith("http") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={topic.icon} alt={topic.name} className="h-full w-full object-cover" />
                    ) : (
                      topic.icon
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-900">{topic.name}</p>
                    <p className="truncate text-xs text-zinc-500">
                      {topic.path?.name ?? "No path"} · {topic.level?.name ?? "No level"} · Topic{" "}
                      {topic.topicOrder ?? "-"}
                    </p>
                  </div>

                  <Badge variant="outline" className="shrink-0 text-[11px] font-normal">
                    {topic.subject}
                  </Badge>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 text-zinc-400 hover:text-red-600"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteError(null);
                      setDeleteTarget(topic as TopicDoc);
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{isEditing ? "Edit Topic" : "New Topic"}</SheetTitle>
            <SheetDescription>
              {isEditing ? `Update details for "${editingTopic?.name}".` : "Add a new level topic."}
            </SheetDescription>
          </SheetHeader>

          <form
            className="flex flex-1 flex-col gap-5 overflow-y-auto px-4"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <TopicFields form={form} levels={levelOptions} />

            {formError ? (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            ) : null}

            <SheetFooter className="px-0">
              <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting
                  ? "Saving..."
                  : isEditing
                    ? "Save Changes"
                    : "Create Topic"}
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
        title="Delete topic?"
        description={
          <>
            Delete <span className="font-medium text-zinc-700">{deleteTarget?.name}</span>. Existing linked
            puzzle sets will block this action.
          </>
        }
        isDeleting={isDeleting}
        onConfirm={() => void onDelete()}
      />
    </>
  );
}

function TopicFields({
  form,
  levels
}: {
  form: UseFormReturn<TopicFormValues>;
  levels: Array<{ _id: string; name: string; path?: { name: string } | null }>;
}) {
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const iconValue = form.watch("icon") || "";
  const isUrl = iconValue.startsWith("http");

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="topic-name">Name</Label>
        <Input id="topic-name" placeholder="e.g. Counting Shapes" {...form.register("name")} />
        <FormError message={form.formState.errors.name?.message} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="topic-subject">Subject</Label>
          <select
            id="topic-subject"
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
            {...form.register("subject")}
          >
            {SUBJECTS.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
          <FormError message={form.formState.errors.subject?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="topic-order">Topic Order</Label>
          <Input
            id="topic-order"
            type="number"
            min={1}
            {...form.register("topicOrder", { valueAsNumber: true })}
          />
          <FormError message={form.formState.errors.topicOrder?.message} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="topic-level">Level</Label>
        <select
          id="topic-level"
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

      <div className="grid grid-cols-[1fr_120px] gap-3">
        <div className="space-y-2">
          <Label htmlFor="topic-color">Color</Label>
          <div className="flex gap-2">
            <Input id="topic-color-picker" type="color" className="h-9 w-12 p-1" {...form.register("color")} />
            <Input id="topic-color" className="font-mono uppercase" {...form.register("color")} />
          </div>
          <FormError message={form.formState.errors.color?.message} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="topic-icon">Icon or Image</Label>
          <input type="hidden" {...form.register("icon")} />
          <div className="flex items-center gap-2">
            <div
              id="topic-icon"
              className="flex h-9 min-w-24 items-center justify-center rounded-md border border-input bg-background px-3 text-sm"
            >
              {isUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={iconValue} alt="Icon preview" className="h-7 w-7 rounded object-cover" />
              ) : iconValue ? (
                <span className="text-base leading-none">{iconValue}</span>
              ) : (
                <span className="text-xs text-zinc-500">None</span>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.preventDefault();
                setIconPickerOpen(true);
              }}
            >
              <ImageIcon className="size-4" />
              {iconValue ? "Change Icon" : "Choose Icon"}
            </Button>
          </div>
          <FormError message={form.formState.errors.icon?.message} />
        </div>
      </div>

      <IconPickerModal
        open={iconPickerOpen}
        onOpenChange={setIconPickerOpen}
        value={iconValue}
        onSelect={(icon) => form.setValue("icon", icon, { shouldValidate: true, shouldDirty: true })}
        title="Pick topic icon"
        description="Choose an emoji, or select/upload an image for this topic."
      />
    </>
  );
}

function FormError({ message }: { message: string | undefined }) {
  return message ? <p className="text-xs text-red-600">{message}</p> : null;
}
