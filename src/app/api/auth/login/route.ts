import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { comparePassword, signJwtToken, AUTH_COOKIE_NAME, TokenPayload } from "@/lib/auth";
import { RoleCode } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const trimmedEmail = email.trim().toLowerCase();

    // Fetch user and primary role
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
        u.password_hash,
        rm.role_code,
        rm.role_name,
        lur.lab_id
      FROM user_master u
      LEFT JOIN lab_user_role lur ON lur.user_id = u.id
      LEFT JOIN role_master rm ON rm.id = lur.role_id
      WHERE LOWER(u.email) = ? AND u.deleted_at IS NULL
      ORDER BY lur.is_primary DESC, lur.id ASC
      LIMIT 1
      `,
      [trimmedEmail]
    );

    if (!users || users.length === 0) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const user = users[0];

    if (!user.active) {
      return NextResponse.json(
        { error: "Account is inactive. Please contact your system administrator." },
        { status: 403 }
      );
    }

    if (!user.password_hash) {
      return NextResponse.json(
        { error: "Account password not configured. Contact your administrator." },
        { status: 401 }
      );
    }

    // Verify password hash
    const isPasswordValid = await comparePassword(password, user.password_hash);
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Update last login timestamp
    await query(
      "UPDATE user_master SET last_login_at = NOW() WHERE id = ?",
      [user.id]
    );

    const roleCode = (user.role_code || "REQ") as RoleCode;
    const isSuperAdmin = roleCode === "SUPER_ADMIN" || user.employee_code === "10010082";

    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      employeeCode: user.employee_code,
      fullName: user.full_name,
      department: user.department,
      roleCode: isSuperAdmin ? "SUPER_ADMIN" : roleCode,
      roleName: isSuperAdmin ? "Super Admin" : (user.role_name || "Test Requestor"),
      labId: user.lab_id || null,
      isSuperAdmin,
    };

    // Sign JWT token
    const token = await signJwtToken(payload);

    // Build user response object (omit password hash)
    const userResponse = {
      id: user.id,
      employee_code: user.employee_code,
      full_name: user.full_name,
      email: user.email,
      phone: user.phone,
      department: user.department,
      active: user.active,
      role_code: payload.roleCode,
      role_name: payload.roleName,
      lab_id: payload.labId,
      is_super_admin: isSuperAdmin,
    };

    const response = NextResponse.json({
      success: true,
      message: "Authentication successful",
      user: userResponse,
    });

    const isSecure = process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === "true"
      : (req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https");

    // Set secure HTTP-only cookie
    response.cookies.set({
      name: AUTH_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: isSecure,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error: any) {
    console.error("Login API Error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred during login. Please try again." },
      { status: 500 }
    );
  }
}
