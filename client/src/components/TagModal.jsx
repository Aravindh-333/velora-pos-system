import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, RotateCw } from 'lucide-react';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import { Modal } from './ui.jsx';

function HangTag({ title, sub, code }) {
  const barcode = useRef(null);
  const [qr, setQr] = useState('');
  useEffect(() => {
    JsBarcode(barcode.current, code, { format: 'CODE128', height: 40, width: 1.5, fontSize: 12, margin: 4 });
    QRCode.toDataURL(code, { margin: 0, width: 120 }).then(setQr);
  }, [code]);
  return (
    <div className="hangtag">
      <b>{title}</b>
      <span>{sub}</span>
      <div>
        <svg ref={barcode} />
        {qr && <img src={qr} alt="QR code" />}
      </div>
    </div>
  );
}

function FlipLoyaltyCard({ title, sub, code, shopName = 'Velora POS', points }) {
  const [flipped, setFlipped] = useState(false);
  const barcode = useRef(null);
  const [qr, setQr] = useState('');
  useEffect(() => {
    JsBarcode(barcode.current, code, { format: 'CODE128', height: 38, width: 1.4, fontSize: 11, margin: 4 });
    QRCode.toDataURL(code, { margin: 0, width: 110 }).then(setQr);
  }, [code]);

  return (
    <div className="flip-scene" onClick={() => setFlipped((v) => !v)} role="button" tabIndex={0} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setFlipped((v) => !v)}>
      <div className={`flip-card${flipped ? ' flipped' : ''}`}>
        <div className="flip-face flip-front">
          <div className="row between">
            <span className="flip-chip">VELORA PRIVILEGE</span>
            <RotateCw size={15} />
          </div>
          <div className="flip-brand">{shopName}</div>
          <div className="flip-holder">
            <b>{title}</b>
            <small>{sub}</small>
          </div>
          <div className="row between flip-foot">
            <span>{points !== undefined ? `${points} pts` : 'MEMBER'}</span>
            <span>Tap to flip →</span>
          </div>
        </div>
        <div className="flip-face flip-back">
          <b>{title}</b>
          <div className="flip-codes">
            <svg ref={barcode} />
            {qr && <img src={qr} alt="QR code" />}
          </div>
          <small>Scan at counter · Tap to flip back</small>
        </div>
      </div>
    </div>
  );
}

export default function TagModal({ title, sub, code, flipCard, shopName, points, onClose }) {
  const [copies, setCopies] = useState(1);
  const list = Array.from({ length: Math.min(200, Math.max(1, copies)) });
  return (
    <Modal title={flipCard ? '3D Loyalty Card' : 'Print tags'} onClose={onClose}>
      {flipCard ? (
        <FlipLoyaltyCard title={title} sub={sub} code={code} shopName={shopName} points={points} />
      ) : (
        <HangTag title={title} sub={sub} code={code} />
      )}
      {createPortal(
        <div className="print-only tag-sheet">
          {list.map((_, i) => (
            <HangTag key={i} title={title} sub={sub} code={code} />
          ))}
        </div>,
        document.body,
      )}
      <div className="row end">
        <label className="inline">
          Copies
          <input type="number" min="1" max="200" value={copies} onChange={(e) => setCopies(Number(e.target.value))} />
        </label>
        <button className="primary" onClick={() => window.print()}>
          <Printer size={17} /> Print
        </button>
      </div>
    </Modal>
  );
}
