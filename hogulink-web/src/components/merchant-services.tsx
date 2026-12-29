'use client';
import { newRequestKey } from '@/lib/request-key';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  venueAvailable,
  listingSupports,
  type Listing,
  type Locale,
  type Localized,
  type Offering,
  type ServiceProposal,
  type ServiceProposalReview,
  type Store,
} from '@hogulink/contracts';
import { api, ClientError } from '@/lib/api';
import { dateTime, errorText, money, t } from '@/lib/i18n';
import { sv } from '@/lib/service-mode-i18n';
import { mo } from '@/lib/merchant-operations-i18n';
import { MobileSheet } from './mobile-ui';

const proposalError = (l: Locale, e: unknown) =>
  e instanceof ClientError && e.code === 'INVALID_SERVICE_TEAM'
    ? mo(l, 'invalidTeam')
    : e instanceof ClientError && e.code === 'SERVICE_QUEUE_FULL'
      ? mo(l, 'queueFull')
      : e instanceof ClientError && e.code === 'DESCRIPTION_UNCHANGED'
        ? mo(l, 'unchanged')
        : errorText(l, e instanceof ClientError ? e.code : undefined);
const languages = [
  ['ja', '日本語'],
  ['en', 'English'],
  ['zh-cn', '简体中文'],
] as const;
/** The three texts, or nothing when the shop left them all empty. */
function readAbout(form: FormData): Localized | undefined | 'INCOMPLETE' {
  const values = languages.map(([k]) => String(form.get(`about-${k}`) ?? '').trim());
  if (values.every((v) => !v)) return undefined;
  if (values.some((v) => v.length < 10 || v.length > 200)) return 'INCOMPLETE';
  return { ja: values[0], en: values[1], 'zh-cn': values[2] };
}
function AboutFields({
  locale: l,
  value,
  required = false,
}: {
  locale: Locale;
  value?: Localized;
  required?: boolean;
}) {
  return languages.map(([k, name]) => (
    <label className="field" key={k}>
      {mo(l, 'about')} · {name}
      <textarea
        name={`about-${k}`}
        lang={k}
        rows={3}
        required={required}
        minLength={10}
        maxLength={200}
        defaultValue={value?.[k]}
      />
    </label>
  ));
}

/** Rewrites what customers read about one service; the platform reviews it first. */
export function ServiceDescriptionEditor({
  locale: l,
  offering: o,
  disabled,
  onSubmitted,
}: {
  locale: Locale;
  offering: Offering;
  disabled: boolean;
  onSubmitted: () => void;
}) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [latest, setLatest] = useState<ServiceProposal>();
  // An unpublished draft is worth more to the shop than the text customers already see.
  const draft = latest && latest.status !== 'APPROVED' ? latest.description : o.description;
  return (
    <>
      <p className="merchant-service-about">{o.description?.[l] ?? mo(l, 'aboutNone')}</p>
      {latest?.status === 'PENDING' && (
        <p className="merchant-service-about" role="status">
          {mo(l, 'about')} · {mo(l, 'pending')}
        </p>
      )}
      <button
        type="button"
        className="text-button"
        disabled={disabled || busy}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            const items = await api<ServiceProposal[]>('merchant/service-proposals');
            setLatest(items.find((p) => p.kind === 'DESCRIPTION' && p.offeringId === o.id));
            setOpen(true);
          } catch (e) {
            setError(proposalError(l, e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {mo(l, 'aboutEdit')}
      </button>
      {!open && error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <MobileSheet
        locale={l}
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        title={mo(l, 'aboutEdit')}
        className="merchant-dialog"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const description = readAbout(new FormData(e.currentTarget));
            if (!description || description === 'INCOMPLETE') {
              setError(mo(l, 'aboutAll'));
              return;
            }
            setBusy(true);
            setError('');
            try {
              setLatest(
                await api<ServiceProposal>(
                  `merchant/services/${encodeURIComponent(o.id)}/description`,
                  { description },
                ),
              );
              setOpen(false);
              onSubmitted();
            } catch (e) {
              setError(proposalError(l, e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset disabled={busy}>
            <h3>
              {o.name[l]} · {o.durationMinutes} {t(l, 'minutes')}
            </h3>
            <p>{mo(l, 'aboutHelp')}</p>
            {latest?.status === 'PENDING' && <p className="notice">{mo(l, 'aboutWaiting')}</p>}
            {latest?.status === 'REJECTED' && latest.feedback && (
              <p className="notice">
                {mo(l, 'rejected')} · {latest.feedback}
              </p>
            )}
            <AboutFields locale={l} value={draft} required />
            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}
            <button className="button full">{mo(l, 'submit')}</button>
          </fieldset>
        </form>
      </MobileSheet>
    </>
  );
}

export function MerchantServiceProposals({
  locale: l,
  store,
  listings,
  revision,
  onChanged,
}: {
  locale: Locale;
  /** Changes when a service row submits something, so the list is read again. */
  revision: number;
  store: Omit<Store, 'pspAccount'>;
  listings: Listing[];
  onChanged: () => Promise<unknown>;
}) {
  const [items, setItems] = useState<ServiceProposal[]>([]),
    [open, setOpen] = useState(false),
    [mode, setMode] = useState<'HOME_VISIT' | 'IN_STORE'>('HOME_VISIT'),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const key = useRef('');
  const [copy, setCopy] = useState<ServiceProposal>();
  const load = useCallback(async () => {
    try {
      setItems(await api('merchant/service-proposals'));
      setError('');
    } catch (e) {
      setError(proposalError(l, e));
    }
  }, [l, store.id, revision]);
  useEffect(() => {
    void load();
  }, [load]);
  const pool = listings.filter(
    (x) =>
      x.membershipActive &&
      x.identityVerified &&
      x.portraitConsent &&
      x.publicationStatus === 'PUBLISHED_INDEXABLE' &&
      listingSupports(x, mode),
  );
  return (
    <section className="merchant-panel merchant-project-proposals">
      <div className="merchant-panel-heading">
        <h2>{mo(l, 'proposals')}</h2>
        <button
          className="button small"
          onClick={() => {
            key.current = newRequestKey();
            setError('');
            setMode('HOME_VISIT');
            setCopy(undefined);
            setOpen(true);
          }}
        >
          {mo(l, 'create')}
        </button>
      </div>
      <p className="merchant-panel-copy">{mo(l, 'proposalHelp')}</p>
      {items.map((p) => (
        <article className="merchant-proposal-row" key={p.id}>
          <strong>{p.name[l]}</strong>
          {p.kind === 'DESCRIPTION' && <span className="merchant-pill">{mo(l, 'about')}</span>}
          <span>
            {sv(l, p.fulfillmentMode)} · {p.durationMinutes}
            {t(l, 'minutes')} · {money(l, p.price)}
          </span>
          <span className="merchant-pill">
            {mo(
              l,
              p.status === 'PENDING'
                ? 'pending'
                : p.status === 'APPROVED'
                  ? 'approved'
                  : 'rejected',
            )}
          </span>
          {p.feedback && <p>{p.feedback}</p>}
          {p.status === 'REJECTED' && p.kind !== 'DESCRIPTION' && (
            <button
              className="text-button"
              onClick={() => {
                key.current = newRequestKey();
                setMode(p.fulfillmentMode);
                setCopy(p);
                setOpen(true);
              }}
            >
              {mo(l, 'create')}
            </button>
          )}
        </article>
      ))}
      {!open && error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
      <MobileSheet
        locale={l}
        open={open}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        title={mo(l, 'create')}
        className="merchant-dialog"
      >
        <form
          key={copy?.id ?? 'new'}
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (!f.getAll('listings').length) {
              setError(mo(l, 'invalidTeam'));
              return;
            }
            const description = readAbout(f);
            if (description === 'INCOMPLETE') {
              setError(mo(l, 'aboutAll'));
              return;
            }
            setBusy(true);
            setError('');
            try {
              await api(
                'merchant/service-proposals',
                {
                  name: {
                    ja: String(f.get('ja')),
                    en: String(f.get('en')),
                    'zh-cn': String(f.get('zh-cn')),
                  },
                  ...(description ? { description } : {}),
                  fulfillmentMode: mode,
                  durationMinutes: Number(f.get('duration')),
                  price: Number(f.get('price')),
                  transportFee: mode === 'IN_STORE' ? 0 : Number(f.get('travel')),
                  listingIds: f.getAll('listings'),
                },
                'POST',
                key.current,
              );
              await load();
              await onChanged();
              setOpen(false);
            } catch (e) {
              setError(proposalError(l, e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <p>{mo(l, 'proposalHelp')}</p>
          <fieldset disabled={busy}>
            {(['ja', 'en', 'zh-cn'] as const).map((x) => (
              <label className="field" key={x}>
                {mo(l, 'serviceName')} ·{' '}
                {x === 'ja' ? '日本語' : x === 'en' ? 'English' : '简体中文'}
                <input
                  name={x}
                  required
                  minLength={2}
                  maxLength={80}
                  defaultValue={copy?.name[x]}
                />
              </label>
            ))}
            <p className="flow-muted">{mo(l, 'aboutOptional')}</p>
            <AboutFields locale={l} value={copy?.description} />
            <label className="field">
              {mo(l, 'mode')}
              <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
                <option value="HOME_VISIT">{sv(l, 'HOME_VISIT')}</option>
                {venueAvailable(store as Store) && (
                  <option value="IN_STORE">{sv(l, 'IN_STORE')}</option>
                )}
              </select>
            </label>
            <label className="field">
              {mo(l, 'duration')}
              <input
                name="duration"
                type="number"
                min={30}
                max={240}
                step={15}
                required
                defaultValue={copy?.durationMinutes ?? 60}
              />
            </label>
            <label className="field">
              {mo(l, 'price')}
              <input
                name="price"
                type="number"
                min={1000}
                max={200000}
                required
                defaultValue={copy?.price}
              />
            </label>
            {mode === 'HOME_VISIT' && (
              <label className="field">
                {mo(l, 'travel')}
                <input
                  name="travel"
                  type="number"
                  min={0}
                  max={20000}
                  defaultValue={copy?.transportFee ?? 0}
                  required
                />
              </label>
            )}
            <fieldset className="merchant-checklist" key={mode}>
              <legend>{mo(l, 'team')}</legend>
              {pool.map((x) => (
                <label className="checkbox" key={x.id}>
                  <input
                    name="listings"
                    type="checkbox"
                    value={x.id}
                    defaultChecked={copy?.listingIds.includes(x.id)}
                  />
                  {x.name[l]}
                </label>
              ))}
              {!pool.length && <p>{mo(l, 'invalidTeam')}</p>}
            </fieldset>
            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}
            <button className="button full" disabled={!pool.length}>
              {mo(l, 'submit')}
            </button>
          </fieldset>
        </form>
      </MobileSheet>
    </section>
  );
}

export function ServiceProposalReviews({
  locale: l,
  onChanged,
}: {
  locale: Locale;
  onChanged: () => void;
}) {
  const [items, setItems] = useState<ServiceProposalReview[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      setItems(await api('admin/service-proposals'));
      setError('');
    } catch (e) {
      setError(proposalError(l, e));
    }
  }, [l]);
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <h2>
          {mo(l, 'reviews')} · {items.length}
        </h2>
        <button className="button secondary small" disabled={busy} onClick={() => void load()}>
          {t(l, 'refresh')}
        </button>
      </div>
      {!items.length && <p>{mo(l, 'noProposals')}</p>}
      {items.map((p) => (
        <form
          key={p.id}
          className="merchant-review-project"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const approve =
              (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'approve';
            setBusy(true);
            setError('');
            try {
              await api(`admin/service-proposals/${p.id}/review`, {
                version: p.version,
                approve,
                feedback: String(f.get('feedback')),
              });
              await load();
              onChanged();
            } catch (e) {
              setError(proposalError(l, e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <h3>
            {p.storeName[l]} · {p.name[l]}
          </h3>
          <p>
            {sv(l, p.fulfillmentMode)} · {p.durationMinutes}
            {t(l, 'minutes')} · {money(l, p.price)} + {mo(l, 'travel')} {money(l, p.transportFee)}
          </p>
          <p>{[...p.staffNames.map((n) => n[l]), dateTime(l, p.createdAt)].join(' · ')}</p>
          <dl>
            {languages.map(([k, name]) => (
              <div key={k}>
                <dt>{name}</dt>
                <dd>{p.name[k]}</dd>
              </div>
            ))}
          </dl>
          {p.description && (
            <dl className="service-about-review">
              {languages.map(([k, name]) => (
                <div key={k}>
                  <dt>
                    {mo(l, 'aboutNew')} · {name}
                  </dt>
                  <dd lang={k}>{p.description![k]}</dd>
                  {p.kind === 'DESCRIPTION' && (
                    <>
                      <dt>{mo(l, 'aboutNow')}</dt>
                      <dd lang={p.currentDescription ? k : undefined}>
                        {p.currentDescription?.[k] ?? mo(l, 'aboutNone')}
                      </dd>
                    </>
                  )}
                </div>
              ))}
            </dl>
          )}
          <label className="field">
            {mo(l, 'feedback')}
            <textarea name="feedback" required minLength={3} maxLength={1000} />
          </label>
          <div className="button-row">
            <button
              name="decision"
              value="reject"
              className="button secondary small"
              disabled={busy}
            >
              {mo(l, 'reject')}
            </button>
            <button name="decision" value="approve" className="button small" disabled={busy}>
              {mo(l, p.kind === 'DESCRIPTION' ? 'aboutApprove' : 'approve')}
            </button>
          </div>
        </form>
      ))}
      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
