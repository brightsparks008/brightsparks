export default function DocsUsersPage() {
  return (
    <div>
      <h1>User Management</h1>
      <p>
        The Users section helps the team understand learner progress and manage
        operational access to the admin console.
      </p>

      <h2>Student Profiles</h2>
      <p>
        When you navigate to the <strong>Users</strong> tab in the main Admin sidebar, 
        you can review registered learner profiles. For each learner, check:
      </p>
      <ul>
        <li>Their display name and BrightSparks avatar.</li>
        <li>Their current level or grade calibration state.</li>
        <li>Their total earned stars and current login streak.</li>
        <li>Any progress signals available for recently played puzzle sets.</li>
      </ul>

      <h2>Progress Review</h2>
      <p>
        Use progress data as a support signal, not a judgment. Look for patterns:
        repeated retries, unfinished sets, or levels with low completion. These
        signals can help content teams improve pacing and puzzle clarity.
      </p>

      <h2>Administrator Access</h2>
      <p>
        Currently, admin access is managed securely through the Convex backend. 
        Only authorized emails can log into this web portal. If you need to grant 
        admin access to a new team member, contact your technical administrator 
        to add their email to the allowed list.
      </p>

      <div className="not-prose my-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        <h4 className="mb-2 font-semibold">Privacy Note</h4>
        <p>
          Student data should be handled carefully. Do not export or share personally 
          identifiable information unless necessary for operational purposes.
        </p>
      </div>
    </div>
  );
}
