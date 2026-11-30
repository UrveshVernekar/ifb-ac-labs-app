import { NextRequest, NextResponse } from "next/server";
import { verifyJwtToken, AUTH_COOKIE_NAME } from "@/lib/auth";

// Public path prefixes and exact paths
const PUBLIC_PATHS = [
  "/login",
  "/api/auth/login",
  "/api/auth/logout",
  "/favicon.ico",
];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Skip Next.js internal static assets
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // 2. Check if route is public
  const isPublicPath = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith("/api/auth/"));

  // 3. Extract and verify auth token from cookie
  const token = req.cookies.get(AUTH_COOKIE_NAME)?.value;
  const verifiedPayload = token ? await verifyJwtToken(token) : null;
  const isAuthenticated = Boolean(verifiedPayload);

  // 4. If user is authenticated and navigating to /login, redirect to dashboard
  if (pathname === "/login") {
    if (isAuthenticated) {
      const dashboardUrl = req.nextUrl.clone();
      dashboardUrl.pathname = "/";
      dashboardUrl.search = "";
      return NextResponse.redirect(dashboardUrl);
    }
    return NextResponse.next();
  }

  // 5. If route is public, allow access
  if (isPublicPath) {
    return NextResponse.next();
  }

  // 6. If user is NOT authenticated on a protected route:
  if (!isAuthenticated) {
    // API routes return 401 Unauthorized JSON
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Unauthorized. Please log in to access this resource." },
        { status: 401 }
      );
    }

    // Page routes redirect to /login with return URL
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/login";
    if (pathname !== "/") {
      loginUrl.searchParams.set("from", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // 7. User is authenticated, proceed
  const response = NextResponse.next();

  // Attach verified user ID and role in headers for downstream Server Components / APIs if needed
  if (verifiedPayload) {
    response.headers.set("x-user-id", String(verifiedPayload.userId));
    response.headers.set("x-user-role", verifiedPayload.roleCode);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
