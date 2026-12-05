import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.BASE_URL || 'http://127.0.0.1:5174';
const PORT = 9224;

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
    '--user-data-dir=' + path.join(os.tmpdir(), `keivan-flow-chrome-${Date.now()}`),
    '--no-first-run',
    '--disable-gpu',
    'about:blank'
  ],
  { stdio: 'ignore' }
);

const results = [];
const ok = (name, detail = '') => {
  results.push({ name, pass: true, detail });
  console.log(`PASS ${name}${detail ? ' — ' + detail : ''}`);
};
const fail = (name, detail = '') => {
  results.push({ name, pass: false, detail });
  console.log(`FAIL ${name}${detail ? ' — ' + detail : ''}`);
};

try {
  for (let attempt = 0; attempt < 60; attempt += 1) {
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
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  const evaluate = async (expression) => {
    const res = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text + ' ' + (res.exceptionDetails.exception?.description || ''));
    return res.result.value;
  };
  const goto = async (url, ms = 1200) => {
    await cdp.send('Page.navigate', { url });
    await wait(ms);
  };
  const setUser = async (userId) => {
    await goto(`${BASE}/login`, 700);
    await evaluate(`(() => {
      const raw = JSON.parse(localStorage.getItem('keivan-fitness-db') || '{}');
      raw.state = raw.state || {};
      raw.state.currentUserId = '${userId}';
      localStorage.setItem('keivan-fitness-db', JSON.stringify(raw));
      return true;
    })()`);
  };
  const snapshotDb = () =>
    evaluate(`(() => {
      const raw = JSON.parse(localStorage.getItem('keivan-fitness-db') || '{}');
      const s = raw.state || {};
      return {
        purchases: (s.membershipPurchases || []).length,
        membershipTx: (s.membershipTransactions || []).length,
        payments: (s.payments || []).length,
        vipPurchases: (s.vipPurchases || []).length,
        walletCredits: (s.walletCredits || []).length,
        walletTx: (s.walletTransactions || []).length,
        lockers: (s.lockerAssignments || []).length,
        pricingHistory: (s.pricingHistory || []).length,
        plans: (s.membershipPlans || []).map((p) => ({ id: p.id, price: p.price })),
        vipValidityDays: s.settings?.vipValidityDays ?? null
      };
    })()`);

  // ---------- ADMIN: validity + tariff edit ----------
  await setUser('u-admin');
  await goto(`${BASE}/admin/memberships`, 1600);

  const adminBoot = await evaluate(`document.body.innerText.includes('مدیریت اشتراک و خدمات')`);
  if (adminBoot) ok('admin page renders'); else fail('admin page renders');

  await evaluate(`(() => {
    const tab = [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('پکیج ویژه'));
    tab?.click();
    return Boolean(tab);
  })()`);
  await wait(500);

  const validitySet = await evaluate(`(() => {
    const holder = [...document.querySelectorAll('div')].find((d) => /مدت اعتبار پکیج \\(روز\\)/.test(d.textContent || '') && d.querySelector('input[type=number]'));
    const input = holder?.querySelector('input[type=number]');
    if (!input) return false;
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(input, '90');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const btn = [...holder.querySelectorAll('button')].find((b) => b.textContent.trim() === 'ذخیره');
    btn?.click();
    return Boolean(btn);
  })()`);
  await wait(700);
  const afterValidity = await snapshotDb();
  if (validitySet && afterValidity.vipValidityDays === 90) ok('admin sets VIP validity', '90 days');
  else fail('admin sets VIP validity', JSON.stringify({ validitySet, days: afterValidity.vipValidityDays }));

  await evaluate(`(() => {
    const tab = [...document.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('تعرفه‌ها'));
    tab?.click();
    return Boolean(tab);
  })()`);
  await wait(500);

  const editOpen = await evaluate(`(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'ویرایش');
    btn?.click();
    return Boolean(btn);
  })()`);
  await wait(500);

  const priceEdited = await evaluate(`(() => {
    const dialog = document.querySelector('[role=dialog]');
    if (!dialog) return false;
    const label = [...dialog.querySelectorAll('span')].find((s) => s.textContent.trim() === 'قیمت (تومان)');
    const input = label?.parentElement?.querySelector('input');
    if (!input) return false;
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    set.call(input, '4600000');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const save = [...dialog.querySelectorAll('button')].find((b) => b.textContent.trim() === 'ذخیره');
    save?.click();
    return Boolean(save);
  })()`);
  await wait(900);

  const afterEdit = await snapshotDb();
  const std6 = afterEdit.plans.find((p) => p.id === 'plan-std-6');
  if (editOpen && priceEdited && std6?.price === 4_600_000 && afterEdit.pricingHistory === 1)
    ok('admin edits tariff and history is recorded', `std-6 = ${std6?.price}`);
  else fail('admin edits tariff and history is recorded', JSON.stringify({ editOpen, priceEdited, std6, history: afterEdit.pricingHistory }));

  // ---------- MEMBER: combined purchase (plan + VIP + locker) ----------
  const purchasesBefore = afterEdit;
  await setUser('u-member-2');
  await goto(`${BASE}/app/membership`, 1700);

  const memberBoot = await evaluate(`document.body.innerText.includes('اشتراک من')`);
  if (memberBoot) ok('member membership page renders'); else fail('member membership page renders');

  const cardClicked = await evaluate(`(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('انتخاب و تمدید'));
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  await wait(600);

  const modalReady = await evaluate(`(() => {
    const dialog = document.querySelector('[role=dialog]');
    return Boolean(dialog && dialog.innerText.includes('تأیید سفارش'));
  })()`);
  if (cardClicked && modalReady) ok('checkout modal opens'); else fail('checkout modal opens', JSON.stringify({ cardClicked, modalReady }));

  const addVip = await evaluate(`(() => {
    const dialog = document.querySelector('[role=dialog]');
    const label = [...dialog.querySelectorAll('label')].find((l) => l.textContent.includes('افزودن پکیج ویژه'));
    const input = label?.querySelector('input[type=checkbox]');
    if (!input || input.disabled) return false;
    input.click();
    return input.checked;
  })()`);
  if (addVip) ok('VIP add-on selectable after validity set'); else fail('VIP add-on selectable after validity set');

  const lockerPicked = await evaluate(`(() => {
    const dialog = document.querySelector('[role=dialog]');
    const selects = [...dialog.querySelectorAll('select')];
    const locker = selects.find((s) => [...s.options].some((o) => /^L-/.test(o.textContent.trim())));
    if (!locker) return false;
    const opt = [...locker.options].find((o) => /^L-/.test(o.textContent.trim()));
    const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    set.call(locker, opt.value);
    locker.dispatchEvent(new Event('change', { bubbles: true }));
    return opt.textContent.trim();
  })()`);
  await wait(300);
  if (lockerPicked) ok('locker add-on selectable', lockerPicked); else fail('locker add-on selectable');

  const totalText = await evaluate(`(() => {
    const dialog = document.querySelector('[role=dialog]');
    const line = [...dialog.querySelectorAll('div')].find((d) => d.textContent.trim() === 'قابل پرداخت');
    return line?.parentElement?.innerText?.trim() || '';
  })()`);

  const payClicked = await evaluate(`(() => {
    const dialog = document.querySelector('[role=dialog]');
    const btn = [...dialog.querySelectorAll('button')].find((b) => b.textContent.includes('پرداخت و ثبت سفارش'));
    btn?.click();
    return Boolean(btn);
  })()`);
  await wait(1200);

  const afterOrder = await snapshotDb();
  const delta = {
    purchases: afterOrder.purchases - purchasesBefore.purchases,
    payments: afterOrder.payments - purchasesBefore.payments,
    vipPurchases: afterOrder.vipPurchases - purchasesBefore.vipPurchases,
    walletCredits: afterOrder.walletCredits - purchasesBefore.walletCredits,
    lockers: afterOrder.lockers - purchasesBefore.lockers,
    membershipTx: afterOrder.membershipTx - purchasesBefore.membershipTx
  };
  if (payClicked && delta.purchases === 1 && delta.vipPurchases === 1 && delta.lockers === 1 && delta.payments === 3 && delta.walletCredits === 3 && delta.membershipTx === 1)
    ok('combined order creates plan + VIP + locker with 3 payments', JSON.stringify(delta));
  else fail('combined order creates plan + VIP + locker with 3 payments', JSON.stringify({ payClicked, totalText, delta }));

  const historyVisible = await evaluate(`document.body.innerText.includes('تاریخچه خرید و تمدید')`);
  if (historyVisible) ok('member history tab present'); else fail('member history tab present');

  const ledger = await evaluate(`(() => {
    const raw = JSON.parse(localStorage.getItem('keivan-fitness-db') || '{}');
    const s = raw.state || {};
    const mine = (s.memberships || []).filter((m) => m.userId === 'u-member-2');
    const tx = (s.membershipTransactions || []).filter((t) => t.userId === 'u-member-2');
    const active = mine.slice().sort((a, b) => new Date(b.endAt) - new Date(a.endAt))[0];
    return {
      memberships: mine.map((m) => ({ id: m.id, planId: m.planId, sessionsTotal: m.sessionsTotal, startAt: m.startAt, endAt: m.endAt })),
      balance: tx.filter((t) => t.membershipId === active?.id).reduce((n, t) => n + t.delta, 0),
      grants: tx.filter((t) => t.delta > 0 && t.membershipId === active?.id).map((t) => t.delta),
      consumes: tx.filter((t) => t.delta < 0 && t.membershipId === active?.id).length,
      hero: document.querySelector('main')?.innerText?.replace(/\\s+/g, ' ').slice(0, 220) || ''
    };
  })()`);
  console.log('LEDGER ' + JSON.stringify(ledger));

  // snapshot shot of the confirmation result
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await import('node:fs/promises').then((fs) => fs.writeFile('qa-output/member-order-result.png', Buffer.from(shot.data, 'base64')));

  cdp.close();
} finally {
  chrome.kill();
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) process.exitCode = 1;
