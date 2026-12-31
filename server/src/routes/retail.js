// Velora POS: Universal Retail API Routes
// Branches/Outlets, Suppliers, Purchases, Categories, Units, Variations, Price Settings,
// Expiry Tracking, Customer Categories, and Feature Flags.
import { Router } from 'express';
import { route, ROLES, str, int, found } from '../util.js';
import { fail } from '../security.js';
import { moveStock } from './catalog.js';

export const retail = Router();

// ---------- Branches / Outlets ----------
retail.get(
  '/branches',
  route(ROLES.all, ({ q }) => q('SELECT * FROM branches ORDER BY is_main DESC, id ASC')),
);
retail.post(
  '/branches',
  route(ROLES.owner, async ({ q, body, shop, audit }) => {
    const code = str(body.code, 'Branch code', { max: 20 }).toUpperCase();
    const row = await q
      .one(
        `INSERT INTO branches(shop_id,code,name,address,city,phone,gstin,manager_name,is_main,active)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
        [
          shop.id,
          code,
          str(body.name, 'Branch name', { max: 100 }),
          str(body.address, 'Address', { optional: true, max: 240 }),
          str(body.city, 'City', { optional: true, max: 80 }),
          str(body.phone, 'Phone', { optional: true, max: 30 }),
          str(body.gstin, 'GSTIN', { optional: true, max: 20 }).toUpperCase(),
          str(body.manager_name, 'Manager name', { optional: true, max: 80 }),
          Boolean(body.is_main),
          body.active !== false,
        ],
      )
      .catch((e) => {
        if (e.code === '23505') fail('Branch code already exists', 409);
        throw e;
      });
    await audit('create', 'branch', { code, name: row.name });
    return row;
  }),
);
retail.put(
  '/branches/:id',
  route(ROLES.owner, async ({ q, req, body, audit }) => {
    const id = int(req.params.id, 'Branch');
    found(
      await q.one(
        `UPDATE branches SET name=$2,address=$3,city=$4,phone=$5,gstin=$6,manager_name=$7,is_main=$8,active=$9 WHERE id=$1 RETURNING id`,
        [
          id,
          str(body.name, 'Branch name', { max: 100 }),
          str(body.address, 'Address', { optional: true, max: 240 }),
          str(body.city, 'City', { optional: true, max: 80 }),
          str(body.phone, 'Phone', { optional: true, max: 30 }),
          str(body.gstin, 'GSTIN', { optional: true, max: 20 }).toUpperCase(),
          str(body.manager_name, 'Manager name', { optional: true, max: 80 }),
          Boolean(body.is_main),
          body.active !== false,
        ],
      ),
      'Branch',
    );
    await audit('update', 'branch', { id });
  }),
);
retail.delete(
  '/branches/:id',
  route(ROLES.owner, async ({ q, req, audit }) => {
    const id = int(req.params.id, 'Branch');
    await q('DELETE FROM branches WHERE id=$1', [id]);
    await audit('delete', 'branch', { id });
  }),
);

// ---------- Suppliers ----------
retail.get(
  '/suppliers',
  route(ROLES.stock, ({ q, req }) =>
    q(
      `SELECT s.*, count(p.id)::int AS purchase_count, COALESCE(sum(p.total),0) AS total_purchased
       FROM suppliers s LEFT JOIN purchases p ON p.supplier_id=s.id
       WHERE $1='' OR concat_ws(' ',s.name,s.contact_name,s.phone,s.city) ILIKE '%'||$1||'%'
       GROUP BY s.id ORDER BY s.id DESC`,
      [String(req.query.search || '')],
    ),
  ),
);
retail.post(
  '/suppliers',
  route(ROLES.stock, async ({ q, body, shop, audit }) => {
    const row = await q.one(
      `INSERT INTO suppliers(shop_id,name,contact_name,phone,email,gstin,city,address,balance,active)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [
        shop.id,
        str(body.name, 'Supplier name', { max: 120 }),
        str(body.contact_name, 'Contact person', { optional: true, max: 100 }),
        str(body.phone, 'Phone', { optional: true, max: 25 }),
        str(body.email, 'Email', { optional: true, max: 120 }),
        str(body.gstin, 'GSTIN', { optional: true, max: 20 }).toUpperCase(),
        str(body.city, 'City', { optional: true, max: 80 }),
        str(body.address, 'Address', { optional: true, max: 240 }),
        int(body.balance ?? 0, 'Balance'),
        body.active !== false,
      ],
    );
    await audit('create', 'supplier', { name: row.name });
    return row;
  }),
);
retail.put(
  '/suppliers/:id',
  route(ROLES.stock, async ({ q, req, body, audit }) => {
    const id = int(req.params.id, 'Supplier');
    found(
      await q.one(
        `UPDATE suppliers SET name=$2,contact_name=$3,phone=$4,email=$5,gstin=$6,city=$7,address=$8,balance=$9,active=$10 WHERE id=$1 RETURNING id`,
        [
          id,
          str(body.name, 'Supplier name', { max: 120 }),
          str(body.contact_name, 'Contact person', { optional: true, max: 100 }),
          str(body.phone, 'Phone', { optional: true, max: 25 }),
          str(body.email, 'Email', { optional: true, max: 120 }),
          str(body.gstin, 'GSTIN', { optional: true, max: 20 }).toUpperCase(),
          str(body.city, 'City', { optional: true, max: 80 }),
          str(body.address, 'Address', { optional: true, max: 240 }),
          int(body.balance ?? 0, 'Balance'),
          body.active !== false,
        ],
      ),
      'Supplier',
    );
    await audit('update', 'supplier', { id });
  }),
);

// ---------- Purchases (PO & GRN) ----------
retail.get(
  '/purchases',
  route(ROLES.stock, ({ q }) =>
    q(
      `SELECT p.*, s.name AS supplier_name, u.full_name AS created_by
       FROM purchases p
       LEFT JOIN suppliers s ON s.id=p.supplier_id
       LEFT JOIN users u ON u.id=p.user_id
       ORDER BY p.id DESC LIMIT 200`,
    ),
  ),
);
retail.post(
  '/purchases',
  route(ROLES.stock, async ({ q, body, shop, user, audit }) => {
    const invoiceNo = str(body.invoice_no, 'Invoice / PO No', { max: 60 });
    const status = ['draft', 'ordered', 'received'].includes(body.status) ? body.status : 'received';
    const items = Array.isArray(body.items) ? body.items : [];
    const total = int(body.total ?? 0, 'Total');
    const tax = int(body.tax ?? 0, 'Tax');
    const paid = int(body.paid ?? 0, 'Paid');
    const subtotal = Math.max(0, total - tax);
    const row = await q.one(
      `INSERT INTO purchases(shop_id,supplier_id,invoice_no,status,items,subtotal,tax,total,paid,note,purchased_on,user_id)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [
        shop.id,
        body.supplier_id ? int(body.supplier_id, 'Supplier') : null,
        invoiceNo,
        status,
        JSON.stringify(items),
        subtotal,
        tax,
        total,
        paid,
        str(body.note, 'Note', { optional: true, max: 300 }),
        body.purchased_on && /^\d{4}-\d{2}-\d{2}$/.test(body.purchased_on) ? body.purchased_on : new Date().toISOString().slice(0, 10),
        user.id,
      ],
    );
    // If marked received with variantId items, automatically add to stock!
    if (status === 'received') {
      for (const it of items) {
        if (it.variantId && Number(it.qty) > 0) {
          await moveStock(q, shop.id, int(it.variantId, 'Item'), 'receive', int(it.qty, 'Qty', { min: 1 }), `PO ${invoiceNo}`, user.id, true);
        }
      }
    }
    await audit('create', 'purchase', { invoiceNo, status, total });
    return row;
  }),
);
retail.patch(
  '/purchases/:id',
  route(ROLES.stock, async ({ q, req, body, audit }) => {
    const id = int(req.params.id, 'Purchase');
    const status = ['draft', 'ordered', 'received'].includes(body.status) ? body.status : undefined;
    if (status) await q('UPDATE purchases SET status=$2 WHERE id=$1', [id, status]);
    if (body.paid !== undefined) await q('UPDATE purchases SET paid=$2 WHERE id=$1', [id, int(body.paid, 'Paid')]);
    await audit('update', 'purchase', { id, status });
  }),
);

// ---------- Categories ----------
retail.get(
  '/categories',
  route(ROLES.all, ({ q }) =>
    q(
      `SELECT c.*, (SELECT count(*)::int FROM products p WHERE p.active AND lower(p.category)=lower(c.name)) AS item_count
       FROM categories c ORDER BY c.name ASC`,
    ),
  ),
);
retail.post(
  '/categories',
  route(ROLES.stock, async ({ q, body, shop, audit }) => {
    const row = await q
      .one('INSERT INTO categories(shop_id,name,description,color,active) VALUES($1,$2,$3,$4,$5) RETURNING *', [
        shop.id,
        str(body.name, 'Category name', { max: 80 }),
        str(body.description, 'Description', { optional: true, max: 200 }),
        str(body.color, 'Color', { optional: true, max: 20 }) || '#e4a853',
        body.active !== false,
      ])
      .catch((e) => {
        if (e.code === '23505') fail('Category already exists', 409);
        throw e;
      });
    await audit('create', 'category', { name: row.name });
    return row;
  }),
);
retail.delete(
  '/categories/:id',
  route(ROLES.stock, async ({ q, req }) => {
    await q('DELETE FROM categories WHERE id=$1', [int(req.params.id, 'Category')]);
  }),
);

// ---------- Units ----------
retail.get(
  '/units',
  route(ROLES.all, ({ q }) => q('SELECT * FROM units ORDER BY id ASC')),
);
retail.post(
  '/units',
  route(ROLES.stock, async ({ q, body, shop, audit }) => {
    const row = await q
      .one('INSERT INTO units(shop_id,name,short_name,allow_decimal,active) VALUES($1,$2,$3,$4,$5) RETURNING *', [
        shop.id,
        str(body.name, 'Unit name', { max: 60 }),
        str(body.short_name, 'Short name', { max: 16 }),
        Boolean(body.allow_decimal),
        body.active !== false,
      ])
      .catch((e) => {
        if (e.code === '23505') fail('Unit already exists', 409);
        throw e;
      });
    await audit('create', 'unit', { short_name: row.short_name });
    return row;
  }),
);
retail.delete(
  '/units/:id',
  route(ROLES.stock, async ({ q, req }) => {
    await q('DELETE FROM units WHERE id=$1', [int(req.params.id, 'Unit')]);
  }),
);

// ---------- Variations ----------
retail.get(
  '/variations',
  route(ROLES.all, ({ q }) => q('SELECT * FROM variations ORDER BY id ASC')),
);
retail.post(
  '/variations',
  route(ROLES.stock, async ({ q, body, shop, audit }) => {
    const vals = Array.isArray(body.values)
      ? body.values.map((v) => String(v).trim()).filter(Boolean)
      : String(body.values || '')
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean);
    const row = await q
      .one('INSERT INTO variations(shop_id,name,values,active) VALUES($1,$2,$3,$4) RETURNING *', [
        shop.id,
        str(body.name, 'Variation name', { max: 60 }),
        JSON.stringify(vals),
        body.active !== false,
      ])
      .catch((e) => {
        if (e.code === '23505') fail('Variation group already exists', 409);
        throw e;
      });
    await audit('create', 'variation', { name: row.name });
    return row;
  }),
);
retail.delete(
  '/variations/:id',
  route(ROLES.stock, async ({ q, req }) => {
    await q('DELETE FROM variations WHERE id=$1', [int(req.params.id, 'Variation')]);
  }),
);

// ---------- Price Settings (Inline Bulk Price/Cost/Expiry Update) ----------
retail.patch(
  '/variants/:id/pricing',
  route(ROLES.stock, async ({ q, req, body, audit }) => {
    const id = int(req.params.id, 'Item');
    const cur = found(await q.one('SELECT * FROM variants WHERE id=$1', [id]), 'Item');
    const price = body.price !== undefined ? int(body.price, 'Selling price') : cur.price;
    const cost = body.cost !== undefined ? int(body.cost, 'Cost price') : cur.cost;
    const expiry =
      body.expiry_date !== undefined
        ? body.expiry_date && /^\d{4}-\d{2}-\d{2}$/.test(body.expiry_date)
          ? body.expiry_date
          : null
        : cur.expiry_date;
    const batch = body.batch_no !== undefined ? str(body.batch_no, 'Batch', { optional: true, max: 60 }) : cur.batch_no;
    const unit = body.unit !== undefined ? str(body.unit, 'Unit', { optional: true, max: 20 }) || 'pcs' : cur.unit;
    await q('UPDATE variants SET price=$2, cost=$3, expiry_date=$4, batch_no=$5, unit=$6 WHERE id=$1', [
      id,
      price,
      cost,
      expiry,
      batch,
      unit,
    ]);
    await audit('pricing', 'variant', { id, price, cost, expiry });
    return { ok: true };
  }),
);

// ---------- Expiry List ----------
retail.get(
  '/expiry',
  route(ROLES.stock, ({ q }) =>
    q(
      `SELECT v.id, p.name, p.brand, p.category, v.size, v.color, v.sku, v.stock, v.price, v.batch_no, v.expiry_date, v.unit
       FROM variants v JOIN products p ON p.id=v.product_id
       WHERE v.active AND p.active AND v.expiry_date IS NOT NULL
       ORDER BY v.expiry_date ASC LIMIT 300`,
    ),
  ),
);

// ---------- Customer Categories / Tiers ----------
retail.get(
  '/customer-categories',
  route(ROLES.sell, ({ q }) =>
    q(
      `SELECT cc.*, (SELECT count(*)::int FROM customers c WHERE c.category_id=cc.id) AS customer_count
       FROM customer_categories cc ORDER BY cc.discount_pct ASC, cc.id ASC`,
    ),
  ),
);
retail.post(
  '/customer-categories',
  route(ROLES.manage, async ({ q, body, shop, audit }) => {
    const row = await q
      .one(
        'INSERT INTO customer_categories(shop_id,name,discount_pct,min_spend,description,active) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',
        [
          shop.id,
          str(body.name, 'Category name', { max: 80 }),
          Math.min(100, Math.max(0, Number(body.discount_pct || 0))),
          int(body.min_spend ?? 0, 'Minimum spend'),
          str(body.description, 'Description', { optional: true, max: 200 }),
          body.active !== false,
        ],
      )
      .catch((e) => {
        if (e.code === '23505') fail('Customer category already exists', 409);
        throw e;
      });
    await audit('create', 'customer_category', { name: row.name });
    return row;
  }),
);
retail.delete(
  '/customer-categories/:id',
  route(ROLES.manage, async ({ q, req }) => {
    const id = int(req.params.id, 'Category');
    await q('UPDATE customers SET category_id=NULL WHERE category_id=$1', [id]);
    await q('DELETE FROM customer_categories WHERE id=$1', [id]);
  }),
);
