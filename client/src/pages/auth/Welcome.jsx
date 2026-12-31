import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  CreditCard,
  Layers,
  Lock,
  Palette,
  ScanBarcode,
  ShieldCheck,
  Sparkles,
  Store,
  Zap,
} from 'lucide-react';
import Showroom from '../../components/three/LazyShowroom.jsx';

const FEATURES = [
  [ScanBarcode, 'Universal Checkout Engine', 'Apparel, cosmetics, boutiques, electronics & supermarkets — barcode scanning, park bills (F2) & instant exchanges.'],
  [Layers, 'Purchases & Smart Inventory', 'Suppliers, PO tracking, categories, variations, units, inline price settings, stock counts & expiry alerts.'],
  [Building2, 'Multi-Branch & SaaS Licensing', 'Centralized outlets, role-based access, live Customer Display, digital Catalog kiosk & vendor subscription control.'],
  [Palette, 'Per-Shop Themes & 3D Studio', 'Every shop picks its own workspace theme while your flagship entry portal stays crisp, unified & ultra-fast.'],
];

const INDUSTRIES = [
  [Store, 'Fashion & Boutiques'],
  [Sparkles, 'Cosmetics & Beauty'],
  [CreditCard, 'Supermarkets & Retail'],
  [BarChart3, 'Multi-Branch Chains'],
];

export default function Welcome() {
  return (
    <div className="public-surface welcome-v3">
      <div className="aurora-bg" aria-hidden="true">
        <i className="orb-a" />
        <i className="orb-b" />
        <i className="orb-c" />
      </div>

      <header className="w3-nav">
        <a href="#/welcome" className="w3-logo">
          <img src="/icon.svg" alt="Velora POS" />
          <span>
            <b>Velora POS</b>
            <small>Next-Gen Retail OS</small>
          </span>
        </a>
        <nav className="w3-nav-actions">
          <a className="button w3-ghost" href="#/vendor">
            <ShieldCheck size={15} /> Vendor console
          </a>
          <a className="button w3-ghost" href="#/login">
            Sign in
          </a>
          <a className="button w3-primary" href="#/signup">
            Create shop <ArrowRight size={15} />
          </a>
        </nav>
      </header>

      <section className="w3-hero">
        <div className="w3-copy">
          <span className="w3-eyebrow">
            <Zap size={13} /> Flagship Point-of-Sale &amp; Multi-Store Cloud
          </span>
          <h1>
            Commerce built for <span className="w3-grad">modern retail.</span>
          </h1>
          <p>
            One unified command center for billing, purchases, inventory, expiry tracking, customer displays,
            loyalty programs, and SaaS subscription licensing — engineered for speed on desktop and mobile.
          </p>

          <div className="row">
            <a className="button w3-primary w3-lg" href="#/signup">
              Launch your store <ArrowRight size={17} />
            </a>
            <a className="button w3-ghost w3-lg" href="#/login">
              Open workspace
            </a>
          </div>

          <div className="w3-trust">
            <span><CheckCircle2 size={14} /> Email OTP Security</span>
            <span><Lock size={14} /> Isolated Multi-Tenant DB</span>
            <span><Sparkles size={14} /> Independent Shop Themes</span>
          </div>

          <div className="w3-industries">
            {INDUSTRIES.map(([Icon, label]) => (
              <span key={label}>
                <Icon size={14} /> {label}
              </span>
            ))}
          </div>
        </div>

        <div className="w3-stage">
          <div className="w3-stage-frame">
            <Showroom />
          </div>
          <div className="w3-float w3-float-top">
            <span className="status-dot" />
            <div>
              <small>Live Counter</small>
              <b>₹1,48,920 Today</b>
            </div>
          </div>
          <div className="w3-float w3-float-bottom">
            <ShieldCheck size={16} style={{ color: '#2dd4bf' }} />
            <div>
              <small>SaaS Licensing</small>
              <b>99.9% Active Sync</b>
            </div>
          </div>
        </div>
      </section>

      <section className="w3-bento">
        {FEATURES.map(([Icon, title, text], idx) => (
          <article key={title} className="w3-card">
            <span className={`w3-card-icon idx-${idx}`}>
              <Icon size={21} aria-hidden="true" />
            </span>
            <b>{title}</b>
            <p>{text}</p>
          </article>
        ))}
      </section>

      <footer className="w3-footer">
        <span>© {new Date().getFullYear()} Velora POS · Unified Retail &amp; Billing Platform</span>
        <div className="row">
          <a href="#/login">Shop Sign In</a>
          <a href="#/signup">Create Store</a>
          <a href="#/vendor">Vendor &amp; Subscriptions</a>
        </div>
      </footer>
    </div>
  );
}
