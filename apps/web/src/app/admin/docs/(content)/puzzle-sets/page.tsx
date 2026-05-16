export default function DocsPuzzleSetsPage() {
  return (
    <div>
      <h1>Puzzle Sets</h1>
      <p>
        Puzzle sets are the playable content learners choose after selecting a level.
        A strong set is easy to scan, has a clear challenge type, and contains enough
        complete puzzles to feel satisfying in a short mobile session.
      </p>

      <h2>Required Fields</h2>
      <p>
        Before publishing, confirm each puzzle set has the fields the learner app
        needs for level-first browsing and play:
      </p>
      <ul>
        <li><strong>Level:</strong> Places the set in the learner browse screen.</li>
        <li><strong>Subject:</strong> Helps students and admins understand the learning area.</li>
        <li><strong>Difficulty:</strong> Sets learner expectations before play.</li>
        <li><strong>Puzzle type:</strong> Shows what kind of interaction the set uses.</li>
        <li><strong>Set order:</strong> Keeps content deterministic inside a level.</li>
        <li><strong>Puzzle count:</strong> Helps admins spot incomplete or empty sets.</li>
      </ul>

      <h2>Creating a Puzzle Set</h2>
      <ol>
        <li>Navigate to <strong>Puzzle Sets</strong> and click <strong>Create Set</strong>.</li>
        <li>Select the <strong>level</strong> where learners should find the set.</li>
        <li>Add a short title and description that make the challenge clear.</li>
        <li>Choose subject, difficulty, puzzle type, and set order.</li>
        <li>Keep the set as a draft until its puzzles and answers are reviewed.</li>
      </ol>

      <h2>Adding Individual Puzzles</h2>
      <p>
        Once the Set is created, you can add <strong>Puzzles</strong> to it from the 
        Set Detail Page. A single puzzle usually consists of:
      </p>
      <ul>
        <li><strong>Question Text:</strong> What you are asking the student.</li>
        <li><strong>Puzzle Type:</strong> Typically Multiple Choice or True/False.</li>
        <li><strong>Image Prompt (Optional):</strong> A visual aid for the question.</li>
        <li><strong>Answers:</strong> The possible options the student can tap. Be sure to mark one as correct.</li>
      </ul>

      <div className="not-prose my-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-950">
        <h4 className="mb-2 font-semibold">Publishing Workflow</h4>
        <p>
          When you first create a Puzzle Set, it is saved as a <strong>Draft</strong>. 
          Learners cannot see drafts. Add all puzzles, check correct answers, verify
          the level order, then mark the set as <strong>Published</strong>.
        </p>
      </div>

      <h2>Quality Checklist</h2>
      <ul>
        <li>The set appears in the intended level.</li>
        <li>The title and difficulty match the actual challenge.</li>
        <li>Every puzzle has one correct answer.</li>
        <li>Images are useful on small screens and are not required to understand text-only content.</li>
        <li>Published sets do not depend on draft media or unfinished lessons.</li>
      </ul>
    </div>
  );
}
