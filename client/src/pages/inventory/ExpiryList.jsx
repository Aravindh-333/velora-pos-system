import { AlertTriangle, CalendarClock, CheckCircle2 } from 'lucide-react';
import { rupees } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';
import { Badge, DataTable, Page, Stat } from '../../components/ui.jsx';

const daysUntil = (d) => Math.ceil((new Date(d).getTime() - Date.now()) / 86400e3);

export default function ExpiryList() {
  const [rows] = useData('/expiry');
  const expired = rows.filter((r) => daysUntil(r.expiry_date) < 0);
  const soon = rows.filter((r) => {
    const d = daysUntil(r.expiry_date);
    return d >= 0 && d <= 30;
  });
  const ok = rows.filter((r) => daysUntil(r.expiry_date) > 30);

  return (
    <Page
      title="Expiry List"
      subtitle="Monitor batch expiry dates for cosmetics, perfumes, skincare, groceries, and seasonal stock"
      actions={
        <a className="button primary" href="#/price-settings">
          Set expiry dates in Price Settings
        </a>
      }
    >
      <div className="stats">
        <Stat label="Expired" value={expired.length} icon={AlertTriangle} tone="coral" />
        <Stat label="Expiring in 30 Days" value={soon.length} icon={CalendarClock} tone="gold" />
        <Stat label="Healthy Batches" value={ok.length} icon={CheckCircle2} tone="green" />
      </div>

      <DataTable
        rows={rows}
        empty="No expiry dates tracked yet. Add expiry dates for cosmetics or perishable items in Inventory → Price Settings."
        columns={[
          {
            label: 'Item',
            render: (r) => (
              <div>
                <b>{r.name}</b>
                <br />
                <small>
                  {r.brand || r.category || 'Retail'} · {r.sku}
                </small>
              </div>
            ),
          },
          { label: 'Batch', render: (r) => r.batch_no || '—' },
          { label: 'Stock', num: true, render: (r) => `${r.stock} ${r.unit || 'pcs'}` },
          { label: 'MRP', num: true, render: (r) => rupees(r.price) },
          { label: 'Expiry Date', render: (r) => String(r.expiry_date).slice(0, 10) },
          {
            label: 'Status',
            render: (r) => {
              const d = daysUntil(r.expiry_date);
              if (d < 0) return <Badge tone="bad">Expired ({Math.abs(d)}d ago)</Badge>;
              if (d <= 15) return <Badge tone="bad">Critical ({d}d left)</Badge>;
              if (d <= 30) return <Badge tone="warn">Soon ({d}d left)</Badge>;
              return <Badge tone="good">{d}d left</Badge>;
            },
          },
        ]}
      />
    </Page>
  );
}
