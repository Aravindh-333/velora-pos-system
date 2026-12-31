import { useState } from 'react';
import { PackageCheck, Plus, ReceiptText } from 'lucide-react';
import { patch, post } from '../../lib/api.js';
import { rupees, toPaise } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';
import { run } from '../../lib/toast.js';
import { Badge, DataTable, FormModal, Page, Stat } from '../../components/ui.jsx';

export default function Purchases() {
  const [rows, reload] = useData('/purchases');
  const [suppliers] = useData('/suppliers');
  const [adding, setAdding] = useState(false);

  const fields = [
    { name: 'invoice_no', label: 'PO / Invoice number', required: true },
    {
      name: 'supplier_id',
      label: 'Supplier',
      type: 'select',
      options: suppliers.map((s) => [String(s.id), s.name]),
    },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      required: true,
      options: [
        ['received', 'Received'],
        ['ordered', 'Ordered'],
        ['draft', 'Draft'],
      ],
    },
    { name: 'purchased_on', label: 'Purchase date', type: 'date' },
    { name: 'total', label: 'Total amount ₹', type: 'number', step: '0.01', required: true },
    { name: 'tax', label: 'Tax / GST included ₹', type: 'number', step: '0.01' },
    { name: 'paid', label: 'Amount paid ₹', type: 'number', step: '0.01' },
    { name: 'note', label: 'Notes / items summary' },
  ];

  const totalSpent = rows.reduce((s, r) => s + Number(r.total || 0), 0);
  const receivedCount = rows.filter((r) => r.status === 'received').length;

  const markReceived = async (row) => {
    if (await run(() => patch(`/purchases/${row.id}`, { status: 'received' }), 'Marked as received')) reload();
  };

  return (
    <Page
      title="Purchases"
      subtitle="Track supplier invoices, purchase orders, payments, and incoming stock"
      actions={
        <button className="primary" onClick={() => setAdding(true)}>
          <Plus size={16} /> New purchase
        </button>
      }
    >
      <div className="stats">
        <Stat label="Purchase Orders" value={rows.length} icon={ReceiptText} />
        <Stat label="Received" value={receivedCount} icon={PackageCheck} tone="green" />
        <Stat label="Total Purchases" value={rupees(totalSpent)} tone="gold" />
      </div>

      <DataTable
        rows={rows}
        empty="No purchase orders yet. Record your first supplier invoice here."
        columns={[
          { label: 'PO / Invoice', render: (r) => <b>{r.invoice_no}</b> },
          { label: 'Date', render: (r) => String(r.purchased_on || '').slice(0, 10) },
          { label: 'Supplier', render: (r) => r.supplier_name || 'Walk-in vendor' },
          { label: 'Notes', render: (r) => <small className="wrap">{r.note || '—'}</small> },
          { label: 'Total', num: true, render: (r) => rupees(r.total) },
          { label: 'Paid', num: true, render: (r) => rupees(r.paid) },
          {
            label: 'Status',
            render: (r) => (
              <Badge tone={r.status === 'received' ? 'good' : r.status === 'ordered' ? 'warn' : ''}>{r.status}</Badge>
            ),
          },
          {
            label: '',
            render: (r) =>
              r.status !== 'received' && (
                <button className="primary" onClick={() => markReceived(r)}>
                  Mark received
                </button>
              ),
          },
        ]}
      />

      {adding && (
        <FormModal
          title="Record purchase"
          fields={fields}
          initial={{
            status: 'received',
            purchased_on: new Date().toLocaleDateString('en-CA'),
            invoice_no: `PO-${String(rows.length + 1).padStart(4, '0')}`,
          }}
          onClose={() => setAdding(false)}
          onSubmit={async (values) => {
            await post('/purchases', {
              ...values,
              supplier_id: values.supplier_id ? Number(values.supplier_id) : null,
              total: toPaise(values.total || 0),
              tax: toPaise(values.tax || 0),
              paid: toPaise(values.paid || 0),
              items: [],
            });
            reload();
          }}
        />
      )}
    </Page>
  );
}
