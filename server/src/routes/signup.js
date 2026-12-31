// Self-serve Shop Signup with email OTP verification for Velora Menswear POS (Vellore Edition).
import { Router } from 'express';
import crypto from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { db, tx } from '../db.js';
import { required } from '../env.js';
import { canSendCodes, mailReady, sendCode } from '../mail.js';
import { fail, hashPassword, securityEvent, startSession, strongPassword } from '../security.js';
import { email, str } from '../util.js';
import { seedDemoData } from './features.js';

export const signupRoutes = Router();

const signupLimit = rateLimit({
  windowMs: 15 * 60e3,
  limit: Number(process.env.LOGIN_RATE_LIMIT || 25),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many signup attempts. Wait a few minutes.' },
});

const handle = (fn) => (req, res, next) =>
  fn(req, res)
    .then((out) => res.json(out ?? { ok: true }))
    .catch(next);

const hashOtp = (shopCode, code) =>
  crypto.createHmac('sha256', required('APP_SECRET')).update(`signup:${shopCode}:${code}`).digest('hex');

const normalizeCode = (raw) =>
  String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 20);

signupRoutes.post(
  '/signup/request',
  signupLimit,
  handle(async (req) => {
    if (!canSendCodes()) {
      fail('Email verification is not configured on this server. Contact the Velora vendor console.', 503);
    }
    const shopName = str(req.body.shopName, 'Shop name', { max: 80 });
    const city = str(req.body.city, 'City', { optional: true, max: 60 }) || 'Main Branch';
    const shopCode = normalizeCode(req.body.shopCode);
    if (shopCode.length < 2) fail('Shop code must be at least 2 letters or numbers');
    const ownerName = str(req.body.ownerName, 'Owner name', { max: 80 });
    const loginId = str(req.body.loginId, 'Login ID', { max: 40 }).toLowerCase();
    if (!/^[a-z0-9._-]+$/.test(loginId)) fail('Login ID may use letters, numbers, dot, dash, or underscore');
    const ownerEmail = email(req.body.email);
    if (!ownerEmail) fail('Enter a valid email address for verification');
    strongPassword(req.body.password);
    const includeDemo = req.body.includeDemo !== false;

    const existingShop = await db.one('SELECT id FROM shops WHERE code=$1', [shopCode]);
    if (existingShop) fail(`Shop code "${shopCode}" is already taken. Try another one.`, 409);

    const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
    const codeHash = hashOtp(shopCode, code);
    const passwordHash = await hashPassword(req.body.password);

    const pending = await db.one('SELECT id, sent_at, sends FROM shop_signups WHERE shop_code=$1', [shopCode]);
    if (pending && new Date(pending.sent_at).getTime() > Date.now() - 30e3) {
      fail('Please wait 30 seconds before requesting another verification code.', 429);
    }

    await db(
      `INSERT INTO shop_signups (shop_code, shop_name, city, owner_name, login_id, email, password_hash, include_demo, code_hash, expires_at, sent_at, attempts, sends)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9, now() + interval '10 minutes', now(), 0, 1)
       ON CONFLICT (shop_code) DO UPDATE SET
         shop_name=$2, city=$3, owner_name=$4, login_id=$5, email=$6, password_hash=$7, include_demo=$8,
         code_hash=$9, expires_at=now() + interval '10 minutes', sent_at=now(), attempts=0, sends=shop_signups.sends + 1`,
      [shopCode, shopName, city, ownerName, loginId, ownerEmail, passwordHash, includeDemo, codeHash],
    );

    await securityEvent(req, 'signup_otp_sent', { loginId });
    sendCode({ to: ownerEmail, code, purpose: 'login', shopName: `${shopName} — Velora POS` }).catch((e) =>
      console.error('signup email failed:', e.message),
    );
    return {
      ok: true,
      shopCode,
      email: ownerEmail,
      devNotice: !mailReady() && process.env.NODE_ENV !== 'production',
    };
  }),
);

signupRoutes.post(
  '/signup/verify',
  signupLimit,
  handle(async (req, res) => {
    const shopCode = normalizeCode(req.body.shopCode);
    const givenCode = String(req.body.code || '').replace(/\D/g, '');
    if (!shopCode || givenCode.length !== 6) fail('Enter the shop code and 6-digit verification code');

    const row = await db.one(
      `UPDATE shop_signups SET attempts = attempts + 1
       WHERE shop_code=$1 AND expires_at > now() AND attempts < 5
       RETURNING *`,
      [shopCode],
    );
    const wrong = async () => {
      await securityEvent(req, 'signup_otp_failed', { loginId: row?.login_id ?? shopCode, severity: 'warn' });
      fail('That verification code is wrong or has expired', 401);
    };
    if (!row) await wrong();
    const expected = Buffer.from(row.code_hash);
    const actual = Buffer.from(hashOtp(shopCode, givenCode));
    if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) await wrong();

    if (await db.one('SELECT id FROM shops WHERE code=$1', [row.shop_code])) {
      await db('DELETE FROM shop_signups WHERE id=$1', [row.id]);
      fail(`Shop code "${row.shop_code}" was already registered.`, 409);
    }

    // Create shop + verified owner account atomically
    const shop = await db.one(
      `INSERT INTO shops (code, name, address, footer, status)
       VALUES ($1, $2, $3, 'Thank you for shopping! Visit again.', 'active')
       RETURNING *`,
      [row.shop_code, row.shop_name, row.city || 'Main Branch'],
    );
    const user = await db.one(
      `INSERT INTO users (shop_id, login_id, full_name, role, password_hash, email, active, must_change_password)
       VALUES ($1, $2, $3, 'owner', $4, $5, true, false)
       RETURNING *`,
      [shop.id, row.login_id, row.owner_name, row.password_hash, row.email],
    );
    await db('DELETE FROM shop_signups WHERE id=$1', [row.id]);

    if (row.include_demo) {
      await tx(shop.id, (q) => seedDemoData(q, shop.id, user.id)).catch((e) =>
        console.error('demo seed skipped:', e.message),
      );
    }

    await startSession(res, { userId: user.id });
    await securityEvent(req, 'shop_signup_ok', { shopId: shop.id, loginId: user.login_id });
    const { profile } = await import('./auth.js');
    return profile(user, shop);
  }),
);
