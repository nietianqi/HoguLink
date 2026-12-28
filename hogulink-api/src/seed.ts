import {
  locales,
  listingSupports,
  type Actor,
  type Listing,
  type Offering,
  type Store,
  type StoreBookingRulesInput,
} from '@hogulink/contracts';
import type { Repository } from './repository.js';
import type { Engine } from './engine.js';
const local = (ja: string, en: string, zh: string) => ({ ja, en, 'zh-cn': zh });
export const stores: Store[] = [
  {
    id: 'store-nagi',
    merchantId: 'merchant-nagi',
    slug: 'nagi-tokyo',
    name: local('凪 リラクゼーション', 'Nagi Tokyo', '凪 · 东京'),
    legalName: '合同会社 Nagi Demo（架空の事業者）',
    acceptanceMode: 'AUTO_PREAUTHORIZED',
    active: true,
    approved: true,
    pspAccount: 'demo_acct_nagi',
    emergencyContact: 'demo_emergency_nagi',
    areas: ['shinjuku', 'shibuya', 'minato', 'chuo', 'taito'],
    plan: 'STANDARD',
    ruleVersion: 1,
    acceptanceRule: {
      version: 1,
      authorizedBy: 'demo-seed-owner',
      authorizedAt: Date.UTC(2026, 9, 17),
      active: true,
      instantEnabled: true,
      offeringIds: ['store-nagi-60', 'store-nagi-90', 'store-nagi-120'],
      listingIds: ['listing-aoi', 'listing-ren', 'listing-mio'],
      areas: ['shinjuku', 'shibuya', 'minato', 'chuo', 'taito'],
      startHour: 0,
      endHour: 24,
      minTotal: 0,
      maxTotal: 200000,
      dailyLimit: 1000,
    },
    legalAddress: '東京都新宿区（デモ用住所）',
    contact: 'nagi@example.invalid',
  },
  {
    id: 'store-sora',
    merchantId: 'merchant-sora',
    slug: 'sora-wellness',
    name: local('そら ウェルネス', 'Sora Wellness', '空 · 舒缓空间'),
    legalName: 'Sora Demo 個人事業（架空の事業者）',
    acceptanceMode: 'SOLO',
    active: true,
    approved: true,
    pspAccount: 'demo_acct_sora',
    emergencyContact: 'demo_emergency_sora',
    areas: ['shibuya', 'minato', 'shinjuku'],
    plan: 'TRIAL',
    ruleVersion: 1,
    ownerStaffId: 'staff-haru',
    legalAddress: '東京都渋谷区（デモ用住所）',
    contact: 'sora@example.invalid',
  },
  {
    id: 'store-mori',
    merchantId: 'merchant-mori',
    slug: 'mori-tokyo',
    name: local('森 リラクゼーション', 'Mori Tokyo', '森 · 东京'),
    legalName: '株式会社 Mori Demo（架空の事業者）',
    acceptanceMode: 'MANUAL',
    active: true,
    approved: true,
    pspAccount: 'demo_acct_mori',
    emergencyContact: 'demo_emergency_mori',
    areas: ['shinjuku', 'chuo', 'taito'],
    plan: 'ANNUAL',
    ruleVersion: 1,
    legalAddress: '東京都中央区（デモ用住所）',
    contact: 'mori@example.invalid',
  },
];
export const offerings: Offering[] = stores.flatMap((store, index) =>
  [60, 90, 120].map((duration) => ({
    id: `${store.id}-${duration}`,
    storeId: store.id,
    name: local('リラクゼーション', 'Relaxation session', '舒缓放松'),
    durationMinutes: duration,
    price: duration * (index === 1 ? 130 : 120),
    transportFee: 1000,
    version: 1,
    approved: true,
    regulatoryCategory: 'RELAXATION',
  })),
);
/** Additional fictional menus; kept separate so the original fixture remains stable. */
export const featuredDemoOfferings: Offering[] = [
  {
    id: 'store-mori-shoulder-60',
    storeId: 'store-mori',
    name: local('首・肩のリラクゼーション', 'Neck & shoulder relaxation', '肩颈舒缓'),
    durationMinutes: 60,
    price: 7800,
  },
  {
    id: 'store-mori-leg-60',
    storeId: 'store-mori',
    name: local('脚のリラクゼーション', 'Leg relaxation', '腿部舒缓'),
    durationMinutes: 60,
    price: 7600,
  },
  {
    id: 'store-mori-fullbody-90',
    storeId: 'store-mori',
    name: local('全身リラクゼーション', 'Full-body relaxation', '全身放松'),
    durationMinutes: 90,
    price: 11600,
  },
  {
    id: 'store-sora-light-60',
    storeId: 'store-sora',
    name: local('気軽なリラクゼーション', 'Everyday relaxation', '轻享放松'),
    durationMinutes: 60,
    price: 8200,
  },
  {
    id: 'store-sora-back-90',
    storeId: 'store-sora',
    name: local('背中のリラクゼーション', 'Back relaxation', '背部放松'),
    durationMinutes: 90,
    price: 11800,
  },
  {
    id: 'store-sora-deep-120',
    storeId: 'store-sora',
    name: local('ゆったりリラクゼーション', 'Unhurried relaxation', '深度舒缓'),
    durationMinutes: 120,
    price: 15800,
  },
].map((offering) => ({
  ...offering,
  transportFee: 1000,
  version: 1,
  approved: true,
  active: true,
  regulatoryCategory: 'RELAXATION',
}));
/** Separate seed marker lets existing demos acquire these lengths without reseeding old menus. */
export const durationDemoOfferings: Offering[] = [
  {
    id: 'store-mori-hand-45',
    storeId: 'store-mori',
    name: local('手と腕のリラクゼーション', 'Hand & arm relaxation', '手臂放松'),
    durationMinutes: 45,
    price: 5500,
  },
  {
    id: 'store-sora-shoulder-75',
    storeId: 'store-sora',
    name: local('肩と背中のリラクゼーション', 'Shoulder & back relaxation', '肩背舒缓'),
    durationMinutes: 75,
    price: 9800,
  },
  {
    id: 'store-mori-body-leg-105',
    storeId: 'store-mori',
    name: local('全身と脚のリラクゼーション', 'Full body & legs', '全身与腿部放松'),
    durationMinutes: 105,
    price: 13200,
  },
].map((item) => ({
  ...item,
  transportFee: 1000,
  version: 1,
  approved: true,
  active: true,
  regulatoryCategory: 'RELAXATION',
}));
const sharedIntroduction = local(
  '忙しい一日に、ひと息つく時間を。落ち着いたコミュニケーションで、ご希望を伺います。',
  'A calm moment in your day. We listen carefully and explain each step of your relaxation session.',
  '为忙碌的一天留一点休息时间。服务前充分沟通，并清楚说明服务内容。',
);
export const listings: Listing[] = [
  ['aoi', '葵', 'Aoi', '葵', 'store-nagi', ['ja', 'en', 'zh'], '#d8e9e1', false],
  ['ren', '蓮', 'Ren', '莲', 'store-nagi', ['ja', 'en'], '#e8e0d5', false],
  ['mio', '澪', 'Mio', '澪', 'store-nagi', ['ja', 'zh'], '#dce4ee', true],
  ['haru', 'はる', 'Haru', '晴', 'store-sora', ['ja', 'en'], '#eadedc', false],
  ['yuki', 'ゆき', 'Yuki', '雪', 'store-mori', ['ja', 'en', 'zh'], '#e3e4d8', false],
  ['saki', '咲', 'Saki', '咲', 'store-mori', ['ja', 'zh'], '#e9decc', false],
].map(([slug, ja, en, zh, storeId, languages, color, hotelOnly], i) => ({
  id: `listing-${slug}`,
  slug: `${slug}-tokyo`,
  staffId: `staff-${slug}`,
  storeId: storeId as string,
  name: local(ja as string, en as string, zh as string),
  description: { ...sharedIntroduction },
  languages: languages as string[],
  initials: (en as string).slice(0, 1),
  color: color as string,
  hotelOnly: hotelOnly as boolean,
  publicationStatus: 'PUBLISHED_INDEXABLE',
  membershipActive: true,
  portraitConsent: true,
  identityVerified: true,
  onDuty: i < 4,
  dutyUpdatedAt: Date.now(),
  offeringIds: offerings.filter((x) => x.storeId === storeId).map((x) => x.id),
  photo: `/portraits/${slug}.svg`,
}));
export async function seed(repo: Repository) {
  await repo.transaction(async (tx) => {
    if (await tx.get('meta', 'seed-v1')) return;
    for (const value of stores) {
      await tx.put('stores', value);
      if (value.acceptanceRule)
        await tx.put('acceptanceRules', {
          id: `${value.id}:v${value.acceptanceRule.version}`,
          storeId: value.id,
          ...value.acceptanceRule,
        });
    }
    for (const value of offerings) await tx.put('offerings', value);
    for (const value of listings) await tx.put('listings', value);
    await tx.put('meta', { id: 'seed-v1', createdAt: Date.now() });
  });
  // Demo-only: the fictional sample services have used their regular price since
  // before the demo began, so the promotion comparison rule can be demonstrated.
  await repo.transaction(async (tx) => {
    if (await tx.get('meta', 'demo-price-since-v1')) return;
    const since = Date.now() - 60 * 86_400_000;
    for (const sample of offerings) {
      const current = await tx.get<Offering>('offerings', sample.id);
      if (current && !current.priceSince && current.price === sample.price)
        await tx.put('offerings', { ...current, priceSince: since });
    }
    await tx.put('meta', { id: 'demo-price-since-v1', createdAt: Date.now() });
  });
}

/** Add once to the local demo without replacing edited menus, memberships or orders. */
export async function seedDemoServices(repo: Repository) {
  if ((process.env.APP_MODE ?? 'demo') !== 'demo' || process.env.SEED_DEMO_DATA === '0') return;
  await addDemoMenus(repo, 'demo-featured-services-v1', featuredDemoOfferings);
  await addDemoMenus(repo, 'demo-duration-services-v1', durationDemoOfferings);
}

async function addDemoMenus(repo: Repository, marker: string, batch: Offering[]) {
  await repo.transaction(async (tx) => {
    if (!(await tx.get('meta', 'seed-v1')) || (await tx.get('meta', marker))) return;
    const created: string[] = [];
    for (const sampleStore of stores) {
      const menus = batch.filter((o) => o.storeId === sampleStore.id);
      if (!menus.length) continue;
      const store = await tx.get<Store>('stores', sampleStore.id);
      if (
        !store?.active ||
        !store.approved ||
        store.homeVisitsEnabled === false ||
        store.merchantId !== sampleStore.merchantId ||
        store.slug !== sampleStore.slug
      )
        continue;
      const members: Listing[] = [];
      for (const sample of listings.filter((l) => l.storeId === store.id)) {
        const current = await tx.get<Listing>('listings', sample.id);
        if (
          current?.storeId === store.id &&
          current.staffId === sample.staffId &&
          current.membershipActive &&
          current.identityVerified &&
          current.portraitConsent &&
          current.publicationStatus === 'PUBLISHED_INDEXABLE' &&
          listingSupports(current, 'HOME_VISIT')
        )
          members.push(current);
      }
      if (!members.length) continue;
      const menuIds: string[] = [];
      for (const sample of menus) {
        const existing = await tx.get<Offering>('offerings', sample.id);
        if (existing && existing.storeId !== store.id) continue;
        if (!existing) {
          await tx.put('offerings', { ...sample, priceSince: Date.now() });
          created.push(sample.id);
          menuIds.push(sample.id);
        }
      }
      for (const member of members) {
        const offeringIds = [...new Set([...member.offeringIds, ...menuIds])];
        if (offeringIds.length !== member.offeringIds.length)
          await tx.put('listings', { ...member, offeringIds });
      }
    }
    await tx.put('meta', {
      id: marker,
      createdAt: Date.now(),
      offeringIds: created,
    });
  });
}

/**
 * Demo-only: one fictional shop runs a 7-day limited price once, through the same
 * merchant rules as a real shop, so the H5 offer UI has honest sample data.
 */
export async function seedDemoPromotion(engine: Engine) {
  const id = 'store-sora-90';
  const owner: Actor = {
    id: 'merchant-sora',
    role: 'MERCHANT',
    storeId: 'store-sora',
    verificationLevel: 1,
  };
  const done = await engine.repo.transaction((tx) => tx.get('meta', 'demo-promotion-v1'));
  if (done) return;
  const service = await engine.repo.transaction((tx) => tx.get<Offering>('offerings', id));
  if (service && !service.promotion)
    await engine.merchant.promotion(owner, id, {
      version: service.version,
      price: Math.round((service.price * 0.84) / 100) * 100,
      startsAt: engine.now(),
      endsAt: engine.now() + 7 * 86_400_000,
    });
  await engine.repo.transaction((tx) =>
    tx.put('meta', { id: 'demo-promotion-v1', createdAt: engine.now() }),
  );
}

/** Fictional profiles: style and languages only, never experience, qualifications or results. */
export const demoIntroductions: Record<string, Listing['description']> = {
  'listing-aoi': local(
    '日本語・英語・中国語で対応します。はじめての方には、当日の流れと力加減をひとつずつ確認しながら進めます。',
    'Speaks Japanese, English and Chinese. On a first visit, Aoi goes through the steps and the pressure with you one at a time.',
    '可以用日语、英语和中文沟通。第一次体验的顾客，会逐项说明流程并确认力度。',
  ),
  'listing-ren': local(
    '日本語と英語で対応します。会話は控えめに、静かに休みたい方のペースに合わせます。力加減はいつでも変えられます。',
    'Speaks Japanese and English. Ren keeps conversation light for guests who want quiet, and changes the pressure whenever you ask.',
    '可以用日语和英语沟通。服务中不多打扰，适合想安静休息的顾客，力度随时可以调整。',
  ),
  'listing-mio': local(
    '訪問先はホテルのみです。日本語と中国語で、来訪ルールと到着時刻を事前に確認してから伺います。',
    'Visits hotels only. In Japanese or Chinese, Mio confirms the visitor rules and arrival time before setting out.',
    '只上门到酒店。可以用日语和中文沟通，出发前会先确认酒店访客规定和到达时间。',
  ),
  'listing-haru': local(
    '一人で営むお店なので、ご予約から当日まで同じ担当者が対応します。日本語と英語で、時間の長さもご相談ください。',
    'A one-person shop, so the same therapist looks after you from booking to visit. Ask in Japanese or English which length suits your day.',
    '个人经营的小店，从预约到服务都由同一位技师负责。可以用日语和英语商量适合的时长。',
  ),
  'listing-yuki': local(
    '首・肩や脚など、ご希望の部位を中心に進めます。日本語・英語・中国語で、触れてほしくない場所も始める前に伺います。',
    'Focuses on the areas you choose, such as neck, shoulders or legs. In Japanese, English or Chinese, Yuki also asks beforehand what to avoid.',
    '以您想放松的部位为主，例如肩颈或腿部。可以用日语、英语和中文沟通，开始前也会确认需要避开的部位。',
  ),
  'listing-saki': local(
    '長めの時間でゆっくり過ごしたい方に。日本語と中国語で、準備から終了まで次の内容をお伝えしながら進めます。',
    'For guests who prefer a longer, unhurried session. In Japanese or Chinese, Saki tells you what comes next from start to finish.',
    '适合想用较长时间慢慢放松的顾客。可以用日语和中文沟通，从准备到结束都会提前说明下一步。',
  ),
};
export const demoShopDetails: Record<
  string,
  { description: Listing['description']; rules: Omit<StoreBookingRulesInput, 'version'> }
> = {
  'store-nagi': {
    description: local(
      '静かな対話とわかりやすいご案内を大切にする架空のデモ店舗です。夜遅い時間の出張にも対応します。',
      'A fictional demo shop built around quiet conversation and clear guidance, with visits until late evening.',
      '虚构的演示店铺，重视安静的沟通和清楚的说明，晚间较晚也可以上门。',
    ),
    rules: {
      nominationFee: 500,
      templateId: 'FLEXIBLE_2H',
      extensionRate: 3600,
      businessHours: { startMinute: 10 * 60, endMinute: 2 * 60 },
      timeSurcharges: [{ startMinute: 22 * 60, endMinute: 6 * 60, amount: 1500 }],
      areaTransportFees: { shinjuku: 1000, shibuya: 1000, minato: 1500, chuo: 1500, taito: 2000 },
    },
  },
  'store-sora': {
    description: local(
      '日常や旅の合間に休むための、一人で営む架空のデモ店舗です。60分から120分まで選べます。',
      'A fictional one-person demo shop for a break between everyday plans or while travelling, from 60 to 120 minutes.',
      '虚构的个人演示店铺，适合在日常或旅途中休息，可选 60 到 120 分钟。',
    ),
    rules: { nominationFee: 500, templateId: 'STANDARD_24H', extensionRate: 3900 },
  },
  'store-mori': {
    description: local(
      '首・肩、脚、全身から選べる架空のデモ店舗です。お店がご希望を確認してから担当者を手配します。',
      'A fictional demo shop with neck and shoulder, leg and full-body menus. The shop reviews each request before arranging a therapist.',
      '虚构的演示店铺，提供肩颈、腿部和全身项目。店铺核对需求后再安排技师。',
    ),
    rules: {
      nominationFee: 500,
      templateId: 'FLEXIBLE_2H',
      extensionRate: 3600,
      areaTransportFees: { shinjuku: 1500, chuo: 1000, taito: 1000 },
    },
  },
};

/** Demo-only: fills in what the first sample set left blank. Anything edited since is kept. */
export async function seedDemoDetails(engine: Engine) {
  if ((process.env.APP_MODE ?? 'demo') !== 'demo' || process.env.SEED_DEMO_DATA === '0') return;
  const unpriced = await engine.repo.transaction(async (tx) => {
    if (!(await tx.get('meta', 'seed-v1')) || (await tx.get('meta', 'demo-details-v1'))) return;
    for (const sample of listings) {
      const current = await tx.get<Listing>('listings', sample.id);
      if (
        current?.staffId === sample.staffId &&
        current.storeId === sample.storeId &&
        current.slug === sample.slug &&
        current.membershipActive &&
        current.hotelOnly === sample.hotelOnly &&
        current.languages.length === sample.languages.length &&
        sample.languages.every((lang) => current.languages.includes(lang)) &&
        locales.every((l) => current.description[l] === sharedIntroduction[l])
      )
        await tx.put('listings', { ...current, description: demoIntroductions[sample.id] });
    }
    const unpriced: Store[] = [];
    for (const sample of stores) {
      const current = await tx.get<Store>('stores', sample.id);
      if (
        current?.merchantId !== sample.merchantId ||
        current.slug !== sample.slug ||
        !current.active ||
        !current.approved ||
        current.homeVisitsEnabled === false
      )
        continue;
      if (!current.description)
        await tx.put('stores', {
          ...current,
          description: demoShopDetails[sample.id].description,
        });
      if (!current.bookingRules) unpriced.push(current);
    }
    return unpriced;
  });
  if (!unpriced) return;
  // Prices go through the same rules, history and checks as a real shop owner's changes.
  for (const store of unpriced) {
    const { areaTransportFees, ...rules } = demoShopDetails[store.id].rules;
    await engine.merchant.bookingRules(
      { id: store.merchantId, role: 'MERCHANT', storeId: store.id, verificationLevel: 1 },
      {
        ...rules,
        version: 0,
        areaTransportFees: Object.fromEntries(
          Object.entries(areaTransportFees ?? {}).filter(([area]) => store.areas.includes(area)),
        ),
      },
    );
  }
  await engine.repo.transaction((tx) =>
    tx.put('meta', { id: 'demo-details-v1', createdAt: engine.now() }),
  );
}
