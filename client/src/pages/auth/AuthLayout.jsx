import { ArrowLeft, ShieldCheck } from 'lucide-react';
import Showroom from '../../components/three/LazyShowroom.jsx';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="public-surface auth-v3">
      <div className="aurora-bg" aria-hidden="true">
        <i className="orb-a" />
        <i className="orb-b" />
      </div>

      <div className="auth-v3-art">
        <a href="#/welcome" className="auth-v3-back">
          <ArrowLeft size={16} /> Back to Velora POS
        </a>
        <div className="auth-v3-stage">
          <Showroom />
        </div>
        <div className="auth-v3-caption">
          <ShieldCheck size={15} />
          <span>Encrypted multi-tenant platform · Drag 3D scene to orbit</span>
        </div>
      </div>

      <div className="auth-v3-side">
        <div className="auth-v3-card">
          <div className="auth-brand-row">
            <img src="/icon.svg" alt="Velora POS" />
            <div>
              <b>Velora POS</b>
              <small>Next-Gen Retail OS</small>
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
