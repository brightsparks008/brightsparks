import { Button } from "@/components/ui/button";
import {
  BookOpen,
  Calculator,
  Shapes,
  Percent,
  Clock,
  ArrowRight,
  Star,
} from "lucide-react";
import Link from "next/link";
import { Navbar } from "@/components/navbar";

export const metadata = {
  title: "Explore Lessons — BrightSparks",
  description:
    "Browse interactive math lessons covering basic operations, word problems, fractions, geometry, and more.",
};

const lessons = [
  {
    title: "Counting & Number Sense",
    desc: "Learn to count, compare, and understand numbers up to 1,000.",
    icon: <Calculator className="w-6 h-6 text-orange-500" />,
    level: "Beginner",
    duration: "10 min",
    color: "border-orange-200 bg-orange-50/50",
  },
  {
    title: "Addition Basics",
    desc: "Add single and double-digit numbers with visual aids.",
    icon: <span className="text-xl font-bold text-green-500">+</span>,
    level: "Beginner",
    duration: "12 min",
    color: "border-green-200 bg-green-50/50",
  },
  {
    title: "Subtraction Basics",
    desc: "Subtract numbers using number lines and grouping.",
    icon: <span className="text-xl font-bold text-red-500">−</span>,
    level: "Beginner",
    duration: "12 min",
    color: "border-red-200 bg-red-50/50",
  },
  {
    title: "Multiplication Tables",
    desc: "Master times tables from 1 to 12 with guided drills.",
    icon: <span className="text-xl font-bold text-purple-500">×</span>,
    level: "Intermediate",
    duration: "15 min",
    color: "border-purple-200 bg-purple-50/50",
  },
  {
    title: "Division Made Easy",
    desc: "Understand division through sharing and grouping concepts.",
    icon: <span className="text-xl font-bold text-blue-500">÷</span>,
    level: "Intermediate",
    duration: "15 min",
    color: "border-blue-200 bg-blue-50/50",
  },
  {
    title: "Introduction to Fractions",
    desc: "Learn what fractions are with pizza slices and pie charts.",
    icon: <Percent className="w-6 h-6 text-yellow-600" />,
    level: "Intermediate",
    duration: "14 min",
    color: "border-yellow-200 bg-yellow-50/50",
  },
  {
    title: "Basic Geometry",
    desc: "Identify shapes, measure angles, and explore patterns.",
    icon: <Shapes className="w-6 h-6 text-teal-500" />,
    level: "Intermediate",
    duration: "13 min",
    color: "border-teal-200 bg-teal-50/50",
  },
  {
    title: "Word Problems",
    desc: "Apply math to real-world scenarios with step-by-step guides.",
    icon: <BookOpen className="w-6 h-6 text-indigo-500" />,
    level: "Advanced",
    duration: "18 min",
    color: "border-indigo-200 bg-indigo-50/50",
  },
];

function LevelBadge({ level }: { level: string }) {
  const colors: Record<string, string> = {
    Beginner: "bg-green-100 text-green-700 border-green-200",
    Intermediate: "bg-yellow-100 text-yellow-700 border-yellow-200",
    Advanced: "bg-red-100 text-red-700 border-red-200",
  };
  return (
    <span
      className={`text-xs font-bold px-3 py-1 rounded-full border ${colors[level] ?? ""}`}
    >
      {level}
    </span>
  );
}

export default function LessonsPage() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900 font-sans">
      <Navbar />

      {/* Header */}
      <section className="px-6 pt-32 pb-16 bg-white border-b border-slate-100">
        <div className="max-w-5xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-orange-100 text-orange-700 font-bold text-sm border border-orange-200">
            <BookOpen className="w-4 h-4" />
            Lesson Library
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
            Explore{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-red-600">
              Lessons
            </span>
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Browse our growing collection of interactive math lessons. Each
            lesson is designed to be fun, visual, and easy to follow.
          </p>
        </div>
      </section>

      {/* Lessons Grid */}
      <section className="px-6 py-16">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {lessons.map((lesson, i) => (
              <div
                key={i}
                className={`rounded-2xl p-6 border ${lesson.color} shadow-sm hover:shadow-md transition-all hover:-translate-y-1 cursor-default`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center border border-slate-100 shadow-sm">
                    {lesson.icon}
                  </div>
                  <LevelBadge level={lesson.level} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  {lesson.title}
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed mb-4">
                  {lesson.desc}
                </p>
                <div className="flex items-center gap-4 text-xs text-slate-500 font-medium">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {lesson.duration}
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                    Interactive
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-16 bg-white border-t border-slate-100">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <h2 className="text-3xl font-bold">Want to start from the beginning?</h2>
          <p className="text-slate-600 text-lg">
            Our guided learning path takes you from counting to advanced
            concepts step by step.
          </p>
          <Link href="/learn">
            <Button
              size="lg"
              className="h-14 px-10 text-lg font-bold rounded-full bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/20 mt-2"
            >
              Start Learning Path
              <ArrowRight className="ml-2 w-5 h-5" />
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
