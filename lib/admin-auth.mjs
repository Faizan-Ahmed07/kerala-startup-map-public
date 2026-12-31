import {createHmac, timingSafeEqual} from "node:crypto";

export const COOKIE = "ksm_admin";
const TTL = 8 * 3600;
const secret = () => process.env.ADMIN_TOKEN || "";
const sign = v => createHmac("sha256", "ksm-session:" + secret()).update(v).digest("base64url");

export function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}
export const passwordOk = p => secret().length >= 12 && typeof p === "string" && safeEqual(p, secret());
export function makeSession() {
  const exp = String(Math.floor(Date.now() / 1000) + TTL);
  return exp + "." + sign(exp);
}
export function isAdmin(request) {
  const c = request.cookies.get(COOKIE)?.value;
  if (!c || secret().length < 12) return false;
  const [exp, sig] = c.split(".");
  return Boolean(exp && sig && safeEqual(sig, sign(exp)) && Number(exp) > Date.now() / 1000);
}
export const cookieOptions = {httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: TTL};
