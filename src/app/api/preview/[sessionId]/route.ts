import { NextResponse } from "next/server";
import {
  verifyPreviewSessionServer,
  updatePreviewSessionServer,
} from "@/lib/security/preview-repository";

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const url = new URL(request.url);
    const token = url.searchParams.get("token") || undefined;

    const result = await verifyPreviewSessionServer(sessionId, token);
    if (!result.authorized || !result.session) {
      const statusMap: Record<string, number> = {
        SESSION_NOT_FOUND: 404,
        SESSION_REVOKED: 403,
        SESSION_EXPIRED: 410,
        TOKEN_MISMATCH: 401,
      };
      return NextResponse.json(
        { authorized: false, status: result.status, error: result.error },
        { status: statusMap[result.status] || 401, ...noStore }
      );
    }

    return NextResponse.json({ authorized: true, status: "VALID", session: result.session }, noStore);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error verifying preview session.";
    return NextResponse.json({ error: message }, { status: 500, ...noStore });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const body = await request.json().catch(() => null);
    if (!body || !body.token) {
      return NextResponse.json({ error: "Session token is required." }, { status: 400, ...noStore });
    }

    const updated = await updatePreviewSessionServer(sessionId, body.token, {
      demonstration: body.demonstration,
      source_inspection: body.source_inspection,
      actionLog: body.actionLog,
    });

    if (!updated) {
      return NextResponse.json({ error: "Could not update preview session. Verify token." }, { status: 403, ...noStore });
    }

    return NextResponse.json({ ok: true, session: updated }, noStore);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error updating preview session.";
    return NextResponse.json({ error: message }, { status: 500, ...noStore });
  }
}
