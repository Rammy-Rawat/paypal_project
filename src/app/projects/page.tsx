"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Plus,
  Eye,
  Lock,
  Ban,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
} from "lucide-react";
import { MOCK_PROJECTS, MOCK_PREVIEW_SESSIONS } from "@/lib/supabase/mock-data";
import { PreviewSession } from "@/types/database.types";
import { formatCurrency } from "@/lib/utils";

// Per-session rawToken map — populated once when session is created; not persisted in state across reloads
const sessionTokenMap = new Map<string, string>();

export default function ProjectsPage() {
  const [sessions, setSessions] = useState<PreviewSession[]>(MOCK_PREVIEW_SESSIONS);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState(MOCK_PROJECTS[0].id);
  const [deliverableTitle, setDeliverableTitle] = useState("Payment Gateway V2 Web Demo");
  const [allowSourceInspectionRequest, setAllowSourceInspectionRequest] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [copiedSessionId, setCopiedSessionId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Load persisted sessions from server on mount
  // Note: If the user is not authenticated, GET /api/preview returns 401 and we show mock data only
  useEffect(() => {
    let ignore = false;
    async function loadSessions() {
      try {
        const response = await fetch("/api/preview", { cache: "no-store" });
        if (!response.ok) return; // 401 = not signed in; silently keep mock data
        const data = (await response.json()) as { sessions?: PreviewSession[] };
        if (!ignore && data.sessions && Array.isArray(data.sessions) && data.sessions.length > 0) {
          setSessions(data.sessions);
        }
      } catch (err) {
        console.warn("Could not load preview sessions from server:", err);
      }
    }
    void loadSessions();
    return () => {
      ignore = true;
    };
  }, []);

  const handleRevokeSession = async (sessionId: string) => {
    try {
      const response = await fetch(`/api/preview/${encodeURIComponent(sessionId)}/revoke`, {
        method: "POST",
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        setNotification(data.error || "Could not revoke session. Please sign in.");
        setTimeout(() => setNotification(null), 4000);
        return;
      }
    } catch (err) {
      console.warn("Server revocation failed:", err);
      setNotification("Server error during revocation.");
      setTimeout(() => setNotification(null), 4000);
      return;
    }

    setSessions((prev) =>
      prev.map((s) => (s.id === sessionId ? { ...s, status: "revoked" } : s))
    );
    setNotification(`Session ${sessionId} has been immediately revoked. Client access terminated.`);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleCopyLink = async (session: PreviewSession) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    // Use the rawToken saved in-memory at creation time only. Server never returns raw tokens.
    const rawToken = sessionTokenMap.get(session.id) ?? "";
    const previewUrl = rawToken
      ? `${origin}/preview/${session.id}?token=${encodeURIComponent(rawToken)}`
      : `${origin}/preview/${session.id}`;
    try {
      await navigator.clipboard.writeText(previewUrl);
      setCopiedSessionId(session.id);
      setTimeout(() => setCopiedSessionId(null), 3000);
    } catch {
      setNotification(rawToken ? "Could not copy link. Copy the share link shown at session creation." : "Share link unavailable (token shown only at creation). Create a new session to get a link.");
      setTimeout(() => setNotification(null), 5000);
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    const proj = MOCK_PROJECTS.find((p) => p.id === selectedProject) || MOCK_PROJECTS[0];

    try {
      const response = await fetch("/api/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: proj.id,
          milestoneId: "ms_003",
          projectTitle: proj.title,
          version: "v1.3.0-rc1",
          deliverableTitle,
          clientName: proj.client_name,
          clientEmail: "client@nexuslabs.io",
          durationHours: 48,
          allowSourceInspectionRequest,
        }),
      });

      if (response.ok) {
        const result = (await response.json()) as {
          ok: boolean;
          session: PreviewSession;
          rawToken?: string;
          shareUrl?: string;
        };
        if (result.session) {
          // Store rawToken for the copy-link button (only available at creation time)
          if (result.rawToken) {
            sessionTokenMap.set(result.session.id, result.rawToken);
          }
          setSessions((prev) => [result.session, ...prev.filter((s) => s.id !== result.session.id)]);
          setShowCreateModal(false);
          setNotification(
            result.rawToken
              ? `Secure preview session created for ${proj.client_name}. Use "Copy Client Link" to share the token.`
              : `Secure preview session created for ${proj.client_name}. Token active and persisted.`
          );
          setTimeout(() => setNotification(null), 7000);
          setIsCreating(false);
          return;
        }
      } else {
        const errData = (await response.json().catch(() => ({}))) as { error?: string };
        setNotification(errData.error || "Failed to create preview session. Please sign in.");
        setTimeout(() => setNotification(null), 5000);
      }
    } catch (err) {
      console.warn("Failed to create preview session on server:", err);
      setNotification("Server error creating session.");
      setTimeout(() => setNotification(null), 4000);
    }

    setIsCreating(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-950 tracking-tight">
              Projects &amp; Secure Client Review
            </h1>
            <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sky-800">
              Zero-Trust Delivery
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Provide clients with controlled, watermarked preview access without releasing editable source files or private credentials.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-800"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Create Preview Session</span>
        </button>
      </div>

      {notification && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs text-sky-900 shadow-sm">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-700" />
          <span>{notification}</span>
        </div>
      )}

      {/* Controlled Client Preview Sessions */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Active Client Preview Sessions
          </h2>
          <p className="text-xs text-slate-500">
            Time-limited, authenticated preview links with dynamic watermarking and mutual sign-off
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {sessions.map((session) => {
            // rawToken is only available in-memory at creation time (from sessionTokenMap).
            // Server responses do not include raw tokens/hashes; never read session_token from list data.
            const rawToken = sessionTokenMap.get(session.id) ?? "";
            const previewUrl = rawToken
              ? `/preview/${session.id}?token=${encodeURIComponent(rawToken)}`
              : `/preview/${session.id}`;
            const isCopied = copiedSessionId === session.id;

            return (
              <div
                key={session.id}
                className={`space-y-4 rounded-xl border p-5 transition-all ${
                  session.status === "active"
                    ? "border-slate-200 bg-slate-50/60"
                    : "border-slate-200 bg-slate-50/30 opacity-60"
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {session.project_title}
                      </span>
                      <span className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                        {session.version}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          session.status === "active"
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border border-rose-200 bg-rose-50 text-rose-800"
                        }`}
                      >
                        {session.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Client: <strong className="text-slate-800">{session.client_name}</strong> ({session.client_email}) &bull; Created {new Date(session.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {session.status === "active" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleCopyLink(session)}
                          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                          title="Copy client link with authentication token"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              <span className="text-emerald-700 font-bold">Link Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-slate-500" />
                              <span>Copy Client Link</span>
                            </>
                          )}
                        </button>
                        <Link
                          href={previewUrl}
                          className="flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Open Client Preview Portal</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleRevokeSession(session.id)}
                          className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 transition hover:bg-rose-100"
                          title="Immediately revoke client access"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          <span>Revoke Access</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Session Security Matrix */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <span className="block text-[11px] font-medium text-slate-500">Watermarking</span>
                    <span className="mt-1 flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Client Identifiers
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <span className="block text-[11px] font-medium text-slate-500">Source Files</span>
                    <span className="mt-1 flex items-center gap-1 font-semibold text-sky-800">
                      <Lock className="h-3.5 w-3.5 text-sky-700" /> Private by Default
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <span className="block text-[11px] font-medium text-slate-500">Dual-Consent Inspection</span>
                    <span className="mt-1 block font-semibold text-slate-800">
                      {session.source_inspection.seller_authorized
                        ? "Seller Authorized"
                        : "Seller Authorization Required"}
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <span className="block text-[11px] font-medium text-slate-500">Demonstration Status</span>
                    <span className="mt-1 block font-semibold text-amber-800">
                      {session.demonstration.seller_confirmed
                        ? "Seller Confirmed • Awaiting Client"
                        : "Pending Demonstration"}
                    </span>
                  </div>
                </div>

                {/* Security Disclaimer */}
                <div className="flex items-start gap-1.5 pt-1 text-[11px] leading-5 text-slate-500">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>
                    Ordinary downloads and copy controls are disabled. Client preview links include a cryptographically unique authentication token. Links expire after 48 hours and can be revoked immediately by the seller.
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Projects List */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">All Projects</h2>
          <p className="text-xs text-slate-500">Contracts, deliverables, and payment associations</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MOCK_PROJECTS.map((proj) => (
            <div
              key={proj.id}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{proj.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Client: <span className="font-semibold text-slate-800">{proj.client_name}</span>
                  </p>
                </div>
                <span className="text-sm font-bold text-slate-900">
                  {formatCurrency(proj.total_amount, proj.currency)}
                </span>
              </div>

              <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                {proj.description}
              </p>

              <div className="flex items-center justify-between border-t border-slate-200/80 pt-2 text-xs">
                <span className="text-slate-500">
                  Protection: <span className="capitalize font-semibold text-slate-700">{proj.protection_level}</span>
                </span>
                <span className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-slate-600">
                  {proj.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Preview Session Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create Secure Preview Session</h3>
                <p className="mt-0.5 text-xs text-slate-500">Configure time-limited zero-trust preview access</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateSession} className="space-y-4 text-xs">
              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">Select Project</label>
                <select
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-slate-800 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
                >
                  {MOCK_PROJECTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.client_name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block font-semibold text-slate-700">Deliverable Title / Version</label>
                <input
                  type="text"
                  value={deliverableTitle}
                  onChange={(e) => setDeliverableTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-slate-800 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
                  required
                />
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <span className="block font-semibold text-slate-800">Preview Access Permissions:</span>
                <label className="flex items-center gap-2 text-slate-700">
                  <input type="checkbox" defaultChecked disabled className="h-4 w-4 rounded accent-sky-700" />
                  <span>Interactive Sandboxed UI Preview (Always Isolated)</span>
                </label>
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowSourceInspectionRequest}
                    onChange={(e) => setAllowSourceInspectionRequest(e.target.checked)}
                    className="h-4 w-4 rounded accent-sky-700"
                  />
                  <span>Allow Client to Request Source-Code Inspection (Requires Dual-Consent)</span>
                </label>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-[11px] leading-relaxed text-amber-900">
                <strong>Zero-Trust Guarantee:</strong> The preview will render inside a strictly isolated sandbox container with a dynamic client watermark. Raw git repositories and environment secrets remain completely private.
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  disabled={isCreating}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="rounded-xl bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50"
                >
                  {isCreating ? "Generating Session…" : "Generate Session"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
