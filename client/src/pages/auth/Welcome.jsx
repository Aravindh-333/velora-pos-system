import {
  ArrowRight,
  BarChart3,
  Building2,
  CreditCard,
  Layers,
  Palette,
  ScanBarcode,
  ShieldCheck,
  Sparkles,
  Store,
} from 'lucide-react';
import Showroom from '../../components/three/LazyShowroom.jsx';

const FEATURES = [
  [ScanBarcode, 'Universal Billing & Barcode', 'Apparel, cosmetics, boutiques, electronics & supermarkets — fast checkout, park bills & 1-step exchanges.'],
  [Layers, 'Full Purchase & Inventory', 'Suppliers, purchase orders, categories, units, variations, price settings, stock counts & expiry alerts.'],
  [Building2, 'Multi-Branch & SaaS Control', 'Manage outlets, staff roles, customer tiers, dual-screen Customer Display & digital Catalog kiosk.'],
  [Palette, '14+ Themes & 3D Studio', 'Warm Night dark mode, custom colors, typography studio, interactive 3D showcase & flip loyalty cards.'],
];

const BADGES = [
  [Store, 'Fashion & Boutiques'],
  [Sparkles, 'Cosmetics & Beauty'],
  [CreditCard, 'Supermarkets & Retail'],
  [BarChart3, 'Multi-Branch Ready'],
];

export default function Welcome() {
  return (
    <div className="welcome">
      <header className="welcome-header">
        <a href="#/welcome" className="welcome-logo">
          <img src="/icon.svg" alt="Velora POS" />
          <span>
            <b>Velora POS</b>
            <small>Smart Retail Platform</small>
          </span>
        </a>
        <div className="row nowrap">
          <a className="button ghost-light" href="#/vendor">
            Vendor login
          </a>
          <a className="button ghost-light" href="#/login">
            Sign in
          </a>
          <a className="button gold" href="#/signup">
            Create shop <ArrowRight size={15} />
          </a>
        </div>
      </header>

      <div className="welcome-hero">
        <div className="welcome-copy">
          <span className="welcome-pill">
            <Sparkles size={14} /> Built for Every Modern Store
          </span>
          <h1>
            One sleek POS for <span>every retail business.</span>
          </h1>
          <p>
            Billing, purchases, inventory, expiry tracking, multi-branch outlets, customer displays, WhatsApp loyalty,
            and SaaS subscriptions — crafted with a clean, ultra-fast interface for desktop and mobile.
          </p>
          <div className="row">
            <a className="button gold big-cta" href="#/signup">
              Launch your store <ArrowRight size={17} />
            </a>
            <a className="button ghost-light big-cta" href="#/login">
              Sign in to workspace
            </a>
          </div>
          <div className="welcome-badges">
            {BADGES.map(([Icon, text]) => (
              <span key={text}>
                <Icon size={14} /> {text}
              </span>
            ))}
          </div>
        </div>
        <Showroom />
      </div>

      <section className="welcome-grid">
        {FEATURES.map(([Icon, title, text]) => (
          <div key={title} className="welcome-feature-card">
            <span className="wf-icon">
              <Icon size={21} aria-hidden="true" />
            </span>
            <b>{title}</b>
            <p>{text}</p>
          </div>
        ))}
      </section>

      <footer className="welcome-footer">
        <span>© {new Date().getFullYear()} Velora POS · Unified Retail & Billing Suite</span>
        <span className="row">
          <ShieldCheck size={14} /> Encrypted auth & Email OTP
          <a href="#/vendor">Subscription Console</a>
        </span>
      </footer>
    </div>
  );
}
