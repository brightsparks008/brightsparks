export default function DocsMediaPage() {
  return (
    <div>
      <h1>Media & Videos</h1>
      <p>
        Media and videos are the shared asset library for lessons and puzzle sets.
        Keep assets lightweight, descriptive, and easy to reuse across levels.
      </p>

      <h2>Media Management</h2>
      <p>
        Images support recognition and confidence in the learner app. In the Media tab,
        you can:
      </p>
      <ul>
        <li><strong>Upload Images:</strong> Upload image files up to 1MB. Images are automatically resized and optimized for mobile before storage.</li>
        <li><strong>View Assets:</strong> Browse through all available icons, thumbnails, and puzzle imagery.</li>
        <li><strong>Copy Links:</strong> Grab file URLs when a field needs a direct asset reference.</li>
        <li><strong>Delete Images:</strong> Clean up unused files after confirming they are not used by active content.</li>
      </ul>

      <div className="not-prose my-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        <h4 className="mb-2 font-semibold">Image Upload Rules</h4>
        <ul className="list-disc space-y-1 pl-5">
          <li>Source image must be 1MB or less.</li>
          <li>Final stored image must also be 1MB or less.</li>
          <li>Transparent images stay PNG; opaque images are converted to JPEG for better compression.</li>
        </ul>
      </div>

      <h2>Videos Management</h2>
      <p>
        Video content can prepare learners before they enter a puzzle set. Keep videos
        focused and attach them only where they support the lesson goal.
      </p>

      <h3>How to Add a Video</h3>
      <ol>
        <li>Go to <strong>Videos</strong> in the sidebar.</li>
        <li>Click <strong>Add Video</strong>.</li>
        <li>Enter a clear title and accurate description.</li>
        <li>Upload a high-quality video file or provide an external video link if supported by your setup.</li>
        <li>Save the video.</li>
      </ol>

      <div className="not-prose my-6 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm leading-6 text-zinc-800">
        <h4 className="mb-2 font-semibold text-zinc-950">Attaching Videos</h4>
        <p>
          Once a video is added to the Video Library, you can select it from a dropdown 
          menu when editing a <strong>Lesson</strong>. A lesson can only have one main video.
        </p>
      </div>
    </div>
  );
}

