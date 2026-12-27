import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_DAYS = 30;
const MIN_PASSWORD_LENGTH = 12;
const MAX_FAILURES = 5;
// The client address comes from a header that can be forged, so all clients together have a limit too.
const MAX_FAILURES_TOTAL = 30;
const EVERYONE = "*";
const WINDOW_MS = 15 * 60_000;

const digest = (text: string) => createHash("sha256").update(text).digest();

/** The configured password, or undefined when it is missing or too short to be safe. */
export function adminPassword(value = process.env["ADMIN_PASSWORD"]): string | undefined {
  const password = value?.trim();
  return password && password.length >= MIN_PASSWORD_LENGTH ? password : undefined;
}

export function isSamePassword(given: string, password: string): boolean {
  return timingSafeEqual(digest(given.trim()), digest(password));
}

// Signed with a key made from the password, so changing the password signs everyone out.
const sign = (expires: string, password: string) =>
  createHmac("sha256", digest(`bianco-admin:${password}`)).update(expires).digest("base64url");

export function createSession(password: string, now = Date.now()): string {
  const expires = String(now + SESSION_DAYS * 86_400_000);
  return `${expires}.${sign(expires, password)}`;
}

export function isValidSession(token: unknown, password: string, now = Date.now()): boolean {
  if (typeof token !== "string") return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature || !(Number(expires) > now)) return false;
  return timingSafeEqual(digest(signature), digest(sign(expires, password)));
}

const failures = new Map<string, { count: number; until: number }>();

export function isLockedOut(client: string, now = Date.now()): boolean {
  const reached = (key: string, limit: number) => {
    const entry = failures.get(key);
    return Boolean(entry && entry.until > now && entry.count >= limit);
  };
  return reached(client, MAX_FAILURES) || reached(EVERYONE, MAX_FAILURES_TOTAL);
}

export function recordFailure(client: string, now = Date.now()): void {
  for (const [key, entry] of failures) if (entry.until <= now) failures.delete(key);
  for (const key of [client, EVERYONE]) {
    const entry = failures.get(key);
    if (entry) entry.count += 1;
    else failures.set(key, { count: 1, until: now + WINDOW_MS });
  }
}
