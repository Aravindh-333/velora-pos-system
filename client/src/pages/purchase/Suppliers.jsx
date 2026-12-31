import { useState } from 'react';
import { Building2, Plus, Truck } from 'lucide-react';
import { post, put } from '../../lib/api.js';
import { fromPaise, rupees, toPaise } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';
import { Badge, DataTable, FormModal, Page, SearchBox, Stat } from '../../components/ui.jsx';

const FIELDS = [
  { name: 'name', label: 'Supplier name', required: true },
  { name: 'contact_name', label: 'Contact person' },
  { name: 'phone', label: 'Mobile / Phone' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'gstin', label: 'GSTIN' },
  { name: 'city', label: 'City' },
  { name: 'address', label: 'Address' },
  { name: 'balance', label: 'Opening balance ₹', type: 'number', step: '0.01' },
];

export default function Suppliers() {
  const [search, setSearch] = useState('');
  const [rows, reload] = useData('/suppliers?search=' + encodeURIComponent(search));
  const [editing, setEditing] = useState(null);

  const totalDue = rows.reduce((s, r) => s + Number(r.balance || 0), 0);

  return (
    <Page
      title="Suppliers"
      subtitle="Manage vendors, GST details, contact directory, and purchase history"
      actions={
        <>
          <SearchBox value={search} onChange={setSearch} placeholder="Search suppliers" />
          <button className="primary" onClick={() => setEditing({ balance: 0 })}>
            <Plus size={16} /> Add supplier
          </button>
        </>
      }
    >
      <div className="stats">
        <Stat label="Suppliers" value={rows.length} icon={Truck} />
        <Stat label="Active Vendors" value={rows.filter((r) => r.active).length} icon={Building2} tone="green" />
        <Stat label="Payable Balance" value={rupees(totalDue)} tone="gold" />
      </div>

      <DataTable
        rows={rows}
        empty="No suppliers yet. Add your first vendor to start tracking purchases."
        columns={[
          {
            label: 'Supplier',
            render: (r) => (
              <div>
                <b>{r.name}</b>
                {r.contact_name && (
                  <>
                    <br />
                    <small>{r.contact_name}</small>
                  </>
                )}
              </div>
            ),
          },
          { label: 'Phone', render: (r) => r.phone || '—' },
          { label: 'City', render: (r) => r.city || '—' },
          { label: 'GSTIN', render: (r) => r.gstin || '—' },
          { label: 'Orders', num: true, key: 'purchase_count' },
          { label: 'Purchased', num: true, render: (r) => rupees(r.total_purchased) },
          { label: 'Balance', num: true, render: (r) => rupees(r.balance) },
          { label: 'Status', render: (r) => <Badge tone={r.active ? 'good' : 'bad'}>{r.active ? 'Active' : 'Inactive'}</Badge> },
          {
            label: '',
            render: (r) => (
              <button onClick={() => setEditing({ ...r, balance: fromPaise(r.balance) })}>Edit</button>
            ),
          },
        ]}
      />

      {editing && (
        <FormModal
          title={editing.id ? 'Edit supplier' : 'New supplier'}
          fields={FIELDS}
          initial={editing}
          onClose={() => setEditing(null)}
          onSubmit={async (values) => {
            const payload = { ...values, balance: toPaise(values.balance || 0) };
            await (values.id ? put(`/suppliers/${values.id}`, payload) : post('/suppliers', payload));
            reload();
          }}
        />
      )}
    </Page>
  );
}
