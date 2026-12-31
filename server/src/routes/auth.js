import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { db } from '../db.js';
import { attempt, startSession, securityEvent, sha256, strongPassword, hashPassword, checkPassword, fail } from '../security.js';
import { loadUser, settingsOf, str, email } from '../util.js';
import { otpRoutes } from './otp.js';
import { signupRoutes } from './signup.js';

export const auth = Router();
export const loginLimit = rateLimit({
  windowMs: 15 * 60e3,
  limit: Number(process.env.LOGIN_RATE_LIMIT || 30),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Wait a few minutes.' },
});
const handle = (fn) => (req, res, next) =>
  fn(req, res)
    .then((out) => res.json(out ?? { ok: true }))
    .catch(next);

export const profile = (user, shop) => ({
  user: {
    id: user.id,
    name: user.full_name,
    login: user.login_id,
    email: user.email,
    role: user.role,
    mustChangePassword: user.must_change_password,
  },
  shop: {
    code: shop.code,
    name: shop.name,
    address: shop.address,
    phone: shop.phone,
    gstin: shop.gstin,
    footer: shop.footer,
    logo: shop.logo,
    settings: settingsOf(shop),
    waConnected: Boolean(shop.wa_token_enc),
  },
});

auth.post(
  '/login',
  loginLimit,
  handle(async (req, res) => {
    const code = str(req.body.shopCode, 'Shop code', { max: 30 }).toUpperCase();
    const loginId = str(req.body.loginId, 'Login ID', { max: 40 }).toLowerCase();
    const shop = await db.one('SELECT * FROM shops WHERE code=$1', [code]);
    const user = shop && (await db.one('SELECT * FROM users WHERE shop_id=$1 AND login_id=$2 AND active', [shop.id, loginId]));
    await attempt(req, 'users', user, req.body.password, { shopId: shop?.id ?? null, loginId });
    if (shop.status !== 'active') {
      fail('This shop account is suspended. Renew your subscription or contact your software provider.', 403);
    }
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    if (shop.license_expires && String(shop.license_expires).slice(0, 10) < today) {
      fail('Your subscription licence has expired. Renew your plan to continue using Velora POS.', 403);
    }
    await db('UPDATE users SET last_login=now() WHERE id=$1', [user.id]);
    await startSession(res, { userId: user.id });
    await securityEvent(req, 'login_ok', { shopId: shop.id, loginId });
    return profile(user, shop);
  }),
);

auth.get(
  '/me',
  handle(async (req) => {
    const { user, shop } = await loadUser(req);
    return profile(user, shop);
  }),
);

auth.post(
  '/logout',
  handle(async (req, res) => {
    if (req.cookies.sid) await db('DELETE FROM sessions WHERE token_hash=$1', [sha256(req.cookies.sid)]);
    res.clearCookie('sid', { path: '/' });
  }),
);

auth.post(
  '/password',
  loginLimit,
  handle(async (req) => {
    const { user, shop } = await loadUser(req);
    if (!(await checkPassword(String(req.body.current || ''), user.password_hash))) fail('Current password is wrong');
    strongPassword(req.body.next);
    if (req.body.next === req.body.current) fail('Choose a different password');
    await db('UPDATE users SET password_hash=$2, must_change_password=false WHERE id=$1', [user.id, await hashPassword(req.body.next)]);
    await db('DELETE FROM sessions WHERE user_id=$1 AND token_hash<>$2', [user.id, sha256(req.cookies.sid)]);
    await securityEvent(req, 'password_changed', { shopId: shop.id, loginId: user.login_id });
  }),
);

auth.post(
  '/email',
  loginLimit,
  handle(async (req) => {
    const { user, shop } = await loadUser(req);
    if (!(await checkPassword(String(req.body.current || ''), user.password_hash))) fail('Current password is wrong');
    await db('UPDATE users SET email=$2 WHERE id=$1', [user.id, email(req.body.email)]).catch((e) => {
      if (e.code === '23505') fail('Another login already uses this email', 409);
      throw e;
    });
    await db('DELETE FROM otps WHERE user_id=$1', [user.id]);
    await securityEvent(req, 'email_changed', { shopId: shop.id, loginId: user.login_id });
  }),
);

auth.use(otpRoutes);
auth.use(signupRoutes);
