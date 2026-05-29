import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  BookOpen,
  Gamepad2,
  Users,
  CheckCircle2,
  Brain,
  Star,
  Heart,
  ShieldCheck,
  Target,
  LineChart,
  Calculator,
  Shapes,
  Percent,
  PlayCircle
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { Navbar } from "@/components/navbar";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50 overflow-hidden text-slate-900 font-sans">
      <Navbar />

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-stone-200 bg-[#fffaf3] px-4 py-16 sm:px-6 lg:py-20">
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          {/* LEFT: Text Content */}
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            {/* NEW LOGO ELEMENT */}
            <Image
              src="/logo.png"
              alt="BrightSparks Logo"
              width={260}
              height={104}
              priority
              className="mb-7 object-contain"
            />

            <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-orange-800">
              <Star className="h-4 w-4 fill-orange-500 text-orange-500" />
              <span>Learning Math, Building Values - One Step at a Time</span>
            </div>

            <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight text-stone-950 sm:text-5xl lg:text-6xl">
              A{" "}
              <span className="text-orange-600">
                fun & safe
              </span>{" "}
              space <br className="hidden md:block" />
              for young minds.
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-stone-700">
              Designed to help elementary students solve Math problems while developing good values,
              character, and life skills.
            </p>

            <div className="mt-9 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
              <a
                href="https://play.brightsparks.fun"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto"
              >
                <Button
                  size="lg"
                  className="h-12 w-full rounded-lg bg-orange-600 px-6 text-base font-semibold text-white shadow-sm hover:bg-orange-700 sm:w-auto"
                >
                  <Gamepad2 className="h-5 w-5" />
                  Play Now
                </Button>
              </a>
              <Link href="/learn" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 w-full rounded-lg border-stone-300 bg-white px-6 text-base font-semibold text-stone-900 hover:bg-stone-50 sm:w-auto"
                >
                  Start Learning
                </Button>
              </Link>
              <Link href="/lessons" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-12 w-full rounded-lg border-stone-300 bg-white px-6 text-base font-semibold text-stone-900 hover:bg-stone-50 sm:w-auto"
                >
                  <BookOpen className="h-5 w-5 text-orange-600" />
                  Explore Lessons
                </Button>
              </Link>
            </div>
          </div>

          {/* RIGHT: Phone Mockup Video */}
          <div className="flex w-full justify-center lg:justify-end">
            <div className="relative h-[560px] w-[280px] shrink-0 overflow-hidden rounded-[2rem] border-[8px] border-stone-950 bg-black shadow-[0_16px_40px_rgba(28,25,23,0.18)] sm:h-[620px] sm:w-[310px]">
              {/* Phone Notch */}
              <div className="absolute inset-x-0 top-0 z-20 mx-auto h-5 w-28 rounded-b-2xl bg-stone-950"></div>

              {/* Volume Buttons / Power Button decor */}
              <div className="absolute -left-[8px] top-24 z-0 h-12 w-1.5 rounded-l-md bg-stone-800"></div>
              <div className="absolute -left-[8px] top-40 z-0 h-16 w-1.5 rounded-l-md bg-stone-800"></div>
              <div className="absolute -right-[8px] top-32 z-0 h-20 w-1.5 rounded-r-md bg-stone-800"></div>

              <video autoPlay loop muted playsInline className="z-10 h-full w-full object-cover">
                <source src="/super bright.mp4" type="video/mp4" />
              </video>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ABOUT US SECTION */}
      <section className="py-24 px-6 bg-white relative">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-8">
            <div className="inline-flex items-center gap-2 text-orange-600 font-bold uppercase tracking-wider text-sm">
              <div className="w-8 h-[2px] bg-orange-600"></div>
              Who We Are
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 leading-tight">
              More than just numbers.
            </h2>
            <p className="text-lg text-slate-600 leading-relaxed">
              We are an educational platform created to support elementary learners in mastering
              Math concepts while nurturing positive values such as honesty, responsibility,
              respect, and kindness.
            </p>
            <p className="text-lg text-slate-600 leading-relaxed font-medium">
              We believe that true learning goes beyond numbers—it shapes character, confidence, and
              critical thinking.
            </p>
          </div>

          <div className="bg-orange-50 rounded-[3rem] p-10 md:p-14 relative overflow-hidden border border-orange-100 shadow-2xl shadow-orange-100/50">
            <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-200/50 rounded-bl-full"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-red-200/50 rounded-tr-full"></div>

            <div className="relative z-10 space-y-6">
              <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-8">
                <Target className="w-8 h-8 text-orange-500" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">Our Mission</h3>
              <p className="text-slate-600 text-lg mb-6">To help young learners:</p>
              <ul className="space-y-4">
                {[
                  "Understand Math easily and confidently",
                  "Apply values in real-life situations",
                  "Enjoy learning through guided practice and activities"
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-4 text-slate-700">
                    <CheckCircle2 className="w-6 h-6 text-green-500 shrink-0 mt-0.5" />
                    <span className="text-lg">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 3. MATH LEARNING SECTION */}
      <section className="py-24 px-6 bg-slate-50">
        <div className="max-w-6xl mx-auto text-center space-y-4 mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-slate-900">Make Math Fun & Easy</h2>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Interactive lessons designed to build confidence and mastery.
          </p>
        </div>

        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
          <div className="space-y-8 bg-white p-10 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100">
            <h3 className="text-2xl font-bold flex items-center gap-3">
              <Calculator className="w-8 h-8 text-orange-500" />
              What Students Will Learn
            </h3>
            <ul className="space-y-6">
              <li className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-orange-50 flex items-center justify-center shrink-0">
                  <span className="text-2xl font-bold text-orange-500">+</span>
                </div>
                <div>
                  <h4 className="font-bold text-lg text-slate-900">Basic Operations</h4>
                  <p className="text-slate-600">
                    Addition, Subtraction, Multiplication, and Division
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                  <span className="text-xl font-bold text-red-500">?</span>
                </div>
                <div>
                  <h4 className="font-bold text-lg text-slate-900">Word Problems</h4>
                  <p className="text-slate-600">With step-by-step solutions to build logic</p>
                </div>
              </li>
              <li className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center shrink-0">
                  <Shapes className="w-6 h-6 text-green-500" />
                </div>
                <div>
                  <h4 className="font-bold text-lg text-slate-900">Advanced Concepts</h4>
                  <p className="text-slate-600">Fractions, Measurements, and Basic Geometry</p>
                </div>
              </li>
              <li className="flex gap-4">
                <div className="w-12 h-12 rounded-full bg-yellow-50 flex items-center justify-center shrink-0">
                  <Percent className="w-6 h-6 text-yellow-500" />
                </div>
                <div>
                  <h4 className="font-bold text-lg text-slate-900">Interactive Practice</h4>
                  <p className="text-slate-600">Practice quizzes and interactive exercises</p>
                </div>
              </li>
            </ul>
          </div>

          <div className="space-y-8 bg-gradient-to-br from-orange-400 to-red-500 p-10 rounded-[2.5rem] shadow-xl text-white">
            <h3 className="text-2xl font-bold flex items-center gap-3">
              <Brain className="w-8 h-8 text-orange-100" />
              How We Teach Math
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
              {[
                {
                  title: "Simple explanations",
                  desc: "Break down complex topics into bite-sized concepts."
                },
                {
                  title: "Visual examples",
                  desc: "See the math in action with colorful illustrations."
                },
                {
                  title: "Step-by-step",
                  desc: "Guided problem solving to build confidence slowly."
                },
                {
                  title: "Age-appropriate",
                  desc: "Challenges that scale perfectly with their level."
                }
              ].map((item, i) => (
                <div
                  key={i}
                  className="bg-white/10 rounded-2xl p-6 backdrop-blur-sm border border-white/20 hover:bg-white/20 transition-colors"
                >
                  <h4 className="font-bold text-lg mb-2">{item.title}</h4>
                  <p className="text-red-50 text-sm">{item.desc}</p>
                </div>
              ))}
            </div>
            <div className="pt-6">
              <Link href="/lessons">
                <Button
                  size="lg"
                  className="w-full h-14 bg-white text-orange-600 hover:bg-slate-50 rounded-full font-bold text-lg"
                >
                  Try a Sample Lesson
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4. VALUES EDUCATION SECTION */}
      <section className="py-24 px-6 bg-yellow-50 overflow-hidden relative">
        {/* Decorative background elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-400 opacity-20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-yellow-400 opacity-20 rounded-full blur-3xl"></div>

        <div className="max-w-6xl mx-auto">
          <div className="text-center space-y-4 mb-16 relative z-10">
            <div className="w-16 h-16 bg-yellow-400 text-white rounded-2xl flex items-center justify-center mx-auto mb-6 transform rotate-3 shadow-md shadow-yellow-200">
              <Heart className="w-8 h-8 animate-pulse text-yellow-900" />
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900">Values Education</h2>
            <p className="text-xl text-slate-700 max-w-2xl mx-auto">
              Building strong character alongside strong minds.
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-12 items-center">
            <div className="w-full lg:w-1/2">
              <h3 className="text-2xl font-bold mb-8 text-slate-900 border-b-2 border-yellow-300 inline-block pb-2">
                Values We Focus On
              </h3>
              <div className="flex flex-wrap gap-4">
                {[
                  "Respect",
                  "Honesty",
                  "Responsibility",
                  "Kindness",
                  "Cooperation",
                  "Perseverance"
                ].map((val, i) => (
                  <div
                    key={i}
                    className="px-6 py-3 bg-white rounded-full shadow-md font-bold text-lg text-slate-700 border border-yellow-200 hover:border-yellow-500 hover:shadow-lg transition-all hover:-translate-y-1 cursor-default"
                  >
                    {val}
                  </div>
                ))}
              </div>
            </div>

            <div className="w-full lg:w-1/2 bg-white rounded-[2.5rem] p-8 md:p-10 shadow-xl border border-yellow-200">
              <h3 className="text-2xl font-bold mb-6 text-slate-900">
                Learning Activities Include
              </h3>
              <ul className="space-y-6">
                {[
                  {
                    title: "Short stories with moral lessons",
                    icon: <BookOpen className="w-5 h-5 text-orange-500" />
                  },
                  {
                    title: "Real-life scenarios and reflections",
                    icon: <Users className="w-5 h-5 text-blue-500" />
                  },
                  {
                    title: "Guided questions to encourage critical thinking",
                    icon: <Brain className="w-5 h-5 text-red-500" />
                  },
                  {
                    title: "Fun activities that connect values to daily life",
                    icon: <PlayCircle className="w-5 h-5 text-green-500" />
                  }
                ].map((item, i) => (
                  <li
                    key={i}
                    className="flex gap-4 p-4 rounded-2xl bg-yellow-50/50 hover:bg-yellow-100 transition-colors border border-yellow-100"
                  >
                    <div className="mt-0.5 shrink-0 bg-white p-2 border border-yellow-200 shadow-sm rounded-lg">
                      {item.icon}
                    </div>
                    <span className="text-lg font-medium text-slate-700">{item.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 5. WHY CHOOSE US & PARENTS SECTION */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16">
          {/* Why Choose Us */}
          <div className="space-y-8">
            <h2 className="text-4xl font-bold text-slate-900">Why Choose Us?</h2>
            <div className="grid grid-cols-1 gap-4">
              {[
                "Kid-friendly lessons",
                "Easy-to-understand explanations",
                "Safe and supportive learning environment",
                "Designed for elementary students",
                "Supports both academic & character development"
              ].map((item, i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 p-5 rounded-2xl bg-orange-50/50 border border-orange-100 shadow-sm"
                >
                  <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center shrink-0 shadow-sm shadow-orange-500/50">
                    <CheckCircle2 className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-lg font-medium text-slate-800">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* For Parents & Teachers */}
          <div className="space-y-8 bg-blue-900 text-white rounded-[2.5rem] p-10 md:p-12 shadow-2xl relative overflow-hidden">
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-orange-500 opacity-20 rounded-full blur-3xl"></div>

            <h2 className="text-4xl font-bold relative z-10 text-white">For Parents & Teachers</h2>

            <div className="space-y-8 relative z-10">
              <div>
                <h3 className="text-xl font-bold flex items-center gap-2 mb-4 text-yellow-300">
                  <ShieldCheck className="w-6 h-6" /> How This Platform Helps
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    "Reinforces school lessons",
                    "Encourages independent learning",
                    "Builds good study habits",
                    "Supports values formation"
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-2 text-blue-100">
                      <div className="w-1.5 h-1.5 rounded-full bg-yellow-400"></div>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="h-px w-full bg-blue-800"></div>

              <div>
                <h3 className="text-xl font-bold flex items-center gap-2 mb-4 text-yellow-300">
                  <LineChart className="w-6 h-6" /> Progress Monitoring
                </h3>
                <ul className="space-y-3">
                  {[
                    "Track student learning progress in real-time",
                    "Identify strengths and areas for improvement",
                    "Encourage consistent practice and streak rewards"
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-blue-100">
                      <CheckCircle2 className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* <Button size="lg" className="w-full bg-orange-500 hover:bg-orange-400 text-white font-bold h-14 rounded-full mt-4 border-b-4 border-orange-700 hover:border-orange-600 transition-all active:border-b-0 active:translate-y-1">
                Create Parent/Teacher Account
              </Button> */}
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-white border-t-8 border-orange-500 text-slate-600 py-16 px-6 relative z-10 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.05)]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 border-b border-slate-200 pb-12 mb-8">
          <div className="col-span-1 lg:col-span-2 space-y-6">
            <Image
              src="/logo.png"
              alt="BrightSparks Logo"
              width={220}
              height={65}
              className="object-contain mix-blend-multiply drop-shadow-sm"
              quality={100}
            />
            <p className="text-slate-500 max-w-sm text-lg leading-relaxed">
              Empowering Young Minds Through Learning and Values.
            </p>
          </div>

          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-900">Contact Us</h3>
            <ul className="space-y-4 text-slate-500">
              <li>
                Have questions or suggestions?
                <br />
                We’d love to hear from you!
              </li>
              <li className="flex gap-2">
                <span>📧</span>{" "}
                <a
                  href="mailto:hello@brightsparks.com"
                  className="hover:text-orange-600 transition-colors"
                >
                  hello@brightsparks.com
                </a>
              </li>
              <li className="flex gap-2">
                <span>📞</span>{" "}
                <a href="tel:+18001234567" className="hover:text-orange-600 transition-colors">
                  +1-800-123-4567
                </a>
              </li>
              <li className="flex gap-2 text-slate-500">
                <span>📍</span> U.S and Philippines
              </li>
            </ul>
          </div>

          <div className="space-y-6">
            <h3 className="text-lg font-bold text-slate-900">Quick Links</h3>
            <ul className="space-y-3">
              {[
                { label: "Start Learning", href: "/learn" },
                { label: "Explore Lessons", href: "/lessons" },
                { label: "Parents & Teachers", href: "/parents" },
                { label: "Contact", href: "/contact" },
                { label: "Privacy Policy", href: "/privacy" },
                { label: "Delete Account", href: "/delete-account" },
                { label: "Terms of Service", href: "/terms" },
              ].map((link, i) => (
                <li key={i}>
                  <Link
                    href={link.href}
                    className="text-slate-500 hover:text-orange-600 transition-colors flex items-center gap-2"
                  >
                    <div className="w-1.5 h-1.5 bg-orange-400 rounded-full"></div>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between text-slate-400 text-sm">
          <p>© 2026 BrightSparks. All rights reserved.</p>
          <div className="flex gap-6 mt-4 md:mt-0 font-medium">
            <Link href="/contact" className="hover:text-orange-600 transition-colors">
              Contact
            </Link>
            <Link href="/status" className="hover:text-orange-600 transition-colors">
              Status
            </Link>
            <Link href="/privacy" className="hover:text-orange-600 transition-colors">
              Privacy
            </Link>
            <Link href="/delete-account" className="hover:text-orange-600 transition-colors">
              Delete Account
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
