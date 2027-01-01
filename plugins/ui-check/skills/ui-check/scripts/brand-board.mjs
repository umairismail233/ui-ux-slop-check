#!/usr/bin/env node
// Draws one sample picture for a user who has no brand yet: their page as it is today, and three directions on their own words.
// The ideas come from you (references/brand.md); this script draws them, and refuses what would mislead or could not be read.
//
//   node brand-board.mjs brief.json [--out <folder>]
//     { "page": "index.html" or its address, "name": "...", "headline": "...", "button": "...",
//       "directions": [ three times {
//          "title": "The lit window", "why": "one sentence: what it says about this business",
//          "ground": "#161310", "ink": "#fff6e0", "brand": "#ffcf33", "on": "#17181c", "second": "#6d6252",
//          "font": "Bricolage Grotesque",
//          "mark": "<svg viewBox='0 0 64 64'>…</svg>",
//          "unit": "<svg viewBox='0 0 200 140'>…{word}…</svg>", "empty": "<svg viewBox='0 0 200 140'>…</svg>",
//          "words": ["Maya", "Tom", "Priya"],
//          "post": "the short line for a post" } ],
//       "pick": "A", "because": "one reason about their customers" }     what you would take; goes into the message to the user
//     In the drawings: var(--ground) var(--ink) var(--brand) var(--on) var(--second).
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { borrowed } from './brand.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const at = args.indexOf('--out');
const out = at < 0 ? mkdtempSync(join(tmpdir(), 'brand-board-')) : resolve(args.splice(at, 2)[1]);
const stop = (lines) => {
  console.error(`RESULT: FAIL\n${lines.map((l) => `  ${l}`).join('\n')}`);
  process.exit(1);
};
if (args.length !== 1) stop(['Usage: node brand-board.mjs brief.json [--out <folder>]']);
const brief = JSON.parse(readFileSync(args[0], 'utf8'));
mkdirSync(out, { recursive: true });

const FONTS = { 'Bricolage Grotesque': ['bricolage-grotesque', 700, -0.03], Fraunces: ['fraunces', 560, -0.02], 'Schibsted Grotesk': ['schibsted-grotesk', 700, -0.03], Gabarito: ['gabarito', 700, -0.015], 'Funnel Display': ['funnel-display', 700, -0.03], Figtree: ['figtree', 700, -0.02] };
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

/** A plain name for a colour, for people who read the message before they see the picture. */
const colour = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const l = (max + min) / 510;
  if (max - min < 24 || max < 40) return l < 0.2 ? 'black' : l > 0.88 ? 'white' : 'grey';
  const h = (60 * (max === r ? (g - b) / (max - min) : max === g ? 2 + (b - r) / (max - min) : 4 + (r - g) / (max - min)) + 360) % 360;
  if ((h < 15 || h >= 320) && l > 0.7) return 'pink';
  const name = [[15, 'red'], [40, 'orange'], [68, 'yellow'], [165, 'green'], [195, 'turquoise'], [255, 'blue'], [290, 'purple'], [345, 'pink'], [361, 'red']].find(([end]) => h < end)[1];
  if (l < 0.3) return name === 'orange' || name === 'yellow' ? 'brown' : `dark ${name === 'pink' ? 'red' : name}`;
  return l > 0.8 ? `light ${name}` : name;
};

// What must be true before anything is drawn
const wrong = [];
const list = brief.directions ?? [];
if (brief.pick && !(['A', 'B', 'C'].includes(brief.pick) && brief.because)) wrong.push('"pick" has to be A, B or C, with "because": one reason about the customers.');
if (list.length !== 3) wrong.push('Give three directions: one is an order, five are a burden.');
for (const k of ['name', 'headline', 'button']) if (!brief[k]) wrong.push(`"${k}" is missing. Take it from the page, word for word.`);
for (const [i, d] of list.entries()) {
  const who = `direction ${'ABC'[i]}`;
  for (const k of ['title', 'why', 'ground', 'ink', 'brand', 'on', 'second', 'font', 'mark', 'unit', 'empty', 'post']) if (!d[k]) wrong.push(`${who}: "${k}" is missing.`);
  for (const k of ['ground', 'ink', 'brand', 'on', 'second']) if (d[k] && !/^#[0-9a-f]{6}$/i.test(d[k])) wrong.push(`${who}: "${k}" has to look like #1a2b3c.`);
  if (!FONTS[d.font]) wrong.push(`${who}: the font has to be one of ${Object.keys(FONTS).join(', ')}.`);
  for (const k of ['mark', 'unit', 'empty']) if (/<(script|image|foreignObject)|\bon\w+=|href=|url\((?!#)/i.test(d[k] ?? '')) wrong.push(`${who}: "${k}" may hold only shapes and text.`);
  const worn = borrowed(d.ground?.toLowerCase(), [d.brand?.toLowerCase()], d.font);
  if (worn) wrong.push(`${who}: this is the look "${worn}" of our starter base (its ground, or its button with its headline font). Many pages have it. Choose colours that come from the idea.`);
  if (wrong.length) continue;
  for (const [a, b, say] of [['ink', 'ground', 'the words on the ground'], ['on', 'brand', 'the words on the button']]) {
    const c = contrast(d[a], d[b]);
    if (c < 4.5) wrong.push(`${who}: ${say} cannot be read (${c.toFixed(1)}, it needs 4.5). Change ${a} or ${b}.`);
  }
}
if (!wrong.length) {
  if (new Set(list.map((d) => d.font)).size < 3) wrong.push('Two directions have the same font. They have to differ in more than colour.');
  if (new Set(list.map((d) => d.unit.replace(/\s/g, ''))).size < 3) wrong.push('Two directions have the same shape. A brand is not a colour change.');
  if (new Set(list.map((d) => d.ground.toLowerCase())).size < 3) wrong.push('Two directions have the same ground.');
}
if (wrong.length) stop(wrong);

/** Runs measure.mjs and gives back its JSON. */
const measure = (...options) => {
  const { stdout, stderr } = spawnSync(process.execPath, [join(HERE, 'measure.mjs'), '--json', '--out', out, ...options], { encoding: 'utf8', maxBuffer: 5e7, timeout: 100_000 });
  try {
    return JSON.parse(stdout);
  } catch {
    return stop([`measuring failed: ${stderr || stdout}`.slice(0, 400)]);
  }
};
const [today] = measure('--brand', brief.page);
if (today.error) stop([`the page could not be opened: ${today.error}`]);
if (today.brand.answer === 'YES') stop(['This page has a brand already. Keep it; do not show new ones unless the user asks for a new brand.']);
if (today.signs.mark && new Set(list.map((d) => d.mark.replace(/\s/g, ''))).size > 1) stop(['The page has a logo. It stays: put that same drawing in "mark" of all three directions, and let the rest differ.']);
const same = (t) => t.toLowerCase().replace(/\s+/g, ' ').trim();
const whole = same(`${today.signs.title} ${today.signs.text}`);
for (const k of ['name', 'headline', 'button']) if (!whole.includes(same(brief[k]))) stop([`"${brief[k]}" does not stand on the page. Take the ${k} from the page, word for word.`]);

const font = (f) => `data:font/woff2;base64,${readFileSync(join(HERE, `../assets/starter/fonts/${FONTS[f][0]}.woff2`)).toString('base64')}`;
const row = (d, i) => {
  const draw = (svg, word = '') => svg.replaceAll('{word}', esc(word));
  const units = [...(d.words ?? []).slice(0, 3)];
  while (units.length < 3) units.push('');
  const [, weight, tight] = FONTS[d.font];
  return `<section style="--ground:${d.ground};--ink:${d.ink};--brand:${d.brand};--on:${d.on};--second:${d.second};--voice:'${d.font}';--loud:${weight};--tight:${tight}em">
  <header><b>${'ABC'[i]}</b><h2>${esc(d.title)}</h2><p>${esc(d.why)}</p></header>
  <div class="row what"><span>Logo</span><span>First screen</span><span>A post</span><span>Icon, colours</span></div>
  <div class="row">
    <div class="tile logo">${draw(d.mark)}<span>${esc(brief.name)}</span></div>
    <div class="tile site"><div class="bar"><span class="lockup">${draw(d.mark)}${esc(brief.name)}</span></div>
      <h3>${esc(brief.headline)}</h3><span class="press">${esc(brief.button)}</span>
      <div class="units">${units.map((w) => draw(d.unit, w)).join('')}${draw(d.empty)}</div></div>
    <div class="tile post"><div class="big">${draw(d.empty)}</div><h4>${esc(d.post)}</h4><span class="lockup">${draw(d.mark)}${esc(brief.name)}</span></div>
    <div class="side"><div class="icon">${draw(d.mark)}</div><div class="share"><i style="flex:6;background:var(--ground)"></i><i style="flex:2;background:var(--ink)"></i><i style="flex:1.4;background:var(--brand)"></i><i style="flex:.6;background:var(--second)"></i></div></div>
  </div></section>`;
};
const picture = readFileSync(today.pictures[0]).toString('base64');
const missing = today.brand.missing;
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>${esc(brief.name)}: three directions</title><style>
${[...new Set([...list.map((d) => d.font), 'Figtree'])].map((f) => `@font-face{font-family:"${f}";src:url(${font(f)}) format("woff2");font-weight:200 900}`).join('\n')}
*{box-sizing:border-box;margin:0}body{width:1800px;padding:56px;background:#fff;color:#17181c;font:400 24px/1.4 Figtree;display:grid;gap:56px}svg{display:block;overflow:visible}
.now{display:grid;grid-template-columns:560px 1fr;gap:48px;align-items:center}.now img{width:100%;display:block;border-radius:16px;outline:1px solid #d5d9de}.now h1{font-size:56px;line-height:1.05;letter-spacing:-.03em;max-width:18ch;text-wrap:balance}.now p{margin-top:20px;font-size:28px;color:#4d5560;max-width:44ch}
header{display:flex;align-items:baseline;gap:20px;margin-bottom:20px}header b{font-size:44px;line-height:1}h2{font-size:34px;line-height:1.1;letter-spacing:-.02em}header p{color:#4d5560}
.row{display:grid;grid-template-columns:372px 1fr 440px 132px;gap:16px;height:440px}.tile{background:var(--ground);color:var(--ink);border-radius:20px;overflow:hidden;position:relative}
.row.what{height:auto;margin-bottom:10px;font-size:20px;color:#4d5560}.end{border-top:1px solid #d5d9de;padding-top:32px;font-size:28px}.end b{font-size:34px;letter-spacing:-.02em}.end p{margin-top:6px;color:#4d5560}
.logo{display:grid;place-content:center;justify-items:center;gap:24px;font:var(--loud) 48px/1 var(--voice);letter-spacing:var(--tight)}.logo svg{width:132px;height:132px}
.lockup{display:inline-flex;align-items:center;gap:10px;font:var(--loud) 24px/1 var(--voice);letter-spacing:var(--tight)}.lockup svg{width:32px;height:32px}
.site{padding:24px 32px;display:grid;justify-items:center;align-content:start;text-align:center}.bar{width:100%;text-align:left}.site h3{font:var(--loud) 46px/1.04 var(--voice);letter-spacing:var(--tight);max-width:19ch;text-wrap:balance;margin:14px 0 20px}
.press{background:var(--brand);color:var(--on);font-weight:700;font-size:19px;padding:13px 24px;border-radius:12px}.units{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;width:100%;margin-top:28px}.units svg{width:100%;height:auto}
.post{padding:32px;display:grid;grid-template-rows:1fr auto auto;gap:18px;justify-items:center;text-align:center}.big{width:240px;align-self:center}.big svg{width:100%;height:auto}.post h4{font:var(--loud) 32px/1.08 var(--voice);letter-spacing:var(--tight);max-width:15ch;text-wrap:balance}
.side{display:grid;grid-template-rows:132px 1fr;gap:16px}.icon{background:var(--ground);border-radius:30px;display:grid;place-content:center}.icon svg{width:84px;height:84px}.share{display:flex;flex-direction:column;border-radius:20px;overflow:hidden;outline:1px solid #d5d9de}
</style><body>
<div class="now"><img alt="The page today" src="data:image/png;base64,${picture}"><div><h1>Today: ${missing.includes('logo') ? 'a page with a name, and no face.' : 'a good start, not yet a brand.'}</h1><p>Missing: ${esc(missing.join(', '))}. Below, three ways it could look. Same name, same words.</p></div></div>
${list.map(row).join('\n')}
<div class="end"><b>Your choice: A, B, C, or keep it as it is.</b><p>Name and words stay the same. Nothing changes until you answer.</p></div>
</body></html>`;
const file = join(out, 'brand-board.html');
writeFileSync(file, html);
const probe = measure('--shots', '0', '--post', '1800x1800', file); // opens it once and finds script errors and fonts that did not load
const bad = (probe[0].findings ?? []).filter((f) => ['files', 'script error', 'broken word', 'cut text', 'contrast'].includes(f.check) && f.level === 'fix');
const high = probe[0].high ?? 0;
const [drawn] = measure('--post', `1800x${high}`, file);
const parts = today.brand.missing.map((m) => ({ typeface: 'typeface of its own', colour: 'colour of its own', 'icon in the tab': 'icon in the browser tab', 'picture when shared': 'picture when somebody shares the link' })[m] ?? m);
const message = `---
Your page has no ${parts.join(', no ')}. So people may not recognise it next time.
Here are three ways to give it a face. The name and the words stay the same.

${list.map((d, i) => `${'ABC'[i]}. ${d.title} (${[...new Set([colour(d.ground), colour(d.brand)])].join(' and ')}). ${d.why}`).join('\n')}
${brief.pick ? `\nI would take ${brief.pick}, because ${brief.because.replace(/\.$/, '')}.\n` : ''}
Answer A, B or C and I put it on the page: logo, icon, colours, headline font.
Answer "keep" and nothing changes. You can also mix: "A with the colours of C".
---`;
console.log(`RESULT: ${bad.length ? 'LOOK' : 'OK'}${bad.map((f) => `\n  ${f.check}: ${f.message}: ${f.where.slice(0, 4).join(' | ')}`).join('')}
picture: ${drawn.pictures[0]}
Open it and look before the user sees it. Would each mark still be known at the size of a coin? Do the three differ in idea, not only in colour?
Does a mark look like a logo you know? Then draw it again.
Then send the user the picture and this message, in their language. If you can ask with buttons, make the four answers buttons.
${message}`);
