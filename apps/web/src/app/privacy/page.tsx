import { Navbar } from "@/components/navbar";
import { ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Privacy Policy — BrightSparks",
  description: "BrightSparks privacy policy. Learn how we protect your child's data and ensure a safe learning experience.",
};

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
          <p className="text-slate-500 text-sm">Last updated: April 2026</p>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="max-w-3xl mx-auto space-y-10">
          {[
            { title: "1. Information We Collect", body: "We collect minimal information necessary to provide the learning experience. This may include a display name, grade level, and learning progress data. We do not collect sensitive personal information from children." },
            { title: "2. How We Use Information", body: "Information collected is used solely to personalize the learning experience, track progress, and improve our educational content. We never sell personal data to third parties." },
            { title: "3. Children's Privacy (COPPA)", body: "BrightSparks is designed for children under 13. We comply with the Children's Online Privacy Protection Act (COPPA). Parental consent is required before any personal information is collected from a child." },
            { title: "4. Data Security", body: "We use industry-standard security measures to protect all stored data, including encryption in transit and at rest. Access to personal information is limited to authorized personnel only." },
            { title: "5. Cookies and Tracking", body: "We use essential cookies only to maintain user sessions. We do not use advertising cookies or third-party tracking scripts. Analytics data is collected anonymously." },
            { title: "6. Third-Party Services", body: "We may use third-party services for hosting and analytics. These services are vetted to ensure they meet our privacy standards and comply with child privacy regulations." },
            { title: "7. Parent and Guardian Rights", body: "Parents and guardians have the right to review, update, or delete their child's personal information at any time by contacting us at hello@brightsparks.com." },
            { title: "8. Changes to This Policy", body: "We may update this privacy policy from time to time. Changes will be posted on this page with an updated revision date. Continued use of the platform constitutes acceptance of the updated policy." },
            { title: "9. Contact Us", body: "If you have questions about this privacy policy or our data practices, please contact us at hello@brightsparks.com." },
          ].map((section, i) => (
            <div key={i}>
              <h2 className="text-xl font-bold text-slate-900 mb-3">{section.title}</h2>
              <p className="text-slate-600 leading-relaxed">{section.body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="bg-white border-t border-slate-200 text-slate-500 py-8 px-6 text-center text-sm">
        <p>© 2026 BrightSparks. All rights reserved.</p>
      </footer>
    </main>
  );
}
