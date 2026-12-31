import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Palette, Search, Shirt, User, X } from 'lucide-react';
import { api } from '../../lib/api.js';
import { go } from '../../lib/hooks.js';
import { THEME_PRESETS, applyTheme } from '../../lib/theme.js';
import { rupees } from '../../lib/format.js';
import { routesFor } from '../../routes.js';

export default function CommandPalette({ me, open, onClose }) {
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState({ products: [], customers: [] });
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setHits({ products: [], customers: [] });
    setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (q.length < 2) {
      setHits({ products: [], customers: [] });
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const [products, customers] = await Promise.all([
          api('/variants?search=' + encodeURIComponent(q)).catch(() => []),
          me.user.role === 'stock'
            ? Promise.resolve([])
            : api('/customers?search=' + encodeURIComponent(q)).catch(() => []),
        ]);
        setHits({ products: products.slice(0, 5), customers: customers.slice(0, 4) });
      } catch {
        /* ignore */
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, open, me.user.role]);

  const navItems = useMemo(() => {
    const allowed = routesFor(me.user.role);
    const q = query.trim().toLowerCase();
    return allowed.filter(
      (r) => !q || `${r.label} ${r.blurb || ''} ${r.id}`.toLowerCase().includes(q),
    );
  }, [query, me.user.role]);

  const themeItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !('theme dark light night coffee macos wine emerald'.includes(q) || THEME_PRESETS.some((p) => p.name.toLowerCase().includes(q)))) {
      return [];
    }
    return THEME_PRESETS.filter((p) => p.name.toLowerCase().includes(q) || p.mode.includes(q)).slice(0, 5);
  }, [query]);

  if (!open) return null;

  const jump = (routeId) => {
    go(routeId);
    onClose();
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cmd-modal" role="dialog" aria-modal="true" aria-label="Search anything">
        <div className="cmd-input-row">
          <Search size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search screens, products, customers, or themes…"
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && navItems[0]) jump(navItems[0].id);
            }}
          />
          <button type="button" className="icon" onClick={onClose} aria-label="Close search">
            <X size={17} />
          </button>
        </div>

        <div className="cmd-list">
          {navItems.length > 0 && (
            <>
              <div className="cmd-group-label">Navigation</div>
              {navItems.slice(0, 8).map(({ id, label, blurb, Icon }) => (
                <button key={id} type="button" className="cmd-item" onClick={() => jump(id)}>
                  <span>
                    <Icon size={16} />
                    <b>{label}</b>
                    {blurb && <small>{blurb}</small>}
                  </span>
                  <ArrowRight size={14} />
                </button>
              ))}
            </>
          )}

          {hits.products.length > 0 && (
            <>
              <div className="cmd-group-label">Products</div>
              {hits.products.map((p) => (
                <button key={p.id} type="button" className="cmd-item" onClick={() => jump(me.user.role === 'cashier' ? 'new-bill' : 'products')}>
                  <span>
                    <Shirt size={16} />
                    <b>{p.name}</b>
                    <small>
                      {p.size} {p.color} · {p.stock} left
                    </small>
                  </span>
                  <strong>{rupees(p.price)}</strong>
                </button>
              ))}
            </>
          )}

          {hits.customers.length > 0 && (
            <>
              <div className="cmd-group-label">Customers</div>
              {hits.customers.map((c) => (
                <button key={c.id} type="button" className="cmd-item" onClick={() => jump('customers')}>
                  <span>
                    <User size={16} />
                    <b>{c.name}</b>
                    <small>{c.phone}</small>
                  </span>
                  <small>{c.points} pts</small>
                </button>
              ))}
            </>
          )}

          {themeItems.length > 0 && (
            <>
              <div className="cmd-group-label">Switch Theme</div>
              {themeItems.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="cmd-item"
                  onClick={() => {
                    applyTheme(preset.id);
                    onClose();
                  }}
                >
                  <span>
                    <Palette size={16} />
                    <b>{preset.name}</b>
                    <small>{preset.mode} theme</small>
                  </span>
                  <ArrowRight size={14} />
                </button>
              ))}
            </>
          )}

          {!navItems.length && !hits.products.length && !hits.customers.length && !themeItems.length && (
            <p className="empty">No matches for "{query}"</p>
          )}
        </div>

        <div className="cmd-foot">
          <span>Velora POS · Quick Finder</span>
          <span>Press Esc to close</span>
        </div>
      </div>
    </div>
  );
}
