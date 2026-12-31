import { ArrowLeft } from 'lucide-react';
import Showroom from '../../components/three/LazyShowroom.jsx';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth">
      <div className="auth-art">
        <a href="#/welcome" className="auth-back">
          <ArrowLeft size={16} /> Velora POS
        </a>
        <Showroom />
        <p className="auth-art-caption">Drag to orbit · One POS for apparel, cosmetics, boutiques & retail</p>
      </div>
      <div className="auth-side">
        <div className="auth-card">
          <div className="auth-brand-row">
            <img src="/icon.svg" alt="Velora POS" />
            <div>
              <b>Velora POS</b>
              <small>Smart Retail Platform</small>
            </div>
          </div>
          <h1>{title}</h1>
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
