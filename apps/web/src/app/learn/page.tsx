import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Shapes,
  Percent,
  Star,
  CheckCircle2,
  PlayCircle,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Navbar } from "@/components/navbar";

export const metadata = {
  title: "Start Learning — BrightSparks",
  description:
    "Begin your math learning journey with BrightSparks. Fun, interactive lessons for elementary students.",
};

export default function LearnPage() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900 font-sans">
      <Navbar />

      {/* Hero */}
      <section className="relative px-6 pt-32 pb-20 bg-white overflow-hidden">
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-80 h-80 bg-orange-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-20"></div>
          <div className="absolute bottom-0 right-10 w-80 h-80 bg-yellow-300 rounded-full mix-blend-multiply filter blur-[80px] opacity-20"></div>
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-orange-100 text-orange-700 font-bold text-sm border border-orange-200">
            <Star className="w-4 h-4 fill-orange-400 text-orange-400" />
            Ready to begin?
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            Start Your{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-red-600">
              Learning Journey
            </span>
          </h1>
          <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Choose a topic below and dive into interactive lessons designed to
            make math fun and easy for young learners.
          </p>
        </div>
      </section>

      {/* Learning Paths */}
      <section className="px-6 py-20 bg-slate-50">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold mb-12 text-center">
            Choose a Learning Path
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: <span className="text-3xl font-bold text-orange-500">+</span>,
                title: "Addition",
                desc: "Build confidence with adding numbers step by step.",
                color: "bg-orange-50 border-orange-100 hover:border-orange-300",
              },
              {
                icon: <span className="text-3xl font-bold text-red-500">−</span>,
                title: "Subtraction",
                desc: "Learn to subtract with fun visual exercises.",
                color: "bg-red-50 border-red-100 hover:border-red-300",
              },
              {
                icon: <span className="text-3xl font-bold text-green-500">×</span>,
                title: "Multiplication",
                desc: "Master times tables through guided practice.",
                color: "bg-green-50 border-green-100 hover:border-green-300",
              },
              {
                icon: <span className="text-3xl font-bold text-blue-500">÷</span>,
                title: "Division",
                desc: "Understand division with clear, simple examples.",
                color: "bg-blue-50 border-blue-100 hover:border-blue-300",
              },
            ].map((item, i) => (
              <div
                key={i}
                className={`rounded-2xl p-6 border shadow-sm ${item.color} transition-all hover:-translate-y-1 hover:shadow-md cursor-default`}
              >
                <div className="w-14 h-14 rounded-xl bg-white flex items-center justify-center mb-4 shadow-sm">
                  {item.icon}
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* More Topics */}
      <section className="px-6 py-20 bg-white">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-bold mb-4 text-center">
            Explore More Topics
          </h2>
          <p className="text-slate-600 text-center max-w-2xl mx-auto mb-12">
            Beyond the basics — discover advanced concepts designed for growing
            minds.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <Shapes className="w-7 h-7 text-purple-500" />,
                title: "Geometry",
                desc: "Shapes, angles, and spatial reasoning made simple.",
              },
              {
                icon: <Percent className="w-7 h-7 text-yellow-600" />,
                title: "Fractions",
                desc: "Learn parts of a whole with visual guides.",
              },
              {
                icon: <Calculator className="w-7 h-7 text-teal-500" />,
                title: "Word Problems",
                desc: "Apply math skills to real-life scenarios.",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="rounded-2xl p-8 border border-slate-100 bg-slate-50/50 shadow-sm hover:shadow-md transition-all hover:-translate-y-1 cursor-default"
              >
                <div className="w-14 h-14 rounded-xl bg-white flex items-center justify-center mb-4 border border-slate-100">
                  {item.icon}
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20 bg-gradient-to-br from-orange-400 to-red-500 text-white">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <PlayCircle className="w-12 h-12 mx-auto text-white/80" />
          <h2 className="text-3xl md:text-4xl font-bold">
            Ready to try a lesson?
          </h2>
          <p className="text-orange-100 text-lg max-w-xl mx-auto">
            Jump into an interactive lesson and see how BrightSparks makes math
            easy and enjoyable.
          </p>
          <Link href="/lessons">
            <Button
              size="lg"
              className="h-14 px-10 text-lg font-bold rounded-full bg-white text-orange-600 hover:bg-slate-50 shadow-lg mt-2"
            >
              Explore Lessons
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Simple footer */}
      <footer className="bg-white border-t border-slate-200 text-slate-500 py-8 px-6 text-center text-sm">
        <p>© 2026 BrightSparks. All rights reserved.</p>
      </footer>
    </main>
  );
}
