import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { post, remove } from '../../lib/api.js';
import { rupees, toPaise } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';
import { run } from '../../lib/toast.js';
import { Badge, DataTable, FormModal, Page } from '../../components/ui.jsx';

export default function CustomerCategories() {
  const [rows, reload] = useData('/customer-categories');
  const [adding, setAdding] = useState(false);

  const del = async (id) => {
    if (await run(() => remove(`/customer-categories/${id}`), 'Tier removed')) reload();
  };

  return (
    <Page
      title="Customer Categories"
      subtitle="Create loyalty tiers like VIP, Wholesale, Member, or Regular with default discount rules"
      actions={
        <button className="primary" onClick={() => setAdding(true)}>
          <Plus size={16} /> New category
        </button>
      }
    >
      <DataTable
        rows={rows}
        empty="No customer tiers yet. Create VIP, Wholesale, or Regular tiers to segment shoppers."
        columns={[
          { label: 'Tier', render: (r) => <b>{r.name}</b> },
          { label: 'Discount %', num: true, render: (r) => <Badge tone="good">{Number(r.discount_pct)}%</Badge> },
          { label: 'Min Spend', num: true, render: (r) => rupees(r.min_spend) },
          { label: 'Members', num: true, key: 'customer_count' },
          { label: 'Description', render: (r) => r.description || '—' },
          {
            label: '',
            render: (r) => (
              <button className="icon danger" onClick={() => del(r.id)} aria-label="Delete">
                <Trash2 size={15} />
              </button>
            ),
          },
        ]}
      />

      {adding && (
        <FormModal
          title="New customer category"
          fields={[
            { name: 'name', label: 'Tier name (e.g. VIP, Wholesale)', required: true },
            { name: 'discount_pct', label: 'Default discount %', type: 'number', step: '0.1' },
            { name: 'min_spend', label: 'Minimum spend ₹', type: 'number', step: '0.01' },
            { name: 'description', label: 'Benefits / notes' },
          ]}
          onClose={() => setAdding(false)}
          onSubmit={async (v) => {
            await post('/customer-categories', {
              ...v,
              discount_pct: Number(v.discount_pct || 0),
              min_spend: toPaise(v.min_spend || 0),
            });
            reload();
          }}
        />
      )}
    </Page>
  );
}
