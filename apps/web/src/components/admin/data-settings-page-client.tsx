"use client";

import { useState } from "react";
import { api } from "@repo/convex/api";
import { useMutation, useQuery } from "convex/react";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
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

export function DataSettingsPageClient() {
  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="Data Settings"
          subtitle="Local-only Convex data actions for testing and setup."
        >
          <DataSettingsContent />
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}

function DataSettingsContent() {
  const runtimeFlags = useQuery(api.admins.getRuntimeFlags, {});
  const resetTestData = useMutation(api.admins.resetTestData);
  const seedStarterContent = useMutation(api.admins.seedStarterContent);
  const resetAllLearningData = useMutation(api.learningPaths.resetAllLearningData);
  const bootstrap = useMutation(api.learningPaths.bootstrapLearningPathsAndBackfill);

  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");
  const [isResetting, setIsResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSummary, setResetSummary] = useState<{
    deleted: {
      attempts: number;
      lessonAttempts: number;
      studentProfiles: number;
      puzzles: number;
      puzzleSets: number;
      lessons: number;
      topics: number;
    };
    totalDeleted: number;
  } | null>(null);

  const [isSeeding, setIsSeeding] = useState(false);
  const [seedError, setSeedError] = useState<string | null>(null);
  const [seedSummary, setSeedSummary] = useState<{
    topicsCreated: number;
    topicsReused: number;
    lessonsCreated: number;
    lessonsSkipped: number;
    puzzleSetsCreated: number;
    puzzleSetsSkipped: number;
    puzzlesCreated: number;
  } | null>(null);

  const [isRunningBootstrap, setIsRunningBootstrap] = useState(false);
  const [isResettingLearningData, setIsResettingLearningData] = useState(false);
  const [learningDataError, setLearningDataError] = useState<string | null>(null);

  const canResetTestData = runtimeFlags?.canResetTestData ?? false;
  const resetBlockedReason = runtimeFlags?.resetBlockedReason ?? null;
  const isResetConfirmValid = resetConfirmText.trim() === "RESET";

  if (runtimeFlags === undefined) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
        <p className="text-sm text-zinc-600">Loading data settings...</p>
      </div>
    );
  }

  async function onResetTestData() {
    if (!isResetConfirmValid || !canResetTestData) {
      return;
    }

    setResetError(null);
    setIsResetting(true);
    try {
      const result = await resetTestData({});
      setResetSummary(result);
      setResetConfirmText("");
      setIsResetDialogOpen(false);
    } catch (error) {
      setResetError(error instanceof Error ? error.message : "Could not reset test data.");
    } finally {
      setIsResetting(false);
    }
  }

  return (
    <section className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Bootstrap + Backfill</CardTitle>
          <CardDescription>
            Seed default learning paths and levels, then backfill level assignments where possible.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={async () => {
                setLearningDataError(null);
                setIsRunningBootstrap(true);
                try {
                  await bootstrap({});
                } catch (error) {
                  setLearningDataError(
                    error instanceof Error ? error.message : "Bootstrap failed."
                  );
                } finally {
                  setIsRunningBootstrap(false);
                }
              }}
              disabled={isRunningBootstrap}
            >
              {isRunningBootstrap ? "Running..." : "Run Bootstrap + Backfill"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={async () => {
                setLearningDataError(null);
                setIsResettingLearningData(true);
                try {
                  await resetAllLearningData({});
                } catch (error) {
                  setLearningDataError(error instanceof Error ? error.message : "Reset failed.");
                } finally {
                  setIsResettingLearningData(false);
                }
              }}
              disabled={isResettingLearningData}
            >
              {isResettingLearningData ? "Resetting..." : "Reset All Learning Data"}
            </Button>
          </div>
          {learningDataError ? (
            <p className="text-sm text-red-600">{learningDataError}</p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Starter Content</CardTitle>
          <CardDescription>
            Seed published Math and Values starter topics, lessons, and puzzle sets.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            type="button"
            onClick={async () => {
              setSeedError(null);
              setIsSeeding(true);
              try {
                const result = await seedStarterContent({});
                setSeedSummary(result);
              } catch (error) {
                setSeedError(
                  error instanceof Error ? error.message : "Could not seed starter content."
                );
              } finally {
                setIsSeeding(false);
              }
            }}
            disabled={isSeeding}
          >
            {isSeeding ? "Seeding..." : "Seed Starter Content"}
          </Button>
          {seedError ? <p className="text-sm text-red-600">{seedError}</p> : null}
          {seedSummary ? (
            <p className="text-sm text-zinc-600">
              Seed complete: created {seedSummary.topicsCreated} topics,{" "}
              {seedSummary.lessonsCreated} lessons, {seedSummary.puzzleSetsCreated} puzzle sets,
              and {seedSummary.puzzlesCreated} puzzles. Reused {seedSummary.topicsReused} topics
              and skipped {seedSummary.lessonsSkipped} lessons plus{" "}
              {seedSummary.puzzleSetsSkipped} puzzle sets.
            </p>
          ) : null}
        </CardContent>
      </Card>

      {canResetTestData ? (
        <Card className="border-red-200 bg-red-50/40">
          <CardHeader>
            <CardTitle className="text-red-700">Danger Zone</CardTitle>
            <CardDescription className="text-red-700/90">
              Clear all topics, puzzle sets, puzzles, lessons, and student saved progress data for
              testing.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              type="button"
              variant="destructive"
              disabled={isResetting}
              onClick={() => {
                setResetError(null);
                setIsResetDialogOpen(true);
              }}
            >
              {isResetting ? "Resetting..." : "Reset Test Data"}
            </Button>
            {resetError ? <p className="text-sm text-red-700">{resetError}</p> : null}
            {resetSummary ? (
              <p className="text-sm text-red-700/90">
                Reset complete: {resetSummary.totalDeleted} records deleted (topics:{" "}
                {resetSummary.deleted.topics}, puzzle sets: {resetSummary.deleted.puzzleSets},
                puzzles: {resetSummary.deleted.puzzles}, lessons: {resetSummary.deleted.lessons},
                student profiles: {resetSummary.deleted.studentProfiles}, attempts:{" "}
                {resetSummary.deleted.attempts}, lesson attempts:{" "}
                {resetSummary.deleted.lessonAttempts}).
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <Card className="border-zinc-200 bg-zinc-50">
          <CardHeader>
            <CardTitle>Reset Unavailable</CardTitle>
            <CardDescription>{resetBlockedReason}</CardDescription>
          </CardHeader>
        </Card>
      )}

      {canResetTestData ? (
        <Dialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reset test data</DialogTitle>
              <DialogDescription>
                This deletes all content and student progress data. Accounts are not deleted. Type{" "}
                <code>RESET</code> to confirm.
              </DialogDescription>
            </DialogHeader>
            <Input
              value={resetConfirmText}
              onChange={(event) => setResetConfirmText(event.target.value)}
              placeholder="Type RESET"
              autoFocus
            />
            <DialogFooter showCloseButton>
              <Button
                type="button"
                variant="destructive"
                disabled={!isResetConfirmValid || isResetting}
                onClick={() => void onResetTestData()}
              >
                {isResetting ? "Resetting..." : "Confirm Reset"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </section>
  );
}
