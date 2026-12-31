import { useEffect, useState } from 'react';
import { Check, Moon, RotateCcw, Sun, Type } from 'lucide-react';
import {
  DEFAULT_CUSTOM,
  DEFAULT_TYPOGRAPHY,
  FONT_FAMILIES,
  THEME_PRESETS,
  applyTheme,
  currentTheme,
  getCustomColors,
  getEffectiveColors,
  getTypography,
  resetThemeCustomization,
} from '../../lib/theme.js';
import { Tilt } from '../ui.jsx';

const COLOR_FIELDS = [
  ['brand', 'Primary Color'],
  ['ground', 'Background Color'],
  ['panel', 'Card Background'],
  ['sidebar', 'Sidebar Background'],
  ['ink', 'Heading Text Color'],
  ['muted', 'Body Text Color'],
];

export default function ThemeStudio() {
  const [selected, setSelected] = useState(currentTheme);
  const [custom, setCustom] = useState(getCustomColors);
  const [type, setType] = useState(getTypography);

  const effective = getEffectiveColors(selected, custom);
  const light = THEME_PRESETS.filter((p) => p.mode === 'light');
  const dark = THEME_PRESETS.filter((p) => p.mode === 'dark');

  useEffect(() => {
    const sync = () => setSelected(currentTheme());
    window.addEventListener('theme-changed', sync);
    return () => window.removeEventListener('theme-changed', sync);
  }, []);

  const pickPreset = (id) => {
    setSelected(id);
    const nextCustom = { ...DEFAULT_CUSTOM };
    setCustom(nextCustom);
    applyTheme(id, nextCustom, type);
  };

  const updateColor = (key, value) => {
    const next = { ...custom, [key]: value };
    setCustom(next);
    if (!value || /^#[0-9a-fA-F]{6}$/.test(value)) applyTheme(selected, next, type);
  };

  const updateType = (patch) => {
    const next = { ...type, ...patch };
    setType(next);
    applyTheme(selected, custom, next);
  };

  const resetAll = () => {
    setCustom({ ...DEFAULT_CUSTOM });
    setType({ ...DEFAULT_TYPOGRAPHY });
    resetThemeCustomization(selected);
  };

  const renderGroup = (label, Icon, list) => (
    <div className="theme-section">
      <div className="theme-section-title">
        <Icon size={15} /> {label}
      </div>
      <div className="theme-grid">
        {list.map((preset) => {
          const active = selected === preset.id;
          return (
            <Tilt
              as="button"
              key={preset.id}
              type="button"
              className={`theme-card${active ? ' on' : ''}`}
              onClick={() => pickPreset(preset.id)}
            >
              <div className="theme-swatches">
                <i style={{ background: preset.swatch[0] }} />
                <i style={{ background: preset.swatch[1] }} />
                {active && (
                  <span className="theme-check">
                    <Check size={12} />
                  </span>
                )}
              </div>
              <b>{preset.name}</b>
              <small>{preset.desc}</small>
            </Tilt>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="theme-studio">
      <div className="row between">
        <div>
          <h2>Theme Studio</h2>
          <small>Choose a preset or fine-tune colors and typography for this device.</small>
        </div>
        <button type="button" onClick={resetAll}>
          <RotateCcw size={15} /> Reset custom
        </button>
      </div>

      {renderGroup('Light Themes', Sun, light)}
      {renderGroup('Dark Themes', Moon, dark)}

      <div className="panel theme-block">
        <div className="theme-section-title">Custom Colors</div>
        <div className="color-grid">
          {COLOR_FIELDS.map(([key, label]) => (
            <label key={key}>
              {label}
              <div className="color-input-wrap">
                <input
                  type="color"
                  value={/^#[0-9a-fA-F]{6}$/.test(effective[key]) ? effective[key] : '#e0a458'}
                  onChange={(e) => updateColor(key, e.target.value)}
                  aria-label={`${label} picker`}
                />
                <input
                  type="text"
                  value={(custom[key] || effective[key] || '').toUpperCase()}
                  onChange={(e) => updateColor(key, e.target.value)}
                  maxLength={7}
                  placeholder="#E0A458"
                />
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="panel theme-block">
        <div className="theme-section-title">
          <Type size={15} /> Typography
        </div>
        <div className="form-grid three">
          <label>
            Font Family
            <select value={type.fontFamily} onChange={(e) => updateType({ fontFamily: e.target.value })}>
              {FONT_FAMILIES.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Font Size ({type.fontSize}px)
            <input
              type="range"
              min="12"
              max="18"
              step="1"
              value={type.fontSize}
              onChange={(e) => updateType({ fontSize: Number(e.target.value) })}
            />
          </label>
          <label>
            Font Weight ({type.fontWeight})
            <select value={type.fontWeight} onChange={(e) => updateType({ fontWeight: Number(e.target.value) })}>
              <option value="400">Regular (400)</option>
              <option value="500">Medium (500)</option>
              <option value="600">SemiBold (600)</option>
              <option value="700">Bold (700)</option>
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}
