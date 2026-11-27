import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { AUTH_COOKIE_NAME, verifyJwtToken, hashPassword, validatePasswordCriteria } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const payload = token ? await verifyJwtToken(token) : null;

    if (!payload || (payload.roleCode !== "SUPER_ADMIN" && payload.roleCode !== "INC")) {
      return NextResponse.json({ error: "Access denied. Administrator privileges required." }, { status: 403 });
    }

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
        u.last_login_at, 
        u.created_at,
        rm.id AS role_id, 
        rm.role_code, 
        rm.role_name,
        lm.id AS lab_id, 
        lm.lab_code, 
        lm.lab_name
      FROM user_master u
      LEFT JOIN lab_user_role lur ON u.id = lur.user_id AND (lur.is_primary = 1 OR lur.is_primary IS NULL)
      LEFT JOIN role_master rm ON lur.role_id = rm.id
      LEFT JOIN lab_master lm ON lur.lab_id = lm.id
      WHERE u.deleted_at IS NULL
      ORDER BY u.id ASC
      `
    );

    return NextResponse.json(users);
  } catch (error: any) {
    console.error("Error fetching admin users:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const payload = token ? await verifyJwtToken(token) : null;

    if (!payload || (payload.roleCode !== "SUPER_ADMIN" && payload.roleCode !== "INC")) {
      return NextResponse.json({ error: "Access denied. Administrator privileges required." }, { status: 403 });
    }

    const body = await req.json();
    const {
      full_name,
      employee_code,
      email,
      phone,
      department,
      role_id,
      lab_id,
      password,
      active = 1,
    } = body;

    // Validation
    if (!full_name?.trim()) {
      return NextResponse.json({ error: "Full name is required." }, { status: 400 });
    }
    if (!employee_code?.trim()) {
      return NextResponse.json({ error: "Employee code is required." }, { status: 400 });
    }
    if (!email?.trim() || !email.includes("@")) {
      return NextResponse.json({ error: "A valid email address is required." }, { status: 400 });
    }
    if (!role_id) {
      return NextResponse.json({ error: "Please select an assigned role." }, { status: 400 });
    }
    if (!password) {
      return NextResponse.json({ error: "Initial password is required." }, { status: 400 });
    }

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedEmpCode = employee_code.trim();

    // Verify role permissions: Only SUPER_ADMIN can create accounts with the SUPER_ADMIN role
    const assignedRoleRows = await query<any[]>(
      `SELECT role_code FROM role_master WHERE id = ?`,
      [Number(role_id)]
    );
    if (
      assignedRoleRows.length > 0 &&
      assignedRoleRows[0].role_code === "SUPER_ADMIN" &&
      payload.roleCode !== "SUPER_ADMIN"
    ) {
      return NextResponse.json(
        { error: "Access denied. Only Super Administrators can create Super Administrator accounts." },
        { status: 403 }
      );
    }

    // Validate password complexity
    const passwordValidation = validatePasswordCriteria(password);
    if (!passwordValidation.isValid) {
      return NextResponse.json(
        { error: passwordValidation.errors[0] || "Password does not meet enterprise security criteria." },
        { status: 400 }
      );
    }

    // Check duplicate email
    const existingEmail = await query<any[]>(
      `SELECT id FROM user_master WHERE LOWER(email) = ? AND deleted_at IS NULL LIMIT 1`,
      [trimmedEmail]
    );
    if (existingEmail.length > 0) {
      return NextResponse.json({ error: `User with email "${trimmedEmail}" already exists.` }, { status: 409 });
    }

    // Check duplicate employee code
    const existingCode = await query<any[]>(
      `SELECT id FROM user_master WHERE employee_code = ? AND deleted_at IS NULL LIMIT 1`,
      [trimmedEmpCode]
    );
    if (existingCode.length > 0) {
      return NextResponse.json(
        { error: `User with employee code "${trimmedEmpCode}" already exists.` },
        { status: 409 }
      );
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Insert user
    const insertResult: any = await query(
      `
      INSERT INTO user_master (
        employee_code, full_name, email, password_hash, phone, department, active, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `,
      [
        trimmedEmpCode,
        full_name.trim(),
        trimmedEmail,
        passwordHash,
        phone?.trim() || null,
        department?.trim() || "General Engineering",
        active ? 1 : 0,
        payload.userId,
      ]
    );

    const newUserId = insertResult.insertId;

    // Assign role in lab_user_role
    await query(
      `
      INSERT INTO lab_user_role (lab_id, user_id, role_id, is_primary, created_by, created_at)
      VALUES (?, ?, ?, 1, ?, NOW())
      `,
      [lab_id ? Number(lab_id) : 1, newUserId, Number(role_id), payload.userId]
    );

    // Audit Log
    await query(
      `
      INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, action_details, created_at)
      VALUES (?, ?, 'USER_CREATED', 'user_master', ?, ?, ?, NOW())
      `,
      [
        lab_id ? Number(lab_id) : 1,
        payload.userId,
        newUserId,
        trimmedEmpCode,
        JSON.stringify({
          full_name: full_name.trim(),
          email: trimmedEmail,
          role_id: Number(role_id),
        }),
      ]
    );

    return NextResponse.json({
      success: true,
      user_id: newUserId,
      message: `User account for ${full_name.trim()} created successfully.`,
    });
  } catch (error: any) {
    console.error("Error creating user:", error);
    return NextResponse.json({ error: error.message || "Failed to create user account" }, { status: 500 });
  }
}
