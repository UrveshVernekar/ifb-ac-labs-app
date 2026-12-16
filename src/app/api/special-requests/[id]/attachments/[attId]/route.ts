import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { query } from "@/lib/db";

function getUploadBaseDir(): string {
  const configured = process.env.REQUEST_UPLOAD_DIR || "./uploads/requests";
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; attId: string }> }
) {
  try {
    const { id, attId } = await params;
    const specialId = Number(id);
    const attachmentId = Number(attId);
    const inline = req.nextUrl.searchParams.get("inline") === "1";

    const rows = await query<any[]>(
      `SELECT * FROM special_request_attachment WHERE id = ? AND special_request_id = ? AND active = 1 LIMIT 1`,
      [attachmentId, specialId]
    );
    if (!rows.length) {
      return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
    }
    const att = rows[0];
    const absPath = path.join(getUploadBaseDir(), att.storage_path);
    const fileBuf = await fs.readFile(absPath);

    return new NextResponse(fileBuf, {
      status: 200,
      headers: {
        "Content-Type": att.mime_type || "application/octet-stream",
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${encodeURIComponent(att.original_name)}"`,
      },
    });
  } catch (error: any) {
    console.error("Error reading special attachment:", error);
    return NextResponse.json({ error: "Failed to read attachment" }, { status: 500 });
  }
}
