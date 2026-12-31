import os from 'node:os';
import { required } from './env.js';
import { createApp } from './app.js';
import { db } from './db.js';

required('APP_SECRET');
const port = Number(process.env.PORT || 4000);
const host = process.env.HOST || '0.0.0.0';

function getLanIps() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) ips.push(net.address);
    }
  }
  return ips;
}

createApp().listen(port, host, () => {
  console.log(`\nVelora POS running locally:   http://localhost:${port}`);
  for (const ip of getLanIps()) {
    console.log(`Share on same Wi-Fi / LAN:    http://${ip}:${port}`);
  }
  console.log(`Vendor Console:               http://localhost:${port}/#/vendor`);
  console.log(`Tip: In VS Code, open the "Ports" tab -> Forward Port ${port} -> Set Visibility to "Public" for a shareable WhatsApp HTTPS link.\n`);
});

setInterval(() => db('DELETE FROM sessions WHERE expires_at < now()').catch((e) => console.error(e.message)), 3600e3);
process.on('unhandledRejection', (e) => console.error('unhandled', e));
