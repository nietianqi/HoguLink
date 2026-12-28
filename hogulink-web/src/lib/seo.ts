import { cache } from 'react';
import type { Metadata } from 'next';
import type { Locale, MobileBootstrap } from '@hogulink/contracts';
import { serverApi } from './api';
import { indexingOpen, pageMetadata, type PageSeo } from './seo-model';

/**
 * The single gate for robots.txt, sitemaps and every page's robots tag. Sample data never opens it.
 * An unreachable API throws, so crawlers see a temporary error rather than a removal signal.
 */
export const siteIndexable = cache(
  async () =>
    indexingOpen() && (await serverApi<MobileBootstrap>('public/h5/bootstrap')).demo === false,
);

export async function seo(
  locale: Locale,
  path: string,
  page: PageSeo,
  index = true,
): Promise<Metadata> {
  return pageMetadata(locale, path, page, { open: await siteIndexable(), index });
}
