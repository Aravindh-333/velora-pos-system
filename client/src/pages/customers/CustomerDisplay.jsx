import { useEffect, useState } from 'react';
import { Maximize2, QrCode, Sparkles } from 'lucide-react';
import { rupees } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';

export default function CustomerDisplay({ me }) {
  const [now, setNow] = useState(new Date());
  const [items] = useData('/variants');
  const featured = items.slice(0, 6);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const fullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };

  return (
    <div className="cfd-screen">
      <div className="cfd-top">
        <div className="row nowrap">
          <img src={me.shop.logo || '/icon.svg'} alt="" style={{ width: 42, borderRadius: 12 }} />
          <div>
            <h2>{me.shop.name}</h2>
            <small>{me.shop.address || 'Powered by Velora POS'}</small>
          </div>
        </div>
        <div className="row nowrap">
          <span className="cfd-clock">
            {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
          <button type="button" onClick={fullscreen}>
            <Maximize2 size={15} /> Fullscreen
          </button>
        </div>
      </div>

      <div className="cfd-hero">
        <span className="welcome-pill">
          <Sparkles size={14} /> Customer Facing Display
        </span>
        <h1>Welcome to {me.shop.name}</h1>
        <p>Ask our team about loyalty points, gift rewards, and instant WhatsApp digital receipts.</p>
      </div>

      <div className="cfd-grid">
        {featured.map((p) => (
          <div key={p.id} className="cfd-card">
            <small>{p.category || p.brand || 'Featured'}</small>
            <b>{p.name}</b>
            <span>{rupees(p.price)}</span>
          </div>
        ))}
        {!featured.length && (
          <div className="cfd-card">
            <QrCode size={28} />
            <b>Scan & Earn Loyalty Points</b>
            <span>Every purchase brings exclusive rewards</span>
          </div>
        )}
      </div>

      <div className="cfd-foot">
        <span>{me.shop.footer || 'Thank you for shopping with us!'}</span>
        <span>Velora POS</span>
      </div>
    </div>
  );
}
