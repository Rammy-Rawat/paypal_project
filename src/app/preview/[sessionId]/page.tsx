import { Suspense } from "react";
import { verifyPreviewSessionServer } from "@/lib/security/preview-repository";
import { PreviewPageClient } from "./preview-page-client";

type PageProps = {
  params: Promise<{ sessionId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

async function PreviewPortalContent({ params, searchParams }: PageProps) {
  const { sessionId } = await params;
  const sParams = await searchParams;
  const token = typeof sParams.token === "string" ? sParams.token : undefined;

  const initialVerification = await verifyPreviewSessionServer(sessionId, token);

  return (
    <PreviewPageClient
      sessionId={sessionId}
      initialVerification={initialVerification}
    />
  );
}

export default function ClientPreviewPortalPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-slate-400 text-sm">
          Loading client preview portal...
        </div>
      }
    >
      <PreviewPortalContent {...props} />
    </Suspense>
  );
}
