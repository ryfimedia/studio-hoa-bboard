
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getUserFromSession } from '@/app/auth/actions';

// Use the Node.js runtime for this middleware
export const unstable_allowDynamic = [
  // This is required for the `firebase-admin` package to work
  '**/node_modules/firebase-admin/lib/app/credential-internal.js',
]

const PROTECTED_ROUTES = ['/dashboard', '/admin', '/settings'];
const AUTH_ROUTES = ['/login', 'register'];

export async function middleware(request: NextRequest) {
  const user = await getUserFromSession();
  const { pathname } = request.nextUrl

  if (PROTECTED_ROUTES.some(path => pathname.startsWith(path)) && !user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (AUTH_ROUTES.some(path => pathname.startsWith(path)) && user) {
     return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  // Role-based access for /admin
  if (pathname.startsWith('/admin') && user?.role !== 'board' && user?.role !== 'owner') {
     return NextResponse.redirect(new URL('/dashboard?error=unauthorized', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
