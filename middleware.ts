import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_SESION, verificarTokenSesion } from '@/lib/http/sesion';

const RUTAS_PUBLICAS = ['/login', '/offline', '/manifest.webmanifest', '/sw.js'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Permitir estáticos, API pública de login y rutas públicas
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/icons') ||
    pathname === '/hero-bg.jpg' ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/api/') ||
    RUTAS_PUBLICAS.some((r) => pathname === r || pathname.startsWith(`${r}/`))
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_SESION)?.value;
  if (!token) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  const valido = await verificarTokenSesion(token);
  if (!valido) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)']
};
