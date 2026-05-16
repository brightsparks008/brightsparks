"use client";

import { useState } from "react";
import { api } from "@repo/convex/api";
import { useAction, useMutation, useQuery } from "convex/react";
import { Shield, ShieldPlus, Trash2, Users } from "lucide-react";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type StudentAccount = {
  _id: string;
  email: string;
  name: string;
  attemptCount: number;
  lessonAttemptCount: number;
};

type CreateAdminResult = {
  email: string;
  outcome: "created_admin" | "updated_admin_password";
};

type DeleteSummary = {
  deleted: {
    attempts: number;
    lessonAttempts: number;
    studentProfiles: number;
    authVerificationCodes: number;
    authRefreshTokens: number;
    authSessions: number;
    authAccounts: number;
    authVerifiers: number;
    users: number;
  };
  totalDeleted: number;
};

const SHOW_ADMIN_MANAGEMENT = process.env.NODE_ENV === "development";
const SHOW_STUDENT_PROGRESS_COUNTS = process.env.NODE_ENV === "development";

export function UsersPageClient() {
  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="Users"
          subtitle={
            SHOW_ADMIN_MANAGEMENT
              ? "Create admin accounts, reset admin passwords, and remove student data when needed."
              : "Review student accounts and remove stored student data when needed."
          }
        >
          <UsersContent />
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}

function UsersContent() {
  const adminAccounts = useQuery(
    api.admins.listAdminAccounts,
    SHOW_ADMIN_MANAGEMENT ? {} : "skip"
  );
  const studentAccounts = useQuery(api.admins.listStudentAccounts, {});
  const createAdminAccount = useAction(api.admins.createAdminAccount);
  const deleteStudentAccount = useMutation(api.admins.deleteStudentAccount);

  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);
  const [lastAdminResult, setLastAdminResult] = useState<CreateAdminResult | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<StudentAccount | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [lastDeleteSummary, setLastDeleteSummary] = useState<{
    name: string;
    summary: DeleteSummary;
  } | null>(null);

  const isDeleteConfirmValid = confirmText.trim() === "DELETE";
  const visibleAdminAccounts = adminAccounts ?? [];

  async function onCreateAdmin() {
    if (!newAdminEmail.trim() || !newAdminPassword) {
      return;
    }

    setCreateError(null);
    setIsCreatingAdmin(true);

    try {
      const result = (await createAdminAccount({
        email: newAdminEmail.trim(),
        password: newAdminPassword
      })) as CreateAdminResult;

      setLastAdminResult(result);
      setNewAdminEmail("");
      setNewAdminPassword("");
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : "Could not create admin account.");
    } finally {
      setIsCreatingAdmin(false);
    }
  }

  async function onDeleteAccount() {
    if (!deleteTarget || !isDeleteConfirmValid) {
      return;
    }

    setDeleteError(null);
    setIsDeleting(true);

    try {
      const result = await deleteStudentAccount({
        userId: deleteTarget._id as never
      });

      setLastDeleteSummary({
        name: deleteTarget.name,
        summary: result as DeleteSummary
      });
      setDeleteTarget(null);
      setConfirmText("");
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Could not delete student account.");
    } finally {
      setIsDeleting(false);
    }
  }

  function openDeleteDialog(account: StudentAccount) {
    setDeleteError(null);
    setConfirmText("");
    setDeleteTarget(account);
  }

  if ((SHOW_ADMIN_MANAGEMENT && adminAccounts === undefined) || studentAccounts === undefined) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-col items-center gap-2">
          <div className="size-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
          <p className="text-sm text-zinc-500">Loading account management...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {SHOW_ADMIN_MANAGEMENT ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div>
                  <CardTitle>Admin Accounts</CardTitle>
                  <CardDescription>
                    Add new admins from the dashboard and assign their password here.
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="tabular-nums">
                  {visibleAdminAccounts.length}{" "}
                  {visibleAdminAccounts.length === 1 ? "admin" : "admins"}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {lastAdminResult ? (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                {lastAdminResult.outcome === "created_admin"
                  ? `Created admin access for ${lastAdminResult.email}.`
                  : `Updated the password for ${lastAdminResult.email}.`}
              </div>
            ) : null}

            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_360px]">
              <div className="overflow-hidden rounded-lg border border-zinc-200">
                <div className="hidden grid-cols-[minmax(0,1.2fr)_minmax(0,1.3fr)_160px] gap-3 border-b border-zinc-200 bg-zinc-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500 md:grid">
                  <span>Account</span>
                  <span>Email</span>
                  <span>Added</span>
                </div>
                <div className="divide-y divide-zinc-100">
                  {visibleAdminAccounts.map((account) => (
                    <div
                      key={account._id}
                      className="grid gap-3 px-4 py-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.3fr)_160px] md:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-semibold text-zinc-900">
                            {account.name ?? emailLabel(account.email)}
                          </p>
                          {account.isCurrentUser ? <Badge variant="outline">You</Badge> : null}
                        </div>
                        <p className="text-xs text-zinc-500 md:hidden">{account.email}</p>
                      </div>
                      <p className="hidden min-w-0 truncate text-sm text-zinc-600 md:block">
                        {account.email}
                      </p>
                      <p className="text-sm text-zinc-600">{formatDate(account.createdAt)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
                <div className="mb-4 flex items-center gap-3">
                  <div className="rounded-full bg-white p-2 shadow-sm">
                    <ShieldPlus className="size-5 text-zinc-700" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900">Add or reset admin</h3>
                    <p className="text-xs text-zinc-500">
                      New admins get a password account. Existing admins can have their password
                      reset.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="new-admin-email">Admin email</Label>
                    <Input
                      id="new-admin-email"
                      type="email"
                      autoComplete="email"
                      value={newAdminEmail}
                      onChange={(event) => setNewAdminEmail(event.target.value)}
                      placeholder="teacher@example.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-admin-password">Password</Label>
                    <Input
                      id="new-admin-password"
                      type="password"
                      autoComplete="new-password"
                      value={newAdminPassword}
                      onChange={(event) => setNewAdminPassword(event.target.value)}
                      placeholder="At least 8 characters"
                    />
                    <p className="text-xs text-zinc-500">
                      Passwords must be at least 8 characters long.
                    </p>
                  </div>
                  {createError ? <p className="text-sm text-red-600">{createError}</p> : null}
                  <Button
                    type="button"
                    className="w-full"
                    disabled={isCreatingAdmin || !newAdminEmail.trim() || !newAdminPassword}
                    onClick={() => void onCreateAdmin()}
                  >
                    <Shield className="size-4" />
                    {isCreatingAdmin ? "Saving..." : "Save Admin Access"}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div>
                <CardTitle>Student Accounts</CardTitle>
                <CardDescription>
                  View student names and emails, then permanently delete accounts and their stored
                  progress when necessary.
                </CardDescription>
              </div>
              <Badge variant="secondary" className="tabular-nums">
                {studentAccounts.length} {studentAccounts.length === 1 ? "student" : "students"}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {lastDeleteSummary ? (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              Deleted {lastDeleteSummary.name}. Removed {lastDeleteSummary.summary.totalDeleted}{" "}
              records including {lastDeleteSummary.summary.deleted.users} user account,{" "}
              {lastDeleteSummary.summary.deleted.studentProfiles} profile,{" "}
              {lastDeleteSummary.summary.deleted.attempts} puzzle attempts, and{" "}
              {lastDeleteSummary.summary.deleted.lessonAttempts} lesson attempts.
            </div>
          ) : null}

          {studentAccounts.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-zinc-300 py-12 text-center">
              <div className="rounded-full bg-zinc-100 p-3">
                <Users className="size-5 text-zinc-400" />
              </div>
              <div>
                <p className="font-medium text-zinc-700">No student accounts found</p>
                <p className="text-sm text-zinc-500">
                  Student signups will appear here once non-admin users create accounts.
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-zinc-200">
              <div
                className={`hidden gap-3 border-b border-zinc-200 bg-zinc-50 px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500 md:grid ${
                  SHOW_STUDENT_PROGRESS_COUNTS
                    ? "grid-cols-[minmax(0,1.4fr)_minmax(0,1.3fr)_120px_120px_112px]"
                    : "grid-cols-[minmax(0,1.4fr)_minmax(0,1.3fr)_112px]"
                }`}
              >
                <span>Name</span>
                <span>Email</span>
                {SHOW_STUDENT_PROGRESS_COUNTS ? <span>Puzzles</span> : null}
                {SHOW_STUDENT_PROGRESS_COUNTS ? <span>Lessons</span> : null}
                <span className="text-right">Action</span>
              </div>
              <div className="divide-y divide-zinc-100">
                {studentAccounts.map((account) => (
                  <div
                    key={account._id}
                    className={`grid gap-3 px-4 py-4 md:items-center ${
                      SHOW_STUDENT_PROGRESS_COUNTS
                        ? "md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.3fr)_120px_120px_112px]"
                        : "md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.3fr)_112px]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900">{account.name}</p>
                      <p className="text-xs text-zinc-500 md:hidden">{account.email}</p>
                    </div>
                    <p className="hidden min-w-0 truncate text-sm text-zinc-600 md:block">
                      {account.email}
                    </p>
                    {SHOW_STUDENT_PROGRESS_COUNTS ? (
                      <StatPill label="Puzzle attempts" value={account.attemptCount} />
                    ) : null}
                    {SHOW_STUDENT_PROGRESS_COUNTS ? (
                      <StatPill label="Lesson attempts" value={account.lessonAttemptCount} />
                    ) : null}
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={isDeleting && deleteTarget?._id === account._id}
                        onClick={() => openDeleteDialog(account)}
                      >
                        <Trash2 className="size-4" />
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setDeleteTarget(null);
            setConfirmText("");
            setDeleteError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete student account</DialogTitle>
            <DialogDescription>
              Permanently delete <span className="font-medium text-zinc-700">{deleteTarget?.name}</span>
              {" "}({deleteTarget?.email}). This removes the account, student profile, puzzle
              attempts, lesson attempts, and linked auth records. Type <code>DELETE</code> to
              confirm.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={confirmText}
            onChange={(event) => setConfirmText(event.target.value)}
            placeholder="Type DELETE"
            autoFocus
          />
          {deleteError ? <p className="text-sm text-red-600">{deleteError}</p> : null}
          <DialogFooter showCloseButton>
            <Button
              type="button"
              variant="destructive"
              disabled={!isDeleteConfirmValid || isDeleting}
              onClick={() => void onDeleteAccount()}
            >
              {isDeleting ? "Deleting..." : "Delete Account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function emailLabel(email: string) {
  return email.split("@")[0] ?? email;
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(timestamp);
}

function StatPill({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 md:block md:border-0 md:bg-transparent md:px-0 md:py-0">
      <span className="text-xs uppercase tracking-[0.14em] text-zinc-500 md:hidden">{label}</span>
      <span className="text-sm font-medium text-zinc-700 md:text-zinc-600">{value}</span>
    </div>
  );
}
