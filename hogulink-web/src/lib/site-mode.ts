import { serverApi } from './api';

export type SiteMode = {
  /** Sample people and shops. */
  demo: boolean;
  /** No payment is really taken yet. */
  simulatedPayment: boolean;
};
let known: { value: SiteMode; at: number } | undefined;

/**
 * Whether this site shows sample data, asked of the API so that the label cannot be left on, or
 * taken off, by mistake. The answer changes only with a deployment, so it is kept for a minute.
 */
export async function siteMode(): Promise<SiteMode> {
  if (known && Date.now() - known.at < 60_000) return known.value;
  try {
    const health = await serverApi<{ mode: string; paymentProvider: string }>('health');
    const value = {
      demo: health.mode === 'demo',
      simulatedPayment: health.paymentProvider === 'demo',
    };
    known = { value, at: Date.now() };
    return value;
  } catch {
    // Unknown is treated as sample data: an unneeded label is safer than a missing one.
    return known?.value ?? { demo: true, simulatedPayment: true };
  }
}
