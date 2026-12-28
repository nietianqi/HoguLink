import type { Listing, Locale } from '@hogulink/contracts';
import type { PublicStore } from './api';
import type { ModePrice } from './consumer-model';
import { areas, areaName, languageNames, money, t } from './i18n';
import type { PageSeo } from './seo-model';
import { areaPlaces } from './landing-i18n';

type Copy = Record<Locale, PageSeo>;
const list = (l: Locale, items: string[]) =>
  items.join(l === 'en' ? ', ' : l === 'ja' ? '・' : '、');
const allAreas = (l: Locale) =>
  list(
    l,
    Object.keys(areas).map((a) => areaName(l, a)),
  );

/** Titles describe relaxation bookings only: no treatment claims and no licensed-massage wording. */
const pages = {
  home: {
    ja: {
      title: '東京の出張リラクゼーション予約｜ホテル・自宅へ',
      description: `東京都心（${allAreas('ja')}）の出張・訪問リラクゼーション。エリア・対応言語・日時から選び、指名料と交通費を含む料金を予約前に確認できます。`,
    },
    en: {
      title: 'In-room relaxation in Tokyo: hotels and homes',
      description:
        'Book a relaxation therapist to your hotel room or home in central Tokyo. Compare by area, language and time, and see every fee before you book.',
    },
    'zh-cn': {
      title: '东京上门放松服务预约｜酒店与住宅',
      description: `预约东京都心（${allAreas('zh-cn')}）的放松服务。按地区、服务语言和时间挑选技师与店铺，指名费和交通费在预约前列明。`,
    },
  },
  services: {
    ja: {
      title: 'リラクゼーションのメニューと料金',
      description:
        '東京のリラクゼーションを時間・エリア・対応言語で比較。出張と来店の料金や指名料、交通費を確認して、店舗とセラピスト、日時を選べます。',
    },
    en: {
      title: 'Relaxation services and prices in Tokyo',
      description:
        'Compare Tokyo relaxation services by duration, area and language. Check home visit and in-store prices, travel fees and therapist options before booking.',
    },
    'zh-cn': {
      title: '东京放松项目与价格',
      description:
        '按时长、地区和服务语言比较东京放松项目。核对上门与到店价格、指名费和交通费，再选择店铺、技师和时间。',
    },
  },
  therapists: {
    ja: {
      title: '東京のリラクゼーションセラピスト一覧',
      description:
        '東京都心に対応するリラクゼーションセラピストを、エリア・対応言語・空き時間・料金から探せます。所属店舗と料金の内訳を確認してから予約できます。',
    },
    en: {
      title: 'Relaxation therapists in Tokyo',
      description:
        'Find a relaxation therapist in central Tokyo by area, language, available time and price. Check their shop and the full price before you book.',
    },
    'zh-cn': {
      title: '东京放松技师',
      description:
        '按地区、服务语言、可约时间和价格查找东京都心的放松技师，预约前可核对所属店铺和费用明细。',
    },
  },
  shops: {
    ja: {
      title: '東京のリラクゼーション店舗一覧',
      description:
        '東京のリラクゼーション店舗を対応エリアと料金で比較。担当者を店舗に任せる場合は指名料がかかりません。運営事業者と受付時間も確認できます。',
    },
    en: {
      title: 'Relaxation shops in Tokyo',
      description:
        'Compare relaxation shops in Tokyo by area and price. Let the shop choose your therapist with no nomination fee, and check who operates each shop.',
    },
    'zh-cn': {
      title: '东京放松服务店铺',
      description:
        '按服务地区和价格比较东京的放松服务店铺。由店铺安排技师不收指名费，还可以查看经营主体和受理时间。',
    },
  },
  discover: {
    ja: {
      title: '店舗とセラピストの近況・予約ガイド',
      description:
        '東京のリラクゼーション店舗とセラピストの近況、予約前に知っておきたい料金と手順、よくある質問をまとめています。',
    },
    en: {
      title: 'Shop updates, therapist notes and booking guides',
      description:
        'Updates from relaxation shops and therapists in Tokyo, answers to common questions, and guides to fees and booking.',
    },
    'zh-cn': {
      title: '店铺动态、技师手记与预约指南',
      description: '查看东京放松服务店铺与技师的近况、常见问答，以及预约前需要了解的费用和流程。',
    },
  },
  relaxation: {
    ja: {
      title: '出張リラクゼーションとは｜料金・予約の流れ',
      description:
        '出張（訪問）リラクゼーションは、セラピストがご自宅やホテルに伺うサービスです。東京での時間別の料金と予約の流れをご案内します。治療・医療行為は行いません。',
    },
    en: {
      title: 'How in-room relaxation works in Tokyo: prices and steps',
      description:
        'A relaxation therapist comes to your hotel room or home in Tokyo. See prices by duration and how booking works. This is not medical treatment.',
    },
    'zh-cn': {
      title: '什么是上门放松？价格与预约流程',
      description:
        '上门放松是由技师前往你的住宅或酒店提供的放松服务。了解东京各时长的价格和预约流程。本服务不提供医疗或治疗。',
    },
  },
} satisfies Record<string, Copy>;
export const pageCopy = (l: Locale, page: keyof typeof pages): PageSeo => pages[page][l];

/** A therapist can have a smaller service area than the shop that employs them. */
export function servedAreas(store: PublicStore, modes: ModePrice['mode'][]) {
  const areas = new Set(
    modes.includes('HOME_VISIT') && store.homeVisitsEnabled !== false ? store.areas : [],
  );
  if (modes.includes('IN_STORE') && store.venue?.status === 'APPROVED' && store.venue.enabled)
    areas.add(store.venue.area);
  return [...areas];
}
const cheapest = (prices: ModePrice[]) => [...prices].sort((a, b) => a.total - b.total)[0];
/** The same "from" price the page shows, or nothing when no service is open. */
export function fromPrice(l: Locale, prices: ModePrice[]) {
  const p = cheapest(prices);
  if (!p) return '';
  const total = money(l, p.total);
  return l === 'ja'
    ? `${p.durationMinutes}分 ${total}〜。`
    : l === 'en'
      ? `From ${total} for ${p.durationMinutes} minutes.`
      : `${p.durationMinutes}分钟 ${total} 起。`;
}
function facts(l: Locale, store: PublicStore, languages: string[], prices: ModePrice[]) {
  const places = list(
    l,
    servedAreas(
      store,
      prices.map((p) => p.mode),
    ).map((a) => areaName(l, a)),
  );
  const spoken = list(
    l,
    languages.map((x) => languageNames[x] ?? x),
  );
  return [
    places && `${t(l, 'coverage')}${l === 'en' ? ': ' : '：'}${places}${l === 'en' ? '.' : '。'}`,
    fromPrice(l, prices),
    spoken && `${t(l, 'language')}${l === 'en' ? ': ' : '：'}${spoken}${l === 'en' ? '.' : '。'}`,
  ]
    .filter(Boolean)
    .join(l === 'en' ? ' ' : '');
}

export function therapistCopy(
  l: Locale,
  listing: Listing,
  store: PublicStore,
  prices: ModePrice[],
): PageSeo {
  const [name, shop] = [listing.name[l], store.name[l]];
  return {
    title:
      l === 'ja'
        ? `${name}｜${shop}のセラピスト`
        : l === 'en'
          ? `${name}, relaxation therapist at ${shop}`
          : `${name}｜${shop} 放松技师`,
    description: `${facts(l, store, listing.languages, prices)} ${listing.description[l]}`.trim(),
  };
}

export function shopCopy(
  l: Locale,
  store: PublicStore,
  languages: string[],
  prices: ModePrice[],
): PageSeo {
  const served = servedAreas(
    store,
    prices.map((p) => p.mode),
  );
  const near = list(
    l,
    served.slice(0, 2).map((a) => areaName(l, a)),
  );
  const more = served.length > 2;
  const name = store.name[l];
  const place =
    l === 'ja'
      ? `${near}${more ? 'ほか' : ''}`
      : l === 'en'
        ? `relaxation in ${near}${more ? ' and more' : ''}`
        : `${near}${more ? '等地' : ''}放松服务`;
  return {
    title: near ? (l === 'en' ? `${name}: ${place}` : `${name}｜${place}`) : name,
    description:
      `${facts(l, store, languages, prices)} ${store.storefront?.tagline[l] || store.description?.[l] || ''}`.trim(),
    image: store.storefront?.cover?.url,
  };
}

export function areaCopy(
  l: Locale,
  area: string,
  counts: { therapists: number; shops: number },
  prices: ModePrice[],
): PageSeo {
  const place = areaName(l, area);
  const { therapists: n, shops: m } = counts;
  const near = areaPlaces(l, area).slice(0, 2);
  return l === 'ja'
    ? {
        title: `${place}（${list(l, near)}）の出張リラクゼーション`,
        description: `${place}（${list(l, areaPlaces(l, area))}など）に訪問できるセラピスト${n}名、${m}店舗をご紹介。${fromPrice(l, prices)}対応言語と日時を選び、ご自宅やホテルへの訪問を予約できます。`,
      }
    : l === 'en'
      ? {
          title: `Relaxation in ${place} (${list(l, near)}), Tokyo`,
          description: `${n} ${n === 1 ? 'therapist' : 'therapists'} from ${m} ${m === 1 ? 'shop' : 'shops'} can visit homes and hotels in ${place}, including ${near.join(' and ')}. ${fromPrice(l, prices)}`,
        }
      : {
          title: `东京${place}（${list(l, near)}）上门放松服务`,
          description: `${place}（${list(l, areaPlaces(l, area))}等）现有${n}位技师、${m}家店铺可上门服务。${fromPrice(l, prices)}核对服务语言、时间和费用后，即可预约到家中或酒店。`,
        };
}
