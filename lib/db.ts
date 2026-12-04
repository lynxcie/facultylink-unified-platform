import mysql from "mysql2/promise";
import { generateSalt, hashPassword } from "@/lib/cryptoSecurity";

/**
 * MySQL connection + automatic schema setup (server-side only).
 * Configure via .env.local: DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME.
 */

export function isDbConfigured(): boolean {
  return Boolean(process.env.DB_HOST && process.env.DB_NAME);
}

const globalForDb = globalThis as unknown as {
  __facultylinkPool?: mysql.Pool | null;
  __facultylinkSchemaReady?: Promise<void> | null;
};

async function init(): Promise<void> {
  const name = process.env.DB_NAME as string;
  if (!/^[A-Za-z0-9_-]+$/.test(name)) {
    throw new Error("DB_NAME may only contain letters, numbers, underscores, and hyphens.");
  }

  const host = (process.env.DB_HOST || "").trim();
  const isLocalHost = host === "127.0.0.1" || host === "localhost";
  const useSsl =
    process.env.DB_SSL === "true" || (process.env.DB_SSL !== "false" && !isLocalHost);

  const base: mysql.ConnectionOptions = {
    host,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    connectTimeout: 10000,
    ...(useSsl ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: false } } : {}),
  };

  // Create the database if it does not exist yet (skip gracefully on managed cloud hosts where DB is pre-created)
  try {
    const bootstrap = await mysql.createConnection(base);
    await bootstrap.query(
      `CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await bootstrap.end();
  } catch {
    // Managed cloud providers (e.g., Aiven, TiDB Cloud, Railway) often pre-create the DB without CREATE DATABASE privilege
  }

  const pool = mysql.createPool({
    ...base,
    database: name,
    connectionLimit: 10,
    enableKeepAlive: true,
  });
  globalForDb.__facultylinkPool = pool;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(64) PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      email VARCHAR(190) NOT NULL,
      id_number VARCHAR(64) NOT NULL,
      id_number_norm VARCHAR(64) NOT NULL,
      role ENUM('student','faculty','admin') NOT NULL,
      department VARCHAR(190) NOT NULL,
      password_hash VARCHAR(128) NOT NULL,
      password_salt VARCHAR(64) NOT NULL,
      is_verified TINYINT(1) NOT NULL DEFAULT 0,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      is_approved TINYINT(1) NOT NULL DEFAULT 0,
      is_public TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_users_email (email),
      UNIQUE KEY uq_users_id_number (id_number_norm)
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  // Upgrade existing tables with any newly added columns
  for (const colSql of [
    "ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1",
    "ALTER TABLE users ADD COLUMN is_approved TINYINT(1) NOT NULL DEFAULT 0",
    "ALTER TABLE users ADD COLUMN is_public TINYINT(1) NOT NULL DEFAULT 1",
    "ALTER TABLE users ADD COLUMN bio TEXT NULL",
    "ALTER TABLE users ADD COLUMN subjects VARCHAR(500) NULL",
    "ALTER TABLE users ADD COLUMN expertise VARCHAR(500) NULL",
    "ALTER TABLE users ADD COLUMN qualifications VARCHAR(500) NULL",
  ]) {
    try {
      await pool.query(colSql);
    } catch (err: unknown) {
      if ((err as { code?: string }).code !== "ER_DUP_FIELDNAME") {
        throw err;
      }
    }
  }

  // Seed the first System Administrator ONLY when ADMIN_PASSWORD is provided via environment variables.
  // No credentials are stored in source code. Existing databases keep their current admin (INSERT IGNORE).
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminPassword) {
    const adminEmail = (process.env.ADMIN_EMAIL || "admin@facultylink.local").trim().toLowerCase();
    const adminName = (process.env.ADMIN_NAME || "System Administrator").trim();
    const adminIdNumber = (process.env.ADMIN_ID_NUMBER || "ADMIN0001").trim();
    const adminSalt = generateSalt();
    const adminHash = await hashPassword(adminPassword, adminSalt);
    await pool.query(
      `INSERT IGNORE INTO users
        (id, name, email, id_number, id_number_norm, role, department, password_hash, password_salt, is_verified, is_active, is_approved, is_public)
       VALUES
        ('usr-admin-0001', ?, ?, ?, ?, 'admin', 'Academic Affairs Administration', ?, ?, 1, 1, 1, 1)`,
      [adminName, adminEmail, adminIdNumber, normalizeIdNumber(adminIdNumber), adminHash, adminSalt]
    );
  }

  // Faculty consultation availability slots
  await pool.query(`
    CREATE TABLE IF NOT EXISTS faculty_slots (
      id VARCHAR(64) PRIMARY KEY,
      faculty_id VARCHAR(64) NOT NULL,
      faculty_name VARCHAR(150) NOT NULL,
      slot_date VARCHAR(20) NOT NULL,
      start_time VARCHAR(10) NOT NULL,
      end_time VARCHAR(10) NOT NULL,
      location VARCHAR(190) NOT NULL DEFAULT 'Faculty Office',
      status ENUM('Available','Booked') NOT NULL DEFAULT 'Available',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_faculty_slot (faculty_id, slot_date, start_time, end_time)
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  // Student consultation booking requests
  await pool.query(`
    CREATE TABLE IF NOT EXISTS consultation_requests (
      id VARCHAR(64) PRIMARY KEY,
      student_id VARCHAR(64) NOT NULL,
      student_name VARCHAR(150) NOT NULL,
      student_email VARCHAR(190) NOT NULL,
      faculty_id VARCHAR(64) NOT NULL,
      faculty_name VARCHAR(150) NOT NULL,
      department VARCHAR(190) NOT NULL,
      slot_id VARCHAR(64) NULL,
      slot_date VARCHAR(20) NOT NULL,
      start_time VARCHAR(10) NOT NULL,
      end_time VARCHAR(10) NOT NULL,
      location VARCHAR(190) NOT NULL,
      topic VARCHAR(255) NOT NULL,
      description TEXT,
      status ENUM('Pending','Approved','Declined','Alternative Time Proposed','Completed','Cancelled') NOT NULL DEFAULT 'Pending',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  // Request-linked real-time messages between Student and Faculty
  await pool.query(`
    CREATE TABLE IF NOT EXISTS consultation_messages (
      id VARCHAR(64) PRIMARY KEY,
      request_id VARCHAR(64) NOT NULL,
      sender_id VARCHAR(64) NOT NULL,
      sender_role ENUM('student','faculty') NOT NULL,
      sender_name VARCHAR(150) NOT NULL,
      message TEXT NOT NULL,
      is_read TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_messages_request (request_id, created_at)
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  // Upgrade existing consultation_messages table with is_read if missing
  try {
    await pool.query("ALTER TABLE consultation_messages ADD COLUMN is_read TINYINT(1) NOT NULL DEFAULT 0");
  } catch (err: unknown) {
    if ((err as { code?: string }).code !== "ER_DUP_FIELDNAME") {
      throw err;
    }
  }

  // Student feedback stored directly on the consultation request
  for (const colSql of [
    "ALTER TABLE consultation_requests ADD COLUMN feedback_rating TINYINT NULL",
    "ALTER TABLE consultation_requests ADD COLUMN feedback_comment TEXT NULL",
    "ALTER TABLE consultation_requests ADD COLUMN feedback_at TIMESTAMP NULL",
  ]) {
    try {
      await pool.query(colSql);
    } catch (err: unknown) {
      if ((err as { code?: string }).code !== "ER_DUP_FIELDNAME") {
        throw err;
      }
    }
  }

  // Faculty-published learning materials
  await pool.query(`
    CREATE TABLE IF NOT EXISTS learning_resources (
      id VARCHAR(64) PRIMARY KEY,
      faculty_id VARCHAR(64) NOT NULL,
      faculty_name VARCHAR(150) NOT NULL,
      type ENUM('Reference link','Notes','Document') NOT NULL DEFAULT 'Reference link',
      title VARCHAR(255) NOT NULL,
      description TEXT,
      subject VARCHAR(255) NOT NULL,
      url VARCHAR(1000) NOT NULL DEFAULT '',
      status ENUM('Published','Draft') NOT NULL DEFAULT 'Published',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_resources_faculty (faculty_id)
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  // Faculty-published assessments (questions stored as JSON text)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS learning_assessments (
      id VARCHAR(64) PRIMARY KEY,
      faculty_id VARCHAR(64) NOT NULL,
      faculty_name VARCHAR(150) NOT NULL,
      subject VARCHAR(255) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      questions LONGTEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_assessments_faculty (faculty_id)
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  // Student assessment attempts / scores (latest attempt per student + assessment)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS assessment_attempts (
      id VARCHAR(64) PRIMARY KEY,
      assessment_id VARCHAR(64) NOT NULL,
      assessment_title VARCHAR(255) NOT NULL,
      student_id VARCHAR(64) NOT NULL,
      student_name VARCHAR(150) NOT NULL,
      faculty_id VARCHAR(64) NOT NULL,
      faculty_name VARCHAR(150) NOT NULL,
      score VARCHAR(20) NOT NULL,
      completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_attempt (assessment_id, student_id),
      INDEX idx_attempts_faculty (faculty_id),
      INDEX idx_attempts_student (student_id)
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  // Per-user notification read state
  await pool.query(`
    CREATE TABLE IF NOT EXISTS notification_reads (
      user_id VARCHAR(64) NOT NULL,
      notif_key VARCHAR(190) NOT NULL,
      read_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, notif_key)
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  // One-time 6-digit password reset codes (15-minute expiry, persisted for serverless)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS password_reset_codes (
      email VARCHAR(190) PRIMARY KEY,
      code VARCHAR(16) NOT NULL,
      expires_at BIGINT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);

  // Limit wrong guesses per reset code
  try {
    await pool.query("ALTER TABLE password_reset_codes ADD COLUMN attempts INT NOT NULL DEFAULT 0");
  } catch (err: unknown) {
    if ((err as { code?: string }).code !== "ER_DUP_FIELDNAME") {
      throw err;
    }
  }

  // One-time 6-digit email verification codes (verified on the server, never trusted from the browser)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS email_verification_codes (
      email VARCHAR(190) PRIMARY KEY,
      code VARCHAR(16) NOT NULL,
      expires_at BIGINT NOT NULL,
      attempts INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
  `);
}

export async function getPool(): Promise<mysql.Pool> {
  if (!globalForDb.__facultylinkSchemaReady) {
    globalForDb.__facultylinkSchemaReady = init().catch((err) => {
      globalForDb.__facultylinkSchemaReady = null; // allow retry after fixing config / starting MySQL
      globalForDb.__facultylinkPool = null;
      throw err;
    });
  }
  await globalForDb.__facultylinkSchemaReady;
  return globalForDb.__facultylinkPool as mysql.Pool;
}

export const normalizeIdNumber = (v: string) =>
  v.toLowerCase().replace(/[^a-z0-9]/g, "");

export interface DbUserRow {
  id: string;
  name: string;
  email: string;
  id_number: string;
  id_number_norm: string;
  role: "student" | "faculty" | "admin";
  department: string;
  password_hash: string;
  password_salt: string;
  is_verified: number;
  is_active?: number;
  is_approved?: number;
  is_public?: number;
  created_at?: string;
}
