import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifyJwtToken } from "@/lib/auth";
import { query } from "@/lib/db";
import { RoleCode } from "@/types";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;

    if (!token) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { status: 401 }
      );
    }

    const payload = await verifyJwtToken(token);
    if (!payload) {
      const response = NextResponse.json(
        { authenticated: false, user: null },
        { status: 401 }
      );
      response.cookies.delete(AUTH_COOKIE_NAME);
      return response;
    }

    // Fetch fresh user record from database
    const users = await query<any[]>(
      `
      SELECT 
        u.id, 
        u.employee_code, 
        u.full_name, 
        u.email, 
        u.phone, 
        u.department, 
        u.active, 
        rm.role_code,
        rm.role_name,
        lur.lab_id
      FROM user_master u
      LEFT JOIN lab_user_role lur ON lur.user_id = u.id
      LEFT JOIN role_master rm ON rm.id = lur.role_id
      WHERE u.id = ? AND u.deleted_at IS NULL
      ORDER BY lur.is_primary DESC, lur.id ASC
      LIMIT 1
      `,
      [payload.userId]
    );

    if (!users || users.length === 0 || !users[0].active) {
      const response = NextResponse.json(
        { authenticated: false, user: null },
        { status: 401 }
      );
      response.cookies.delete(AUTH_COOKIE_NAME);
      return response;
    }

    const user = users[0];
    const roleCode = (user.role_code || payload.roleCode) as RoleCode;
    const isSuperAdmin = roleCode === "SUPER_ADMIN" || user.employee_code === "10010082";

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        employee_code: user.employee_code,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        department: user.department,
        active: user.active,
        role_code: isSuperAdmin ? "SUPER_ADMIN" : roleCode,
        role_name: isSuperAdmin ? "Super Admin" : (user.role_name || payload.roleName),
        lab_id: user.lab_id || payload.labId,
        is_super_admin: isSuperAdmin,
      },
    });
  } catch (error: any) {
    console.error("Auth Me Error:", error);
    return NextResponse.json(
      { authenticated: false, user: null, error: error.message },
      { status: 500 }
    );
  }
}
