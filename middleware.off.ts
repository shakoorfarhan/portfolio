import { NextRequest, NextResponse } from "next/server";

const PROTECTED = ['/dashboard', '/employer', '/app']; // add folders that require auth

export function middleware(req: NextRequest) {
    const sid = req.cookies.get(process.env.SESSION_COOKIE_NAME || 'sid')?.value;
    // Allow API routes + public pages
    if (req.nextUrl.pathname.startsWith('/api')) return NextResponse.next();
    if (!PROTECTED.some(p => req.nextUrl.pathname.startsWith(p))) return NextResponse.next();
    // If no session cookie, redirect to login
    if (!sid) {
      const url = new URL('/login', req.url);
      url.searchParams.set('next', req.nextUrl.pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }
  
  export const config = {
    matcher: ['/((?!_next|favicon.ico|assets).*)'],
  };