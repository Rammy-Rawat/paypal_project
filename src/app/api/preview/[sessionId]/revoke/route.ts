import { NextResponse } from "next/server";
import { revokePreviewSessionServer } from "@/lib/security/preview-repository";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const supabase = await createSupabaseServerClient();
    const { data: authData } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
    const actorName = authData.user?.user_metadata?.full_name || "Seller";

    const ok = await revokePreviewSessionServer(sessionId, actorName);
    if (!ok) {
      return NextResponse.json({ error: "Session not found." }, { status: 404, ...noStore });
    }

    return NextResponse.json({ ok: true, message: `Session ${sessionId} has been revoked.` }, noStore);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error revoking preview session.";
    return NextResponse.json({ error: message }, { status: 500, ...noStore });
  }
}
