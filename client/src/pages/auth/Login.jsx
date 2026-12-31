import { useState } from 'react';
import { KeyRound, Mail } from 'lucide-react';
import { post } from '../../lib/api.js';
import { run } from '../../lib/toast.js';
import { Chips } from '../../components/ui.jsx';
import AuthLayout from './AuthLayout.jsx';
import { AccountFields, CodeInput, PasswordInput, rememberShop, useAccountFields, useCountdown } from './fields.jsx';

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('password');
  const [account, setAccount] = useAccountFields();
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wait, startWait] = useCountdown();

  const sendCode = async () => {
    const ok = await run(() => post('/auth/otp/request', { ...account, purpose: 'login' }));
    if (ok) {
      setSent(true);
      startWait();
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    if (mode === 'code' && !sent) {
      await sendCode();
    } else {
      await run(async () => {
        const me = await post(mode === 'code' ? '/auth/otp/login' : '/auth/login', { ...account, password, code });
        rememberShop(account.shopCode);
        onLogin(me);
      });
    }
    setBusy(false);
  };

  const label = mode === 'password' ? 'Sign in' : sent ? 'Verify and sign in' : 'Email me a code';

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to open your shop">
      <Chips
        label="How to sign in"
        value={mode}
        onChange={(next) => {
          setMode(next);
          setSent(false);
          setCode('');
        }}
        options={[
          [
            'password',
            <>
              <KeyRound size={15} /> Password
            </>,
          ],
          [
            'code',
            <>
              <Mail size={15} /> Email code
            </>,
          ],
        ]}
      />
      <form onSubmit={submit}>
        <AccountFields
          value={account}
          onChange={(next) => {
            setAccount(next);
            setSent(false);
          }}
        />
        {mode === 'password' && <PasswordInput label="Password" value={password} onChange={setPassword} />}
        {mode === 'code' && sent && (
          <>
            <p className="notice">If this login has an email saved, a code is on its way. It lasts 10 minutes.</p>
            <CodeInput value={code} onChange={setCode} />
          </>
        )}
        <button className="primary big" disabled={busy}>
          {busy ? 'Please wait…' : label}
        </button>
        <div className="row between">
          <a href="#/forgot">Forgot password?</a>
          {mode === 'code' && sent ? (
            <button type="button" className="link" disabled={wait > 0} onClick={sendCode}>
              {wait ? `Send again in ${wait}s` : 'Send again'}
            </button>
          ) : (
            <a href="#/signup">Create new shop</a>
          )}
        </div>
      </form>
    </AuthLayout>
  );
}
