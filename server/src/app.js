import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { ROOT } from './env.js';
import { auth } from './routes/auth.js';
import { vendor } from './routes/vendor.js';
import { catalog } from './routes/catalog.js';
import { billing } from './routes/billing.js';
import { people } from './routes/people.js';
import { offers, webhook } from './routes/offers.js';
import { reports } from './routes/reports.js';
import { admin } from './routes/admin.js';
import { attendance } from './routes/attendance.js';
import { analytics } from './routes/analytics.js';
import { features } from './routes/features.js';
import { retail } from './routes/retail.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', Number(process.env.TRUST_PROXY || 0));
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:', 'blob:'],
          'media-src': ["'self'", 'blob:'],
          'connect-src': ["'self'"],
          'upgrade-insecure-requests': process.env.NODE_ENV === 'production' ? [] : null,
        },
      },
    }),
  );
  app.use('/api', rateLimit({ windowMs: 60e3, limit: 600, standardHeaders: true, legacyHeaders: false }));
  app.use('/webhook/whatsapp', webhook);
  app.use(cookieParser());
  // CSRF defence on top of SameSite=Strict cookies: browsers cannot add this header cross-site without CORS, which is off.
  app.use('/api', (req, res, next) =>
    req.method === 'GET' || req.headers['x-pos'] === '1' ? next() : res.status(403).json({ error: 'Request blocked' }),
  );
  app.use('/api/campaigns', express.json({ limit: '3mb' }));
  app.use(express.json({ limit: '600kb' }));
  app.use('/api', (req, res, next) => {
    res.set('cache-control', 'no-store');
    next();
  });
  app.use('/api/auth', auth);
  app.use('/api/vendor', vendor);
  app.use('/api', catalog, billing, people, offers, reports, admin, attendance, analytics, features, retail);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  const dist = path.join(ROOT, 'client/dist');
  if (fs.existsSync(dist)) {
    app.use('/.well-known', express.static(path.join(dist, '.well-known'))); // Android app verification
    app.use(express.static(dist));
    app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use((err, req, res, next) => {
    const status = err.status || (err.type === 'entity.too.large' ? 413 : err.code === '22003' ? 400 : 500);
    if (status >= 500) console.error(new Date().toISOString(), req.method, req.path, err);
    res.status(status).json({ error: status >= 500 ? 'Something went wrong. Please try again.' : err.message });
  });
  return app;
}
