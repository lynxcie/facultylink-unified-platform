/**
 * Shared date & time helpers for consultation slots and booking validation.
 * Anchored to Asia/Manila (UTC+8, CHMSU Philippines) so browser and Vercel UTC servers
 * always agree on "today" and whether a consultation slot is in the past.
 */

const CAMPUS_TZ = "Asia/Manila";
const CAMPUS_OFFSET = "+08:00";

export function getTodayDateString(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CAMPUS_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value || "2026";
  const m = parts.find((p) => p.type === "month")?.value || "01";
  const d = parts.find((p) => p.type === "day")?.value || "01";
  return `${y}-${m}-${d}`;
}

/** Converts "9:00 AM", "2:30 PM", or "14:30" into 24h "HH:mm". Returns null if invalid. */
export function to24HourTime(raw: string): string | null {
  const s = raw.trim().toUpperCase();
  const m24 = /^(\d{1,2}):(\d{2})$/.exec(s);
  if (m24) {
    const h = Number(m24[1]);
    const min = Number(m24[2]);
    if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
      return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
    }
    return null;
  }
  const m12 = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/.exec(s);
  if (m12) {
    let h = Number(m12[1]);
    const min = Number(m12[2]);
    const ampm = m12[3];
    if (h < 1 || h > 12 || min < 0 || min > 59) return null;
    if (ampm === "PM" && h !== 12) h += 12;
    if (ampm === "AM" && h === 12) h = 0;
    return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  }
  return null;
}

/** Formats 24h "HH:mm" to "9:00 AM" / "2:30 PM". */
export function formatTime12h(hhmm: string): string {
  const norm = to24HourTime(hhmm);
  if (!norm) return hhmm;
  const [hStr, mStr] = norm.split(":");
  const h24 = Number(hStr);
  const ampm = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mStr} ${ampm}`;
}

/** Formats "YYYY-MM-DD" to readable date like "Fri, Nov 27, 2026". */
export function formatSlotDateDisplay(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!m) return ymd;
  const dt = new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00${CAMPUS_OFFSET}`);
  return dt.toLocaleDateString("en-US", {
    timeZone: CAMPUS_TZ,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Returns true if the given YYYY-MM-DD + startTime (Asia/Manila UTC+8) is in the past (<= now). */
export function isSlotInPast(slotDate: string, startTime: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(slotDate.trim());
  const normTime = to24HourTime(startTime);
  if (!m || !normTime) return false;
  const slotDt = new Date(`${m[1]}-${m[2]}-${m[3]}T${normTime}:00${CAMPUS_OFFSET}`);
  return slotDt.getTime() <= Date.now();
}

/** Returns true if endTime is strictly after startTime. */
export function isEndAfterStart(startTime: string, endTime: string): boolean {
  const s = to24HourTime(startTime);
  const e = to24HourTime(endTime);
  if (!s || !e) return false;
  return e > s;
}
