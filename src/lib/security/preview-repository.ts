import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { generateSecureToken, secureTimingCompare } from "./crypto-utils";
import { PreviewSession } from "@/types/database.types";
import { MOCK_PREVIEW_SESSIONS } from "@/lib/supabase/mock-data";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export interface SessionVerificationResult {
  authorized: boolean;
  status: "VALID" | "TOKEN_MISMATCH" | "SESSION_NOT_FOUND" | "SESSION_EXPIRED" | "SESSION_REVOKED";
  session?: PreviewSession;
  error?: string;
}

const STORAGE_DIR = path.join(process.cwd(), ".data");
const SESSIONS_FILE = path.join(STORAGE_DIR, "preview_sessions.json");

function ensureStorageDir() {
  try {
    if (!fs.existsSync(STORAGE_DIR)) {
      fs.mkdirSync(STORAGE_DIR, { recursive: true });
    }
  } catch {
    // Fallback if filesystem write is restricted
  }
}

function readDurableSessions(): Map<string, PreviewSession> {
  const store = new Map<string, PreviewSession>();

  // Always seed with initial demo sessions
  for (const s of MOCK_PREVIEW_SESSIONS) {
    store.set(s.id, { ...s });
  }

  try {
    if (fs.existsSync(SESSIONS_FILE)) {
      const raw = fs.readFileSync(SESSIONS_FILE, "utf-8");
      const list = JSON.parse(raw) as PreviewSession[];
      if (Array.isArray(list)) {
        for (const item of list) {
          store.set(item.id, item);
        }
      }
    }
  } catch {
    // Ignore read errors, fallback to in-memory seed
  }

  return store;
}

function writeDurableSessions(store: Map<string, PreviewSession>) {
  try {
    ensureStorageDir();
    const list = Array.from(store.values());
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(list, null, 2), "utf-8");
  } catch {
    // Ignore write errors in restricted environments
  }
}

// In-memory cache synced with durable file
const memoryStore = readDurableSessions();

/**
 * Creates and persists a new PreviewSession in Supabase and durable store.
 */
export async function createPreviewSessionServer(params: {
  projectId: string;
  milestoneId?: string;
  projectTitle: string;
  version: string;
  sellerId: string;
  sellerName: string;
  clientName: string;
  clientEmail: string;
  durationHours?: number;
  allowedParts: {
    interactive_preview: boolean;
    documentation: boolean;
    source_inspection_requestable: boolean;
  };
  previewContent: PreviewSession["preview_content"];
}): Promise<{ session: PreviewSession; shareUrl: string }> {
  const durationHours = params.durationHours || 48;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + durationHours * 3600 * 1000);
  const sessionId = `prev_session_${Date.now().toString(36)}_${randomUUID().slice(0, 6)}`;
  const sessionToken = generateSecureToken("tok_sec");

  const watermarkText = `${params.clientName.toUpperCase()} • REF: ${params.projectId} • ID: ${sessionId} • PAYMIND ZERO-TRUST DELIVERY`;

  const newSession: PreviewSession = {
    id: sessionId,
    project_id: params.projectId,
    milestone_id: params.milestoneId,
    project_title: params.projectTitle,
    version: params.version,
    seller_id: params.sellerId,
    seller_name: params.sellerName,
    client_name: params.clientName,
    client_email: params.clientEmail,
    session_token: sessionToken,
    status: "active",
    created_at: now.toISOString(),
    expires_at: expiresAt.toISOString(),
    access_count: 0,
    allowed_parts: params.allowedParts,
    watermark_text: watermarkText,
    preview_content: params.previewContent,
    source_inspection: {
      enabled: false,
      seller_authorized: false,
      client_accepted_terms: false,
      terms_text:
        "Mutual Source-Code Inspection Agreement: The client agrees that source code viewed in this portal is proprietary intellectual property of the seller provided strictly for functional verification. Viewing code does not convey copyright or license ownership until milestone payment and final contractual handover are complete.",
    },
    demonstration: {
      id: `demo_${Date.now().toString(36)}`,
      summary: "Milestone demonstration checklist.",
      seller_confirmed: true,
      seller_confirmed_at: now.toISOString(),
      client_confirmed: false,
      requirements: [
        {
          id: "REQ-01",
          title: "Core functional deliverable execution in isolated preview",
          status: "pending",
        },
        {
          id: "REQ-02",
          title: "Visual acceptance criteria & user workflow inspection",
          status: "pending",
        },
      ],
    },
    audit_logs: [
      {
        timestamp: now.toISOString(),
        action: "PREVIEW_SESSION_CREATED",
        actor: "seller",
        actor_name: params.sellerName,
        details: `Created cryptographically signed preview session for ${params.clientName} (Expires: ${expiresAt.toISOString()}).`,
      },
    ],
  };

  // 1. Save in local durable storage
  memoryStore.set(sessionId, newSession);
  writeDurableSessions(memoryStore);

  // 2. Persist in Supabase if configured and table exists
  try {
    const admin = createSupabaseAdminClient();
    if (admin) {
      await admin.from("preview_sessions").upsert({
        id: newSession.id,
        project_id: newSession.project_id,
        milestone_id: newSession.milestone_id ?? null,
        seller_id: params.sellerId.includes("-") ? params.sellerId : null,
        client_name: newSession.client_name,
        client_email: newSession.client_email,
        session_token: newSession.session_token,
        status: newSession.status,
        allowed_parts: newSession.allowed_parts,
        watermark_text: newSession.watermark_text,
        preview_content: newSession.preview_content,
        source_inspection: newSession.source_inspection,
        demonstration: newSession.demonstration,
        access_count: newSession.access_count,
        expires_at: newSession.expires_at,
        created_at: newSession.created_at,
      });

      await admin.from("preview_audit_logs").insert({
        session_id: newSession.id,
        action: "PREVIEW_SESSION_CREATED",
        actor: "seller",
        actor_name: params.sellerName,
        details: `Created preview session for ${params.clientName}.`,
      });
    }
  } catch {
    // Supabase table may not exist yet if migration 002 is pending; durable storage preserves data.
  }

  const shareUrl = `/preview/${sessionId}?token=${sessionToken}`;
  return { session: newSession, shareUrl };
}

/**
 * Server-side session verification with timing-safe token checking, expiration and revocation checks.
 */
export async function verifyPreviewSessionServer(sessionId: string, token?: string): Promise<SessionVerificationResult> {
  let session = memoryStore.get(sessionId);

  // Check Supabase if not in memory or to get latest remote updates
  try {
    const admin = createSupabaseAdminClient();
    if (admin) {
      const { data, error } = await admin
        .from("preview_sessions")
        .select("*")
        .eq("id", sessionId)
        .maybeSingle();

      if (!error && data) {
        let auditLogs = session?.audit_logs || [];
        try {
          const { data: logRows } = await admin
            .from("preview_audit_logs")
            .select("created_at, action, actor, actor_name, details")
            .eq("session_id", sessionId)
            .order("created_at", { ascending: true });

          if (logRows && logRows.length > 0) {
            auditLogs = logRows.map((r) => ({
              timestamp: r.created_at,
              action: r.action,
              actor: r.actor as "seller" | "client" | "system",
              actor_name: r.actor_name,
              details: r.details || "",
            }));
          }
        } catch {
          // Fallback to in-memory audit logs if audit table unavailable
        }

        session = {
          id: data.id,
          project_id: data.project_id,
          milestone_id: data.milestone_id ?? undefined,
          project_title: session?.project_title || data.preview_content?.title || "Project Deliverable",
          version: session?.version || "v1.0.0",
          seller_id: data.seller_id || "seller",
          seller_name: session?.seller_name || "Seller",
          client_name: data.client_name,
          client_email: data.client_email,
          session_token: data.session_token,
          status: data.status,
          created_at: data.created_at,
          expires_at: data.expires_at,
          access_count: data.access_count || 0,
          allowed_parts: data.allowed_parts,
          watermark_text: data.watermark_text,
          preview_content: data.preview_content,
          source_inspection: data.source_inspection,
          demonstration: data.demonstration,
          audit_logs: auditLogs,
        };
        memoryStore.set(sessionId, session);
        writeDurableSessions(memoryStore);
      }
    }
  } catch {
    // If Supabase query fails, use memoryStore
  }

  if (!session) {
    return {
      authorized: false,
      status: "SESSION_NOT_FOUND",
      error: "This preview session does not exist. The link may be incorrect or the session was deleted.",
    };
  }

  // Check revocation
  if (session.status === "revoked") {
    return {
      authorized: false,
      status: "SESSION_REVOKED",
      error: "This preview session has been revoked by the seller. Client access terminated.",
    };
  }

  // Check expiration
  if (new Date(session.expires_at).getTime() < Date.now()) {
    session.status = "expired";
    memoryStore.set(sessionId, session);
    writeDurableSessions(memoryStore);

    try {
      const admin = createSupabaseAdminClient();
      if (admin) {
        await admin.from("preview_sessions").update({ status: "expired" }).eq("id", sessionId);
      }
    } catch {
      // Ignore
    }

    return {
      authorized: false,
      status: "SESSION_EXPIRED",
      error: "This preview session has expired (48h time limit exceeded). Request a new preview link from the seller.",
    };
  }

  // Check token with timing-safe comparison
  if (!token || !secureTimingCompare(session.session_token, token.trim())) {
    return {
      authorized: false,
      status: "TOKEN_MISMATCH",
      error: "Invalid or missing preview session token. You are not authorized to view this preview without a valid secret link.",
    };
  }

  // Increment access count & log access
  session.access_count += 1;
  const accessLog = {
    timestamp: new Date().toISOString(),
    action: "SESSION_ACCESSED",
    actor: "client" as const,
    actor_name: session.client_name,
    details: `Accessed preview session (view #${session.access_count}).`,
  };
  session.audit_logs.push(accessLog);

  memoryStore.set(sessionId, session);
  writeDurableSessions(memoryStore);

  try {
    const admin = createSupabaseAdminClient();
    if (admin) {
      await admin.from("preview_sessions").update({
        access_count: session.access_count,
        last_accessed_at: new Date().toISOString(),
      }).eq("id", sessionId);

      await admin.from("preview_audit_logs").insert({
        session_id: sessionId,
        action: "SESSION_ACCESSED",
        actor: "client",
        actor_name: session.client_name,
        details: `View #${session.access_count}`,
      });
    }
  } catch {
    // Ignore
  }

  return {
    authorized: true,
    status: "VALID",
    session,
  };
}

/**
 * Revokes a session immediately.
 */
export async function revokePreviewSessionServer(sessionId: string, actorName = "Seller"): Promise<boolean> {
  const session = memoryStore.get(sessionId);
  if (!session) return false;

  session.status = "revoked";
  session.audit_logs.push({
    timestamp: new Date().toISOString(),
    action: "PREVIEW_SESSION_REVOKED",
    actor: "seller",
    actor_name: actorName,
    details: "Preview session access revoked immediately by seller.",
  });

  memoryStore.set(sessionId, session);
  writeDurableSessions(memoryStore);

  try {
    const admin = createSupabaseAdminClient();
    if (admin) {
      await admin.from("preview_sessions").update({ status: "revoked" }).eq("id", sessionId);
      await admin.from("preview_audit_logs").insert({
        session_id: sessionId,
        action: "PREVIEW_SESSION_REVOKED",
        actor: "seller",
        actor_name: actorName,
        details: "Revoked access.",
      });
    }
  } catch {
    // Ignore
  }

  return true;
}

/**
 * Updates demonstration or source inspection states and persists across reloads.
 */
export async function updatePreviewSessionServer(
  sessionId: string,
  token: string,
  patch: {
    demonstration?: PreviewSession["demonstration"];
    source_inspection?: PreviewSession["source_inspection"];
    actionLog?: { action: string; actor: "seller" | "client"; actor_name: string; details: string };
  }
): Promise<PreviewSession | null> {
  const verified = await verifyPreviewSessionServer(sessionId, token);
  if (!verified.authorized || !verified.session) return null;

  const session = verified.session;

  if (patch.demonstration) {
    session.demonstration = { ...session.demonstration, ...patch.demonstration };
  }
  if (patch.source_inspection) {
    session.source_inspection = { ...session.source_inspection, ...patch.source_inspection };
  }
  if (patch.actionLog) {
    session.audit_logs.push({
      timestamp: new Date().toISOString(),
      action: patch.actionLog.action,
      actor: patch.actionLog.actor,
      actor_name: patch.actionLog.actor_name,
      details: patch.actionLog.details,
    });
  }

  memoryStore.set(sessionId, session);
  writeDurableSessions(memoryStore);

  try {
    const admin = createSupabaseAdminClient();
    if (admin) {
      await admin.from("preview_sessions").update({
        demonstration: session.demonstration,
        source_inspection: session.source_inspection,
      }).eq("id", sessionId);

      if (patch.actionLog) {
        await admin.from("preview_audit_logs").insert({
          session_id: sessionId,
          action: patch.actionLog.action,
          actor: patch.actionLog.actor,
          actor_name: patch.actionLog.actor_name,
          details: patch.actionLog.details,
        });
      }
    }
  } catch {
    // Ignore
  }

  return session;
}

/**
 * Lists all active and past preview sessions.
 */
export async function listPreviewSessionsServer(): Promise<PreviewSession[]> {
  const sessions = readDurableSessions();

  try {
    const admin = createSupabaseAdminClient();
    if (admin) {
      const { data, error } = await admin.from("preview_sessions").select("*").order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        for (const row of data) {
          const existing = sessions.get(row.id);
          sessions.set(row.id, {
            id: row.id,
            project_id: row.project_id,
            milestone_id: row.milestone_id ?? undefined,
            project_title: existing?.project_title || row.preview_content?.title || "Project Deliverable",
            version: existing?.version || "v1.0.0",
            seller_id: row.seller_id || "seller",
            seller_name: existing?.seller_name || "Seller",
            client_name: row.client_name,
            client_email: row.client_email,
            session_token: row.session_token,
            status: row.status,
            created_at: row.created_at,
            expires_at: row.expires_at,
            access_count: row.access_count || 0,
            allowed_parts: row.allowed_parts,
            watermark_text: row.watermark_text,
            preview_content: row.preview_content,
            source_inspection: row.source_inspection,
            demonstration: row.demonstration,
            audit_logs: existing?.audit_logs || [],
          });
        }
      }
    }
  } catch {
    // Ignore
  }

  return Array.from(sessions.values());
}
