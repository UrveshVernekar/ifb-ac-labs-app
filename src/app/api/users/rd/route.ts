import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET() {
  try {
    const users = await query<any[]>(
      `
      SELECT DISTINCT u.id, u.employee_code, u.full_name, u.email, u.department
      FROM user_master u
      JOIN lab_user_role lur ON u.id = lur.user_id
      JOIN role_master rm ON lur.role_id = rm.id
      WHERE rm.role_code = 'RD' AND u.active = 1 AND u.deleted_at IS NULL
      ORDER BY u.full_name ASC
      `
    );
    return NextResponse.json(users);
  } catch (error: any) {
    console.error("Error fetching R&D approvers:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
