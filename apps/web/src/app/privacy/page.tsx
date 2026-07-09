import { Navbar } from "@/components/navbar";
import { ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Privacy Policy - BrightSparks",
  description:
    "BrightSparks privacy policy for parents and guardians. Learn how we protect children's data and support a safe learning experience.",
};

const sections = [
  {
    title: "1. Intended Audience",
    body:
      "BrightSparks is designed primarily for children under 13, with parent or guardian involvement. Parents and guardians should create or manage any account used for progress sync.",
  },
  {
    title: "2. Information We Collect",
    body:
      "We collect only what is needed to run the learning experience: a random guest device ID, optional learner nickname, character choice, selected learning path or grade level, lesson progress, puzzle attempts, rewards, app preferences, and parent-managed account email when a parent signs in. Children should not enter full names, phone numbers, school names, home addresses, or other sensitive personal details.",
  },
  {
    title: "3. Information We Do Not Collect",
    body:
      "The Android app does not request location, camera, microphone, contacts, Bluetooth, SMS, phone number, or advertising ID permissions. We do not sell personal data, serve ads, use interest-based advertising, or include social chat or user-to-user sharing features for children.",
  },
  {
    title: "4. How We Use Information",
    body:
      "We use information to load lessons, personalize the learner experience, save progress, sync progress across parent-managed accounts, maintain app security, troubleshoot the service, and respond to parent or guardian requests.",
  },
  {
    title: "5. Children's Privacy and Parental Consent",
    body:
      "BrightSparks is intended for child-directed educational use. A parent or guardian must approve account-based progress sync and may request access to, correction of, or deletion of a child's information at any time. The Android app does not allow children to create accounts directly inside the child gameplay experience.",
  },
  {
    title: "6. Cookies, Local Storage, and Tracking",
    body:
      "We use essential local storage and session technology to keep the app working, remember preferences, cache learning content, and save progress. The child-directed Android app does not include third-party advertising or analytics SDKs.",
  },
  {
    title: "7. Third-Party Services",
    body:
      "We use service providers only to operate BrightSparks, including app hosting, authentication, database storage, and media storage for educational content. These providers may process information on our behalf, but they are not allowed to use children's information for advertising or unrelated purposes.",
  },
  {
    title: "8. Data Security and Retention",
    body:
      "We use access controls, encryption in transit, and limited administrative access to protect stored data. We keep learner information only as long as needed to provide BrightSparks, meet legal duties, resolve safety or security issues, or process deletion requests.",
  },
  {
    title: "9. Parent and Guardian Rights",
    body:
      "Parents and guardians may review, update, export, or delete their child's BrightSparks account information by contacting hello@brightsparks.com. We may ask for limited information to confirm that you are authorized to act for the child.",
  },
  {
    title: "10. Changes to This Policy",
    body:
      "We may update this privacy policy when BrightSparks changes. Material changes will be reflected on this page with an updated date, and we will take additional notice steps when required by law or platform policy.",
  },
  {
    title: "11. Contact Us",
    body:
      "If you have questions about this privacy policy, child privacy, or our data practices, contact hello@brightsparks.com.",
  },
];

export default function PrivacyPage() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900 font-sans">
      <Navbar />

      <section className="px-6 pt-32 pb-12 bg-white border-b border-slate-100">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mx-auto">
            <ShieldCheck className="w-7 h-7 text-green-600" />
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">Privacy Policy</h1>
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
