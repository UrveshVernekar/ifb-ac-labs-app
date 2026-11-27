import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { AUTH_COOKIE_NAME, verifyJwtToken, hashPassword, validatePasswordCriteria } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const payload = token ? await verifyJwtToken(token) : null;

    if (!payload || (payload.roleCode !== "SUPER_ADMIN" && payload.roleCode !== "INC")) {
      return NextResponse.json({ error: "Access denied. Administrator privileges required." }, { status: 403 });
    }

    const { id } = await params;
    const targetUserId = Number(id);
    if (!targetUserId || isNaN(targetUserId)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    // Verify user exists and retrieve their role
    const userRows = await query<any[]>(
      `
      SELECT 
        u.id, 
        u.employee_code, 
        u.full_name, 
        u.email,
        rm.role_code
      FROM user_master u
      LEFT JOIN lab_user_role lur ON u.id = lur.user_id AND (lur.is_primary = 1 OR lur.is_primary IS NULL)
      LEFT JOIN role_master rm ON lur.role_id = rm.id
      WHERE u.id = ? AND u.deleted_at IS NULL
      `,
      [targetUserId]
    );
    if (!userRows.length) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    const targetUser = userRows[0];

    // SECURITY LOCK: Super Admin accounts can only be modified by Super Admins
    if (targetUser.role_code === "SUPER_ADMIN" && payload.roleCode !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Access denied. Super Administrator accounts are locked and can only be modified by a Super Administrator." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { action } = body;

    // 1. ACTION: RESET PASSWORD
    if (action === "reset_password") {
      const { new_password } = body;
      if (!new_password) {
        return NextResponse.json({ error: "New password is required" }, { status: 400 });
      }

      const validation = validatePasswordCriteria(new_password);
      if (!validation.isValid) {
        return NextResponse.json(
          { error: validation.errors[0] || "Password does not meet enterprise security requirements." },
          { status: 400 }
        );
      }

      const newHash = await hashPassword(new_password);
      await query(
        `UPDATE user_master SET password_hash = ?, updated_by = ?, updated_at = NOW() WHERE id = ?`,
        [newHash, payload.userId, targetUserId]
      );

      // Audit Log
      await query(
        `
        INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, action_details, created_at)
        VALUES (?, ?, 'PASSWORD_RESET', 'user_master', ?, ?, ?, NOW())
        `,
        [
          payload.labId || 1,
          payload.userId,
          targetUserId,
          targetUser.employee_code,
          JSON.stringify({ message: `Password reset by administrator ${payload.fullName}` }),
        ]
      );

      return NextResponse.json({
        success: true,
        message: `Password for ${targetUser.full_name} (${targetUser.employee_code}) has been reset successfully.`,
      });
    }

    // 2. ACTION: TOGGLE ACTIVE
    if (action === "toggle_active") {
      const { active } = body;
      const newActive = active === 1 || active === true ? 1 : 0;

      if (targetUserId === payload.userId && newActive === 0) {
        return NextResponse.json(
          { error: "You cannot deactivate your own administrative account." },
          { status: 400 }
        );
      }

      await query(
        `UPDATE user_master SET active = ?, updated_by = ?, updated_at = NOW() WHERE id = ?`,
        [newActive, payload.userId, targetUserId]
      );

      await query(
        `
        INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, action_details, created_at)
        VALUES (?, ?, 'USER_STATUS_CHANGE', 'user_master', ?, ?, ?, NOW())
        `,
        [
          payload.labId || 1,
          payload.userId,
          targetUserId,
          targetUser.employee_code,
          JSON.stringify({ active: newActive }),
        ]
      );

      return NextResponse.json({
        success: true,
        active: newActive,
        message: `Account for ${targetUser.full_name} is now ${newActive === 1 ? "Active" : "Disabled"}.`,
      });
    }

    // 3. EDIT USER DETAILS
    const {
      full_name,
      employee_code,
      email,
      phone,
      department,
      role_id,
      lab_id,
      active,
    } = body;

    const trimmedEmail = email ? email.trim().toLowerCase() : targetUser.email;
    const trimmedEmpCode = employee_code ? employee_code.trim() : targetUser.employee_code;

    // Check duplicate email if changed
    if (trimmedEmail !== targetUser.email) {
      const dupEmail = await query<any[]>(
        `SELECT id FROM user_master WHERE LOWER(email) = ? AND id != ? AND deleted_at IS NULL LIMIT 1`,
        [trimmedEmail, targetUserId]
      );
      if (dupEmail.length > 0) {
        return NextResponse.json({ error: `Email "${trimmedEmail}" is already used by another account.` }, { status: 409 });
      }
    }

    // Check duplicate employee code if changed
    if (trimmedEmpCode !== targetUser.employee_code) {
      const dupCode = await query<any[]>(
        `SELECT id FROM user_master WHERE employee_code = ? AND id != ? AND deleted_at IS NULL LIMIT 1`,
        [trimmedEmpCode, targetUserId]
      );
      if (dupCode.length > 0) {
        return NextResponse.json({ error: `Employee code "${trimmedEmpCode}" is already in use.` }, { status: 409 });
      }
    }

    // Role elevation guard: lower roles cannot grant SUPER_ADMIN role
    if (role_id && payload.roleCode !== "SUPER_ADMIN") {
      const targetRoleRows = await query<any[]>(
        `SELECT role_code FROM role_master WHERE id = ?`,
        [Number(role_id)]
      );
      if (targetRoleRows.length > 0 && targetRoleRows[0].role_code === "SUPER_ADMIN") {
        return NextResponse.json(
          { error: "Access denied. Only Super Administrators can assign the Super Admin role." },
          { status: 403 }
        );
      }
    }

    await query(
      `
      UPDATE user_master 
      SET 
        full_name = COALESCE(?, full_name),
        employee_code = COALESCE(?, employee_code),
        email = COALESCE(?, email),
        phone = ?,
        department = COALESCE(?, department),
        active = COALESCE(?, active),
        updated_by = ?,
        updated_at = NOW()
      WHERE id = ?
      `,
      [
        full_name?.trim() || null,
        trimmedEmpCode || null,
        trimmedEmail || null,
        phone?.trim() || null,
        department?.trim() || null,
        typeof active === "number" || typeof active === "boolean" ? (active ? 1 : 0) : null,
        payload.userId,
        targetUserId,
      ]
    );

    // Update primary role / lab in lab_user_role if provided
    if (role_id) {
      const existingLur = await query<any[]>(
        `SELECT id FROM lab_user_role WHERE user_id = ? AND is_primary = 1 LIMIT 1`,
        [targetUserId]
      );

      if (existingLur.length > 0) {
        await query(
          `UPDATE lab_user_role SET role_id = ?, lab_id = ? WHERE id = ?`,
          [Number(role_id), lab_id ? Number(lab_id) : 1, existingLur[0].id]
        );
      } else {
        await query(
          `INSERT INTO lab_user_role (lab_id, user_id, role_id, is_primary, created_by, created_at) VALUES (?, ?, ?, 1, ?, NOW())`,
          [lab_id ? Number(lab_id) : 1, targetUserId, Number(role_id), payload.userId]
        );
      }
    }

    // Audit Log
    await query(
      `
      INSERT INTO audit_log (lab_id, user_id, action_name, entity_name, entity_id, reference_no, action_details, created_at)
      VALUES (?, ?, 'USER_UPDATED', 'user_master', ?, ?, ?, NOW())
      `,
      [
        payload.labId || 1,
        payload.userId,
        targetUserId,
        trimmedEmpCode,
        JSON.stringify({ full_name, email: trimmedEmail, role_id }),
      ]
    );

    return NextResponse.json({
      success: true,
      message: `User ${targetUser.full_name} updated successfully.`,
    });
  } catch (error: any) {
    console.error("Error updating user:", error);
    return NextResponse.json({ error: error.message || "Failed to update user" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
    const payload = token ? await verifyJwtToken(token) : null;

    if (!payload || payload.roleCode !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Access denied. Only Super Administrators can delete accounts." }, { status: 403 });
    }

    const { id } = await params;
    const targetUserId = Number(id);

    if (targetUserId === payload.userId) {
      return NextResponse.json({ error: "You cannot delete your own administrative account." }, { status: 400 });
    }

    await query(
      `UPDATE user_master SET deleted_at = NOW(), active = 0, updated_by = ?, updated_at = NOW() WHERE id = ?`,
      [payload.userId, targetUserId]
    );

    return NextResponse.json({
      success: true,
      message: "User account deactivated and archived.",
    });
  } catch (error: any) {
    console.error("Error deleting user:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
