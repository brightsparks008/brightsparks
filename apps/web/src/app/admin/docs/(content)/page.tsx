export default function DocsOverviewPage() {
  return (
    <div>
      <h1>BrightSparks Admin Guide</h1>
      <p>
        Use this console to keep the BrightSparks learner experience ready for the
        mobile app. The main publishing flow is level-first: create and organize
        learning paths, levels, lessons, media, and puzzle sets so learners can move
        from level selection straight into playable puzzle sets.
      </p>

      <div className="not-prose my-6 grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Step 1</p>
          <h3 className="mt-1 font-semibold text-zinc-950">Structure</h3>
          <p className="mt-2 text-sm leading-6 text-zinc-700">
            Confirm paths, levels, topics, and lessons are in place before building sets.
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Step 2</p>
          <h3 className="mt-1 font-semibold text-zinc-950">Build</h3>
          <p className="mt-2 text-sm leading-6 text-zinc-700">
            Add puzzle sets with clear subject, difficulty, puzzle type, order, and answers.
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Step 3</p>
          <h3 className="mt-1 font-semibold text-zinc-950">Publish</h3>
          <p className="mt-2 text-sm leading-6 text-zinc-700">
            Review drafts, test the play flow, then publish only sets that are ready for learners.
          </p>
        </div>
      </div>

      <h2>Quick Start</h2>
      <p>
        These are the sections most teams use each week:
      </p>
      <ul>
        <li>
          <strong>Topics & Lessons:</strong> Maintain curriculum metadata and lesson context.
          Topics help organize content, while the mobile learner flow remains level-first.
        </li>
        <li>
          <strong>Puzzle Sets:</strong> Build the interactive challenges students play. Every set
          should have a level, subject, difficulty, puzzle type, display order, and puzzle count.
        </li>
        <li>
          <strong>Media & Videos:</strong> Manage images, thumbnails, and video assets used by
          lessons and puzzles.
        </li>
        <li>
          <strong>Users:</strong> Review learner progress signals and manage operational access.
        </li>
      </ul>

      <h2>Operating Principles</h2>
      <div className="not-prose my-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-950">
        <h4 className="mb-2 font-semibold">Draft vs. Published Content</h4>
        <p>
          Keep new puzzle sets as <strong>Draft</strong> while they are being assembled.
          Publish after the set has enough puzzles, a verified correct answer for each puzzle,
          and a clear place in the level order. Only published sets appear in the learner app.
        </p>
      </div>

      <p>
        Use the navigation to jump into focused guidance for users, curriculum structure,
        puzzle sets, and media.
      </p>
    </div>
  );
}
