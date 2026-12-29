import {
  locales,
  listingSupports,
  type Actor,
  type Listing,
  type Offering,
  type ShiftWindow,
  type Store,
  type StoreBookingRulesInput,
} from '@hogulink/contracts';
import type { Repository } from './repository.js';
import type { Engine } from './engine.js';
import { DomainError } from './errors.js';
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

/** Fictional menu descriptions: what is covered and how, never results or qualifications. */
export const demoMenuDescriptions: Record<string, NonNullable<Offering['description']>> = {
  'store-nagi-60': local(
    '首・肩・背中を中心に、全身をひと通り。予定の合間や就寝前の短い休憩に。楽な服装のまま受けられます。',
    'Covers the whole body once, with most of the time on the neck, shoulders and back. Suits a short break or the end of the day. Stay in comfortable clothes.',
    '以颈、肩、背为主，全身走一遍。适合行程间隙或睡前短暂休息，穿宽松衣物即可。',
  ),
  'store-nagi-90': local(
    '全身に加えて、ご希望の場所に15分ほど長く時間を使います。場所は始める前に伺います。',
    'The whole body, plus about 15 extra minutes on the area you choose. Your therapist asks before starting.',
    '除全身外，在你想多放松的部位多花约15分钟，开始前会先询问。',
  ),
  'store-nagi-120': local(
    '首から足先まで、急がずに進めます。途中で体勢を変えたり、水分をとったりする時間も含みます。',
    'From neck to feet at an unhurried pace, with time to change position or drink some water along the way.',
    '从颈部到双脚慢慢进行，途中换姿势、喝水休息的时间也包含在内。',
  ),
  'store-sora-60': local(
    'はじめての方に向けた内容です。力加減を確認しながら、背中と脚を中心に進めます。',
    'Made for a first visit. Focuses on the back and legs, checking the pressure with you along the way.',
    '适合第一次体验。以背部和腿部为主，边进行边确认力度。',
  ),
  'store-sora-90': local(
    '背中と脚に、腕と手を加えた内容です。旅行でよく歩いた日や、荷物の多かった日の夜に。',
    'Back and legs, with arms and hands added. For the evening after a day of walking or carrying bags.',
    '在背部和腿部之外加上手臂和双手，适合走了很多路或提了很多行李的晚上。',
  ),
  'store-sora-120': local(
    '全身を2回に分けて進めます。前半はしっかりめ、後半は軽い力です。',
    'The whole body in two rounds: firmer in the first half, lighter in the second.',
    '全身分两轮进行，前半段力度稍重，后半段放轻。',
  ),
  'store-mori-60': local(
    '首・肩・背中・脚のうち、長く受けたい場所を2つ、始めるときにお伝えください。',
    'Tell your therapist at the start which two areas should get more time: neck, shoulders, back or legs.',
    '开始时告诉技师想多放松的两个部位即可，可从颈、肩、背、腿中选择。',
  ),
  'store-mori-90': local(
    '全身をひと通り進め、最後の15分は首と肩に使います。',
    'The whole body once, with the last 15 minutes kept for the neck and shoulders.',
    '全身走一遍，最后15分钟留给颈部和肩部。',
  ),
  'store-mori-120': local(
    'うつ伏せ・横向き・仰向けと体勢を変えながら、全身をゆっくり進めます。',
    'The whole body at a slow pace, lying face down, on your side and then on your back.',
    '依次采用俯卧、侧卧和仰卧，慢慢放松全身。',
  ),
  'store-mori-shoulder-60': local(
    '首の付け根から肩、肩甲骨のまわりまで、上半身だけに時間を使います。座ったままでも受けられます。',
    'All of the time goes to the upper body: the base of the neck, the shoulders and around the shoulder blades. You can stay seated if you prefer.',
    '时间全部用在上半身：颈根、肩部和肩胛骨周围。也可以坐着进行。',
  ),
  'store-mori-leg-60': local(
    '足の裏からひざのまわりまで、脚だけに時間を使います。よく歩いた日に。',
    'Legs only, from the soles of the feet to around the knees. For days with a lot of walking.',
    '只做腿部，从脚底到膝盖周围，适合走了很多路的一天。',
  ),
  'store-mori-fullbody-90': local(
    '背中・腕・脚・首の順に、それぞれ同じくらいの時間で全身を進めます。',
    'Back, arms, legs and neck in that order, with about the same time for each.',
    '按背、手臂、腿、颈的顺序进行，每个部位时间大致相同。',
  ),
  'store-sora-light-60': local(
    '軽い力で進める60分です。強い圧が苦手な方や、会話をしながら過ごしたい方に。',
    'Sixty minutes with a light touch, for guests who do not like firm pressure or who enjoy a chat.',
    '全程力度较轻的60分钟，适合不喜欢重力度，或想边聊边休息的顾客。',
  ),
  'store-sora-back-90': local(
    '肩から腰のまわりまで、背中側に長く時間を使います。うつ伏せがつらいときは横向きでも受けられます。',
    'Longer time on the back, from the shoulders to the waist. Lie on your side if lying face down is uncomfortable.',
    '从肩到腰，把较多时间留给背部。俯卧不舒服时可以改为侧卧。',
  ),
  'store-sora-deep-120': local(
    '会話を控えめにして、静かに過ごす120分です。照明や音楽のご希望は、始める前にお伝えください。',
    'Two quiet hours with little conversation. Tell your therapist before the start if you would like dimmer lights or music.',
    '安静的两小时，尽量少说话。想调暗灯光或放音乐，开始前告诉技师即可。',
  ),
  'store-mori-hand-45': local(
    '手のひらから前腕、ひじの上までを、左右同じ時間で進めます。いすに座ったまま受けられます。',
    'Palms, forearms and just above the elbows, with equal time on each side. You stay seated in a chair.',
    '从手掌、前臂到肘部上方，左右时间相同，坐在椅子上即可。',
  ),
  'store-sora-shoulder-75': local(
    '肩と背中に60分、最後に首と頭のまわりに15分を使います。',
    'Sixty minutes on the shoulders and back, then fifteen on the neck and head.',
    '肩背60分钟，最后15分钟放松颈部和头部。',
  ),
  'store-mori-body-leg-105': local(
    '全身に70分、そのあと脚に35分を使います。歩くことの多い旅行の日に。',
    'Seventy minutes for the whole body, then thirty-five for the legs. A good fit for travel days with a lot of walking.',
    '全身70分钟，之后腿部35分钟，适合走路较多的旅行日。',
  ),
};

/** Demo-only: describes the sample menus once, leaving anything a shop has renamed or described. */
export async function seedDemoMenuDescriptions(repo: Repository) {
  if ((process.env.APP_MODE ?? 'demo') !== 'demo' || process.env.SEED_DEMO_DATA === '0') return;
  await repo.transaction(async (tx) => {
    const marker = 'demo-menu-descriptions-v1';
    if (!(await tx.get('meta', 'seed-v1')) || (await tx.get('meta', marker))) return;
    for (const sample of [...offerings, ...featuredDemoOfferings, ...durationDemoOfferings]) {
      const current = await tx.get<Offering>('offerings', sample.id);
      if (
        current?.storeId === sample.storeId &&
        current.durationMinutes === sample.durationMinutes &&
        !current.description &&
        locales.every((l) => current.name[l] === sample.name[l])
      )
        await tx.put('offerings', { ...current, description: demoMenuDescriptions[sample.id] });
    }
    await tx.put('meta', { id: marker, createdAt: Date.now() });
  });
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

const hours = (from: number, to: number): ShiftWindow => ({
  startMinute: from * 60,
  // 26:00 in the shop's words is 02:00 on the next day.
  endMinute: (to % 24) * 60,
});
const onDays = (days: number[], window: ShiftWindow) =>
  Array.from({ length: 7 }, (_, day) => (days.includes(day) ? [window] : []));
/** Working days of the fictional therapists, Sunday first, so that shop pages differ by day. */
export const demoShifts: Record<string, ShiftWindow[][]> = {
  'listing-aoi': onDays([2, 3, 4, 5, 6], hours(10, 19)),
  'listing-ren': onDays([0, 1, 4, 5, 6], hours(15, 26)),
  'listing-mio': onDays([0, 1, 2, 3, 5], hours(12, 22)),
  'listing-haru': onDays([0, 2, 3, 4, 5, 6], hours(11, 20)),
  'listing-yuki': onDays([1, 2, 3, 4, 5], hours(9, 18)),
  'listing-saki': onDays([0, 3, 4, 5, 6], hours(13, 22)),
};
/** Demo-only, once: therapists who set no shifts get sample ones through the normal rules. */
export async function seedDemoShifts(engine: Engine) {
  if ((process.env.APP_MODE ?? 'demo') !== 'demo' || process.env.SEED_DEMO_DATA === '0') return;
  const marker = 'demo-shifts-v1';
  const waiting = await engine.repo.read(async (tx) => {
    if (!(await tx.get('meta', 'seed-v1')) || (await tx.get('meta', marker))) return;
    const current = await tx.list<Listing>('listings');
    return listings.filter((sample) =>
      current.some(
        (x) =>
          x.id === sample.id &&
          x.staffId === sample.staffId &&
          x.storeId === sample.storeId &&
          x.membershipActive &&
          !x.shifts,
      ),
    );
  });
  if (!waiting) return;
  for (const { id, staffId, storeId } of waiting)
    try {
      await engine.staff.saveShifts(
        { id: staffId, role: 'STAFF', staffId, storeId, verificationLevel: 1 },
        { version: 0, weekly: demoShifts[id], exceptions: [] },
      );
    } catch (e) {
      // A visit is already booked outside these hours: it stays, and so do the open hours.
      if (!(e instanceof DomainError) || e.code !== 'SHIFT_HAS_BOOKINGS') throw e;
    }
  await engine.repo.transaction((tx) => tx.put('meta', { id: marker, createdAt: engine.now() }));
}
