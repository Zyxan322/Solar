import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // matches Max-Age=28800
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

const env = (name: string) => (process.env[name] ?? "").trim();

const digest = (v: string) => createHash("sha256").update(v).digest();
const safeEqual = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

const sign = (payload: string) =>
  createHmac("sha256", env("ADMIN_SESSION_SECRET")).update(payload).digest("base64url");

export function verifyAdminCredentials(identifier: string, password: string): boolean {
  const username = env("ADMIN_USERNAME");
  const email = env("ADMIN_EMAIL");
  const adminPassword = env("ADMIN_PASSWORD");
  if (!adminPassword || (!username && !email)) return false; // env not configured

  const id = identifier.trim().toLowerCase();
  const idOk =
    (username && id === username.toLowerCase()) || (email && id === email.toLowerCase());
  return Boolean(idOk) && safeEqual(password, adminPassword);
}

export function createSession(): string {
  const payload = `admin.${Date.now() + SESSION_TTL_MS}`;
  return `${payload}.${sign(payload)}`;
}

export function getSession(request: Request): { role: "admin" } | null {
  if (!env("ADMIN_SESSION_SECRET")) return null;
  const cookie = request.headers.get("cookie") ?? "";
  const token = cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith("admin_session="))
    ?.slice("admin_session=".length);
  if (!token) return null;

  const [role, expires, sig] = token.split(".");
  if (!role || !expires || !sig) return null;
  if (!safeEqual(sig, sign(`${role}.${expires}`))) return null;
  if (Number(expires) < Date.now()) return null;
  return { role: "admin" };
}

// Best-effort rate limiting (per serverless instance only)
const failures = new Map<string, { count: number; first: number }>();

export function getLoginRateLimit(identifier: string): number {
  const rec = failures.get(identifier.toLowerCase());
  if (!rec) return 0;
  if (Date.now() - rec.first > WINDOW_MS) {
    failures.delete(identifier.toLowerCase());
    return 0;
  }
  return rec.count >= MAX_ATTEMPTS
    ? Math.ceil((rec.first + WINDOW_MS - Date.now()) / 1000)
    : 0;
}

export function recordLoginFailure(identifier: string) {
  const key = identifier.toLowerCase();
  const rec = failures.get(key);
  if (!rec || Date.now() - rec.first > WINDOW_MS) failures.set(key, { count: 1, first: Date.now() });
  else rec.count++;
}

export function clearLoginFailures(identifier: string) {
  failures.delete(identifier.toLowerCase());
}