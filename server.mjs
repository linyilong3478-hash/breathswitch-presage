// BreathSwitch server: zero web-framework dependencies.
// Live mode: Presage SmartSpectra Node SDK opens the camera in THIS process
// and streams chest-breathing metrics to the browser over Server-Sent Events.
// Demo mode (no key / BREATHSWITCH_DEMO=1): synthetic sine trace so judges
// without a camera or key can still see the game loop. Demo data is labelled
// as demo in the UI and is never presented as a live Presage signal.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4173);
const apiKey = process.env.PRESAGE_API_KEY || '';
const demo = process.env.BREATHSWITCH_DEMO === '1' || !apiKey;

const clients = new Set();
function broadcast(event, data) {
  const frame = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(frame);
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };

const server = http.createServer(async (req, res) => {
  if (req.url === '/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`event: mode\ndata: ${JSON.stringify({ demo })}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  const rel = req.url === '/' ? 'public/index.html'
    : req.url === '/game-logic.mjs' ? 'src/game-logic.mjs'
    : null;
  if (!rel) { res.writeHead(404).end('not found'); return; }
  try {
    const body = await readFile(path.join(root, rel));
    res.writeHead(200, { 'Content-Type': MIME[path.extname(rel)] || 'text/plain' });
    res.end(body);
  } catch { res.writeHead(500).end('read error'); }
});

async function startLive() {
  // Native SDK loads graph/models relative to cwd; run from its platform package.
  const plat = process.platform === 'win32' ? 'win32-x64'
    : process.platform === 'darwin' ? 'darwin-arm64'
    : `linux-${process.arch}`;
  try { process.chdir(path.join(root, 'node_modules', '@smartspectra', `node-sdk-${plat}`)); } catch {}
  // Dynamic import: demo mode and unit tests run without the native SDK.
  const lib = await import('@smartspectra/node-sdk');
  const sdk = new lib.SmartSpectraSDK({
    apiKey,
    requestedMetrics: [lib.MetricType.CHEST_BREATHING, lib.MetricType.BREATHING_RATE],
    enableTelemetry: false,
  });
  sdk.on('metrics', (buf, timestampUs) => {
    let metrics;
    try { metrics = lib.decodeMetrics(buf); } catch { return; }
    const trace = metrics?.breathing?.upperTrace?.at(-1)?.value;
    const rate = metrics?.breathing?.rate?.at(-1)?.value;
    if (Number.isFinite(trace)) {
      broadcast('signal', { trace, rate: Number.isFinite(rate) ? rate : null, timestampUs, live: true });
    }
  });
  sdk.on('validationStatus', (code, _ts, hint) => broadcast('validation', { code, hint: hint || '' }));
  sdk.on('error', (code, message) => broadcast('sdk-error', { code, message: String(message || '') }));
  sdk.useCamera(lib.CameraSelection.default);
  sdk.start();
  console.log('BreathSwitch LIVE: SmartSpectra camera session started.');
  const shutdown = async () => { try { await sdk.destroy(); } finally { process.exit(0); } };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

function startDemo() {
  console.log('BreathSwitch DEMO: synthetic trace (not a live Presage signal).');
  console.log('Set PRESAGE_API_KEY for live camera mode.');
  const t0 = Date.now();
  setInterval(() => {
    const t = (Date.now() - t0) / 1000;
    const trace = Math.sin(t * (2 * Math.PI / 4.5));
    broadcast('signal', { trace, rate: 13.3, live: false });
  }, 100);
}

server.listen(port, async () => {
  console.log(`BreathSwitch at http://localhost:${port}`);
  if (demo) startDemo();
  else {
    try { await startLive(); }
    catch (err) {
      console.error('Live SDK failed to start:', err?.message || err);
      console.error('Falling back to labelled demo mode. Fix the key/camera and restart for live mode.');
      broadcast('sdk-error', { message: String(err?.message || err) });
      startDemo();
    }
  }
});
