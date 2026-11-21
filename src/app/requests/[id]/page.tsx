import React, { Suspense } from "react";
import RequestDetailClient from "./request-detail-client";

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="h-96 flex items-center justify-center text-muted-foreground text-xs">
          Loading requisition #{id}...
        </div>
      }
    >
      <RequestDetailClient id={id} />
    </Suspense>
  );
}
