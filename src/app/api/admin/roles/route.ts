import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { AUTH_COOKIE_NAME, verifyJwtToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const payload = token ? await verifyJwtToken(token) : null;

    if (!payload || (payload.roleCode !== "SUPER_ADMIN" && payload.roleCode !== "INC")) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const roles = await query<any[]>(
      `SELECT id, role_code, role_name, description 
       FROM role_master 
       WHERE active = 1 ${payload.roleCode !== "SUPER_ADMIN" ? "AND role_code != 'SUPER_ADMIN'" : ""} 
       ORDER BY id ASC`
    );

    return NextResponse.json(roles);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
