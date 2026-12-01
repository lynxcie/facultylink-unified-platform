import { NextResponse } from "next/server";
import { getPool, isDbConfigured } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export interface PublicDbUser {
  id: string;
  name: string;
  email: string;
  idNumber: string;
  role: "student" | "faculty" | "admin";
  department: string;
  isVerified: boolean;
  isApproved: boolean;
  isPublic: boolean;
  status: "Active" | "Deactivated";
  bio?: string;
  subjects?: string;
  expertise?: string;
  qualifications?: string;
  createdAt: string;
}

interface UserListRow extends RowDataPacket {
  id: string;
  name: string;
  email: string;
  id_number: string;
  role: "student" | "faculty" | "admin";
  department: string;
  is_verified: number;
  is_active: number;
  is_approved: number;
  is_public: number;
  bio: string | null;
  subjects: string | null;
  expertise: string | null;
  qualifications: string | null;
  created_at: Date | string;
}

export async function GET() {
  if (!isDbConfigured()) {
    return NextResponse.json(
      { success: false, code: "DB_NOT_CONFIGURED", users: [] },
      { status: 503 }
    );
  }

  try {
    const pool = await getPool();
    const [rows] = await pool.query<UserListRow[]>(
      `SELECT id, name, email, id_number, role, department, is_verified, is_active, is_approved, is_public, bio, subjects, expertise, qualifications, created_at
       FROM users
       ORDER BY created_at DESC`
    );

    const users: PublicDbUser[] = rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      idNumber: r.id_number,
      role: r.role,
      department: r.department,
      isVerified: Boolean(r.is_verified),
      isApproved: Boolean(r.is_approved),
      isPublic: r.is_public !== 0,
      status: r.is_active === 0 ? "Deactivated" : "Active",
      bio: r.bio || undefined,
      subjects: r.subjects || undefined,
      expertise: r.expertise || undefined,
      qualifications: r.qualifications || undefined,
      createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
    }));

    return NextResponse.json({ success: true, users });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Database error",
        users: [],
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  if (!isDbConfigured()) {
    return NextResponse.json({ success: false, code: "DB_NOT_CONFIGURED" }, { status: 503 });
  }

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ success: false, message: "Missing user id." }, { status: 400 });
    }

    const updates: string[] = [];
    const values: (number | string)[] = [];

    if (body.status === "Active" || body.status === "Deactivated") {
      updates.push("is_active = ?");
      values.push(body.status === "Active" ? 1 : 0);
    }
    if (typeof body.isApproved === "boolean") {
      updates.push("is_approved = ?");
      values.push(body.isApproved ? 1 : 0);
    }
    if (typeof body.isPublic === "boolean") {
      updates.push("is_public = ?");
      values.push(body.isPublic ? 1 : 0);
    }

    if (updates.length === 0) {
      return NextResponse.json({ success: false, message: "No fields to update." }, { status: 400 });
    }

    const pool = await getPool();
    if (body.status === "Deactivated") {
      const [targetRows] = await pool.query<(RowDataPacket & { role: string })[]>(
        "SELECT role FROM users WHERE id = ? LIMIT 1",
        [id]
      );
      if (targetRows[0]?.role === "admin") {
        return NextResponse.json(
          { success: false, message: "Administrator accounts cannot be deactivated." },
          { status: 400 }
        );
      }
    }

    values.push(id);
    await pool.query(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, values);

    return NextResponse.json({ success: true, id });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: error instanceof Error ? error.message : "Database error",
      },
      { status: 500 }
    );
  }
}
