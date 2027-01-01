#!/usr/bin/env node
// Opens pages in a hidden Chrome or Edge at a phone and a laptop width, measures them (in-page.js), presses Tab,
// measures text on pictures and gradients by its pixels (pixels.js), records what jumps while loading, and saves screenshots. Needs Node 22+ and a browser; installs nothing.
//
//   node measure.mjs <url or .html file> [more pages] [options]
//     --widths 390,1366    widths to open (add 320 for the narrowest phone, 1920 for a wide screen)
//     --devices            seven screens instead of two (small phone, phone, phone on its side, two tablets, laptop, large screen),
//                          then once with movement and once with the page's scripts switched off. --strict does this by itself
//     --dark               dark mode
//     --slow               slow connection and phone processor, to see what jumps while loading
//     --feel               compare the first screen with home pages people love (references/feel.md); for pages that introduce something
//     --strict             for agents that follow orders: three tasks at a time, then PASS or FAIL (references/simple-agents.md)
//     --brand              the brand gate: logo, typeface, colour, icon. YES, PARTLY or NO, and what to do (references/brand.md)
//     --only fix           leave out the "look" lines
//     --shots 4            screens to photograph for each page and width (0: none)
//     --out <folder>       where the pictures go (default: a new folder in the temp folder)
//     --json               the result as JSON
//     --post <format>      a picture for a post: portrait, square, story, reel, x, link, youtube … (formats.json) or 1080x1350
//     --each <selector>    with --post: every match is one page of a carousel
//     --sharp 2            with --post: draw it this many times larger
//     --grid               with --post: one more picture with the 12 columns, halves and thirds drawn over it, and the sums of sizes and edges
//     --before <picture>   a repair: the post as it was. Says whether it is still the same post (colours) and whether it was emptied (detail)
//     --self-test          check this script on its own two test pages
//   A finished picture (.png, .jpg, .webp) in place of a page: how full and how loud it is, and what it looks like on a phone.
//   The words in it cannot be measured: read them, then follow references/picture-slop.md
//   A page behind a sign-in: put its cookie in the environment variable UI_CHECK_COOKIE ("name=value; name2=value").
//   .ui-check.json in the current folder sets the project's own rules:
//     { "scale": [4, 8, 12, 16, 24], "minText": 12, "minTap": 24, "ignore": [".chart"] }
// Exit code: 0 nothing to fix, 1 something to fix, 2 a page could not be checked.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { borrowed, judge, said, tell } from './brand.mjs';
import { GATE, RECIPES, strict } from './recipes.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const DEADLINE = 100_000;
const AT_ONCE = 3;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const args = process.argv.slice(2);
const take = (flag, fallback) => {
  const at = args.indexOf(flag);
  return at < 0 ? fallback : args.splice(at, 2)[1];
};
const has = (flag) => {
  const at = args.indexOf(flag);
  if (at >= 0) args.splice(at, 1);
  return at >= 0;
};
const selfTest = has('--self-test');
const [asJson, dark, slow] = [has('--json'), has('--dark'), has('--slow')];
const feel = has('--feel') || selfTest;
const brandOnly = has('--brand');
const orders = has('--strict');
const ownWidths = args.includes('--widths');
const everywhere = (has('--devices') || orders) && !ownWidths;
const only = take('--only', '');
const shots = Number(take('--shots', selfTest ? '0' : brandOnly ? '1' : '4'));
const widths = take('--widths', brandOnly ? '1366' : '390,1366').split(',').map(Number);
const outDir = take('--out', '');
const post = take('--post', '');
const each = take('--each', '');
const sharp = Number(take('--sharp', '1'));
const grid = has('--grid');
const before = take('--before', selfTest ? join(HERE, 'fixtures/repair-before.jpg') : '');
const formats = JSON.parse(readFileSync(join(HERE, 'formats.json'), 'utf8'));
const asCanvas = (name, selector) => {
  const own = /^(\d+)x(\d+)$/.exec(name);
  const format = own ? { size: [+own[1], +own[2]], safe: Array(4).fill(Math.round(Math.min(+own[1], +own[2]) * 0.055)) } : formats[name];
  if (!format) {
    console.error(`Unknown format ${name}. Known: ${Object.keys(formats).join(', ')}, or a size such as 1080x1350.`);
    process.exit(2);
  }
  return { size: format.size, safe: format.safe, each: selector };
};
const canvas = post ? asCanvas(post, each) : null;
if (before && !existsSync(before)) {
  console.error(`--before: there is no picture ${before}`);
  process.exit(2);
}
const unknown = args.find((a) => a.startsWith('--'));
const pages = selfTest ? ['bad.html', 'good.html'].map((f) => join(HERE, 'fixtures', f)) : args;
if (unknown || !pages.length || widths.some((w) => !(w >= 200)) || !(shots >= 0)) {
  console.error(unknown ? `Unknown option ${unknown}` : 'Usage: node measure.mjs <url or .html file> [--widths 390,1366] [--dark] [--slow]');
  process.exit(2);
}
/** Chrome plays these. It is not Safari, and not a real phone in a hand. */
const DEVICES = [
  { place: 'small phone 320', width: 320, height: 640, phone: true },
  { place: 'phone 390', width: 390, height: 844, phone: true },
  { place: 'phone on its side 844', width: 844, height: 390, phone: true },
  { place: 'tablet 768', width: 768, height: 1024, touch: true },
  { place: 'tablet on its side 1024', width: 1024, height: 768, touch: true },
  { place: 'laptop 1366', width: 1366, height: 768 },
  { place: 'large screen 1920', width: 1920, height: 1080 },
];
const urls = pages.map((p) => (/^https?:|^file:/.test(p) ? p : pathToFileURL(resolve(p)).href));
const configFile = resolve('.ui-check.json');
const config = !selfTest && existsSync(configFile) ? JSON.parse(readFileSync(configFile, 'utf8')) : {};
const source = (file) => readFileSync(join(HERE, file), 'utf8').replace(/^(?:\/\/.*\r?\n)+/, '').trim();
const inPage = source('in-page.js');
const inPixels = source('pixels.js');
const inFeel = source('feel.js');
const inPicture = source('picture.js');
const inMoving = source('moving.js');
const inBrand = source('brand.js');
const loved = JSON.parse(readFileSync(join(HERE, '../references/loved.json'), 'utf8'));

function findBrowser() {
  const e = process.env;
  const list = [e.CHROME_PATH];
  if (process.platform === 'win32')
    for (const root of [e.PROGRAMFILES, e['PROGRAMFILES(X86)'], e.LOCALAPPDATA].filter(Boolean))
      list.push(join(root, 'Google/Chrome/Application/chrome.exe'), join(root, 'Microsoft/Edge/Application/msedge.exe'));
  else
    list.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
    );
  return list.find((path) => path && existsSync(path));
}

/** One connection to the browser; every tab is a session on it. */
class Browser {
  #next = 1;
  #waiting = new Map();
  #listeners = new Set();
  static async start() {
    const path = findBrowser();
    if (!path) throw new Error('No Chrome or Edge found. Set CHROME_PATH to one.');
    const b = new Browser();
    b.profile = mkdtempSync(join(tmpdir(), 'ui-check-'));
    b.process = spawn(
      path,
      ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${b.profile}`, '--no-first-run',
        '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', '--mute-audio', 'about:blank'],
      { stdio: 'ignore', windowsHide: true },
    );
    b.gone = new Promise((done) => b.process.once('exit', done));
    const portFile = join(b.profile, 'DevToolsActivePort');
    for (let i = 0; i < 150 && !b.socket; i += 1) {
      await sleep(100);
      if (!existsSync(portFile)) continue;
      const [port, path_] = readFileSync(portFile, 'utf8').split('\n');
      if (!path_) continue;
      b.socket = new WebSocket(`ws://127.0.0.1:${port}${path_.trim()}`);
      await new Promise((done, fail) => {
        b.socket.onopen = done;
        b.socket.onerror = () => fail(new Error('The browser did not answer.'));
      });
    }
    if (!b.socket) {
      await b.close();
      throw new Error('The browser did not start.');
    }
    b.socket.onmessage = ({ data }) => b.#read(JSON.parse(data));
    b.socket.onclose = () => {
      for (const { fail } of b.#waiting.values()) fail(new Error('The browser closed.'));
      b.#waiting.clear();
    };
    return b;
  }
  #read(message) {
    const call = this.#waiting.get(message.id);
    if (call) {
      this.#waiting.delete(message.id);
      if (message.error) call.fail(new Error(message.error.message));
      else call.done(message.result);
    } else for (const listen of this.#listeners) listen(message);
  }
  send(method, params = {}, sessionId) {
    const id = this.#next++;
    return new Promise((done, fail) => {
      this.#waiting.set(id, { done, fail });
      this.socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }
  on(listen) {
    this.#listeners.add(listen);
    return () => this.#listeners.delete(listen);
  }
  /** Closes this browser only, and takes its temporary profile away. */
  async close() {
    if (this.socket?.readyState === 1) this.send('Browser.close').catch(() => {});
    await Promise.race([this.gone, sleep(4000)]);
    if (this.process.exitCode === null) this.process.kill();
    await Promise.race([this.gone, sleep(2000)]);
    // Its helper processes hold files for a moment longer.
    for (let i = 0; i < 40; i += 1) {
      try {
        rmSync(this.profile, { recursive: true, force: true });
        return;
      } catch {
        await sleep(250);
      }
    }
    console.error(`Could not remove the temporary folder ${this.profile}`);
  }
}

const WATCH_SHIFTS = `window.__uiShifts = [];
new PerformanceObserver((list) => {
  for (const e of list.getEntries()) if (!e.hadRecentInput) window.__uiShifts.push({ t: Math.round(e.startTime), v: e.value,
    who: e.sources.slice(0, 2).map((s) => { const n = s.node?.nodeType === 1 ? s.node : s.node?.parentElement;
      return n ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (n.classList[0] ? '.' + n.classList[0] : '') : '?'; }) });
}).observe({ type: 'layout-shift', buffered: true });`;

const HARD = 'text is hard to read on its ground'; // as in in-page.js
/** What an element looks like, to see whether keyboard focus changes anything on it or right around it. */
const LOOK = `((el) => [el, el.parentElement].filter(Boolean).map((e) => { const s = getComputedStyle(e);
  return [s.outlineStyle === 'none' ? '' : s.outlineStyle + s.outlineWidth + s.outlineColor, s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine].join() }).join('|'))`;

/** With movement allowed, then with the page's scripts switched off: does it move too much, and are the words there without help? */
async function trial(browser, { url }) {
  const look = async (scripts) => {
    const { browserContextId } = await browser.send('Target.createBrowserContext');
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
    const cdp = (method, params) => browser.send(method, params, sessionId);
    const run = async (expression) => (await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
    let loaded;
    const load = new Promise((done) => (loaded = done));
    const bytes = { all: 0, script: 0 };
    const kinds = new Map();
    const stop = browser.on(({ method, params, sessionId: from }) => {
      if (from !== sessionId) return;
      if (method === 'Page.loadEventFired') loaded();
      if (method === 'Network.responseReceived') kinds.set(params.requestId, params.type);
      if (method === 'Network.loadingFinished') {
        bytes.all += params.encodedDataLength;
        if (kinds.get(params.requestId) === 'Script') bytes.script += params.encodedDataLength;
      }
    });
    try {
      await Promise.all(['Page.enable', 'Network.enable'].map((m) => cdp(m)));
      if (process.env.UI_CHECK_COOKIE)
        for (const pair of process.env.UI_CHECK_COOKIE.split(';')) {
          const at = pair.indexOf('=');
          if (at > 0) await cdp('Network.setCookie', { url, name: pair.slice(0, at).trim(), value: pair.slice(at + 1).trim() });
        }
      await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
      if (!scripts) await cdp('Emulation.setScriptExecutionDisabled', { value: true });
      await cdp('Page.navigate', { url });
      await Promise.race([load, sleep(12_000)]);
      await sleep(scripts ? 1200 : 300);
      const start = await run(`(${inMoving})()`);
      if (!scripts) return { start };
      const high = await run('Math.min(document.scrollingElement.scrollHeight, 20000)');
      for (let y = 0; y < high; y += 600) {
        await run(`scrollTo({ top: ${y}, behavior: 'instant' })`);
        await sleep(110);
      }
      await sleep(900);
      return { start, end: await run(`(${inMoving})()`), bytes };
    } finally {
      stop();
      await browser.send('Target.disposeBrowserContext', { browserContextId }).catch(() => {});
    }
  };
  const [on, off] = await Promise.all([look(true), look(false)]);
  const findings = [];
  const put = (level, check, message, where) => where.length && findings.push({ level, check, message, count: where.length, where: where.slice(0, 6) });
  const read = new Set(on.end.read.map((t) => t.text));
  const plain = new Set(off.start.read.map((t) => t.text)); // the same words stand somewhere else on the page
  put('fix', 'without script', 'words nobody can read when the script does not run', off.start.hidden.filter((t) => read.has(t.text) && !plain.has(t.text)).map((t) => t.name));
  if (off.start.letters < on.start.letters * 0.3) put('look', 'without script', 'the page is nearly empty without its scripts', ['usual for a web app, a loss for a page that introduces something']);
  if (on.start.moving.length > 2) put('look', 'movement', `${on.start.moving.length} things move without end on the first screen`, on.start.moving);
  const waiting = on.start.hidden.filter((t) => t.below && read.has(t.text));
  if (waiting.length > 8) put('look', 'movement', 'nearly every block fades in while scrolling', waiting.map((t) => t.name));
  put('look', 'costly movement', 'moves by changing its size or place in the layout: slow on a cheap phone', [...new Set([...on.start.costly, ...on.end.costly])]);
  const mb = (n) => (n / 1048576).toFixed(1);
  if (on.bytes.all > 3 * 1048576 || on.bytes.script > 800 * 1024)
    put(on.bytes.all > 12 * 1048576 ? 'fix' : 'look', 'weight', `heavy for a phone on a slow network: ${mb(on.bytes.all)} MB, ${mb(on.bytes.script)} MB of it scripts`, ['smaller pictures and video first; load a heavy library only when its part comes into view']);
  return { url, width: 0, findings, pictures: [] };
}

/** A finished picture, a flyer or a card: only what its pixels say. Who or what made it, no pixel says. */
const PHOTO = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
const FULL = 0.25; // 24 of 24 machine-made flyers and cards have no more calm than this; so have some good posters and every full photo
const isFull = (seen) => ({ level: 'look', check: 'full', message: `hardly a place where the eye can rest: ${Math.round(seen.calm * 100)}% of the picture is calm`, count: 1, where: ['all right for one photo that fills the picture. With words and boxes up to every edge, designers found the order harder to see'] });
// Still the same post? Set on 13 repairs of four real flyers: the four that were kept in the end have 74 to 97% of the old colours and 72 to 91% of the detail;
// the nine that were thrown away ("so plain", "that is another post") each miss one of the two limits. Few cases: a hint with reasons, no law.
const KEPT = { colours: 0.6, detail: 0.7 };
const percent = (v) => `${Math.round(v * 100)}%`;
function same(old, now) {
  const kept = { colours: old.paint.reduce((sum, v, i) => sum + Math.min(v, now.paint[i]), 0), detail: now.detail / old.detail };
  const findings = [];
  if (kept.colours < KEPT.colours) findings.push({ level: 'fix', check: 'another post', message: `only ${percent(kept.colours)} of the old colours are left: this is a new post, not a repair`, count: 1, where: ['bring back its ground, its photo and its two or three colours. The headline may get better words, the post stays'] });
  if (kept.detail < KEPT.detail) findings.push({ level: 'fix', check: 'emptied', message: `only ${percent(kept.detail)} of what there was to see is left`, count: 1, where: ['make the photo larger, bring back a second photo or the ornament that belongs to the day. Do not fill it with icons or boxes'] });
  return { kept, findings };
}
let old; // read once
const oldPicture = (run) => (old ??= run(`(${inPicture})(${JSON.stringify(readFileSync(before).toString('base64'))}, '${PHOTO[extname(before).toLowerCase()] ?? 'image/png'}')`));
async function picture(browser, { url, type, canvas }) {
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
  try {
    const file = fileURLToPath(url);
    const { result, exceptionDetails } = await browser.send('Runtime.evaluate', { expression: `(${inPicture})(${JSON.stringify(readFileSync(file).toString('base64'))}, '${type}')`, awaitPromise: true, returnByValue: true }, sessionId);
    if (exceptionDetails) throw new Error('this file is not a picture the browser can open');
    const { phone, paint, ...seen } = result.value;
    const findings = [];
    if (before) {
      const first = await oldPicture(async (expression) => (await browser.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId)).result.value);
      const { kept, findings: lost } = same(first, { ...seen, paint });
      seen.kept = kept;
      findings.push(...lost);
    }
    if (canvas && Math.abs(seen.width / seen.height / (canvas.size[0] / canvas.size[1]) - 1) > 0.01) findings.push({ level: 'fix', check: 'size', message: `${seen.width} x ${seen.height}px has another shape than ${canvas.size.join(' x ')}px: the app cuts it`, count: 1, where: [] });
    if (seen.calm <= FULL) findings.push(isFull(seen));
    if (seen.hues.length > 3) findings.push({ level: 'look', check: 'many colours', message: `${seen.hues.length} strong colours`, count: 1, where: [seen.hues.map((h) => `${h.name} ${Math.round(h.share * 100)}%`).join(', ')] });
    const pictures = [];
    if (folder) {
      pictures.push(join(folder, `${basename(file, extname(file))}-phone.png`));
      writeFileSync(pictures[0], Buffer.from(phone, 'base64'));
    }
    return { url, width: 0, findings, pictures, seen };
  } finally {
    await browser.send('Target.closeTarget', { targetId }).catch(() => {});
  }
}

async function check(browser, { url, width, canvas, device }) {
  const phone = !canvas && (device ? !!device.phone : width <= 600);
  const finger = phone || !!device?.touch;
  const height = canvas ? canvas.size[1] : device ? device.height : phone ? 844 : 768;
  const { browserContextId } = await browser.send('Target.createBrowserContext');
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
  const cdp = (method, params) => browser.send(method, params, sessionId);
  const run = async (expression) => {
    const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const errors = new Set();
  const asked = new Map();
  const refused = new Set();
  const missing = new Map();
  let busy = 0;
  let quietSince = Date.now();
  let status = 200;
  let loaded;
  const load = new Promise((done) => (loaded = done));
  const stop = browser.on(({ method, params, sessionId: from }) => {
    if (from !== sessionId) return;
    if (method === 'Page.loadEventFired') loaded();
    if (method === 'Network.requestWillBeSent') {
      busy += 1;
      asked.set(params.requestId, params.request.url);
    }
    if (method === 'Network.loadingFailed' && !params.canceled) missing.set(asked.get(params.requestId), params.type);
    if (method === 'Network.responseReceived' && params.response.status >= 400) {
      refused.add(params.requestId);
      missing.set(params.response.url, params.type);
    }
    if (method === 'Network.loadingFinished' && !refused.has(params.requestId)) missing.delete(asked.get(params.requestId)); // a preload may fail where the real request works
    if (method === 'Network.loadingFinished' || method === 'Network.loadingFailed') {
      busy = Math.max(0, busy - 1);
      quietSince = Date.now();
    }
    if (method === 'Network.responseReceived' && params.type === 'Document' && params.frameId === targetId)
      status = params.response.status || 200;
    if (method === 'Runtime.exceptionThrown')
      errors.add((params.exceptionDetails.exception?.description ?? params.exceptionDetails.text).split('\n')[0].slice(0, 140));
  });
  try {
    await Promise.all(['Page.enable', 'Runtime.enable', 'Network.enable'].map((m) => cdp(m)));
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: canvas ? sharp : phone ? 2 : 1, mobile: phone });
    if (finger) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await cdp('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-reduced-motion', value: 'reduce' },
        { name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' },
      ],
    });
    if (process.env.UI_CHECK_COOKIE)
      for (const pair of process.env.UI_CHECK_COOKIE.split(';')) {
        const at = pair.indexOf('=');
        if (at > 0) await cdp('Network.setCookie', { url, name: pair.slice(0, at).trim(), value: pair.slice(at + 1).trim() });
      }
    if (slow) {
      await cdp('Network.setCacheDisabled', { cacheDisabled: true });
      await cdp('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: 180_000, uploadThroughput: 84_375 });
      if (phone) await cdp('Emulation.setCPUThrottlingRate', { rate: 4 });
    }
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: WATCH_SHIFTS });
    const { errorText } = await cdp('Page.navigate', { url });
    if (errorText) throw new Error(errorText);
    const patience = slow ? 25_000 : 12_000;
    await Promise.race([load, sleep(patience)]);
    for (const end = Date.now() + (slow ? 8000 : 3000); Date.now() < end && (busy || Date.now() - quietSince < 400); ) await sleep(100);
    if (status >= 400) throw new Error(`the page answers ${status}`);

    // Without its stylesheet a page measures wrong everywhere, so it is not measured at all.
    const files = (type) => [...missing].filter(([, t]) => t === type).map(([file]) => file ?? '?');
    if (files('Stylesheet').length) throw new Error(`a stylesheet did not load: ${files('Stylesheet')[0]}`);

    // Walk down once, so what appears on the way is there; then back to the top.
    await run(`(async () => { await document.fonts.ready; const end = Math.min(document.scrollingElement.scrollHeight, 30000);
      for (let y = 0; y < end; y += innerHeight * 0.8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); }
      scrollTo({ top: 0, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 350)); })()`);
    if (canvas) {
      const full = await run('Math.min(document.scrollingElement.scrollHeight, 16000)');
      if (canvas.each && full > height) await cdp('Emulation.setDeviceMetricsOverride', { width, height: full, deviceScaleFactor: sharp, mobile: false });
    }
    // Every picture once more, from the cache: is it there, and how many pixels has it really? (A srcset hides that.)
    await run(`(async () => { const urls = new Set();
      for (const el of document.querySelectorAll('*')) { if (el.tagName === 'IMG' && el.currentSrc) urls.add(el.currentSrc);
        for (const part of [null, '::before', '::after']) for (const m of getComputedStyle(el, part).backgroundImage.matchAll(/url\\("([^"]+)"\\)/g)) urls.add(m[1]); if (urls.size > 150) break; }
      window.__uiPictures = {};
      const ask = (url) => new Promise((done) => { const i = new Image(); i.onload = () => done((window.__uiPictures[url] = [i.naturalWidth, i.naturalHeight])); i.onerror = () => done((window.__uiPictures[url] = 0)); i.src = url; });
      await Promise.race([Promise.all([...urls].map(ask)), new Promise((r) => setTimeout(r, 2500))]); })()`);
    // A drawing that lets the mouse through still lies on top of the words.
    if (canvas) await run(`(() => { const s = new CSSStyleSheet(); s.replaceSync('*{pointer-events:auto!important}svg *{pointer-events:visiblePainted!important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, s]; })()`);
    const { findings, seen, sums } = await run(`(${inPage})(${JSON.stringify({ ...config, canvas, ...(device && { touch: finger }) })})`);
    if (seen < (canvas ? 1 : 2)) throw new Error('the page is empty');

    if (feel && !canvas && (!device || [390, 1366].includes(width))) {
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
      const now = await run(`(${inFeel})(${JSON.stringify(data)})`);
      const group = loved[phone ? 390 : 1366];
      const far = Object.entries(loved.says).filter(([k]) => now[k] !== null && (now[k] < group[k][0] || now[k] > group[k][2]));
      if (far.length)
        findings.push({
          level: 'look', check: 'feel', message: `not like the ${group.pages} well-loved home pages in references/feel.md`, count: far.length,
          where: far.map(([k, says]) => `${now[k]} ${says}; theirs: ${group[k][0]} to ${group[k][2]}, the middle one ${group[k][1]}`),
        });
    }

    const shifts = await run('window.__uiShifts');
    const total = shifts.reduce((sum, s) => sum + s.v, 0);
    if (total > 0.01) {
      const worst = [...shifts].sort((a, b) => b.v - a.v).slice(0, 3);
      findings.push({
        level: total > 0.1 ? 'fix' : 'look', check: 'jumps', count: shifts.length,
        message: `things move while the page loads (score ${total.toFixed(3)})`,
        where: worst.map((s) => `${s.who.join(' + ')} at ${s.t} ms`),
      });
    }
    for (const type of ['Script', 'Font'])
      if (files(type).length)
        findings.push({ level: 'fix', check: 'files', message: `a ${type.toLowerCase()} did not load`, count: files(type).length, where: files(type).slice(0, 4) });
    for (const error of errors) findings.push({ level: 'fix', check: 'script error', message: error, count: 1, where: [] });

    // Before the pictures: they scroll down, and the logo is at the top.
    const signs = !canvas && width >= 1200 && (brandOnly || orders || selfTest) ? await run(`(${inBrand})()`) : null;
    const pictures = [];
    const save = (file, data) => {
      writeFileSync(join(folder, file), Buffer.from(data, 'base64'));
      pictures.push(join(folder, file));
    };
    if (shots && canvas) {
      const [w, h] = canvas.size;
      const areas = canvas.each
        ? await run(`[...document.querySelectorAll(${JSON.stringify(canvas.each)})].map((e) => { const b = e.getBoundingClientRect(); return [b.left + scrollX, b.top + scrollY]; })`)
        : [[0, 0]];
      const label = decodeURIComponent(new URL(url).pathname).replace(/^\/|\/$|\.html$/g, '').split('/').at(-1).replace(/[^\w-]+/g, '_') || 'post';
      for (const [i, [x, y]] of areas.entries()) {
        const name = areas.length > 1 ? `${label}-${String(i + 1).padStart(2, '0')}` : label;
        for (const [end, scale] of [['', 1], ['-phone', 390 / w / sharp]]) {
          const { data } = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x, y, width: w, height: h, scale } });
          save(`${name}${end}.png`, data);
        }
        if (grid) {
          // 72 units wide: margin 5, twelve columns with 2 between them. Red: a half and the thirds.
          await run(`(() => { const [u, w, h] = [${w} / 72, ${w}, ${h}]; const col = (w - 10 * u - 22 * u) / 12; const e = document.createElement('div'); e.id = '__ui_grid'; e.style.cssText = 'position:absolute;z-index:2147483647;pointer-events:none;overflow:hidden;left:${x}px;top:${y}px;width:' + w + 'px;height:' + h + 'px';
            const bar = (l, t, W, H, c) => '<i style="position:absolute;left:' + l + 'px;top:' + t + 'px;width:' + W + 'px;height:' + H + 'px;background:' + c + '"></i>';
            e.innerHTML = Array.from({ length: 12 }, (_, i) => bar(5 * u + i * (col + 2 * u), 5 * u, col, h - 10 * u, 'rgba(0,160,255,.22)')).join('') + [1 / 3, 1 / 2, 2 / 3].map((f) => bar(0, h * f - 1, w, 3, 'rgba(255,0,60,.8)') + bar(w * f - 1, 0, 3, h, 'rgba(255,0,60,.8)')).join('');
            document.documentElement.append(e); })()`);
          const { data } = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x, y, width: w, height: h, scale: 1 / sharp } });
          await run(`document.getElementById('__ui_grid').remove()`);
          save(`${name}-grid.png`, data);
        }
      }
    } else if (shots) {
      const steps = await run('Math.ceil(document.scrollingElement.scrollHeight / innerHeight)');
      for (let i = 0; i < Math.min(steps, shots); i += 1) {
        await run(`(async () => { scrollTo({ top: ${i} * innerHeight, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 150)); })()`);
        const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
        const { pathname, hostname } = new URL(url);
        const label = (pathname.replace(/^\/|\/$|\.html$/g, '').split('/').slice(-3).join('-') || hostname).replace(/[^\w-]+/g, '_');
        const file = join(folder, `${label}-${width}${dark ? '-dark' : ''}-${i + 1}.png`);
        writeFileSync(file, Buffer.from(data, 'base64'));
        pictures.push(file);
      }
      if (steps > shots) pictures.push(`(${steps - shots} more screens below; --shots ${steps} takes them all)`);
    }

    let kept;
    if (canvas) {
      // Is there a place where the eye can rest? Only pixels know.
      for (const [i, [x, y]] of (canvas.each ? await run(`[...document.querySelectorAll(${JSON.stringify(canvas.each)})].map((e) => { const b = e.getBoundingClientRect(); return [b.left + scrollX, b.top + scrollY]; })`) : [[0, 0]]).entries()) {
        const { data } = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x, y, width: canvas.size[0], height: canvas.size[1], scale: 390 / canvas.size[0] / sharp } });
        const seen = await run(`(${inPicture})(${JSON.stringify(data)}, 'image/png')`);
        if (before && i === 0 && !selfTest) {
          const now = same(await oldPicture(run), seen);
          kept = now.kept;
          findings.push(...now.findings);
        }
        if (seen.calm <= FULL) {
          const full = isFull(seen);
          findings.push(canvas.each ? { ...full, message: `page ${i + 1}: ${full.message}` } : full);
        }
      }
    }

    if (brandOnly) return { url, width, findings: [], pictures, signs };

    // The keyboard: every stop has to be visible.
    if (!finger && !canvas) {
      await run(`(() => { scrollTo({ top: 0, behavior: 'instant' }); document.activeElement?.blur(); window.__uiLook = new Map();
        for (const el of document.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')) window.__uiLook.set(el, ${LOOK}(el)); })()`);
      const lost = new Set();
      for (let i = 0; i < 15; i += 1) {
        for (const type of ['keyDown', 'keyUp'])
          await cdp('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
        await sleep(30);
        const where = await run(`(() => { const el = document.activeElement; if (!el || el === document.body || !window.__uiLook.has(el)) return null;
          return window.__uiLook.get(el) === ${LOOK}(el) ? el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList[0] ? '.' + el.classList[0] : '') : null; })()`);
        if (where) lost.add(where);
      }
      if (lost.size)
        findings.push({ level: 'fix', check: 'keyboard', message: 'keyboard focus cannot be seen', count: lost.size, where: [...lost].slice(0, 4) });
    }
    // Last, because it makes the letters invisible: what lies behind text on a picture or a gradient?
    const texts = await run('window.__uiOver.length');
    if (texts) {
      await run(`(() => { document.activeElement?.blur(); const sheet = new CSSStyleSheet();
        sheet.replaceSync('*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;-webkit-text-stroke-color:transparent!important;transition:none!important}text,tspan{fill:transparent!important;stroke:transparent!important}');
        const still = new CSSStyleSheet(); still.replaceSync('*,*::before,*::after{transition:none!important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, still];
        // A page that plays a scene changes its colours. So the ink is read again right before each photograph, and a place that changed in between does not count.
        window.__uiGround = (el) => { let all = ''; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); all += s.backgroundColor + s.backgroundImage + s.opacity; } return all; };
        window.__uiInk = () => { sheet.disabled = true; const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
          for (const t of window.__uiOver) { if (t.fixed && t.el.isConnected) { const s = getComputedStyle(t.el); const value = t.el instanceof SVGElement ? s.fill : s.webkitTextFillColor;
              if (value !== t.value && !value.startsWith('url')) { pen.clearRect(0, 0, 1, 1); pen.fillStyle = value; pen.fillRect(0, 0, 1, 1); const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data; if (a) t.inks = [[r, g, b, a / 255]]; t.value = value; } }
            t.ground = window.__uiGround(t.el); }
          sheet.disabled = false; };
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
        for (const { el } of window.__uiOver) for (let e = el; e; e = e.parentElement) if (getComputedStyle(e).backgroundClip === 'text') e.style.setProperty('background-image', 'none', 'important'); })()`);
      let unread = texts;
      for (let i = 0; i < 12 && unread; i += 1) {
        // The next screen that still holds such a text.
        const moved = await run(`(async () => { const next = window.__uiOver.find((t) => !t.seen); if (!next) return false; next.seen = true;
          next.el.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((r) => setTimeout(r, 120));
          const open = [...document.images].filter((m) => { const b = m.getBoundingClientRect(); return !m.complete && b.bottom > 0 && b.top < innerHeight; });
          await Promise.race([Promise.allSettled(open.map((m) => m.decode())), new Promise((r) => setTimeout(r, 1500))]); return true; })()`);
        if (!moved) break;
        const weak = (t) => t.weakest < t.need - 0.05;
        const read = async () => (await run('window.__uiInk()'), run)(`(${inPixels})(${JSON.stringify((await cdp('Page.captureScreenshot', { format: 'png' })).data)})`);
        await run('void (window.__uiBefore = [...window.__uiOver])');
        let seen = await read();
        // A page may answer the scroll late, on a slow computer above all. A fault is still there on a second photograph; a passing moment is not.
        if (seen.some(weak)) {
          await sleep(600);
          await run('void (window.__uiOver = window.__uiBefore)');
          seen = await read();
        }
        for (const t of seen) {
          if (!weak(t)) continue;
          const level = t.moving || t.weakest > t.need - 0.4 ? 'look' : 'fix';
          let item = findings.find((f) => f.level === level && f.message === HARD);
          if (!item) findings.push((item = { level, check: 'contrast', message: HARD, count: 0, where: [], rows: [] }));
          item.count += 1;
          item.rows.push([t.weakest, `${t.weakest.toFixed(1)}, needs ${t.need}: ${t.name} (picture or gradient, at its weakest place)`]);
          item.where = item.rows.sort((a, b) => a[0] - b[0]).slice(0, 6).map(([, row]) => row);
        }
        unread = await run('window.__uiOver.length');
      }
      if (unread) findings.push({ level: 'look', check: 'contrast', message: 'texts on a picture or gradient that could not be measured: read them on the screenshot', count: unread, where: await run('window.__uiOver.slice(0, 4).map((t) => t.name)') });
    }
    for (const f of findings) delete f.rows;
    const order = { fix: 0, look: 1 };
    findings.sort((a, b) => order[a.level] - order[b.level]);
    return { url, width, findings, pictures, signs, ...(kept && { kept }), ...(grid && sums && { sums }), ...(canvas && { high: await run("Math.ceil(document.body.getBoundingClientRect().height)") }) };
  } finally {
    stop();
    await browser.send('Target.disposeBrowserContext', { browserContextId }).catch(() => {});
  }
}

const folder = shots ? (outDir ? resolve(outDir) : mkdtempSync(join(tmpdir(), 'ui-check-shots-'))) : '';
if (folder) mkdirSync(folder, { recursive: true });
let browser;
const results = [];
const isPicture = (url) => url.startsWith('file:') && PHOTO[extname(new URL(url).pathname).toLowerCase()];
if (orders && urls.some(isPicture)) {
  console.error('--strict is for the page a picture is made from. A finished picture: the same command without --strict, then references/picture-slop.md.');
  process.exit(2);
}
const jobs = urls.some(isPicture)
  ? urls.map((url) => ({ url, width: 0, place: 'the size of a phone', type: isPicture(url), canvas, picture: true }))
  : canvas
  ? urls.map((url) => ({ url, width: canvas.size[0], canvas }))
  : everywhere
    ? urls.flatMap((url) => [...DEVICES.map((device) => ({ url, width: device.width, place: device.place, device })), { url, width: 0, place: 'with movement, and without scripts', trial: true }])
    : urls.flatMap((url) => widths.map((width) => ({ url, width })));
if (selfTest) jobs.push(...urls.flatMap((url) => [{ url, width: 844, device: DEVICES[2] }, { url, width: 0, trial: true }]));
for (const job of jobs) job.place ??= `${job.width}px`;
if (selfTest)
  for (const file of ['post-bad.html', 'post-loud.html', 'post-good.html'])
    jobs.push({ url: pathToFileURL(join(HERE, 'fixtures', file)).href, width: 1080, canvas: asCanvas('portrait', '.page') });
if (selfTest)
  for (const file of ['post-one.html', 'post-one-bad.html', 'post-two-bad.html'])
    jobs.push({ url: pathToFileURL(join(HERE, 'fixtures', file)).href, width: 1080, canvas: asCanvas('portrait') });
if (selfTest) for (const file of ['repair-good.jpg', 'repair-another.jpg', 'repair-empty.jpg']) jobs.push({ url: pathToFileURL(join(HERE, 'fixtures', file)).href, width: 0, place: 'the size of a phone', type: 'image/jpeg', picture: true });
if (selfTest) for (const file of ['brand.html', 'brand-look.html']) jobs.push({ url: pathToFileURL(join(HERE, 'fixtures', file)).href, width: 1366 });
const queue = [...jobs];
const until = Date.now() + DEADLINE;
try {
  browser = await Browser.start();
  await Promise.all(
    Array.from({ length: Math.min(AT_ONCE, jobs.length) }, async () => {
      for (let job; (job = queue.shift()); ) {
        const left = until - Date.now();
        let timer;
        const late = new Promise((_, fail) => (timer = setTimeout(() => fail(new Error('took too long')), Math.min(Math.max(left, 1), 60_000))));
        try {
          results.push(await Promise.race([(job.picture ? picture : job.trial ? trial : check)(browser, job), late]));
        } catch (error) {
          results.push({ ...job, error: error.message, findings: [], pictures: [] });
        } finally {
          clearTimeout(timer);
        }
      }
    }),
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
} finally {
  await browser?.close();
}

const at = (r) => jobs.findIndex((j) => j.url === r.url && j.width === r.width);
results.sort((a, b) => at(a) - at(b));

if (selfTest && browser) {
  const expected = ['edge', 'cut text', 'spacing', 'even rows', 'alignment', 'balance', 'symmetry', 'theme', 'text size', 'text sizes', 'last line', 'drawing and words', 'empty over still here', 'scene end', 'trouble left in the row', 'single step', 'uneven text', 'sentence break', 'table columns', 'out of sight', 'fonts', 'own font', 'contrast', 'field contrast', 'tap size', 'hover only', 'broken word', 'field zoom', 'bars', 'without script', 'movement', 'costly movement', 'names', 'pictures', 'raw values', 'keyboard', 'generated look', 'picture contrast', 'feel'];
  const of = (file) => results.filter((r) => r.url.endsWith(`/${file}`)).flatMap((r) => r.findings);
  const caught = new Set(of('bad.html').flatMap((f) => [f.check, ...(f.where.some((w) => w.includes('picture or gradient')) ? ['picture contrast'] : []), ...(f.message.includes("browser's own font") ? ['own font'] : []), ...(f.message.includes('sample text') ? ['field contrast'] : []), ...(f.message.includes('that says it is there') ? ['empty over still here'] : []), ...(f.message.includes('in the same row') ? ['trouble left in the row'] : [])]));
  const missed = expected.filter((c) => !caught.has(c));
  const wrong = [...of('good.html'), ...of('post-good.html'), ...of('post-one.html')];
  expected.push('post: words over the edge');
  if (!of('post-one-bad.html').some((f) => f.check === 'edge')) missed.push('post: words over the edge');
  expected.push('post: texts touch');
  if (!of('post-one-bad.html').some((f) => f.check === 'texts touch')) missed.push('post: texts touch');
  expected.push('post: tight lines');
  if (!of('post-one-bad.html').some((f) => f.check === 'tight lines')) missed.push('post: tight lines');
  const two = of('post-two-bad.html').map((f) => `${f.check}: ${f.message}`);
  for (const c of ['letters touch', 'squashed letters', 'crooked', 'outlined letters', 'pictures: picture has too few', 'pictures: picture in the background', 'sliver', 'across an edge', 'tight edge', 'spacing', 'text size', 'contrast', 'raw values', 'symmetry: centred text']) {
    expected.push(`post: ${c}`);
    if (!two.some((t) => t.startsWith(c))) missed.push(`post: ${c}`);
  }
  // A repair beside the old post: a good one, a new post, and one with hardly anything left.
  wrong.push(...of('repair-good.jpg').filter((f) => f.level === 'fix'));
  for (const [file, check] of [['repair-another.jpg', 'another post'], ['repair-empty.jpg', 'emptied']]) {
    expected.push(`repair: ${check}`);
    if (!of(file).some((f) => f.check === check)) missed.push(`repair: ${check}`);
  }
  for (const c of ['size', 'safe zone', 'text size', 'covered', 'symmetry', 'words']) {
    expected.push(`post: ${c}`);
    if (!of('post-bad.html').some((f) => f.check === c)) missed.push(`post: ${c}`);
  }
  expected.push('post: covered at the foot');
  if (!of('post-bad.html').some((f) => f.check === 'covered' && f.message.startsWith('page 2'))) missed.push('post: covered at the foot');
  for (const c of ['labels', 'icon list', 'slogan', 'letter colours', 'said again', 'full', 'fonts', 'last line', 'no picture', 'size steps', 'edges', 'small letters']) {
    expected.push(`post: ${c}`);
    if (!of('post-loud.html').some((f) => f.check === c)) missed.push(`post: ${c}`);
  }
  for (const [file, answer] of [['bad.html', 'NO'], ['brand.html', 'YES']]) {
    expected.push(`brand: ${answer}`);
    const signs = results.find((r) => r.url.endsWith(`/${file}`) && r.signs)?.signs;
    if (!signs || judge(signs).answer !== answer) missed.push(`brand: ${answer} for ${file}`);
  }
  // The same good signs on a look of our own base, unchanged: not a brand yet.
  const worn = results.find((r) => r.url.endsWith('/brand.html') && r.signs)?.signs;
  expected.push('brand: our own look');
  if (!worn || judge({ ...worn, base: { stage: '#b9dcff' } }).answer !== 'PARTLY') missed.push('brand: our own look');
  // The mark stands beside the name, without a link and without a class.
  expected.push('brand: a mark beside the name');
  if (!results.find((r) => r.url.endsWith('/brand-look.html') && r.signs)?.signs.mark) missed.push('brand: a mark beside the name');
  // The same look under another name, read from a real page.
  expected.push('brand: our own look, renamed');
  const renamed = results.find((r) => r.url.endsWith('/brand-look.html') && r.signs)?.signs;
  if (!renamed || judge(renamed).answer !== 'PARTLY') missed.push('brand: our own look, renamed');
  expected.push('brand board: our own look');
  const board = spawnSync(process.execPath, [join(HERE, 'brand-board.mjs'), join(HERE, 'fixtures/brief-look.json')], { encoding: 'utf8' });
  if (board.status !== 1 || !board.stderr.includes('direction A: this is the look "sky"') || !board.stderr.includes('direction B: this is the look "leaf"') || board.stderr.includes('direction C')) missed.push('brand board: our own look');
  // Drawings that do not do their work: an empty shape that is another shape, and a word that touches the drawing.
  const draws = spawnSync(process.execPath, [join(HERE, 'brand-board.mjs'), join(HERE, 'fixtures/brief-drawings.json')], { encoding: 'utf8', cwd: join(HERE, 'fixtures') });
  for (const [what, sign] of [['another empty shape', 'direction A: "empty" is another shape'], ['a word on the drawing', 'direction B: the word in "unit" touches'], ['the look of our base, a little changed', null]]) {
    expected.push(`brand board: ${what}`);
    if (sign ? !draws.stderr.includes(sign) || draws.stderr.includes('direction C') : !worn || judge({ ...worn, font: 'Fraunces', fontLoaded: true, base: { stage: '#123c3a' } }).answer !== 'PARTLY') missed.push(`brand board: ${what}`);
  }
  // Ground and button of a look, with another font: still that look. The same button on a ground of its own is not.
  expected.push('brand: our own ground and button, another font');
  if (borrowed('#123524', ['#d6f58a'], 'Bricolage Grotesque') !== 'leaf' || borrowed('#3a1230', ['#d6f58a'], 'Bricolage Grotesque') || borrowed('#14161c', ['#ffcf33'], 'Bricolage Grotesque')) missed.push('brand: our own ground and button, another font');
  const broken = results.filter((r) => r.error);
  // Every kind of fault that can be reported needs its order for --strict.
  for (const c of new Set(results.flatMap((r) => r.findings).filter((f) => f.level === 'fix' || GATE.has(f.check)).map((f) => f.check))) if (!RECIPES[c]) missed.push(`an order for "${c}"`);
  console.log(`planted faults found: ${expected.length - missed.length} of ${expected.length}${missed.length ? `, missed: ${missed.join(', ')}` : ''}`);
  console.log(`false alarms on the clean page: ${wrong.length}`);
  for (const f of wrong) console.log(`  ${f.check}: ${f.message}  ${f.where.join(' | ')}`);
  for (const r of broken) console.log(`could not check ${r.url} at ${r.width}: ${r.error}`);
  process.exitCode = missed.length || wrong.length || broken.length ? 1 : 0;
} else if (browser) {
  for (const r of results) r.place = jobs[at(r)].place;
  for (const r of results) if (only) r.findings = r.findings.filter((f) => f.level === only);
  if (brandOnly) {
    const words = said(config);
    for (const r of results) {
      if (r.signs) r.brand = judge(r.signs);
      if (asJson) continue;
      if (r.error) console.log(`\n== ${r.url}\nNOT CHECKED, ${r.error}`);
      else tell(r.url, r.brand, words, r.pictures[0]);
    }
    if (asJson) console.log(JSON.stringify(results, null, 2));
    else if (!words && results.some((r) => r.brand && r.brand.answer !== 'YES')) process.exitCode = 1;
  } else if (orders) {
    const done = strict(results, config.ignore);
    const signs = results.find((r) => r.signs)?.signs;
    const brand = signs && !said(config) && judge(signs);
    if (done && brand && brand.answer !== 'YES') console.log(`BRAND: ${brand.answer} (missing: ${brand.missing.join(', ')}). This is for the user to decide, not for you: run the same command with --brand in place of --strict and do what it says.`);
  }
  else if (asJson) console.log(JSON.stringify(results, null, 2));
  else
    for (const r of results) {
      const count = (level) => r.findings.filter((f) => f.level === level).length;
      console.log(`\n== ${r.url} at ${r.place}: ${r.error ? `NOT CHECKED, ${r.error}` : `${count('fix')} to fix, ${count('look')} to look at`}`);
      if (r.seen) console.log(`  ${r.seen.width} x ${r.seen.height}px, calm: ${Math.round(r.seen.calm * 100)}%, strong colours: ${r.seen.hues.map((h) => `${h.name} ${Math.round(h.share * 100)}%`).join(', ') || 'none'}\n  What its words say and whether they are true, no script can read: open it, then references/picture-slop.md`);
      for (const f of r.findings)
        console.log(`  [${f.level}] ${f.check}: ${f.message}${f.count > 1 ? ` (${f.count} times)` : ''}${f.where.length ? `\n         ${f.where.join('\n         ')}` : ''}`);
      for (const [i, sum] of (r.sums ?? []).entries()) console.log(`  sums${r.sums.length > 1 ? `, page ${i + 1}` : ''}: sizes ${sum.sizes.map((v, n) => (n ? `${v} (: ${(sum.sizes[n - 1] / v).toFixed(2)})` : v)).join('  ')} · left edges ${sum.edges.join(', ') || 'none (centred)'}`);
      const kept = r.kept ?? r.seen?.kept;
      if (kept) console.log(`  kept of the old post: colours ${percent(kept.colours)} (${percent(KEPT.colours)} or more), detail ${percent(kept.detail)} (${percent(KEPT.detail)} or more). Whether the photo, the logo and every fact are still there, only your eyes can say`);
      if (r.pictures.length) console.log(`  pictures:\n         ${r.pictures.join('\n         ')}`);
    }
  if (results.some((r) => r.error)) process.exitCode = 2;
  else if (results.some((r) => r.findings.some((f) => f.level === 'fix' || (orders && GATE.has(f.check))))) process.exitCode = 1;
}
