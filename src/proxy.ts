import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, verifySessionToken } from "@/lib/auth";

const PROTECTED_PAGES = ["/dashboard", "/post", "/media", "/autodm", "/settings"];
const PROTECTED_APIS = ["/api/drive/", "/api/instagram/", "/api/rules", "/api/status", "/api/auth/change-password"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Always allow Meta webhook verification & events
  if (pathname.startsWith("/api/webhooks/")) {
    return NextResponse.next();
  }

  const isProtectedPage = PROTECTED_PAGES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  const isProtectedApi = PROTECTED_APIS.some((p) => pathname.startsWith(p));

  if (!isProtectedPage && !isProtectedApi) {
    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    if (isProtectedApi) {
      return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
    }
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/post/:path*", "/media/:path*", "/autodm/:path*", "/settings/:path*", "/api/:path*"],
};
