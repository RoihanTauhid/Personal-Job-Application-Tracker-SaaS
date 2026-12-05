import { NextResponse, type NextRequest } from "next/server";

// Lightweight navigation helper; authoritative authentication & authorization is enforced by the Go backend.
export function middleware(request: NextRequest) {
  return NextResponse.next({
    request: {
      headers: request.headers,
    },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
