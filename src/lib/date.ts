export const IST_TIMEZONE = "Asia/Kolkata";
export const IST_OFFSET_MS = 330 * 60 * 1000; // +05:30

/**
 * Parses a date or naive SQL/ISO datetime string in IST (+05:30).
 * Strings that already include a timezone offset (Z or +/-HH:MM) are parsed as-is.
 */
export function parseIstDate(input: string | Date): Date {
  if (input instanceof Date) return input;
  const s = String(input).trim();
  if (!s) return new Date(NaN);

  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(s)) {
    return new Date(s);
  }

  // Date-only string YYYY-MM-DD -> treat as midnight IST
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return new Date(`${s}T00:00:00+05:30`);
  }

  // Naive datetime string "YYYY-MM-DD HH:mm:ss" or "YYYY-MM-DDTHH:mm" -> treat as IST
  const normalized = s.includes("T") ? s : s.replace(" ", "T");
  return new Date(`${normalized}+05:30`);
}

/**
 * Formats a Date instant as a MySQL DATETIME string (YYYY-MM-DD HH:mm:ss) in IST (+05:30),
 * regardless of the host/container OS timezone.
 */
export function toIstSqlDatetime(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const y = ist.getUTCFullYear();
  const m = pad(ist.getUTCMonth() + 1);
  const d = pad(ist.getUTCDate());
  const hh = pad(ist.getUTCHours());
  const mm = pad(ist.getUTCMinutes());
  const ss = pad(ist.getUTCSeconds());
  return `${y}-${m}-${d} ${hh}:${mm}:${ss}`;
}

/**
 * Formats a Date instant as YYYY-MM-DD in IST (+05:30).
 */
export function toIstDateString(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${ist.getUTCFullYear()}-${pad(ist.getUTCMonth() + 1)}-${pad(ist.getUTCDate())}`;
}
