#!/usr/bin/env node
// Opens pages in a hidden Chrome or Edge at a phone and a laptop width, measures them (in-page.js), presses Tab,
// measures text on pictures and gradients by its pixels (pixels.js), records what jumps while loading, and saves screenshots. Needs Node 22+ and a browser; installs nothing.
//
//   node measure.mjs <url or .html file> [more pages] [options]
//     --widths 390,1366    widths to open (add 320 for the narrowest phone, 1920 for a wide screen)
//     --dark               dark mode
//     --slow               slow connection and phone processor, to see what jumps while loading
//     --feel               compare the first screen with home pages people love (references/feel.md); for pages that introduce something
//     --strict             for agents that follow orders: three tasks at a time, then PASS or FAIL (references/simple-agents.md)
//     --only fix           leave out the "look" lines
//     --shots 4            screens to photograph for each page and width (0: none)
//     --out <folder>       where the pictures go (default: a new folder in the temp folder)
//     --json               the result as JSON
//     --post <format>      a picture for a post: portrait, square, story, reel, x, link, youtube … (formats.json) or 1080x1350
//     --each <selector>    with --post: every match is one page of a carousel
//     --sharp 2            with --post: draw it this many times larger
//     --self-test          check this script on its own two test pages
//   A page behind a sign-in: put its cookie in the environment variable UI_CHECK_COOKIE ("name=value; name2=value").
//   .ui-check.json in the current folder sets the project's own rules:
//     { "scale": [4, 8, 12, 16, 24], "minText": 12, "minTap": 24, "ignore": [".chart"] }
// Exit code: 0 nothing to fix, 1 something to fix, 2 a page could not be checked.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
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
const orders = has('--strict');
const only = take('--only', '');
const shots = Number(take('--shots', selfTest ? '0' : '4'));
const widths = take('--widths', '390,1366').split(',').map(Number);
const outDir = take('--out', '');
const post = take('--post', '');
const each = take('--each', '');
const sharp = Number(take('--sharp', '1'));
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
const unknown = args.find((a) => a.startsWith('--'));
const pages = selfTest ? ['bad.html', 'good.html'].map((f) => join(HERE, 'fixtures', f)) : args;
if (unknown || !pages.length || widths.some((w) => !(w >= 200)) || !(shots >= 0)) {
  console.error(unknown ? `Unknown option ${unknown}` : 'Usage: node measure.mjs <url or .html file> [--widths 390,1366] [--dark] [--slow]');
  process.exit(2);
}
const urls = pages.map((p) => (/^https?:|^file:/.test(p) ? p : pathToFileURL(resolve(p)).href));
const configFile = resolve('.ui-check.json');
const config = !selfTest && existsSync(configFile) ? JSON.parse(readFileSync(configFile, 'utf8')) : {};
const source = (file) => readFileSync(join(HERE, file), 'utf8').replace(/^(?:\/\/.*\r?\n)+/, '').trim();
const inPage = source('in-page.js');
const inPixels = source('pixels.js');
const inFeel = source('feel.js');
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

async function check(browser, { url, width, canvas }) {
  const phone = !canvas && width <= 600;
  const height = canvas ? canvas.size[1] : phone ? 844 : 768;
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
    if (method === 'Network.responseReceived' && params.response.status >= 400) missing.set(params.response.url, params.type);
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
    const { findings, seen } = await run(`(${inPage})(${JSON.stringify({ ...config, canvas })})`);
    if (seen < 2) throw new Error('the page is empty');

    if (feel && !canvas) {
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

    // The keyboard: every stop has to be visible.
    if (!phone && !canvas) {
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
        sheet.replaceSync('*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important}');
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
        const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
        for (const t of await run(`(${inPixels})(${JSON.stringify(data)})`)) {
          if (t.weakest >= t.need - 0.05) continue;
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
    return { url, width, findings, pictures };
  } finally {
    stop();
    await browser.send('Target.disposeBrowserContext', { browserContextId }).catch(() => {});
  }
}

const folder = shots ? (outDir ? resolve(outDir) : mkdtempSync(join(tmpdir(), 'ui-check-shots-'))) : '';
if (folder) mkdirSync(folder, { recursive: true });
let browser;
const results = [];
const jobs = canvas ? urls.map((url) => ({ url, width: canvas.size[0], canvas })) : urls.flatMap((url) => widths.map((width) => ({ url, width })));
if (selfTest)
  for (const file of ['post-bad.html', 'post-good.html'])
    jobs.push({ url: pathToFileURL(join(HERE, 'fixtures', file)).href, width: 1080, canvas: asCanvas('portrait', '.page') });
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
          results.push(await Promise.race([check(browser, job), late]));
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
  const expected = ['edge', 'cut text', 'spacing', 'even rows', 'alignment', 'balance', 'symmetry', 'theme', 'text size', 'text sizes', 'last line', 'table columns', 'out of sight', 'fonts', 'own font', 'contrast', 'field contrast', 'tap size', 'names', 'pictures', 'raw values', 'keyboard', 'generated look', 'picture contrast', 'feel'];
  const of = (file) => results.filter((r) => r.url.endsWith(`/${file}`)).flatMap((r) => r.findings);
  const caught = new Set(of('bad.html').flatMap((f) => [f.check, ...(f.where.some((w) => w.includes('picture or gradient')) ? ['picture contrast'] : []), ...(f.message.includes("browser's own font") ? ['own font'] : []), ...(f.message.includes('sample text') ? ['field contrast'] : [])]));
  const missed = expected.filter((c) => !caught.has(c));
  const wrong = [...of('good.html'), ...of('post-good.html')];
  for (const c of ['size', 'safe zone', 'text size', 'covered', 'symmetry', 'words']) {
    expected.push(`post: ${c}`);
    if (!of('post-bad.html').some((f) => f.check === c)) missed.push(`post: ${c}`);
  }
  const broken = results.filter((r) => r.error);
  // Every kind of fault that can be reported needs its order for --strict.
  for (const c of new Set(results.flatMap((r) => r.findings).filter((f) => f.level === 'fix' || GATE.has(f.check)).map((f) => f.check))) if (!RECIPES[c]) missed.push(`an order for "${c}"`);
  console.log(`planted faults found: ${expected.length - missed.length} of ${expected.length}${missed.length ? `, missed: ${missed.join(', ')}` : ''}`);
  console.log(`false alarms on the clean page: ${wrong.length}`);
  for (const f of wrong) console.log(`  ${f.check}: ${f.message}  ${f.where.join(' | ')}`);
  for (const r of broken) console.log(`could not check ${r.url} at ${r.width}: ${r.error}`);
  process.exitCode = missed.length || wrong.length || broken.length ? 1 : 0;
} else if (browser) {
  for (const r of results) if (only) r.findings = r.findings.filter((f) => f.level === only);
  if (orders) strict(results, config.ignore);
  else if (asJson) console.log(JSON.stringify(results, null, 2));
  else
    for (const r of results) {
      const count = (level) => r.findings.filter((f) => f.level === level).length;
      console.log(`\n== ${r.url} at ${r.width}px: ${r.error ? `NOT CHECKED, ${r.error}` : `${count('fix')} to fix, ${count('look')} to look at`}`);
      for (const f of r.findings)
        console.log(`  [${f.level}] ${f.check}: ${f.message}${f.count > 1 ? ` (${f.count} times)` : ''}${f.where.length ? `\n         ${f.where.join('\n         ')}` : ''}`);
      if (r.pictures.length) console.log(`  pictures:\n         ${r.pictures.join('\n         ')}`);
    }
  if (results.some((r) => r.error)) process.exitCode = 2;
  else if (results.some((r) => r.findings.some((f) => f.level === 'fix' || (orders && GATE.has(f.check))))) process.exitCode = 1;
}
