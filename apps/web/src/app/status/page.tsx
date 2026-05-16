import { HealthStatus } from "@/components/health-status";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function StatusPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-slate-900 font-sans">
      <div className="w-full max-w-2xl bg-white p-10 rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-slate-900">System Status</h1>
          <p className="text-slate-500">BrightSparks Monorepo Backend Connection (Dev Only)</p>
        </div>
        
        <div className="w-full max-w-sm p-6 bg-slate-50 rounded-2xl shadow-inner border border-slate-200 flex justify-center">
          <HealthStatus />
        </div>
        
        <Link href="/" className="inline-flex items-center gap-2 text-orange-600 hover:text-orange-700 font-medium transition-colors mt-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
      </div>
    </main>
  );
}
