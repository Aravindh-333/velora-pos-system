// Velora Menswear POS (Vellore Edition): Hold/Park bills, Alterations, 1-step Exchange,
// Notifications, System Status, Maintenance Access, Demo Data, and Backup Snapshot.
import { Router } from 'express';
import crypto from 'node:crypto';
import os from 'node:os';
import { route, ROLES, str, int, found, ean13 } from '../util.js';
import { checkPassword, fail, securityEvent, sha256 } from '../security.js';
import { mailReady } from '../mail.js';
import { moveStock } from './catalog.js';
import { pointsFor } from '../../../shared/pricing.js';

export const features = Router();
const STARTED_AT = Date.now();
const APP_VERSION = '2.5.0';

// ---------- Universal Retail Demo Data Seeder (Apparel, Women's, Cosmetics, Accessories) ----------
const DEMO_PRODUCTS = [
  { name: 'Classic Oxford Shirt', brand: 'Velora Studio', category: 'Apparel', size: 'L', color: 'White', cost: 65000, price: 129900, stock: 16 },
  { name: 'Silk Kurta Set', brand: 'Aura Ethnic', category: 'Women & Ethnic', size: 'M', color: 'Maroon', cost: 135000, price: 269900, stock: 10 },
  { name: 'Pleated Wide Trouser', brand: 'Velora Studio', category: 'Apparel', size: '32', color: 'Khaki', cost: 90000, price: 189900, stock: 14 },
  { name: 'Stretch Selvedge Jean', brand: 'Urban Loom', category: 'Apparel', size: '32', color: 'Indigo', cost: 110000, price: 229900, stock: 9 },
  { name: 'Velvet Matte Lipstick', brand: 'Luxe Glow', category: 'Cosmetics', size: '3.5g', color: 'Rose', cost: 28000, price: 59900, stock: 24 },
  { name: 'Hydra Vitamin C Serum', brand: 'Luxe Glow', category: 'Cosmetics', size: '30ml', color: 'Gold', cost: 52000, price: 119900, stock: 18 },
  { name: 'Amber Oud Perfume', brand: 'Velora Scents', category: 'Fragrance', size: '50ml', color: 'Amber', cost: 95000, price: 219900, stock: 12 },
  { name: 'Tailored Wool Blazer', brand: 'Velora Bespoke', category: 'Outerwear', size: '40', color: 'Charcoal', cost: 280000, price: 549900, stock: 5 },
  { name: 'Leather Crossbody Bag', brand: 'Velora Craft', category: 'Accessories', size: 'FREE', color: 'Black', cost: 85000, price: 179900, stock: 11 },
  { name: 'Cotton Crew T-Shirt', brand: 'Velora Basics', category: 'Apparel', size: 'M', color: 'Green', cost: 28000, price: 59900, stock: 20 },
];

export async function seedDemoData(q, shopId, userId) {
  let added = 0;
  for (const item of DEMO_PRODUCTS) {
    let product = await q.one('SELECT id FROM products WHERE active AND lower(name)=lower($1) AND lower(brand)=lower($2)', [
      item.name,
      item.brand,
    ]);
    product ??= await q.one('INSERT INTO products(shop_id,name,brand,category) VALUES($1,$2,$3,$4) RETURNING id', [
      shopId,
      item.name,
      item.brand,
      item.category,
    ]);
    const existing = await q.one(
      'SELECT id FROM variants WHERE product_id=$1 AND lower(size)=lower($2) AND lower(color)=lower($3) AND active',
      [product.id, item.size, item.color],
    );
    if (existing) continue;
    const barcode = ean13();
    const sku = `VL-${item.category.slice(0, 2).toUpperCase()}-${barcode.slice(-5)}`;
    const v = await q.one(
      'INSERT INTO variants(shop_id,product_id,size,color,sku,barcode,cost,price,low_stock) VALUES($1,$2,$3,$4,$5,$6,$7,$8,5) RETURNING id',
      [shopId, product.id, item.size, item.color, sku, barcode, item.cost, item.price],
    );
    await moveStock(q, shopId, v.id, 'opening', item.stock, 'Velora Demo Seed', userId);
    added++;
  }
  const staffCount = (await q.one('SELECT count(*)::int AS n FROM salesmen')).n;
  if (!staffCount) {
    await q("INSERT INTO salesmen(shop_id,code,name,phone,designation) VALUES($1,'SM001','Karthik R','9876543210','Senior Stylist')", [shopId]);
    await q("INSERT INTO salesmen(shop_id,code,name,phone,designation) VALUES($1,'SM002','Surya M','9876501234','Floor Associate')", [shopId]);
  }
  const giftCount = (await q.one('SELECT count(*)::int AS n FROM gifts')).n;
  if (!giftCount) {
    await q("INSERT INTO gifts(shop_id,name,points_cost,cost,stock) VALUES($1,'Premium Silk Pocket Square',50,15000,20)", [shopId]);
    await q("INSERT INTO gifts(shop_id,name,points_cost,cost,stock) VALUES($1,'Leather Card Wallet',100,40000,12)", [shopId]);
  }
  return added;
}

// ---------- Held / Parked Bills ----------
features.get(
  '/held-bills',
  route(ROLES.sell, ({ q }) =>
    q(
      `SELECT h.id, h.label, h.customer_id, h.salesman_id, h.discount, h.items, h.created_at,
              c.name AS customer_name, c.phone AS customer_phone, c.points AS customer_points,
              s.name AS salesman_name, u.full_name AS parked_by
       FROM held_bills h
       LEFT JOIN customers c ON c.id=h.customer_id
       LEFT JOIN salesmen s ON s.id=h.salesman_id
       LEFT JOIN users u ON u.id=h.user_id
       ORDER BY h.created_at DESC LIMIT 30`,
    ),
  ),
);

features.post(
  '/held-bills',
  route(ROLES.sell, async ({ q, body, shop, user, audit }) => {
    if (!Array.isArray(body.items) || !body.items.length) fail('Add at least one item before parking');
    const row = await q.one(
      `INSERT INTO held_bills(shop_id,user_id,label,customer_id,salesman_id,discount,items)
       VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        shop.id,
        user.id,
        str(body.label, 'Label', { optional: true, max: 60 }) || 'Parked bill',
        body.customerId ? int(body.customerId, 'Customer') : null,
        body.salesmanId ? int(body.salesmanId, 'Salesman') : null,
        int(body.discount ?? 0, 'Discount'),
        JSON.stringify(body.items.slice(0, 100)),
      ],
    );
    await audit('hold', 'bill', { id: row.id, label: row.label });
    return row;
  }),
);

features.delete(
  '/held-bills/:id',
  route(ROLES.sell, async ({ q, req }) => {
    await q('DELETE FROM held_bills WHERE id=$1', [int(req.params.id, 'Parked bill')]);
  }),
);

// ---------- Alterations / Tailoring Tracker ----------
const ALT_STATUSES = ['pending', 'in_progress', 'ready', 'delivered'];

features.get(
  '/alterations',
  route(ROLES.sell, ({ q, req }) => {
    const status = String(req.query.status || '');
    return q(
      `SELECT a.*, b.invoice_no FROM alterations a
       LEFT JOIN bills b ON b.id=a.bill_id
       WHERE ($1 = '' OR a.status = $1)
       ORDER BY CASE a.status WHEN 'ready' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'pending' THEN 2 ELSE 3 END,
                a.due_date ASC NULLS LAST, a.id DESC LIMIT 200`,
      [ALT_STATUSES.includes(status) ? status : ''],
    );
  }),
);

features.post(
  '/alterations',
  route(ROLES.sell, async ({ q, body, shop, audit }) => {
    const row = await q.one(
      `INSERT INTO alterations(shop_id,customer_id,customer_name,customer_phone,bill_id,garment,notes,measurements,tailor_name,charge,status,due_date)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending',$11) RETURNING *`,
      [
        shop.id,
        body.customer_id ? int(body.customer_id, 'Customer') : null,
        str(body.customer_name, 'Customer name', { max: 100 }),
        str(body.customer_phone, 'Mobile', { optional: true, max: 20 }),
        body.bill_id ? int(body.bill_id, 'Bill') : null,
        str(body.garment, 'Garment', { max: 120 }),
        str(body.notes, 'Alteration notes', { optional: true, max: 300 }),
        str(body.measurements, 'Measurements', { optional: true, max: 200 }),
        str(body.tailor_name, 'Tailor name', { optional: true, max: 80 }),
        int(body.charge ?? 0, 'Charge'),
        body.due_date && /^\d{4}-\d{2}-\d{2}$/.test(body.due_date) ? body.due_date : null,
      ],
    );
    await audit('create', 'alteration', { id: row.id, garment: row.garment });
    return row;
  }),
);

features.patch(
  '/alterations/:id',
  route(ROLES.sell, async ({ q, req, body, audit }) => {
    const id = int(req.params.id, 'Alteration');
    const cur = found(await q.one('SELECT * FROM alterations WHERE id=$1', [id]), 'Alteration');
    const status = ALT_STATUSES.includes(body.status) ? body.status : cur.status;
    const row = await q.one(
      `UPDATE alterations SET status=$2, tailor_name=$3, notes=$4, measurements=$5, charge=$6, due_date=$7, updated_at=now()
       WHERE id=$1 RETURNING *`,
      [
        id,
        status,
        body.tailor_name !== undefined ? str(body.tailor_name, 'Tailor', { optional: true, max: 80 }) : cur.tailor_name,
        body.notes !== undefined ? str(body.notes, 'Notes', { optional: true, max: 300 }) : cur.notes,
        body.measurements !== undefined ? str(body.measurements, 'Measurements', { optional: true, max: 200 }) : cur.measurements,
        body.charge !== undefined ? int(body.charge, 'Charge') : cur.charge,
        body.due_date !== undefined ? (body.due_date && /^\d{4}-\d{2}-\d{2}$/.test(body.due_date) ? body.due_date : null) : cur.due_date,
      ],
    );
    await audit('update', 'alteration', { id, status });
    return row;
  }),
);

features.delete(
  '/alterations/:id',
  route(ROLES.manage, async ({ q, req, audit }) => {
    const id = int(req.params.id, 'Alteration');
    await q('DELETE FROM alterations WHERE id=$1', [id]);
    await audit('delete', 'alteration', { id });
  }),
);

// ---------- 1-Step Exchange (returns items to stock & issues credit for New Bill) ----------
features.post(
  '/bills/:id/exchange',
  route(ROLES.manage, async ({ q, req, body, shop, settings: s, user, audit }) => {
    const bill = found(await q.one('SELECT * FROM bills WHERE id=$1 FOR UPDATE', [int(req.params.id, 'Bill')]), 'Bill');
    const reason = str(body.reason, 'Exchange reason', { optional: true, max: 200 }) || 'Size/colour exchange';
    const items = await q('SELECT * FROM bill_items WHERE bill_id=$1', [bill.id]);
    let credit = 0,
      tax = 0,
      cost = 0,
      count = 0;
    for (const r of body.items || []) {
      const qty = int(r.qty ?? 0, 'Exchange quantity');
      if (!qty) continue;
      const it = found(
        items.find((i) => i.id === Number(r.id)),
        'Bill item',
      );
      if (qty > it.qty - it.returned_qty) fail(`Only ${it.qty - it.returned_qty} of ${it.name} can be exchanged`);
      const share = (amount) => Math.round((amount * (it.returned_qty + qty)) / it.qty) - Math.round((amount * it.returned_qty) / it.qty);
      credit += share(it.total);
      tax += share(it.tax);
      count += qty;
      it.returned_qty += qty;
      await q('UPDATE bill_items SET returned_qty=$2 WHERE id=$1', [it.id, it.returned_qty]);
      if (r.restock !== false) {
        await moveStock(q, shop.id, it.variant_id, 'exchange_in', qty, `Exchange ${bill.invoice_no}: ${reason}`, user.id, true);
        cost += it.cost * qty;
      }
    }
    if (!count) fail('Select at least one item to exchange');
    const full = items.every((i) => i.returned_qty === i.qty);
    credit = full ? bill.total - bill.refunded : Math.min(credit, bill.total - bill.refunded);
    await q('INSERT INTO returns(shop_id,bill_id,refund,tax,cost_restocked,method,reason,user_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8)', [
      shop.id,
      bill.id,
      credit,
      tax,
      cost,
      'exchange',
      `Exchange: ${reason}`,
      user.id,
    ]);
    const { tax: taxBack } = await q.one('SELECT COALESCE(sum(tax),0) AS tax FROM returns WHERE bill_id=$1', [bill.id]);
    const left = bill.total - bill.refunded - credit - (bill.loyalty_base_ex_tax ? bill.tax - taxBack : 0);
    const points = bill.customer_id ? pointsFor(left, bill.loyalty_step, bill.loyalty_per) : 0;
    const salesmanPoints = bill.salesman_id ? pointsFor(left, bill.incentive_step, bill.incentive_per) : 0;
    await q('UPDATE bills SET refunded = refunded + $2, points=$3, salesman_points=$4, status=$5 WHERE id=$1', [
      bill.id,
      credit,
      points,
      salesmanPoints,
      full ? 'returned' : 'part returned',
    ]);
    let customer = null;
    if (bill.customer_id) {
      customer = await q.one('SELECT id, name, phone, points FROM customers WHERE id=$1', [bill.customer_id]);
    }
    await audit('exchange', 'bill', { invoice: bill.invoice_no, credit, reason });
    return { invoice: bill.invoice_no, credit, customer, salesmanId: bill.salesman_id };
  }),
);

// ---------- Live Notifications ----------
features.get(
  '/notifications',
  route(ROLES.all, async ({ q }) => {
    const lowStock = await q(
      `SELECT p.name, v.size, v.color, v.stock FROM variants v JOIN products p ON p.id=v.product_id
       WHERE v.active AND p.active AND v.stock <= v.low_stock ORDER BY v.stock ASC LIMIT 8`,
    );
    const dueAlterations = await q(
      `SELECT id, customer_name, garment, status, due_date FROM alterations
       WHERE status IN ('pending','in_progress','ready') AND (status='ready' OR due_date <= current_date + 1)
       ORDER BY due_date ASC NULLS LAST LIMIT 6`,
    );
    const heldCount = (await q.one('SELECT count(*)::int AS n FROM held_bills')).n;
    const items = [
      ...dueAlterations.map((a) => ({
        kind: 'alteration',
        title: `${a.garment} — ${a.customer_name}`,
        sub: a.status === 'ready' ? 'Ready for pickup' : `Due ${a.due_date || 'soon'}`,
        href: '#/alterations',
      })),
      ...lowStock.map((s) => ({
        kind: 'stock',
        title: `${s.name} (${s.size} ${s.color})`,
        sub: s.stock <= 0 ? 'Out of stock' : `Only ${s.stock} left`,
        href: '#/stock',
      })),
    ];
    return { count: items.length, heldCount, items };
  }),
);

// ---------- System Status, Logs, Maintenance Access, Demo Data, Backup ----------
features.get(
  '/system/status',
  route(ROLES.manage, async ({ q, shop }) => {
    const counts = await q.one(
      `SELECT
        (SELECT count(*)::int FROM products WHERE active) AS products,
        (SELECT count(*)::int FROM variants WHERE active) AS variants,
        (SELECT count(*)::int FROM customers) AS customers,
        (SELECT count(*)::int FROM bills) AS bills,
        (SELECT count(*)::int FROM alterations WHERE status <> 'delivered') AS open_alterations,
        (SELECT count(*)::int FROM held_bills) AS held_bills`,
    );
    const mem = process.memoryUsage();
    return {
      appName: 'Velora POS',
      edition: 'Cloud & Desktop Suite',
      version: APP_VERSION,
      os: `${os.type()} ${os.release()}`,
      platform: process.platform,
      nodeVersion: process.version,
      uptimeSeconds: Math.floor((Date.now() - STARTED_AT) / 1000),
      memoryMb: Math.round(mem.rss / 1048576),
      mailReady: mailReady(),
      waConnected: Boolean(shop.wa_token_enc),
      dbStatus: 'connected',
      counts,
    };
  }),
);

features.get(
  '/system/logs',
  route(ROLES.owner, ({ q }) =>
    q(
      `SELECT a.id, a.at, a.action, a.entity, a.details, u.full_name AS actor
       FROM audit_logs a LEFT JOIN users u ON u.id=a.user_id
       ORDER BY a.id DESC LIMIT 120`,
    ),
  ),
);

features.get(
  '/system/maintenance',
  route(ROLES.owner, async ({ q }) => {
    const row = await q.one(
      'SELECT technician_email, approval_until, updated_at FROM maintenance_credentials LIMIT 1',
    );
    return {
      active: Boolean(row),
      technicianEmail: row?.technician_email || '',
      approvalUntil: row?.approval_until || null,
      updatedAt: row?.updated_at || null,
    };
  }),
);

features.post(
  '/system/maintenance',
  route(ROLES.owner, async ({ q, req, body, shop, user, audit }) => {
    const ownerRow = await q.one('SELECT password_hash FROM users WHERE id=$1', [user.id]);
    if (!(await checkPassword(String(body.ownerPassword || ''), ownerRow?.password_hash || ''))) {
      fail('Owner password is wrong', 403);
    }
    const mode = body.action || 'issue';
    const minutes = Math.min(60, Math.max(0, Number(body.minutes ?? 15)));
    if (mode === 'approve') {
      await q('UPDATE maintenance_credentials SET approval_until = $2, updated_at=now() WHERE shop_id=$1', [
        shop.id,
        minutes ? new Date(Date.now() + minutes * 60e3) : null,
      ]);
      await audit('maintenance_approval', 'system', { minutes });
      return { ok: true };
    }
    const techEmail = str(body.technicianEmail, 'Technician email', { max: 120 }).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(techEmail)) fail('Enter a valid technician email');
    const token = `VLR-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    await q(
      `INSERT INTO maintenance_credentials(shop_id,technician_email,credential_hash,approval_until,created_by,updated_at)
       VALUES($1,$2,$3,$4,$5,now())
       ON CONFLICT (shop_id) DO UPDATE SET technician_email=$2, credential_hash=$3, approval_until=$4, created_by=$5, updated_at=now()`,
      [shop.id, techEmail, sha256(token), minutes ? new Date(Date.now() + minutes * 60e3) : null, user.id],
    );
    await audit('maintenance_issue', 'system', { technicianEmail: techEmail, minutes });
    await securityEvent(req, 'maintenance_credential_issued', { shopId: shop.id, loginId: user.login_id, severity: 'warn' });
    return { token, technicianEmail: techEmail, minutes };
  }),
);

features.delete(
  '/system/maintenance',
  route(ROLES.owner, async ({ q, req, shop, user, audit }) => {
    await q('DELETE FROM maintenance_credentials WHERE shop_id=$1', [shop.id]);
    await audit('maintenance_revoke', 'system', {});
    await securityEvent(req, 'maintenance_credential_revoked', { shopId: shop.id, loginId: user.login_id });
    return { ok: true };
  }),
);

features.post(
  '/system/demo-data',
  route(ROLES.owner, async ({ q, shop, user, audit }) => {
    const added = await seedDemoData(q, shop.id, user.id);
    await audit('seed', 'demo_data', { added });
    return { added };
  }),
);

features.get(
  '/system/backup',
  route(ROLES.owner, async ({ q, shop }) => {
    const products = await q('SELECT * FROM products WHERE active ORDER BY id');
    const variants = await q('SELECT * FROM variants WHERE active ORDER BY id');
    const customers = await q('SELECT * FROM customers ORDER BY id');
    const salesmen = await q('SELECT * FROM salesmen ORDER BY id');
    const gifts = await q('SELECT * FROM gifts ORDER BY id');
    const alterations = await q('SELECT * FROM alterations ORDER BY id');
    return {
      exportedAt: new Date().toISOString(),
      app: 'Velora POS',
      version: APP_VERSION,
      shop: { code: shop.code, name: shop.name, address: shop.address, phone: shop.phone, gstin: shop.gstin },
      products,
      variants,
      customers,
      salesmen,
      gifts,
      alterations,
    };
  }),
);
