import test from 'node:test';
import assert from 'node:assert/strict';
import type { Listing, Offering, Store } from '@hogulink/contracts';
import {
  demoIntroductions,
  demoMenuDescriptions,
  durationDemoOfferings,
  featuredDemoOfferings,
  listings,
  offerings,
  seedDemoDetails,
  seedDemoMenuDescriptions,
  seedDemoServices,
} from '../src/seed.js';
import { customer, fixture } from './helpers/experience-fixture.js';

test('additional demo menus have three-language names, authorized members and bookable quoted prices', () =>
  fixture(async (engine) => {
    await seedDemoServices(engine.repo);
    const catalog = await engine.publicCatalog();
    assert.equal(catalog.offerings.length, 18);
    for (const sample of [...featuredDemoOfferings, ...durationDemoOfferings]) {
      const offering = catalog.offerings.find((o) => o.id === sample.id)!;
      assert(offering);
      for (const locale of ['ja', 'en', 'zh-cn'] as const) assert(offering.name[locale].length);
      const member = catalog.listings.find(
        (l) => l.storeId === offering.storeId && l.offeringIds.includes(offering.id),
      )!;
      assert(member);
      const available = await engine.availability(
        member.id,
        offering.id,
        false,
        '',
        'SCHEDULED',
        'shinjuku',
      );
      assert(available.slots.length > 0);
      const quote = await engine.quote(customer, {
        listingId: member.id,
        offeringId: offering.id,
        bookingMode: 'SCHEDULED',
        nominationType: 'NOMINATED',
        startAt: available.slots[0],
        area: 'shinjuku',
        requiredLanguage: '',
      });
      assert.equal(quote.total, offering.price + offering.transportFee + 500);
    }
    assert.equal((await engine.repo.read((tx) => tx.list('bookings'))).length, 0);
  }));

test('every demo menu says what it covers, once, without overwriting a shop’s own wording', () =>
  fixture(async (engine) => {
    await seedDemoServices(engine.repo);
    const own = {
      ja: '店舗が書いた説明です。',
      en: 'Written by the shop.',
      'zh-cn': '店铺自己写的说明。',
    };
    await engine.repo.transaction(async (tx) => {
      const described = (await tx.get<Offering>('offerings', 'store-nagi-60'))!;
      await tx.put('offerings', { ...described, description: own });
      const renamed = (await tx.get<Offering>('offerings', 'store-nagi-90'))!;
      await tx.put('offerings', { ...renamed, name: { ...renamed.name, ja: '別のメニュー' } });
    });
    await seedDemoMenuDescriptions(engine.repo);
    const menu = new Map((await engine.publicCatalog()).offerings.map((o) => [o.id, o]));
    assert.deepEqual(menu.get('store-nagi-60')!.description, own);
    assert.equal(menu.get('store-nagi-90')!.description, undefined);
    assert.deepEqual(
      menu.get('store-nagi-120')!.description,
      demoMenuDescriptions['store-nagi-120'],
    );
    // A shop that removes its text later does not get the sample back.
    await engine.repo.transaction(async (tx) => {
      const { description: _gone, ...rest } = (await tx.get<Offering>(
        'offerings',
        'store-nagi-120',
      ))!;
      await tx.put('offerings', rest);
    });
    await seedDemoMenuDescriptions(engine.repo);
    assert.equal(
      (await engine.publicCatalog()).offerings.find((o) => o.id === 'store-nagi-120')!.description,
      undefined,
    );
    const samples = [...offerings, ...featuredDemoOfferings, ...durationDemoOfferings];
    assert.deepEqual(Object.keys(demoMenuDescriptions).sort(), samples.map((o) => o.id).sort());
    for (const locale of ['ja', 'en', 'zh-cn'] as const) {
      const texts = Object.values(demoMenuDescriptions).map((d) => d[locale]);
      assert.equal(new Set(texts).size, texts.length);
      for (const text of texts) {
        assert.ok(text.length >= 10 && text.length <= 200, text);
        assert.doesNotMatch(text, /マッサージ|massage|按摩|推拿|治療|治す|改善|cure|heal|治疗/i);
      }
    }
  }));

test('demo expansion is idempotent and preserves changed prices, membership, acceptance rules and existing records', () =>
  fixture(async (engine) => {
    const before = await engine.repo.read((tx) => tx.get('stores', 'store-nagi'));
    await engine.repo.transaction((tx) =>
      tx.put('demoServiceSentinel', { id: 'existing', value: 'keep' }),
    );
    await seedDemoServices(engine.repo);
    await engine.repo.transaction(async (tx) => {
      const offering = (await tx.get<Offering>('offerings', featuredDemoOfferings[0].id))!;
      await tx.put('offerings', { ...offering, price: 9900, approved: false, version: 2 });
      const listing = (await tx.get<Listing>('listings', 'listing-yuki'))!;
      await tx.put('listings', {
        ...listing,
        membershipActive: false,
        offeringIds: ['store-mori-60'],
      });
    });
    await seedDemoServices(engine.repo);
    const after = await engine.repo.read(async (tx) => ({
      menus: await tx.list<Offering>('offerings'),
      member: await tx.get<Listing>('listings', 'listing-yuki'),
      store: await tx.get('stores', 'store-nagi'),
      sentinel: await tx.get('demoServiceSentinel', 'existing'),
    }));
    assert.equal(after.menus.length, 18);
    assert.equal(after.menus.find((o) => o.id === featuredDemoOfferings[0].id)?.price, 9900);
    assert.equal(after.menus.find((o) => o.id === featuredDemoOfferings[0].id)?.approved, false);
    assert.equal(after.member?.membershipActive, false);
    assert.deepEqual(after.member?.offeringIds, ['store-mori-60']);
    assert.deepEqual(after.store, before);
    assert.deepEqual(after.sentinel, { id: 'existing', value: 'keep' });
  }));

test('demo expansion does not authorize a moved or inactive member', () =>
  fixture(async (engine) => {
    await engine.repo.transaction(async (tx) => {
      const moved = (await tx.get<Listing>('listings', 'listing-yuki'))!;
      await tx.put('listings', { ...moved, storeId: 'store-nagi' });
      const inactive = (await tx.get<Listing>('listings', 'listing-saki'))!;
      await tx.put('listings', { ...inactive, membershipActive: false });
    });
    await seedDemoServices(engine.repo);
    const result = await engine.repo.read(async (tx) => ({
      menus: await tx.list<Offering>('offerings'),
      moved: await tx.get<Listing>('listings', 'listing-yuki'),
      inactive: await tx.get<Listing>('listings', 'listing-saki'),
    }));
    assert(
      !result.menus.some((o) =>
        featuredDemoOfferings.some((s) => s.storeId === 'store-mori' && s.id === o.id),
      ),
    );
    assert(!result.moved?.offeringIds.some((id) => id.includes('-shoulder-')));
    assert.equal(result.inactive?.membershipActive, false);
  }));

test('upgrading a seeded demo preserves existing services, membership and changed language claims', () =>
  fixture(async (engine) => {
    const existing = durationDemoOfferings[0];
    await engine.repo.transaction(async (tx) => {
      await tx.put('meta', { id: 'demo-featured-services-v1' });
      await tx.put('offerings', { ...existing, price: 11100, active: false });
      const ren = (await tx.get<Listing>('listings', 'listing-ren'))!;
      await tx.put('listings', { ...ren, languages: ['ja'] });
    });
    await seedDemoServices(engine.repo);
    await seedDemoDetails(engine);
    const catalog = await engine.publicCatalog();
    assert.equal(catalog.offerings.length, 11);
    assert(!catalog.listings.some((x) => x.offeringIds.includes(existing.id)));
    assert.equal(
      (await engine.repo.read((tx) => tx.get<Offering>('offerings', existing.id)))!.price,
      11100,
    );
    assert.doesNotMatch(
      catalog.listings.find((x) => x.id === 'listing-ren')!.description.en,
      /English/,
    );
  }));

test('sample profiles get their own three-language introductions and shops complete price rules', () =>
  fixture(async (engine) => {
    await seedDemoDetails(engine);
    const catalog = await engine.publicCatalog();
    for (const locale of ['ja', 'en', 'zh-cn'] as const) {
      const texts = catalog.listings.map((l) => l.description[locale]);
      assert.equal(new Set(texts).size, listings.length);
      for (const text of [...texts, ...catalog.stores.map((s) => s.description![locale])])
        assert.doesNotMatch(
          text,
          /マッサージ|massage|按摩|治療|治疗|效果|効果|資格|资格|年の経験|years/i,
        );
    }
    // A stated language must be one the profile really lists.
    const spoken = { ja: /Japanese/, en: /English/, zh: /Chinese/ };
    for (const listing of listings)
      for (const [language, word] of Object.entries(spoken))
        assert.equal(
          word.test(demoIntroductions[listing.id].en),
          listing.languages.includes(language),
          `${listing.id} ${language}`,
        );
    for (const store of catalog.stores) assert.ok(store.bookingRules!.extensionRate! >= 500);
    const history = await engine.repo.read((tx) => tx.list('bookingRulesHistory'));
    assert.equal(history.length, 3);
  }));

test('filling in sample details never replaces what an owner already wrote or priced', () =>
  fixture(async (engine) => {
    const own = { ja: '店が書いた紹介', en: 'Written by the shop', 'zh-cn': '店铺自己写的介绍' };
    await engine.repo.transaction(async (tx) => {
      const listing = (await tx.get<Listing>('listings', 'listing-ren'))!;
      await tx.put('listings', { ...listing, description: own });
      const store = (await tx.get<Store>('stores', 'store-mori'))!;
      await tx.put('stores', { ...store, description: own });
    });
    const owner = {
      id: 'merchant-nagi',
      role: 'MERCHANT' as const,
      storeId: 'store-nagi',
      verificationLevel: 1 as const,
    };
    const rules = await engine.merchant.bookingRules(owner, {
      version: 0,
      nominationFee: 800,
      templateId: 'FLEXIBLE_2H',
    });
    await seedDemoDetails(engine);
    const read = <T>(kind: string, id: string) =>
      engine.repo.read((tx) => tx.get<T>(kind, id)) as Promise<T>;
    assert.deepEqual((await read<Listing>('listings', 'listing-ren')).description, own);
    assert.deepEqual((await read<Store>('stores', 'store-mori')).description, own);
    assert.deepEqual((await read<Store>('stores', 'store-nagi')).bookingRules, rules);
    // A second start changes nothing, even after later edits.
    const sora = await read<Store>('stores', 'store-sora');
    await engine.repo.transaction((tx) => tx.put('stores', { ...sora, description: undefined }));
    await seedDemoDetails(engine);
    assert.equal((await read<Store>('stores', 'store-sora')).description, undefined);
  }));
