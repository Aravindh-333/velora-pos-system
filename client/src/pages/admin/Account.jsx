import { useState } from 'react';
import { post } from '../../lib/api.js';
import { run } from '../../lib/toast.js';
import { Page } from '../../components/ui.jsx';
import { ThemePicker } from '../../components/layout/Topbar.jsx';
import PasswordForm from '../auth/PasswordForm.jsx';
import { PasswordInput } from '../auth/fields.jsx';

export default function Account({ me, refresh }) {
  const [email, setEmail] = useState(me.user.email || '');
  const [current, setCurrent] = useState('');
  const saveEmail = async (event) => {
    event.preventDefault();
    if (await run(() => post('/auth/email', { email, current }), 'Email saved')) {
      setCurrent('');
      refresh();
    }
  };
  return (
    <Page title="My account" subtitle={`${me.user.name}, login ID ${me.user.login}`}>
      <div className="cards wide">
        <form className="panel" onSubmit={saveEmail}>
          <h3>Email for sign-in codes</h3>
          <p>Needed for "Forgot password" and signing in with a code.</p>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <PasswordInput label="Current password, to confirm" value={current} onChange={setCurrent} />
          <button className="primary big">Save email</button>
        </form>
        <div className="panel">
          <h3>Change password</h3>
          <PasswordForm />
        </div>
        <div className="panel">
          <h3>Appearance & Theme Studio</h3>
          <p>Quick pick a palette here, or open the full Theme Studio for custom colors and typography.</p>
          <ThemePicker />
          <a className="button" href="#/themes">
            Open Theme Studio
          </a>
        </div>
      </div>
    </Page>
  );
}
