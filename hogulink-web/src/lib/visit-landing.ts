import type { Locale } from '@hogulink/contracts';
import type { Catalog } from './api';
import { serviceChoices } from './consumer-model';

/** One source for the visible team, menu, price ranges and links on home-visit pages. */
export function visitLanding(catalog: Catalog, area?: string, now = Date.now()) {
  const choices = serviceChoices(catalog, { fulfillmentMode: 'HOME_VISIT', area }, now);
  const cheapest = new Map<string, (typeof choices)[number]>();
  for (const choice of choices) {
    for (const member of choice.members) {
      if ((cheapest.get(member.id)?.total ?? Infinity) > choice.total)
        cheapest.set(member.id, choice);
    }
  }
  const shops = new Set(choices.map(({ store }) => store.id));
  return {
    choices,
    listings: catalog.listings.filter((x) => cheapest.has(x.id)),
    cheapest,
    stores: catalog.stores.filter((x) => shops.has(x.id)),
    offerings: choices.map((x) => x.offering),
  };
}

/** Rows are ordered by duration then price. Never combine fees from different offers. */
export function visitPriceRows(
  l: Locale,
  choices: ReturnType<typeof serviceChoices>,
  area?: string,
) {
  const rows = new Map<string, { name: string; minutes: number; total: number; href: string }>();
  for (const { offering, total } of choices) {
    const minutes = offering.durationMinutes;
    const name = offering.name[l];
    const key = area ? String(minutes) : `${minutes}:${name}`;
    const previous = rows.get(key);
    if (previous && previous.total <= total) continue;
    const query = new URLSearchParams({
      fulfillmentMode: 'HOME_VISIT',
      duration: String(minutes),
      sort: 'price',
      ...(area ? { area } : { offering: offering.id }),
    });
    rows.set(key, { name, minutes, total, href: `/${l}/services?${query}` });
  }
  return [...rows.values()].sort((a, b) => a.minutes - b.minutes || a.total - b.total);
}
