"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { AppDialog } from "@/components/common/dialog/app-dialog";
import { FileText, Image as ImageIcon, FileSpreadsheet, Download, Eye, Paperclip } from "lucide-react";

export interface RequestAttachmentItem {
  id: number;
  request_id: number;
  file_name: string;
  original_name: string;
  mime_type?: string | null;
  file_size?: number;
}

function isPreviewable(mime?: string | null, name?: string): boolean {
  const m = (mime || "").toLowerCase();
  const n = (name || "").toLowerCase();
  return (
    m.startsWith("image/") ||
    m === "application/pdf" ||
    n.endsWith(".pdf") ||
    /\.(png|jpe?g|gif|webp|bmp)$/.test(n)
  );
}

function formatBytes(bytes?: number): string {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

export function RequestAttachmentsList({
  requestId,
  attachments,
  compact = false,
}: {
  requestId: number;
  attachments: RequestAttachmentItem[];
  compact?: boolean;
}) {
  const [previewAtt, setPreviewAtt] = useState<RequestAttachmentItem | null>(null);

  if (!attachments || attachments.length === 0) {
    return (
      <div className="text-[11px] text-muted-foreground italic">
        No attachments uploaded.
      </div>
    );
  }

  return (
    <>
      <div className={compact ? "space-y-1.5" : "space-y-2"}>
        {attachments.map((att) => {
          const canPreview = isPreviewable(att.mime_type, att.original_name);
          const url = `/api/requests/${requestId}/attachments/${att.id}`;
          const lower = att.original_name.toLowerCase();
          const Icon = lower.match(/\.(png|jpe?g|gif|webp|bmp)$/)
            ? ImageIcon
            : lower.match(/\.(xls|xlsx|csv)$/)
            ? FileSpreadsheet
            : FileText;

          return (
            <div
              key={att.id}
              className="flex items-center justify-between gap-2 rounded-md border bg-muted/20 px-2.5 py-1.5 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span className="truncate font-medium text-foreground" title={att.original_name}>
                  {att.original_name}
                </span>
                {att.file_size ? (
                  <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                    ({formatBytes(att.file_size)})
                  </span>
                ) : null}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {canPreview && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPreviewAtt(att)}
                    className="h-6 px-2 text-[11px] gap-1 cursor-pointer"
                  >
                    <Eye className="h-3 w-3" />
                    <span>Preview</span>
                  </Button>
                )}
                <a href={`${url}?download=1`} download={att.original_name}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[11px] gap-1 cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    <span>Download</span>
                  </Button>
                </a>
              </div>
            </div>
          );
        })}
      </div>

      <AppDialog
        isOpen={Boolean(previewAtt)}
        onClose={() => setPreviewAtt(null)}
        title={previewAtt?.original_name || "Attachment Preview"}
        size="xl"
        primaryActionLabel="Close"
        onPrimaryAction={() => setPreviewAtt(null)}
      >
        {previewAtt && (
          <div className="w-full h-[70vh] flex items-center justify-center bg-muted/20 rounded-lg overflow-hidden border">
            {(previewAtt.mime_type || "").startsWith("image/") ||
            /\.(png|jpe?g|gif|webp|bmp)$/i.test(previewAtt.original_name) ? (
              <img
                src={`/api/requests/${requestId}/attachments/${previewAtt.id}`}
                alt={previewAtt.original_name}
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <iframe
                src={`/api/requests/${requestId}/attachments/${previewAtt.id}`}
                title={previewAtt.original_name}
                className="w-full h-full border-0"
              />
            )}
          </div>
        )}
      </AppDialog>
    </>
  );
}
