
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const PROTECTED_ROUTES = ['/dashboard', '/admin', '/settings'];
const AUTH_ROUTES = ['/login', 'register'];

export async function middleware(request: NextRequest) {
  const sessionCookie = request.cookies.get('session');
  const { pathname } = request.nextUrl

  if (PROTECTED_ROUTES.some(path => pathname.startsWith(path)) && !sessionCookie) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (AUTH_ROUTES.some(path => pathname.startsWith(path)) && sessionCookie) {
     return NextResponse.redirect(new URL('/dashboard', request.url))
  }
  
  // Note: We cannot check for role here as it would require firebase-admin,
  // which is not available in the edge runtime.
  // The role-based protection will happen on the pages/layouts themselves,
  // which run in a Node.js environment on the server.

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}

export const runtime = 'nodejs';
