import type { FulfillmentMode, Localized } from './index.js';

export type ServiceProposal = {
  id: string;
  storeId: string;
  version: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  /** Set when an existing service only gets a new description; nothing else changes. */
  kind?: 'DESCRIPTION';
  name: Localized;
  description?: Localized;
  durationMinutes: number;
  fulfillmentMode: FulfillmentMode;
  price: number;
  transportFee: number;
  listingIds: string[];
  createdAt: number;
  reviewedAt?: number;
  feedback?: string;
  offeringId?: string;
};
export type ServiceProposalReview = ServiceProposal & {
  storeName: Localized;
  staffNames: Localized[];
  /** What customers read now, so a reviewer can compare it with the new wording. */
  currentDescription?: Localized;
};
