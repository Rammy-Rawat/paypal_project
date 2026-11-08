import { Shield, Database, Sparkles, CheckCircle2, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { isPayPalSandboxConfigured } from "@/lib/paypal/server";
import { ReminderSettings } from "@/components/reminders/ReminderSettings";
import { SupabaseAuthPanel } from "@/components/auth/SupabaseAuthPanel";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading settings…</div>}>
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const supabaseServer = await createSupabaseServerClient();
  const { data: authData } = supabaseServer ? await supabaseServer.auth.getUser() : { data: { user: null } };
  const currentEmail = authData.user?.email ?? null;
  const { data: profileData } = supabaseServer && authData.user
    ? await supabaseServer.from("profiles").select("role").eq("id", authData.user.id).maybeSingle()
    : { data: null };
  const reminderRole = profileData?.role === "client" ? "client" : "seller";
  const reminderAccountKey = authData.user?.id ?? "demo";
  const hasPayPalWebhook = Boolean(process.env.PAYPAL_WEBHOOK_ID?.trim());
  const hasPayPalConfigured = isPayPalSandboxConfigured();
  const hasPaymentPersistence = isSupabaseAdminConfigured();
  const hasGeminiKey = Boolean(
    process.env.GEMINI_API_KEY &&
    process.env.GEMINI_API_KEY !== "your-gemini-api-key"
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Settings &amp; Integrations Health
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review configured credentials and the setup state of connected services.
          </p>
        </div>
        <Link href="/" className="text-xs text-slate-500 hover:text-slate-200">
          &larr; Back to Overview
        </Link>
      </div>

      <ReminderSettings initialRole={reminderRole} accountKey={reminderAccountKey} roleLocked={Boolean(authData.user)} />
      <SupabaseAuthPanel configured={isSupabaseConfigured} initialEmail={currentEmail} />

      {/* Integration Status Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <h2 className="text-sm font-semibold text-slate-900">Core System Credentials</h2>
        
        <div className="space-y-4">
          {/* Item 1: PayPal Developer Sandbox */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-semibold text-slate-900">PayPal Developer Sandbox</h3>
                  <span className="text-[10px] bg-sky-50 text-sky-700 border border-sky-200 px-1.5 py-0.2 rounded font-mono font-bold">
                    Mandatory
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Server-side Orders v2 checkout, capture, and verified event persistence
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {hasPayPalConfigured ? (
                <span className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Credentials present
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-xs text-amber-700 font-medium bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded">
                  <AlertTriangle className="w-3.5 h-3.5" /> Add Sandbox credentials
                </span>
              )}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-slate-800">PayPal webhook registration</h3>
                <p className="mt-1 text-[11px] text-slate-500">Endpoint: /api/paypal/webhook</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${hasPayPalWebhook ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{hasPayPalWebhook ? "Webhook ID configured" : "Webhook ID pending"}</span>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-slate-600">Set PAYPAL_WEBHOOK_ID in .env.local using the registered app webhook ID (not the Webhooks Simulator mock ID). Use a public HTTPS URL (for local testing, expose localhost with a secure tunnel). Verified webhook events are stored in the Supabase event ledger when the service-role key is configured. Simulator mock events cannot pass PayPal postback signature verification; test with a real Sandbox checkout.</p>
          </div>

          {/* Item 2: Supabase Database */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-semibold text-slate-900">Supabase PostgreSQL &amp; Auth</h3>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.2 rounded font-mono font-bold">
                    Persistence
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Row-Level Security (RLS) tables &amp; Deliverable Storage
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isSupabaseConfigured ? (
                <span className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {hasPaymentPersistence ? "Database + server key configured" : "URL and anon key configured"}
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-xs text-slate-600 font-medium bg-slate-100 border border-slate-200 px-2.5 py-1 rounded">
                  Connect Supabase to persist payments
                </span>
              )}
            </div>
            {!hasPaymentPersistence && <p className="px-4 pb-1 text-[11px] text-amber-800">Add SUPABASE_SERVICE_ROLE_KEY to the server environment to persist verified payment and webhook records. Never expose it in browser code.</p>}
          </div>

          {/* Item 3: Gemini AI API */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-semibold text-slate-900">Google Gemini AI Engine</h3>
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-1.5 py-0.2 rounded font-mono font-bold">
                    Intelligence
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Contract Clause Extraction and Risk Review
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {hasGeminiKey ? (
                <span className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Credentials present
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-xs text-amber-700 font-medium bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded">
                  <AlertTriangle className="w-3.5 h-3.5" /> Ready for API Key (Phase 2)
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h3 className="text-xs font-semibold text-slate-800">Local Sandbox environment variables</h3>
          <p className="mt-1 text-[11px] leading-5 text-slate-500">Add these to .env.local in the project root. Keep the secret server-side and never commit the file.</p>
          <pre className="paymind-code-block mt-3 overflow-x-auto rounded-lg p-3 text-[11px] leading-5">{`NEXT_PUBLIC_PAYPAL_CLIENT_ID=your_sandbox_client_id
PAYPAL_CLIENT_ID=your_sandbox_client_id
PAYPAL_CLIENT_SECRET=your_rotated_sandbox_secret
PAYPAL_WEBHOOK_ID=your_sandbox_webhook_id
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
PAYMIND_DEMO_MODE=true  # local development only`}</pre>
        </div>

        {/* Sponsor Technologies Tracker */}
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Sponsor Technologies &amp; Hackathon Tool Status
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between items-center">
              <div>
                <span className="font-semibold text-slate-900 block">AG Grid Community</span>
                <span className="text-[11px] text-slate-500">Interactive Payment &amp; Milestone Ledger</span>
              </div>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-bold">
                Implemented &amp; Active
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between items-center">
              <div>
                <span className="font-semibold text-slate-900 block">Postman</span>
                <span className="text-[11px] text-slate-500">PayPal REST &amp; Webhook Collections</span>
              </div>
              <span className="text-[10px] bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 rounded font-bold">
                Phase 3 QA
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between items-center">
              <div>
                <span className="font-semibold text-slate-900 block">Kernel</span>
                <span className="text-[11px] text-slate-500">Isolated Web Deliverable Preview Sandbox</span>
              </div>
              <span className="text-[10px] bg-slate-100 text-slate-500 border border-slate-200 px-2 py-0.5 rounded font-bold">
                Phase 6 Preview
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between items-center">
              <div>
                <span className="font-semibold text-slate-900 block">Render</span>
                <span className="text-[11px] text-slate-500">Production App &amp; Webhook Hosting</span>
              </div>
              <span className="text-[10px] bg-slate-100 text-slate-500 border border-slate-200 px-2 py-0.5 rounded font-bold">
                Phase 8 Deployment
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
