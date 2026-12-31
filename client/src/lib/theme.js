// Theme Studio: Light & Dark presets (inspired by modern desktop POS systems),
// classic Velora menswear palettes, custom colors, and typography.

export const APP_BRAND = {
  name: 'Velora POS',
  shortName: 'Velora POS',
  tagline: 'Unified Retail & Billing Suite',
  release: 'Cloud & Desktop Suite',
  version: '2.5.0',
};

export const THEME_PRESETS = [
  // Light Themes
  {
    id: 'eye-comfort',
    mode: 'light',
    name: 'Eye Comfort',
    desc: 'easy on eyes · all-day',
    swatch: ['#F3EFE4', '#2F6B55'],
    colors: {
      brand: '#2F6B55',
      brandDeep: '#1E4637',
      brandSoft: '#E3ECE6',
      accent: '#D89B3C',
      accentInk: '#1E1A14',
      ground: '#F3EFE4',
      panel: '#FAF7F0',
      sidebar: '#1E4637',
      sidebarInk: '#F4F1EA',
      line: '#DDD6C5',
      ink: '#24231D',
      muted: '#656254',
    },
  },
  {
    id: 'clean-light',
    mode: 'light',
    name: 'Clean Light',
    desc: 'minimal · office',
    swatch: ['#FFFFFF', '#475569'],
    colors: {
      brand: '#334155',
      brandDeep: '#0F172A',
      brandSoft: '#EEF2F6',
      accent: '#E0A458',
      accentInk: '#1A1612',
      ground: '#F8FAFC',
      panel: '#FFFFFF',
      sidebar: '#0F172A',
      sidebarInk: '#F1F5F9',
      line: '#E2E8F0',
      ink: '#0F172A',
      muted: '#64748B',
    },
  },
  {
    id: 'macos',
    mode: 'light',
    name: 'macOS',
    desc: 'clean · light',
    swatch: ['#FFFFFF', '#0A84FF'],
    colors: {
      brand: '#0A66D6',
      brandDeep: '#14213D',
      brandSoft: '#E8F1FD',
      accent: '#0A84FF',
      accentInk: '#FFFFFF',
      ground: '#F5F5F7',
      panel: '#FFFFFF',
      sidebar: '#1C2230',
      sidebarInk: '#F2F4F8',
      line: '#E1E1E6',
      ink: '#1D1D1F',
      muted: '#6E6E73',
    },
  },
  {
    id: 'default',
    mode: 'light',
    name: 'Default',
    desc: 'bright · indigo',
    swatch: ['#FFFFFF', '#4F46E5'],
    colors: {
      brand: '#4F46E5',
      brandDeep: '#1E1B4B',
      brandSoft: '#ECEBFC',
      accent: '#F59E0B',
      accentInk: '#1E1B4B',
      ground: '#F6F7FB',
      panel: '#FFFFFF',
      sidebar: '#1E1B4B',
      sidebarInk: '#F1F0FF',
      line: '#E4E6F0',
      ink: '#1A1B2E',
      muted: '#60637A',
    },
  },
  {
    id: 'coffee',
    mode: 'light',
    name: 'Coffee',
    desc: 'warm · espresso',
    swatch: ['#F7F1EB', '#6F4E37'],
    colors: {
      brand: '#6F4E37',
      brandDeep: '#3A261A',
      brandSoft: '#EFE5DC',
      accent: '#C9965B',
      accentInk: '#241710',
      ground: '#F7F1EB',
      panel: '#FFFBF7',
      sidebar: '#2E1E14',
      sidebarInk: '#F5EBE0',
      line: '#E4D5C7',
      ink: '#2C1D14',
      muted: '#7A6252',
    },
  },

  // Signature Dark Themes
  {
    id: 'midnight-teal',
    mode: 'dark',
    name: 'Midnight Teal',
    desc: 'signature · modern SaaS',
    swatch: ['#091316', '#2DD4BF'],
    colors: {
      brand: '#2DD4BF',
      brandDeep: '#070F12',
      brandSoft: '#142C33',
      accent: '#F5C77E',
      accentInk: '#171209',
      ground: '#091316',
      panel: '#101F24',
      sidebar: '#070F12',
      sidebarInk: '#EDF6F7',
      line: '#1D353C',
      ink: '#F1F7F8',
      muted: '#8BA6AD',
    },
  },
  {
    id: 'soft-dark',
    mode: 'dark',
    name: 'Soft Dark',
    desc: 'dimmed · all-day',
    swatch: ['#161B22', '#4C9AFF'],
    colors: {
      brand: '#4C9AFF',
      brandDeep: '#0D1117',
      brandSoft: '#1F2937',
      accent: '#63B3ED',
      accentInk: '#0B1220',
      ground: '#141921',
      panel: '#1C222D',
      sidebar: '#10151C',
      sidebarInk: '#E6EDF3',
      line: '#2D3748',
      ink: '#E6EDF3',
      muted: '#9AA5B4',
    },
  },
  {
    id: 'warm-night',
    mode: 'dark',
    name: 'Warm Night',
    desc: 'warm · late-night',
    swatch: ['#1C1A17', '#E0A458'],
    colors: {
      brand: '#E0A458',
      brandDeep: '#211D16',
      brandSoft: '#2E281F',
      accent: '#E0A458',
      accentInk: '#1A1610',
      ground: '#1C1A17',
      panel: '#252119',
      sidebar: '#211D16',
      sidebarInk: '#EDE4D3',
      line: '#3A3327',
      ink: '#EDE4D3',
      muted: '#B8AB97',
    },
  },
  {
    id: 'terminal',
    mode: 'dark',
    name: 'Terminal',
    desc: 'B&W · cmd',
    swatch: ['#0D0D0D', '#F2F2F2'],
    colors: {
      brand: '#E5E5E5',
      brandDeep: '#050505',
      brandSoft: '#222222',
      accent: '#4ADE80',
      accentInk: '#052E16',
      ground: '#0D0D0D',
      panel: '#161616',
      sidebar: '#080808',
      sidebarInk: '#F5F5F5',
      line: '#2A2A2A',
      ink: '#F2F2F2',
      muted: '#A1A1AA',
    },
  },
  {
    id: 'turbo-c',
    mode: 'dark',
    name: 'Turbo C',
    desc: 'DOS · retro',
    swatch: ['#0000A8', '#FFFF54'],
    colors: {
      brand: '#FFFF54',
      brandDeep: '#00006E',
      brandSoft: '#0E0EC4',
      accent: '#FFFF54',
      accentInk: '#000050',
      ground: '#000084',
      panel: '#0000A8',
      sidebar: '#000068',
      sidebarInk: '#FFFFFF',
      line: '#3838D8',
      ink: '#FFFFFF',
      muted: '#A8FFFF',
    },
  },
  {
    id: 'vscode',
    mode: 'dark',
    name: 'VS Code',
    desc: 'dark · studio',
    swatch: ['#1E1E1E', '#3794FF'],
    colors: {
      brand: '#3794FF',
      brandDeep: '#181818',
      brandSoft: '#2A2D2E',
      accent: '#3794FF',
      accentInk: '#FFFFFF',
      ground: '#1E1E1E',
      panel: '#252526',
      sidebar: '#181818',
      sidebarInk: '#D4D4D4',
      line: '#333333',
      ink: '#E4E4E4',
      muted: '#9CA3AF',
    },
  },

  // Signature Retail Palettes
  {
    id: 'wine',
    mode: 'light',
    name: 'Velvet Plum',
    desc: 'boutique · silk',
    swatch: ['#8A1F47', '#F0AC1C'],
    colors: {
      brand: '#8A1F47',
      brandDeep: '#470E27',
      brandSoft: '#FBE8EE',
      accent: '#F0AC1C',
      accentInk: '#2A1520',
      ground: '#FDF7F8',
      panel: '#FFFFFF',
      sidebar: '#2D0D1B',
      sidebarInk: '#FFFFFF',
      line: '#EFDFE4',
      ink: '#2A1520',
      muted: '#745D66',
    },
  },
  {
    id: 'emerald',
    mode: 'light',
    name: 'Emerald Studio',
    desc: 'fresh · heritage',
    swatch: ['#12694A', '#E8B84A'],
    colors: {
      brand: '#12694A',
      brandDeep: '#0A3527',
      brandSoft: '#E2F2EA',
      accent: '#E8B84A',
      accentInk: '#12261D',
      ground: '#F5FAF7',
      panel: '#FFFFFF',
      sidebar: '#0B2B20',
      sidebarInk: '#FFFFFF',
      line: '#D9EAE1',
      ink: '#12261D',
      muted: '#52685C',
    },
  },
  {
    id: 'sunset',
    mode: 'light',
    name: 'Coral Bloom',
    desc: 'cosmetics · warm',
    swatch: ['#AD3812', '#F77FA0'],
    colors: {
      brand: '#AD3812',
      brandDeep: '#5F1C0B',
      brandSoft: '#FDE8E0',
      accent: '#F77FA0',
      accentInk: '#33101A',
      ground: '#FFF8F5',
      panel: '#FFFFFF',
      sidebar: '#3A130A',
      sidebarInk: '#FFFFFF',
      line: '#F3DED5',
      ink: '#331610',
      muted: '#7A5C54',
    },
  },
  {
    id: 'noir',
    mode: 'light',
    name: 'Obsidian Gold',
    desc: 'luxury · studio',
    swatch: ['#2A2326', '#DCAB2E'],
    colors: {
      brand: '#2A2326',
      brandDeep: '#141112',
      brandSoft: '#EEEAE7',
      accent: '#DCAB2E',
      accentInk: '#1C1718',
      ground: '#F8F6F4',
      panel: '#FFFFFF',
      sidebar: '#141112',
      sidebarInk: '#F5EFE6',
      line: '#E4DDD8',
      ink: '#1C1718',
      muted: '#6A605C',
    },
  },
];

// Keep compatibility alias for components referencing THEMES
export const THEMES = THEME_PRESETS.filter((t) =>
  ['midnight-teal', 'warm-night', 'soft-dark', 'wine', 'emerald', 'clean-light'].includes(t.id),
);

export const FONT_FAMILIES = [
  { id: 'studio', label: 'Bricolage & Manrope', display: "'Bricolage Grotesque Variable', system-ui, sans-serif", body: "'Manrope Variable', system-ui, sans-serif" },
  { id: 'manrope', label: 'Manrope Clean', display: "'Manrope Variable', system-ui, sans-serif", body: "'Manrope Variable', system-ui, sans-serif" },
  { id: 'system', label: 'System UI', display: "system-ui, -apple-system, 'Segoe UI', sans-serif", body: "system-ui, -apple-system, 'Segoe UI', sans-serif" },
  { id: 'mono', label: 'Monospace POS', display: "ui-monospace, SFMono-Regular, Consolas, monospace", body: "ui-monospace, SFMono-Regular, Consolas, monospace" },
];

export const DEFAULT_CUSTOM = {
  brand: '',
  ground: '',
  panel: '',
  sidebar: '',
  ink: '',
  muted: '',
};

export const DEFAULT_TYPOGRAPHY = {
  fontFamily: 'studio',
  fontSize: 14,
  fontWeight: 500,
};

const STORAGE_THEME = 'velora.theme';
const STORAGE_CUSTOM = 'velora.theme.custom';
const STORAGE_TYPE = 'velora.theme.typography';
const STORAGE_LANG = 'velora.lang';

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : { ...fallback };
  } catch {
    return { ...fallback };
  }
};

export const currentTheme = () => {
  try {
    const saved = localStorage.getItem(STORAGE_THEME) || localStorage.getItem('theme');
    return THEME_PRESETS.some((t) => t.id === saved) ? saved : 'midnight-teal';
  } catch {
    return 'midnight-teal';
  }
};

export const getCustomColors = () => readJson(STORAGE_CUSTOM, DEFAULT_CUSTOM);
export const getTypography = () => readJson(STORAGE_TYPE, DEFAULT_TYPOGRAPHY);
export const getPreset = (id = currentTheme()) => THEME_PRESETS.find((t) => t.id === id) || THEME_PRESETS.find((t) => t.id === 'midnight-teal');

export const getEffectiveColors = (id = currentTheme(), custom = getCustomColors()) => {
  const preset = getPreset(id);
  const out = { ...preset.colors };
  Object.keys(DEFAULT_CUSTOM).forEach((k) => {
    if (custom[k] && /^#[0-9a-fA-F]{6}$/.test(custom[k])) out[k] = custom[k];
  });
  return out;
};

const isDarkHex = (hex) => {
  const h = String(hex || '').replace('#', '');
  if (h.length !== 6) return false;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 140;
};

export function applyTheme(id = currentTheme(), custom = getCustomColors(), type = getTypography()) {
  const preset = getPreset(id);
  const colors = getEffectiveColors(id, custom);
  const dark = isDarkHex(colors.ground);
  const brandDark = isDarkHex(colors.brand);
  const font = FONT_FAMILIES.find((f) => f.id === type.fontFamily) || FONT_FAMILIES[0];

  const root = document.documentElement;
  root.dataset.theme = preset.id;
  root.dataset.mode = dark ? 'dark' : 'light';

  const vars = {
    '--brand': colors.brand,
    '--brand-deep': colors.sidebar,
    '--brand-soft': dark ? `color-mix(in srgb, ${colors.brand} 16%, ${colors.panel})` : colors.brandSoft,
    '--brand-ink': brandDark ? '#FFFFFF' : '#1B1610',
    '--accent': custom.brand ? colors.brand : colors.accent,
    '--accent-ink': isDarkHex(custom.brand ? colors.brand : colors.accent) ? '#FFFFFF' : '#1C1712',
    '--ground': colors.ground,
    '--panel': colors.panel,
    '--sidebar': colors.sidebar,
    '--sidebar-ink': isDarkHex(colors.sidebar) ? '#EDE4D3' : '#1C1712',
    '--line': dark ? `color-mix(in srgb, ${colors.ink} 16%, ${colors.panel})` : colors.line,
    '--ink': colors.ink,
    '--muted': colors.muted,
    '--tint-0': dark ? `color-mix(in srgb, ${colors.brand} 22%, ${colors.panel})` : '#fbe6ed',
    '--tint-1': dark ? `color-mix(in srgb, #e0a458 22%, ${colors.panel})` : '#fdf0d0',
    '--tint-2': dark ? `color-mix(in srgb, #22c55e 20%, ${colors.panel})` : '#e0f3ea',
    '--tint-3': dark ? `color-mix(in srgb, #a78bfa 20%, ${colors.panel})` : '#efe7f9',
    '--tint-4': dark ? `color-mix(in srgb, #fb923c 20%, ${colors.panel})` : '#fde8de',
    '--tone-0': dark ? '#e0a458' : '#8a1f47',
    '--tone-1': dark ? '#f0b865' : '#f0ac1c',
    '--tone-2': dark ? '#34a875' : '#17704a',
    '--tone-3': dark ? '#9a7be0' : '#6a3fa5',
    '--tone-4': dark ? '#e07a47' : '#bd4d1c',
    '--green': dark ? '#4ade80' : '#17704a',
    '--amber': dark ? '#f5b95b' : '#8f5d00',
    '--red': dark ? '#f87171' : '#b3261e',
    '--display': font.display,
    '--body': font.body,
    '--font-size': `${Math.min(18, Math.max(12, Number(type.fontSize) || 14))}px`,
    '--font-weight': `${Math.min(700, Math.max(400, Number(type.fontWeight) || 500))}`,
  };
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', colors.sidebar);

  try {
    localStorage.setItem(STORAGE_THEME, preset.id);
    localStorage.setItem('theme', preset.id);
    localStorage.setItem(STORAGE_CUSTOM, JSON.stringify(custom));
    localStorage.setItem(STORAGE_TYPE, JSON.stringify(type));
  } catch {
    /* private browsing */
  }
  window.dispatchEvent(new CustomEvent('theme-changed', { detail: { id: preset.id, dark, colors } }));
}

export function resetThemeCustomization(id = currentTheme()) {
  applyTheme(id, { ...DEFAULT_CUSTOM }, { ...DEFAULT_TYPOGRAPHY });
}

export const getLanguage = () => {
  try {
    return localStorage.getItem(STORAGE_LANG) || 'en';
  } catch {
    return 'en';
  }
};

export const setLanguage = (lang) => {
  try {
    localStorage.setItem(STORAGE_LANG, lang);
  } catch {
    /* private browsing */
  }
  window.dispatchEvent(new CustomEvent('lang-changed', { detail: lang }));
};

// Lightweight English / Tamil dictionary for key POS shell & navigation labels
const TA = {
  Overview: 'முகப்பு',
  Purchase: 'கொள்முதல்',
  Inventory: 'சரக்கு',
  Customers: 'வாடிக்கையாளர்கள்',
  Team: 'குழு',
  Reports: 'அறிக்கைகள்',
  Settings: 'அமைப்புகள்',
  Welcome: 'வரவேற்பு',
  Dashboard: 'டாஷ்போர்டு',
  'New Sale': 'புதிய விற்பனை',
  'Sales History': 'விற்பனை வரலாறு',
  Purchases: 'கொள்முதல்கள்',
  Suppliers: 'விற்பனையாளர்கள்',
  Items: 'பொருட்கள்',
  'Price Settings': 'விலை அமைப்பு',
  Categories: 'வகைகள்',
  Variations: 'மாறுபாடுகள்',
  Units: 'அலகுகள்',
  'Stock Counts': 'இருப்பு எண்ணிக்கை',
  'Expiry List': 'காலாவதி பட்டியல்',
  'Customer List': 'வாடிக்கையாளர் பட்டியல்',
  'Customer Category': 'வாடிக்கையாளர் வகை',
  'Customer Display': 'வாடிக்கையாளர் திரை',
  'Catalog Display': 'பொருட்கள் காட்சி',
  Alterations: 'தைலரிங் / சேவை',
  Gifts: 'பரிசுகள்',
  'Staff and incentives': 'பணியாளர்கள் & போனஸ்',
  Attendance: 'வருகைப்பதிவு',
  'Offers and WhatsApp': 'சலுகைகள் & வாட்ஸ்அப்',
  'Profit and loss': 'லாபம் & நஷ்டம்',
  'Core Settings': 'முதன்மை அமைப்புகள்',
  'Users and logins': 'பயனர்கள் & உள்நுழைவு',
  'My account': 'என் கணக்கு',
  Themes: 'தீம்கள்',
  'System Status': 'சிஸ்டம் நிலை',
  'Search anything': 'எதையும் தேடுங்கள்',
};

export const t = (text, lang = getLanguage()) => (lang === 'ta' ? TA[text] || text : text);
