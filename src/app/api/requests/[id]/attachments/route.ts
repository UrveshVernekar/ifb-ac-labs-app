import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { query } from "@/lib/db";
import { AUTH_COOKIE_NAME, verifyJwtToken } from "@/lib/auth";

const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".bmp",
]);

function getBaseUploadDir(): string {
  const configured = process.env.REQUEST_UPLOAD_DIR || "./uploads/requests";
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(process.cwd(), configured);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const authPayload = token ? await verifyJwtToken(token) : null;
    const userId = authPayload?.userId || 1;

    const { id } = await params;
    const requestId = Number(id);
    if (!requestId || isNaN(requestId)) {
      return NextResponse.json({ error: "Invalid request ID" }, { status: 400 });
    }

    const reqRows: any[] = await query(
      `SELECT id, request_no FROM test_request WHERE id = ? AND active = 1 LIMIT 1`,
      [requestId]
    );
    if (!reqRows.length) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    const requestNo = reqRows[0].request_no || `REQ_${requestId}`;
    const safeFolder = requestNo.replace(/[^a-zA-Z0-9_-]/g, "_");
    const targetDir = path.join(getBaseUploadDir(), safeFolder);
    await fs.mkdir(targetDir, { recursive: true });

    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const saved: any[] = [];

    for (const file of files) {
      if (!file || typeof file.arrayBuffer !== "function") continue;
      const originalName = file.name || "attachment";
      const ext = path.extname(originalName).toLowerCase();

      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return NextResponse.json(
          {
            error: `File type "${ext || "unknown"}" is not allowed. Supported: PDF, Word, Excel, PPT, and Images.`,
          },
          { status: 400 }
        );
      }

      const safeBase = path
        .basename(originalName, ext)
        .replace(/[^a-zA-Z0-9_-]/g, "_")
        .slice(0, 80);
      const uniqueName = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${safeBase}${ext}`;
      const fullPath = path.join(targetDir, uniqueName);

      const buffer = Buffer.from(await file.arrayBuffer());
      await fs.writeFile(fullPath, buffer);

      const res: any = await query(
        `INSERT INTO test_request_attachment (
          request_id, file_name, original_name, mime_type, file_size, storage_path, uploaded_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          requestId,
          uniqueName,
          originalName,
          file.type || "application/octet-stream",
          buffer.length,
          fullPath,
          userId,
        ]
      );

      saved.push({
        id: res.insertId,
        request_id: requestId,
        file_name: uniqueName,
        original_name: originalName,
        mime_type: file.type || "application/octet-stream",
        file_size: buffer.length,
      });
    }

    return NextResponse.json({
      success: true,
      attachments: saved,
      message: `Uploaded ${saved.length} file(s) successfully.`,
    });
  } catch (error: any) {
    console.error("Attachment upload failed:", error);
    return NextResponse.json({ error: error.message || "Failed to upload attachments" }, { status: 500 });
  }
}
