import {NextResponse} from "next/server";
import {COOKIE, cookieOptions, makeSession, passwordOk} from "../../../../lib/admin-auth.mjs";
import {allow, clientIp, sameOrigin} from "../../../../lib/security.mjs";

export async function POST(request) {
  if (!sameOrigin(request)) return NextResponse.json({error: "Not allowed."}, {status: 403});
  const ip = clientIp(request);
  if (!allow("login:" + ip, 5, 15 * 60 * 1000)) {
    return NextResponse.json({error: "Too many attempts. Try again in 15 minutes."}, {status: 429});
  }
  const body = await request.json().catch(() => null);
  await new Promise(r => setTimeout(r, 400)); // slow down guessing
  if (!passwordOk(body?.password)) return NextResponse.json({error: "Wrong password."}, {status: 401});
  const res = NextResponse.json({ok: true});
  res.cookies.set(COOKIE, makeSession(), cookieOptions);
  return res;
}
