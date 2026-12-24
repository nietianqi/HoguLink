import { sitemapIndex } from '@/lib/sitemap';

// Next freezes a route with this name at build time; the switch belongs to the running server.
export const dynamic = 'force-dynamic';
export function GET() {
  return sitemapIndex();
}
