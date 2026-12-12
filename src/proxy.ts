import { NextResponse, type NextRequest } from "next/server";
import { isConfigured, SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

/**
 * The tool is PUBLIC: homepage, /api/fetch, /privacy, /terms, /docs
 * need no login. Only /admin is protected (optional admin page).
 * If admin env vars are missing, /admin shows a setup note instead.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith("/admin")) {
    return NextResponse.next();
  }
  if (!isConfigured()) {
    return NextResponse.next(); // admin page renders the setup note
  }
  const authed = verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (authed) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
