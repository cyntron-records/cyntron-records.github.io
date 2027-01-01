import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Disc3, Radio, Store, TrendingUp, Truck, Users, WifiOff } from 'lucide-react';
import { getPlans, getStats, type Plan, type PublicStats } from '../publicApi';
import { LiveReleases } from './LiveReleases';
import { useReveal } from '../hooks/useReveal';

const PLANS_URL = 'https://sailboat.us.ci/plans/';

const formatPrice = (price: number, currency?: string) => {
  const safeCurrency = currency && /^[A-Z]{3}$/.test(currency) ? currency : 'USD';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: safeCurrency,
      minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(price);
  } catch {
    return `${price}`;
  }
};

const limitText = (value: number | null | undefined, unit: string) =>
  value === null || value === undefined ? 'Unlimited' : `${value} ${unit}`;

const releaseLimitText = (plan: Plan) => {
  const windowDays = plan.releaseWindowDays;
  if (plan.releaseLimit === null || plan.releaseLimit === undefined) {
    return windowDays ? `Unlimited, one every ${windowDays} days` : 'Unlimited';
  }
  const every = windowDays ? ` every ${windowDays} days` : '';
  return `${plan.releaseLimit}${every}`;
};

const artistLimitText = (plan: Plan) =>
  plan.artistLimit === null || plan.artistLimit === undefined ? 'Unlimited' : `Up to ${plan.artistLimit}`;

const timingText = (plan: Plan) =>
  plan.releaseLeadDays === null || plan.releaseLeadDays === undefined
    ? 'Schedule any time'
    : `Submit ${plan.releaseLeadDays} days before release`;

export const DistributionView: React.FC = () => {
  const page = useReveal<HTMLDivElement>();
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [statsFailed, setStatsFailed] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currency, setCurrency] = useState<string | undefined>(undefined);
  const [plansStatus, setPlansStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    getStats().then((data) => {
      if (!active) return;
      if (!data) setStatsFailed(true);
      else setStats(data);
    });
    getPlans().then((data) => {
      if (!active) return;
      if (!data) {
        setPlansStatus('error');
        return;
      }
      setPlans(data.plans);
      setCurrency(data.currency);
      setPlansStatus('ready');
    });
    return () => {
      active = false;
    };
  }, []);

  const statRows = [
    { key: 'liveReleases', label: 'Live releases', value: stats?.liveReleases, icon: Disc3 },
    { key: 'artists', label: 'Artists', value: stats?.artists, icon: Users },
    { key: 'stores', label: 'Stores', value: stats?.stores, icon: Store },
  ];

  return (
    <div ref={page}>
      <div className="wrap">
        <div className="page-head">
          <p className="eyebrow">
            <Truck size={14} aria-hidden="true" /> Distribution
          </p>
          <h1 className="h1">
            Release to every <em>store.</em>
          </h1>
          <p className="lede">
            Pick a plan, send your music, and keep your royalties. Every release gets a smart link that opens every
            streaming platform. Live releases from the catalogue appear below.
          </p>
          <div className="dist-head__actions">
            <a className="btn btn--accent btn--lg" href={PLANS_URL} target="_blank" rel="noopener noreferrer">
              See plans <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </div>

        <section className="dist-stats" aria-label="Catalogue numbers">
          {statRows.map(({ key, label, value, icon: Icon }) => (
            <div className="dist-stat" key={key} data-reveal>
              <Icon aria-hidden="true" />
              <strong className="dist-stat__num">{value === undefined ? '—' : value.toLocaleString('en-US')}</strong>
              <span className="dist-stat__label">{label}</span>
            </div>
          ))}
          {statsFailed && (
            <p className="dist-stats__note" role="status">
              <WifiOff aria-hidden="true" /> Numbers are offline right now.
            </p>
          )}
        </section>
      </div>

      <section className="section--tight" aria-labelledby="dist-plans-title">
        <div className="wrap">
          <div className="section-head" data-reveal>
            <div>
              <p className="eyebrow">
                <Radio size={14} aria-hidden="true" /> Plans
              </p>
              <h2 className="h2" id="dist-plans-title">
                Pick your <em>plan.</em>
              </h2>
            </div>
            <a className="btn btn--text" href={PLANS_URL} target="_blank" rel="noopener noreferrer">
              Open plans <ArrowUpRight aria-hidden="true" />
            </a>
          </div>

          {plansStatus === 'loading' && (
            <div className="dist-plans" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((item) => (
                <div className="dist-plan dist-plan--skeleton" key={item}>
                  <span className="lr-skeleton lr-skeleton--line" />
                  <span className="lr-skeleton lr-skeleton--line lr-skeleton--short" />
                  <span className="lr-skeleton lr-skeleton--line" />
                </div>
              ))}
              <span className="sr-only" role="status">Loading plans</span>
            </div>
          )}

          {plansStatus === 'error' && (
            <p className="notice lr-empty" role="status">
              <WifiOff aria-hidden="true" />
              <span>Plans are offline right now. Check back in a moment.</span>
            </p>
          )}

          {plansStatus === 'ready' && plans.length === 0 && (
            <p className="notice lr-empty" role="status">
              <Radio aria-hidden="true" />
              <span>No plans are listed right now.</span>
            </p>
          )}

          {plansStatus === 'ready' && plans.length > 0 && (
            <div className="dist-plans">
              {plans.map((plan, index) => (
                <article
                  className="dist-plan"
                  key={plan.id || plan.name}
                  data-reveal
                  style={{ '--i': index } as React.CSSProperties}
                >
                  <header className="dist-plan__head">
                    <h3 className="dist-plan__name">{plan.name}</h3>
                    <p className="dist-plan__price">
                      <strong>{formatPrice(plan.price, currency)}</strong>
                    </p>
                  </header>

                  <p className="dist-plan__share">
                    <TrendingUp aria-hidden="true" /> Keep {plan.royaltyShare}% of royalties
                  </p>

                  <dl className="dist-plan__rules">
                    <div>
                      <dt>Tracks per release</dt>
                      <dd>{limitText(plan.trackLimit, 'tracks')}</dd>
                    </div>
                    <div>
                      <dt>Release limit</dt>
                      <dd>{releaseLimitText(plan)}</dd>
                    </div>
                    <div>
                      <dt>Artists</dt>
                      <dd>{artistLimitText(plan)}</dd>
                    </div>
                    <div>
                      <dt>Release timing</dt>
                      <dd>{timingText(plan)}</dd>
                    </div>
                  </dl>

                  {Array.isArray(plan.features) && plan.features.length > 0 && (
                    <ul className="dist-plan__features">
                      {plan.features.map((feature, featureIndex) => (
                        <li key={`${feature}-${featureIndex}`}>
                          <Check aria-hidden="true" /> <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <a
                    className="btn btn--ghost btn--sm dist-plan__cta"
                    href={PLANS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Choose {plan.name} <ArrowUpRight aria-hidden="true" />
                  </a>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section--tint lr-section" aria-labelledby="dist-live-title">
        <div className="wrap">
          <div className="section-head" data-reveal>
            <div>
              <p className="eyebrow">
                <Disc3 size={14} aria-hidden="true" /> Live releases
              </p>
              <h2 className="h2" id="dist-live-title">
                Out now in the <em>catalogue.</em>
              </h2>
            </div>
          </div>
          <LiveReleases variant="page" />
        </div>
      </section>
    </div>
  );
};
