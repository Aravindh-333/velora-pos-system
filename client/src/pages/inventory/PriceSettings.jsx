import { useState } from 'react';
import { Save } from 'lucide-react';
import { patch } from '../../lib/api.js';
import { fromPaise, toPaise } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';
import { run } from '../../lib/toast.js';
import { Badge, Page, SearchBox } from '../../components/ui.jsx';

export default function PriceSettings() {
  const [search, setSearch] = useState('');
  const [items, reload] = useData('/variants?search=' + encodeURIComponent(search));
  const [drafts, setDrafts] = useState({});

  const getDraft = (item) =>
    drafts[item.id] || {
      cost: fromPaise(item.cost),
      price: fromPaise(item.price),
      unit: item.unit || 'pcs',
      batch_no: item.batch_no || '',
      expiry_date: item.expiry_date ? String(item.expiry_date).slice(0, 10) : '',
    };

  const setField = (item, key, value) => {
    setDrafts((prev) => ({
      ...prev,
      [item.id]: { ...getDraft(item), [key]: value },
    }));
  };

  const saveRow = async (item) => {
    const d = getDraft(item);
    const ok = await run(
      () =>
        patch(`/variants/${item.id}/pricing`, {
          cost: toPaise(d.cost),
          price: toPaise(d.price),
          unit: d.unit,
          batch_no: d.batch_no,
          expiry_date: d.expiry_date || null,
        }),
      `Updated ${item.name}`,
    );
    if (ok) {
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      reload();
    }
  };

  return (
    <Page
      title="Price Settings"
      subtitle="Quick inline editor for cost, selling MRP, margin %, unit, batch number, and expiry date"
      actions={<SearchBox value={search} onChange={setSearch} placeholder="Search item, SKU or barcode" />}
    >
      <div className="panel table-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Cost ₹</th>
                <th>Selling MRP ₹</th>
                <th className="num">Margin</th>
                <th>Unit</th>
                <th>Batch No</th>
                <th>Expiry Date</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.slice(0, 100).map((item) => {
                const d = getDraft(item);
                const dirty = Boolean(drafts[item.id]);
                const cost = Number(d.cost || 0);
                const price = Number(d.price || 0);
                const margin = price > 0 ? Math.round(((price - cost) / price) * 100) : 0;
                return (
                  <tr key={item.id}>
                    <td>
                      <b>{item.name}</b>
                      <br />
                      <small>
                        {item.size} {item.color} · {item.sku}
                      </small>
                    </td>
                    <td>
                      <input
                        className="inline-num"
                        type="number"
                        step="0.01"
                        value={d.cost}
                        onChange={(e) => setField(item, 'cost', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        className="inline-num"
                        type="number"
                        step="0.01"
                        value={d.price}
                        onChange={(e) => setField(item, 'price', e.target.value)}
                      />
                    </td>
                    <td className="num">
                      <Badge tone={margin >= 25 ? 'good' : margin > 0 ? 'warn' : 'bad'}>{margin}%</Badge>
                    </td>
                    <td>
                      <input
                        style={{ width: 72 }}
                        value={d.unit}
                        onChange={(e) => setField(item, 'unit', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        style={{ width: 110 }}
                        value={d.batch_no}
                        placeholder="Batch"
                        onChange={(e) => setField(item, 'batch_no', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="date"
                        value={d.expiry_date}
                        onChange={(e) => setField(item, 'expiry_date', e.target.value)}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className={dirty ? 'primary' : ''}
                        disabled={!dirty}
                        onClick={() => saveRow(item)}
                      >
                        <Save size={14} /> Save
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!items.length && (
                <tr>
                  <td colSpan={8} className="empty">
                    No items found. Add items first to edit pricing here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Page>
  );
}
