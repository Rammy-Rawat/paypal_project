import Link from "next/link";
import {
  FolderGit2,
  Clock,
  ArrowRight,
  ExternalLink,
  Eye,
  CheckCircle2,
  Lock,
} from "lucide-react";
import { MOCK_PROJECTS, MOCK_PREVIEW_SESSIONS, MOCK_MILESTONES } from "@/lib/supabase/mock-data";
import { formatCurrency } from "@/lib/utils";

export default function OverviewPage() {
  const activeSession = MOCK_PREVIEW_SESSIONS[0];
  const pendingMilestones = MOCK_MILESTONES.filter((m) => m.status !== "paid");

  return (
    <div className="space-y-6">
      {/* Top Context & Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-950">
              Protection &amp; Delivery Overview
            </h1>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
              Sample data
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Review project progress, client deliverables, and payment activity in one simplified workspace.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/projects"
            className="flex items-center gap-1.5 rounded-xl bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-800"
          >
            <span>Manage Deliverables</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 3 Focused Operational Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Metric 1 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium">Active Projects</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <FolderGit2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">2</p>
          <p className="mt-1 text-[11px] text-slate-500">
            1 in client review &bull; 1 active
          </p>
        </div>

        {/* Metric 2 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium">Awaiting Payment</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-800">
            {formatCurrency(1200, "USD")}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Milestone 2 awaiting client release
          </p>
        </div>

        {/* Metric 3 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium">Secure Previews</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
              <Eye className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">1 Active</p>
          <p className="mt-1 text-[11px] text-sky-700">
            Time-limited token &bull; Watermarked
          </p>
        </div>
      </div>

      {/* Client Review Notification Banner */}
      {activeSession && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-sky-200 bg-sky-50/70 p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Eye className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-sky-950">
                  Client Review Session Active
                </span>
                <span className="rounded-md border border-sky-300 bg-white px-2 py-0.5 text-[10px] font-mono font-semibold text-sky-800">
                  {activeSession.client_name}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Milestone 2 deliverable is under active review. The client has access to an isolated, watermarked preview without source code exposure.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/preview/${activeSession.id}`}
              className="flex items-center gap-1.5 rounded-xl bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-800"
            >
              <span>Open Client Preview Portal</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Active Projects & Payments (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Projects */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Active Projects</h2>
                <p className="text-xs text-slate-500">Delivery progress and contract protection status</p>
              </div>
              <Link
                href="/projects"
                className="text-xs font-semibold text-sky-700 hover:text-sky-900"
              >
                View all &rarr;
              </Link>
            </div>

            <div className="space-y-3">
              {MOCK_PROJECTS.map((proj) => (
                <div
                  key={proj.id}
                  className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{proj.title}</span>
                        <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                          {proj.client_name}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{proj.description}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-slate-900">
                        {formatCurrency(proj.total_amount, proj.currency)}
                      </span>
                      <span className={`block text-[10px] font-semibold uppercase ${
                        proj.status === "in_review" ? "text-amber-700" : "text-emerald-700"
                      }`}>
                        {proj.status.replace("_", " ")}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Milestones Completed</span>
                      <span>{proj.id === "proj_001" ? "1 of 3 (33%)" : "0 of 2 (0%)"}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-1.5 rounded-full bg-sky-700"
                        style={{ width: proj.id === "proj_001" ? "33%" : "10%" }}
                      />
                    </div>
                  </div>

                  {/* Action link */}
                  <div className="flex items-center justify-between border-t border-slate-200/80 pt-2 text-xs">
                    <span className="text-[11px] text-slate-500">
                      Protection level: <strong className="capitalize text-slate-700">{proj.protection_level}</strong>
                    </span>
                    <Link
                      href="/projects"
                      className="flex items-center gap-1 font-semibold text-sky-700 hover:text-sky-900"
                    >
                      <span>Manage Milestones</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payments Awaiting Confirmation */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Upcoming &amp; Pending Milestones</h2>
                <p className="text-xs text-slate-500">PayPal Sandbox orders awaiting completion or verification</p>
              </div>
              <Link
                href="/payments"
                className="text-xs font-semibold text-sky-700 hover:text-sky-900"
              >
                Payments Ledger &rarr;
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Milestone</th>
                    <th className="px-3 py-2.5">Amount</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">PayPal Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingMilestones.map((ms) => (
                    <tr key={ms.id} className="hover:bg-slate-50">
                      <td className="px-3 py-3 font-medium text-slate-900">
                        {ms.title}
                      </td>
                      <td className="px-3 py-3 font-semibold text-slate-900">
                        {formatCurrency(ms.amount, ms.currency)}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          ms.status === "under_client_review"
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : "bg-slate-100 text-slate-600"
                        }`}>
                          {ms.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        {ms.paypal_status === "APPROVED" ? (
                          <span className="flex items-center gap-1 font-mono text-[11px] font-medium text-amber-800">
                            <Clock className="h-3 w-3" /> Sandbox Approved
                          </span>
                        ) : (
                          <span className="italic text-[11px] text-slate-400">
                            Not Created
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Active Client Preview & Audit Stream (1 col) */}
        <div className="space-y-6">
          {/* Active Preview Snapshot */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">Client Preview Controls</h2>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
                Active Session
              </span>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Client:</span>
                <span className="font-semibold text-slate-800">{activeSession.client_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Deliverable:</span>
                <span className="font-mono text-[11px] text-slate-700">{activeSession.version}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Watermark:</span>
                <span className="flex items-center gap-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" /> Dynamic Overlay
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Source Inspection:</span>
                <span className="flex items-center gap-1 font-mono text-[11px] text-slate-600">
                  <Lock className="h-3 w-3" /> Dual-Consent Req.
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2">
                <span className="text-slate-500">Access Count:</span>
                <span className="font-mono font-bold text-sky-800">{activeSession.access_count} views</span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <Link
                href={`/preview/${activeSession.id}?token=${encodeURIComponent(activeSession.session_token)}`}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-800"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Simulate Client Preview</span>
              </Link>
            </div>
          </div>

          {/* Recent Activity Audit Trail */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">Recent Activity</h2>
            <div className="space-y-3">
              {activeSession.audit_logs.slice(0, 3).map((log, idx) => (
                <div key={idx} className="space-y-0.5 border-l-2 border-sky-600 pl-3 text-xs">
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                    <span>{new Date(log.timestamp).toLocaleDateString()}</span>
                    <span className="font-semibold uppercase text-slate-600">{log.actor}</span>
                  </div>
                  <p className="font-semibold capitalize text-slate-800">{log.action.replace(/_/g, " ")}</p>
                  <p className="text-[11px] text-slate-500">{log.details}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
