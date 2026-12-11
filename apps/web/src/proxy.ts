import { type NextRequest, NextResponse } from "next/server";

/**
 * Optimistic gate for the signed-in area: no session cookie, no entry.
 * The real check happens on the API for every request (and in the app shell), because a cookie
 * can be present but expired. Cookie names follow Better Auth's `viq` prefix.
 */
export function proxy(request: NextRequest) {
  const hasSession =
    request.cookies.has("viq.session_token") || request.cookies.has("__Secure-viq.session_token");
  if (!hasSession) {
    const url = new URL("/sign-in", request.url);
    url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*"],
};
