import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { rupees } from '../../lib/format.js';
import { useData } from '../../lib/hooks.js';
import { Badge, Chips, Page, SearchBox, Tilt } from '../../components/ui.jsx';
import { swatch } from '../sell/garment.js';

export default function CatalogDisplay({ me }) {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('');
  const [items] = useData('/variants?search=' + encodeURIComponent(search));
  const categories = [...new Set(items.map((i) => i.category).filter(Boolean))];
  const shown = items.filter((i) => !cat || i.category === cat);

  return (
    <Page
      title={`${me.shop.name} — Digital Catalog`}
      subtitle="Customer kiosk & showroom display — browse products, shades, sizes, and live prices"
      actions={<SearchBox value={search} onChange={setSearch} placeholder="Search catalog…" />}
    >
      <Chips
        label="Category"
        value={cat}
        onChange={setCat}
        options={[['', 'All'], ...categories.map((c) => [c, c])]}
      />
      <div className="catalog-showcase">
        {shown.slice(0, 80).map((p) => (
          <Tilt key={p.id} className="panel kiosk-card" style={{ '--swatch': swatch(p.color) }}>
            <div className="kiosk-swatch">
              <Sparkles size={26} />
              <span>{p.category || 'Collection'}</span>
            </div>
            <h3>{p.name}</h3>
            <small>
              {[p.brand, p.size, p.color].filter(Boolean).join(' · ') || 'Standard'}
            </small>
            <div className="row between" style={{ marginTop: 'auto' }}>
              <strong className="big-number">{rupees(p.price)}</strong>
              <Badge tone={p.stock > 0 ? 'good' : 'bad'}>{p.stock > 0 ? 'In Stock' : 'Sold Out'}</Badge>
            </div>
          </Tilt>
        ))}
      </div>
      {!shown.length && <p className="empty">No items match your search.</p>}
    </Page>
  );
}
