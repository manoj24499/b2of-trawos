import { NextResponse, type NextRequest } from "next/server";

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

// 1. Cross-site request check: a state-changing API call must come from this site's own pages.
//    Cookies are SameSite already; this is a second layer and also covers the bearer-token kiosk calls.
// 2. Sensitive pages and APIs are never cached by the browser or a shared proxy.
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/") && MUTATING.has(req.method)) {
    const origin = req.headers.get("origin");
    if (origin) {
      let host: string | null = null;
      try { host = new URL(origin).host; } catch { /* malformed */ }
      const own = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
      if (!host || host !== own) return NextResponse.json({ error: "Request blocked." }, { status: 403 });
    } else if (req.headers.get("sec-fetch-site") === "cross-site") {
      return NextResponse.json({ error: "Request blocked." }, { status: 403 });
    }
  }
  const res = NextResponse.next();
  if (pathname.startsWith("/api/") || pathname.startsWith("/admin") || pathname.startsWith("/parent") || pathname.startsWith("/kiosk")) {
    res.headers.set("Cache-Control", "no-store");
  }
  return res;
}

export const config = { matcher: ["/api/:path*", "/admin/:path*", "/parent/:path*", "/kiosk/:path*"] };
