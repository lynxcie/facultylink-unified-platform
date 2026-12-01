import { NextResponse } from "next/server";
import { getPool, isDbConfigured, normalizeIdNumber, DbUserRow } from "@/lib/db";
import { verifyPassword } from "@/lib/cryptoSecurity";
import type { RowDataPacket } from "mysql2";

export async function POST(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED" }, { status: 503 });
  }
  try {
    const body = await request.json();
    const query = String(body.emailOrId || "").trim().toLowerCase();
    const password = String(body.password || "");

    const pool = await getPool();
    const [rows] = await pool.query<(DbUserRow & RowDataPacket)[]>(
      "SELECT * FROM users WHERE email = ? OR id_number_norm = ? OR SUBSTRING_INDEX(email, '@', 1) = ? LIMIT 1",
      [query, normalizeIdNumber(query), query]
    );
    const row = rows[0];

    if (!row) {
      return NextResponse.json({ success: false, code: "NOT_FOUND" }, { status: 404 });
    }

    const ok = await verifyPassword(password, row.password_hash, row.password_salt);
    if (!ok) {
      return NextResponse.json({ success: false, code: "BAD_PASSWORD" }, { status: 401 });
    }
    if (!row.is_verified) {
      return NextResponse.json(
        {
          success: false,
          code: "NOT_VERIFIED",
          email: row.email,
          user: {
            id: row.id,
            name: row.name,
            email: row.email,
            role: row.role,
            idNumber: row.id_number,
            department: row.department,
          },
        },
        { status: 403 }
      );
    }
    if (row.is_active === 0) {
      return NextResponse.json({ success: false, code: "DEACTIVATED" }, { status: 403 });
    }

    // The selected sign-in tab (student / faculty / admin) must match the account's role
    const requestedRole = String(body.role || "");
    if (requestedRole && requestedRole !== row.role) {
      return NextResponse.json(
        { success: false, code: "ROLE_MISMATCH", actualRole: row.role },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        idNumber: row.id_number,
        department: row.department,
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, code: "DB_ERROR", message: error instanceof Error ? error.message : "Database error" },
      { status: 500 }
    );
  }
}
