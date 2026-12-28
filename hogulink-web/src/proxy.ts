import { NextResponse, type NextRequest } from 'next/server';
import { LOCALE_COOKIE, localeRedirect, preferredLocale } from './lib/locale-model';
export function proxy(request: NextRequest) {
  const chosen = request.cookies.get(LOCALE_COOKIE)?.value;
  const preferred = preferredLocale(chosen, request.headers.get('accept-language'));
  const target = localeRedirect(request.nextUrl.pathname, preferred);
  if (target) {
    const url = request.nextUrl.clone();
    url.pathname = target.pathname;
    const redirect = NextResponse.redirect(url, target.permanent ? 308 : 307);
    // The answer depends on the visitor, so no shared cache may keep it.
    redirect.headers.set('Cache-Control', 'private, no-store');
    redirect.headers.set('Vary', 'Accept-Language, Cookie');
    return redirect;
  }
  const h = new Headers(request.headers);
  h.delete('x-hogu-preferred-locale');
  if (preferred) h.set('x-hogu-preferred-locale', preferred);
  h.set('x-hogu-locale', request.nextUrl.pathname.split('/')[1] || 'ja');
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    // Introduction videos are served by the API; blob: lets the uploader read a chosen file locally.
    "media-src 'self' blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
  h.set('x-nonce', nonce);
  h.set('Content-Security-Policy', csp);
  const response = NextResponse.next({ request: { headers: h } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}
export const config = {
  matcher: ['/((?!v1|_next|favicon.ico|images|og/|portraits|calm-room.svg|sitemap|robots.txt).*)'],
};
