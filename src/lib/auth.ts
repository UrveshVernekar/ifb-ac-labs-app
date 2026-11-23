import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { RoleCode } from "@/types";

export const AUTH_COOKIE_NAME = "ifb_auth_token";
const JWT_SECRET_STRING = process.env.JWT_SECRET || "ifb-ac-labs-super-secret-jwt-key-2026-production-token-hash";
const JWT_KEY = new TextEncoder().encode(JWT_SECRET_STRING);

export interface TokenPayload {
  userId: number;
  email: string;
  employeeCode: string;
  fullName: string;
  department: string;
  roleCode: RoleCode;
  roleName: string;
  labId: number | null;
  isSuperAdmin: boolean;
}

export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
  criteria: {
    minLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
}

/**
 * Validates password based on strict enterprise criteria:
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 * - At least one special character
 */
export function validatePasswordCriteria(password: string): PasswordValidationResult {
  const criteria = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };

  const errors: string[] = [];
  if (!criteria.minLength) errors.push("Password must be at least 8 characters");
  if (!criteria.hasUppercase) errors.push("Password must contain at least one uppercase letter");
  if (!criteria.hasLowercase) errors.push("Password must contain at least one lowercase letter");
  if (!criteria.hasNumber) errors.push("Password must contain at least one number");
  if (!criteria.hasSpecial) errors.push("Password must contain at least one special character");

  return {
    isValid: errors.length === 0,
    errors,
    criteria,
  };
}

/**
 * Signs a JWT token valid for 7 days
 */
export async function signJwtToken(payload: TokenPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(JWT_KEY);
}

/**
 * Verifies a JWT token (works in both Node.js & Edge Middleware)
 */
export async function verifyJwtToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_KEY);
    return payload as unknown as TokenPayload;
  } catch {
    return null;
  }
}

/**
 * Hashes a plaintext password
 */
export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

/**
 * Compares plaintext password against a hash
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}
