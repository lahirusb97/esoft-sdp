import { NextResponse, type NextRequest } from "next/server";

/**
 * Quick redirect for visitors without a session cookie. The API does the real
 * checks. This relies on the cookie reaching both apps, which holds on
 * localhost and on subdomains configured to share it.
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has("access_token")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard", "/profile", "/notifications", "/patient/:path*", "/doctor/:path*", "/reception/:path*", "/admin/:path*"],
};
