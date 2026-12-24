import { serverApi, type Catalog } from './api';
import { siteIndexable } from './seo';
import {
  sitemapIndexXml,
  sitemapNames,
  sitemapPaths,
  urlsetXml,
  type SitemapName,
} from './sitemap-model';

const xml = (body: string) =>
  new Response(body, {
    headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'no-store' },
  });
/** Sample people and shops must never enter a real search index: a closed site lists no pages. */
const catalog = async () =>
  (await siteIndexable())
    ? serverApi<Catalog>('public/staff-listings?fulfillmentMode=ALL')
    : undefined;

export async function sitemapXml(kind: SitemapName) {
  const open = await catalog();
  return xml(urlsetXml(open ? sitemapPaths(kind, open) : []));
}
/** Once open, sections without any page are left out; Search Console reports empty files as errors. */
export async function sitemapIndex() {
  const open = await catalog();
  return xml(
    sitemapIndexXml(
      open ? sitemapNames.filter((name) => sitemapPaths(name, open).length) : sitemapNames,
    ),
  );
}
