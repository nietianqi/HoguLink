import type { BookingStatus, Localized, Store, PublicStore, SupportTicketStatus } from './index.js';

export type StoreFavoriteRecord = {
  id: string;
  customerId: string;
  storeId: string;
  active: boolean;
  version: number;
  createdAt: number;
  updatedAt: number;
};
export type StoreFavoriteItem = {
  storeId: string;
  version: number;
  available: boolean;
  /** Set only while the shop has paused new bookings, so the customer can still tell what was saved. */
  pausedName?: Localized;
  store: PublicStore | null;
};
export type InboxItem = {
  id: string;
  kind: 'BOOKING' | 'SUPPORT';
  targetId: string;
  title: Localized;
  status: BookingStatus | SupportTicketStatus;
  updatedAt: number;
  token: string;
  unread: boolean;
  replies: number;
  /** Where a request for another time stands, when that is the latest news. */
  move?: import('./index.js').VisitReschedule['status'];
  /** The shop suggested that time, so the customer is the one asked. */
  moveByShop?: boolean;
  /** The shop confirmed the original time after its suggestion led nowhere. */
  moveKept?: boolean;
};
export type CustomerInbox = {
  items: InboxItem[];
  unreadCount: number;
  nextCursor: string | null;
};
export type InboxFilter = 'all' | 'unread' | 'bookings' | 'support';
export type DiscoveryArticle = {
  slug: string;
  category: 'planning' | 'safety';
  /** Calendar dates (JST) of the first publication and the last real change to the wording. */
  publishedOn: string;
  updatedOn: string;
  /** Illustrations for the Discover card, cover first. */
  images: string[];
  title: Localized;
  summary: Localized;
  sections: { heading: Localized; text: Localized }[];
};
