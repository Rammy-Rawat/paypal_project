import { PaymentsLedger } from "@/components/payments/PaymentsLedger";
import { MOCK_INVOICES } from "@/lib/supabase/mock-data";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Invoice } from "@/types/database.types";
import { Suspense } from "react";

export default function PaymentsPage() {
  return (
    <Suspense fallback={<div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">Loading payment ledger…</div>}>
      <PaymentsContent />
    </Suspense>
  );
}

async function PaymentsContent() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  let invoices: Invoice[] = MOCK_INVOICES;
  let demoData = true;

  if (supabase && user) {
    const { data, error } = await supabase
      .from("invoices")
      .select("id, project_id, milestone_id, invoice_number, amount, currency, status, due_date, paid_at, created_at, paypal_invoice_id")
      .order("due_date", { ascending: true });
    invoices = error || !data ? [] : data.map((row) => ({
      ...row,
      amount: Number(row.amount),
      status: row.status as Invoice["status"],
      milestone_id: row.milestone_id ?? undefined,
      paid_at: row.paid_at ?? undefined,
    }));
    demoData = false;
  }

  const clientId = (process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || process.env.PAYPAL_CLIENT_ID)?.trim();

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-950">Payments &amp; PayPal Ledger</h1>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${demoData ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>{demoData ? "Sample data" : "Account invoices"}</span>
          </div>
          <p className="mt-1 text-sm text-slate-600">Create Sandbox orders for invoices you own, capture approved orders, and keep a server-persisted payment record.</p>
        </div>
      </header>
      <PaymentsLedger invoices={invoices} clientId={clientId} />
      {demoData && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">You are viewing seeded sample invoices. To test this flow locally, set PAYMIND_DEMO_MODE=true and configure Supabase persistence. In production, sign in and use invoices linked to projects you own.</p>}
    </div>
  );
}
