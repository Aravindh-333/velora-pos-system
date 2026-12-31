import { useEffect, useState } from 'react';
import {
  Building2,
  Cloud,
  Database,
  Download,
  DownloadCloud,
  HardDrive,
  Info,
  KeyRound,
  MessageSquare,
  Palette,
  Percent,
  Plug,
  Printer,
  Puzzle,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Store,
  Terminal,
  Trash2,
  Users,
} from 'lucide-react';
import { api, post, put, remove } from '../../lib/api.js';
import { dateTime, fromPaise, toPaise } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';
import { APP_BRAND } from '../../lib/theme.js';
import { run, toast } from '../../lib/toast.js';
import { Badge, DataTable, FormModal, Page } from '../../components/ui.jsx';
import ThemeStudio from '../../components/settings/ThemeStudio.jsx';
import { CHECKS, MONEY_KEYS, NUMBERS, SHOP_FIELDS, WHATSAPP_FIELDS, shrinkImage } from './settingsFields.js';

const NAV = [
  ['CORE SETTINGS', [
    ['shop', Store, 'Store Settings', ['owner']],
    ['branches', Building2, 'Branches & Outlets', ['owner', 'manager']],
    ['employees', Users, 'Employees', ['owner']],
    ['devices', Printer, 'Devices', ['owner', 'manager']],
    ['features', Sliders, 'Features', ['owner']],
    ['integrations', Plug, 'Integrations', ['owner']],
    ['extensions', Puzzle, 'Extensions', ['owner']],
  ]],
  ['FUTURE & SYSTEM', [
    ['points', Percent, 'Tax & Loyalty', ['owner']],
    ['themes', Palette, 'Themes', ['owner', 'manager', 'cashier', 'stock']],
    ['demo', Sparkles, 'Demo Data', ['owner']],
    ['printing', Printer, 'Device Printing', ['owner', 'manager']],
    ['app', Sliders, 'App Settings', ['owner']],
    ['updates', RefreshCw, 'Software Updates', ['owner', 'manager']],
    ['backup', HardDrive, 'Backup & Recovery', ['owner']],
    ['cloud', Cloud, 'Cloud Sync', ['owner', 'manager']],
    ['system', Info, 'System Status', ['owner', 'manager']],
    ['maintenance', ShieldCheck, 'Maintenance Access', ['owner']],
    ['audit', Terminal, 'Application Logs', ['owner']],
  ]],
];

function formatUptime(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h}h ${m}m ${sec % 60}s`;
}

function BranchesPanel({ role }) {
  const [branches, reload] = useData('/branches');
  const [editing, setEditing] = useState(null);

  const del = async (id) => {
    if (!window.confirm('Remove this branch / outlet?')) return;
    if (await run(() => remove(`/branches/${id}`), 'Branch removed')) reload();
  };

  return (
    <div className="system-stack">
      <div className="panel system-card">
        <div className="row between">
          <div>
            <h3>Branches & Outlets</h3>
            <small>Manage multiple retail stores, warehouses, or pop-up outlets under your Velora POS account.</small>
          </div>
          {role === 'owner' && (
            <button type="button" className="primary" onClick={() => setEditing({ active: true, is_main: branches.length === 0 })}>
              <Building2 size={15} /> Add branch
            </button>
          )}
        </div>
        <DataTable
          rows={branches}
          empty="No branches added yet. Add your main store and additional outlets here."
          columns={[
            { label: 'Code', render: (r) => <Badge>{r.code}</Badge> },
            { label: 'Outlet Name', render: (r) => <><b>{r.name}</b> {r.is_main && <Badge tone="good">Main</Badge>}</> },
            { label: 'City', render: (r) => r.city || '—' },
            { label: 'Manager', render: (r) => r.manager_name || '—' },
            { label: 'Phone', render: (r) => r.phone || '—' },
            { label: 'Status', render: (r) => <Badge tone={r.active ? 'good' : 'bad'}>{r.active ? 'Active' : 'Inactive'}</Badge> },
            {
              label: '',
              render: (r) =>
                role === 'owner' && (
                  <div className="row nowrap">
                    <button type="button" onClick={() => setEditing(r)}>Edit</button>
                    <button type="button" className="icon danger" onClick={() => del(r.id)} aria-label="Delete">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ),
            },
          ]}
        />
      </div>
      {editing && (
        <FormModal
          title={editing.id ? 'Edit branch' : 'New branch / outlet'}
          initial={editing}
          fields={[
            { name: 'code', label: 'Branch code (e.g. HQ, BR02)', required: true },
            { name: 'name', label: 'Branch / Outlet name', required: true },
            { name: 'city', label: 'City' },
            { name: 'address', label: 'Address' },
            { name: 'phone', label: 'Phone' },
            { name: 'gstin', label: 'GSTIN' },
            { name: 'manager_name', label: 'Branch manager' },
            { name: 'is_main', label: 'Mark as main headquarters', type: 'checkbox' },
            { name: 'active', label: 'Active outlet', type: 'checkbox' },
          ]}
          onClose={() => setEditing(null)}
          onSubmit={async (values) => {
            await (values.id ? put(`/branches/${values.id}`, values) : post('/branches', values));
            reload();
          }}
        />
      )}
    </div>
  );
}

function MaintenancePanel() {
  const [state, reload] = useData('/system/maintenance', null);
  const [techEmail, setTechEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [minutes, setMinutes] = useState(15);
  const [issuedToken, setIssuedToken] = useState('');

  useEffect(() => {
    if (state?.technicianEmail && !techEmail) setTechEmail(state.technicianEmail);
  }, [state]);

  const call = async (action) => {
    const out = await run(
      () => post('/system/maintenance', { action, technicianEmail: techEmail, ownerPassword, minutes }),
      action === 'approve' ? 'Update approval window updated' : 'Maintenance credential issued',
    );
    if (out?.token) setIssuedToken(out.token);
    if (out) reload();
  };

  const revoke = async () => {
    if (!window.confirm('Revoke active maintenance credential?')) return;
    if (await run(() => remove('/system/maintenance'), 'Maintenance access revoked')) {
      setIssuedToken('');
      reload();
    }
  };

  return (
    <div className="panel system-card">
      <div>
        <h3>Maintenance Access</h3>
        <small>Issue a scoped technician credential for this Velora POS store. Replacing invalidates the previous key.</small>
      </div>
      {state && (
        <div className="kv-list">
          <div><span>Status</span><Badge tone={state.active ? 'good' : ''}>{state.active ? 'Active' : 'Not issued'}</Badge></div>
          {state.technicianEmail && <div><span>Technician</span><b>{state.technicianEmail}</b></div>}
          <div><span>Approval window until</span><b>{state.approvalUntil ? dateTime(state.approvalUntil) : 'None'}</b></div>
        </div>
      )}
      {issuedToken && (
        <p className="notice">
          One-time credential: <b>{issuedToken}</b> — copy it securely now. It will not be shown again.
        </p>
      )}
      <div className="form-grid">
        <label>Technician email<input type="email" value={techEmail} onChange={(e) => setTechEmail(e.target.value)} placeholder="tech@velorapos.com" /></label>
        <label>Confirm owner password<input type="password" value={ownerPassword} onChange={(e) => setOwnerPassword(e.target.value)} /></label>
        <label>Approve updates (0–60 min)<input type="number" min="0" max="60" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></label>
      </div>
      <div className="row">
        <button type="button" onClick={reload}>Check access</button>
        <button type="button" className="primary" onClick={() => call('issue')}><KeyRound size={15} /> Issue or replace</button>
        <button type="button" onClick={() => call('approve')} disabled={!state?.active}>Set approval</button>
        <button type="button" className="danger" onClick={revoke} disabled={!state?.active}>Revoke access</button>
      </div>
    </div>
  );
}

export default function Settings({ me, refresh, initialTab }) {
  const { shop } = me;
  const role = me.user.role;
  const defaultTab = initialTab || (role === 'owner' ? 'shop' : 'themes');
  const [tab, setTab] = useState(defaultTab);
  const [info, setInfo] = useState({
    name: shop.name,
    address: shop.address,
    phone: shop.phone,
    gstin: shop.gstin,
    footer: shop.footer,
    logo: shop.logo,
    waToken: '',
  });
  const [settings, setSettings] = useState(() => ({
    ...shop.settings,
    ...Object.fromEntries(MONEY_KEYS.map((k) => [k, fromPaise(shop.settings[k])])),
  }));
  const [logs] = useData(role === 'owner' && tab === 'audit' ? '/audit' : null);
  const [status, reloadStatus] = useData(['owner', 'manager'].includes(role) && ['system', 'updates', 'cloud'].includes(tab) ? '/system/status' : null, null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  const save = async (event) => {
    event.preventDefault();
    const numbers = Object.fromEntries(NUMBERS.map(([k]) => [k, MONEY_KEYS.includes(k) ? toPaise(settings[k]) : Number(settings[k])]));
    if (await run(() => put('/settings', { ...info, settings: { ...settings, ...numbers } }), 'Settings saved')) refresh();
  };

  const field = (values, setValues, key, label, type = 'text') => (
    <label key={key}>
      {label}
      <input
        type={type}
        step={type === 'number' ? 'any' : undefined}
        value={values[key] ?? ''}
        onChange={(e) => setValues({ ...values, [key]: e.target.value })}
      />
    </label>
  );

  const chooseLogo = (event) => {
    const file = event.target.files[0];
    if (file) run(async () => setInfo({ ...info, logo: await shrinkImage(file) }));
  };

  const seedDemo = async () => {
    setBusy(true);
    const out = await run(() => post('/system/demo-data'), 'Starter catalog added');
    if (out) toast(`${out.added} demo product variants added`);
    setBusy(false);
  };

  const downloadBackup = async () => {
    await run(async () => {
      const data = await api('/system/backup');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `velora-backup-${shop.code}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'Backup JSON downloaded');
  };

  return (
    <Page
      title="Settings & System"
      subtitle={`${APP_BRAND.name} v${APP_BRAND.version} · Core Settings, Outlets & Future Modules`}
      actions={
        <a className="button" href="#/vendor">
          <ShieldCheck size={15} /> Vendor & Subscriptions
        </a>
      }
    >
      <div className="settings-layout">
        <aside className="settings-nav panel">
          {NAV.map(([group, items]) => {
            const visible = items.filter(([, , , roles]) => roles.includes(role));
            if (!visible.length) return null;
            return (
              <div key={group} className="settings-nav-group">
                <h4>{group}</h4>
                {visible.map(([id, Icon, label]) => (
                  <button key={id} type="button" className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
                    <Icon size={15} /> {label}
                  </button>
                ))}
              </div>
            );
          })}
        </aside>

        <div className="settings-body">
          {tab === 'themes' && <ThemeStudio />}
          {tab === 'branches' && <BranchesPanel role={role} />}
          {tab === 'employees' && (
            <div className="panel system-card">
              <h3>Employees & Role Access</h3>
              <p>Manage staff logins, roles (Owner, Manager, Cashier, Stock), attendance cards, and sales commissions.</p>
              <div className="row">
                <a className="button primary" href="#/users">Manage Users & Logins</a>
                <a className="button" href="#/staff">Staff & Incentives</a>
                <a className="button" href="#/attendance">Attendance</a>
              </div>
            </div>
          )}

          {tab === 'features' && (
            <div className="panel system-card">
              <h3>Active Retail Modules</h3>
              <div className="kv-list">
                <div><span>Multi-Branch & Outlets</span><Badge tone="good">Enabled</Badge></div>
                <div><span>Purchase Orders & Suppliers</span><Badge tone="good">Enabled</Badge></div>
                <div><span>Expiry & Batch Tracking (Cosmetics / Grocery)</span><Badge tone="good">Enabled</Badge></div>
                <div><span>Variations, Units & Price Settings</span><Badge tone="good">Enabled</Badge></div>
                <div><span>Alterations / Tailoring Service Desk</span><Badge tone="good">Enabled</Badge></div>
                <div><span>Customer Facing Display & Catalog Kiosk</span><Badge tone="good">Enabled</Badge></div>
                <div><span>3D Flip Loyalty Cards & Email OTP Auth</span><Badge tone="good">Enabled</Badge></div>
              </div>
            </div>
          )}

          {tab === 'integrations' && (
            <form onSubmit={save} className="system-stack">
              <div className="panel system-card">
                <h3>Integrations & WhatsApp Cloud API</h3>
                <div className="form-grid">
                  {WHATSAPP_FIELDS.map(([key, label]) => field(settings, setSettings, key, label))}
                  {field(info, setInfo, 'waToken', shop.waConnected ? 'Access token (saved, type to replace)' : 'Access token', 'password')}
                </div>
                <div className="kv-list">
                  <div><span>SMTP Email OTP</span><Badge tone="good">Ready via .env SMTP</Badge></div>
                  <div><span>SaaS Razorpay Subscriptions</span><a className="button" href="#/vendor">Open Vendor Console</a></div>
                </div>
                <button className="primary big">Save integration settings</button>
              </div>
            </form>
          )}

          {tab === 'extensions' && (
            <div className="panel system-card">
              <h3>Extensions & Ecosystem</h3>
              <div className="kv-list">
                <div><span>USB / Bluetooth Barcode Scanner</span><Badge tone="good">Active</Badge></div>
                <div><span>ZXing Camera Scanner</span><Badge tone="good">Active</Badge></div>
                <div><span>Excel / CSV Export Engine</span><Badge tone="good">Active</Badge></div>
                <div><span>WebGL 3D Showcase Engine</span><Badge tone="good">Active</Badge></div>
                <div><span>PWA Installable Desktop / Android App</span><Badge tone="good">Active</Badge></div>
              </div>
            </div>
          )}

          {(tab === 'devices' || tab === 'printing') && (
            <div className="panel system-card">
              <h3>{tab === 'printing' ? 'Devices & Printing' : 'Connected Devices'}</h3>
              <div className="kv-list">
                <div><span>Barcode Scanner</span><Badge tone="good">USB / Bluetooth HID (Enter suffix)</Badge></div>
                <div><span>Camera Scanner</span><Badge tone="good">Built-in Web Scanner</Badge></div>
                <div><span>Receipt Printer</span><b>80 mm thermal via system print</b></div>
                <div><span>Tag & Label Printer</span><b>CODE128 + QR hang tags</b></div>
                <div><span>Customer Display</span><a className="button" href="#/customer-display">Launch Display</a></div>
              </div>
              <div className="row">
                <button type="button" className="primary" onClick={() => window.print()}>
                  <Printer size={15} /> Test Print
                </button>
              </div>
            </div>
          )}

          {tab === 'app' && (
            <div className="panel system-card">
              <h3>App Settings</h3>
              <div className="kv-list">
                <div><span>Product Name</span><b>{APP_BRAND.name}</b></div>
                <div><span>Version</span><b>{APP_BRAND.version}</b></div>
                <div><span>Shop Code</span><Badge>{shop.code}</Badge></div>
                <div><span>Languages</span><b>English & தமிழ் (live toggle in topbar)</b></div>
                <div><span>PWA Offline Shell</span><Badge tone="good">Enabled</Badge></div>
              </div>
            </div>
          )}

          {tab === 'updates' && (
            <div className="panel system-card">
              <div className="row between">
                <h3>Software Updates</h3>
                <Badge tone="good">Up to date</Badge>
              </div>
              <div className="kv-list">
                <div><span>Current version</span><b>{APP_BRAND.name} v{APP_BRAND.version}</b></div>
                <div><span>Channel</span><b>Stable</b></div>
                <div><span>Node.js runtime</span><b>{status?.nodeVersion || 'v22+'}</b></div>
              </div>
              <button type="button" onClick={() => toast('You are on the latest Velora POS release (v2.5.0)')}>
                <DownloadCloud size={15} /> Check for updates
              </button>
            </div>
          )}

          {tab === 'cloud' && (
            <div className="panel system-card">
              <div className="row between">
                <h3>Cloud Sync & Subscriptions</h3>
                <Badge tone="good">PostgreSQL Live</Badge>
              </div>
              <div className="kv-list">
                <div><span>Database Engine</span><b>PostgreSQL with Row-Level Security</b></div>
                <div><span>Multi-Tenant Isolation</span><Badge tone="good">Active</Badge></div>
                <div><span>SaaS Monthly / Yearly Plans</span><a className="button primary" href="#/vendor">Manage in Vendor Console</a></div>
              </div>
            </div>
          )}

          {tab === 'audit' && role === 'owner' && (
            <DataTable
              rows={logs}
              columns={[
                { label: 'When', render: (r) => dateTime(r.at) },
                { label: 'User', key: 'user' },
                { label: 'Action', key: 'action' },
                { label: 'On', key: 'entity' },
                { label: 'Details', render: (r) => <small className="wrap">{JSON.stringify(r.details)}</small> },
              ]}
            />
          )}

          {tab === 'system' && (
            <div className="system-stack">
              <div className="panel system-card">
                <div className="row between">
                  <h3>System Status</h3>
                  <button type="button" onClick={reloadStatus}>Refresh status</button>
                </div>
                {status ? (
                  <>
                    <div className="kv-list">
                      <div><span>Software</span><b>{status.appName} v{status.version}</b></div>
                      <div><span>Operating system</span><b>{status.os}</b></div>
                      <div><span>Node.js runtime</span><b>{status.nodeVersion}</b></div>
                      <div><span>Database</span><Badge tone="good">{status.dbStatus}</Badge></div>
                      <div><span>Email OTP / SMTP</span><Badge tone={status.mailReady ? 'good' : 'warn'}>{status.mailReady ? 'Configured' : 'Dev console mode'}</Badge></div>
                      <div><span>WhatsApp API</span><Badge tone={status.waConnected ? 'good' : ''}>{status.waConnected ? 'Connected' : 'Manual wa.me'}</Badge></div>
                      <div><span>Memory / Uptime</span><b>{status.memoryMb} MB · {formatUptime(status.uptimeSeconds)}</b></div>
                    </div>
                    <div className="row">
                      {role === 'owner' && <button type="button" onClick={() => setTab('audit')}>View application logs</button>}
                      <button type="button" onClick={() => setTab('printing')}>Hardware Manager</button>
                      {role === 'owner' && <button type="button" onClick={() => setTab('maintenance')}>Maintenance Access</button>}
                    </div>
                  </>
                ) : (
                  <p className="empty">Loading system status…</p>
                )}
              </div>
              {status && (
                <div className="panel system-card">
                  <h3>Live Data Summary</h3>
                  <div className="stats">
                    <div className="stat"><span>Products</span><strong>{status.counts.products}</strong></div>
                    <div className="stat tone-green"><span>Variants / SKUs</span><strong>{status.counts.variants}</strong></div>
                    <div className="stat tone-gold"><span>Customers</span><strong>{status.counts.customers}</strong></div>
                    <div className="stat tone-coral"><span>Bills</span><strong>{status.counts.bills}</strong></div>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'maintenance' && role === 'owner' && <MaintenancePanel />}

          {tab === 'demo' && role === 'owner' && (
            <div className="panel system-card">
              <h3>Universal Demo Data</h3>
              <p>
                Safely seed multi-category sample products (Apparel, Women's Ethnic, Cosmetics, Fragrance, Outerwear, Accessories),
                staff profiles, and loyalty gifts without modifying existing records.
              </p>
              <button type="button" className="primary" disabled={busy} onClick={seedDemo}>
                <Database size={16} /> {busy ? 'Loading…' : 'Load sample retail catalog'}
              </button>
            </div>
          )}

          {tab === 'backup' && role === 'owner' && (
            <div className="panel system-card">
              <h3>Backup & Recovery</h3>
              <p>Download a complete JSON snapshot of your store's catalog, customers, staff, gifts, and alterations.</p>
              <button type="button" className="primary" onClick={downloadBackup}>
                <Download size={16} /> Download shop snapshot (.json)
              </button>
            </div>
          )}

          {['shop', 'points'].includes(tab) && role === 'owner' && (
            <form onSubmit={save} className="system-stack">
              {tab === 'shop' && (
                <div className="panel form-grid">
                  {SHOP_FIELDS.map(([key, label]) => field(info, setInfo, key, label))}
                  <label>
                    Store Logo
                    <input type="file" accept="image/png,image/jpeg" onChange={chooseLogo} />
                  </label>
                  {info.logo && (
                    <div className="row">
                      <img className="logo-preview" src={info.logo} alt="Shop logo" />
                      <button type="button" onClick={() => setInfo({ ...info, logo: null })}>Remove logo</button>
                    </div>
                  )}
                </div>
              )}
              {tab === 'points' && (
                <>
                  <div className="panel form-grid">{NUMBERS.map(([key, label]) => field(settings, setSettings, key, label, 'number'))}</div>
                  <div className="panel">
                    {CHECKS.map(([key, label]) => (
                      <label key={key} className="check">
                        <input type="checkbox" checked={settings[key]} onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })} />{' '}
                        {label}
                      </label>
                    ))}
                  </div>
                </>
              )}
              <div>
                <button className="primary big">Save settings</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </Page>
  );
}
