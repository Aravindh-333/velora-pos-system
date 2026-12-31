import { useMemo, useRef, useState } from 'react';
import { Banknote, Camera, CreditCard, Minus, PauseCircle, PlayCircle, Plus, ScanBarcode, Shirt, Smartphone, Split, Trash2, UserPlus, X } from 'lucide-react';
import { useEffect } from 'react';
import { computeBill, pointsFor } from '../../../../shared/pricing.js';
import { api, post, remove } from '../../lib/api.js';
import { fromPaise, rupees, toPaise } from '../../lib/format.js';
import { useData, useScanner } from '../../lib/hooks.js';
import { run, toast } from '../../lib/toast.js';
import { Chips, FormModal, Modal, SearchBox } from '../../components/ui.jsx';
import CameraScanner from '../../components/CameraScanner.jsx';
import ReceiptModal from '../../components/Receipt.jsx';
import CustomerFinder from './CustomerFinder.jsx';
import { customerFields } from './customerFields.js';
import { swatch } from './garment.js';

const METHODS = [
  ['cash', 'Cash', Banknote],
  ['upi', 'UPI', Smartphone],
  ['card', 'Card', CreditCard],
];
const newRequestKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
const beep = () => {
  try {
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    tone.frequency.value = 880;
    tone.connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.07);
    tone.onended = () => audio.close();
  } catch {
    /* no sound on this device */
  }
};

export default function NewBill({ me }) {
  const settings = me.shop.settings;
  const [products, reloadProducts] = useData('/variants');
  const [staff] = useData('/salesmen');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [code, setCode] = useState('');
  const [items, setItems] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [salesman, setSalesman] = useState(null);
  const [discount, setDiscount] = useState('');
  const [method, setMethod] = useState('cash');
  const [split, setSplit] = useState(null);
  const [requestKey, setRequestKey] = useState(newRequestKey);
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(false);
  const [adding, setAdding] = useState(false);
  const [done, setDone] = useState(null);
  const [heldBills, reloadHeld] = useData('/held-bills');
  const [showHeld, setShowHeld] = useState(false);
  const [exchangeNote, setExchangeNote] = useState(null);
  const cart = useRef(null);
  const scanRef = useRef(null);

  // Pick up 1-step exchange credit passed from Bills & Returns (no duplicate imports needed)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('velora.exchange');
      if (!raw) return;
      sessionStorage.removeItem('velora.exchange');
      const ex = JSON.parse(raw);
      if (ex?.credit) {
        setDiscount(String(fromPaise(ex.credit)));
        setExchangeNote(`Exchange credit ${rupees(ex.credit)} from ${ex.invoice}`);
        if (ex.customer) setCustomer(ex.customer);
        if (ex.salesmanId) {
          const foundStaff = staff.find((s) => s.id === ex.salesmanId);
          if (foundStaff) setSalesman(foundStaff);
        }
        toast(`Exchange credit ${rupees(ex.credit)} applied`);
      }
    } catch {
      /* ignore */
    }
  }, [staff]);

  // A changed bill gets a new key, so only an exact retry is treated as the same bill.
  const changed = () => {
    setRequestKey(newRequestKey());
    setSplit(null);
  };
  const addItem = (product) => {
    changed();
    setItems((list) =>
      list.some((i) => i.id === product.id)
        ? list.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i))
        : [...list, { ...product, qty: 1, discount: '' }],
    );
  };
  const updateItem = (id, patch) => {
    changed();
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  };

  const scan = async (value) => {
    const text = value.trim();
    if (!text || done) return;
    setCode('');
    await run(async () => {
      const result = await api('/scan/' + encodeURIComponent(text));
      beep();
      if (result.type === 'item') addItem(result.item);
      if (result.type === 'customer') {
        changed();
        setCustomer(result.customer);
      }
      if (result.type === 'salesman') {
        changed();
        setSalesman(result.salesman);
        toast(`Salesman: ${result.salesman.name}`);
      }
    });
  };
  useScanner(scan);

  const bill = useMemo(
    () =>
      computeBill(
        items.map((i) => ({ price: i.price, qty: i.qty, taxRate: i.tax_rate, discount: Math.min(toPaise(i.discount), i.price * i.qty) })),
        toPaise(discount),
        { inclusive: settings.taxInclusive },
      ),
    [items, discount, settings.taxInclusive],
  );
  const pointsBase = settings.excludeTaxFromPoints ? bill.total - bill.tax : bill.total;
  const payments = split ? METHODS.map(([id]) => ({ method: id, amount: toPaise(split[id]) })) : [{ method, amount: bill.total }];
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);

  const pieces = items.reduce((sum, i) => sum + i.qty, 0);

  const reset = () => {
    setItems([]);
    setCustomer(null);
    setSalesman(null);
    setDiscount('');
    setSplit(null);
    setMethod('cash');
    setExchangeNote(null);
    setRequestKey(newRequestKey());
  };

  const holdBill = async () => {
    if (!items.length) return;
    const label = customer ? customer.name : `${items.length} item(s) · ${rupees(bill.total)}`;
    if (
      await run(
        () =>
          post('/held-bills', {
            label,
            customerId: customer?.id,
            salesmanId: salesman?.id,
            discount: toPaise(discount),
            items,
          }),
        'Bill parked',
      )
    ) {
      reset();
      reloadHeld();
    }
  };

  const resumeHeld = async (h) => {
    setItems(Array.isArray(h.items) ? h.items : []);
    setDiscount(h.discount ? String(fromPaise(h.discount)) : '');
    setCustomer(
      h.customer_id
        ? { id: h.customer_id, name: h.customer_name, phone: h.customer_phone, points: h.customer_points || 0 }
        : null,
    );
    setSalesman(h.salesman_id ? staff.find((s) => s.id === h.salesman_id) || null : null);
    setShowHeld(false);
    changed();
    await remove(`/held-bills/${h.id}`).catch(() => {});
    reloadHeld();
    toast('Parked bill resumed');
  };

  const discardHeld = async (id) => {
    if (await run(() => remove(`/held-bills/${id}`), 'Parked bill discarded')) reloadHeld();
  };

  // Keyboard shortcuts: F2 Hold, F4 Focus Scan
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F2' && items.length) {
        e.preventDefault();
        holdBill();
      }
      if (e.key === 'F4') {
        e.preventDefault();
        scanRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const pay = async () => {
    setBusy(true);
    await run(async () => {
      const saved = await post('/bills', {
        requestKey,
        customerId: customer?.id,
        salesmanId: salesman?.id,
        billDiscount: toPaise(discount),
        items: items.map((i) => ({ variantId: i.id, qty: i.qty, discount: toPaise(i.discount) })),
        payments,
      });
      setDone(saved);
      reset();
      reloadProducts();
    }, 'Bill saved');
    setBusy(false);
  };

  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))];
  const needle = search.trim().toLowerCase();
  const shown = products.filter(
    (p) =>
      (!category || p.category === category) &&
      (!needle || `${p.name} ${p.brand} ${p.sku} ${p.barcode} ${p.color} ${p.size}`.toLowerCase().includes(needle)),
  );

  return (
    <section className="page billing">
      <div className="catalog">
        <form
          className="scanbar"
          onSubmit={(e) => {
            e.preventDefault();
            scan(code);
          }}
        >
          <ScanBarcode size={26} aria-hidden="true" />
          <input
            ref={scanRef}
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Scan a product, staff or customer barcode"
            aria-label="Barcode"
          />
          <button className="gold">Add</button>
          <button type="button" onClick={() => setCamera(true)}>
            <Camera size={17} /> Camera
          </button>
          {heldBills.length > 0 && (
            <button type="button" className="gold" onClick={() => setShowHeld(true)}>
              <PlayCircle size={17} /> Parked ({heldBills.length})
            </button>
          )}
        </form>
        <div className="shortcut-bar">
          <span><kbd>F2</kbd> Park bill</span>
          <span><kbd>F4</kbd> Scan barcode</span>
          <span><kbd>Ctrl K</kbd> Search anything</span>
        </div>
        <div className="row between">
          <Chips label="Category" value={category} onChange={setCategory} options={[['', 'All'], ...categories.map((c) => [c, c])]} />
          <SearchBox value={search} onChange={setSearch} placeholder="Search products" />
        </div>
        <div className="product-grid">
          {shown.slice(0, 60).map((p) => (
            <button key={p.id} className="product-tile" onClick={() => addItem(p)} style={{ '--swatch': swatch(p.color) }}>
              <span className="garment">
                <Shirt size={34} aria-hidden="true" />
              </span>
              <b>{p.name}</b>
              <small>
                {p.size} {p.color}
              </small>
              <span className="price">{rupees(p.price)}</span>
              <em className={p.stock <= p.low_stock ? 'low' : ''}>{p.stock} left</em>
            </button>
          ))}
        </div>
        {!shown.length && <p className="empty">No products match. Add them in Products.</p>}
        {shown.length > 60 && <p className="empty">Showing 60 of {shown.length}. Search to narrow the list.</p>}
      </div>

      <aside className="cart" ref={cart}>
        <header>
          <div>
            <h2>Current bill</h2>
            <small>Cashier: {me.user.name}</small>
          </div>
          {items.length > 0 && (
            <button type="button" onClick={holdBill} title="Park bill (F2)">
              <PauseCircle size={15} /> Hold
            </button>
          )}
        </header>
        {exchangeNote && (
          <div className="notice row between">
            <small><b>{exchangeNote}</b></small>
            <button type="button" className="icon" onClick={() => setExchangeNote(null)} aria-label="Clear notice">
              <X size={14} />
            </button>
          </div>
        )}

        {customer ? (
          <div className="chosen">
            <div>
              <b>{customer.name}</b>
              <small>
                {customer.phone}, {customer.points} points (+{pointsFor(pointsBase, settings.loyaltyStep, settings.loyaltyPer)})
              </small>
            </div>
            <button
              className="icon"
              onClick={() => {
                changed();
                setCustomer(null);
              }}
              aria-label="Remove customer"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <div className="row nowrap top">
            <CustomerFinder
              onPick={(c) => {
                changed();
                setCustomer(c);
              }}
            />
            <button type="button" onClick={() => setAdding(true)}>
              <UserPlus size={16} /> New
            </button>
          </div>
        )}
        <label className="inline spread">
          Salesman
          <select
            value={salesman?.id || ''}
            onChange={(e) => {
              changed();
              setSalesman(staff.find((s) => s.id === Number(e.target.value)) || null);
            }}
          >
            <option value="">None</option>
            {staff
              .filter((s) => s.active && s.sells)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} {s.name}
                </option>
              ))}
          </select>
        </label>
        {salesman && <small>Earns {pointsFor(pointsBase, settings.incentiveStep, settings.incentivePer)} incentive point(s)</small>}

        <ul className="cart-lines">
          {items.map((item, n) => (
            <li key={item.id}>
              <div className="cart-name">
                <b>{item.name}</b>
                <small>
                  {item.size} {item.color}, {rupees(item.price)}, GST {bill.lines[n].rate}%
                </small>
              </div>
              <button
                className="icon"
                onClick={() => {
                  changed();
                  setItems(items.filter((x) => x.id !== item.id));
                }}
                aria-label={`Remove ${item.name}`}
              >
                <X size={15} />
              </button>
              <div className="stepper">
                <button onClick={() => updateItem(item.id, { qty: Math.max(1, item.qty - 1) })} aria-label="One less">
                  <Minus size={14} />
                </button>
                <b>{item.qty}</b>
                <button onClick={() => updateItem(item.id, { qty: item.qty + 1 })} aria-label="One more">
                  <Plus size={14} />
                </button>
              </div>
              <input
                type="number"
                min="0"
                value={item.discount}
                placeholder="Discount ₹"
                aria-label={`Discount on ${item.name}`}
                onChange={(e) => updateItem(item.id, { discount: e.target.value })}
              />
              <strong>{rupees(bill.lines[n].total)}</strong>
            </li>
          ))}
          {!items.length && <li className="empty">Scan a tag or tap a product</li>}
        </ul>

        <label className="inline spread">
          Bill discount ₹
          <input
            type="number"
            min="0"
            value={discount}
            onChange={(e) => {
              changed();
              setDiscount(e.target.value);
            }}
          />
        </label>
        <dl className="sums">
          {[
            ['Subtotal', rupees(bill.gross)],
            bill.discount && ['Discounts', `− ${rupees(bill.discount)}`],
            [settings.taxInclusive ? 'GST (included)' : 'GST', rupees(bill.tax)],
            bill.roundOff && ['Round off', rupees(bill.roundOff)],
          ]
            .filter(Boolean)
            .map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
        <div className="total">
          <span>Total</span>
          <strong key={bill.total}>{rupees(bill.total)}</strong>
        </div>

        <div className="pay-methods" role="group" aria-label="Payment method">
          {METHODS.map(([id, label, Icon]) => (
            <button
              key={id}
              className={!split && method === id ? 'on' : ''}
              onClick={() => {
                setSplit(null);
                setMethod(id);
              }}
            >
              <Icon size={18} /> {label}
            </button>
          ))}
          <button className={split ? 'on' : ''} onClick={() => setSplit({ cash: '', upi: '', card: '' })}>
            <Split size={18} /> Split
          </button>
        </div>
        {split && (
          <>
            {METHODS.map(([id, label]) => (
              <label key={id} className="inline spread">
                {label} ₹
                <input type="number" min="0" step="0.01" value={split[id]} onChange={(e) => setSplit({ ...split, [id]: e.target.value })} />
              </label>
            ))}
            <small className={paid === bill.total ? '' : 'warn-text'}>Remaining {rupees(bill.total - paid)}</small>
          </>
        )}
        <button className="primary big" disabled={busy || !items.length || paid !== bill.total} onClick={pay}>
          {busy ? 'Saving…' : `Collect ${rupees(bill.total)}`}
        </button>
      </aside>

      {items.length > 0 && (
        <button type="button" className="primary cart-jump" onClick={() => cart.current.scrollIntoView({ behavior: 'smooth' })}>
          <span>
            {pieces} {pieces === 1 ? 'piece' : 'pieces'}, {rupees(bill.total)}
          </span>
          <span>Go to payment</span>
        </button>
      )}

      {camera && <CameraScanner onScan={scan} onClose={() => setCamera(false)} />}
      {adding && (
        <FormModal
          title="New customer"
          fields={customerFields}
          onClose={() => setAdding(false)}
          onSubmit={async (values) => {
            setCustomer(await post('/customers', values));
            changed();
          }}
        />
      )}
      {done && <ReceiptModal shop={me.shop} bill={done} onClose={() => setDone(null)} />}
      {showHeld && (
        <Modal title="Parked bills" onClose={() => setShowHeld(false)}>
          <div className="held-list">
            {heldBills.map((h) => (
              <div key={h.id} className="held-item">
                <div>
                  <b>{h.label}</b>
                  <small>
                    {Array.isArray(h.items) ? h.items.length : 0} item(s) · by {h.parked_by}
                  </small>
                </div>
                <div className="row nowrap">
                  <button type="button" className="primary" onClick={() => resumeHeld(h)}>
                    <PlayCircle size={15} /> Resume
                  </button>
                  <button type="button" className="icon danger" onClick={() => discardHeld(h.id)} aria-label="Discard">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
            {!heldBills.length && <p className="empty">No parked bills.</p>}
          </div>
        </Modal>
      )}
    </section>
  );
}
