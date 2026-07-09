import { Navbar } from "@/components/navbar";
import { BookOpen } from "lucide-react";

export const metadata = {
  title: "Terms of Service - BrightSparks",
  description: "BrightSparks terms of service. Rules and guidelines for using our educational platform.",
};

const sections = [
  {
    title: "1. Acceptance of Terms",
    body:
      "By accessing and using BrightSparks, you agree to these Terms of Service. If you are a parent or guardian, you agree on behalf of your child. If you do not agree, please do not use the platform.",
  },
  {
    title: "2. Description of Service",
    body:
      "BrightSparks is an educational platform providing interactive math lessons and values-based learning activities for elementary-aged students. The service is provided on an as-is basis.",
  },
  {
    title: "3. Parent-Managed Accounts",
    body:
      "Some features may require a parent-managed account. Parents or guardians are responsible for creating accounts on behalf of children under 13, keeping credentials confidential, and supervising account-based progress sync.",
  },
  {
    title: "4. Acceptable Use",
    body:
      "You agree to use BrightSparks only for its intended educational purpose. You may not misuse, reverse-engineer, or attempt to disrupt the platform. Content may not be copied or redistributed without permission.",
  },
  {
    title: "5. Intellectual Property",
    body:
      "All content on BrightSparks, including lessons, illustrations, and code, is the property of BrightSparks or its licensors. You may not reproduce, distribute, or create derivative works without explicit written permission.",
  },
  {
    title: "6. Disclaimer of Warranties",
    body:
      "BrightSparks is provided \"as is\" without warranties of any kind. We do not guarantee uninterrupted access or error-free operation. Educational content is supplementary and does not replace formal schooling.",
  },
  {
    title: "7. Limitation of Liability",
    body:
      "BrightSparks shall not be liable for any indirect, incidental, or consequential damages arising from the use of or inability to use the service.",
  },
  {
    title: "8. Modifications",
    body:
      "We reserve the right to modify these terms at any time. Changes will be posted on this page. Continued use after modifications constitutes acceptance of the updated terms.",
  },
  {
    title: "9. Contact",
    body: "For questions about these terms, contact hello@brightsparks.com.",
  },
];

export default function TermsPage() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900 font-sans">
      <Navbar />

      <section className="px-6 pt-32 pb-12 bg-white border-b border-slate-100">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto">
            <BookOpen className="w-7 h-7 text-orange-600" />
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">Terms of Service</h1>
          <p className="text-slate-500 text-sm">Last updated: July 2026</p>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="max-w-3xl mx-auto space-y-10">
          {sections.map((section) => (
            <div key={section.title}>
              <h2 className="text-xl font-bold text-slate-900 mb-3">{section.title}</h2>
              <p className="text-slate-600 leading-relaxed">{section.body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-white border-t border-slate-200 text-slate-500 py-8 px-6 text-center text-sm">
        <p>(c) 2026 BrightSparks. All rights reserved.</p>
      </footer>
    </main>
  );
}
