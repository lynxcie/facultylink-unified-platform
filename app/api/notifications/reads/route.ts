import { NextResponse } from "next/server";
import { getPool, isDbConfigured } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

interface ReadRow extends RowDataPacket {
  notif_key: string;
}

export async function GET(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED", keys: [] }, { status: 503 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId")?.trim();
    if (!userId) {
      return NextResponse.json({ success: false, message: "Missing userId.", keys: [] }, { status: 400 });
    }

    const pool = await getPool();
    const [rows] = await pool.query<ReadRow[]>(
      "SELECT notif_key FROM notification_reads WHERE user_id = ?",
      [userId]
    );
    return NextResponse.json({ success: true, keys: rows.map((r) => r.notif_key) });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Database error", keys: [] },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const userId = String(body.userId || "").trim();
    const rawKeys: unknown[] = Array.isArray(body.keys) ? body.keys : [];
    const keys = Array.from(
      new Set(
        rawKeys
          .map((k) => String(k || "").trim())
          .filter((k) => k.length > 0 && k.length <= 190)
      )
    ).slice(0, 500);

    if (!userId) {
      return NextResponse.json({ success: false, message: "Missing userId." }, { status: 400 });
    }
    if (keys.length === 0) {
      return NextResponse.json({ success: true, saved: 0 });
    }

    const pool = await getPool();
    const placeholders = keys.map(() => "(?, ?)").join(", ");
    const params: string[] = [];
    for (const k of keys) {
      params.push(userId, k);
    }

    await pool.query(
      `INSERT IGNORE INTO notification_reads (user_id, notif_key) VALUES ${placeholders}`,
      params
    );

    return NextResponse.json({ success: true, saved: keys.length });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : "Database error" },
      { status: 500 }
    );
  }
}
