
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// This middleware is now simplified to prevent redirect loops.
// All authentication gating is handled by the AuthGate component in client-side layouts.
export function middleware(request: NextRequest) {
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
