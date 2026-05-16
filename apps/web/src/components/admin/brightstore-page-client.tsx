"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { api } from "@repo/convex/api";
import { useMutation, useQuery } from "convex/react";
import { ImageIcon, Plus, Trash2 } from "lucide-react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { z } from "zod";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminDeleteConfirmationDialog } from "@/components/admin/admin-delete-confirmation-dialog";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IconPickerModal } from "@/components/ui/icon-picker-modal";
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

const shopItemFormSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters."),
  image: z
    .string()
    .trim()
    .regex(/^https?:\/\/\S+$/i, "Choose an image from media/upload."),
  points: z
    .number({ message: "Points are required." })
    .int("Points must be a whole number.")
    .gt(0, "Points must be greater than 0.")
});

type ShopItemFormValues = z.infer<typeof shopItemFormSchema>;

type ShopItemDoc = {
  _id: string;
  name: string;
  image: string;
  points: number;
};

const defaultShopItemForm: ShopItemFormValues = {
  name: "",
  image: "",
  points: 100
};

export function BrightStorePageClient() {
  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="BrightStore"
          subtitle="Manage shop items available to learners."
        >
          <BrightStoreContent />
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}

function BrightStoreContent() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ShopItemDoc | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ShopItemDoc | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const items = useQuery(api.shopItems.listShopItems, {});
  const createShopItem = useMutation(api.shopItems.createShopItem);
  const updateShopItem = useMutation(api.shopItems.updateShopItem);
  const deleteShopItem = useMutation(api.shopItems.deleteShopItem);

  const form = useForm<ShopItemFormValues>({
    resolver: zodResolver(shopItemFormSchema),
    defaultValues: defaultShopItemForm
  });

  const isEditing = editingItem !== null;

  function openCreate() {
    setEditingItem(null);
    setFormError(null);
    form.reset(defaultShopItemForm);
    setSheetOpen(true);
  }

  function openEdit(item: ShopItemDoc) {
    setEditingItem(item);
    setFormError(null);
    form.reset({
      name: item.name,
      image: item.image,
      points: item.points
    });
    setSheetOpen(true);
  }

  async function onSubmit(values: ShopItemFormValues) {
    setFormError(null);
    try {
      if (isEditing && editingItem) {
        await updateShopItem({
          shopItemId: editingItem._id as never,
          name: values.name,
          image: values.image,
          points: values.points
        });
      } else {
        await createShopItem({
          name: values.name,
          image: values.image,
          points: values.points
        });
      }
      setSheetOpen(false);
      setEditingItem(null);
      form.reset(defaultShopItemForm);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save item.");
    }
  }

  async function onDelete() {
    if (!deleteTarget) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await deleteShopItem({ shopItemId: deleteTarget._id as never });
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Could not delete item.");
    } finally {
      setIsDeleting(false);
    }
  }

  if (items === undefined) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
        <p className="text-sm text-zinc-500">Loading BrightStore items...</p>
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
                <CardTitle>BrightStore Items</CardTitle>
                <CardDescription>Set name, image, and point cost for each item.</CardDescription>
              </div>
              <Badge variant="secondary" className="tabular-nums">
                {items.length} {items.length === 1 ? "item" : "items"}
              </Badge>
            </div>
            <Button size="sm" onClick={openCreate}>
              <Plus className="size-4" />
              New Item
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {deleteError ? (
            <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {deleteError}
            </div>
          ) : null}

          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-zinc-300 py-12 text-center">
              <div className="rounded-full bg-zinc-100 p-3">
                <Plus className="size-5 text-zinc-400" />
              </div>
              <div>
                <p className="font-medium text-zinc-700">No BrightStore items yet</p>
                <p className="text-sm text-zinc-500">Create the first item to get started.</p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
              {items.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => openEdit(item as ShopItemDoc)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={item.name}
                    className="size-10 shrink-0 rounded-lg border border-zinc-200 object-cover"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-900">{item.name}</p>
                    <p className="text-xs text-zinc-500">Tap to edit item details.</p>
                  </div>

                  <Badge variant="outline" className="shrink-0 text-[11px] font-normal">
                    {item.points} pts
                  </Badge>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0 text-zinc-400 hover:text-red-600"
                    onClick={(event) => {
                      event.stopPropagation();
                      setDeleteError(null);
                      setDeleteTarget(item as ShopItemDoc);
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
            <SheetTitle>{isEditing ? "Edit Item" : "New Item"}</SheetTitle>
            <SheetDescription>
              {isEditing ? `Update details for "${editingItem?.name}".` : "Add a new BrightStore item."}
            </SheetDescription>
          </SheetHeader>

          <form
            className="flex flex-1 flex-col gap-5 overflow-y-auto px-4"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <ShopItemFields form={form} />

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
                    : "Create Item"}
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
        title="Delete BrightStore item?"
        description={
          <>
            Delete <span className="font-medium text-zinc-700">{deleteTarget?.name}</span> from the store.
          </>
        }
        isDeleting={isDeleting}
        onConfirm={() => void onDelete()}
      />
    </>
  );
}

function ShopItemFields({ form }: { form: UseFormReturn<ShopItemFormValues> }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const imageValue = form.watch("image") || "";

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="shop-item-name">Name</Label>
        <Input id="shop-item-name" placeholder="e.g. Rainbow Badge" {...form.register("name")} />
        <FormError message={form.formState.errors.name?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="shop-item-points">Points</Label>
        <Input
          id="shop-item-points"
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          {...form.register("points", { valueAsNumber: true })}
        />
        <FormError message={form.formState.errors.points?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="shop-item-image">Image</Label>
        <input type="hidden" {...form.register("image")} />

        <div className="flex items-center gap-2">
          <div
            id="shop-item-image"
            className="flex h-11 min-w-28 items-center justify-center rounded-md border border-input bg-background px-3"
          >
            {imageValue ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageValue} alt="Item preview" className="h-9 w-9 rounded object-cover" />
            ) : (
              <span className="text-xs text-zinc-500">No image</span>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={(event) => {
              event.preventDefault();
              setPickerOpen(true);
            }}
          >
            <ImageIcon className="size-4" />
            {imageValue ? "Change Image" : "Choose Image"}
          </Button>
        </div>

        <p className="text-xs text-zinc-500">Use Media / Upload and select an image URL.</p>
        <FormError message={form.formState.errors.image?.message} />
      </div>

      <IconPickerModal
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        value={imageValue}
        onSelect={(image) => form.setValue("image", image, { shouldValidate: true, shouldDirty: true })}
        title="Pick item image"
        description="Choose Media / Upload and select an image."
      />
    </>
  );
}

function FormError({ message }: { message: string | undefined }) {
  return message ? <p className="text-xs text-red-600">{message}</p> : null;
}
