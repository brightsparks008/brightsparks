import Link from "next/link";
import { ArrowLeft, Mail, ShieldX } from "lucide-react";
import { Navbar } from "@/components/navbar";

export const metadata = {
  title: "Delete Your BrightSparks Account",
  description:
    "Request deletion of your BrightSparks account and associated learning data.",
};

export default function DeleteAccountPage() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900 font-sans">
      <Navbar />

      <section className="px-6 pt-28 pb-16 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-4xl">
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-orange-600 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>

          <div className="max-w-2xl space-y-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100">
              <ShieldX className="h-7 w-7 text-red-600" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-slate-950">
              Delete your BrightSparks account
            </h1>
            <p className="text-lg leading-8 text-slate-600">
              Use this page to request deletion of your BrightSparks account and associated
              learning data. BrightSparks is published by Ricky Blazze Systems.
            </p>
          </div>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-4xl space-y-8">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <Mail className="mb-5 h-6 w-6 text-orange-600" />
            <h2 className="mb-3 text-xl font-semibold text-slate-950">How to request deletion</h2>
            <p className="leading-7 text-slate-600">
              Email{" "}
              <a className="font-medium text-orange-700 hover:text-orange-800" href="mailto:hello@brightsparks.com">
                hello@brightsparks.com
              </a>{" "}
              with the subject line <span className="font-medium">Delete my BrightSparks account</span>.
              Include the parent-managed email address used for the account and your relationship
              to the child. We may ask for limited information to confirm that you are authorized to
              make the request.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="mb-3 text-xl font-semibold text-slate-950">Data we delete</h2>
              <ul className="space-y-3 text-slate-600">
                <li>Account identity details, such as parent-managed email address.</li>
                <li>Learner profile details, such as nickname, character choice, and grade level.</li>
                <li>Guest device IDs connected to learner progress.</li>
                <li>Learning progress, lesson attempts, puzzle attempts, rewards, points, and streak data.</li>
                <li>App preferences connected to the account.</li>
              </ul>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="mb-3 text-xl font-semibold text-slate-950">Data we may keep</h2>
              <ul className="space-y-3 text-slate-600">
                <li>Security, fraud-prevention, or system logs for up to 30 days.</li>
                <li>Records we must keep to meet legal, tax, safety, or dispute-resolution duties.</li>
                <li>Aggregated or de-identified operational data that no longer identifies your account.</li>
              </ul>
            </section>
          </div>

          <section className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="mb-3 text-xl font-semibold text-slate-950">Timing</h2>
            <p className="leading-7 text-slate-600">
              We aim to process verified deletion requests within 30 days. When deletion is
              complete, the account can no longer be used and the associated learning data cannot
              be restored.
            </p>
          </section>
        </div>
      </section>
    </main>
  );
}
