import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { api, post } from './lib/api.js';
import { go, useHashRoute } from './lib/hooks.js';
import { run } from './lib/toast.js';
import { Toasts } from './components/ui.jsx';
import Sidebar from './components/layout/Sidebar.jsx';
import Topbar from './components/layout/Topbar.jsx';
import CommandPalette from './components/layout/CommandPalette.jsx';
import { routesFor } from './routes.js';

const Welcome = lazy(() => import('./pages/auth/Welcome.jsx'));
const Login = lazy(() => import('./pages/auth/Login.jsx'));
const Signup = lazy(() => import('./pages/auth/Signup.jsx'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword.jsx'));
const ChangePassword = lazy(() => import('./pages/auth/ChangePassword.jsx'));
const Vendor = lazy(() => import('./pages/admin/Vendor.jsx'));

function Screen() {
  const route = useHashRoute();
  const [me, setMe] = useState(undefined);
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('velora.sidebar.collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [paletteOpen, setPaletteOpen] = useState(false);

  const refresh = useCallback(
    () =>
      api('/auth/me')
        .then(setMe)
        .catch(() => setMe(null)),
    [],
  );

  useEffect(() => {
    const signedOut = () => {
      setMe(null);
      go('login');
    };
    window.addEventListener('signed-out', signedOut);
    refresh();
    return () => window.removeEventListener('signed-out', signedOut);
  }, [refresh]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (!me) return;
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [me]);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('velora.sidebar.collapsed', next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  if (route === 'vendor') return <Vendor />;
  if (me === undefined) return <div className="splash">Loading Velora POS…</div>;

  const signedIn = (account) => {
    setMe(account);
    go('home');
  };
  if (!me) {
    if (route === 'login') return <Login onLogin={signedIn} />;
    if (route === 'signup') return <Signup onSignup={signedIn} />;
    if (route === 'forgot') return <ForgotPassword />;
    return <Welcome />;
  }
  if (me.user.mustChangePassword) return <ChangePassword onDone={refresh} />;

  const allowed = routesFor(me.user.role);
  const current = allowed.find((r) => r.id === route) || allowed[0];
  const Current = current.component;
  const logout = () =>
    run(async () => {
      await post('/auth/logout');
      setMe(null);
      go('welcome');
    });

  return (
    <div className={`shell${collapsed ? ' collapsed' : ''}`}>
      <Sidebar
        me={me}
        current={current.id}
        open={menuOpen}
        collapsed={collapsed}
        onClose={() => setMenuOpen(false)}
        onLogout={logout}
      />
      <div className="content">
        <Topbar
          me={me}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
          onMenu={() => setMenuOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
          onLogout={logout}
        />
        <main key={current.id}>
          <Suspense fallback={<p className="empty">Loading…</p>}>
            <Current me={me} refresh={refresh} />
          </Suspense>
        </main>
      </div>
      <CommandPalette me={me} open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <>
      <Suspense fallback={<div className="splash">Loading Velora POS…</div>}>
        <Screen />
      </Suspense>
      <Toasts />
    </>
  );
}
