import { useState } from 'react';
import { Grid3x3, LayoutGrid, List, Plus, Shirt } from 'lucide-react';
import { api, post, put, remove } from '../../lib/api.js';
import { rupees, toPaise, fromPaise } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';
import { run } from '../../lib/toast.js';
import { Badge, Chips, DataTable, FormModal, Page, SearchBox, Tilt } from '../../components/ui.jsx';
import TagModal from '../../components/TagModal.jsx';
import { swatch } from '../sell/garment.js';

const text = (name, label, required) => ({ name, label, required });
const money = (name, label) => ({ name, label, type: 'number', step: '0.01', required: true });
const FIELDS = [
  text('name', 'Product name', true),
  text('brand', 'Brand'),
  text('category', 'Category'),
  text('size', 'Size'),
  text('color', 'Colour'),
  money('price', 'Selling price ₹ (MRP)'),
  money('cost', 'Cost price ₹'),
  { name: 'tax_rate', label: 'GST % (blank is automatic)', type: 'number' },
  text('sku', 'SKU (blank is automatic)'),
  text('barcode', 'Barcode (blank is automatic)'),
  { name: 'low_stock', label: 'Low stock alert at', type: 'number' },
];

const forEditing = (p) => ({ ...p, price: fromPaise(p.price), cost: fromPaise(p.cost), tax_rate: p.tax_rate ?? '' });

export default function Products() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [view, setView] = useState('grid');
  const [products, reload] = useData('/variants?search=' + encodeURIComponent(search));
  const [editing, setEditing] = useState(null);
  const [tag, setTag] = useState(null);

  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))];
  const rows = products.filter((p) => !category || p.category === category);

  const save = async (values) => {
    const body = { ...values, price: toPaise(values.price), cost: toPaise(values.cost), stock: Number(values.stock || 0) };
    await (values.id ? put(`/variants/${values.id}`, body) : post('/variants', body));
    reload();
  };
  const destroy = async (p) => {
    if (!window.confirm(`Delete ${p.name} ${p.size} ${p.color}? Old bills keep their details.`)) return;
    if (await run(() => remove(`/variants/${p.id}`), 'Deleted')) reload();
  };
  const actions = (p) => (
    <div className="row">
      <button onClick={() => setTag(p)}>Tag</button>
      <button onClick={() => setEditing(forEditing(p))}>Edit</button>
      <button onClick={() => setEditing({ ...forEditing(p), id: undefined, size: '', sku: '', barcode: '' })}>Add size</button>
      <button className="danger" onClick={() => destroy(p)}>
        Delete
      </button>
    </div>
  );
  const stockBadge = (p) => <Badge tone={p.stock <= p.low_stock ? 'bad' : 'good'}>{p.stock} in stock</Badge>;

  return (
    <Page
      title="Products"
      subtitle={`${rows.length} items`}
      actions={
        <>
          <SearchBox value={search} onChange={setSearch} placeholder="Name, SKU, colour, barcode" />
          <button className="primary" onClick={() => setEditing({ low_stock: 5 })}>
            <Plus size={17} /> New product
          </button>
        </>
      }
    >
      <div className="row between">
        <Chips label="Category" value={category} onChange={setCategory} options={[['', 'All'], ...categories.map((c) => [c, c])]} />
        <Chips
          label="View"
          value={view}
          onChange={setView}
          options={[
            [
              'grid',
              <>
                <LayoutGrid size={15} /> Cards
              </>,
            ],
            [
              'table',
              <>
                <List size={15} /> Table
              </>,
            ],
            [
              'matrix',
              <>
                <Grid3x3 size={15} /> Size Matrix
              </>,
            ],
          ]}
        />
      </div>

      {view === 'grid' ? (
        <div className="cards">
          {rows.slice(0, 120).map((p) => (
            <Tilt key={p.id} className="panel product-card" style={{ '--swatch': swatch(p.color) }}>
              <span className="garment">
                <Shirt size={44} aria-hidden="true" />
              </span>
              <h3>{p.name}</h3>
              <small>
                {[p.brand, p.category].filter(Boolean).join(', ') || 'No brand'}
                <br />
                Size {p.size || 'free'}, {p.color || 'no colour'}
                <br />
                {p.sku}
              </small>
              <div className="row between">
                <b className="big-number">{rupees(p.price)}</b>
                {stockBadge(p)}
              </div>
              {actions(p)}
            </Tilt>
          ))}
        </div>
      ) : (
        <DataTable
          rows={rows}
          columns={[
            { label: 'Product', render: (p) => <b>{p.name}</b> },
            { label: 'Brand', key: 'brand' },
            { label: 'Category', key: 'category' },
            { label: 'Size', key: 'size' },
            { label: 'Colour', key: 'color' },
            { label: 'SKU', key: 'sku' },
            { label: 'Barcode', key: 'barcode' },
            { label: 'Price', num: true, render: (p) => rupees(p.price) },
            { label: 'Stock', render: stockBadge },
            { label: '', render: actions },
          ]}
        />
      )}
      {view === 'matrix' && (() => {
        const sizes = [...new Set(rows.map((p) => p.size || 'FREE'))].sort();
        const grouped = new Map();
        rows.forEach((p) => {
          const key = `${p.name}|${p.color || ''}`;
          if (!grouped.has(key)) grouped.set(key, { name: p.name, color: p.color || '—', brand: p.brand, cells: {} });
          const sz = p.size || 'FREE';
          grouped.get(key).cells[sz] = (grouped.get(key).cells[sz] || 0) + Number(p.stock || 0);
        });
        const list = [...grouped.values()];
        return (
          <div className="panel table-panel">
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Colour</th>
                    {sizes.map((sz) => (
                      <th key={sz} className="num">{sz}</th>
                    ))}
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((g, idx) => {
                    const total = sizes.reduce((sum, sz) => sum + (g.cells[sz] || 0), 0);
                    return (
                      <tr key={idx}>
                        <td><b>{g.name}</b>{g.brand && <><br /><small>{g.brand}</small></>}</td>
                        <td>{g.color}</td>
                        {sizes.map((sz) => {
                          const qty = g.cells[sz];
                          return (
                            <td key={sz} className="num">
                              {qty === undefined ? <span className="muted-dash">·</span> : (
                                <Badge tone={qty <= 0 ? 'bad' : qty <= 5 ? 'warn' : 'good'}>{qty}</Badge>
                              )}
                            </td>
                          );
                        })}
                        <td className="num"><b>{total}</b></td>
                      </tr>
                    );
                  })}
                  {!list.length && (
                    <tr><td colSpan={sizes.length + 3} className="empty">No items to show in matrix.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}
      {view === 'grid' && !rows.length && <p className="empty">No products yet. Add your first item.</p>}
      {view === 'grid' && rows.length > 120 && <p className="empty">Showing 120 of {rows.length}. Search or switch to the table.</p>}

      {editing && (
        <FormModal
          title={editing.id ? 'Edit item' : 'New item'}
          initial={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
          fields={editing.id ? FIELDS : [...FIELDS, { name: 'stock', label: 'Opening stock (pieces)', type: 'number' }]}
        />
      )}
      {tag && (
        <TagModal
          title={tag.name}
          sub={`${tag.size} ${tag.color} MRP ${rupees(tag.price)}`}
          code={tag.barcode}
          onClose={() => setTag(null)}
        />
      )}
    </Page>
  );
}
