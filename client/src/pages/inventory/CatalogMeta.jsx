import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { post, remove } from '../../lib/api.js';
import { useData } from '../../lib/hooks.js';
import { run } from '../../lib/toast.js';
import { Badge, Chips, DataTable, FormModal, Page } from '../../components/ui.jsx';

export default function CatalogMeta({ initialTab = 'categories' }) {
  const [tab, setTab] = useState(initialTab);
  const [categories, reloadCats] = useData('/categories');
  const [variations, reloadVars] = useData('/variations');
  const [units, reloadUnits] = useData('/units');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const del = async (path, reload) => {
    if (await run(() => remove(path), 'Removed')) reload();
  };

  const titleMap = {
    categories: ['Categories', 'Group apparel, cosmetics, electronics, or groceries for fast billing and analytics'],
    variations: ['Variations', 'Reusable option sets like Sizes (S–XXL), Shades, Volumes (30ml, 50ml), or Packs'],
    units: ['Units', 'Configure selling units like pcs, box, kg, ltr, pack, set, or pair'],
  };

  return (
    <Page
      title={titleMap[tab][0]}
      subtitle={titleMap[tab][1]}
      actions={
        <button className="primary" onClick={() => setAdding(true)}>
          <Plus size={16} /> Add {tab === 'categories' ? 'category' : tab === 'variations' ? 'variation' : 'unit'}
        </button>
      }
    >
      <Chips
        label="Catalog section"
        value={tab}
        onChange={setTab}
        options={[
          ['categories', 'Categories'],
          ['variations', 'Variations'],
          ['units', 'Units'],
        ]}
      />

      {tab === 'categories' && (
        <DataTable
          rows={categories}
          empty="No categories yet. Add categories like Apparel, Cosmetics, Fragrance, Footwear, or Electronics."
          columns={[
            {
              label: 'Category',
              render: (r) => (
                <span className="row nowrap">
                  <i style={{ width: 12, height: 12, borderRadius: 4, background: r.color || '#e4a853', display: 'inline-block' }} />
                  <b>{r.name}</b>
                </span>
              ),
            },
            { label: 'Description', render: (r) => r.description || '—' },
            { label: 'Items', num: true, key: 'item_count' },
            {
              label: '',
              render: (r) => (
                <button className="icon danger" onClick={() => del(`/categories/${r.id}`, reloadCats)} aria-label="Delete">
                  <Trash2 size={15} />
                </button>
              ),
            },
          ]}
        />
      )}

      {tab === 'variations' && (
        <DataTable
          rows={variations}
          empty="No variations yet. Example: Apparel Size (XS, S, M, L, XL, XXL) or Cosmetics Shade (Rose, Nude, Coral)."
          columns={[
            { label: 'Group Name', render: (r) => <b>{r.name}</b> },
            {
              label: 'Values',
              render: (r) => (
                <div className="row">
                  {(Array.isArray(r.values) ? r.values : []).map((v) => (
                    <Badge key={v}>{v}</Badge>
                  ))}
                </div>
              ),
            },
            {
              label: '',
              render: (r) => (
                <button className="icon danger" onClick={() => del(`/variations/${r.id}`, reloadVars)} aria-label="Delete">
                  <Trash2 size={15} />
                </button>
              ),
            },
          ]}
        />
      )}

      {tab === 'units' && (
        <DataTable
          rows={units}
          empty="No custom units yet. Add pcs, box, kg, ltr, pack, or pair."
          columns={[
            { label: 'Unit Name', render: (r) => <b>{r.name}</b> },
            { label: 'Short Code', render: (r) => <Badge>{r.short_name}</Badge> },
            { label: 'Decimals', render: (r) => (r.allow_decimal ? 'Allowed' : 'Whole only') },
            {
              label: '',
              render: (r) => (
                <button className="icon danger" onClick={() => del(`/units/${r.id}`, reloadUnits)} aria-label="Delete">
                  <Trash2 size={15} />
                </button>
              ),
            },
          ]}
        />
      )}

      {adding && tab === 'categories' && (
        <FormModal
          title="New category"
          fields={[
            { name: 'name', label: 'Category name', required: true },
            { name: 'description', label: 'Description' },
            { name: 'color', label: 'Badge color (hex)', placeholder: '#e4a853' },
          ]}
          initial={{ color: '#e4a853' }}
          onClose={() => setAdding(false)}
          onSubmit={async (v) => {
            await post('/categories', v);
            reloadCats();
          }}
        />
      )}

      {adding && tab === 'variations' && (
        <FormModal
          title="New variation group"
          fields={[
            { name: 'name', label: 'Group name (e.g. Size, Shade, Volume)', required: true },
            { name: 'values', label: 'Values (comma-separated: S, M, L, XL)', required: true },
          ]}
          onClose={() => setAdding(false)}
          onSubmit={async (v) => {
            await post('/variations', v);
            reloadVars();
          }}
        />
      )}

      {adding && tab === 'units' && (
        <FormModal
          title="New unit"
          fields={[
            { name: 'name', label: 'Unit name (e.g. Pieces, Kilogram, Bottle)', required: true },
            { name: 'short_name', label: 'Short code (e.g. pcs, kg, ml)', required: true },
            { name: 'allow_decimal', label: 'Allow decimal quantities', type: 'checkbox' },
          ]}
          onClose={() => setAdding(false)}
          onSubmit={async (v) => {
            await post('/units', v);
            reloadUnits();
          }}
        />
      )}
    </Page>
  );
}
