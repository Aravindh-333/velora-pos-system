import { useState } from 'react';
import { post } from '../../lib/api.js';
import { run } from '../../lib/toast.js';
import { Modal } from '../../components/ui.jsx';

export default function ReturnModal({ bill, mode = 'return', onClose, onDone }) {
  const isExchange = mode === 'exchange';
  const [qty, setQty] = useState({});
  const [restock, setRestock] = useState({});
  const [reason, setReason] = useState(isExchange ? 'Size/colour exchange' : '');
  const [method, setMethod] = useState('cash');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const items = bill.items.map((i) => ({ id: i.id, qty: Number(qty[i.id] || 0), restock: restock[i.id] !== false }));
    if (isExchange) {
      const out = await run(() => post(`/bills/${bill.id}/exchange`, { reason, items }), 'Exchange credit ready');
      setBusy(false);
      if (out) {
        try {
          sessionStorage.setItem('velora.exchange', JSON.stringify(out));
        } catch {
          /* ignore */
        }
        onDone();
        onClose();
        window.location.hash = '#/new-bill';
      }
      return;
    }
    const ok = await run(() => post(`/bills/${bill.id}/return`, { reason, method, items }), 'Return saved');
    setBusy(false);
    if (ok) {
      onDone();
      onClose();
    }
  };

  return (
    <Modal title={isExchange ? `Exchange from ${bill.invoice_no}` : `Return from ${bill.invoice_no}`} onClose={onClose}>
      <form onSubmit={submit}>
        {bill.items.map((item) => (
          <div key={item.id} className="line return-line">
            <span>
              {item.name} {item.size} {item.color}
              <br />
              <small>{item.qty - item.returned_qty} can be returned</small>
            </span>
            <span className="row nowrap">
              <input
                className="mini"
                type="number"
                min="0"
                max={item.qty - item.returned_qty}
                value={qty[item.id] || ''}
                onChange={(e) => setQty({ ...qty, [item.id]: e.target.value })}
                aria-label="Return quantity"
              />
              <label className="check">
                <input
                  type="checkbox"
                  checked={restock[item.id] !== false}
                  onChange={(e) => setRestock({ ...restock, [item.id]: e.target.checked })}
                />{' '}
                Back to stock
              </label>
            </span>
          </div>
        ))}
        <label>
          Reason
          <input required value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        {!isExchange && (
          <label>
            Refund by
            <select value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
            </select>
          </label>
        )}
        <button className="primary big" disabled={busy}>
          {isExchange ? 'Apply exchange credit in New Bill' : 'Confirm return'}
        </button>
      </form>
    </Modal>
  );
}
