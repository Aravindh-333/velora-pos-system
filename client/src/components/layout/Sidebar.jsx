import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { SECTIONS, sectionForRoute } from '../../routes.js';
import { APP_BRAND, getLanguage, t } from '../../lib/theme.js';

export default function Sidebar({ me, current, open, collapsed, onClose, onLogout }) {
  const [lang, setLang] = useState(getLanguage);
  const [activeSectionId, setActiveSectionId] = useState(() => sectionForRoute(current).id);

  useEffect(() => {
    setActiveSectionId(sectionForRoute(current).id);
  }, [current]);

  useEffect(() => {
    const sync = (e) => setLang(e.detail || getLanguage());
    window.addEventListener('lang-changed', sync);
    return () => window.removeEventListener('lang-changed', sync);
  }, []);

  const visibleSections = SECTIONS.map((s) => ({
    ...s,
    routes: s.routes.filter((r) => r.roles.includes(me.user.role)),
  })).filter((s) => s.routes.length > 0);

  const activeSection = visibleSections.find((s) => s.id === activeSectionId) || visibleSections[0];

  return (
    <>
      {open && <button className="scrim" onClick={onClose} aria-label="Close menu" />}
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="rail" role="tablist" aria-label="Modules">
          <a className="rail-logo" href="#/home" onClick={onClose} title={APP_BRAND.name}>
            <img src={me.shop.logo || '/icon.svg'} alt={APP_BRAND.shortName} />
          </a>
          {visibleSections.map((section) => {
            const Icon = section.Icon;
            const isActive = activeSection.id === section.id;
            return (
              <button
                key={section.id}
                type="button"
                className={`rail-btn${isActive ? ' on' : ''}`}
                title={t(section.title, lang)}
                aria-label={t(section.title, lang)}
                onClick={() => {
                  setActiveSectionId(section.id);
                  if (collapsed && section.routes[0]) {
                    window.location.hash = `#/${section.routes[0].id}`;
                  }
                }}
              >
                <Icon size={20} aria-hidden="true" />
              </button>
            );
          })}
          <div className="rail-spacer" />
          <button className="rail-btn" type="button" onClick={onLogout} title="Sign out" aria-label="Sign out">
            <LogOut size={19} aria-hidden="true" />
          </button>
        </div>

        <div className="subnav">
          <a className="subnav-brand" href="#/home" onClick={onClose}>
            <strong>Velora</strong>
            <small>{me.shop.name}</small>
          </a>
          <h4 className="subnav-title">{t(activeSection.title, lang)}</h4>
          <nav className="subnav-links" aria-label={activeSection.title}>
            {activeSection.routes.map(({ id, label, Icon }) => (
              <a
                key={id}
                href={`#/${id}`}
                onClick={onClose}
                className={current === id ? 'on' : ''}
                aria-current={current === id ? 'page' : undefined}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{t(label, lang)}</span>
              </a>
            ))}
          </nav>
          <div className="subnav-foot">
            <b>{APP_BRAND.shortName}</b>
            <span>v{APP_BRAND.version} · {APP_BRAND.release}</span>
          </div>
        </div>
      </aside>
    </>
  );
}
