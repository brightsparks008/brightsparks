import {
  ShieldCheck, LineChart, BookOpen, Users, Heart, CheckCircle2, ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Navbar } from "@/components/navbar";

export const metadata = {
  title: "For Parents & Teachers — BrightSparks",
  description: "Learn how BrightSparks supports your child's education with safe, guided math lessons and character-building activities.",
};

export default function ParentsPage() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900 font-sans">
      <Navbar />
      <section className="px-6 pt-32 pb-16 bg-white border-b border-slate-100">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-blue-100 text-blue-700 font-bold text-sm border border-blue-200">
            <Users className="w-4 h-4" /> Parents &amp; Teachers
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
            A <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Trusted Partner</span> in Learning
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            BrightSparks works alongside parents and teachers, reinforcing classroom lessons and building strong values at home.
          </p>
        </div>
      </section>

      <section className="px-6 py-20">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold mb-12 text-center">How BrightSparks Helps</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: <BookOpen className="w-6 h-6 text-orange-500" />, title: "Reinforces School Lessons", desc: "Lessons align with elementary curricula." },
              { icon: <ShieldCheck className="w-6 h-6 text-green-500" />, title: "Safe Environment", desc: "No ads, no social features, no distractions." },
              { icon: <Heart className="w-6 h-6 text-red-500" />, title: "Values Formation", desc: "Embeds respect, honesty, and kindness alongside math." },
              { icon: <LineChart className="w-6 h-6 text-blue-500" />, title: "Track Progress", desc: "Monitor learning, identify strengths and gaps." },
              { icon: <Users className="w-6 h-6 text-purple-500" />, title: "Independent Learning", desc: "Students build self-directed study habits." },
              { icon: <CheckCircle2 className="w-6 h-6 text-yellow-600" />, title: "Age-Appropriate", desc: "Designed for elementary-aged learners with gentle pacing." },
            ].map((item, i) => (
              <div key={i} className="rounded-2xl p-6 bg-white border border-slate-100 shadow-sm hover:shadow-md transition-all hover:-translate-y-1 cursor-default">
                <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center mb-4 border border-slate-100">{item.icon}</div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-20 bg-white">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold mb-12 text-center">Common Questions</h2>
          <div className="space-y-6">
            {[
              { q: "What age group is BrightSparks for?", a: "BrightSparks is designed for elementary students, typically ages 5 to 12." },
              { q: "Is BrightSparks free to use?", a: "We offer free lessons to get started. More content and features are available as we grow." },
              { q: "How does the values component work?", a: "Each lesson weaves moral lessons and character-building prompts into the math exercises." },
              { q: "Can I track my child's progress?", a: "Yes — BrightSparks provides progress tracking so parents and teachers can see strengths and areas for improvement." },
            ].map((item, i) => (
              <div key={i} className="rounded-2xl p-6 bg-slate-50 border border-slate-100">
                <h3 className="text-lg font-bold text-slate-900 mb-2">{item.q}</h3>
                <p className="text-slate-600 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-20 bg-gradient-to-br from-blue-800 to-indigo-900 text-white">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <h2 className="text-3xl md:text-4xl font-bold">Start your child&apos;s journey today</h2>
          <p className="text-blue-200 text-lg max-w-xl mx-auto">Explore lessons, track progress, and watch your child build confidence in math and values.</p>
          <Link href="/learn">
            <Button size="lg" className="h-14 px-10 text-lg font-bold rounded-full bg-white text-blue-900 hover:bg-slate-50 shadow-lg mt-2">
              Explore Lessons <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="bg-white border-t border-slate-200 text-slate-500 py-8 px-6 text-center text-sm">
        <p>© 2026 BrightSparks. All rights reserved.</p>
      </footer>
    </main>
  );
}
