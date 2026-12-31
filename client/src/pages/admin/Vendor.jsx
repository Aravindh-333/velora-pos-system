
import { useCallback, useEffect, useState } from 'react';
import {
  LogOut,
  Plus,
  RefreshCw,
  Store,
  ShieldCheck,
  Package,
  Users,
  CreditCard,
  ChartColumn,
  Pencil,
} from 'lucide-react';

import { api, patch, post } from '../../lib/api.js';
import { dateTime } from '../../lib/format.js';
import { run } from '../../lib/toast.js';

import {
  Badge,
  DataTable,
  FormModal,
  Page,
  Stat,
} from '../../components/ui.jsx';

import AuthLayout from '../auth/AuthLayout.jsx';

const SHOP_FIELDS = [
  { name: 'code', label: 'Shop code', required: true },
  { name: 'name', label: 'Shop name', required: true },
  { name: 'ownerName', label: 'Owner name', required: true },
  { name: 'ownerLogin', label: 'Owner login ID', required: true },
  { name: 'ownerEmail', label: 'Owner email', type: 'email' },
  { name: 'ownerPassword', label: 'Temporary password', required: true },
  { name: 'expires', label: 'Licence until (optional)', type: 'date' },
];

const PLAN_FIELDS = [
  { name: 'name', label: 'Plan name', required: true },
  {
    name: 'billingCycle',
    label: 'Billing cycle',
    type: 'select',
    required: true,
    options: [
      ['monthly', 'Monthly'],
      ['yearly', 'Yearly'],
    ],
  },
  {
    name: 'priceRupees',
    label: 'Price (INR)',
    type: 'number',
    required: true,
  },
  {
    name: 'durationDays',
    label: 'Duration (days)',
    type: 'number',
    required: true,
  },
  { name: 'active', label: 'Active plan', type: 'checkbox' },
];

const money = (paise) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(paise || 0) / 100);

const statusTone = (status) => {
  if (status === 'active' || status === 'paid') return 'good';
  if (status === 'pending') return 'warn';
  if (status === 'failed' || status === 'expired' || status === 'cancelled') return 'bad';
  return '';
};

function VendorLogin({ onDone }) {
  const [form, setForm] = useState({
    loginId: '',
    password: '',
    otp: '',
  });

  const submit = async (event) => {
    event.preventDefault();
    if (await run(() => post('/vendor/login', form))) onDone();
  };

  return (
    <AuthLayout
      title="Vendor console"
      subtitle="For the software owner only"
    >
      <form onSubmit={submit}>
        {[
          ['loginId', 'Vendor ID', 'text'],
          ['password', 'Password', 'password'],
          ['otp', '6-digit authenticator code', 'text'],
        ].map(([key, label, type]) => (
          <label key={key}>
            {label}
            <input
              type={type}
              required
              autoComplete={key === 'password' ? 'current-password' : key === 'loginId' ? 'username' : 'one-time-code'}
              value={form[key]}
              inputMode={key === 'otp' ? 'numeric' : undefined}
              onChange={(e) =>
                setForm({ ...form, [key]: e.target.value })
              }
            />
          </label>
        ))}
        <button className="primary big">Sign in</button>
      </form>
    </AuthLayout>
  );
}

export default function Vendor() {
  const [data, setData] = useState(undefined);
  const [modal, setModal] = useState(null);
  const [tab, setTab] = useState('shops');

  const load = useCallback(async () => {
    try {
      const [
        shops,
        events,
        plans,
        subscriptions,
        payments,
        revenue,
      ] = await Promise.all([
        api('/vendor/shops'),
        api('/vendor/events'),
        api('/vendor/plans'),
        api('/vendor/subscriptions'),
        api('/vendor/payments'),
        api('/vendor/revenue'),
      ]);

      setData({
        shops,
        events,
        plans,
        subscriptions,
        payments,
        revenue,
      });
    } catch {
      setData(null);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (data === undefined) {
    return <div className="splash">Loading...</div>;
  }

  if (!data) {
    return <VendorLogin onDone={load} />;
  }

  const refresh = () => load();

  const signOut = async () => {
    await run(() => post('/vendor/logout'));
    setData(null);
  };

  const setStatus = async (shop) => {
    const ok = await run(() =>
      patch(`/vendor/shops/${shop.id}`, {
        status: shop.status === 'active' ? 'suspended' : 'active',
      }),
    );

    if (ok) load();
  };

  const createPlan = async (values) => {
    await post('/vendor/plans', {
      ...values,
      priceRupees: Number(values.priceRupees),
      durationDays: Number(values.durationDays),
    });
    load();
  };

  const updatePlan = async (values) => {
    await patch(`/vendor/plans/${modal.plan.id}`, {
      ...values,
      priceRupees: Number(values.priceRupees),
      durationDays: Number(values.durationDays),
    });
    load();
  };

  const assignSubscription = async (values) => {
    await post('/vendor/subscriptions', {
      shopId: Number(values.shopId),
      planId: Number(values.planId),
      activateNow: Boolean(values.activateNow),
    });
    load();
  };

  const activateSub = async (sub) => {
    const ok = await run(() => post(`/vendor/subscriptions/${sub.id}/activate`, {}), 'Subscription activated & shop unlocked');
    if (ok) load();
  };

  const cancelSub = async (sub) => {
    if (!window.confirm(`Cancel subscription for ${sub.shop_name}? This will immediately suspend the shop and sign out all users.`)) return;
    const ok = await run(() => post(`/vendor/subscriptions/${sub.id}/cancel`, {}), 'Subscription cancelled & shop suspended');
    if (ok) load();
  };

  const tabs = [
    { id: 'shops', label: 'Shop Management', icon: Store },
    { id: 'events', label: 'Security Events', icon: ShieldCheck },
    { id: 'plans', label: 'Subscription Plans', icon: Package },
    { id: 'subscriptions', label: 'Shop Subscriptions', icon: Users },
    { id: 'payments', label: 'Payment History', icon: CreditCard },
    { id: 'revenue', label: 'Revenue Report', icon: ChartColumn },
  ];

  // Allow assigning a subscription to ANY shop (including suspended/expired ones to reactivate them!)
  const selectedShops = data.shops.map((shop) => [
    String(shop.id),
    `${shop.code} - ${shop.name} (${shop.status})`,
  ]);

  const selectedPlans = data.plans
    .filter((plan) => plan.active)
    .map((plan) => [
      String(plan.id),
      `${plan.name} (${plan.billing_cycle}) - ${money(plan.price_paise)}`,
    ]);

  return (
    <div className="public-surface vendor-surface">
    <main className="solo">
      <Page
        title="Velora POS — Vendor Console"
        subtitle="SaaS management, shops, subscriptions and revenue"
        actions={
          <>
            <button onClick={refresh}>
              <RefreshCw size={16} /> Refresh
            </button>

            <button onClick={signOut}>
              <LogOut size={16} /> Sign out
            </button>
          </>
        }
      >
        <div className="chips" role="group" aria-label="Vendor sections">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'on' : ''}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
            >
              <Icon size={16} />
              {' '}
              {label}
            </button>
          ))}
        </div>

        {tab === 'shops' && (
          <>
            <div className="row">
              <h2>Shop Management</h2>
              <button
                className="primary"
                onClick={() => setModal({ type: 'new' })}
              >
                <Plus size={17} /> New shop
              </button>
            </div>

            <DataTable
              rows={data.shops}
              columns={[
                { label: 'Code', key: 'code' },
                { label: 'Shop', key: 'name' },
                { label: 'Users', key: 'users' },
                {
                  label: 'Last sign in',
                  render: (r) => dateTime(r.last_login),
                },
                {
                  label: 'Licence until',
                  render: (r) => r.license_expires || 'No end date',
                },
                {
                  label: 'Status',
                  render: (r) => (
                    <Badge tone={statusTone(r.status)}>
                      {r.status}
                    </Badge>
                  ),
                },
                {
                  label: 'Actions',
                  render: (r) => (
                    <div className="row nowrap">
                      <button
                        onClick={() =>
                          setModal({ type: 'licence', shop: r })
                        }
                      >
                        Licence
                      </button>
                      <button
                        onClick={() =>
                          setModal({ type: 'reset', shop: r })
                        }
                      >
                        Reset owner
                      </button>
                      <button onClick={() => setStatus(r)}>
                        {r.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    </div>
                  ),
                },
              ]}
            />
          </>
        )}

        {tab === 'events' && (
          <>
            <h2>Security Events</h2>
            <DataTable
              rows={data.events}
              columns={[
                { label: 'When', render: (r) => dateTime(r.at) },
                { label: 'Shop', key: 'shop' },
                {
                  label: 'Event',
                  render: (r) => r.kind.replaceAll('_', ' '),
                },
                {
                  label: 'Level',
                  render: (r) => (
                    <Badge tone={r.severity === 'info' ? 'good' : 'bad'}>
                      {r.severity}
                    </Badge>
                  ),
                },
                { label: 'Login', key: 'login_id' },
                { label: 'IP address', key: 'ip' },
                {
                  label: 'Device',
                  render: (r) => (
                    <small className="wrap">{r.user_agent}</small>
                  ),
                },
              ]}
            />
          </>
        )}

        {tab === 'plans' && (
          <>
            <div className="row">
              <h2>Subscription Plans</h2>
              <button
                className="primary"
                onClick={() => setModal({ type: 'new-plan' })}
              >
                <Plus size={17} /> Create plan
              </button>
            </div>

            <DataTable
              rows={data.plans}
              columns={[
                { label: 'Plan ID', key: 'id' },
                { label: 'Plan name', key: 'name' },
                {
                  label: 'Billing cycle',
                  render: (r) => r.billing_cycle,
                },
                {
                  label: 'Price',
                  render: (r) => money(r.price_paise),
                },
                {
                  label: 'Duration',
                  render: (r) => `${r.duration_days} days`,
                },
                {
                  label: 'Status',
                  render: (r) => (
                    <Badge tone={r.active ? 'good' : 'bad'}>
                      {r.active ? 'Active' : 'Inactive'}
                    </Badge>
                  ),
                },
                {
                  label: 'Actions',
                  render: (r) => (
                    <button
                      onClick={() =>
                        setModal({ type: 'edit-plan', plan: r })
                      }
                    >
                      <Pencil size={14} /> Edit
                    </button>
                  ),
                },
              ]}
            />
          </>
        )}

        {tab === 'subscriptions' && (
          <>
            <div className="row">
              <h2>Shop Subscriptions</h2>
              <button
                className="primary"
                disabled={!selectedShops.length || !selectedPlans.length}
                onClick={() => setModal({ type: 'assign' })}
              >
                <Plus size={17} /> Assign subscription
              </button>
            </div>

            <DataTable
              rows={data.subscriptions}
              columns={[
                { label: 'ID', key: 'id' },
                { label: 'Shop code', key: 'shop_code' },
                { label: 'Shop name', key: 'shop_name' },
                { label: 'Plan', key: 'plan_name' },
                {
                  label: 'Billing',
                  key: 'billing_cycle',
                },
                {
                  label: 'Price',
                  render: (r) => money(r.price_paise),
                },
                {
                  label: 'Status',
                  render: (r) => (
                    <Badge tone={statusTone(r.status)}>
                      {r.status}
                    </Badge>
                  ),
                },
                {
                  label: 'Start date',
                  render: (r) => dateTime(r.starts_at),
                },
                {
                  label: 'End date',
                  render: (r) => dateTime(r.ends_at),
                },
                {
                  label: 'Auto renew',
                  render: (r) => r.auto_renew ? 'Yes' : 'No',
                },
                {
                  label: 'Actions',
                  render: (r) => (
                    <div className="row nowrap">
                      {r.status !== 'active' && (
                        <button className="primary" onClick={() => activateSub(r)}>
                          Activate
                        </button>
                      )}
                      {r.status === 'active' && (
                        <button className="danger" onClick={() => cancelSub(r)}>
                          Cancel & Stop
                        </button>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </>
        )}

        {tab === 'payments' && (
          <>
            <h2>Payment History</h2>

            <DataTable
              rows={data.payments}
              columns={[
                { label: 'Payment ID', key: 'id' },
                { label: 'Shop code', key: 'shop_code' },
                { label: 'Shop name', key: 'shop_name' },
                { label: 'Provider', key: 'provider' },
                {
                  label: 'Order ID',
                  key: 'provider_order_id',
                },
                {
                  label: 'Payment reference',
                  key: 'provider_payment_id',
                },
                {
                  label: 'Amount',
                  render: (r) => money(r.amount_paise),
                },
                { label: 'Currency', key: 'currency' },
                {
                  label: 'Status',
                  render: (r) => (
                    <Badge tone={statusTone(r.status)}>
                      {r.status}
                    </Badge>
                  ),
                },
                {
                  label: 'Created',
                  render: (r) => dateTime(r.created_at),
                },
                {
                  label: 'Paid at',
                  render: (r) => dateTime(r.paid_at),
                },
              ]}
            />
          </>
        )}

        {tab === 'revenue' && (
          <>
            <h2>Revenue Report</h2>

            <div className="stats">
              <Stat
                label="Total revenue"
                value={money(data.revenue.total_revenue_paise)}
                icon={ChartColumn}
              />
              <Stat
                label="This month"
                value={money(data.revenue.current_month_revenue_paise)}
                icon={CreditCard}
              />
              <Stat
                label="This year"
                value={money(data.revenue.current_year_revenue_paise)}
                icon={ChartColumn}
              />
              <Stat
                label="Successful payments"
                value={data.revenue.successful_payments}
                icon={CreditCard}
              />
              <Stat
                label="Pending payments"
                value={data.revenue.pending_payments}
                icon={Users}
              />
              <Stat
                label="Failed payments"
                value={data.revenue.failed_payments}
                icon={ShieldCheck}
              />
            </div>

            <p className="muted">
              Revenue is calculated from payment transactions marked as paid.
              No payment gateway integration is implied by this report.
            </p>
          </>
        )}

        {modal?.type === 'new' && (
          <FormModal
            title="New shop"
            fields={SHOP_FIELDS}
            onClose={() => setModal(null)}
            onSubmit={async (values) => {
              await post('/vendor/shops', values);
              load();
            }}
          />
        )}

        {modal?.type === 'licence' && (
          <FormModal
            title={`Licence for ${modal.shop.name}`}
            fields={[
              {
                name: 'expires',
                label: 'Valid until (blank means no end date)',
                type: 'date',
              },
            ]}
            initial={{
              expires: modal.shop.license_expires || '',
            }}
            onClose={() => setModal(null)}
            onSubmit={async (values) => {
              await patch(`/vendor/shops/${modal.shop.id}`, values);
              load();
            }}
          />
        )}

        {modal?.type === 'reset' && (
          <FormModal
            title={`Reset owner password for ${modal.shop.name}`}
            fields={[
              {
                name: 'password',
                label: 'Temporary password',
                required: true,
              },
            ]}
            onClose={() => setModal(null)}
            onSubmit={(values) =>
              post(`/vendor/shops/${modal.shop.id}/reset-owner`, values)
            }
          />
        )}

        {modal?.type === 'new-plan' && (
          <FormModal
            title="Create subscription plan"
            fields={PLAN_FIELDS}
            initial={{
              name: '',
              billingCycle: 'monthly',
              priceRupees: 599,
              durationDays: 30,
              active: true,
            }}
            onClose={() => setModal(null)}
            onSubmit={createPlan}
          />
        )}

        {modal?.type === 'edit-plan' && (
          <FormModal
            title={`Edit plan: ${modal.plan.name}`}
            fields={PLAN_FIELDS}
            initial={{
              name: modal.plan.name,
              billingCycle: modal.plan.billing_cycle,
              priceRupees: Number(modal.plan.price_paise) / 100,
              durationDays: modal.plan.duration_days,
              active: modal.plan.active,
            }}
            onClose={() => setModal(null)}
            onSubmit={updatePlan}
          />
        )}

        {modal?.type === 'assign' && (
          <FormModal
            title="Assign subscription to shop"
            initial={{ activateNow: true }}
            fields={[
              {
                name: 'shopId',
                label: 'Select shop',
                type: 'select',
                required: true,
                options: selectedShops,
              },
              {
                name: 'planId',
                label: 'Select plan',
                type: 'select',
                required: true,
                options: selectedPlans,
              },
              {
                name: 'activateNow',
                label: 'Activate immediately, unlock shop & mark paid',
                type: 'checkbox',
              },
            ]}
            onClose={() => setModal(null)}
            onSubmit={assignSubscription}
            success="Subscription updated"
          />
        )}
      </Page>
    </main>
    </div>
  );
}
