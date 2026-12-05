import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173';
const PORT = 9223;
const OUT = path.resolve('qa-output');

const routes = [
  { path: '/', role: null, name: 'landing' },  { path: '/spaces', role: null, name: 'spaces' },
  { path: '/spaces/pool', role: null, name: 'space-detail' },
  { path: '/blog', role: null, name: 'blog' },
  { path: '/login', role: null, name: 'login' },
  { path: '/app', role: 'u-member-1', name: 'member-dashboard' },
  { path: '/app/booking', role: 'u-member-1', name: 'member-booking' },
  { path: '/app/services', role: 'u-member-1', name: 'member-services' },
  { path: '/app/food', role: 'u-member-1', name: 'member-food' },
  { path: '/app/wallet', role: 'u-member-1', name: 'member-wallet' },
  { path: '/app/membership', role: 'u-member-1', name: 'member-membership' },
  { path: '/app/photo', role: 'u-member-1', name: 'member-photo' },
  { path: '/app/nutrition', role: 'u-member-1', name: 'member-nutrition' },
  { path: '/app/ai', role: 'u-member-1', name: 'member-ai' },
  { path: '/admin', role: 'u-admin', name: 'admin-dashboard' },
  { path: '/admin/reservations', role: 'u-admin', name: 'admin-reservations' },
  { path: '/admin/spaces', role: 'u-admin', name: 'admin-spaces' },
  { path: '/admin/menu', role: 'u-admin', name: 'admin-menu' },
  { path: '/admin/orders', role: 'u-admin', name: 'admin-orders' },
  { path: '/admin/coupons', role: 'u-admin', name: 'admin-coupons' },
  { path: '/admin/wallet', role: 'u-admin', name: 'admin-wallet' },
  { path: '/admin/blog', role: 'u-admin', name: 'admin-blog' },
  { path: '/admin/theme', role: 'u-admin', name: 'admin-theme' },
  { path: '/admin/audit', role: 'u-admin', name: 'admin-audit' },
  { path: '/admin/memberships', role: 'u-admin', name: 'admin-memberships' },
  { path: '/admin/settings', role: 'u-admin', name: 'admin-settings' },
  { path: '/kitchen', role: 'u-chef', name: 'kitchen' },
  { path: '/kitchen/menu', role: 'u-chef', name: 'kitchen-menu' },
  { path: '/reception', role: 'u-reception', name: 'reception' },
  { path: '/specialist', role: 'u-specialist-1', name: 'specialist' },
  { path: '/coach', role: 'u-coach-1', name: 'coach' }
];

const widths = [320, 360, 390, 414, 497, 640, 768, 1024, 1280, 1440, 1920, 2560];
const activeRoutes = process.env.ROUTES
  ? routes.filter((r) => process.env.ROUTES.split(',').includes(r.name))
  : routes;
const activeWidths = process.env.WIDTHS
  ? process.env.WIDTHS.split(',').map(Number)
  : widths;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect() {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const callId = ++id;
      pending.set(callId, { resolve, reject });
      ws.send(JSON.stringify({ id: callId, method, params }));
    });
  return { send, close: () => ws.close() };
}

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    '--user-data-dir=' + path.join(os.tmpdir(), 'keivan-qa-chrome'),
    '--no-first-run',
    '--disable-gpu',
    '--hide-scrollbars',
    'about:blank'
  ],
  { stdio: 'ignore' }
);

try {
  await mkdir(OUT, { recursive: true });
  const health = await fetch(BASE).catch(() => null);
  if (!health?.ok) throw new Error(`Dev server is not reachable at ${BASE}`);
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      await fetch(`http://127.0.0.1:${PORT}/json/version`);
      break;
    } catch {
      await wait(250);
    }
  }
  const cdp = await connect();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
  });

  const results = [];
  let activeUser = null;

  for (const width of activeWidths) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width,
      height: width < 768 ? 844 : 900,
      deviceScaleFactor: 1,
      mobile: width < 768
    });

    for (const route of activeRoutes) {
      if (route.role && route.role !== activeUser) {
        await cdp.send('Page.navigate', { url: `${BASE}/login` });
        await wait(700);
        await cdp.send('Runtime.evaluate', {
          expression: `(() => { const raw = JSON.parse(localStorage.getItem('keivan-fitness-db') || '{}'); raw.state = raw.state || {}; raw.state.currentUserId = '${route.role}'; localStorage.setItem('keivan-fitness-db', JSON.stringify(raw)); })()`
        });
        activeUser = route.role;
      }
      await cdp.send('Page.navigate', { url: `${BASE}${route.path}` });
      await wait(route.path === '/' ? 1500 : 900);
      if (process.env.SCROLL_BOTTOM === '1') {
        await cdp.send('Runtime.evaluate', { expression: 'window.scrollTo(0, document.documentElement.scrollHeight);' });
        await wait(350);
      }

      const probe = await cdp.send('Runtime.evaluate', {
        returnByValue: true,
        expression: `(() => {
          const iw = innerWidth;
          const offenders = [];
          for (const el of document.querySelectorAll('body *')) {
            const r = el.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) continue;
            const style = getComputedStyle(el);
            if (style.position === 'fixed' && style.visibility === 'hidden') continue;
            let clipped = false;
            for (let parent = el.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
              const ps = getComputedStyle(parent);
              if (/(hidden|auto|scroll|clip)/.test(ps.overflowX)) { clipped = true; break; }
            }
            if (clipped) continue;
            if (r.right > iw + 1 || r.left < -1) {
              offenders.push({
                tag: el.tagName.toLowerCase(),
                cls: String(el.className || '').slice(0, 120),
                right: Math.round(r.right),
                left: Math.round(r.left),
                w: Math.round(r.width)
              });
            }
          }
          return {
            url: location.pathname,
            title: document.title,
            width: iw,
            innerHeight,
            scrollWidth: document.documentElement.scrollWidth,
            bodyScrollWidth: document.body.scrollWidth,
            h1: document.querySelector('h1')?.innerText?.slice(0, 80) || '',
            bodyText: document.body.innerText.trim().slice(0, 80),
            errorPage: /can.t be reached|refused to connect|ERR_CONNECTION/i.test(document.body.innerText),
            widest: [...document.querySelectorAll('body *')]
              .map((el) => ({ el, r: el.getBoundingClientRect() }))
              .filter(({ el, r }) => r.right > ${width} + 1 && getComputedStyle(el).position !== 'fixed')
              .sort((a, b) => b.r.right - a.r.right)
              .slice(0, 12)
              .map(({ el, r }) => ({ tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 160), w: Math.round(r.width), left: Math.round(r.left), right: Math.round(r.right), sw: el.scrollWidth, cw: el.clientWidth })),
            wideItems: [...document.querySelectorAll('body *')]
              .map((el) => ({ el, r: el.getBoundingClientRect(), s: getComputedStyle(el) }))
              .filter(({ el, r, s }) => r.width > ${width} * 0.9 && r.width < ${width} * 1.25 && r.right > ${width} + 1 && s.position !== 'fixed')
              .slice(0, 20)
              .map(({ el, r }) => ({ tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 120), w: Math.round(r.width), left: Math.round(r.left), right: Math.round(r.right) })),
            wide: [...document.querySelectorAll('body *')]
              .map((el) => ({ el, r: el.getBoundingClientRect(), s: getComputedStyle(el) }))
              .filter(({ el }) => el.scrollWidth > el.clientWidth + 1)
              .sort((a, b) => b.el.scrollWidth - b.el.clientWidth - (a.el.scrollWidth - a.el.clientWidth))
              .slice(0, 20)
              .map(({ el, s }) => ({ tag: el.tagName.toLowerCase(), cls: String(el.className || '').slice(0, 120), sw: el.scrollWidth, cw: el.clientWidth, ox: s.overflowX, txt: (el.innerText || '').trim().slice(0, 40) })),
            offenders: offenders.slice(0, 8)
          };
        })()`
      });
      const data = probe.result.value;
      const row = { width, route: route.name, path: route.path, ...data };
      row.valid = !data.errorPage && data.bodyText.length > 12;
      row.overflow = data.scrollWidth > width + 1;
      results.push(row);

      if ([390, 768, 1440].includes(width) && ['landing', 'member-dashboard', 'admin-reservations', 'member-booking', 'member-food', 'admin-theme', 'admin-memberships', 'member-membership', 'admin-settings'].includes(route.name)) {
        const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
        await writeFile(path.join(OUT, `${width}-${route.name}.png`), Buffer.from(shot.data, 'base64'));
      }
    }
  }

  const overflows = results.filter((r) => r.valid && (r.overflow || r.offenders.length));
  const invalid = results.filter((r) => !r.valid);
  await writeFile(path.join(OUT, 'report.json'), JSON.stringify({ results, overflows, invalid }, null, 2));
  console.log(`checked ${results.length} page/width combinations`);
  console.log(`invalid/blank pages: ${invalid.length}`);
  for (const o of invalid.slice(0, 20)) {
    console.log(`INVALID ${o.width} ${o.route} (${o.path}): ${o.bodyText}`);
  }
  console.log(`overflow issues: ${overflows.length}`);
  for (const o of overflows.slice(0, 40)) {
    console.log(`${o.width} ${o.route}: scroll=${o.scrollWidth} offenders=${o.offenders.map((x) => x.tag + '.' + x.cls).join(' || ')}`);
  }
  cdp.close();
} finally {
  chrome.kill();
}
