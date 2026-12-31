import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ScanBarcode,
  Scissors,
  Search,
  Settings,
  ShieldCheck,
  Shirt,
  UserPlus,
  UserRound,
} from 'lucide-react';
import { api } from '../../lib/api.js';
import { THEMES, applyTheme, currentTheme, getLanguage, setLanguage, t } from '../../lib/theme.js';
import { Avatar } from '../ui.jsx';

export function ThemePicker() {
  const [theme, setTheme] = useState(currentTheme);
  useEffect(() => {
    const sync = () => setTheme(currentTheme());
    window.addEventListener('theme-changed', sync);
    return () => window.removeEventListener('theme-changed', sync);
  }, []);
  return (
    <div className="theme-picker" role="group" aria-label="Colour theme">
      {THEMES.map((tPreset) => (
        <button
          key={tPreset.id}
          type="button"
          className={theme === tPreset.id ? 'on' : ''}
          style={{ '--a': tPreset.swatch[0], '--b': tPreset.swatch[1] }}
          onClick={() => {
            applyTheme(tPreset.id);
            setTheme(tPreset.id);
          }}
          aria-label={tPreset.name}
          aria-pressed={theme === tPreset.id}
          title={tPreset.name}
        />
      ))}
    </div>
  );
}

export default function Topbar({ me, collapsed, onToggleCollapse, onMenu, onOpenPalette, onLogout }) {
  const [openMenu, setOpenMenu] = useState(null); // 'add' | 'notif' | 'profile' | null
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lang, setLang] = useState(getLanguage);
  const [notif, setNotif] = useState({ count: 0, heldCount: 0, items: [] });
  const barRef = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (barRef.current && !barRef.current.contains(e.target)) setOpenMenu(null);
    };
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api('/notifications')
        .then((d) => alive && setNotif(d))
        .catch(() => {});
    load();
    const timer = setInterval(load, 60e3);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  };

  const changeLang = (next) => {
    setLang(next);
    setLanguage(next);
  };

  const role = me.user.role;
  const quickAdd = [
    role !== 'stock' && ['#/new-bill', ScanBarcode, 'New bill'],
    role !== 'cashier' && ['#/products', Shirt, 'New product'],
    role !== 'stock' && ['#/customers', UserPlus, 'New customer'],
    role !== 'stock' && ['#/alterations', Scissors, 'Alteration ticket'],
  ].filter(Boolean);

  return (
    <header className="topbar" ref={barRef}>
      <button className="topbar-icon menu-mobile" type="button" onClick={onMenu} aria-label="Open menu">
        <Menu size={20} />
      </button>
      <button
        className="topbar-icon collapse-desktop"
        type="button"
        onClick={onToggleCollapse}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
      </button>

      <div className="menu-anchor">
        <button
          className="topbar-add"
          type="button"
          onClick={() => setOpenMenu(openMenu === 'add' ? null : 'add')}
        >
          <Plus size={16} /> <span>Add</span>
        </button>
        {openMenu === 'add' && (
          <div className="popover left">
            {quickAdd.map(([href, Icon, label]) => (
              <a key={href} href={href} onClick={() => setOpenMenu(null)}>
                <Icon size={16} /> {t(label, lang)}
              </a>
            ))}
          </div>
        )}
      </div>

      <button className="cmd-trigger" type="button" onClick={onOpenPalette} aria-label="Search anything">
        <span>
          <Search size={16} /> <b>{t('Search anything', lang)}</b>
        </span>
        <kbd>Ctrl K</kbd>
      </button>

      <select
        className="lang-select"
        aria-label="Language"
        value={lang}
        onChange={(e) => changeLang(e.target.value)}
      >
        <option value="en">English</option>
        <option value="ta">தமிழ்</option>
      </select>

      <button
        className="topbar-icon topbar-fullscreen"
        type="button"
        onClick={toggleFullscreen}
        title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
      >
        {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
      </button>

      <a className="topbar-icon" href="#/themes" title="Theme Studio" aria-label="Theme Studio">
        <Palette size={18} />
      </a>

      <div className="menu-anchor">
        <button
          className="topbar-icon"
          type="button"
          onClick={() => setOpenMenu(openMenu === 'notif' ? null : 'notif')}
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell size={18} />
          {notif.count > 0 && <span className="notif-dot">{notif.count}</span>}
        </button>
        {openMenu === 'notif' && (
          <div className="popover wide">
            <div className="popover-head">
              <b>Alerts ({notif.count})</b>
              <small>{notif.heldCount ? `${notif.heldCount} parked bill(s)` : 'Low stock & tailoring due'}</small>
            </div>
            {notif.items.length === 0 ? (
              <p className="empty">All caught up!</p>
            ) : (
              notif.items.map((item, i) => (
                <a
                  key={i}
                  className="notif-item"
                  href={item.href}
                  onClick={() => setOpenMenu(null)}
                >
                  <b>{item.title}</b>
                  <small>{item.sub}</small>
                </a>
              ))
            )}
          </div>
        )}
      </div>

      <div className="menu-anchor">
        <button
          className="profile-btn"
          type="button"
          onClick={() => setOpenMenu(openMenu === 'profile' ? null : 'profile')}
        >
          <Avatar name={me.user.name} />
          <span className="profile-label">
            {me.user.name} ({me.user.role})
          </span>
          <ChevronDown size={14} />
        </button>
        {openMenu === 'profile' && (
          <div className="popover">
            <div className="popover-head">
              <b>{me.user.name}</b>
              <small>
                {me.shop.name} · {me.shop.code}
              </small>
            </div>
            <a href="#/account" onClick={() => setOpenMenu(null)}>
              <UserRound size={16} /> My account
            </a>
            <a href="#/themes" onClick={() => setOpenMenu(null)}>
              <Palette size={16} /> Theme Studio
            </a>
            {['owner', 'manager'].includes(role) && (
              <a href="#/system" onClick={() => setOpenMenu(null)}>
                <ShieldCheck size={16} /> System & About
              </a>
            )}
            {role === 'owner' && (
              <a href="#/settings" onClick={() => setOpenMenu(null)}>
                <Settings size={16} /> Settings
              </a>
            )}
            <button type="button" className="danger" onClick={onLogout}>
              <LogOut size={16} /> Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
