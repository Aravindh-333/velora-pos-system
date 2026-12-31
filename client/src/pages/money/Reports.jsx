import { useState } from 'react';
import {
  BookOpen,
  Boxes,
  CalendarCheck,
  CalendarDays,
  CreditCard,
  Download,
  FileSpreadsheet,
  IdCard,
  Percent,
  ReceiptText,
  Shirt,
  ShoppingBag,
  UserRound,
  Users,
} from 'lucide-react';
import { isoDate, daysAgo, rupees } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';
import { Chips, DataTable, Page } from '../../components/ui.jsx';

const GROUPS = [
  ['all', 'All Reports'],
  ['sales', 'Sales'],
  ['purchase', 'Purchase'],
  ['inventory', 'Inventory'],
  ['people', 'People'],
  ['money', 'Money'],
];

const TYPES = [
  ['daily', 'Daily sales', CalendarDays, 'sales'],
  ['bills', 'All bills', ReceiptText, 'sales'],
  ['products', 'Products sold', Shirt, 'sales'],
  ['purchases', 'Purchase ledger', ShoppingBag, 'purchase'],
  ['inventory', 'Inventory', Boxes, 'inventory'],
  ['stockbook', 'Daily stock book', BookOpen, 'inventory'],
  ['customers', 'Customers', Users, 'people'],
  ['loyalty', 'Loyalty points', UserRound, 'people'],
  ['salesmen', 'Salesmen', IdCard, 'people'],
  ['attendance', 'Attendance', CalendarCheck, 'people'],
  ['cashiers', 'Cashiers', UserRound, 'people'],
  ['payments', 'Payment split', CreditCard, 'money'],
  ['tax', 'GST summary', Percent, 'money'],
];

export default function Reports() {
  const [group, setGroup] = useState('all');
  const [type, setType] = useState('daily');
  const [from, setFrom] = useState(isoDate().slice(0, 8) + '01');
  const [to, setTo] = useState(isoDate());
  const isPurchase = type === 'purchases';
  const query = `from=${from}&to=${to}`;
  const [rows] = useData(isPurchase ? '/purchases' : `/reports/${type}?${query}`);

  const displayRows = isPurchase
    ? rows.map((r) => ({
        PO: r.invoice_no,
        Date: String(r.purchased_on || '').slice(0, 10),
        Supplier: r.supplier_name || 'Vendor',
        Status: r.status,
        Total: rupees(r.total),
        Paid: rupees(r.paid),
      }))
    : rows;

  const columns = displayRows[0]
    ? Object.keys(displayRows[0]).map((key) => ({ label: key, key, num: typeof displayRows[0][key] === 'number' }))
    : [{ label: 'Result' }];

  const quick = (start) => () => {
    setFrom(start);
    setTo(isoDate());
  };

  const visibleTypes = TYPES.filter(([, , , g]) => group === 'all' || g === group);

  return (
    <Page
      title="Reports Hub"
      subtitle="Export Sales, Purchase, Inventory, People, and Money insights as CSV or Excel"
      actions={
        !isPurchase && (
          <>
            <a className="button" href={`/api/reports/${type}?${query}&format=csv`} download>
              <Download size={16} /> CSV
            </a>
            <a className="button primary" href={`/api/reports/${type}?${query}&format=xlsx`} download>
              <FileSpreadsheet size={16} /> Excel
            </a>
          </>
        )
      }
    >
      <Chips
        label="Report Category"
        value={group}
        onChange={(next) => {
          setGroup(next);
          const first = TYPES.find(([, , , g]) => next === 'all' || g === next);
          if (first) setType(first[0]);
        }}
        options={GROUPS}
      />

      <div className="report-types">
        {visibleTypes.map(([id, label, Icon]) => (
          <button key={id} className={type === id ? 'on' : ''} aria-pressed={type === id} onClick={() => setType(id)}>
            <Icon size={18} />
            {label}
          </button>
        ))}
      </div>

      {!isPurchase && (
        <div className="panel slicers">
          <Chips
            label="Quick dates"
            value=""
            onChange={(days) => quick(daysAgo(Number(days)))()}
            options={[
              ['0', 'Today'],
              ['6', '7 days'],
              ['29', '30 days'],
              ['364', '12 months'],
            ]}
          />
          <label className="inline">
            From
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="inline">
            To
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
      )}

      <DataTable key={type} rows={displayRows} columns={columns} empty="No data for these dates" />
    </Page>
  );
}
