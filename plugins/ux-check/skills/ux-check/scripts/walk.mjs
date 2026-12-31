#!/usr/bin/env node
// Walks through a site the way a visitor can: opens the start page in a hidden browser, follows the site's own links,
// and writes down every page as a numbered wireframe with one picture for each screen. It never clicks, types or
// sends a form. Needs Node 22+ and Chrome or Edge; installs nothing.
//
//   node walk.mjs <url or .html file> [options]
//     --goal pricing/      the page where the visitor should end: prints the shortest way there and what it costs
//     --pages 10           stop after this many pages
//     --widths 390         widths to photograph (the words are read at the first one)
//     --shots 6            screens to photograph for each page (0: none)
//     --serve <folder>     show a built site from this folder on this computer; the start page may then be left out
//   Write paths without the first slash (pricing/): Git Bash on Windows turns /pricing/ into a folder of its own.
//     --out <folder>       where everything goes (default: a new folder in the temp folder)
//     --self-test          check this script on its own two small sites
//   A site behind a sign-in: put its cookie in the environment variable UX_CHECK_COOKIE ("name=value; name2=value").
// Exit code: 0 done, 2 a page could not be read.
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Browser, sleep } from './browser.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const DEADLINE = 100_000;
const AT_ONCE = 3;
const args = process.argv.slice(2);
const take = (flag, fallback) => {
  const at = args.indexOf(flag);
  return at < 0 ? fallback : args.splice(at, 2)[1];
};
const selfTest = args.includes('--self-test') && args.splice(args.indexOf('--self-test'), 1).length > 0;
const goal = take('--goal', '').replace(/#.*$/, '').replace(/^(?!\/|$)/, '/');
const most = Number(take('--pages', '10'));
const widths = take('--widths', '390').split(',').map(Number);
const shots = Number(take('--shots', '6'));
const serve = take('--serve', '');
const outDir = take('--out', '');
const bad = args.find((a) => a.startsWith('--'));
if (serve && !args.length) args.push('');
if (bad || (!selfTest && args.length !== 1) || !(most > 0) || !(shots >= 0) || widths.some((w) => !(w >= 200))) {
  console.error(bad ? `Unknown option ${bad}` : 'Usage: node walk.mjs <url or .html file> [--goal pricing/] [--pages 10] [--serve <folder>]');
  process.exit(2);
}
const readPage = readFileSync(join(HERE, 'read-page.js'), 'utf8').replace(/^(?:\/\/.*\r?\n)+/, '').trim();

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
/** Shows one folder on this computer only. */
async function serveFolder(folder) {
  const root = resolve(folder);
  const server = createServer((req, res) => {
    let file = resolve(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (file !== root && !file.startsWith(root + sep)) return res.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

async function visit(browser, { url, name, hashes }, folder) {
  const { browserContextId } = await browser.send('Target.createBrowserContext');
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
  const cdp = (method, params) => browser.send(method, params, sessionId);
  const run = async (expression) => {
    const { result, exceptionDetails } = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  let loaded;
  let status = 200;
  let type = 'text/html';
  const load = new Promise((done) => (loaded = done));
  const stop = browser.on(({ method, params, sessionId: from }) => {
    if (from !== sessionId) return;
    if (method === 'Page.loadEventFired') loaded();
    if (method === 'Network.responseReceived' && params.type === 'Document') {
      status = params.response.status || 200;
      type = params.response.mimeType;
    }
  });
  const size = (width) => cdp('Emulation.setDeviceMetricsOverride', { width, height: width <= 600 ? 844 : 768, deviceScaleFactor: 1, mobile: width <= 600 });
  try {
    await Promise.all(['Page.enable', 'Network.enable'].map((m) => cdp(m)));
    await size(widths[0]);
    await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    for (const pair of (process.env.UX_CHECK_COOKIE ?? '').split(';')) {
      const at = pair.indexOf('=');
      if (at > 0) await cdp('Network.setCookie', { url, name: pair.slice(0, at).trim(), value: pair.slice(at + 1).trim() });
    }
    const { errorText } = await cdp('Page.navigate', { url });
    if (errorText) throw new Error(errorText);
    await Promise.race([load, sleep(12_000)]);
    if (status >= 400) throw new Error(`the page answers ${status}`);
    if (!/html/.test(type)) throw new Error(`not a page (${type})`);
    const settle = `(async () => { await document.fonts.ready; const end = Math.min(document.scrollingElement.scrollHeight, 30000);
      for (let y = 0; y < end; y += innerHeight * 0.8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); }
      scrollTo({ top: 0, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 300)); })()`;
    await run(settle);
    const page = await run(`(${readPage})()`);
    if (!page.lines.length) throw new Error('the page is empty');
    const pictures = [];
    for (const width of shots ? widths : []) {
      if (width !== widths[0]) {
        await size(width);
        await run(settle);
      }
      const screens = await run('Math.ceil(document.scrollingElement.scrollHeight / innerHeight)');
      for (let i = 0; i < Math.min(screens, shots); i += 1) {
        await run(`(async () => { scrollTo({ top: ${i} * innerHeight, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 120)); })()`);
        const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
        const file = join(folder, `${name}-${width}-${i + 1}.png`);
        writeFileSync(file, Buffer.from(data, 'base64'));
        pictures.push(file);
      }
    }
    // A link to a place inside the page (#form) does not open at the top: one picture of what it opens on.
    if (shots && hashes.size) await size(widths[0]);
    for (const hash of [...hashes].filter((h) => h.slice(1) in page.places).slice(0, 3)) {
      await run(`(async () => { document.getElementById(${JSON.stringify(hash.slice(1))}).scrollIntoView({ behavior: 'instant' }); await new Promise((r) => setTimeout(r, 200)); })()`);
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
      const file = join(folder, `${name}-${widths[0]}-at-${hash.slice(1).replace(/[^\w-]/g, '_')}.png`);
      writeFileSync(file, Buffer.from(data, 'base64'));
      pictures.push(file);
    }
    return { ...page, pictures };
  } finally {
    stop();
    await browser.send('Target.disposeBrowserContext', { browserContextId }).catch(() => {});
  }
}

const EMPTY = new Set('a an and are at be for from get go here how in is it its more my now of on or our see that the this to try us we what with you your learn read show view open find out all'.split(' '));
const words = (text) => (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => !EMPTY.has(w)).map((w) => w.slice(0, 5));
const short = (url) => decodeURIComponent(new URL(url).pathname);
// A server shows a folder's index.html; a browser opening the folder itself would show a list of the files on the disk.
const clean = (url) => (url.startsWith('file:') ? url.replace(/\/$/, '/index.html') : url.replace(/\/index\.html$/, '/'));
const hashOf = (link) => (link.hash?.length > 1 ? decodeURIComponent(link.hash) : '');
/** The first lines a visitor reads after pressing the link: at its #place, or at the top of the page. */
const landing = (page, hash) => {
  const at = hash ? page.places[hash.slice(1)] : undefined;
  return at === undefined ? page.lines.filter((l) => l.zone === 'main') : page.lines.slice(at);
};
/** Questions a page asks: radio buttons of one name are one. */
const asks = (page) => [...new Map(page.lines.filter((l) => l.ask).map((l) => [l.ask.name, l.ask])).values()];

/** What can be counted. Whether it matters is for the reader of the report to judge. */
function remarks(pages, routes, goal) {
  const notes = [];
  const byUrl = new Map(pages.map((p) => [p.url, p]));
  const places = new Map();
  for (const p of pages) {
    const main = p.lines.filter((l) => l.zone === 'main');
    const actions = main.filter((l) => l.kind === 'button' || l.links.length);
    if (!main.some((l) => l.kind === 'button' || l.links.some((k) => k.out || !k.here)))
      notes.push(['dead end', `${p.path}: nothing in the page leads on`]);
    if (actions.length && !actions.some((l) => l.screen === 1)) notes.push(['first screen', `${p.path}: nothing to press on the first screen`]);
    if (!main.some((l) => l.kind === 'h1')) notes.push(['headline', `${p.path}: no main headline`]);
    for (const l of main) {
      if (/^h[1-4]$/.test(l.kind) && /^(it|its|this|that|these|those|they|them)\b/i.test(l.text))
        notes.push(['pointing word', `${p.path}: "${l.text}" starts with a word that points back; someone who skims has not read what it points to`]);
      for (const k of l.links) {
        const to = k.to && clean(k.to);
        const hash = hashOf(k);
        const next = byUrl.get(to);
        if (next && hash && !next.ids.includes(hash.slice(1)))
          notes.push(['missing place', `${p.path}: "${k.label}" points to ${hash} on ${next.path}, and there is no such place`]);
        if (!to || (k.here && !hash) || !k.label || k.label.length > 80) continue;
        const key = k.label.toLowerCase();
        if (!places.has(key)) places.set(key, new Set());
        places.get(key).add(to + hash);
        if (!next || (next.clicks === 0 && !hash)) continue; // the way home promises nothing
        const promise = words(k.label);
        const first = landing(next, hash);
        // Someone who lands in the middle of a page sees neither its headline nor, often, its title.
        const kept = new Set(words(`${hash ? '' : next.title} ${first.slice(0, 6).map((x) => x.text).join(' ')}`));
        if (!promise.length) notes.push(['promise', `${p.path}: "${k.label}" does not say where it leads (${next.path})`]);
        else if (!promise.some((w) => kept.has(w)))
          notes.push(['promise', `${p.path}: "${k.label}" leads to ${next.path}${hash}, where the first words are "${first[0]?.text.slice(0, 70)}"`]);
      }
    }
  }
  for (const [label, where] of places) if (where.size > 1 && words(label).length) notes.push(['one name, two places', `"${label}" leads to ${[...where].map((u) => short(u) + decodeURIComponent(new URL(u).hash)).join(' and ')}`]);
  if (goal && !routes.goal) notes.push(['goal', `no way to ${goal} found from the start page`]);
  return [...new Map(notes.map((n) => [n.join(), n])).values()];
}

const asText = (p) => {
  const out = [`# ${p.path}  "${p.title}"`, `${p.screens} screens at ${widths[0]} px${p.closed ? `, ${p.closed} closed parts not read` : ''}`];
  for (const hash of p.hashes) if (p.places[hash.slice(1)] !== undefined) out.push(`links to ${hash} open on screen ${landing(p, hash)[0].screen}: "${landing(p, hash)[0].text.slice(0, 70)}"`);
  out.push('');
  const link = (l) => l.links.map((k) => ` -> ${k.out ? `[${k.out}]` : k.here ? `here${k.hash}` : short(k.to) + k.hash}`).join('');
  for (const zone of ['header', 'main', 'footer']) {
    const lines = p.lines.filter((l) => l.zone === zone);
    if (!lines.length) continue;
    if (zone !== 'main') {
      out.push(`${zone.toUpperCase()}: ${lines.map((l) => l.text).join(' | ').slice(0, 700)}`, '');
      continue;
    }
    let screen = 0;
    lines.forEach((l, i) => {
      if (l.screen > screen) out.push(`--- screen ${(screen = l.screen)}`);
      out.push(`${String(i + 1).padStart(3)} [${l.kind}] ${l.text}${link(l)}`);
    });
    out.push('');
  }
  return out.join('\n');
};

async function walk(browser, start, folder, goal) {
  const first = clean(start);
  const pages = new Map();
  const failed = [];
  const waiting = [{ url: first, clicks: 0, from: null, label: '', hash: '', hashes: new Set() }];
  const known = new Map([[first, waiting[0]]]);
  // Local files: only pages in the folder of the first one, never the rest of the disk.
  const outside = (to) => to.startsWith('file:') && !(to.startsWith(new URL('.', first).href) && /\.html?$/i.test(to));
  const until = Date.now() + DEADLINE;
  const names = new Set();
  while (waiting.length && pages.size + failed.length < most && Date.now() < until) {
    const batch = waiting.splice(0, Math.min(AT_ONCE, most - pages.size - failed.length));
    await Promise.all(
      batch.map(async (job) => {
        let name = short(job.url).replace(/^\/|\/$|\.html$/g, '').split('/').slice(-2).join('-').replace(/[^\w-]+/g, '_') || 'start';
        while (names.has(name)) name += '_';
        names.add(name);
        let timer;
        const late = new Promise((_, fail) => (timer = setTimeout(() => fail(new Error('took too long')), 45_000)));
        try {
          const page = await Promise.race([visit(browser, { ...job, name }, folder), late]);
          pages.set(job.url, { ...job, ...page, name, path: short(job.url) });
        } catch (error) {
          failed.push({ ...job, error: error.message });
        } finally {
          clearTimeout(timer);
        }
      }),
    );
    for (const job of batch)
      // The page's own links first: the way to the goal is then told by its button, not by the menu.
      for (const l of [...(pages.get(job.url)?.lines ?? [])].sort((a, b) => Number(b.zone === 'main') - Number(a.zone === 'main')))
        for (const k of l.links) {
          const to = k.to && clean(k.to);
          const hash = hashOf(k);
          if (hash && known.has(to)) known.get(to).hashes.add(hash);
          if (!to || known.has(to) || outside(to) || /log-?out|sign-?out|delete|unsubscribe/i.test(to) || /\.(?!html?$)[a-z0-9]{2,5}$/i.test(to)) continue;
          const next = { url: to, clicks: job.clicks + 1, from: job.url, label: k.label, hash, hashes: new Set(hash ? [hash] : []), inMain: l.zone === 'main' };
          known.set(to, next);
          waiting.push(next);
        }
    // What the page itself offers comes before what its menu offers.
    waiting.sort((a, b) => a.clicks - b.clicks || Number(b.inMain) - Number(a.inMain));
  }
  const list = [...pages.values()].sort((a, b) => a.clicks - b.clicks);
  const routes = {};
  const end = goal && list.find((p) => p.path.replace(/\/$/, '') === goal.replace(/\/$/, ''));
  if (end) {
    routes.goal = [];
    for (let p = end; p; p = p.from && pages.get(p.from)) routes.goal.unshift(p.from ? `"${p.label}" -> ${p.path}${p.hash}` : p.path);
    const questions = asks(end);
    const names = new Map();
    for (const p of list) for (const l of p.lines) for (const k of l.links) if (k.label && !k.here && k.to && clean(k.to) === end.url) names.set(k.label, (names.get(k.label) ?? 0) + 1);
    routes.cost = `${routes.goal.length - 1} click${routes.goal.length === 2 ? '' : 's'}, then ${questions.length} questions (${questions.filter((q) => q.needed).length} needed, ${questions.filter((q) => q.typed).length} to type)`;
    routes.names = [...names].sort((a, b) => b[1] - a[1]).map(([label, times]) => `"${label}" ${times}x`).join(', ');
  }
  return { list, failed, left: waiting.length, routes, notes: remarks(list, routes, goal) };
}

const folder = outDir ? resolve(outDir) : mkdtempSync(join(tmpdir(), 'ux-check-walk-'));
mkdirSync(folder, { recursive: true });
let browser;
let host;
try {
  browser = await Browser.start();
  if (selfTest) {
    host = await serveFolder(join(HERE, 'fixtures'));
    const [poor, fine] = await Promise.all(['bad', 'good'].map((n) => {
      const sub = join(folder, n);
      mkdirSync(sub, { recursive: true });
      return walk(browser, `${host.base}/${n}/`, sub, `/${n}/start.html`);
    }));
    // Links to a folder, to the folder above and to the disk itself: only the two pages of this site may be opened.
    mkdirSync(join(folder, 'local'), { recursive: true });
    const local = await walk(browser, pathToFileURL(join(HERE, 'fixtures/local/index.html')).href, join(folder, 'local'), '');
    const strays = local.list.length !== 2 || local.failed.length > 0;
    console.log(`local files: ${strays ? `opened ${[...local.list.map((p) => p.path), ...local.failed.map((f) => f.url)].join(', ')}` : 'stayed in their folder'}`);
    const wanted = ['dead end', 'first screen', 'headline', 'pointing word', 'promise', 'missing place', 'one name, two places'];
    const got = new Set(poor.notes.map(([kind]) => kind));
    const missed = wanted.filter((w) => !got.has(w));
    const all = fine.list.flatMap((p) => p.lines.map((l) => l.text)).join('\n');
    const lost = ['Save an hour a day.', 'Start today', 'Your email (needed)', 'One row in the drawing', 'You can stop at any time.'].filter((t) => !all.includes(t));
    console.log(`planted faults found: ${wanted.length + 2 - missed.length} of ${wanted.length + 2}${missed.length ? `, missed: ${missed.join(', ')}` : ''}`);
    console.log(`false alarms on the good site: ${fine.notes.length}${fine.notes.map((n) => `\n  ${n.join(': ')}`).join('')}`);
    console.log(`words lost on the good site: ${lost.length}${lost.map((t) => `\n  ${t}`).join('')}`);
    // A button to a place inside a page is kept or broken by the words there, not by the top of that page.
    if (!poor.notes.some(([kind, text]) => kind === 'promise' && text.includes('b.html#form, where the first words are "Tell us about you"'))) missed.push('promise at a place');
    if (!fine.routes.cost?.startsWith('1 click, then 2 questions (1 needed, 1 to type)')) missed.push(`cost of the way (${fine.routes.cost})`);
    const hidden = all.includes('hidden sentence');
    if (hidden) console.log('read a sentence nobody can see');
    console.log(`pages: ${poor.list.length} and ${fine.list.length}, could not read ${poor.failed.length + fine.failed.length}`);
    process.exitCode = missed.length || strays || fine.notes.length || lost.length || hidden || fine.list.length !== 2 || poor.failed.length + fine.failed.length ? 1 : 0;
  } else {
    if (serve) host = await serveFolder(serve);
    const start = host ? `${host.base}/${args[0].replace(/^\//, '')}` : /^https?:|^file:/.test(args[0]) ? new URL(args[0]).href.split(/[?#]/)[0] : pathToFileURL(resolve(args[0])).href;
    const { list, failed, left, routes, notes } = await walk(browser, start, folder, goal);
    console.log(`Everything is in ${folder}\n\nPAGES (clicks from the start)`);
    for (const p of list) {
      writeFileSync(join(folder, `${p.name}.txt`), asText(p));
      const main = p.lines.filter((l) => l.zone === 'main');
      console.log(`  ${p.clicks}  ${p.path}  ${p.screens} screens, ${main.length} lines, ${asks(p).length} questions  ${p.name}.txt  "${main.find((l) => l.kind === 'h1')?.text ?? p.title}"`);
      if (shots && p.screens > shots) console.log(`       (${p.screens - shots} screens without a picture; --shots ${p.screens} takes them all)`);
    }
    if (left) console.log(`  ${left} more pages found and not opened; --pages takes more`);
    if (routes.goal) console.log(`\nSHORTEST WAY TO THE GOAL\n  ${routes.goal.join('  ')}\n  It costs: ${routes.cost}\n  Links to it are called: ${routes.names}`);
    if (notes.length) console.log(`\nTO JUDGE\n${notes.map(([kind, text]) => `  [${kind}] ${text}`).join('\n')}`);
    for (const f of failed) console.log(`\nNOT READ ${f.url}: ${f.error}`);
    if (failed.length || !list.length) process.exitCode = 2;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
} finally {
  host?.server.close();
  host?.server.closeAllConnections();
  await browser?.close();
}
