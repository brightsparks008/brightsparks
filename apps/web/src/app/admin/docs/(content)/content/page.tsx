export default function DocsContentPage() {
  return (
    <div>
      <h1>Topics & Lessons</h1>
      <p>
        Topics and lessons hold curriculum context for BrightSparks. They help admins
        group learning material, attach videos, and explain why a puzzle set exists.
        In the mobile learner flow, children browse by level and puzzle set rather than
        choosing a topic first.
      </p>

      <h2>How Topics Fit</h2>
      <p>
        A topic represents a broad curriculum area, such as &quot;Basic Arithmetic&quot; or
        &quot;Values & Ethics&quot;. Treat topics as admin organization and metadata. They can
        support filtering, reporting, and fallback context, but they should not be the
        required learner navigation step for the Capacitor app.
      </p>

      <h3>Creating a Topic</h3>
      <ol>
        <li>Navigate to <strong>Topics</strong> in the main admin sidebar.</li>
        <li>Click <strong>Create Topic</strong>.</li>
        <li>Provide a title, subject, short description, and useful display metadata.</li>
        <li>Upload a thumbnail or select one from the Media Library.</li>
        <li>Save the topic, then connect lessons and puzzle sets where appropriate.</li>
      </ol>

      <h2>How Lessons Fit</h2>
      <p>
        A lesson is a focused teaching moment inside the curriculum, such as
        &quot;Addition up to 10&quot;. Lessons can provide instructional text, video, and
        context for the puzzle sets that follow.
      </p>
      
      <p>
        When preparing content for learners, make sure the related puzzle sets are
        assigned to the correct level and ordered clearly. Level assignment is what
        makes content easy to find from the active learner browse screen.
      </p>

      <div className="not-prose my-6 rounded-lg border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-950">
        <h4 className="mb-2 font-semibold">Content Readiness Check</h4>
        <ul className="list-disc space-y-1 pl-5">
          <li>Topic has a clear subject and admin-friendly title.</li>
          <li>Lesson explains the learning goal in plain language.</li>
          <li>Any linked video has been uploaded and checked before publishing.</li>
          <li>Related puzzle sets have level, subject, difficulty, puzzle type, and order.</li>
        </ul>
      </div>

      <h2>Video Guidance</h2>
      <div className="not-prose my-6 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm leading-6 text-zinc-800">
        <h4 className="mb-2 font-semibold text-zinc-950">Linking a Video</h4>
        <p>
          Add video content directly to a lesson when it helps learners understand
          the goal before they play. Upload the video first, then select it from the
          lesson editor.
        </p>
      </div>
    </div>
  );
}
