import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { query } from "@/lib/db";
import { AUTH_COOKIE_NAME, verifyJwtToken } from "@/lib/auth";

const ALLOWED_EXTENSIONS = new Set([
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".svg",
]);

function getUploadBaseDir(): string {
  const configured = process.env.REQUEST_UPLOAD_DIR || "./uploads/requests";
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const specialId = Number(id);
    if (!specialId || isNaN(specialId)) {
      return NextResponse.json({ error: "Invalid special request ID" }, { status: 400 });
    }

    const srRows = await query<any[]>(
      `SELECT id, special_no FROM special_request WHERE id = ? AND active = 1 LIMIT 1`,
      [specialId]
    );
    if (!srRows.length) {
      return NextResponse.json({ error: "Special request not found" }, { status: 404 });
    }

    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const auth = token ? await verifyJwtToken(token) : null;
    const uploadedBy = auth?.userId || 1;

    const formData = await req.formData();
    const files = formData.getAll("files") as File[];
    if (!files.length) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const baseDir = getUploadBaseDir();
    const reqFolder = path.join(baseDir, `special-${specialId}`);
    await fs.mkdir(reqFolder, { recursive: true });

    const saved: any[] = [];
    for (const file of files) {
      if (!file || typeof file === "string") continue;
      const ext = path.extname(file.name).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return NextResponse.json(
          { error: `File type not allowed: ${file.name}` },
          { status: 400 }
        );
      }

      const safeBase = path.basename(file.name, ext).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
      const uniqueName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${safeBase}${ext}`;
      const absPath = path.join(reqFolder, uniqueName);
      const relPath = path.relative(baseDir, absPath);

      const buffer = Buffer.from(await file.arrayBuffer());
      await fs.writeFile(absPath, buffer);

      const res: any = await query(
        `INSERT INTO special_request_attachment
         (special_request_id, file_name, original_name, mime_type, file_size, storage_path, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          specialId,
          uniqueName,
          file.name,
          file.type || "application/octet-stream",
          buffer.length,
          relPath,
          uploadedBy,
        ]
      );
      saved.push({
        id: Number(res.insertId),
        special_request_id: specialId,
        file_name: uniqueName,
        original_name: file.name,
        mime_type: file.type || "application/octet-stream",
        file_size: buffer.length,
      });
    }

    return NextResponse.json({ success: true, attachments: saved }, { status: 201 });
  } catch (error: any) {
    console.error("Error uploading special request attachment:", error);
    return NextResponse.json({ error: error.message || "Failed to upload attachments" }, { status: 500 });
  }
}
