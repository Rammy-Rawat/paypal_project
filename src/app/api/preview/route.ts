import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createPreviewSessionServer,
  listPreviewSessionsServer,
} from "@/lib/security/preview-repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const noStore = { headers: { "Cache-Control": "no-store" } };

const CreateSessionSchema = z.object({
  projectId: z.string().trim().min(1),
  milestoneId: z.string().trim().optional(),
  projectTitle: z.string().trim().min(1),
  version: z.string().trim().default("v1.0.0"),
  deliverableTitle: z.string().trim().min(1),
  clientName: z.string().trim().min(1),
  clientEmail: z.string().trim().email(),
  durationHours: z.number().int().min(1).max(168).default(48),
  allowSourceInspectionRequest: z.boolean().default(false),
});

export async function GET() {
  try {
    const sessions = await listPreviewSessionsServer();
    return NextResponse.json({ sessions }, noStore);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load preview sessions.";
    return NextResponse.json({ error: message }, { status: 500, ...noStore });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = CreateSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid session configuration.", details: parsed.error.format() },
        { status: 400, ...noStore }
      );
    }

    const supabase = await createSupabaseServerClient();
    const { data: authData } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
    const sellerId = authData.user?.id || "usr_mock_001";
    const sellerName = authData.user?.user_metadata?.full_name || "A. Raha (Raha Digital Systems)";

    const { session, shareUrl } = await createPreviewSessionServer({
      projectId: parsed.data.projectId,
      milestoneId: parsed.data.milestoneId,
      projectTitle: parsed.data.projectTitle,
      version: parsed.data.version,
      sellerId,
      sellerName,
      clientName: parsed.data.clientName,
      clientEmail: parsed.data.clientEmail,
      durationHours: parsed.data.durationHours,
      allowedParts: {
        interactive_preview: true,
        documentation: true,
        source_inspection_requestable: parsed.data.allowSourceInspectionRequest,
      },
      previewContent: {
        type: "web_app",
        title: parsed.data.deliverableTitle,
        description: "Interactive client demonstration build. Isolated execution.",
        entry_html: `<div style="padding:24px; font-family:sans-serif; background:#f8fafc; color:#0f172a; border-radius:8px; border:1px solid #e2e8f0;">
          <h3 style="margin-top:0; color:#0369a1;">Deliverable Build: ${parsed.data.deliverableTitle}</h3>
          <p>Running in an isolated sandbox iframe without host filesystem or credential access.</p>
        </div>`,
      },
    });

    return NextResponse.json({ ok: true, session, shareUrl }, noStore);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create preview session.";
    return NextResponse.json({ error: message }, { status: 500, ...noStore });
  }
}
