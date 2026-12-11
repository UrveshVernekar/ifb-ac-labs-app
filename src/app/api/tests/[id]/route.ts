import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { AUTH_COOKIE_NAME, verifyJwtToken } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const payload = token ? await verifyJwtToken(token) : null;

    if (!payload || (payload.roleCode !== "SUPER_ADMIN" && payload.roleCode !== "INC")) {
      return NextResponse.json(
        { error: "Access denied. Lab Incharge or Super Administrator privileges required." },
        { status: 403 }
      );
    }

    const { id } = await params;
    const testId = Number(id);
    if (!testId || isNaN(testId)) {
      return NextResponse.json({ error: "Invalid test ID" }, { status: 400 });
    }

    const existingRows = await query<any[]>(
      `SELECT id, lab_id, test_code, test_name, run_minutes, install_minutes, condition_minutes, buffer_minutes, ikit_applicable
       FROM test_master
       WHERE id = ? AND active = 1`,
      [testId]
    );
    if (!existingRows.length) {
      return NextResponse.json({ error: "Test master record not found" }, { status: 404 });
    }
    const existing = existingRows[0];

    const body = await req.json();
    const {
      run_minutes,
      install_minutes,
      condition_minutes,
      buffer_minutes,
      ikit_applicable,
      note,
    } = body;

    const parseNonNegInt = (val: unknown, fallback: number): number | null => {
      if (val === undefined || val === null || val === "") return fallback;
      const n = Number(val);
      if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) return null;
      return n;
    };

    const nextRun = parseNonNegInt(run_minutes, Number(existing.run_minutes));
    const nextInstall = parseNonNegInt(install_minutes, Number(existing.install_minutes));
    const nextCondition = parseNonNegInt(condition_minutes, Number(existing.condition_minutes));
    const nextBuffer = parseNonNegInt(buffer_minutes, Number(existing.buffer_minutes));

    if (nextRun === null || nextInstall === null || nextCondition === null || nextBuffer === null) {
      return NextResponse.json(
        { error: "All duration fields must be non-negative whole minutes." },
        { status: 400 }
      );
    }

    const nextIkitApplicable =
      ikit_applicable === undefined
        ? Number(existing.ikit_applicable ? 1 : 0)
        : ikit_applicable === true || ikit_applicable === 1 || ikit_applicable === "1"
          ? 1
          : 0;

    await query(
      `UPDATE test_master
       SET run_minutes = ?,
           install_minutes = ?,
           condition_minutes = ?,
           buffer_minutes = ?,
           ikit_applicable = ?,
           note = COALESCE(?, note),
           updated_by = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [
        nextRun,
        nextInstall,
        nextCondition,
        nextBuffer,
        nextIkitApplicable,
        note !== undefined ? String(note).trim() : null,
        payload.userId,
        testId,
      ]
    );

    await query(
      `INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, action_details, created_at)
       VALUES (?, ?, 'TEST_MASTER_UPDATED', 'test_master', ?, ?, ?, NOW())`,
      [
        existing.lab_id || 1,
        payload.userId,
        testId,
        existing.test_code,
        JSON.stringify({
          test_name: existing.test_name,
          previous: {
            run_minutes: existing.run_minutes,
            install_minutes: existing.install_minutes,
            condition_minutes: existing.condition_minutes,
            buffer_minutes: existing.buffer_minutes,
            ikit_applicable: Number(existing.ikit_applicable ? 1 : 0),
          },
          updated: {
            run_minutes: nextRun,
            install_minutes: nextInstall,
            condition_minutes: nextCondition,
            buffer_minutes: nextBuffer,
            ikit_applicable: nextIkitApplicable,
          },
        }),
      ]
    );

    return NextResponse.json({
      success: true,
      message: `Updated configuration for ${existing.test_code} — ${existing.test_name}.`,
      test: {
        id: testId,
        run_minutes: nextRun,
        install_minutes: nextInstall,
        condition_minutes: nextCondition,
        buffer_minutes: nextBuffer,
        ikit_applicable: nextIkitApplicable,
      },
    });
  } catch (error: any) {
    console.error("Error updating test_master:", error);
    return NextResponse.json({ error: error.message || "Failed to update test master" }, { status: 500 });
  }
}
