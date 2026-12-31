import { useState } from 'react';
import { Gift, Ruler, Sparkles, UserPlus, Users } from 'lucide-react';
import { post, put } from '../../lib/api.js';
import { rupees, dateTime } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';
import { Avatar, Badge, Chips, DataTable, FormModal, Page, SearchBox, Stat } from '../../components/ui.jsx';
import TagModal from '../../components/TagModal.jsx';
import { customerFields } from './customerFields.js';

const MEASURE_FIELDS = [
  { name: 'collar', label: 'Collar (in)' },
  { name: 'chest', label: 'Chest (in)' },
  { name: 'shoulder', label: 'Shoulder (in)' },
  { name: 'sleeve', label: 'Sleeve (in)' },
  { name: 'waist', label: 'Waist (in)' },
  { name: 'hip', label: 'Hip (in)' },
  { name: 'inseam', label: 'Inseam / Length (in)' },
  { name: 'fit', label: 'Fit preference', type: 'select', options: [['Slim', 'Slim Fit'], ['Regular', 'Regular Fit'], ['Relaxed', 'Relaxed Fit'], ['Tailored', 'Tailored Bespoke']] },
];

export default function Customers({ me }) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [customers, reload] = useData('/customers?search=' + encodeURIComponent(search));
  const [editing, setEditing] = useState(null);
  const [measuring, setMeasuring] = useState(null);
  const [card, setCard] = useState(null);
  const goal = me.shop.settings.giftPoints;
  const rows = customers.filter((c) => filter === 'all' || (filter === 'new' ? c.is_new : c.points >= goal));
  const save = async (values) => {
    await (values.id ? put(`/customers/${values.id}`, values) : post('/customers', values));
    reload();
  };

  return (
    <Page
      title="Customers"
      actions={
        <>
          <SearchBox value={search} onChange={setSearch} placeholder="Name, mobile or place" />
          <button className="primary" onClick={() => setEditing({})}>
            <UserPlus size={17} /> New customer
          </button>
        </>
      }
    >
      <div className="stats">
        <Stat label="Customers" value={customers.length} icon={Users} />
        <Stat label="New in 30 days" value={customers.filter((c) => c.is_new).length} icon={Sparkles} tone="green" />
        <Stat label="Ready for a gift" value={customers.filter((c) => c.points >= goal).length} icon={Gift} tone="gold" />
      </div>
      <Chips
        label="Show"
        value={filter}
        onChange={setFilter}
        options={[
          ['all', 'Everyone'],
          ['new', 'New'],
          ['gift', 'Ready for a gift'],
        ]}
      />
      <DataTable
        rows={rows}
        columns={[
          {
            label: 'Name',
            render: (r) => (
              <span className="person">
                <Avatar name={r.name} />
                {r.name} {r.is_new && <Badge tone="good">new</Badge>}
              </span>
            ),
          },
          { label: 'Mobile', key: 'phone' },
          { label: 'Place', key: 'place' },
          {
            label: 'Points',
            render: (r) => (
              <div className="points">
                <b>{r.points}</b>
                <div className="meter">
                  <i style={{ width: `${Math.min(100, Math.max(0, (r.points / goal) * 100))}%` }} />
                </div>
              </div>
            ),
          },
          { label: 'Bills', num: true, key: 'bills' },
          { label: 'Spent', num: true, render: (r) => rupees(r.spent) },
          { label: 'Last purchase', render: (r) => dateTime(r.last_purchase) },
          { label: 'WhatsApp', render: (r) => (r.whatsapp_opt_in ? 'Yes' : 'No') },
          {
            label: '',
            render: (r) => (
              <div className="row nowrap">
                <button onClick={() => setMeasuring(r)} title="Body measurements">
                  <Ruler size={14} /> Fit
                </button>
                <button onClick={() => setEditing(r)}>Edit</button>
                <button onClick={() => setCard(r)}>Card</button>
              </div>
            ),
          },
        ]}
      />
      {editing && (
        <FormModal
          title={editing.id ? 'Edit customer' : 'New customer'}
          fields={customerFields}
          initial={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
      {measuring && (
        <FormModal
          title={`${measuring.name} — Measurements`}
          fields={MEASURE_FIELDS}
          initial={measuring.measurements || {}}
          onSubmit={async (values) => {
            await put(`/customers/${measuring.id}`, { ...measuring, measurements: values });
            reload();
          }}
          onClose={() => setMeasuring(null)}
          success="Measurements saved"
        />
      )}
      {card && <TagModal title={card.name} sub="Loyalty card" code={'CU' + card.phone} flipCard shopName={me.shop.name} points={card.points} onClose={() => setCard(null)} />}
    </Page>
  );
}
