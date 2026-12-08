// Live preview for Build Your Design: a small browser-frame mock that changes
// layout with the project type, paints itself in the chosen palette, and takes
// its corners and type from the vibe (see .pv in index.css). It is decorative,
// so it is hidden from assistive tech; the caller renders a text description.

function Line({ w = '100%' }) {
  return <span className="pv-line" style={{ '--w': w }} />;
}

function PortfolioLayout({ t }) {
  return (
    <>
      <span className="pv-label">2026</span>
      <span className="pv-h">{t('pv.head.portfolio')}</span>
      <div className="pv-grid-port">
        <span className="pv-img pv-span-2" style={{ '--ar': '16/9' }} />
        <span className="pv-img" />
        <span className="pv-img" />
        <span className="pv-img" />
      </div>
    </>
  );
}

function ClinicLayout({ t }) {
  return (
    <>
      <div className="pv-split">
        <div className="pv-stack">
          <span className="pv-h">{t('pv.head.clinic')}</span>
          <Line w="90%" />
          <Line w="70%" />
          <span className="pv-btn">{t('pv.book')}</span>
        </div>
        <div className="pv-card pv-doctor">
          <span className="pv-avatar" />
          <Line w="80%" />
          <Line w="55%" />
        </div>
      </div>
      <div className="pv-stack">
        {[70, 58, 64].map((w) => (
          <div key={w} className="pv-row">
            <span className="pv-dot" />
            <Line w={`${w}%`} />
          </div>
        ))}
      </div>
    </>
  );
}

function StoreLayout({ t }) {
  return (
    <>
      <span className="pv-h">{t('pv.head.ecommerce')}</span>
      <div className="pv-grid-2">
        {['240', '185', '320', '95'].map((price) => (
          <div key={price} className="pv-stack pv-product">
            <span className="pv-img" style={{ '--ar': '1/1' }} />
            <Line w="75%" />
            <span className="pv-tag">{price}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function LandingLayout({ t, head = 'pv.head.landing' }) {
  return (
    <>
      <span className="pv-label">{t('pv.brand')}</span>
      <span className="pv-h pv-h-xl">{t(head)}</span>
      <Line w="85%" />
      <Line w="60%" />
      <span className="pv-btn">{t('pv.cta')}</span>
      <div className="pv-logos">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="pv-logo-chip" />
        ))}
      </div>
    </>
  );
}

function RestaurantLayout({ t }) {
  return (
    <>
      <div className="pv-hero-img pv-img" style={{ '--ar': '16/7' }}>
        <span className="pv-h">{t('pv.head.restaurant')}</span>
      </div>
      <div className="pv-stack">
        {[['55%', '12'], ['40%', '18'], ['48%', '9'], ['35%', '22']].map(([w, price]) => (
          <div key={price} className="pv-menu-row">
            <Line w={w} />
            <span className="pv-leader" />
            <span className="pv-tag">{price}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function SaasLayout({ t }) {
  return (
    <div className="pv-app">
      <div className="pv-side">
        <span className="pv-dot" />
        <Line w="80%" />
        <Line w="65%" />
        <Line w="72%" />
        <Line w="50%" />
      </div>
      <div className="pv-stack">
        <span className="pv-h">{t('pv.head.saas')}</span>
        <div className="pv-stats">
          {['84%', '1.2k', '36'].map((v) => (
            <div key={v} className="pv-card">
              <span className="pv-stat">{v}</span>
              <Line w="60%" />
            </div>
          ))}
        </div>
        <div className="pv-card pv-chart">
          {[40, 65, 50, 80, 60, 95, 72].map((h, i) => (
            <span key={i} className="pv-bar" style={{ '--h': `${h}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

const LAYOUTS = {
  portfolio: PortfolioLayout,
  clinic: ClinicLayout,
  ecommerce: StoreLayout,
  landing: LandingLayout,
  restaurant: RestaurantLayout,
  saas: SaasLayout,
};

export default function BuildPreview({ type, vibe, palette, t }) {
  const [bg, alt, accent, ink] = palette.swatches;
  const Layout = LAYOUTS[type];

  return (
    <div
      aria-hidden="true"
      className="pv"
      data-vibe={vibe ?? 'minimal'}
      style={{ '--pv-bg': bg, '--pv-alt': alt, '--pv-accent': accent, '--pv-ink': ink }}
    >
      <div className="pv-chrome">
        <span />
        <span />
        <span />
      </div>
      {/* Keyed so a new type or vibe fades in as a fresh page. */}
      <div key={`${type}-${vibe}`} className="pv-page">
        <div className="pv-nav">
          <span className="pv-brand">{t('pv.brand')}</span>
          <span className="pv-links">
            <i />
            <i />
            <i />
            {type === 'ecommerce' ? <b className="pv-cart" /> : null}
          </span>
        </div>
        {Layout ? <Layout t={t} /> : <LandingLayout t={t} head="pv.head.default" />}
      </div>
    </div>
  );
}
