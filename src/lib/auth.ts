
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import db from "@/lib/db";

export const SESSION_COOKIE = "jv_admin_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [algorithm, salt, hash] = stored.split("$");

    if (algorithm !== "scrypt" || !salt || !hash) return false;

    const expected = Buffer.from(hash, "hex");
    const actual = scryptSync(password, salt, expected.length);

    return expected.length === actual.length &&
      timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function hashSession(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createSessionToken(): string {
  return randomBytes(32).toString("hex");
}

export async function getAdminSession(token: string) {
  const tokenHash = hashSession(token);

  const [rows] = await db.execute(
    `SELECT u.id, u.name, u.email, u.role
     FROM admin_sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?
       AND s.expires_at > NOW()
       AND u.status = 'active'
     LIMIT 1`,
    [tokenHash]
  );

  return (rows as {
    id: number;
    name: string;
    email: string;
    role: string;
  }[])[0] ?? null;
}
