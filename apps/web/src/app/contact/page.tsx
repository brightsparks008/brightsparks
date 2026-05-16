import { Mail, MapPin, Phone, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Navbar } from "@/components/navbar";

export const metadata = {
  title: "Contact BrightSparks",
  description:
    "Contact BrightSparks for questions about math lessons, learner support, and parent or teacher guidance.",
};

export default function ContactPage() {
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
            <h1 className="text-4xl font-bold tracking-tight text-slate-950">Contact BrightSparks</h1>
            <p className="text-lg leading-8 text-slate-600">
              Send questions about lessons, learner support, parent guidance, or school use. We keep
              the page simple so families and teachers can find the right contact path quickly.
            </p>
          </div>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-3">
          <a
            href="mailto:hello@brightsparks.com"
            className="rounded-lg border border-slate-200 bg-white p-6 transition-colors hover:border-orange-300"
          >
            <Mail className="mb-5 h-6 w-6 text-orange-600" />
            <h2 className="mb-2 text-lg font-semibold text-slate-950">Email</h2>
            <p className="text-sm leading-6 text-slate-600">hello@brightsparks.com</p>
          </a>

          <a
            href="tel:+18001234567"
            className="rounded-lg border border-slate-200 bg-white p-6 transition-colors hover:border-orange-300"
          >
            <Phone className="mb-5 h-6 w-6 text-orange-600" />
            <h2 className="mb-2 text-lg font-semibold text-slate-950">Phone</h2>
            <p className="text-sm leading-6 text-slate-600">+1-800-123-4567</p>
          </a>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <MapPin className="mb-5 h-6 w-6 text-orange-600" />
            <h2 className="mb-2 text-lg font-semibold text-slate-950">Regions</h2>
            <p className="text-sm leading-6 text-slate-600">U.S. and Philippines</p>
          </div>
        </div>
      </section>
    </main>
  );
}
