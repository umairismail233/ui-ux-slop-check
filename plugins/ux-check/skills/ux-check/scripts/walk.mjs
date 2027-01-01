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
//     --compare <old page>  instead of walking: what the old version says and the new one does not, and the other way round
//                           (names, numbers, prices, dates, addresses, links, questions)
//     --strict             for agents that follow orders: three tasks at a time, then PASS or FAIL.
//                           .ux-check.json in the current folder may hold what the author has confirmed: { "allow": ["12 of 14 teams"] }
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
const SMALL_PHONE = { width: 360, height: 640 };
const args = process.argv.slice(2);
const take = (flag, fallback) => {
  const at = args.indexOf(flag);
  return at < 0 ? fallback : args.splice(at, 2)[1];
};
const selfTest = args.includes('--self-test') && args.splice(args.indexOf('--self-test'), 1).length > 0;
const goal = take('--goal', '').replace(/#.*$/, '').replace(/^(?!\/|$)/, '/');
const most = Number(take('--pages', '10'));
const widths = take('--widths', '390').split(',').map(Number);
const shots = Number(take('--shots', args.includes('--compare') ? '0' : '6'));
const serve = take('--serve', '');
const orders = args.includes('--strict') && args.splice(args.indexOf('--strict'), 1).length > 0;
const outDir = take('--out', '');
const compare = take('--compare', '');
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
  let quietSince = Date.now();
  const open = new Set();
  const load = new Promise((done) => (loaded = done));
  const stop = browser.on(({ method, params, sessionId: from }) => {
    if (from !== sessionId) return;
    if (method === 'Network.requestWillBeSent') open.add(params.requestId);
    if (method === 'Network.loadingFinished' || method === 'Network.loadingFailed') {
      open.delete(params.requestId);
      quietSince = Date.now();
    }
    if (method === 'Page.loadEventFired') loaded();
    if (method === 'Network.responseReceived' && params.type === 'Document' && params.frameId === targetId) {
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
    // Many pages arrive empty and fill themselves: wait until the network is quiet and nothing says "Loading" any more.
    for (const end = Date.now() + 3000; Date.now() < end && (open.size || Date.now() - quietSince < 400); ) await sleep(100);
    const filling = `(() => { const t = document.body?.innerText.trim() ?? ''; return t.length < 40 || /^\\s*(loading|please wait|one moment)\\b[\\s.…]*$/im.test(t); })()`;
    for (const end = Date.now() + 5000; Date.now() < end && (await run(filling)); ) await sleep(250);
    const settle = `(async () => { await document.fonts.ready; const end = Math.min(document.scrollingElement.scrollHeight, 30000);
      for (let y = 0; y < end; y += innerHeight * 0.8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); }
      scrollTo({ top: 0, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 300)); })()`;
    await run(settle);
    const page = await run(`(${readPage})()`);
    if (!page.lines.length) throw new Error('the page is empty');
    page.unfilled = await run(filling);
    // Does the button of the first screen still show on a small phone, with the browser's own bars taking their part?
    if (widths[0] <= 600) {
      await cdp('Emulation.setDeviceMetricsOverride', { ...SMALL_PHONE, deviceScaleFactor: 1, mobile: true });
      await sleep(200);
      page.small = (await run(`(${readPage})()`)).lines.filter((l) => l.zone === 'main' && l.kind === 'button').map((l) => ({ text: l.text, y: l.y }));
      await size(widths[0]);
      await sleep(100);
    }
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
// The browser writes a Windows drive as D:, a terminal often as d:. Without one spelling every link looks like another disk.
const clean = (url) => (url.startsWith('file:') ? url.replace(/\/$/, '/index.html').replace(/^file:\/\/\/[a-z]:/, (drive) => `file:///${drive.at(-2).toUpperCase()}:`) : url.replace(/\/index\.html$/, '/'));
const hashOf = (link) => (link.hash?.length > 1 ? decodeURIComponent(link.hash) : '');
/** The first lines a visitor reads after pressing the link: at its #place, or at the top of the page. */
const landing = (page, hash) => {
  const at = hash ? page.places[hash.slice(1)] : undefined;
  return at === undefined ? page.lines.filter((l) => l.zone === 'main') : page.lines.slice(at);
};
/** Questions a page asks: radio buttons of one name are one. */
const asks = (page) => [...new Map(page.lines.filter((l) => l.ask).map((l) => [l.ask.name, l.ask])).values()];

const STOCK = /\b(unlock(s|ing)?|revolutioni[sz]\w+|seamless(ly)?|cutting[- ]edge|state[- ]of[- ]the[- ]art|empower(s|ing)?|elevate(s)?|supercharge(s|d)?|next[- ]gen(eration)?|all[- ]in[- ]one|peace of mind|blazing(ly)?[- ]fast|game[- ]chang\w+|world[- ]class|best[- ]in[- ]class|harness the power|take your [\w ]{2,30} to the next level|transform (your|the way)|the future of|effortless(ly)?|robust|leverage|synergy)\b/gi;
const CLAIM = /(\b\d[\d,.]*\s?(k|m|million|billion|thousand)?\+|\b\d+(\.\d+)?x\b(?! ?\d)|#1\b|\bnumber one\b|\b\d{2,3}(\.\d+)?\s?%(?! (off|discount|vat|tax|deposit))|\b(trusted|loved|used) by\b)/i;
const SOURCE = /\b(source|study|survey|according to|research|measured|report|as of|since (19|20)\d\d|counted)\b/i;
const PRESSURE = /\b(don['’]?t miss|hurry|last chance|act now|before it['’]?s too late|limited[- ]time|ends (soon|today|tonight)|only \d+ (\w+ )?(left|remaining)|selling fast)\b/i;
const UNFINISHED = /[Ll]orem ipsum|\[(?:[Yy]our|[Ii]nsert|[Aa]dd|[Cc]ompany|[Nn]ame|[Cc]ity|[Dd]ate)\b[^\]]{0,40}\]|\b[Rr]eplace this text\b|^(?:Certainly|Sure|Of course)[!,.] Here(?: is|['’]s)\b|\bTODO\b|\bTBD\b|\[NEED|\[object Object\]|\{\{|\bundefined\b|\bNaN\b|your (text|headline|title) (goes )?here/;
const VAGUE = /^(learn|read|see|find out|discover|show) more\b.{0,3}$|^(click|tap|press) here$|^(submit|more|here|ok|go|send)$/i;
// A note from the author to the writer that ended up on the page.
const DOWN = /\b(has|have|had|with|are|is) (no|zero) (customers?|clients?|users?|reviews?|testimonials?|proof|numbers|results|figures)\b|\bno (customers?|clients?|users?|reviews?|testimonials?)\b[^.]{0,30}\byet\b|\b(isn['’]?t|is not|not) (finished|built|ready) yet\b/i;
const SMALL = new Set('about after again also because been before being could does each every from have here into just made make makes more most much only other over same some such than that their them then there these they this those very want what when where which while will with would your yours'.split(' '));
/** The words of a line that carry its meaning, without their endings. */
const core = (text) => new Set((text.toLowerCase().match(/\p{L}{3,}/gu) ?? []).filter((w) => !SMALL.has(w) && !/^(the|and|for|you|our|are|has|was|its|can|who|not|but|all|any|one|how|out|get|had|his|her)$/.test(w)).map((w) => w.replace(/(ing|ed|es|s)$/, '')));
// Letters most readers know. Everything else has to be spelled out once on the page.
const KNOWN = new Set('KB MB GB TB AI PDF FAQ OK US USA UK EU UAE TV PC ID GPS SMS CEO HR IT AM PM USD EUR GBP PKR AED NEW FREE BETA NEED TODO TBD WWW HTML CSS APP MIT DIY VIP BBC NASA UTC GMT CET IOS II III IV'.split(' '));
/** Signs in the wording that a machine can count, English pages only. All of them are allowed; the reader decides. */
function wording(p, main) {
  if (p.unfilled) return [['not finished', `${p.path}: still empty or "Loading" after waiting; what is written here may be missing words`]];
  const found = [];
  const quote = (l) => `"${l.text.slice(0, 70)}"`;
  const several = (kind, lines, why) => lines.length && found.push([kind, `${p.path}: ${why}: ${lines.slice(0, 4).map(quote).join(', ')}${lines.length > 4 ? ` and ${lines.length - 4} more` : ''}`]);
  several('unfinished', main.filter((l) => UNFINISHED.test(l.text)), 'text that was not meant to be seen');
  if (p.lang && !/^en/i.test(p.lang)) return found;
  const stock = main.filter((l) => l.text.match(STOCK));
  if (stock.length > 1 || stock.some((l) => l.kind === 'h1')) several('fits any company', stock, 'words that every company uses; would it still fit with a competitor\'s name?');
  several('says who', main.filter((l, i) => CLAIM.test(l.text) && !l.ask && !l.links.length && !SOURCE.test(l.text) && !main.slice(i + 1, i + 4).some((n) => SOURCE.test(n.text) || n.links.some((k) => k.out))), 'a number or claim without a source beside it');
  several('pressure', main.filter((l) => PRESSURE.test(l.text)), 'hurries the reader; only when it is true');
  several('talks itself down', main.filter((l) => l.kind !== 'field' && DOWN.test(l.text)), 'tells the reader what is missing');
  const told = main.filter((l) => l.kind === 'text' && /[.!?]$/.test(l.text) && l.text.split(' ').length > 6 && !l.links.length); // sentences, not the choices of a form
  const again = told.filter((l, i) => {
    const own = core(l.text);
    return own.size > 3 && told.slice(0, i).some((b) => b.text !== l.text && b.text.split(' ').length < 60 && [...own].filter((w) => core(b.text).has(w)).length >= own.size * 0.8);
  });
  // Text that only says its own heading again: at most one new word.
  const echo = main.filter((l, i) => {
    const above = main[i - 1];
    if (l.kind !== 'text' || !/^h[1-6]$/.test(above?.kind ?? '') || l.links.length) return false;
    const [own, title] = [core(l.text), core(above.text)];
    const fresh = [...own].filter((w) => !title.has(w)).length;
    return own.size > 1 && own.size - fresh > 1 && fresh < 2;
  });
  const twice = [...new Set([...again, ...echo])];
  if (twice.length > 1) several('said twice', twice, 'the same thing as a line or heading above, in other words');
  // A short heading promises something below it; a whole sentence says it by itself. One such line may be a style; two are a page whose text was taken out.
  const bare = main.filter((l, i) => /^h[2-4]$/.test(l.kind) && l.alone && l.text.split(' ').length < 8 && (!main[i + 1] || (/^h[1-6]$/.test(main[i + 1].kind) && main[i + 1].kind <= l.kind)));
  if (bare.length > 1) several('bare heading', bare, 'nothing stands under it');
  // The line under the headline says what kind of thing it is and for whom, and not what it does.
  const top = main.findIndex((l) => l.kind === 'h1');
  const lead = top < 0 ? null : main.slice(top + 1, top + 3).find((l) => l.kind === 'text');
  if (lead && /^[\p{Lu}][\p{L}\d .'-]{1,30} is an? ([\p{L}-]+ ){0,4}(page|app|tool|platform|software|service|site|website|system|program|programme|product)( for (?!\p{L}+ing\b)[^.]+)?\.$/u.test(lead.text) && !/\b(you|your|where|so that)\b/i.test(lead.text)) several('what it does', [lead], 'says what it is and for whom, not what it does');
  several('vague button', main.filter((l) => (l.kind === 'button' || l.links.length === 1) && VAGUE.test(l.text)), 'does not say what happens next');
  const long = main.filter((l) => l.kind !== 'picture').flatMap((l) => l.text.split(/(?<=[.!?])\s+/)).filter((s) => s.split(/\s+/).length > 32);
  if (long.length) found.push(['long sentence', `${p.path}: ${long.length} of more than 32 words, first "${long[0].slice(0, 70)}…"`]);
  const all = ` ${main.map((l) => l.text).join(' ')} `;
  const letters = new Set(main.filter((l) => l.kind !== 'picture' && /\p{Ll}/u.test(l.text)).flatMap((l) => l.text.match(/(?<![\w.-]|[A-Z]{2} )[A-Z]{2,4}(?![\w-]|\.\w| [A-Z]{2})/g) ?? []));
  const riddles = [...letters].filter((w) => !KNOWN.has(w) && !all.includes(`(${w})`) && !new RegExp(`\\b${w} \\(\\w+ \\w+`).test(all));
  if (riddles.length) found.push(['letters', `${p.path}: ${riddles.slice(0, 8).join(', ')}: not spelled out on this page`]);
  several('wall of text', main.filter((l) => l.kind !== 'picture' && l.text.split(' ').length > 90), 'more than 90 words in one block');
  const choices = [...new Map(main.filter((l) => l.kind === 'button' && l.screen === 1).map((l) => [l.text.toLowerCase(), l])).values()];
  if (choices.length > 3) several('many choices', choices, `${choices.length} buttons on the first screen; which one is the main one?`);
  const [we, you] = [/\b(we|our|us|ours)\b/gi, /\b(you|your|yours)\b/gi].map((r) => (all.match(r) ?? []).length);
  if (we >= 5 && we > you * 1.5) found.push(['about whom', `${p.path}: "we" and "our" ${we} times, "you" and "your" ${you} times`]);
  return found;
}

/** What a phone needs to know about a field: which keys to show, and what it may fill in by itself. */
const FIELDS = [
  { what: /\be-?mail\b/i, types: ['email'], keys: ['email'], fill: 'email' },
  { what: /\b(phone|mobile|telephone|tel|whatsapp)\b/i, types: ['tel'], keys: ['tel', 'numeric'], fill: 'tel' },
  { what: /\b(website|web address|url)\b/i, types: ['url'], keys: ['url'] },
  { what: /\b(how many|number of|quantity|amount)\b/i, types: ['number'], keys: ['numeric', 'decimal'] },
  { what: /\b(card number|one-time code|verification code)\b/i, types: [], keys: ['numeric'], fill: 'cc-number or one-time-code' },
  { what: /^(your |full |first |last )?(full )?name\b|\b(first|last|full|your) name\b/i, fill: 'name' },
  { what: /\b(postcode|post code|zip code|postal code)\b/i, fill: 'postal-code' },
];
function onAPhone(p, main) {
  const found = [];
  const wrong = [];
  const alone = [];
  for (const l of main) {
    if (!l.ask?.typed || l.ask.tag !== 'INPUT' || l.ask.type === 'search') continue;
    const label = l.text.replace(/ \(needed\)$/, '');
    if (label.length > 60 || /\bor\b/i.test(label)) continue; // "Email or user name" is right as plain text
    const rule = FIELDS.find((f) => f.what.test(label)) ?? (label === '(field without a name)' ? FIELDS.find((f) => f.what.test(l.ask.called)) : undefined);
    if (!rule) continue;
    if (rule.types && !rule.types.includes(l.ask.type) && !rule.keys.includes(l.ask.keys)) wrong.push(`"${label}" (${rule.types[0] ? `type="${rule.types[0]}"` : `inputmode="${rule.keys[0]}"`})`);
    if (rule.fill && (!l.ask.fill || l.ask.fill === 'off')) alone.push(`"${label}" (autocomplete="${rule.fill}")`);
  }
  if (wrong.length) found.push(['wrong keyboard', `${p.path}: a phone shows the letters, not the right keys: ${wrong.slice(0, 5).join(', ')}`]);
  if (alone.length) found.push(['typed by hand', `${p.path}: the phone may not fill this in: ${alone.slice(0, 5).join(', ')}`]);
  const seen = main.find((l) => l.kind === 'button' && l.screen === 1);
  if (seen && p.small?.length && !p.small.some((b) => b.y < SMALL_PHONE.height - 40)) found.push(['small phone', `${p.path}: "${seen.text.slice(0, 40)}" is not on the first screen of a small phone (${SMALL_PHONE.width} x ${SMALL_PHONE.height}); it begins at ${Math.round(p.small[0].y)} px`]);
  return found;
}

/** The facts of a page: what a new version has no right to change by accident. */
function facts(page) {
  const all = [page.title, ...page.lines.map((l) => l.text)].join('\n');
  const kinds = { 'names and words with a capital': new Map(), 'numbers, prices and dates': new Map(), 'mail addresses': new Map(), 'links to other sites': new Map(), questions: new Map() };
  const [names, numbers, mails, links, questions] = Object.values(kinds);
  const put = (map, text) => map.set(text.toLowerCase(), { text, times: (map.get(text.toLowerCase())?.times ?? 0) + 1 });
  // A capital inside a sentence, or a word that comes back: most likely a name.
  for (const [, before, name] of all.matchAll(/(^|[^\s]?\s|["“(])(\p{Lu}[\p{L}\d]+(?:[-&]\p{Lu}[\p{L}\d]+)*)/gmu)) if (name.length > 2) put(names, name) || before;
  for (const [n] of all.matchAll(/[$€£₹]?\s?\d[\d,.:/]*(?<![.,:/])\s?(%|\+|x\b|[$€£₹]|(?:k|m|gb|mb|min|minutes?|hours?|days?|weeks?|months?|years?)\b)?/gi)) put(numbers, n.replace(/\s+/g, ' ').trim());
  for (const [m] of all.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+\w/g)) put(mails, m);
  for (const l of page.lines) {
    for (const k of l.links) if (k.href) put(k.out === 'email' ? mails : links, k.out === 'email' ? k.href.replace(/^mailto:|\?.*$/g, '') : k.href.split(/[?#]/)[0]);
    if (l.ask) put(questions, l.text);
  }
  return { kinds, all: all.toLowerCase(), title: page.title.toLowerCase() };
}
function changes(before, after) {
  const [a, b] = [facts(before), facts(after)];
  const missing = (from, to) =>
    Object.entries(from.kinds).flatMap(([kind, map]) => {
      const isName = kind.startsWith('names');
      const gone = [...map].filter(([key, { times }]) => !to.kinds[kind].has(key) && (!isName || ((times > 1 || from.title.includes(key)) && !to.all.includes(key))));
      return gone.length ? [`  ${kind}: ${gone.slice(0, 25).map(([, { text, times }]) => `${text}${times > 1 ? ` (${times}x)` : ''}`).join(', ')}`] : [];
    });
  // Whole sentences: gone when no line of the other version holds half of their words.
  const said = (p) => p.lines.filter((l) => l.zone === 'main' && /^(h\d|text)$/.test(l.kind)).flatMap((l) => l.text.split(/(?<=[.!?])\s+/));
  const lost = (from, to) => {
    const there = to.lines.map((l) => core(l.text));
    const list = [...new Set(said(from))].filter((s) => { const own = [...core(s)]; return own.length > 2 && !there.some((t) => own.filter((w) => t.has(w)).length >= own.length / 2); });
    return list.length ? [`  sentences: ${list.slice(0, 15).map((s) => `"${s.slice(0, 90)}"`).join(', ')}${list.length > 15 ? ` and ${list.length - 15} more` : ''}`] : [];
  };
  return { gone: [...missing(a, b), ...lost(before, after)], fresh: [...missing(b, a), ...lost(after, before)] };
}

/** What can be counted. Whether it matters is for the reader of the report to judge. */
function remarks(pages, routes, goal) {
  const notes = [];
  const byUrl = new Map(pages.map((p) => [p.url, p]));
  for (const p of pages) {
    const places = new Map();
    const main = p.lines.filter((l) => l.zone === 'main');
    const actions = main.filter((l) => l.kind === 'button' || l.links.length);
    if (!main.some((l) => l.kind === 'button' || l.links.some((k) => k.out || !k.here)))
      notes.push(['dead end', `${p.path}: nothing in the page leads on`]);
    if (actions.length && !actions.some((l) => l.screen === 1)) notes.push(['first screen', `${p.path}: nothing to press on the first screen`]);
    if (!main.some((l) => l.kind === 'h1')) notes.push(['headline', `${p.path}: no main headline`]);
    notes.push(...wording(p, main), ...onAPhone(p, main));
    for (const l of main) {
      if (/^h[1-4]$/.test(l.kind) && /^(it|its|this|that|these|those|they|them)\b/i.test(l.text))
        notes.push(['pointing word', `${p.path}: "${l.text}" starts with a word that points back; someone who skims has not read what it points to`]);
      for (const k of l.links) {
        if (/^skip (to|navigation)/i.test(k.label)) continue;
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
    const called = new Map();
    for (const l of p.lines) for (const k of l.links) if (k.to && !k.here && k.label && k.label.length < 40 && byUrl.get(clean(k.to))?.clicks !== 0) {
      const to = clean(k.to) + hashOf(k);
      // "See the prices" and "Prices" are one name; so are a button and its arrow.
      const label = words(k.label).join(' ');
      if (label) called.set(to, new Map([...(called.get(to) ?? []), [label, k.label]]));
    }
    for (const [to, names] of called) {
      const own = [...names].filter(([a]) => ![...names.keys()].some((b) => a !== b && a.includes(b)));
      if (own.length > 2) notes.push(['one place, many names', `${p.path}: ${short(to)} is called ${own.slice(0, 5).map(([, n]) => `"${n}"`).join(', ')}`]);
    }
    for (const [label, where] of places) if (where.size > 1 && words(label).length) notes.push(['one name, two places', `${p.path}: "${label}" leads to ${[...where].map((u) => short(u) + decodeURIComponent(new URL(u).hash)).join(' and ')}`]);
  }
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

const addressOf = (page) => (/^https?:|^file:/.test(page) ? new URL(page).href.split(/[?#]/)[0] : pathToFileURL(resolve(page)).href);
const both = (browser, pages) => Promise.all(pages.map((url, i) => visit(browser, { url, name: `version-${i + 1}`, hashes: new Set() }, folder)));

// For --strict: the order of this list is the order of the work.
const RECIPES = {
  goal: 'Put a link to the goal on the first screen of the start page.',
  'not finished': 'Make the page show its text, or a sentence that says what is missing.',
  unfinished: 'Ask the author for the missing fact. Do not invent it. Until then take the line out.',
  'missing place': 'Give the section the id that the link asks for.',
  'dead end': 'End the page with one link or button to the next step.',
  headline: 'Give the page one h1 that says what the reader gets here.',
  'first screen': 'Put the main link or button on the first screen.',
  'small phone': 'Bring the main button higher: a shorter headline or text above it, or less space. Do not make the text smaller than 16px.',
  'wrong keyboard': 'Give the field the type or inputmode that stands beside it. Keep its label.',
  'typed by hand': 'Give the field the autocomplete that stands beside it.',
  'says who': 'Put the source beside the claim, or take the claim out. Never write a number that the author did not give you.',
  'talks itself down': 'Take this line out. It was a note for you, not for the reader. Claim nothing in its place.',
  'said twice': 'Put a new fact from the author in its place, or take the line out. A heading that has nothing under it then goes out too, and so does an empty section. In a row of steps or cards all of them keep a sentence, or none does.',
  'what it does': 'Write this sentence again with what the product does for the reader: its name, then a verb, such as "Morning list puts the orders of all your shops on one page." Take the verb from the facts of the author.',
  'bare heading': 'Put one true sentence from the facts of the author under it, one that the heading does not say yet. No such fact? Then take the heading out. Two bare headings that tell one story become one sentence.',
  pressure: 'Take the hurry out. Keep it only when the author confirms that it is true.',
  'fits any company': 'Write the line again: what does this product do for this reader on an ordinary day? Use facts from the project only.',
  'vague button': 'Name on the button what happens next, such as "See the prices".',
  letters: 'Write the words out where the letters come first, or use a plain word instead.',
  'many choices': 'Leave one main button on the first screen and at most one quiet second one. Move the others down.',
  'one place, many names': 'Choose one name for this page and use it on every link and button that leads there.',
  'wall of text': 'Split the block: one thought for each paragraph, at most three sentences.',
  'long sentence': 'Make two or three sentences of it. Keep every fact and condition.',
  promise: 'Make the words of the link and the first line of the page it leads to agree.',
};
function strict(notes, failed, allow) {
  const left = notes.filter(([kind, text]) => RECIPES[kind] && !allow.some((a) => text.includes(a)));
  const kinds = Object.keys(RECIPES).filter((k) => left.some(([kind]) => kind === k));
  for (const f of failed) console.log(`NOT READ ${f.url}: ${f.error}`);
  if (allow.length) console.log(`Allowed by .ux-check.json: ${allow.join(', ')}. Tell the author.`);
  if (kinds.length) {
    console.log(`RESULT: FAIL. ${kinds.length} kinds of fault left. Do ${kinds.length > 3 ? 'these 3 now' : 'these now'}, in this order.\n`);
    kinds.slice(0, 3).forEach((k, i) => console.log(`TASK ${i + 1}: ${k}\n  Where: ${left.filter(([kind]) => kind === k).slice(0, 5).map(([, text]) => text).join('\n         ')}\n  Do:    ${RECIPES[k]}\n`));
    console.log('Keep the name of the product, prices, dates, addresses and links exactly as they are. Do not write to .ux-check.json yourself.\nThen run the same command again. The work is not done before it prints RESULT: PASS. Do not tell the author that it is done.');
  } else if (failed.length) console.log('RESULT: FAIL. A page could not be read. Repair the address, then run the same command again.');
  else console.log('RESULT: PASS. Now read the page once from the first line as a tired visitor, and tell the author which line you would leave at. A PASS means no counted faults. It does not mean that the text moves anyone.');
  return !kinds.length && !failed.length;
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
    // On Windows with a small drive letter, as many terminals give it.
    const address = pathToFileURL(join(HERE, 'fixtures/local/index.html')).href.replace(/^file:\/\/\/[A-Z]:/, (drive) => drive.toLowerCase());
    const local = await walk(browser, address, join(folder, 'local'), '');
    const strays = local.list.length !== 2 || local.failed.length > 0;
    console.log(`local files: ${strays ? `opened ${[...local.list.map((p) => p.path), ...local.failed.map((f) => f.url)].join(', ')}` : 'stayed in their folder'}`);
    const wanted = ['dead end', 'first screen', 'headline', 'pointing word', 'promise', 'missing place', 'one name, two places', 'unfinished', 'fits any company', 'says who', 'pressure', 'vague button', 'long sentence', 'about whom', 'letters', 'many choices', 'one place, many names', 'wall of text', 'talks itself down', 'said twice', 'what it does', 'bare heading', 'small phone', 'wrong keyboard', 'typed by hand'];
    const got = new Set(poor.notes.map(([kind]) => kind));
    const missed = wanted.filter((w) => !got.has(w));
    const all = fine.list.flatMap((p) => p.lines.map((l) => l.text)).join('\n');
    const lost = ['Save an hour a day.', 'Start today', 'Your email (needed)', 'One row in the drawing', 'You can stop at any time.', 'Made from the hours of last week.'].filter((t) => !all.includes(t));
    console.log(`false alarms on the good site: ${fine.notes.length}${fine.notes.map((n) => `\n  ${n.join(': ')}`).join('')}`);
    console.log(`words lost on the good site: ${lost.length}${lost.map((t) => `\n  ${t}`).join('')}`);
    // A button to a place inside a page is kept or broken by the words there, not by the top of that page.
    if (!poor.notes.some(([kind, text]) => kind === 'promise' && text.includes('b.html#form, where the first words are "Tell us about you"'))) missed.push('promise at a place');
    if (!fine.routes.cost?.startsWith('1 click, then 3 questions (1 needed, 2 to type)')) missed.push(`cost of the way (${fine.routes.cost})`);
    const { gone, fresh } = changes(...(await both(browser, ['old', 'new'].map((n) => pathToFileURL(join(HERE, `fixtures/versions/${n}.html`)).href))));
    const told = [gone, fresh].map((l) => l.join('\n'));
    if (!['Tideline', '$12', 'hello@tideline.example', 'Phone number', 'A table you give back by noon'].every((t) => told[0].includes(t)) || !told[1].includes('Shoreline') || /Kitchen|Monday/.test(told.join())) missed.push(`changes between two versions (${told.join(' / ')})`);
    console.log(`planted faults found: ${wanted.length + 3 - missed.length} of ${wanted.length + 3}${missed.length ? `, missed: ${missed.join(', ')}` : ''}`);
    const hidden = all.includes('hidden sentence');
    if (hidden) console.log('read a sentence nobody can see');
    console.log(`pages: ${poor.list.length} and ${fine.list.length}, could not read ${poor.failed.length + fine.failed.length}`);
    process.exitCode = missed.length || strays || fine.notes.length || lost.length || hidden || fine.list.length !== 2 || poor.failed.length + fine.failed.length ? 1 : 0;
  } else if (compare) {
    const { gone, fresh } = changes(...(await both(browser, [compare, args[0]].map(addressOf))));
    console.log(`GONE from the old version\n${gone.join('\n') || '  nothing'}\n\nNEW, not in the old version\n${fresh.join('\n') || '  nothing'}\n\nEach line needs a reason. A name, price, fact or sentence nobody asked to change goes back to what it was.`);
  } else {
    if (serve) host = await serveFolder(serve);
    const start = host ? `${host.base}/${args[0].replace(/^\//, '')}` : addressOf(args[0]);
    const { list, failed, left, routes, notes } = await walk(browser, start, folder, goal);
    if (orders) {
      const file = resolve('.ux-check.json');
      if (!strict(notes, failed, existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')).allow ?? []) : [])) process.exitCode = 1;
    } else console.log(`Everything is in ${folder}\n\nPAGES (clicks from the start)`);
    for (const p of orders ? [] : list) {
      writeFileSync(join(folder, `${p.name}.txt`), asText(p));
      const main = p.lines.filter((l) => l.zone === 'main');
      console.log(`  ${p.clicks}  ${p.path}  ${p.screens} screens, ${main.length} lines, ${asks(p).length} questions  ${p.name}.txt  "${main.find((l) => l.kind === 'h1')?.text ?? p.title}"`);
      if (shots && p.screens > shots) console.log(`       (${p.screens - shots} screens without a picture; --shots ${p.screens} takes them all)`);
    }
    if (left && !orders) console.log(`  ${left} more pages found and not opened; --pages takes more`);
    if (routes.goal && !orders) console.log(`\nSHORTEST WAY TO THE GOAL\n  ${routes.goal.join('  ')}\n  It costs: ${routes.cost}\n  Links to it are called: ${routes.names}`);
    if (notes.length && !orders) console.log(`\nTO JUDGE\n${notes.map(([kind, text]) => `  [${kind}] ${text}`).join('\n')}`);
    for (const f of orders ? [] : failed) console.log(`\nNOT READ ${f.url}: ${f.error}`);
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
