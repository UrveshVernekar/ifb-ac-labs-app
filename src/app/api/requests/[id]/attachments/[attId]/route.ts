import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import { query } from "@/lib/db";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; attId: string }> }
) {
  try {
    const { id, attId } = await params;
    const requestId = Number(id);
    const attachmentId = Number(attId);

    if (!requestId || !attachmentId || isNaN(requestId) || isNaN(attachmentId)) {
      return NextResponse.json({ error: "Invalid attachment identifier" }, { status: 400 });
    }

    const rows: any[] = await query(
      `SELECT id, original_name, mime_type, storage_path
       FROM test_request_attachment
       WHERE id = ? AND request_id = ? AND active = 1
       LIMIT 1`,
      [attachmentId, requestId]
    );

    if (!rows.length) {
      return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
    }

    const att = rows[0];
    const fileBuffer = await fs.readFile(att.storage_path);
    const download = req.nextUrl.searchParams.get("download") === "1";

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": att.mime_type || "application/octet-stream",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${encodeURIComponent(att.original_name)}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error: any) {
    console.error("Error reading attachment:", error);
    return NextResponse.json({ error: error.message || "File not found on disk" }, { status: 404 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; attId: string }> }
) {
  try {
    const { id, attId } = await params;
    const requestId = Number(id);
    const attachmentId = Number(attId);

    if (!requestId || !attachmentId || isNaN(requestId) || isNaN(attachmentId)) {
      return NextResponse.json({ error: "Invalid attachment identifier" }, { status: 400 });
    }

    await query(
      `UPDATE test_request_attachment SET active = 0 WHERE id = ? AND request_id = ?`,
      [attachmentId, requestId]
    );

    return NextResponse.json({ success: true, message: "Attachment removed" });
  } catch (error: any) {
    console.error("Error deleting attachment:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
