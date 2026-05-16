"use client";

import Link from "next/link";
import { api } from "@repo/convex/api";
import { useQuery } from "convex/react";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminDashboardShell } from "@/components/admin/admin-dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function AdminPageClient() {
  return (
    <AdminAuthGate>
      {({ adminEmail, onSignOut }) => (
        <AdminDashboardShell
          adminEmail={adminEmail}
          onSignOut={onSignOut}
          title="Operations Overview"
          subtitle="Manage learning paths, levels, topics, puzzle sets, and lessons."
        >
          <AdminDashboardContent />
        </AdminDashboardShell>
      )}
    </AdminAuthGate>
  );
}

function AdminDashboardContent() {
  const paths = useQuery(api.learningPaths.listLearningPaths, {});
  const levels = useQuery(api.levels.listLevels, {});
  const topics = useQuery(api.topics.listTopics, {});
  const puzzleSets = useQuery(api.puzzleSets.listPuzzleSets, {});
  const lessons = useQuery(api.lessons.listLessons, {});

  if (
    paths === undefined ||
    levels === undefined ||
    topics === undefined ||
    puzzleSets === undefined ||
    lessons === undefined
  ) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-xl border border-zinc-200 bg-white">
        <p className="text-sm text-zinc-600">Loading dashboard data...</p>
      </div>
    );
  }

  const publishedCount = puzzleSets.filter((set) => set.isPublished).length;
  const draftCount = puzzleSets.length - publishedCount;
  const activePathCount = paths.filter((path) => path.isActive).length;
  const levelsWithPlayableSets = new Set(puzzleSets.map((set) => set.levelId).filter(Boolean)).size;
  const levelCoverage = levels.length === 0 ? 0 : Math.round((levelsWithPlayableSets / levels.length) * 100);
  const averageSetsPerLevel = levels.length === 0 ? "0.0" : (puzzleSets.length / levels.length).toFixed(1);
  const mathTopicCount = topics.filter((topic) => topic.subject === "MATH").length;
  const valuesTopicCount = topics.filter((topic) => topic.subject === "VALUES").length;

  return (
    <section className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Learning Paths</CardDescription>
            <CardTitle className="text-3xl">{paths.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-zinc-600">{activePathCount} active paths</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Puzzle Sets</CardDescription>
            <CardTitle className="text-3xl">{puzzleSets.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-zinc-600">{averageSetsPerLevel} sets per level</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Publish Status</CardDescription>
            <CardTitle className="text-3xl">
              {publishedCount} / {draftCount}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-zinc-600">Published vs draft puzzle sets.</p>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Topics</CardDescription>
            <CardTitle className="text-3xl">{topics.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-zinc-600">
              {mathTopicCount} math, {valuesTopicCount} values
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Lessons</CardDescription>
            <CardTitle className="text-3xl">{lessons.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-zinc-600">Available across learning paths and levels</p>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common admin tasks for keeping the learner flow ready.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-3">
          <Link
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium hover:bg-zinc-50"
            href="/admin/learning-paths"
          >
            Open path map
          </Link>
          <Link
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium hover:bg-zinc-50"
            href="/admin/media"
          >
            Upload media
          </Link>
          <Link
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium hover:bg-zinc-50"
            href="/admin/docs"
          >
            Review docs
          </Link>
        </CardContent>
      </Card>
    </section>
  );
}
