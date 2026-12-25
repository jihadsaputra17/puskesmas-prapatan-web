import { NextResponse } from "next/server";

export function middleware() {
  const response = NextResponse.next();

  // Terapkan CSP dan header keamanan lainnya di lingkungan produksi
  if (process.env.NODE_ENV === "production") {
    const cspHeader = `
      default-src 'self';
      script-src 'self' 'unsafe-inline';
      style-src 'self' 'unsafe-inline';
      img-src 'self' https: blob: data:;
      font-src 'self' data:;
      connect-src 'self' https:;
      object-src 'none';
      base-uri 'self';
      form-action 'self';
      frame-src 'self' https://www.google.com https://drive.google.com https://docs.google.com https://*.googleusercontent.com;
      frame-ancestors 'none';
      block-all-mixed-content;
      upgrade-insecure-requests;
    `;

    response.headers.set(
      "Content-Security-Policy",
      cspHeader.replace(/\s{2,}/g, " ").trim(),
    );

    response.headers.set("Referrer-Policy", "origin-when-cross-origin");
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-DNS-Prefetch-Control", "on");
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload",
    );
  }

  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
