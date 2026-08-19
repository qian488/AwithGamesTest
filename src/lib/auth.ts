import crypto from "crypto";

const SECRET = process.env.AUTH_SECRET || "dev-secret-change-me";

export function makeSessionCookie(): string {
  const ts = Date.now().toString();
  const sig = crypto.createHmac("sha256", SECRET).update(ts).digest("hex");
  return `${ts}.${sig}`;
}

export function verifySession(token: string | undefined): boolean {
  if (!token) return false;
  const [ts, sig] = token.split(".");
  if (!ts || !sig) return false;
  const expected = crypto.createHmac("sha256", SECRET).update(ts).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isAuthed(req: Request): boolean {
  const cookie = req.headers.get("cookie") || "";
  const m = cookie.match(/awith-admin=([^;]+)/);
  return verifySession(m ? decodeURIComponent(m[1]) : undefined);
}
