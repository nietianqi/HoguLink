import type { MetadataRoute } from 'next';
import { siteIndexable } from '@/lib/seo';
import { robotsRules } from '@/lib/seo-model';

// The switch belongs to the running server, not to the build that produced it.
export const dynamic = 'force-dynamic';
export default async function robots(): Promise<MetadataRoute.Robots> {
  return robotsRules(await siteIndexable());
}
