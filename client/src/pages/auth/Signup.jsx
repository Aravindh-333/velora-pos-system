import { useState } from 'react';
import { CheckCircle2, Mail, Store } from 'lucide-react';
import { post } from '../../lib/api.js';
import { run, toast } from '../../lib/toast.js';
import AuthLayout from './AuthLayout.jsx';
import { CodeInput, PasswordInput, rememberShop, useCountdown } from './fields.jsx';

const suggestCode = (name) =>
  name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 8);

export default function Signup({ onSignup }) {
  const [step, setStep] = useState('details'); // 'details' | 'verify'
  const [form, setForm] = useState({
    shopName: '',
    city: '',
    shopCode: '',
    ownerName: '',
    loginId: 'owner',
    email: '',
    password: '',
    confirm: '',
    includeDemo: true,
  });
  const [code, setCode] = useState('');
  const [devNotice, setDevNotice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wait, startWait] = useCountdown();

  const set = (key) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => {
      const next = { ...prev, [key]: val };
      if (key === 'shopName' && (!prev.shopCode || prev.shopCode === suggestCode(prev.shopName))) {
        next.shopCode = suggestCode(val);
      }
      return next;
    });
  };

  const requestOtp = async (event) => {
    if (event) event.preventDefault();
    if (form.password !== form.confirm) {
      toast('Passwords do not match. Please re-type carefully.', 'bad');
      return;
    }
    setBusy(true);
    const out = await run(() =>
      post('/auth/signup/request', {
        shopName: form.shopName,
        city: form.city || 'Main Branch',
        shopCode: form.shopCode,
        ownerName: form.ownerName,
        loginId: form.loginId,
        email: form.email,
        password: form.password,
        includeDemo: form.includeDemo,
      }),
    );
    if (out) {
      setDevNotice(Boolean(out.devNotice));
      setStep('verify');
      startWait();
    }
    setBusy(false);
  };

  const verifyOtp = async (event) => {
    event.preventDefault();
    setBusy(true);
    await run(async () => {
      const me = await post('/auth/signup/verify', { shopCode: form.shopCode, code });
      rememberShop(form.shopCode.toUpperCase());
      onSignup(me);
    }, 'Welcome to Velora POS!');
    setBusy(false);
  };

  return (
    <AuthLayout
      title={step === 'details' ? 'Launch your store' : 'Verify your email'}
      subtitle={
        step === 'details'
          ? 'Create your Velora POS workspace for any retail, fashion, cosmetics, or general store.'
          : `Enter the 6-digit code sent to ${form.email}`
      }
    >
      <div className="stepper-bar" aria-label="Signup progress">
        <span className={step === 'details' ? 'active' : 'done'}>
          <CheckCircle2 size={14} /> 1. Store & Owner
        </span>
        <i />
        <span className={step === 'verify' ? 'active' : ''}>
          <Mail size={14} /> 2. Email OTP
        </span>
      </div>

      {step === 'details' ? (
        <form onSubmit={requestOtp} className="signup-form">
          <div className="form-grid">
            <label>
              Shop name
              <input value={form.shopName} onChange={set('shopName')} placeholder="e.g. Velora Style & Beauty" autoComplete="organization" required />
            </label>
            <label>
              Branch / City
              <input value={form.city} onChange={set('city')} placeholder="e.g. Main Branch" />
            </label>
            <label>
              Unique shop code
              <input
                value={form.shopCode}
                onChange={(e) => setForm({ ...form, shopCode: e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20) })}
                placeholder="VELORA"
                required
              />
            </label>
            <label>
              Owner name
              <input value={form.ownerName} onChange={set('ownerName')} placeholder="Your full name" autoComplete="name" required />
            </label>
            <label>
              Owner login ID
              <input value={form.loginId} onChange={set('loginId')} placeholder="owner" autoCapitalize="none" autoComplete="username" required />
            </label>
            <label>
              Email address (receives OTP)
              <input type="email" value={form.email} onChange={set('email')} placeholder="owner@yourstore.com" autoComplete="email" required />
            </label>
          </div>

          <div className="form-grid">
            <PasswordInput
              label="Password (8+ chars, letter + number)"
              value={form.password}
              onChange={(v) => setForm({ ...form, password: v })}
              autoComplete="new-password"
            />
            <PasswordInput
              label="Confirm password"
              value={form.confirm}
              onChange={(v) => setForm({ ...form, confirm: v })}
              autoComplete="new-password"
            />
          </div>

          <label className="check signup-check">
            <input type="checkbox" checked={form.includeDemo} onChange={set('includeDemo')} />
            <span>Preload universal starter catalog (Apparel, Cosmetics, Accessories, Units & Staff)</span>
          </label>

          <p className="soft-hint">
            <Mail size={14} />
            A 6-digit verification code will be sent to your email address (or shown in your server terminal if SMTP is not set up yet).
          </p>

          <button className="primary big" disabled={busy}>
            <Store size={17} /> {busy ? 'Sending code…' : 'Send verification code'}
          </button>
          <div className="row center">
            <small>
              Already have a store? <a href="#/login">Sign in</a> · <a href="#/vendor">Vendor Console</a>
            </small>
          </div>
        </form>
      ) : (
        <form onSubmit={verifyOtp}>
          <div className="soft-hint">
            <Mail size={15} />
            <span>
              {devNotice
                ? 'Local dev mode: SMTP is not configured, so the 6-digit code was printed in your PowerShell / server terminal.'
                : `Check the inbox (and spam folder) of ${form.email}. Codes expire in 10 minutes.`}
            </span>
          </div>
          <CodeInput value={code} onChange={setCode} />
          <button className="primary big" disabled={busy}>
            {busy ? 'Launching workspace…' : 'Verify & launch store'}
          </button>
          <div className="row between">
            <button type="button" className="link" onClick={() => setStep('details')}>
              Edit store details
            </button>
            <button type="button" className="link" disabled={wait > 0 || busy} onClick={() => requestOtp()}>
              {wait ? `Resend in ${wait}s` : 'Resend code'}
            </button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
