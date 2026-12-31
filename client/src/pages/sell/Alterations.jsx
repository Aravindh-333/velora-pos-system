import { useState } from 'react';
import { MessageCircle, Plus, Printer, Scissors, Trash2 } from 'lucide-react';
import { patch, post, remove } from '../../lib/api.js';
import { fromPaise, rupees, toPaise } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';
import { run } from '../../lib/toast.js';
import { Badge, Chips, DataTable, FormModal, Page, Stat } from '../../components/ui.jsx';

const STATUS_META = {
  pending: ['Pending', 'warn'],
  in_progress: ['In tailoring', ''],
  ready: ['Ready for pickup', 'good'],
  delivered: ['Delivered', 'good'],
};

const FIELDS = [
  { name: 'customer_name', label: 'Customer name', required: true },
  { name: 'customer_phone', label: 'Mobile number' },
  { name: 'garment', label: 'Garment (e.g. Navy Suit Trouser)', required: true },
  { name: 'measurements', label: 'Measurements (e.g. Waist 34, Length 40)' },
  { name: 'notes', label: 'Alteration notes (hem, taper, sleeve)' },
  { name: 'tailor_name', label: 'Tailor assigned' },
  { name: 'charge', label: 'Alteration charge ₹', type: 'number', step: '0.01' },
  { name: 'due_date', label: 'Ready by date', type: 'date' },
];

export default function Alterations({ me }) {
  const [filter, setFilter] = useState('');
  const [rows, reload] = useData(`/alterations${filter ? `?status=${filter}` : ''}`);
  const [adding, setAdding] = useState(false);
  const canDelete = ['owner', 'manager'].includes(me.user.role);

  const counts = {
    pending: rows.filter((r) => r.status === 'pending').length,
    in_progress: rows.filter((r) => r.status === 'in_progress').length,
    ready: rows.filter((r) => r.status === 'ready').length,
  };

  const setStatus = async (row, status) => {
    if (await run(() => patch(`/alterations/${row.id}`, { status }), `Marked ${STATUS_META[status][0]}`)) {
      reload();
    }
  };

  const del = async (row) => {
    if (!window.confirm(`Delete alteration ticket for ${row.customer_name}?`)) return;
    if (await run(() => remove(`/alterations/${row.id}`), 'Ticket deleted')) reload();
  };

  const waHref = (row) => {
    const phone = String(row.customer_phone || '').replace(/\D/g, '').slice(-10);
    if (phone.length !== 10) return null;
    const msg = encodeURIComponent(
      `Hi ${row.customer_name}! Your ${row.garment} alteration at ${me.shop.name} is ready for pickup. ${row.charge ? `Charge: ${rupees(row.charge)}.` : ''} Thank you!`,
    );
    return `https://wa.me/91${phone}?text=${msg}`;
  };

  return (
    <Page
      title="Alterations & Tailoring"
      subtitle="Track fitting tickets, tailor assignments, due dates, and WhatsApp pickup alerts"
      actions={
        <button className="primary" onClick={() => setAdding(true)}>
          <Plus size={16} /> New ticket
        </button>
      }
    >
      <div className="stats">
        <Stat label="Pending" value={counts.pending} icon={Scissors} tone="coral" />
        <Stat label="In Tailoring" value={counts.in_progress} icon={Scissors} />
        <Stat label="Ready for Pickup" value={counts.ready} icon={MessageCircle} tone="green" />
      </div>

      <Chips
        label="Status"
        value={filter}
        onChange={setFilter}
        options={[
          ['', 'All tickets'],
          ['pending', 'Pending'],
          ['in_progress', 'In tailoring'],
          ['ready', 'Ready'],
          ['delivered', 'Delivered'],
        ]}
      />

      <DataTable
        rows={rows}
        empty="No alteration tickets yet. Add one when a customer needs hemming, tapering, or sleeve adjustment."
        columns={[
          { label: 'Ticket', render: (r) => <b>ALT-{String(r.id).padStart(4, '0')}</b> },
          {
            label: 'Customer',
            render: (r) => (
              <div>
                <b>{r.customer_name}</b>
                {r.customer_phone && (
                  <>
                    <br />
                    <small>{r.customer_phone}</small>
                  </>
                )}
              </div>
            ),
          },
          {
            label: 'Garment & Notes',
            render: (r) => (
              <div className="wrap">
                <b>{r.garment}</b>
                {r.measurements && (
                  <>
                    <br />
                    <small>Fit: {r.measurements}</small>
                  </>
                )}
                {r.notes && (
                  <>
                    <br />
                    <small>{r.notes}</small>
                  </>
                )}
              </div>
            ),
          },
          { label: 'Tailor', render: (r) => r.tailor_name || 'Unassigned' },
          { label: 'Due', render: (r) => (r.due_date ? String(r.due_date).slice(0, 10) : '—') },
          { label: 'Charge', num: true, render: (r) => (r.charge ? rupees(r.charge) : 'Free') },
          {
            label: 'Status',
            render: (r) => {
              const [label, tone] = STATUS_META[r.status] || [r.status, ''];
              return <Badge tone={tone}>{label}</Badge>;
            },
          },
          {
            label: 'Actions',
            render: (r) => {
              const wa = waHref(r);
              return (
                <div className="row nowrap">
                  <select
                    aria-label="Update status"
                    value={r.status}
                    onChange={(e) => setStatus(r, e.target.value)}
                    style={{ width: 'auto', padding: '6px 8px' }}
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In tailoring</option>
                    <option value="ready">Ready</option>
                    <option value="delivered">Delivered</option>
                  </select>
                  {wa && (
                    <a className="button" href={wa} target="_blank" rel="noreferrer" title="Notify on WhatsApp">
                      <MessageCircle size={15} />
                    </a>
                  )}
                  <button type="button" className="icon" onClick={() => window.print()} title="Print slip" aria-label="Print slip">
                    <Printer size={15} />
                  </button>
                  {canDelete && (
                    <button type="button" className="icon danger" onClick={() => del(r)} title="Delete" aria-label="Delete">
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              );
            },
          },
        ]}
      />

      {adding && (
        <FormModal
          title="New alteration ticket"
          fields={FIELDS}
          initial={{ charge: fromPaise(0), due_date: new Date(Date.now() + 2 * 86400e3).toLocaleDateString('en-CA') }}
          onClose={() => setAdding(false)}
          onSubmit={async (values) => {
            await post('/alterations', { ...values, charge: toPaise(values.charge || 0) });
            reload();
          }}
        />
      )}
    </Page>
  );
}
