import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  IndianRupee,
  LayoutDashboard,
  Monitor,
  PackagePlus,
  ReceiptText,
  ScanBarcode,
  Shirt,
  Sparkles,
  Users,
} from 'lucide-react';
import { rupees } from '../lib/format.js';
import { useData } from '../lib/hooks.js';
import { Tilt } from '../components/ui.jsx';
import { routesFor } from '../routes.js';

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
};

function TodayBento({ notif }) {
  const [data] = useData('/dashboard', null);
  const today = data?.today || { net: 0, bills: 0, units: 0, new_customers: 0 };
  const low = data?.low || [];

  const metrics = [
    ['Sales Today', rupees(today.net), IndianRupee, '0', 'Live net revenue'],
    ['Bills Created', today.bills, ReceiptText, '1', 'Completed orders'],
    ['Units Sold', today.units, Shirt, '2', 'Total pieces'],
    ['New Customers', today.new_customers, Users, '3', 'Joined today'],
    ['Active Alerts', notif?.count ?? low.length, Bell, '4', `${notif?.heldCount || 0} parked bill(s)`],
  ];

  return (
    <>
      <div className="welcome-kpi-row">
        {metrics.map(([label, value, Icon, tone, hint]) => (
          <Tilt key={label} className={`wkpi tone-${tone}`}>
            <div className="wkpi-top">
              <span>{label}</span>
              <span className="wkpi-icon">
                <Icon size={17} aria-hidden="true" />
              </span>
            </div>
            <strong>{data ? value : '—'}</strong>
            <small>{hint}</small>
          </Tilt>
        ))}
      </div>

      {low.length > 0 && (
        <div className="panel alert-bar">
          <div className="row nowrap">
            <span className="alert-icon">
              <AlertTriangle size={16} />
            </span>
            <div>
              <b>Low Stock Attention</b>
              <small>{low.length} item(s) nearing reorder threshold</small>
            </div>
          </div>
          <div className="alert-pills">
            {low.slice(0, 6).map((item, i) => (
              <span key={i} className="alert-pill">
                {item.name} {item.size} {item.color} <b>{item.stock} left</b>
              </span>
            ))}
          </div>
          <a className="button" href="#/stock">
            Restock <ArrowRight size={14} />
          </a>
        </div>
      )}
    </>
  );
}

export default function Home({ me }) {
  const [clock, setClock] = useState(new Date());
  const [notif] = useData('/notifications', { count: 0, heldCount: 0, items: [] });

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 30e3);
    return () => clearInterval(timer);
  }, []);

  const role = me.user.role;
  const manager = ['owner', 'manager'].includes(role);
  const tiles = routesFor(role).filter((r) => r.id !== 'home');

  return (
    <section className="page home-dashboard">
      <div className="home-hero-v2">
        <div className="hh-copy">
          <span className="welcome-pill">
            <Sparkles size={13} /> {me.shop.code} · {clock.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} ·{' '}
            {clock.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <h1>
            {greeting()}, <span>{me.user.name}</span>
          </h1>
          <p>{me.shop.name} command center is live. Pick a quick workflow or jump into any module below.</p>
          <div className="row">
            {role !== 'stock' && (
              <a className="button primary" href="#/new-bill">
                <ScanBarcode size={16} /> New Sale
              </a>
            )}
            {role !== 'cashier' && (
              <a className="button" href="#/products">
                <PackagePlus size={16} /> Add Item
              </a>
            )}
            {manager && (
              <a className="button" href="#/dashboard">
                <LayoutDashboard size={16} /> Analytics
              </a>
            )}
            <a className="button" href="#/customer-display">
              <Monitor size={16} /> Customer Display
            </a>
          </div>
        </div>

        <div className="hh-status-card">
          <div className="hh-status-row">
            <span className="status-dot" />
            <b>Workspace Ready</b>
          </div>
          <small>Velora POS v2.5</small>
          <div className="hh-mini-stats">
            <div>
              <span>Role</span>
              <b style={{ textTransform: 'capitalize' }}>{role}</b>
            </div>
            <div>
              <span>Parked Bills</span>
              <b>{notif?.heldCount || 0}</b>
            </div>
            <div>
              <span>Alerts</span>
              <b>{notif?.count || 0}</b>
            </div>
          </div>
        </div>
      </div>

      {manager && <TodayBento notif={notif} />}

      <div className="home-section-head">
        <h2>All Modules</h2>
        <small>Press Ctrl+K anywhere to jump instantly</small>
      </div>

      <div className="module-bento">
        {tiles.map(({ id, label, blurb, Icon }, i) => (
          <Tilt as="a" key={id} href={`#/${id}`} className={`mcard tone-${i % 5}`}>
            <div className="mcard-top">
              <span className="mcard-icon">
                <Icon size={20} aria-hidden="true" />
              </span>
              <ArrowRight size={15} className="mcard-arrow" aria-hidden="true" />
            </div>
            <b>{label}</b>
            <span>{blurb || 'Open module'}</span>
          </Tilt>
        ))}
      </div>
    </section>
  );
}
