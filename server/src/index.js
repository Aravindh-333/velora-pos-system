import { required } from './env.js';
import { createApp } from './app.js';
import { db } from './db.js';
required('APP_SECRET');
const port = process.env.PORT || 4000;
createApp().listen(port, () => console.log(`Velora POS running on http://localhost:${port}`));
setInterval(() => db('DELETE FROM sessions WHERE expires_at < now()').catch((e) => console.error(e.message)), 3600e3);
process.on('unhandledRejection', (e) => console.error('unhandled', e));
