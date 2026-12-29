import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "session";
const DAYS = 90;

function env(name: string, minLength: number) {
  const v = process.env[name] ?? "";
  if (v.length < minLength) throw new Error(`${name} must be at least ${minLength} characters`);
  return v;
}

export const members = () =>
  (process.env.MEMBERS || "Chồng,Vợ").split(",").map((s) => s.trim()).filter(Boolean);

const same = (a: string, b: string) => {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
};

// The password is part of the key, so changing it signs everyone out.
const sign = (body: string) =>
  createHmac("sha256", env("SESSION_SECRET", 32) + env("APP_PASSWORD", 1)).update(body).digest("hex");

export const isConfigured = () =>
  Boolean(process.env.APP_PASSWORD) && (process.env.SESSION_SECRET ?? "").length >= 32;

// Stray spaces or line breaks are easy to paste into a hosting dashboard.
export const checkPassword = (input: string) => same(input.trim(), env("APP_PASSWORD", 1).trim());

export async function startSession(user: string) {
  const body = Buffer.from(JSON.stringify({ user, exp: Date.now() + DAYS * 864e5 })).toString("base64url");
  (await cookies()).set(COOKIE, `${body}.${sign(body)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: DAYS * 86400,
    path: "/",
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function requireUser(): Promise<string> {
  const [body, sig] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  if (body && sig && same(sig, sign(body))) {
    const s = JSON.parse(Buffer.from(body, "base64url").toString());
    if (s.exp > Date.now() && members().includes(s.user)) return s.user;
  }
  redirect("/login");
}

export const shortcutToken = (user: string) => sign(`shortcut:${user}`);

export const memberFromToken = (token: string) =>
  members().find((m) => same(token, shortcutToken(m))) ?? null;
