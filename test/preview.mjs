import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { performance } from 'node:perf_hooks';

// Isolated fixtures only. Never forwards requests to a real API or storage service.
const dist = resolve('dist');
const reservations = new Map();
let scenario = 'none';
let delayMs = 0;
let remainingMs = 300_000;
const requests = [];
const fixtureCredentials = { sisId: 'TEST-SIS-001', password: 'Test-only-long-password-'.repeat(8) };
const json = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const reservation = token => {
  const entry = reservations.get(token);
  if (!entry) return { status: scenario === 'expired' ? 'expired' : 'none' };
  const left = Math.max(0, entry.deadline - performance.now());
  if (entry.status === 'reserved' && !left) return { status: 'expired' };
  return { status: entry.status, remainingMs: left, credentials: fixtureCredentials };
};
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const site = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1:8173');
  if (url.pathname === '/__qa/results' && req.method === 'POST') {
    let body = ''; for await (const chunk of req) body += chunk;
    await mkdir('test-results', { recursive: true });
    await writeFile('test-results/browser-results.json', body);
    return json(res, 200, { ok: true });
  }
  if (url.pathname === '/__qa/control' && req.method === 'POST') {
    let body = ''; for await (const chunk of req) body += chunk;
    const config = JSON.parse(body);
    scenario = config.scenario ?? 'none'; delayMs = config.delayMs ?? 0; remainingMs = config.remainingMs ?? 300_000;
    reservations.clear(); requests.length = 0;
    return json(res, 200, { ok: true });
  }
  if (url.pathname === '/__qa/requests') return json(res, 200, requests);
  let path;
  if (url.pathname.startsWith('/__qa/')) {
    const name = url.pathname.slice('/__qa/'.length) || 'browser.html';
    if (!['browser.html', 'browser.js', 'browser.css', 'init.js'].includes(name)) return json(res,404,{});
    path = resolve('test', name);
  } else {
    path = resolve(dist, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
    if (!path.startsWith(dist + sep)) return json(res, 403, {});
  }
  try {
    let body = await readFile(path);
    if (url.pathname === '/' && url.searchParams.has('qa')) {
      // Test-only instrumentation: copy capture and blocked mock download navigation.
      body = body.toString().replace('<head>', '<head><script src="/__qa/init.js"></script>');
    }
    res.writeHead(200, { 'Content-Type': mime[extname(path)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body);
  } catch { json(res,404,{}); }
});
const api = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', 'http://127.0.0.1:8173');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Expose-Headers', 'Retry-After');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const path = req.url.split('/').pop();
  requests.push({ method: req.method, path });
  if (delayMs) await new Promise(done => setTimeout(done, delayMs));
  const error = code => json(res, code === 'RATE_LIMITED' ? 429 : 503, { error: { code } });
  if (path === 'reserve' && scenario.startsWith('error:')) {
    if (scenario === 'error:RATE_LIMITED') res.setHeader('Retry-After', '1');
    return error(scenario.slice(6));
  }
  if (scenario === 'network') { req.socket.destroy(); return; }
  const token = req.headers.authorization;
  if (path === 'reservation') {
    if (scenario === 'used' && !reservations.has(token)) reservations.set(token, { status: 'used', deadline: performance.now() });
    return json(res, 200, { data: reservation(token) });
  }
  if (path === 'reserve' && req.method === 'POST') {
    reservations.set(token, { status: 'reserved', deadline: performance.now() + remainingMs });
    return json(res, 200, { data: reservation(token) });
  }
  if (path === 'download') {
    if (scenario === 'apk-error') return error('DEMO_APK_UNAVAILABLE');
    return json(res, 200, { data: { url: scenario === 'invalid-url' ? 'http://example.invalid/test.apk' : 'https://example.invalid/test-only.apk' } });
  }
  json(res, 404, {});
});
site.listen(8173, '127.0.0.1');
api.listen(8174, '127.0.0.1');
console.log('Isolated preview: http://127.0.0.1:8173 | QA: http://127.0.0.1:8173/__qa/');
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { site.close(); api.close(); });
