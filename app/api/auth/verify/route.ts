import { NextResponse } from "next/server";
import { getPool, isDbConfigured } from "@/lib/db";

// Marks an account as email-verified after the code step succeeds.
export async function POST(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED" }, { status: 503 });
  }
  try {
    const { email } = await request.json();
    const pool = await getPool();
    await pool.query("UPDATE users SET is_verified = 1 WHERE email = ?", [
      String(email || "").trim().toLowerCase(),
    ]);
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Database error" },
      { status: 500 }
    );
  }
}
