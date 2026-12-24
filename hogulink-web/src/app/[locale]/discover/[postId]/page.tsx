import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { DiscoveryDetail } from '@hogulink/contracts';
import { asLocale } from '@/lib/i18n';
import { serverApi, ServerApiError } from '@/lib/api';
import { discoveryApiParams, discoveryQuery } from '@/lib/discovery-feed-model';
import { pt } from '@/lib/discovery-post-i18n';
import { seo } from '@/lib/seo';
import { DiscoveryPostPage, DiscoveryUnavailable } from '@/components/discovery-post';
const loadPost = cache((path: string) => serverApi<DiscoveryDetail>(path));
const postPath = (id: string, raw: Record<string, string | string[] | undefined>) =>
  `public/discovery/${encodeURIComponent(id)}?${discoveryApiParams(discoveryQuery(raw), 'detail')}`;
/** Community posts are good to share but stay out of search: they are not reviewed as articles. */
export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; postId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await params,
    l = asLocale(p.locale);
  const detail = await loadPost(postPath(p.postId, await searchParams)).catch(() => null);
  if (!detail) return { title: pt(l, 'detail'), robots: { index: false, follow: true } };
  const { title, summary } = detail.post;
  return {
    ...(await seo(
      l,
      `/discover/${p.postId}`,
      { title: title[l], description: summary?.[l] || title[l], type: 'article' },
      false,
    )),
    robots: { index: false, follow: true },
  };
}
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; postId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await params,
    l = asLocale(p.locale),
    q = discoveryQuery(await searchParams);
  let detail: DiscoveryDetail;
  try {
    detail = await loadPost(postPath(p.postId, await searchParams));
  } catch (e) {
    if (e instanceof ServerApiError && e.status === 404) notFound();
    return <DiscoveryUnavailable locale={l} />;
  }
  return <DiscoveryPostPage locale={l} detail={detail} q={q} />;
}
