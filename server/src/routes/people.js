import { Router } from 'express';
import { route, ROLES, str, int, phone, found } from '../util.js';
import { fail } from '../security.js';

export const people = Router();
const dup = (msg) => (e) => {
  if (e.code === '23505') fail(msg, 409);
  throw e;
};

people.get(
  '/customers',
  route(ROLES.sell, ({ q, req }) =>
    q(
      `SELECT c.*, count(b.id)::int AS bills, COALESCE(sum(b.total - b.refunded),0) AS spent, max(b.at) AS last_purchase,
  (c.created_at > now() - interval '30 days') AS is_new FROM customers c LEFT JOIN bills b ON b.customer_id=c.id
  WHERE $1 = '' OR concat_ws(' ', c.name, c.phone, c.place) ILIKE '%'||$1||'%' GROUP BY c.id ORDER BY c.id DESC LIMIT 1000`,
      [String(req.query.search || '')],
    ),
  ),
);

const readCustomer = (b) => [
  str(b.name, 'Name'),
  phone(b.phone),
  str(b.place, 'Place', { optional: true }),
  Boolean(b.whatsapp_opt_in),
  JSON.stringify(b.measurements && typeof b.measurements === 'object' ? b.measurements : {}),
];
people.post(
  '/customers',
  route(ROLES.sell, async ({ q, body, shop }) =>
    q
      .one('INSERT INTO customers(shop_id,name,phone,place,whatsapp_opt_in,measurements) VALUES($1,$2,$3,$4,$5,$6) RETURNING *', [
        shop.id,
        ...readCustomer(body),
      ])
      .catch(dup('A customer with this mobile number already exists')),
  ),
);
people.put(
  '/customers/:id',
  route(ROLES.sell, async ({ q, req, body, audit }) => {
    found(
      await q
        .one('UPDATE customers SET name=$2,phone=$3,place=$4,whatsapp_opt_in=$5,measurements=$6 WHERE id=$1 RETURNING id', [
          int(req.params.id, 'Customer'),
          ...readCustomer(body),
        ])
        .catch(dup('Mobile number already used')),
      'Customer',
    );
    await audit('update', 'customer', { id: req.params.id });
  }),
);

people.get(
  '/salesmen',
  route(ROLES.sell, ({ q, req, user }) => {
    const month = /^\d{4}-\d{2}$/.test(req.query.month)
      ? req.query.month
      : new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7);
    return q(
      `SELECT s.*, count(b.id)::int AS bills, COALESCE(sum(b.total - b.refunded),0) AS sales, COALESCE(sum(b.salesman_points),0)::int AS points,
    COALESCE(sum(b.salesman_points * b.point_value),0) AS payout, (SELECT amount FROM payouts p WHERE p.salesman_id=s.id AND p.month=$1) AS paid
    FROM salesmen s LEFT JOIN bills b ON b.salesman_id=s.id AND to_char(b.at AT TIME ZONE 'Asia/Kolkata','YYYY-MM')=$1 GROUP BY s.id ORDER BY s.id`,
      [month],
    );
  }),
);
people.post(
  '/salesmen',
  route(ROLES.manage, async ({ q, body, shop, audit }) => {
    const { n } = await q.one('SELECT count(*)::int AS n FROM salesmen');
    const code = str(body.code, 'Code', { optional: true, max: 20 }).toUpperCase() || `SM${String(n + 1).padStart(3, '0')}`;
    const designation = str(body.designation, 'Designation', { optional: true, max: 40 }) || 'Salesman';
    await q('INSERT INTO salesmen(shop_id,code,name,phone,designation,sells) VALUES($1,$2,$3,$4,$5,$6)', [
      shop.id,
      code,
      str(body.name, 'Name'),
      str(body.phone, 'Phone', { optional: true, max: 15 }),
      designation,
      body.sells !== false,
    ]).catch(dup('That employee code is already used'));
    await audit('create', 'salesman', { code });
  }),
);
people.put(
  '/salesmen/:id',
  route(ROLES.manage, async ({ q, req, body, audit }) => {
    found(
      await q.one('UPDATE salesmen SET name=$2, phone=$3, active=$4, designation=$5, sells=$6 WHERE id=$1 RETURNING id', [
        int(req.params.id, 'Salesman'),
        str(body.name, 'Name'),
        str(body.phone, 'Phone', { optional: true, max: 15 }),
        body.active !== false,
        str(body.designation, 'Designation', { optional: true, max: 40 }) || 'Salesman',
        body.sells !== false,
      ]),
      'Staff member',
    );
    await audit('update', 'salesman', { id: req.params.id, active: body.active });
  }),
);
people.post(
  '/salesmen/:id/payout',
  route(ROLES.owner, async ({ q, req, body, shop, audit }) => {
    const id = int(req.params.id, 'Salesman'),
      month = /^\d{4}-\d{2}$/.test(body.month) ? body.month : fail('Choose a month');
    const { amount } = await q.one(
      `SELECT COALESCE(sum(salesman_points * point_value),0) AS amount FROM bills WHERE salesman_id=$1 AND to_char(at AT TIME ZONE 'Asia/Kolkata','YYYY-MM')=$2`,
      [id, month],
    );
    if (!amount) fail('Nothing to pay for this month');
    await q('INSERT INTO payouts(shop_id,salesman_id,month,amount) VALUES($1,$2,$3,$4)', [shop.id, id, month, amount]).catch(
      dup('Already marked as paid'),
    );
    await audit('payout', 'salesman', { id, month, amount });
  }),
);

people.get(
  '/gifts',
  route(ROLES.sell, ({ q }) =>
    q(
      `SELECT g.*, count(r.id)::int AS redeemed FROM gifts g LEFT JOIN redemptions r ON r.gift_id=g.id GROUP BY g.id ORDER BY g.points_cost`,
    ),
  ),
);
const readGift = (b) => [
  str(b.name, 'Gift name'),
  int(b.points_cost, 'Points needed', { min: 1 }),
  int(b.cost ?? 0, 'Gift cost'),
  int(b.stock ?? 0, 'Stock', { max: 1e6 }),
  b.active !== false,
];
people.post(
  '/gifts',
  route(ROLES.manage, async ({ q, body, shop, audit }) => {
    await q('INSERT INTO gifts(shop_id,name,points_cost,cost,stock,active) VALUES($1,$2,$3,$4,$5,$6)', [shop.id, ...readGift(body)]);
    await audit('create', 'gift', { name: body.name });
  }),
);
people.put(
  '/gifts/:id',
  route(ROLES.manage, async ({ q, req, body, audit }) => {
    found(
      await q.one('UPDATE gifts SET name=$2,points_cost=$3,cost=$4,stock=$5,active=$6 WHERE id=$1 RETURNING id', [
        int(req.params.id, 'Gift'),
        ...readGift(body),
      ]),
      'Gift',
    );
    await audit('update', 'gift', { id: req.params.id });
  }),
);
people.post(
  '/gifts/:id/redeem',
  route(ROLES.sell, async ({ q, req, body, shop, user, audit }) => {
    const gift = found(await q.one('SELECT * FROM gifts WHERE id=$1 AND active FOR UPDATE', [int(req.params.id, 'Gift')]), 'Active gift');
    const c = found(await q.one('SELECT * FROM customers WHERE phone=$1 FOR UPDATE', [phone(body.phone)]), 'Customer');
    if (gift.stock < 1) fail('This gift is out of stock');
    if (c.points < gift.points_cost) fail(`${c.name} has ${c.points} points and needs ${gift.points_cost}`);
    await q('UPDATE gifts SET stock=stock-1 WHERE id=$1', [gift.id]);
    await q('UPDATE customers SET points=points-$2 WHERE id=$1', [c.id, gift.points_cost]);
    await q('INSERT INTO points_ledger(shop_id,customer_id,delta,reason) VALUES($1,$2,$3,$4)', [
      shop.id,
      c.id,
      -gift.points_cost,
      `Gift: ${gift.name}`,
    ]);
    await q('INSERT INTO redemptions(shop_id,gift_id,customer_id,points,cost,user_id) VALUES($1,$2,$3,$4,$5,$6)', [
      shop.id,
      gift.id,
      c.id,
      gift.points_cost,
      gift.cost,
      user.id,
    ]);
    await audit('redeem', 'gift', { gift: gift.name, customer: c.id });
    return { customer: c.name, points: c.points - gift.points_cost };
  }),
);
